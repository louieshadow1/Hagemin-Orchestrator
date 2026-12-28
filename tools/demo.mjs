// Build one portable HTML file from the production sidecar without its bridge.
import {createHash} from "node:crypto";
import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {catalog, resolve, namedPlan} from "../plugin/app/catalog.mjs";
import {seed} from "../plugin/app/template.mjs";

const get = path => readFileSync(new URL(path,import.meta.url),"utf8").replace(/\r\n/g,"\n");
const ui = name => get("../plugin/sidecars/orchestrator_router/ui." + name);
const cfg = seed();
cfg.providers[1].enabled = true;
cfg.providers[1].auth = "none";
const sample = structuredClone(cfg.providers[1].models[0]);
Object.assign(sample,{id:"sample-model",alias:"sample-model",name:"Example Model",contextWindow:128000});
cfg.providers.push({id:"example",name:"示例 API",enabled:true,auth:"none",api:"openai-compatible",
  baseUrl:"https://example.invalid/v1",models:[sample]});
const state = catalog({
  p:{agy:"",history:""}, desk:{}, cli:{}, cfg, book:{steps:[],plans:[],limits:{}},
  g:{online:true, account:true, go:true, port:24180, studio:null,
    names:cfg.providers.flatMap(p => p.models.map(m => p.id + "/" + m.alias))},
  revision:1, configIssue:""
});
Object.assign(state,{onboarding:true,cli:false,canSync:true});
state.gateway.hostRoute = true;
if (state.plans.length !== 7 || state.plans.some(p => p.issue) || !state.items.some(m => m.provider === "example"))
  throw Error("Demo catalog is incomplete.");
function between(str,begin,end,replacement) {
  const start = str.indexOf(begin);
  const stop = str.indexOf(end,start + 1);
  if (start < 0 || stop < 0) throw Error("Unexpected sidecar layout at " + begin);
  return str.slice(0,start) + replacement + "\n" + str.slice(stop);
}
let js = ui("js");
js = between(js,"function openConnection(kind)","function details(id)",`function openConnection(){
  dialog("体验自定义 API",'<p>实际接入时，请向服务商核对协议、API 根地址、模型 ID 和可用窗口。密钥仅在本地插件中填写。</p><p>本次使用虚构的 Example Model，窗口上限为 128K。可以把工作模型换成它，观察两种角色的区别。</p><div class="pageFoot">'+btn("close","返回","plain")+btn("demoUse","使用示例 API","primary")+'</div>');
}`);
js = between(js,'  if(a==="fillDeepSeek")','  if(a==="audience"',"");
js = between(js,'document.addEventListener("submit"','document.addEventListener("input"', "");
js = between(js,"async function request(","function fault(e)",`async function request(op,data={}) {
  return simulate(op,structuredClone(data));
}`);
js = between(js,"function studio(){","function resume(){",`function studio(){
  dialog("如何接入正式服务",'<p>正式版从本机 BYOM Studio 管理账号与服务。连接后先保存并应用模型，再回到插件选择分工。</p><p>本页只使用模拟目录，无需登录或提供凭据。</p>'+btn("close","知道了","primary"));
}`);
js = between(js,"async function copy(","function setupPlan(id)",`async function copy(id,button) {
  const selection=getSelection(),range=document.createRange();
  range.selectNodeContents($(id)); selection.removeAllRanges(); selection.addRange(range);
  button.textContent="按 Ctrl/Cmd+C";
}`);
js = js.replace('if(a==="close")', 'if(a==="demoUse"){closeDialog();chooseAdded("example");return} if(a==="close")')
  .replace('let dark=scheme.matches;', 'let dark=true;')
  .replace('scheme.addEventListener("change",theme);','')
  .replace('网关在线','模拟在线').replace('桌面已保存','模拟组合').replace('CLI 已同步','模拟 CLI 已同步')
  .replace('外部服务由本机网关连接，调用可能产生费用。','已准备好模拟模型。选择任意入口都不会登录或计费。')
  .replace('本地网关已连接','示例网关').replace('打开 Studio','了解 Studio').replace('添加 API','试用示例 API')
  .replace('应用组合','模拟应用').replace('切换后请新建编排会话','体验页刷新后清空')
  .replace('btn("studio","了解 Studio "+icon("external")','btn("studio","了解 Studio"')
  .replace('btn("studio","BYOM Studio "+icon("external")','btn("studio","了解 Studio"')
  .replace('使用「编排器」新建会话。思考模型决定是否分派工作。','正式版需新建编排会话。是否委派工作由思考模型决定。')
  .replace('连接结果由本机配置和网关状态判断。登录完成后返回本页刷新。模型权限以实际响应为准。','此处的模型、服务状态与窗口仅供练习。正式版会读取你的本地目录，模型权限以服务商为准。');
if (/sidecar\.|type="password"|\.clipboard|fetch\s*\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage/.test(js))
  throw Error("Unexpected bridge, credential field or persistence in the demo.");
const serialized = JSON.stringify(state).replaceAll("<","\\u003c");

const launch = 'run("state");';
if(!js.trimEnd().endsWith(launch)) throw Error("Sidecar entrypoint changed");
js = js.slice(0,js.lastIndexOf(launch)) + "\n" + get("simulator.js") + `
const familyName = name => name.replace(/\\s*\\((?:Low|Medium|High|Extra|Max|XHigh|Ultra)\\)$/i,"");
const simulate = makeSimulator(${serialized},${resolve.toString()},${namedPlan.toString()});
$("restart").onclick = () => location.reload();
$("mode").onclick = () => {
  const doc=document.documentElement;
  doc.dataset.theme = doc.dataset.theme==="light"?"dark":"light";
};
run("state");
`;
js = js.replace(/\r\n/g,"\n");
const digest = createHash("sha256").update(js).digest("base64");
const policy = `default-src 'none'; connect-src 'none'; script-src 'sha256-${digest}'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; object-src 'none'`;
const extra = `
#demo{position:sticky;top:0;z-index:10;color:var(--second);background:var(--panel);border-bottom:1px solid var(--border);font-size:13px}
#demo>div{display:flex;align-items:center;gap:12px;max-width:1096px;margin:auto;min-height:42px;padding:5px clamp(12px,4vw,50px)}
#demo b{color:var(--violet);white-space:nowrap}
#demo button{font-size:13px;padding:6px;white-space:nowrap}
#demo small{font:inherit;flex:1}
html{scroll-padding-top:64px}
@media(max-width:560px){#demo>div{gap:6px}#demo small{font-size:12px}#demo small span{display:none}#demo button{padding:2px}}
`;
const logo = Buffer.from(get("../plugin/assets/logo.svg")).toString("base64");
let html = between(ui("html"),"<title>","</head>",`<meta http-equiv="Content-Security-Policy" content="${policy}">
<title>哈gemin 编排器 · 离线体验</title><style>${ui("css")}\n${extra}</style>`);
// Keep the notice with the demo even when it is shared as a single HTML file.
const notice = get("../LICENSE").trim().replaceAll("<","&lt;").replaceAll(">","&gt;");
html = html.replace("<head>", () => "<head>\n<!-- Original project code and documentation only. The Hajimi artwork is excluded.\n" + notice + "\n-->");
html = html.replaceAll('src="/logo.svg"','src="data:image/svg+xml;base64,'+logo+'"')
  .replace("<body>",`<body>
<aside id="demo"><div><b>离线体验</b><small>全部模拟<span> · 不联网，不写入设置</span> · 请勿输入密钥</small><button id="mode" class="link">明暗</button><button class="link" id="restart">重置</button></div></aside>`)
  .replace("正在读取本机模型目录…","正在加载示例…").replaceAll("重新检测","刷新示例")
  .replace("</body>",() => "<script>" + js + "</script>\n</body>");
mkdirSync(new URL("../dist/",import.meta.url),{recursive:true});
writeFileSync(new URL("../dist/demo.html",import.meta.url),html);
console.log("dist/demo.html",Buffer.byteLength(html),"bytes",state.plans.length,"presets");
