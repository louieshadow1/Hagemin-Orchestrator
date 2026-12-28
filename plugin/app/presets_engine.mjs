import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";

const BYOM_SLOT_START = 334;
const BYOM_SLOT_LOW_END = 399;
const BYOM_SLOT_HIGH_START = 738;
const BYOM_SLOT_HIGH_END = 1650;

const EFFORT_ORDER = [
  { suffix: "low", display: "Low" },
  { suffix: "medium", display: "Medium" },
  { suffix: "high", display: "High" },
  { suffix: "xhigh", display: "Extra" },
  { suffix: "max", display: "Max" },
  { suffix: "ultra", display: "Ultra" },
];

export const NATIVE_SLOTS = {
  "claude-opus-5-5-high": { slot: "MODEL_PLACEHOLDER_M402", label: "Claude Opus 5.5", effort: "高", cliLabel: "Claude Opus 5.5 (High)", pool: "claude" },
  "claude-sonnet-5-5-high": { slot: "MODEL_PLACEHOLDER_M405", label: "Claude Sonnet 5.5", effort: "高", cliLabel: "Claude Sonnet 5.5 (High)", pool: "claude" },
  "gemini-4-carbon-high": { slot: "MODEL_PLACEHOLDER_M427", label: "Gemini 4 Carbon", effort: "高", cliLabel: "Gemini Carbon (High)", pool: "gemini" },
  "gemini-4-hydrogen-high": { slot: "MODEL_PLACEHOLDER_M525", label: "Gemini 4 Hydrogen", effort: "高", cliLabel: "Gemini Hydrogen (High)", pool: "gemini" },
  "gemini-4-neon-high": { slot: "MODEL_PLACEHOLDER_M532", label: "Gemini 4 Neon", effort: "高", cliLabel: "Gemini Neon (High)", pool: "gemini" },
  "gemini-4-neon-medium": { slot: "MODEL_PLACEHOLDER_M533", label: "Gemini 4 Neon", effort: "中", cliLabel: "Gemini Neon (Medium)", pool: "gemini" },
  "gemini-4-neon-xhigh": { slot: "MODEL_PLACEHOLDER_M535", label: "Gemini 4 Neon", effort: "极高", cliLabel: "Gemini Neon (XHigh)", pool: "gemini" },
  "gemini-helium-high": { slot: "MODEL_PLACEHOLDER_M556", label: "Gemini Helium", effort: "高", cliLabel: "Gemini Helium (High)", pool: "gemini" },
};

export const ORCHESTRATOR_PRESETS = [
  {
    id: "apex-sonnet",
    rank: 1,
    title: "Codex + Claude",
    subtitle: "跨模型规划与执行，适合复杂开发",
    quotaTag: "ChatGPT + Claude 池",
    planner: { kind: "byom", providerId: "chatgpt-sub", modelId: "gpt-6.3-astra", effortKey: "xhigh", label: "GPT-6.3-Astra", effort: "极高", cliLabel: "GPT-6.3-Astra (Extra)", pool: "chatgpt" },
    executor: { kind: "native", nativeKey: "claude-sonnet-5-5-high" },
  },
  {
    id: "astra-helium",
    rank: 2,
    title: "Codex + Gemini",
    subtitle: "Codex 负责规划，原生 Gemini 负责执行",
    quotaTag: "ChatGPT + Gemini 池",
    planner: { kind: "byom", providerId: "chatgpt-sub", modelId: "gpt-6.3-astra", effortKey: "xhigh", label: "GPT-6.3-Astra", effort: "极高", cliLabel: "GPT-6.3-Astra (Extra)", pool: "chatgpt" },
    executor: { kind: "native", nativeKey: "gemini-helium-high" },
  },
  {
    id: "carbon-sonnet",
    rank: 3,
    title: "Gemini + Claude",
    subtitle: "两个角色都使用宿主原生模型",
    quotaTag: "Gemini + Claude 池",
    planner: { kind: "native", nativeKey: "gemini-4-carbon-high" },
    executor: { kind: "native", nativeKey: "claude-sonnet-5-5-high" },
  },
  {
    id: "astra-dp",
    rank: 4,
    title: "Codex + Go",
    subtitle: "规划走 Codex，执行走 OpenCode Go",
    quotaTag: "ChatGPT + OpenCode Go",
    planner: { kind: "byom", providerId: "chatgpt-sub", modelId: "gpt-6.3-astra", effortKey: "xhigh", label: "GPT-6.3-Astra", effort: "极高", cliLabel: "GPT-6.3-Astra (Extra)", pool: "chatgpt" },
    executor: { kind: "byom", providerId: "opencode-go", modelId: "deepseek-v4.1-flash", effortKey: "high", label: "deepseek-v4.1-flash", effort: "高", cliLabel: "deepseek-v4.1-flash (High)", pool: "opencode" },
  },
  {
    id: "carbon-helium",
    rank: 5,
    title: "原生 Gemini",
    subtitle: "使用原生 Gemini 组合",
    quotaTag: "全 Gemini 池",
    planner: { kind: "native", nativeKey: "gemini-4-carbon-high" },
    executor: { kind: "native", nativeKey: "gemini-helium-high" },
  },
  {
    id: "astra-sol",
    rank: 6,
    title: "双 Codex",
    subtitle: "规划和执行共用 ChatGPT 订阅",
    quotaTag: "全 ChatGPT 池",
    planner: { kind: "byom", providerId: "chatgpt-sub", modelId: "gpt-6.3-astra", effortKey: "xhigh", label: "GPT-6.3-Astra", effort: "极高", cliLabel: "GPT-6.3-Astra (Extra)", pool: "chatgpt" },
    executor: { kind: "byom", providerId: "chatgpt-sub", modelId: "gpt-6.2-sol", effortKey: "high", label: "GPT-6.2-Sol", effort: "高", cliLabel: "GPT-6.2-Sol (High)", pool: "chatgpt" },
  },
  {
    id: "neon-dp",
    rank: 7,
    title: "Gemini + Go",
    subtitle: "Gemini 规划，OpenCode Go 执行",
    quotaTag: "Gemini + OpenCode Go",
    planner: { kind: "native", nativeKey: "gemini-4-neon-xhigh" },
    executor: { kind: "byom", providerId: "opencode-go", modelId: "deepseek-v4.1-flash", effortKey: "high", label: "deepseek-v4.1-flash", effort: "高", cliLabel: "deepseek-v4.1-flash (High)", pool: "opencode" },
  },
];

function pickDisplayThinkingLevels(model) {
  const mode = String(model?.thinking?.mode || "").trim().toLowerCase();
  if (!model?.reasoning || mode === "off") return [];
  const rawEfforts = Array.isArray(model?.thinking?.efforts) ? model.thinking.efforts : [];
  if (rawEfforts.length === 0) {
    return [
      { suffix: "low", display: "Low" },
      { suffix: "high", display: "High" },
    ];
  }
  const supported = new Set(rawEfforts.map((item) => String(item || "").trim().toLowerCase()));
  const levels = EFFORT_ORDER.filter((spec) => supported.has(spec.suffix));
  return levels.length > 0 ? levels : [{ suffix: "high", display: "High" }];
}

export function computeByomSlots(byomConfig) {
  const byKey = new Map();
  const bySlot = new Map();
  let nextSlot = BYOM_SLOT_START;

  const allocSlot = () => {
    while (nextSlot <= BYOM_SLOT_HIGH_END) {
      if (nextSlot === BYOM_SLOT_LOW_END + 1) nextSlot = BYOM_SLOT_HIGH_START;
      const slot = `MODEL_PLACEHOLDER_M${nextSlot}`;
      nextSlot += 1;
      return slot;
    }
    return "";
  };

  for (const provider of byomConfig?.providers || []) {
    if (!provider?.enabled) continue;
    for (const model of provider.models || []) {
      if (!model?.enabled || model?.hidden) continue;
      const levels = pickDisplayThinkingLevels(model);
      const displayName = model.name || model.id;
      if (model.reasoning && levels.length > 1) {
        for (const lvl of levels) {
          const slot = allocSlot();
          if (!slot) break;
          const entry = {
            slot,
            providerId: provider.id,
            modelId: model.id,
            effortKey: lvl.suffix,
            label: displayName,
            effort: lvl.display,
            cliLabel: `${displayName} (${lvl.display})`,
          };
          byKey.set(`${provider.id}/${model.id}@${lvl.suffix}`, entry);
          bySlot.set(slot, entry);
        }
      } else {
        const slot = allocSlot();
        if (!slot) continue;
        const entry = {
          slot,
          providerId: provider.id,
          modelId: model.id,
          effortKey: "",
          label: displayName,
          effort: "",
          cliLabel: displayName,
        };
        byKey.set(`${provider.id}/${model.id}`, entry);
        bySlot.set(slot, entry);
      }
    }
  }
  return { byKey, bySlot };
}

function resolveRef(ref, byomSlots) {
  if (ref.kind === "native") {
    const meta = NATIVE_SLOTS[ref.nativeKey];
    if (!meta) return { ok: false, error: `未知原生模型键：${ref.nativeKey}` };
    return { ok: true, ...meta };
  }
  const key = ref.effortKey ? `${ref.providerId}/${ref.modelId}@${ref.effortKey}` : `${ref.providerId}/${ref.modelId}`;
  const found = byomSlots.byKey.get(key);
  if (!found) {
    return { ok: false, error: `BYOM 网关未启用或缺少该强度：${key}`, label: ref.label, effort: ref.effort, cliLabel: ref.cliLabel, pool: ref.pool };
  }
  return {
    ok: true,
    slot: found.slot,
    label: ref.label || found.label,
    effort: ref.effort || found.effort,
    cliLabel: found.cliLabel || ref.cliLabel,
    pool: ref.pool,
  };
}

function describeSlot(slot, byomSlots) {
  if (!slot) return { slot: "", label: "未设置", effort: "" };
  for (const meta of Object.values(NATIVE_SLOTS)) {
    if (meta.slot === slot) return { slot, label: meta.label, effort: meta.effort, cliLabel: meta.cliLabel };
  }
  const byom = byomSlots.bySlot.get(slot);
  if (byom) return { slot, label: byom.label, effort: byom.effort, cliLabel: byom.cliLabel };
  return { slot, label: slot, effort: "" };
}

let quotaCache = { fetchedAt: 0, payload: null };

export function defaultPaths() {
  const home = os.homedir(), gem = path.join(home,".gemini");
  const local = process.env.LOCALAPPDATA || path.join(home,"AppData","Local");
  const roaming = process.env.APPDATA || path.join(home,"AppData","Roaming");
  const data = path.join(local,"AntigravityPresets");
  const app = [path.join(local,"Programs"), process.env.ProgramFiles, process.env["ProgramFiles(x86)"]]
    .filter(Boolean).map(d=>path.join(d,"Antigravity","Antigravity.exe")).find(p=>fs.existsSync(p));
  const vault = process.env.AGY_BYOM_CONFIG_DIR || path.join(roaming,"agy-byom");
  return {app, agy:path.join(local,"agy","bin","agy.exe"), data,
    desktop:path.join(gem,"config","config.json"), cli:path.join(gem,"antigravity-cli","settings.json"),
    byom:path.join(vault,"config.json"), plugin:path.join(gem,"config","plugins","orchestrator-presets"),
    studio:path.join(gem,"config","plugins","agy-byom","plugin.json"), history:path.join(data,"switch-history.json")};
}
function plain(x){return x && typeof x==='object' && !Array.isArray(x);}
const identical=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function read(file) {
  if (!fs.existsSync(file)) return null;
  try {
    const stat=fs.lstatSync(file);
    if(!stat.isFile()||stat.size>16*1024*1024) throw Error();
    const obj=JSON.parse(fs.readFileSync(file,"utf8").replace(/^\uFEFF/,""));
    if(!plain(obj))throw Error();
    return obj;
  } catch { throw Error("无法安全读取 "+path.basename(file)+"。请检查文件格式或权限，原件已保留。"); }
}
export function getState(paths=defaultPaths()){
  const desk=read(paths.desktop), cli=read(paths.cli), history=read(paths.history);
  let cfg=null, configError="";
  try {cfg=read(paths.byom);if(cfg&&!Array.isArray(cfg.providers))throw Error("网关模型表缺失");}
  catch(e){cfg=null;configError=e.message}
  let slots;try{slots=computeByomSlots(cfg||{});}catch{slots=computeByomSlots({});configError="网关模型配置无法解析";}
  const a=desk?.userSettings?.orchestratorModel||"",b=desk?.userSettings?.orchestratorExecutorModel||"";
  const presets=ORCHESTRATOR_PRESETS.map(p=>{
    const planner=resolveRef(p.planner,slots),executor=resolveRef(p.executor,slots);
    const available=planner.ok&&executor.ok;
    const enabled=available&&planner.slot===a&&executor.slot===b;
    const inCli=available&&cli?.orchestrator?.planner===planner.cliLabel&&cli?.orchestrator?.executor===executor.cliLabel;
    return {...p,planner,executor,available,active:enabled,cliActive:inCli,
      needs:[...new Set([planner.pool,executor.pool].filter(x=>['chatgpt','opencode'].includes(x)))],
      unavailableReason:[planner.error,executor.error].filter(Boolean).join(" · ")};
  });
  const active=presets.find(p=>p.active);
  return {ok:true, configError, current:{planner:describeSlot(a,slots),executor:describeSlot(b,slots),
    matchedPresetId:active?.id||null,matchedPresetTitle:active?.title||null,
    cliOrchestrator:cli?.orchestrator ? {planner:cli.orchestrator.planner,executor:cli.orchestrator.executor}:null},
    presets,canRevert:Boolean(history?.steps?.length),previousLabel:history?.steps?.at(-1)?.label||null,
    paths:{desktopConfigExists:!!desk,cliSettingsExists:!!cli,byomConfigExists:!!cfg}};
}

// Save only the changed model fields. A transaction never persists an unrelated setting.
const keys={desktop:['userSettings','orchestratorModel','orchestratorExecutorModel'],cli:['orchestrator','planner','executor']};
const toJson=x=>JSON.stringify(x,null,2)+"\n";
function put(file,raw) {
  fs.mkdirSync(path.dirname(file),{recursive:true});
  if (raw===null) { if(fs.existsSync(file)) fs.unlinkSync(file); return; }
  const tmp=file+"."+process.pid+"."+Date.now()+".tmp";
  fs.writeFileSync(tmp,raw,{flag:"wx",mode:0o600});
  try{fs.renameSync(tmp,file);}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);}
}
const contents=f=>fs.existsSync(f)?fs.readFileSync(f,"utf8"):null;
function transaction(paths,work) {
  fs.mkdirSync(paths.data,{recursive:true});
  const lock=paths.history+".lock";
  try{fs.writeFileSync(lock,String(process.pid),{flag:"wx"});}catch{throw Error("正在切换或上次操作中断。请关闭其他面板后检查 switch-history.json.lock。");}
  const original={},modified={},written=[];
  try{
    const state={};
    for(const key of ['desktop','cli','history']){
      original[key]=contents(paths[key]); state[key]=read(paths[key]);
      if(original[key]!==contents(paths[key]))throw Error("其他程序刚刚改动了配置，请刷新后重试。");
    }
    const touch=(k,obj)=>modified[k]=obj?toJson(obj):null;
    work(state,touch);
    for(const key of Object.keys(modified)){
      if(original[key]!==contents(paths[key]))throw Error("检测到其他程序修改，已停止切换。");
      if(modified[key]===original[key])continue;
      put(paths[key],modified[key]);written.push(key);
    }
  }catch(e){
    let conflict=false;
    for(const key of written.reverse())try{
      if(contents(paths[key])!==modified[key])conflict=true;else put(paths[key],original[key]);
    }catch{conflict=true;}
    if(conflict)throw Error("配置同时被其他程序修改，回滚未完成。请先核对桌面和 CLI 设置。");
    throw e;
  }finally{fs.unlinkSync(lock);}
}
function snapshot(cfg,key){
  const [section,left,right]=keys[key];
  if(cfg&&Object.hasOwn(cfg,section)&&!plain(cfg[section]))throw Error("编排器字段格式异常，已保留原值。");
  const pair=cfg?.[section]||{};
  return [left,right].map(k=>Object.hasOwn(pair,k)?[pair[k]]:[]);
}
function setPair(cfg,key,values){
  const [section,left,right]=keys[key];
  const parent=cfg[section]??={};
  for(const [i,k] of [left,right].entries())if(values[i].length)parent[k]=values[i][0];else delete parent[k];
}
export function applyPreset(id,{syncCli=true,desktop=true,paths=defaultPaths()}={}){
  try{
    let applied;
    transaction(paths,(cfg,save)=>{
      const state=getState(paths);
      const p=state.presets.find(x=>x.id===id||String(x.rank)===String(id));
      if(!p?.available)throw Error(p?.unavailableReason||"未知组合");
      const target=[];
      if(desktop)target.push("desktop");
      if(syncCli)target.push("cli");
      if(!target.length)throw Error("请先选择要更新的客户端。");
      const step={label:state.current.matchedPresetTitle||"上次设置",fields:{}};
      for(const k of target){
        const before=snapshot(cfg[k],k),after=k==="desktop"?[[p.planner.slot],[p.executor.slot]]:[[p.planner.cliLabel],[p.executor.cliLabel]];
        if(identical(before,after))continue;
        step.fields[k]={before,after,noFile:!cfg[k],noSection:!cfg[k]?.[keys[k][0]]};
        const next=cfg[k]||{};setPair(next,k,after);save(k,next);
      }
      applied={id:p.id,title:p.title,cliSynced:syncCli,changed:Object.keys(step.fields)};
      if(!applied.changed.length)return;
      const steps=cfg.history?.steps||[];
      if(!Array.isArray(steps))throw Error("恢复记录格式异常");
      save("history",{steps:[...steps.slice(-19),step]});
    });
    return {ok:true,applied,state:getState(paths)};
  }catch(e){return {ok:false,error:e.message}}
}
export function revertLast(paths=defaultPaths()){
  try{
    transaction(paths,(cfg,save)=>{
      const steps=cfg.history?.steps,step=steps?.at(-1);
      if(!step?.fields)throw Error("暂无可撤销记录");
      for(const k of ["desktop","cli"]){
        const change=step.fields[k];if(!change)continue;
        if(!identical(snapshot(cfg[k],k),change.after))throw Error("编排模型已被其他程序改动，撤销已停止。请核对当前组合。");
        const next=cfg[k];setPair(next,k,change.before);
        const sec=keys[k][0];if(change.noSection&&!Object.keys(next[sec]).length)delete next[sec];
        save(k,change.noFile&&!Object.keys(next).length ? null : next);
      }
      save("history",steps.length===1?null:{steps:steps.slice(0,-1)});
    });
    return {ok:true,state:getState(paths)};
  }catch(e){return {ok:false,error:e.message}}
}


export function fetchQuota({ force = false } = {}) {
  const now = Date.now();
  if (!force && quotaCache.payload && now - quotaCache.fetchedAt < 60_000) {
    return Promise.resolve(quotaCache.payload);
  }
  return new Promise((resolve) => {
    const agyBin = defaultPaths().agy;
    if (!fs.existsSync(agyBin)) return resolve({ok:false,pools:[]});
    execFile(agyBin, ["usage"], { timeout: 10_000, windowsHide: true }, (err, stdout) => {
      if (err) {
        resolve({ ok: false, pools: [], error: err.message });
        return;
      }
      const pools = [];
      for (const rawLine of String(stdout || "").split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line) continue;
        const parts = line.split(/\t+/).map((s) => s.trim());
        if (parts.length >= 3) {
          pools.push({ group: parts[0], window: parts[1], remaining: parts[2], resetsAt: parts[3] || "" });
        }
      }
      const payload = { ok: true, fetchedAt: new Date().toISOString(), pools };
      quotaCache = { fetchedAt: now, payload };
      resolve(payload);
    });
  });
}

export {transaction,snapshot,setPair};
