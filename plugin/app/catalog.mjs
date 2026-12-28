import fs from "node:fs";
import {createHash} from "node:crypto";
import {computeByomSlots,ORCHESTRATOR_PRESETS,NATIVE_SLOTS} from "./presets_engine.mjs";

export const roles=["planner","executor"];
export const fingerprint=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0,24);
export const safeString=x=>typeof x==="string"?x.replace(/[\x00-\x1f]/g," ").slice(0,115):"";
export const modelKey=(provider,id)=>fingerprint([provider,id]);
const key=(provider,id,effort)=>fingerprint([provider,id,effort||""]);
const nativeId=id=>"native-"+id;
const refId=r=>r.kind==="native"?nativeId(r.nativeKey):key(r.providerId,r.modelId,r.effortKey);
const familyName=name=>name.replace(/\s*\((?:Low|Medium|High|Extra|Max|XHigh|Ultra)\)$/i,"");
const sizes=[16000,32000,64000,96000,128000,200000,256000,272000,500000,512000,1000000];
// Static, offline evidence. Missing answers have no score. See bench/README.md.
const study={
  date:"2026-12-28",attempts:6,
  tasks:[
    {title:"区间归并",planMs:30026,workMs:27587,pass:40,total:40,input:1218,output:2524,flash:"HTTP 400"},
    {title:"受限路径",planMs:40117,workMs:40379,pass:40,total:40,input:1387,output:3568,flash:"未取得可评分答案"}
  ]
};
// A local slot is positional. Only a binding from a previous apply can identify an external model.
function nativeRoles(name){
  if(name.startsWith("gemini-4-neon-"))return roles;
  return [name.startsWith("gemini-4-carbon-")||name.startsWith("claude-opus-")?"planner":"executor"];
}
function hostName(base){
  try{return new URL(base).host}catch{return ""}
}
function providerRoles(m){
  if(!Array.isArray(m.roles)||!m.roles.length)return roles;
  return roles.filter(r=>m.roles.includes(r)||(r==="planner"&&m.roles.includes("orchestrator")));
}
export function identified(items,slot,role,binding){
  const m=items.find(x=>x.slot===slot);
  if(!m?.allowed.includes(role))return null;
  return m.kind==="native"||m.stamp===binding?.[role]?m:null;
}
function models(cfg,g,book){
  const all=[];
  for(const [nativeKey,t] of Object.entries(NATIVE_SLOTS)){
    all.push({id:nativeId(nativeKey),family:"ag:"+t.label,label:t.label,cli:t.cliLabel,effort:t.effort,
      allowed:nativeRoles(nativeKey),source:"Antigravity",slot:t.slot,kind:"native",problem:"",tokens:null,cap:null,options:[]});
  }
  let slots;
  try{slots=computeByomSlots(cfg).bySlot}
  catch{return all}
  for(const t of slots.values()){
    const prov=cfg.providers.find(a=>a.id===t.providerId);
    const m=prov?.models?.find(a=>a.id===t.modelId);
    if(!m||!t.label||!t.cliLabel||!prov?.id)continue;
    const group=modelKey(prov.id,m.id);
    const original=book.limits?.[group];
    const tokens=Number.isSafeInteger(m.contextWindow)&&m.contextWindow>0?m.contextWindow:null;
    const cap=original?.last===tokens&&original?.signature===fingerprint([prov.api,prov.baseUrl,m.id,m.alias])
      ?Math.max(original.cap,tokens):tokens;
    const options=cap?[...new Set([...sizes.filter(n=>n<=cap&&n>(m.defaultMaxOut||0)),cap,tokens])].sort((a,b)=>a-b):[];
    const codex=prov.auth==="chatgpt-oauth"||prov.id==="chatgpt-sub";
    const go=prov.id==="opencode-go";
    const kind=codex?"codex":go?"go":"api";
    const alias=m.alias||m.id;
    const allowed=providerRoles(m);
    const stamp=fingerprint([t.slot,prov.id,prov.api,prov.baseUrl,m.id,alias,t.effortKey||""]);
    let problem="";
    if(!g.online)problem=g.error||"请先启动本地网关";
    else if(codex&&!g.account)problem="请在 Studio 连接 ChatGPT，或检查账号冷却状态";
    else if(!codex&&prov.auth!=="none"&&!prov.apiKey&&!prov.apiKeyEnv&&!prov.keys?.length)
      problem="请在 Studio 为 "+safeString(prov.name||prov.id)+" 配置凭据";
    else if(!g.names?.includes(prov.id+"/"+alias))problem="网关目录尚未同步，请在 Studio 保存并应用";
    else if(prov.id.length>120||m.id.length>110||t.cliLabel.length>115)problem="模型名称过长，请在 Studio 设置简短别名";
    all.push({id:key(prov.id,m.id,t.effortKey),family:group,label:safeString(t.label),
      source:codex?"Codex":go?"OpenCode Go":safeString(prov.name||prov.id),kind,
      effort:safeString(t.effortKey)||"默认",level:safeString(t.effort),cli:safeString(t.cliLabel),slot:t.slot,
      alias:safeString(alias),defaultLevel:safeString(m.thinking?.defaultLevel),provider:safeString(prov.id),
      model:safeString(m.id),tokens,cap,options,problem,allowed,stamp,
      routeHost:hostName(prov.baseUrl),destination:fingerprint([prov.id,prov.api,prov.baseUrl,m.id,alias]),
      directDeepSeek:kind==="api"&&/^https:\/\/api\.deepseek\.com(?:\/v1)?\/?$/i.test(prov.baseUrl)&&/^deepseek-/.test(m.id)});
  }
  const counts=new Map(),ids=new Map();
  for(const t of all){
    counts.set(t.cli,(counts.get(t.cli)||0)+1);
    ids.set(t.id,(ids.get(t.id)||0)+1);
  }
  for(const t of all){
    t.unique=counts.get(t.cli)===1;
    if(ids.get(t.id)!==1)t.problem="目录里存在重复模型，请检查服务及型号。";
  }
  return all;
}
function oldLabel(r){return r.kind==="native"?NATIVE_SLOTS[r.nativeKey].label:r.label}
export function catalog({p,desk,cli,cfg,book,g,configIssue,revision}){
  const items=models(cfg,g,book);
  const find=id=>items.find(t=>t.id===id);
  const slots=[desk?.userSettings?.orchestratorModel,desk?.userSettings?.orchestratorExecutorModel];
  const active=roles.map((role,i)=>identified(items,slots[i],role,book.binding)?.id||null);
  const needsReview=slots.some((slot,i)=>!!slot&&!active[i]);
  const hostRoute=!!g.online&&["CLOUD_CODE_URL","GOOGLE_GEMINI_BASE_URL","AICODE_ENDPOINT_URL"]
    .some(k=>process.env[k]==="http://127.0.0.1:"+g.port);
  const routeState=needsReview?"review":!active.every(Boolean)?"empty":
    active.every(id=>find(id).kind==="native")?"native":
    active.some(id=>find(id).problem)?"offline":hostRoute?"unverified":"undetected";
  const builtins=ORCHESTRATOR_PRESETS.map(t=>({
    id:t.id,rank:t.rank,name:t.title,
    planner:{id:refId(t.planner)},executor:{id:refId(t.executor)},
    labels:[oldLabel(t.planner),oldLabel(t.executor)],
    types:roles.map(r=>t[r].kind==="native"?"native":t[r].providerId==="chatgpt-sub"?"codex":"go")
  }));
  const saved=book.plans||[];
  const plans=[...saved,...builtins].map(t=>{
    const a=find(t.planner.id),b=find(t.executor.id);
    const changed=roles.some(r=>{
      const m=find(t[r].id);
      return t[r].tokens!=null&&m&&!m.options.includes(t[r].tokens);
    });
    const mismatch=!a?.allowed.includes("planner")?"思考模型不支持此分工":!b?.allowed.includes("executor")?"工作模型不支持此分工":"";
    const changedRoute=!t.rank&&roles.some((r,i)=>[a,b][i]?.destination&&t[r].destination!==[a,b][i].destination);
    const issue=!a||!b?"请先接入并启用这组模型和推理强度":a.problem||b.problem||mismatch||(changed?"原上下文档位已失效，请重新选择":"");
    return {...t,changedRoute,labels:[a?.label||t.labels[0],b?.label||t.labels[1]],
      types:[a?.kind||t.types?.[0],b?.kind||t.types?.[1]],issue,
      current:!changedRoute&&roles.every((r,i)=>active[i]===t[r].id&&(!t[r].tokens||t[r].tokens===find(active[i])?.tokens)),
      cliMatch:!!a&&!!b&&cli?.orchestrator?.planner===a.cli&&cli?.orchestrator?.executor===b.cli};
  });
  const selected=plans.find(t=>t.current);
  const cliReady=fs.existsSync(p.agy),providers=cfg?.providers||[];
  const userRoutes=providers.filter(a=>a?.enabled&&a.id!=="chatgpt-sub"&&a.id!=="opencode-go");
  const go=providers.find(x=>x.id==="opencode-go");
  const custom=userRoutes.map(z=>({name:safeString(z.name||z.id),count:new Set(items.filter(m=>m.provider===z.id).map(m=>m.family)).size}));
  const synced=active.every((id,i)=>id&&find(id)?.cli===cli?.orchestrator?.[roles[i]]);
  return {revision,items,plans,study,active,needsReview,routeState,activePlan:selected?.id||null,activeTitle:needsReview?"模型待核对":selected?.name|| (active.every(Boolean)?"自定义组合":"尚未选择"),
    synced,desktop:!!desk,cli:cliReady,canSync:cliReady||!!cli,syncDefault:book.sync===true,
    undo:book.steps?.at(-1)?.label||"",undoContext:!!book.steps?.at(-1)?.changes?.length,configIssue,custom,hasGo:!!go,goKey:!!(go?.apiKey||go?.apiKeyEnv),
    gateway:{online:!!g.online,port:g.port||24180,studio:g.online?g.studio:null,canStart:!!g.canStart,error:g.error||"",
      account:!!g.account,go:!!g.go,fallback:!!cfg?.routing?.fallbackEnabled,
      hostRoute},
    onboarding:!needsReview&&!saved.length&&(!active.every(Boolean)||(!fs.existsSync(p.history)&&active.every(id=>id.startsWith("native-"))&&!g.account&&!g.go&&!custom.length)),
    modelsCount:new Set(items.filter(t=>!t.problem).map(t=>t.family)).size};
}
export function resolve(s,data){
  const plan=data.planId?s.plans.find(t=>t.id===data.planId):data;
  if(!plan)throw Error("方案已变化，请刷新。");
  if(data.planId&&plan.changedRoute)throw Error("方案的服务地址或别名已变更，请先核对并更新方案。");
  const changes=new Map(),targets={};
  for(const r of roles){
    const item=plan[r],m=s.items.find(x=>x.id===item?.id);
    if(!m||m.problem)throw Error(m?.problem||"请先接入模型并检查推理强度。");
    const n=item.tokens??m.tokens;
    if(n!==m.tokens&&(!Number.isSafeInteger(n)||!m.options.includes(n)))throw Error("上下文超出已知范围。");
    if(targets.planner?.family===m.family&&targets.planner.chosen!==n)throw Error("同一模型共用上下文，请选择相同值。");
    if(!m.allowed.includes(r))throw Error(r==="planner"?"此模型不能用作思考模型，请重新选择。":"此模型不能用作工作模型，请重新选择。");
    if(n!==m.tokens)changes.set(m.family,{family:m.family,provider:m.provider,model:m.model,from:m.tokens,to:n,cap:m.cap});
    targets[r]={...m,chosen:n};
  }
  return {targets,changes:[...changes.values()]};
}
export function namedPlan(name,targets,id){
  if(typeof name!=="string"||!name.trim()||name.trim().length>28||/[\x00-\x1f]/.test(name))throw Error("请输入 1 至 28 个字的方案名。");
  return {id,name:name.trim(),labels:roles.map(r=>familyName(targets[r].label)),types:roles.map(r=>targets[r].kind),
    ...Object.fromEntries(roles.map(r=>[r,{id:targets[r].id,tokens:targets[r].chosen,destination:targets[r].destination}]))};
}
