import fs from "node:fs";
import path from "node:path";
import {randomUUID} from "node:crypto";
import {execFileSync} from "node:child_process";
import {defaultPaths,transaction,read,snapshot,setPair,fetchQuota} from "./presets_engine.mjs";
import {host,runOpts,probe,startGateway} from "./gateway.mjs";
import {catalog,resolve,fingerprint,namedPlan,roles,identified} from "./catalog.mjs";
import {connect,signature,setWindows,inverse,lookup} from "./providers.mjs";

const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const outdated=()=>Error("设置已在其他窗口更新。请刷新后重新确认。");
const storage=p=>({...p,history:path.join(p.data,"router-v2.json")});
function load(p){
  const desk=read(p.desktop),cli=read(p.cli),book=read(p.history)||{plans:[],steps:[],limits:{}};
  if(!Array.isArray(book.plans)||!Array.isArray(book.steps)||!book.limits)throw Error("本地方案库格式异常，请先检查 router-v2.json。");
  let cfg=null,configIssue="";
  try{
    cfg=read(p.byom);
    if(cfg&&!Array.isArray(cfg.providers))throw Error();
    if(cfg?.providers.some(z=>!z||!Array.isArray(z.models)))throw Error();
  }catch{cfg=null;configIssue="网关配置无法读取，请在 Studio 核对。仍可使用原生方案。"}
  const revision=fingerprint([snapshot(desk,"desktop"),snapshot(cli,"cli"),book,cfg]);
  return {p,desk,cli,book,cfg,configIssue,revision};
}
function withBook(a,fn){
  transaction(a.p,(current,save)=>{
    if(!equal(current.history||{plans:[],steps:[],limits:{}},a.book))throw outdated();
    if(!equal(snapshot(current.desktop,"desktop"),snapshot(a.desk,"desktop"))||
       !equal(snapshot(current.cli,"cli"),snapshot(a.cli,"cli")))throw outdated();
    const b=structuredClone(a.book);
    fn(b,current,save);
    save("history",b);
  });
}
function updateLimits(b,changes){
  for(const c of changes){
    if(c.to===c.cap)delete b.limits[c.family];
    else b.limits[c.family]={cap:c.cap,last:c.to,signature:c.signature};
  }
}
function applyFields(b,current,save,targets,changes,s,sync){
  const fields={};
  for(const k of sync?["desktop","cli"]:["desktop"]){
    const before=snapshot(current[k],k);
    const after=roles.map(r=>[k==="desktop"?targets[r].slot:targets[r].cli]);
    if(equal(before,after))continue;
    const section=k==="desktop"?"userSettings":"orchestrator";
    const next=current[k]||{};
    fields[k]={before,after,noFile:!current[k],noSection:!next[section]};
    setPair(next,k,after);save(k,next);
  }
  const previous=b.binding||null;
  b.binding=Object.fromEntries(roles.map(r=>[r,targets[r].stamp??null]));
  b.sync=sync;
  if(Object.keys(fields).length||changes.length){
    b.steps=[...b.steps.slice(-19),{label:s.activeTitle,fields,changes,previous}];
    updateLimits(b,changes);
  }
}
function checkStep(a,step,s){
  if(!step)throw Error("没有可撤销的应用记录。");
  for(const [k,c] of Object.entries(step.fields)){
    if(!["desktop","cli"].includes(k)||!equal(snapshot(k==="desktop"?a.desk:a.cli,k),c.after))
      throw Error("模型字段已被其他程序更改，已停止撤销。");
  }
  // Do not restore an old external slot after a catalog reorder or a provider replacement.
  for(const [i,role] of roles.entries()){
    const old=step.fields.desktop?.before?.[i]?.[0];
    if(old&&!identified(s.items,old,role,step.previous))
      throw Error("原方案的模型位置或身份无法核对。请在「我的方案」重新选择，未覆盖当前设置。");
  }
  for(const c of step.changes)if(!a.cfg||lookup(a.cfg,c).contextWindow!==c.to||signature(a.cfg,c)!==c.signature)
    throw Error("上下文已被其他程序更改，已停止撤销。");
}
function restoreFields(b,current,save){
  const step=b.steps.pop();
  for(const [k,c] of Object.entries(step.fields)){
    const next=current[k],section=k==="desktop"?"userSettings":"orchestrator";
    setPair(next,k,c.before);
    if(c.noSection&&!Object.keys(next[section]).length)delete next[section];
    save(k,c.noFile&&!Object.keys(next).length?null:next);
  }
  if(step.fields.desktop)b.binding=step.previous||null;
  updateLimits(b,inverse(step.changes));
}
async function commit(a,changes,fn){
  let after=a.cfg,confirmed=false;
  try{
    if(changes.length){
      after=await setWindows(a.p,a.g,a.cfg,changes);
      confirmed=true;
    }
    if(after&&!equal(read(a.p.byom),after))throw outdated();
    withBook(a,fn);
  }catch(e){
    // Never compensate an edit made by Studio, or a write without an acknowledgement.
    if(confirmed){
      const now=read(a.p.byom);
      if(!equal(now,after))throw Error("网关已被其他窗口修改，未覆盖。请先核对 Studio 中的上下文。");
      try{await setWindows(a.p,a.g,now,inverse(changes))}
      catch{throw Error("模型与上下文未能完整保存，请先在 Studio 核对窗口大小，再刷新。")}
    }
    throw e;
  }
}
function savePlan(b,plan){
  if(b.plans.some(x=>x.id!==plan.id&&x.name===plan.name))throw Error("这个方案名已用，请换个名称。");
  if(!b.plans.some(x=>x.id===plan.id)&&b.plans.length>=40)throw Error("最多保存 40 套方案，请先移除不再使用的方案。");
  b.plans=[plan,...b.plans.filter(x=>x.id!==plan.id)];
}
export async function action(op,data={},paths=defaultPaths(),inspect=probe){
  const p=storage(paths);
  if(op==="start"){
    await startGateway(p);
    return {message:"网关已启动，选择服务后继续。"};
  }
  if(op==="quota"){
    if(!fs.existsSync(p.agy))throw Error("未找到 agy CLI。");
    const q=await fetchQuota({force:true});
    if(!q.ok||!q.pools.length)throw Error("暂时无法查询，请检查 CLI 登录状态。");
    return {pools:q.pools.map(t=>[t.group,t.window,t.remaining])};
  }
  const g=await inspect(p);
  const a={...load(p),g},s=catalog(a);
  if(op==="state")return s;
  if(data.revision!==a.revision)throw outdated();
  if(op==="connect"){
    if(!g.online||!a.cfg)throw Error("请先启动本地网关。");
    return connect(p,g,a.cfg,data);
  }
  if(op==="remove"){
    const old=a.book.plans.find(t=>t.id===data.id);
    if(!old)throw outdated();
    withBook(a,b=>{b.plans=b.plans.filter(t=>t.id!==old.id)});
    return {message:"已移除自定义方案，当前模型不变。"};
  }
  if(op==="undo"){
    const step=a.book.steps.at(-1);checkStep(a,step,s);
    if(step.changes.length&&data.allowContext!==true)throw Error("撤销涉及共享上下文，请先确认。");
    await commit(a,inverse(step.changes),restoreFields);
    return {message:"已恢复上次应用前的模型与上下文，请在新会话中核对。"};
  }
  if(!["apply","save","launch"].includes(op))throw Error("未知操作。");
  const {targets,changes}=resolve(s,data);
  const sync=data.sync===true&&s.canSync;
  if((op==="launch"||op==="apply"&&sync)&&roles.some(r=>!targets[r].unique))
    throw Error("CLI 检测到同名模型，请到 Studio 改为唯一名称，或只应用到桌面。");
  if(op==="launch"){
    if(!s.cli)throw Error("未检测到 agy CLI。");
    if(changes.length)throw Error("临时会话沿用当前上下文。请先应用上下文变更。");
    const pair=roles.map(r=>targets[r].id);
    try{execFileSync(host,["cli"],{...runOpts,env:{...process.env,PRESETS_CHOICE:"router-v2",ROUTER_SELECTION:JSON.stringify(pair)}})}
    catch{throw Error("无法打开临时 CLI，请检查运行文件。")}
    return {message:"已请求打开临时编排会话，默认设置保持不变。"};
  }
  let plan;
  if(data.store===true||op==="save"){
    if(data.edit&&!a.book.plans.some(t=>t.id===data.edit))throw outdated();
    plan=namedPlan(data.name,targets,data.edit||randomUUID());
    if(s.plans.some(t=>t.rank&&t.name===plan.name))throw Error("该名称已由内置方案使用，请换一个名称。");
    savePlan(structuredClone(a.book),plan);
    if(op==="save"){
      withBook(a,b=>savePlan(b,plan));
      return {message:"方案已保存，当前模型未改变。",id:plan.id};
    }
  }
  if(!s.desktop)throw Error("请先完成 Antigravity 桌面版初始化。");
  if(s.needsReview&&data.reviewed!==true)throw Error("检测到未核对的模型位置。请预览新分工，核对来源后再保存。");
  if(changes.length&&data.allowContext!==true)throw Error("这会调整同一网关模型的共享上下文，请先确认。");
  for(const c of changes)c.signature=signature(a.cfg,c);
  await commit(a,changes,(b,current,save)=>{
    if(plan)savePlan(b,plan);
    applyFields(b,current,save,targets,changes,s,sync);
  });
  const external=roles.some(r=>targets[r].kind!=="native");
  const hint=!external?"新建编排器会话，核对原生模型。":s.gateway.hostRoute?
    "请在新编排器会话核对实际模型。":"尚未检测到桌面路由，请先核对模型菜单。";
  return {message:"配置已保存"+(sync?"并同步到 CLI":"")+"。"+hint,id:plan?.id};
}
