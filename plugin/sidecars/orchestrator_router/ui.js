"use strict";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>n==null?"宿主管理":n%1000===0?n/1000+"K":Number(n).toLocaleString("en-US");
const roles=["planner","executor"];
const roleName=r=>r==="planner"?"思考模型":"工作模型";
const titleFor=kind=>({codex:"Codex",go:"OpenCode Go",api:"自定义 API",native:"Antigravity"}[kind]||"待接入");
const dataIcons={
  planner:"M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6Z M19 2v4m-2-2h4",
  executor:"m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18",
  codex:"M8 5 2 12l6 7m8-14 6 7-6 7m-6-4h5m-5-6 3 3-3 3",
  go:"m13 2-10 12h8l-1 8 11-13h-8Z",
  api:"M8 6H6a2 2 0 0 0-2 2v3l-2 1 2 1v3a2 2 0 0 0 2 2h2m8-12h2a2 2 0 0 1 2 2v3l2 1-2 1v3a2 2 0 0 1-2 2h-2M9 12h.1m3 0h.1m3 0h.1",
  native:"M2 18c5 0 5-13 10-13s5 13 10 13M7 18l5-6 5 6",
  plus:"M12 5v14M5 12h14",arrow:"M4 12h16m-6-6 6 6-6 6",back:"M20 12H4m6 6-6-6 6-6",
  undo:"M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12h-3",check:"m4 12 5 5L20 6",
  edit:"m14 5 5 5M4 20l5-1L21 7q1-1-1-3l-1-1q-2-1-3 0L5 15Z",
  close:"M6 6l12 12M18 6 6 18",external:"M13 4h7v7m0-7L9 15M9 5H5Q3 5 3 7v12q0 2 2 2h12q2 0 2-2v-4",
  copy:"M9 8h10q2 0 2 2v10q0 1-2 1H9q-1 0-1-1V9q0-1 1-1ZM15 4V3H4v12h1",
  toggle:"M3 7h16m-4-4 4 4-4 4m6 6H5m4-4-4 4 4 4",flow:"M5 3v18m0-9h6q5 0 5-5V4m0 8v6m-3-3 3 3 3-3",
  terminal:"m4 6 6 6-6 6m8 0h8",trash:"M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  window:"M4 5h16v14H4ZM4 10h16M8 10v9",chevron:"m9 5 7 7-7 7"
};
const icon=name=>`<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="${dataIcons[name]}"/></svg>`;
const btn=(act,label,kind="",arg="",disabled=false,tip="")=>`<button type="button" class="${kind}" data-act="${act}" data-id="${esc(arg)}" ${disabled?"disabled":""} ${tip?'title="'+esc(tip)+'" aria-label="'+esc(tip)+'"':""}>${label}</button>`;
const opt=(value,name,selected,disabled=false)=>`<option value="${esc(value)}" ${selected?"selected":""} ${disabled?"disabled":""}>${esc(name)}</option>`;
const art=()=>$("hajimi").innerHTML;
const callout=(text,warn=false)=>`<div class="callout ${warn?"warn":""}">${esc(text)}</div>`;
const modelName=m=>esc(m?.label||"未选择");
const pill=t=>`<span class="pill">${esc(t)}</span>`;
const field=(label,content)=>`<label class="field"><span>${label}</span>${content}</label>`;
const fitsRole=(m,r)=>!!m&&!m.problem&&m.allowed.includes(r);
const choices=r=>s.items.filter(t=>!t.problem&&(!r||t.allowed.includes(r)));
const find=id=>s.items.find(t=>t.id===id);
const getPlan=id=>s.plans.find(t=>t.id===id);
const picked=r=>find(draft?.[r]?.id);
const available=t=>t&&!t.issue;
const compact=n=>n.replace(/^GPT-[\d.]+-/,"").replace("deepseek-v4.1-flash","DeepSeek Flash").replace("Gemini 4 ","Gemini ");
const current=i=>find(s.active[i]);
const contextOf=r=>draft[r].tokens??picked(r)?.tokens;
const changed=()=>roles.filter((r,i)=>picked(r)&&contextOf(r)!==picked(r).tokens&&(!i||picked(r).family!==picked("planner")?.family));
const level=m=>({xhigh:"极高",high:"高",medium:"中",low:"低",max:"最高",ultra:"超高"}[m.effort]||m.effort);
const same=(a,b)=>a&&b&&a.family===b.family;
const byom=()=>roles.some(r=>picked(r)?.kind!=="native");
const routeName=ms=>ms.every(m=>m?.kind==="codex")?"双 Codex 路由":ms.some(m=>m?.kind==="codex")?"Codex 混合路由":ms.every(m=>m?.kind==="native")?"反重力原生路由":"自定义 API 路由";
const ids=new Set(["planner","executor"]);
let s,draft,page="home",step=1,busy=false,awaitStudio=false,infoId="",bodyRole="planner",listFilter="all",formKind="",requestNote="",confirmAction,refreshQueued=false;
const scheme=matchMedia("(prefers-color-scheme:dark)");
function theme(){
 const root=document.documentElement;
 let dark=scheme.matches;
 if(root.style.getPropertyValue("--background")){
   const probe=document.createElement("span");probe.style.color="var(--background)";document.body.append(probe);
   const rgb=getComputedStyle(probe).color.match(/\d+/g)?.map(Number);
   probe.remove();if(rgb?.length>=3)dark=rgb[0]*.213+rgb[1]*.715+rgb[2]*.072<138;
 }
 root.dataset.theme=dark?"dark":"light";
}
theme();scheme.addEventListener("change",theme);
window.addEventListener("message",e=>{if(e.data?.type==="theme-change")theme()});
function notify(text="",error=false){
 const n=$("notice");n.hidden=!text;n.className=error?"error":"";
 n.replaceChildren();
 if(text){
  const item=document.createElement("span");item.textContent=text;
  n.append(item);n.insertAdjacentHTML("beforeend",btn("dismiss",icon("close"),"iconbtn","",false,"关闭消息"));
 }
}
function setDraft(t,custom=false){
 const fallback=getPlan("carbon-helium");
 if(!t&&!current(0)&&!current(1))t=fallback;
 const pair=roles.map((r,i)=>{
   const source=t?.[r]||(!t&&current(i)&&{id:current(i).id})||fallback[r];
   const x=find(source.id);
   const id=x?.allowed.includes(r)?x.id:fallback[r].id;
   const cap=x?.options.includes(source.tokens)?source.tokens:null;
   return {id,tokens:cap};
 });
 const edit=t&&!t.rank?t.id:"";
 draft={planner:pair[0],executor:pair[1],store:custom||!!edit,edit,name:edit?t.name:"",sync:s.syncDefault&&s.canSync,allowContext:false,base:t?.id||""};
}
function show(name,idx=1){
 page=name;step=idx;formKind="";requestNote="";notify();render();scrollTo(0,0);
 $("view").focus({preventScroll:true});
}
function render(){
 if(!s)return;
 const g=s.gateway;
 $("health").className="status "+(g.online?"ok":"");
 $("health").textContent=g.online?"网关在线":g.error?"待检查":"网关未启动";
 $("health").title=g.online?"127.0.0.1:"+g.port:"打开我的模型";
 const tab=page==="services"&&step>1?"models":page;
 for(const b of document.querySelectorAll("nav button"))b.setAttribute("aria-current",String(b.dataset.act===tab));
 $("view").innerHTML=page==="home"?home():page==="help"?help():wizard();
}
function modelBlock(m,r,tokens=m?.tokens){
 return `<div class="summaryModel ${r}">
   <i class="roleIcon">${icon(r)}</i><div><span class="muted">${roleName(r)}</span>
   <strong>${modelName(m)}</strong><div class="micro">${m?esc([m.source,level(m),money(tokens)].join("  ·  ")):"请先选择模型"}</div></div>
 </div>`;
}
// Guide choices stay in this panel. They neither infer a plan tier nor change settings.
let audience="google",mixPlanner="native",mixWorker="api",chosenApi="";
const guides={
 google:["Google 原生","已经有 Google AI Pro？先用原生分工","先看反重力的模型菜单里有没有「编排器」。有的话，用可选的 Gemini 规划和执行，无需另填 Key。没有入口也能先看方案，插件无法开通账号权限。"],
 chat:["Plus / Pro","希望把工作留在 ChatGPT 订阅内","用自己的 ChatGPT 账号连接 Codex。先看目录里能选什么。Plus 想保留额度给难题，可在「多种服务」只让 Codex 规划。Pro 也要留意用量，两个角色共用订阅。"],
 mix:["多种服务","DeepSeek + Plus + Google AI Pro，按任务换分工","日常改动可让 Gemini 规划、DeepSeek 执行。遇到难定位的错误，再把思考换成 Codex。三种服务可以存成多套方案，每套只指定两个角色。"],
 api:["国产 / 自建 API","已有模型 Key？只接自己的服务也可以","DeepSeek、通义千问、智谱、Kimi 等，请先核对所用平台的兼容协议与模型 ID。可以用同一模型起步，再观察它能否调用工具、修改文件和运行测试。无需接入 Codex。"]
};
const apiModels=()=>[...new Map(choices().filter(m=>m.kind==="api").map(m=>[m.family,m])).values()];
function startModel(kind,role,provider=""){
 const native=getPlan("carbon-helium");
 if(kind==="native")return find(native?.[role]?.id);
 const list=choices(role).filter(m=>m.kind===kind&&(!provider||m.provider===provider));
 const family=kind==="api"&&!provider?chosenApi:list[0]?.family;
 const variants=list.filter(m=>m.family===family);
 return variants.find(m=>m.effort===m.defaultLevel)||variants.find(m=>m.effort==="high")||variants[0];
}
function previewPair(a,b,provider=""){
 const dual=getPlan("astra-sol");
 if(a==="codex"&&b==="codex"&&available(dual))return roles.map(r=>find(dual[r].id));
 return [startModel(a,"planner",provider),startModel(b,"executor",provider)];
}
function guidePair(){
 if(audience==="chat")return ["codex","codex"];
 if(audience==="api")return ["api","api"];
 return audience==="mix"?[mixPlanner,mixWorker]:["native","native"];
}
function openPair(pair){
 if(pair.some((m,i)=>!fitsRole(m,roles[i])))throw Error("该分工缺少可用模型，请在「我的编排器」单独选择两个角色。");
 const sync=draft.sync;
 setDraft({rank:1,planner:{id:pair[0].id},executor:{id:pair[1].id}});
 draft.sync=sync;
 show("services",2);
}
function suggestedPairs(){
 const codex=startModel("codex","planner");
 if(!codex)return [];
 const options=[];
 const go=getPlan("astra-dp");
 if(available(go))options.push({title:"Codex + Go · DeepSeek",pair:[find(go.planner.id),find(go.executor.id)]});
 for(const m of apiModels().filter(m=>m.directDeepSeek)){
   const worker=startModel("api","executor",m.provider);
   if(worker&&worker.family===m.family)options.push({title:"Codex + "+m.label,pair:[codex,worker]});
 }
 return options;
}
function routeGuide(){
 const [,title,description]=guides[audience];
 const suggestions=suggestedPairs();
 const [a,b]=guidePair();
 const apis=apiModels();
 if(!apis.some(m=>m.family===chosenApi))chosenApi=apis.length===1?apis[0].family:"";
 const usesApi=[a,b].includes("api");
 const sources=[["native","Google · 原生"],["codex","ChatGPT · Codex"],["api","自定义 API"],["go","OpenCode Go"]];
 const source=(label,id,value)=>field(label,`<select id="${id}">${sources.map(([k,n])=>opt(k,n,value===k)).join("")}</select>`);
 const pair=previewPair(a,b);
 const missing=pair.findIndex(m=>!m||m.problem);
 const kind=[a,b][missing];
 const needsPick=kind==="api"&&apis.length>0;
 const cta=missing<0?"预览分工":needsPick?"请选择模型":kind==="api"?"接入自定义 API":kind==="go"?"接入 Go":"接入 Codex";
 return `<section class="starter" aria-label="按已有服务选择">
 <div class="filters paths" role="group" aria-label="我的使用情况">${Object.entries(guides).map(([id,[title]])=>btn("audience",title,id===audience?"selected":"",id).replace("<button",'<button aria-pressed="'+(id===audience)+'"')).join("")}</div>
 <div class="pick"><h3>${title}</h3><p>${description}</p>
 ${audience==="mix"?`<div class="two">${source("谁来思考","mixPlanner",a)}${source("谁来工作","mixWorker",b)}</div>`:""}
 ${usesApi&&apis.length?field("选一个已接入的 API 模型",`<select id="chosenApi">${opt("","请选择服务和模型",!apis.some(m=>m.family===chosenApi))}${apis.map(m=>opt(m.family,m.source+" · "+m.label,m.family===chosenApi)).join("")}</select>`):""}
 ${usesApi||a==="go"||b==="go"?"<p class='hint'>看 Key 的签发方。DeepSeek 官方或其他平台的兼容 Key 选「自定义 API」，OpenCode Go 的 Key 选「OpenCode Go」。只有聊天账号时请先核对 API 权限。</p>":""}
 <div class="pickFoot"><span class="micro">${missing<0?pair.map(m=>esc(compact(m.label))).join(' → '):"先准备相应服务，再选择模型"}</span>
 ${btn("guided",cta+icon("arrow"),"primary","",needsPick)}</div>
 </div></section>
 ${suggestions.length?`<div class="starterLink"><span>已接入的搭配</span><div class="flex wrap">${suggestions.map(x=>btn("pairPreview",esc(x.title)+" "+icon("arrow"),"link",x.pair[1].id)).join("")}</div></div>`:""}`;
}
function usageNote(ms){
 const kinds=new Set(ms.map(m=>m.kind));
 const origins=[...new Set(ms.map(m=>m.source))];
 const hints=[];
 if(kinds.has("native"))hints.push("原生模型按反重力账号权限使用");
 if(kinds.has("codex"))hints.push(kinds.size===1?"两种角色共用 Codex 订阅用量":"Codex 部分使用已连接的订阅");
 if(kinds.has("api")||kinds.has("go"))hints.push("外部服务按各自套餐或 API 规则计费");
 return `<p class="destinations"><b>任务材料的去向</b> · ${origins.map(esc).join("、")}<br>${hints.join("。")}。${new Set(ms.map(m=>m.provider||m.kind)).size>1?"混用前，请确认材料可以发给涉及的各方。":""}</p>`;
}
function evidence(){
 const {date,attempts,tasks}=s.study;
 const seconds=n=>(n/1000).toFixed(1)+" 秒";
 const tokens=tasks.reduce((n,t)=>n+t.input+t.output,0);
 dialog("一次小样本协作测试",`<p class="micro">${esc(date)} · ${attempts} 次请求 · 2 道合成 SQLite 题</p>
 <p>每题由 Astra（极高）规划一次，向 Sol 和 Flash 发送相同的题目与计划，均请求高强度。这次试验仅涵盖两种搭配，无法给不同订阅排出名次。</p>
 <div class="results">${tasks.map(t=>`<section><div><b>${esc(t.title)}</b><span>规划 ${seconds(t.planMs)}</span></div>
 <div><strong>Sol</strong><span>${t.pass}/${t.total} · 合计 ${seconds(t.planMs+t.workMs)}</span></div>
 <div><strong>Flash</strong><span>缺测 · ${esc(t.flash)}</span></div></section>`).join("")}</div>
 <p>双 Codex 的两题合计 ${tokens.toLocaleString("en-US")} 个输入与输出 token。用量来自网关，无法直接换算为订阅额度。</p>
 <p>Go 首次测试漏带会话标识，第二次返回 200 但未取得可评分答案。两项缺测均不计零分，无法据此比较两组的速度和质量。</p>
 <div class="tip">合计时间含规划与执行。这是脚本分派的短题，未评估长上下文、真实仓库或宿主自动委派。查看结果不会调用模型。</div>`);
}
const windowChoices=[
 ["current","沿用当前",null],["balanced","日常 · 128K / 256K",[128000,256000]],
 ["large","大项目 · 272K / 500K",[272000,500000]]
];
function windowOptions(){
 const matches=["astra-sol","astra-dp"].map(getPlan).some(t=>available(t)&&roles.every(r=>t[r].id===draft[r].id))||
   (picked("planner")?.kind==="codex"&&picked("executor")?.directDeepSeek);
 if(!matches)return [];
 return windowChoices.filter(([,,sizes])=>!sizes||roles.every((r,i)=>picked(r).options.includes(sizes[i])));
}
function windows(){
 const options=windowOptions();
 if(options.length<2)return "";
 const active=options.find(([,,ns])=>roles.every((r,i)=>ns?ns[i]===contextOf(r):contextOf(r)===picked(r).tokens));
 const selected=active?.[0]||"";
 return `<div class="windows">
 <div class="micro">上下文上限 · 思考 / 工作（同模型的其他会话也会受影响）</div>
 <div class="filters">${options.map(([id,title])=>btn("windows",title,selected===id?"selected":"",id)).join("")}</div>
 </div>`;
}
function routeStatus(){
 const status={
   empty:["请选择分工","选择思考模型和工作模型后，保存你的第一套方案。","models","选模型"],
   review:["模型待核对","旧设置或目录顺序有变化。请从下方选择原方案，核对来源后保存。","models","重新选择"],
   native:["反重力原生","新建编排器会话，在模型菜单核对所选模型。","help","使用说明"],
   offline:["连接待检查","请在「我的模型」检查网关及模型权限。","services","检查连接"],
   undetected:["未检测到桌面路由","先看反重力模型菜单。缺少模型时，保存工作并退出，再用「带路由打开反重力.cmd」启动。","routingHelp","查看步骤"],
   unverified:["等待会话验证","新建编排器会话，在 Studio 活动中核对实际模型和回退。","studio","查看 Studio"],
   demo:["离线模拟","这里仅预览分工，正式版会提醒你检查新会话。","help","使用说明"]
 }[s.routeState];
 if(!status)return "";
 const [label,detail,action,title]=status;
 return `<div class="routeStatus ${["review","undetected","offline"].includes(s.routeState)?"attention":""}" role="status"><div><b>${esc(label)}</b><p>${esc(detail)}</p></div>${btn(action,title,"link")}</div>`;
}
function routingHelp(){
 dialog("怎样确认模型已生效",`<ol><li>在反重力新建编排器会话，核对模型菜单。如果两个模型都在，可直接走第 3 步。</li><li>模型缺失时，先在 Studio 保存并应用目录。保存工作，完全退出反重力，再从下方安装目录双击「带路由打开反重力.cmd」。</li><li>需要验证时，用无隐私的小任务测试。外部调用可能计费。查看同一会话的 Studio 活动，核对两个角色和回退。</li></ol>${codeBlock("installDir","安装目录","%USERPROFILE%\\.gemini\\config\\plugins\\orchestrator-router")}<div class="pageFoot">${btn("close","知道了","primary")}</div>`);
}
function home(){
 const active=[current(0),current(1)],valid=active.every(Boolean);
 const issue=active.find(m=>m?.problem)?.problem;
 const library=s.plans.filter(t=>listFilter==="mine"?!t.rank:listFilter==="ready"?!t.issue:true);
 return `<section class="hero">
   ${art()}
   <div class="heroMain"><div class="overline"><span class="signal ${valid&&!issue?"live":""}"></span>${s.needsReview?"待核对模型位置":valid?"桌面已保存":"尚未配置"} ${s.synced?"<em>·</em> CLI 已同步":""}</div>
    <h2>${esc(s.activeTitle)}</h2>
    <div class="flex heroButtons">${btn("tune",icon("edit")+(valid?"调整模型":"选择模型"),"glassBtn")}
      ${s.undo?btn("undo",icon("undo")+"撤销","plain"):""}</div>
   </div>
   <div class="route">${modelBlock(active[0],"planner")}<span class="arrow">${icon("arrow")}</span>${modelBlock(active[1],"executor")}</div>
 </section>
 ${issue||s.configIssue?`<div class="inlineWarn">${esc(issue||s.configIssue)}${btn("services","检查接入","link")}</div>`:""}
 ${routeStatus()}
 <div class="headrow"><h2>常用方案</h2><span class="micro">${s.plans.filter(x=>!x.issue).length} / ${s.plans.length} 可选</span><span class="space"></span>${btn("import","导入","plain")}${btn("create",icon("plus")+"新建方案","primary")}</div>
 ${s.plans.some(t=>!t.rank)?`<div class="filters">${[["all","全部"],["mine","我的方案"],["ready","可用"]].map(([id,t])=>btn("filter",t,id===listFilter?"selected":"",id)).join("")}</div>`:""}
 <div class="plans">${library.map(planRow).join("")||callout("还没有自定义方案。点击「新建方案」选择模型。")}</div>
 <div class="foot"><label class="tick"><input type="checkbox" id="sync" ${draft.sync?"checked":""} ${s.canSync?"":"disabled"}>同步 CLI</label>
   <span>${s.canSync?"切换后请新建编排会话":"未检测到 CLI，可仅用桌面版"}</span>
 </div>`;
}
function planRow(t){
 const inUse=t.current&&(!draft.sync||t.cliMatch);
 const wants=s.needsReview||t.changedRoute||roles.some(r=>t[r].tokens&&t[r].tokens!==find(t[r].id)?.tokens);
 const selected=t.id===s.activePlan;
 const right=t.issue?btn("setupPlan","接入","quiet",t.id,false,t.issue):inUse?`<span class="using">${icon("check")}已选</span>`:btn(wants?"review":"quick",wants?"确认":t.current?"同步":"切换","quick",t.id);
 return `<article class="plan ${selected?"selected":""}">
  <button class="details" data-act="details" data-id="${esc(t.id)}" title="查看方案和模型设置">
   <span class="rank">${t.rank?String(t.rank).padStart(2,"0"):icon("planner")}</span>
   <span class="text"><b>${esc(t.name)}</b><span class="sub">${esc(compact(t.labels[0]))} <span>→</span> ${esc(compact(t.labels[1]))}</span></span>
  </button>${right}</article>`;
}
function wizard(){
 if(step===1)return services();
 return `<ol class="steps">${["选择服务","分配模型","核对并保存"].map((name,i)=>`<li class="${i+1===step?"now":i+1<step?"done":""}"><button data-act="step" data-id="${i+1}" ${i+1>step?"disabled":""}><b>${i+1<step?icon("check"):i+1}</b>${name}</button></li>`).join("")}</ol>
 ${step===2?models():review()}`;
}
function service(type,title,desc,status,act,cta){
 return `<article class="service ${type}"><div class="flex"><i class="roleIcon">${icon(type)}</i><h3>${title}</h3></div>
 <p>${desc}</p><div class="spread"><span class="small ${status?"good":""}">${status?icon("check")+esc(status):"未接入"}</span>${btn(act,cta,"secondary",type)}</div></article>`;
}
function services(){
 const g=s.gateway;
 const connected=s.custom.map(x=>x.name).join("、");
 const note=!g.online?g.error||"使用 Codex、Go 或自定义 API 时启动。仅用原生模型可跳过。":"外部服务由本机网关连接，调用可能产生费用。";
 return `<section class="intro">${art()}<div><h2>从已有的模型开始</h2><p>选一个服务，或把两个模型搭配起来。只用反重力自带的模型可跳过网关。</p></div></section>
 ${routeGuide()}
 <div class="headrow"><h2>连接与权限</h2><span class="micro">按需接入</span></div>
 <div class="connectBar"><div><b>${g.online?"本地网关已连接":"本地网关"} · 127.0.0.1:${g.port}</b><p>${esc(note)}</p></div>
 ${g.online?btn("studio","打开 Studio "+icon("external"),"secondary"):g.canStart?btn("start","启动网关","primary"):btn("refresh","重新检测","secondary")}</div>
 ${s.configIssue?callout(s.configIssue,true):""}
 <div class="services">
 ${service("native","反重力原生","先看宿主能选的模型。用已有的 Google 账号起步。","使用宿主账号","native","仅用原生")}
 ${service("codex","ChatGPT · Codex","Plus 或 Pro 在 Studio 登录。可选模型由账号与目录决定。",g.account?"已连接":"","codex",g.account?"使用 Codex":"连接账号")}
 ${service("api","自定义 API",esc(connected)||"DeepSeek 官方、其他国产或自建服务。需支持 Chat Completions 或 Responses。",s.custom.length?s.custom.length+" 个服务":"","api","添加 API")}
 ${service("go","OpenCode Go","只填 OpenCode Go 签发的 Key。可选模型以 Go 目录为准。",g.go?"已配置":s.goKey?"已保存 Key":"","go",g.go?"使用 Go":s.goKey?"管理连接":"填写 Key")}
 </div>
 ${requestNote?callout(requestNote):""}
 <div class="pageFoot"><span class="small">目录中共 ${s.modelsCount} 个候选模型 · 含原生示例</span>${btn("models","选择模型 "+icon("arrow"),"primary")}</div>
 <div class="tip">连接结果由本机配置和网关状态判断。登录完成后返回本页刷新。模型权限以实际响应为准。</div>`;
}
function modelField(r){
 const m=picked(r);
 const families=new Map();
 for(const x of s.items){
  if(!x.allowed.includes(r)||(x.problem&&x.id!==m?.id))continue;
  if(!families.has(x.family))families.set(x.family,x);
 }
 const bySource=new Map();
 for(const x of families.values()){
   if(!bySource.has(x.source))bySource.set(x.source,[]);
   bySource.get(x.source).push(x);
 }
 const list=[...bySource.entries()].sort((a,b)=>Number(a[0]==="Antigravity")-Number(b[0]==="Antigravity"))
 .map(([source,ms])=>`<optgroup label="${esc(source)}">${ms.map(v=>opt(v.family,v.label,m?.family===v.family,!!v.problem)).join("")}</optgroup>`).join("");
 const variants=s.items.filter(x=>same(x,m)&&x.allowed.includes(r));
 const n=contextOf(r);
 return `<section class="modelCard ${r}"><div class="flex"><i class="roleIcon">${icon(r)}</i><h3>${roleName(r)}</h3><span class="space"></span>${pill(m?.source||"待选择")}</div>
 <p>${r==="planner"?"分析需求、拆解任务、复核结果":"接收委派、执行修改、运行测试"}</p>
 ${field("模型",`<select id="${r}-model">${m?"":opt("","请选择模型",true)}${list}</select>`)}
 <div class="two">
 ${field("推理强度",`<select id="${r}-effort" ${variants.length<2?"disabled":""}>${variants.map(x=>opt(x.id,level(x)+(x.level?" · "+x.level:""),m.id===x.id)).join("")}</select>`)}
 ${field("上下文窗口",`<select id="${r}-tokens" ${!m?.tokens||m.options.length<=1?"disabled":""}>${m?.tokens?m.options.map(v=>opt(v,money(v)+(v===m.cap?" · 上限":""),v===n)).join(""):opt("","宿主管理",true)}</select>`)}
 </div>
 ${m?.tokens?`<div class="meter"><i style="width:${100*n/m.cap}%"></i></div><div class="spread small"><span>${money(n)} / ${money(m.cap)} tokens</span>${n!==m.tokens?btn("resetCap","恢复当前值","link",r):"当前窗口"}</div>`:`<div class="tip">上下文由宿主或服务商管理。</div>`}
 ${m?.problem?callout(m.problem,true):""}</section>`;
}
function models(){
 const presets=[["carbon-helium","原生 Gemini"],["astra-sol","双 Codex"],["astra-dp","Codex + Go"]];
 const bad=roles.some(r=>!fitsRole(picked(r),r));
 return `<div class="headrow"><h2>选择分工</h2>${draft.edit?pill("编辑方案"):""}<span class="space"></span>${btn("services","管理服务","link")}</div>
 <details class="quickExamples"><summary>查看内置组合</summary>
 <div class="filters templates">${presets.map(([id,label])=>{
   const t=getPlan(id);return btn(available(t)?"template":"setupPlan",label+(t.issue?" · 接入":""),roles.every(r=>draft[r].id===t[r].id)?"selected":"",id);
 }).join("")}</div>
 </details>
 ${windows()}
 <div class="models">${modelField("planner")}${modelField("executor")}</div>
 <div class="tip">${same(picked("planner"),picked("executor"))?"两个角色选了同一模型，上下文会联动。":"先沿用当前窗口。材料放不下时，先精简输入，再单独调大需要读长文的角色。"}</div>
 <div class="pageFoot">${btn("services",icon("back")+"接入服务","plain")}${btn("review","确认路由 "+icon("arrow"),"primary","",bad)}</div>`;
}
function checkboxes(){
 return `<div class="checklist">
 <label class="tick"><input id="sync" type="checkbox" ${draft.sync?"checked":""} ${s.canSync?"":"disabled"}> 同步到 agy CLI ${s.canSync?"":"（未安装）"}</label>
 <label class="tick"><input id="store" type="checkbox" ${draft.store?"checked":""}> ${draft.edit?"更新已保存的方案":"同时保存为常用方案"}</label>
 ${draft.store?`<input id="planName" maxlength="28" aria-label="方案名称" placeholder="给方案起个名字" value="${esc(draft.name)}">`:""}
 </div>`;
}
function review(){
 const ms=roles.map(picked),g=s.gateway;
 if(ms.some((m,i)=>!fitsRole(m,roles[i])))return callout("所选模型暂不可用，请重新选择。",true)+btn("models","返回选模型","primary");
 const changes=changed();
 const label=routeName(ms);
 return `<div class="headrow"><h2>${label}</h2><span class="space"></span>${btn("models",icon("edit")+"调整","plain")}</div>
 <section class="box path">
 <div class="entry">${icon("flow")} Google Antigravity <span>→</span> ${byom()?"本地网关 · "+g.port:"原生编排器"}</div>
 <div class="route">${modelBlock(ms[0],"planner",contextOf("planner"))}<span class="arrow">${icon("arrow")}</span>${modelBlock(ms[1],"executor",contextOf("executor"))}</div>
 ${usageNote(ms)}
 ${ms.some(m=>m.routeHost)?`<p class="endpoint">${ms.map((m,i)=>m.routeHost?roleName(roles[i])+" · "+esc(m.routeHost):"").filter(Boolean).join("　")}</p>`:""}
 ${getPlan(draft.base)?.changedRoute?callout("这份方案来自旧版，或服务地址、别名有变化。请确认服务地址与模型后更新方案。",true):""}
 <p>使用「编排器」新建会话。思考模型决定是否分派工作。${byom()&&g.fallback?"当前网关允许失败回退，实际命中请看 Studio 活动。":""}</p>
 </section>
 ${changes.length?`<section class="confirmContext"><b>以下模型的共享窗口会改变</b>
 ${changes.map(r=>`<div class="spread"><span>${modelName(picked(r))}</span><b>${money(picked(r).tokens)} → ${money(contextOf(r))}</b></div>`).join("")}
 <label class="tick"><input type="checkbox" id="allowContext" ${draft.allowContext?"checked":""}>我了解这会影响使用相同模型的其他会话</label></section>`:""}
 ${s.needsReview?callout("升级或目录变化后，旧模型的位置无法确认。请按上方来源核对两个角色。保存后若无法识别原模型，撤销会停止。",true):""}
 ${checkboxes()}
 ${!s.desktop?callout("请先初始化桌面版。仍可保存方案。",true):""}
 <div class="pageFoot wrap">${btn("launch",icon("terminal")+"临时 CLI","plain","",!s.cli||!!changes.length)}
 <div class="flex wrap">${draft.store?btn("save","只保存方案","secondary"):""}${btn("apply",icon("check")+(s.needsReview?"核对并保存":"应用组合"),"primary","",!s.desktop||!!changes.length&&!draft.allowContext)}</div></div>
 <p class="tip">临时 CLI 不改变默认组合，沿用网关当前上下文。${byom()&&!g.hostRoute?"若新会话缺少 BYOM 模型，请从「使用与 Body」查看启动方式。":""}</p>`;
}
const codeBlock=(id,label,value)=>`<div class="headrow"><h3>${label}</h3>${btn("copy",icon("copy")+"复制","link",id)}</div><pre id="${id}" tabindex="0">${esc(value)}</pre>`;
function portable(pair,plan){
 const data={format:"antigravity-router/v2"};
 for(const [i,r] of roles.entries()){
   const m=pair[i];
   data[r]={service:m.kind,model:m.kind==="native"?m.cli:m.model,effort:m.effort,context:plan?.[r]?.tokens??m.tokens};
 }
 return JSON.stringify(data,null,2);
}
function importPlan(){
 const text=$("planData").value;
 let data;
 try{data=JSON.parse(text)}catch{throw Error("格式不正确，请粘贴从「使用与 Body」复制的方案 JSON。")}
 if(data?.format!=="antigravity-router/v2"||Object.keys(data).length!==3)throw Error("请选择插件导出的方案模板，直接粘贴 CLI 配置无法还原上下文。");
 const intent={};
 for(const r of roles){
   const d=data[r];
   if(!d||Object.keys(d).length!==4||!["codex","go","native","api"].includes(d.service)||typeof d.model!=="string"||typeof d.effort!=="string"||!Object.hasOwn(d,"context"))
     throw Error("方案缺少必要字段，或包含多余内容。请重新复制。");
   const matches=s.items.filter(m=>m.kind===d.service&&m.effort===d.effort&&(m.kind==="native"?m.cli:m.model)===d.model);
   if(matches.length!==1||!fitsRole(matches[0],r))throw Error(roleName(r)+"未找到唯一的可用匹配，请先在「我的模型」连接服务并检查强度。");
   const m=matches[0];
   if(d.context!==m.tokens&&!m.options.includes(d.context))throw Error(roleName(r)+"的上下文不在本机可用范围内，请先核对上限。");
   intent[r]={id:m.id,tokens:d.context};
 }
 if(same(find(intent.planner.id),find(intent.executor.id))&&intent.planner.tokens!==intent.executor.tokens)
    throw Error("同一模型的两个角色需要使用相同上下文。");
 setDraft(null,true);Object.assign(draft,intent,{name:"导入的方案",edit:"",allowContext:false});
 closeDialog();show("services",2);notify("已匹配本机模型。请检查强度和上下文，目前尚未应用。");
}
function help(){
 const t=getPlan(infoId)||getPlan(s.activePlan);
 const pair=roles.map((r,i)=>t?find(t[r].id):current(i));
 const candidates=roles.filter((r,i)=>pair[i]?.alias);
 if(!candidates.includes(bodyRole))bodyRole=candidates[0];
 const target=pair[roles.indexOf(bodyRole)];
 const settings=pair.every(Boolean)?JSON.stringify({orchestrator:{planner:pair[0].cli,executor:pair[1].cli}},null,2):"";
 const addr=target?"http://127.0.0.1:"+s.gateway.port+"/v1beta/models/"+encodeURIComponent(target.alias)+":generateContent":"";
 const text=bodyRole==="planner"?"请列出本次任务的验收标准。":"请按确认过的计划实现修改并测试。";
 return `<section class="box guide"><h2>按任务切换分工</h2>
 <p>思考模型负责计划与复核，工作模型收到委派后修改文件并运行测试。</p>
 ${btn("services","从我的订阅或 API 开始 "+icon("arrow"),"secondary")}
 <ol><li>先在反重力确认能选「编排器」。已有原生模型可直接使用，其他服务在「我的模型」按需连接。</li><li>从两张模型卡分别选择角色，窗口先保持原值。在「确认路由」检查材料去向。勾选保存并命名，可先点「只保存方案」。</li><li>应用后新建编排器会话。先用一段无隐私的示例，核对改动和测试。外部模型可在 Studio 活动里查看实际响应。简单任务可能只调用思考模型。</li></ol>
 <details><summary>有 Plus、Google AI Pro 和 DeepSeek，怎么选？</summary><p>在「多种服务」把思考设为原生、工作设为自定义 API，存成「日常改动」。再把思考换成 Codex，另存「难题复核」。如果拿的是 Go 的 Key，工作服务改选 OpenCode Go。每套分工只有两个角色，用不到的服务可以不接。</p></details>
 <details><summary>只有国产或团队 API，需要另买订阅吗？</summary><p>无需另接 Codex。反重力仍需有编排器入口。先用一个兼容 API 供两个角色选择。要用不同模型，可再接一个，在两张卡上分别选择。只支持聊天的接口可能无法执行工具操作。</p><p>服务名称方便自己辨认，协议、根地址、模型 ID 和上下文上限来自签发 Key 的平台。根地址不要带 /chat/completions 或 /responses。密钥只在本机接入页填写。</p></details>
 <details><summary>怎样控制用量和材料去向？</summary><p>窗口是容量上限。短任务先沿用现值。两个角色都走 Codex 时共用订阅，外部 API 另看服务商计费。使用团队代码前核对允许的服务、网关回退和子代理路由。插件不合并各家额度。</p></details>
 <details><summary>需要填写 Body 吗？</summary><p>日常使用只需在面板选模型。下方的 CLI 配置描述角色，Body 是给单个网关模型的请求示例。查看或复制不会消耗模型额度。</p></details>
 <details><summary>实测能说明哪组最适合我？</summary><p>两道合成 SQL 题只反映当次可评分结果。可以用同一道非私密任务检查不同方案的正确性、耗时和用量。实际测试可能计费。</p>${btn("evidence","查看实测记录","link")}</details>
 <details><summary>菜单中找不到模型？</summary><p>先到 Studio 保存并应用。保存工作、完全退出所有反重力窗口，再双击安装目录内的「带路由打开反重力.cmd」。它仅为新进程配置网关。按账号实际可用目录选择。</p>
 ${codeBlock("folder","安装目录","%USERPROFILE%\\.gemini\\config\\plugins\\orchestrator-router")}</details>
 <div class="flex wrap">${btn("studio","BYOM Studio "+icon("external"),"secondary","",!s.gateway.online)}${btn("quota","查询 CLI 额度","plain","",!s.cli)}</div><div id="usage" class="small"></div>
 </section>
 <section class="box dev"><h2>配置与请求示例</h2>
 ${field("查看方案",`<select id="infoId">${!s.activePlan?opt("","当前组合",!infoId):""}${s.plans.map(q=>opt(q.id,q.name,q.id===t?.id)).join("")}</select>`)}
 ${settings?`<details id="share"><summary>跨电脑复用方案</summary><p>在另一台电脑先接入相同模型，再点「我的方案 → 导入」。模板只包含服务类型、模型、强度和上下文。</p>${codeBlock("portable","方案模板",portable(pair,t))}</details>`+codeBlock("settings","CLI 组合配置",settings):callout("请先连接并选择两个模型。")}
 ${target?field("单模型请求",`<select id="bodyRole">${candidates.map(r=>opt(r,roleName(r)+" · "+pair[roles.indexOf(r)].label,r===bodyRole)).join("")}</select>`)+
 codeBlock("postURL","POST 地址",addr)+codeBlock("body","JSON Body",JSON.stringify({contents:[{role:"user",parts:[{text}]}]},null,2))+
 `<p class="tip">仅展示示例，不发送请求。网关鉴权由本机客户端提供。直接请求别名时取网关默认强度${target.defaultLevel?" "+esc(target.defaultLevel):""}。强度和上下文以服务商实际支持为准。</p>`:
 callout("原生模型由反重力管理。选择已接入的 API 方案后，可查看请求体。")}
 </section>`;
}
function dialog(title,content){
 const d=$("dialog");
 d.innerHTML=`<div class="headrow"><h2 id="modalTitle">${esc(title)}</h2>${btn("close",icon("close"),"iconbtn","",false,"关闭")}</div>${content}<p id="dialogError" class="error" role="alert" hidden></p>`;
 if(!d.open)d.showModal();
}
function closeDialog(){
 $("dialog").close();$("dialog").replaceChildren();formKind="";
}
function openConnection(kind){
 const go=kind==="go";
 formKind=kind;
 dialog(go?"连接 OpenCode Go":"添加兼容 API",`<form id="connection" autocomplete="off">
 ${go?`<p>使用 OpenCode Go 的 Key。将启用本地网关的 Go 服务，默认模型为 DeepSeek Flash。</p><code>https://opencode.ai/zen/go/v1</code>`:
 btn("fillDeepSeek","填入 DeepSeek 官方示例","secondary")+
 '<p>使用其他服务时按平台文档填写。确认模型支持工具调用。OpenCode Go 的 Key 请在 Go 卡片中填写。</p>'+
 field("服务名称",'<input name="name" required maxlength="32" placeholder="如 团队 API">')+
 field("协议",'<select name="api"><option value="openai-compatible">Chat Completions</option><option value="openai-responses">Responses</option></select>')+
 field("API 根地址",'<input name="url" type="url" required maxlength="350" placeholder="https://api.example.com/v1">')+
 field("模型 ID",'<input name="model" required maxlength="96" placeholder="服务商提供的模型标识">')+
 field("服务商支持的最大上下文（tokens）",'<input name="tokens" type="number" min="8192" max="4194304" required placeholder="按模型说明填写，如 128000">')}
 ${field("API Key",'<input type="password" name="key" autocomplete="new-password" minlength="6" maxlength="4096" required placeholder="只在本机输入">')}
 <label class="tick"><input name="confirm" type="checkbox" required><span>交给本机 agy-byom 网关保存并同步模型目录。网关会在本地配置中存储密钥。</span></label>
 <p class="tip">不会在这里调用模型或验证额度。可在 Studio 测试权限、添加更多模型和推理强度。</p>
 <div class="pageFoot">${btn("close","取消","plain")}<button type="submit" class="primary">保存并选模型 ${icon("arrow")}</button></div>
 </form>`);
}
function details(id){
 const t=getPlan(id);
 dialog(t.name,`<div class="detailList">${roles.map((r,i)=>find(t[r].id)?modelBlock(find(t[r].id),r,t[r].tokens):`<p>${roleName(r)} · ${esc(t.labels[i])}（未接入）</p>`).join("")}</div>
 ${t.issue?callout(t.issue,true):""}
 <div class="flex wrap">${btn("inspect","查看 Body","plain",id)}${!t.rank?btn("remove","移除方案","danger",id):""}</div>
 <div class="pageFoot">${btn("launch",icon("terminal")+"临时 CLI","plain",id,!!t.issue||!!t.changedRoute||!s.cli||roles.some(r=>t[r].tokens&&t[r].tokens!==find(t[r].id)?.tokens))}
 ${t.issue?btn("setupPlan","去接入","primary",id):btn("tunePlan",t.rank?"基于此方案调整":"编辑方案","primary",id)}</div>`);
}
function ask(title,message,action){
 confirmAction=action;
 dialog(title,`<p>${esc(message)}</p><div class="pageFoot">${btn("close","取消","plain")}${btn("confirm","确认","primary")}</div>`);
}
async function request(op,fields={}){
 const res=await window.sidecar.fetch("/api/"+op,{method:"POST",body:JSON.stringify({revision:s?.revision,...fields})});
 if(res.status===401)throw Error("插件会话已过期，请重新打开。");
 if(!res.ok)throw Error("插件服务暂时无法响应，请刷新。");
 const value=await res.json();
 if(value.error)throw Error(value.error);
 return value;
}
function fault(e){
 const text=e instanceof TypeError?"无法连接，请从反重力侧栏重新打开插件。":e.message;
 if($("dialog").open&&$("dialogError")){$("dialogError").hidden=false;$("dialogError").textContent=text}
 else notify(text,true);
}
function chooseAdded(provider){
 const item=s.items.find(t=>t.provider===provider&&!t.problem&&t.effort==="high")||s.items.find(t=>t.provider===provider&&!t.problem);
 if(!item){show("services");notify("已保存。请在 Studio 检查模型是否启用，再刷新。");return false}
 if(item.kind==="api")chosenApi=item.family;
 if(audience==="mix"&&guidePair().includes(item.kind)){
   const pair=previewPair(...guidePair());
   if(pair.every(Boolean)){openPair(pair);return true}
   show("services");return true;
 }
 openPair(previewPair(item.kind,item.kind,provider));
 return true;
}
async function run(op,fields={}){
 if(busy)return;
 busy=true;
 $("shell").setAttribute("aria-busy","true");
 $("view").inert=true;$("refresh").disabled=true;
 const form=$("connection");
 if(form)form.inert=true;
 let ack;
 try{
   if(op==="quota"){
     const v=await request(op);$("usage").textContent=v.pools.map(t=>t.join(" · ")).join("\n");return;
   }
   if(op!=="state"){
     ack=await request(op,fields);
     if(op==="launch"){closeDialog();notify(ack.message);return}
   }
   const old=s;
   s=await request("state");
   if($("dialog").open)closeDialog();
   if(!old||op!=="state"&&op!=="start"){
      setDraft(getPlan(s.activePlan));
      page=s.onboarding&&op!=="save"?"services":"home";step=1;
      if(op==="save")listFilter="mine";
      if(op==="apply"||op==="remove")listFilter="all";
   }else if(page==="services"&&step>1&&old.revision!==s.revision){
      step=2;
      draft.allowContext=false;
      for(const r of roles)if(!fitsRole(picked(r),r)){
         setDraft(getPlan("carbon-helium"));step=1;break;
      }else if(!picked(r).options.includes(draft[r].tokens))draft[r].tokens=null;
   }
   if(op==="connect"&&!chooseAdded(ack.provider))return;
   render();
   notify(ack?.message||(old&&old.revision!==s.revision?"已重新读取本机配置，请核对当前选择。":""));
   if(op!=="state")scrollTo(0,0);
 }catch(e){
   if(ack&&op!=="state"){closeDialog();notify(ack.message+" 请刷新核对。",true)}
   else fault(e);
   if(!s)$("view").innerHTML='<div class="skeleton">未读取到配置。请检查桌面与 CLI 设置后重新检测。</div>';
 }finally{
   if(form)form.inert=false;
   busy=false;$("shell").setAttribute("aria-busy","false");$("view").inert=false;$("refresh").disabled=false;
   if(refreshQueued){refreshQueued=false;run("state")}
 }
}
function studio(){
 if(!s.gateway.online){notify("请先启动网关。",true);return}
 awaitStudio=true;
 window.sidecar.ui.openExternal(s.gateway.studio);
}
function resume(){
 if(awaitStudio&&!document.hidden&&!$("dialog").open){
   awaitStudio=false;
   if(busy)refreshQueued=true;else run("state");
 }
}
window.addEventListener("focus",resume);
document.addEventListener("visibilitychange",resume);
function updateModel(r,key,value){
 let m=picked(r);
 if(key==="model"){
   const matches=choices(r).filter(x=>x.family===value);
   m=matches.find(x=>x.effort===x.defaultLevel)||matches.find(x=>x.effort==="high")||matches[0];
   const other=r==="planner"?"executor":"planner";
   if(!m)return;
   draft[r]={id:m.id,tokens:same(m,picked(other))?draft[other].tokens:null};
 }else if(key==="effort")draft[r].id=value;
 else if(key==="tokens"){
    for(const k of roles)if(same(m,picked(k)))draft[k].tokens=Number(value)||null;
 }
 draft.allowContext=false;
 render();$(r+"-"+key)?.focus({preventScroll:true});
}
async function copy(id,button){
 const el=$(id);
 try{await navigator.clipboard.writeText(el.textContent);button.textContent="已复制"}
 catch{const selection=getSelection(),range=document.createRange();range.selectNodeContents(el);selection.removeAllRanges();selection.addRange(range);button.textContent="按 Ctrl+C"}
 setTimeout(()=>{if(button.isConnected)button.innerHTML=icon("copy")+"复制"},1800);
}
function setupPlan(id){
 const t=getPlan(id);
 show("services");
 requestNote="「"+t.name+"」需要 "+[...new Set(t.types.map(titleFor))].join(" 和 ")+"。"+(t.issue||"");
 render();
}
function beginCustom(kind){
 if(!s.gateway.online){
   if(s.gateway.canStart)ask("启动本地网关","将在本机启动独立网关窗口。首次运行会创建不含凭据的配置，已有网关数据保持原样。",async()=>{
     await run("start");
     if(s.gateway.online)document.querySelector('.services [data-act="'+kind+'"]')?.click();
   });
   else notify(s.gateway.error||"请先检查本机网关。",true);
   return false;
 }
 return true;
}
document.addEventListener("submit",e=>{
 e.preventDefault();
 if(e.target.id!=="connection"||busy)return;
 const values=Object.fromEntries(new FormData(e.target));
 values.kind=formKind;values.confirm=values.confirm==="on";values.tokens=Number(values.tokens);
 run("connect",values);
});
document.addEventListener("input",e=>{if(e.target.id==="planName")draft.name=e.target.value});
document.addEventListener("change",e=>{
 const id=e.target.id,[r,k]=id.split("-");
 if(ids.has(r)){updateModel(r,k,e.target.value);return}
 if(["sync","store","allowContext"].includes(id)){
   draft[id]=e.target.checked;
   render();$(id)?.focus({preventScroll:true});return;
 }
 if(id==="mixPlanner"||id==="mixWorker"||id==="chosenApi"){
   if(id==="mixPlanner")mixPlanner=e.target.value;
   if(id==="mixWorker")mixWorker=e.target.value;
   if(id==="chosenApi")chosenApi=e.target.value;
   render();$(id)?.focus({preventScroll:true});return;
 }
 if(id==="infoId"){infoId=e.target.value;render()}
 if(id==="bodyRole"){bodyRole=e.target.value;render()}
});
$("dialog").addEventListener("cancel",e=>{e.preventDefault();closeDialog()});
document.addEventListener("click",async e=>{
 const b=e.target.closest("button[data-act]");if(!b||busy)return;
 const a=b.dataset.act,id=b.dataset.id,t=s&&getPlan(id);
 if(a==="refresh"){await run("state");return}
 if(a==="dismiss"){notify();return}
 if(!s)return;
 try{
  if(a==="close"){closeDialog();return}
  if(a==="evidence"){evidence();return}
  if(a==="routingHelp"){routingHelp();return}
  if(a==="pairPreview"){
    const item=suggestedPairs().find(x=>x.pair[1].id===id);
    if(!item)throw Error("搭配已更新，请刷新后重选。");
    openPair(item.pair);
    if(item.pair[1].directDeepSeek&&!s.plans.some(t=>t.name===item.title)){
      draft.store=true;draft.name=item.title.slice(0,28);
    }
    return;
  }
  if(a==="fillDeepSeek"){
    const f=$("connection").elements;
    if(f.key.value||f.url.value||f.name.value||f.model.value||f.tokens.value){
      fault(Error("已有输入。请关闭后重新打开空白表单，再选择模板。"));return;
    }
    f.name.value="DeepSeek";f.api.value="openai-compatible";
    f.url.value="https://api.deepseek.com";f.model.value="deepseek-flash";f.tokens.value="1000000";
    f.confirm.checked=false;f.key.focus();return;
  }
  if(a==="audience"&&Object.hasOwn(guides,id)){
    audience=id;render();document.querySelector(".paths .selected")?.focus({preventScroll:true});return;
  }
  if(a==="guided"){
    const kinds=guidePair(),pair=previewPair(...kinds);
    const idx=pair.findIndex(m=>!m||m.problem);
    if(idx<0){openPair(pair);return}
    const link=document.querySelector('.services [data-act="'+kinds[idx]+'"]');
    link?.scrollIntoView({block:"center"});link?.focus({preventScroll:true});
    notify("请先连接对应服务并启用模型，再回到上方预览。");return;
  }
  if(a==="windows"){
    const choice=windowOptions().find(([key])=>key===id);
    if(!choice)throw Error("上下文档位已变化，请重新选择。");
    roles.forEach((r,i)=>{draft[r].tokens=choice[2]?.[i]??null});
    draft.allowContext=false;render();
    document.querySelector('.windows .selected')?.focus({preventScroll:true});return;
  }
  if(a==="confirm"){closeDialog();await confirmAction?.();return}
  if(a==="home"){show("home");return}
  if(a==="services"){show("services");return}
  if(a==="help"||a==="inspect"){closeDialog();infoId=id||s.activePlan||"";show("help");return}
  if(a==="studio"){studio();return}
  if(a==="copy"){await copy(id,b);return}
  if(a==="details"){details(id);return}
  if(a==="remove"){ask("移除方案","移除「"+t.name+"」的收藏，当前模型和服务保持不变。",()=>run("remove",{id}));return}
  if(a==="undo"){ask("撤销最近应用","恢复上次应用前的「"+s.undo+"」。"+(s.undoContext?"同时恢复网关共享上下文。":"")+"如果设置已被其他程序更改，将停止撤销。",()=>run("undo",{allowContext:true}));return}
  if(a==="filter"){listFilter=id;render();return}
  if(a==="start"||a==="quota"){await run(a);return}
  if(a==="step"){show("services",Number(id));return}
  if(a==="setupPlan"){closeDialog();setupPlan(id);return}
  if(a==="models"){if(page==="home"){const sync=draft.sync;setDraft(getPlan(s.activePlan));draft.sync=sync}show("services",2);return}
  if(a==="import"){
    dialog("导入方案",`<p>在「? → 跨电脑复用方案」复制模板。请勿粘贴密钥或网关配置。</p>
    <textarea id="planData" aria-label="方案 JSON" maxlength="4096" spellcheck="false" rows="9" placeholder="粘贴方案 JSON"></textarea>
    <div class="pageFoot">${btn("close","取消","plain")}${btn("parse","预览方案 "+icon("arrow"),"primary")}</div>`);
    return;
  }
  if(a==="parse"){importPlan();return}
  if(a==="create"||a==="tune"||a==="tunePlan"||a==="template"){
    closeDialog();
    const prev=draft;
    const chosen=t||getPlan(s.activePlan);
    setDraft(chosen,a==="create");
    if(a==="create"){draft.edit="";draft.name=""}
    if(a==="template"){draft.store=prev.store;draft.name=prev.name;draft.edit=prev.edit}
    draft.sync=prev.sync;show("services",2);return;
  }
  if(a==="quick"){
    if(s.needsReview||t?.changedRoute){setDraft(t);show("services",3);return}
    await run("apply",{planId:id,sync:draft.sync});return
  }
  if(a==="resetCap"){updateModel(id,"tokens","");return}
  if(a==="review"){
    if(t){const sync=draft.sync;setDraft(t);draft.sync=sync}
    show("services",3);return;
  }
  if(a==="apply"||a==="save"||a==="launch"){
    if(a!=="launch"&&draft.store&&!draft.name.trim()){$("planName")?.focus();notify("请给方案起一个名字。",true);return}
    await run(a,t?{planId:id}:{...draft,reviewed:step===3&&a==="apply"});return;
  }
  if(a==="native"){setDraft(getPlan("carbon-helium"));show("services",2);return}
  if(["codex","go","api"].includes(a)){
    if(!beginCustom(a))return;
    if(a==="codex"){
      if(s.gateway.account){
        const pair=previewPair("codex","codex");
        if(!pair.every(Boolean)){
          if(pair.some(Boolean)){openPair(pair.map((m,i)=>m||find(getPlan("carbon-helium")[roles[i]].id)));notify("Codex 仅有一个角色可选。另一角色暂用原生示例，请核对后选择。");return}
          notify("订阅已连接，请在 Studio 启用一个可用的 Codex 模型。",true);return
        }
        openPair(pair);
      }else{
        dialog("使用 ChatGPT 订阅",`<ol><li>在 BYOM Studio 打开「连接」，添加自己的 ChatGPT 账号。</li><li>在模型页启用可用模型及推理强度，保存并应用。</li><li>回到插件检查连接状态，再选择两个角色。</li></ol><p>第三方网关在本机保存登录信息。请自行完成授权，无需将令牌粘贴到本插件。</p>
        <div class="pageFoot">${btn("close","返回","plain")}${btn("auth","打开 Studio "+icon("external"),"primary")}</div>`);
      }
    }else if(a==="go"&&s.gateway.go)chooseAdded("opencode-go");
    else if(a==="go"&&s.goKey)studio();
    else openConnection(a);
    return;
  }
  if(a==="auth"){closeDialog();studio()}
 }catch(e){fault(e)}
});
run("state");
