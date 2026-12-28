import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {execFileSync,spawn} from "node:child_process";
import {setTimeout as delay} from "node:timers/promises";
import {read,defaultPaths} from "./presets_engine.mjs";
import {seed} from "./template.mjs";

export const root=fileURLToPath(new URL("../",import.meta.url));
export const host=path.join(root,"runtime","Host.exe");
export const binary=path.join(root,"runtime","agy-byom.exe");
export const gatewayHash="e6d7a80f77ab76c8e6ee80cfa7cc7c720c070fcc9a934ac07bf49e91ffa61f12";
export const sha=b=>createHash("sha256").update(b).digest("hex");
export const pinned=f=>fs.existsSync(f)&&fs.statSync(f).size===11105792&&sha(fs.readFileSync(f))===gatewayHash;
export const runOpts={windowsHide:true,encoding:"utf8",timeout:5000,stdio:["ignore","pipe","pipe"]};
export function endpoint(p=defaultPaths()){
  const cfg=read(p.byom),port=cfg?.server?.port??24180;
  if((cfg&&cfg.server?.host!=="127.0.0.1")||!Number.isInteger(port)||port<1||port>65535)
    throw Error("仅支持绑定到 127.0.0.1 的本机网关，请在 Studio 核对地址。");
  return {port,base:"http://127.0.0.1:"+port};
}
export function owner(port){
  let file;
  try{file=execFileSync(host,["owner",String(port)],runOpts).trim();}
  catch(e){throw Error(e.status===3?"端口绑定范围异常，已停止连接。":"未能核实本机端口归属。请检查 Windows 权限与运行文件。");}
  if(file && !pinned(file))throw Error("端口 "+port+" 由其他程序或不同版本占用。已保留现场，请核对 agy-byom 1.5.13。");
  return file;
}
export async function probe(p=defaultPaths()){
  try{
    const {port,base}=endpoint(p);
    if(!owner(port))return {online:false,port,canStart:true};
    const res=await fetch(base+"/api/v1/overview",{signal:AbortSignal.timeout(3000),redirect:"error"});
    if(!res.ok)throw Error("网关当前无法提供状态。");
    const o=await res.json();
    if(o.version!=="1.5.13"||!Array.isArray(o.models)||!o.configPath||
       path.resolve(o.configPath).toLowerCase()!==path.resolve(p.byom).toLowerCase())
      throw Error("正在运行的网关与当前配置不一致，未连接。");
    const cfg=read(p.byom);
    const names=o.models.filter(m=>m.enabled).map(m=>m.providerId+"/"+m.alias);
    const account=o.chatgptAccounts?.some(a=>!a.disabled&&a.status==="connected"&&!(a.cooldownUntil>Date.now()));
    const go=cfg?.providers?.find(m=>m.id==="opencode-go");
    const goConnected=!!(go?.enabled && (go.apiKey||go.apiKeyEnv||go.auth==="none"));
    return {online:true,port,studio:base+"/studio",names,account:!!account,go:goConnected,version:o.version};
  }catch(e){return {online:false,error:e.message.startsWith("端口")||/配置|网关|文件|绑定|权限/.test(e.message)?e.message:"网关响应异常，请检查后刷新。"}}
}
export function initialize(p=defaultPaths()){
  if(!pinned(binary))throw Error("网关文件校验失败，请重新获取完整包。");
  if(fs.existsSync(p.studio)&&read(p.studio)?.version!=="1.5.13")throw Error("发现其他版本的 BYOM Studio。请使用与其配套的网关，未覆盖现有插件。");
  if(fs.existsSync(p.byom)){endpoint(p);return false;}
  fs.mkdirSync(path.dirname(p.byom),{recursive:true});
  fs.writeFileSync(p.byom,JSON.stringify(seed(),null,2)+"\n",{mode:0o600,flag:"wx"});
  return true;
}
export async function startGateway(p=defaultPaths()){
  const g=await probe(p);
  if(g.online)return g;
  if(!g.canStart)throw Error(g.error);
  initialize(p);
  execFileSync(host,["gateway"],runOpts);
  for(let i=0;i<26;i++){
    await delay(350);const r=await probe(p);if(r.online)return r;
  }
  throw Error("网关尚未就绪，请看网关窗口的提示，再刷新本页。");
}
export function gatewayEnv(p){
  // The portable process receives only local runtime and network variables.
  const env={};
  for(const k of ["SystemRoot","WINDIR","APPDATA","LOCALAPPDATA","USERPROFILE","TEMP","TMP","HTTP_PROXY","HTTPS_PROXY","NO_PROXY","ALL_PROXY","ProgramData","ProgramFiles"])
    if(process.env[k])env[k]=process.env[k];
  return {...env,AGY_BYOM_CONFIG_DIR:path.dirname(p.byom),AGY_BYOM_NO_USER_ENV:"1",PATH:path.join(process.env.SystemRoot,"System32")};
}
export function routeEnv(p){
  const {base}=endpoint(p);
  const result=JSON.parse(execFileSync(binary,["env","--config",p.byom,"--json"],{...runOpts,env:gatewayEnv(p)}));
  const env={...process.env};
  for(const k of ["CLOUD_CODE_URL","GOOGLE_GEMINI_BASE_URL","AICODE_ENDPOINT_URL"]){
    if(result.env?.[k]!==base)throw Error("本地路由不一致，已中止。");
    env[k]=base;
  }
  if(!result.ok||!result.env.GOOGLE_API_KEY)throw Error("网关没有提供本地路由。");
  env.NO_PROXY=[env.NO_PROXY,"127.0.0.1","localhost","::1"].filter(Boolean).join(",");
  env.GOOGLE_API_KEY=result.env.GOOGLE_API_KEY;
  delete env.GEMINI_API_KEY;
  return env;
}
export function blocked(p,g){
  if(!p.available)return p.unavailableReason;
  if(!p.needs.length)return "";
  if(!g.online)return g.error||"请先启动本地网关";
  if(p.needs.includes("chatgpt")&&!g.account)return "请在 Studio 登录 ChatGPT 或检查账号冷却状态";
  if(p.needs.includes("opencode")&&!g.go)return "请在 Studio 配置 OpenCode Go 并启用";
  for(const f of [p.planner,p.executor])if(f.pool==="opencode"||f.pool==="chatgpt"){
    const key=(f.pool==="opencode"?"opencode-go/":"chatgpt-sub/")+f.label.toLowerCase();
    if(!g.names.includes(key))return "网关模型目录还未同步，请在 Studio 保存并应用。";
  }
  return "";
}
export function openDesktop(p,via){
  if(!p.app)throw Error("未找到桌面程序。请在官方页面完成安装。");
  const child=spawn(p.app,[],{shell:false,detached:true,stdio:"ignore",windowsHide:false,env:via?routeEnv(p):process.env});
  return new Promise((ok,no)=>{child.once("error",()=>no(Error("无法启动 Antigravity。")));child.once("spawn",()=>{child.unref();ok()})});
}
