import {read} from "./presets_engine.mjs";
import {fingerprint} from "./catalog.mjs";
import {seed} from "./template.mjs";

const different=()=>Error("Studio 中的模型已变化，请刷新并重新确认。");
export function lookup(cfg,c){
  const list=cfg.providers.filter(x=>x.id===c.provider);
  const matches=list[0]?.models.filter(x=>x.id===c.model);
  if(list.length!==1||matches?.length!==1)throw different();
  return matches[0];
}
async function api(g,cfg){
  if(!g.online||!Number.isInteger(g.port))throw Error("请先连接本地网关。");
  let res;
  try{
    res=await fetch("http://127.0.0.1:"+g.port+"/api/v1/config"+(cfg?"?sync=1":""),{
      method:cfg?"PUT":"GET",redirect:"error",signal:AbortSignal.timeout(16000),
      headers:{"Content-Type":"application/json"},body:cfg?JSON.stringify(cfg):undefined});
    if(!res.ok)throw Error();
    const body=await res.json();
    if(!body.config||!Array.isArray(body.config.providers))throw Error();
    return body;
  }catch{
    throw Error(cfg?"未收到网关保存确认。请先在 Studio 核对保存结果，再刷新。":"无法读取网关配置。请检查 Studio。");
  }
}
const version=x=>fingerprint(x);
export const signature=(cfg,c)=>{
  const prov=cfg.providers.find(x=>x.id===c.provider);
  const m=lookup(cfg,c);
  return fingerprint([prov.api,prov.baseUrl,m.id,m.alias]);
};
async function writeGateway(p,g,previous,mutate){
  const {config}=await api(g);
  // Mirror Studio's redacted GET -> PUT contract. Never forward disk credentials.
  if(version(read(p.byom))!==version(previous))throw different();
  const shape=c=>c.providers.map(x=>[x.id,x.enabled,x.baseUrl,x.models?.map(m=>[m.id,m.alias,m.contextWindow])]);
  if(version(shape(config))!==version(shape(previous)))throw different();
  mutate(config);
  const ack=await api(g,config);
  const now=read(p.byom);
  if(!ack.ok||!ack.synced||ack.syncError)throw Error("网关可能已保存，但反重力目录同步未完成。请在 Studio 核对并保存应用。");
  return now;
}
export async function setWindows(p,g,old,changes){
  if(!changes.length)return old;
  const now=await writeGateway(p,g,old,cfg=>{
    for(const c of changes){
      const model=lookup(cfg,c);
      if(model.contextWindow!==c.from||signature(cfg,c)!==c.signature)throw different();
      model.contextWindow=c.to;
    }
  });
  for(const c of changes)if(lookup(now,c).contextWindow!==c.to)throw Error("网关未确认新上下文，请先检查 Studio。");
  return now;
}
export const inverse=changes=>changes.map(c=>({...c,from:c.to,to:c.from}));
function cleanUrl(raw){
  let u;
  try{u=new URL(raw)}catch{throw Error("请输入完整 API 地址，包含 https:// 和服务商要求的路径。")}
  const local=["localhost","127.0.0.1","[::1]"].includes(u.hostname);
  if((u.protocol!=="https:"&&!(u.protocol==="http:"&&local))||u.username||u.password||u.search||u.hash||raw.length>350||/\/(responses|chat\/completions)\/?$/i.test(u.pathname))
    throw Error("请填 API 根地址。只接受 HTTPS 或本机 HTTP，地址中不含密钥、参数或单次请求路径。");
  return u.href.replace(/\/+$/,"");
}
export async function connect(p,g,previous,data){
  const go=data.kind==="go";
  if(!go&&data.kind!=="api")throw Error("未知连接方式。");
  const secret=typeof data.key==="string"?data.key.trim():"";
  if(secret.length<6||secret.length>4096||/[\s\x00-\x1f]/.test(secret))throw Error("请检查 API Key 是否完整。");
  if(data.confirm!==true)throw Error("请先确认将凭据交给本地网关保存。");
  let expected="";
  const after=await writeGateway(p,g,previous,cfg=>{
    if(go){
      const template=seed().providers[1],old=cfg.providers.find(x=>x.id===template.id);
      if(old&&(old.apiKeyEnv||previous.providers.find(x=>x.id===template.id)?.apiKey||
        old.baseUrl?.replace(/\/+$/,"")!==template.baseUrl||old.auth!=="bearer"||old.api!==template.api))
        throw Error("已有 Go 配置，请在 Studio 管理连接，未覆盖。");
      const target=old||template;
      target.enabled=true;target.apiKey=secret;
      if(!old)cfg.providers.push(target);
      expected=target.id;
    }else{
      const url=cleanUrl(data.url);
      const id=typeof data.model==="string"?data.model.trim():"";
      const name=typeof data.name==="string"?data.name.trim():"";
      if(!name||name.length>32||/[\x00-\x1f]/.test(name)||name.includes(secret))throw Error("请填写简短的服务名称。");
      if(!/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/.test(id)||id.includes(secret)||url.includes(secret))throw Error("模型 ID 请使用服务商提供的标识。");
      if(!["openai-compatible","openai-responses"].includes(data.api))throw Error("请选择受支持的协议。");
      const n=data.tokens;
      if(!Number.isSafeInteger(n)||n<8192||n>4194304)throw Error("请按服务商文档填写 8192 至 4194304 之间的上下文上限。");
      const pid="api-"+fingerprint([url,name,id]).slice(0,12);
      const alias=id.replace(/[^A-Za-z0-9._-]+/g,"-");
      if(cfg.providers.some(x=>x.id===pid||x.models?.some(m=>(m.alias||m.id)===alias)))throw Error("此模型别名已存在，请到 Studio 核对同名模型。");
      cfg.providers.push({id:pid,name,enabled:true,api:data.api,baseUrl:url,auth:"bearer",source:"manual",apiKey:secret,
        models:[{id,alias,name:id,enabled:true,inputs:["text"],reasoning:false,contextWindow:n,
          maxTokens:Math.min(16384,Math.floor(n/2)),defaultMaxOut:Math.min(8192,Math.floor(n/4)),supportsTools:true}]});
      expected=pid;
    }
  });
  if(!after.providers.some(x=>x.id===expected&&x.enabled&&x.apiKey))throw Error("连接未确认，请打开 Studio 核对。");
  return {message:"连接已保存。请在 Studio 测试实际可用性。",provider:expected};
}
