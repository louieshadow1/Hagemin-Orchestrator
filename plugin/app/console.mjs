import {spawn,spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {createInterface} from "node:readline/promises";
import {defaultPaths} from "./presets_engine.mjs";
import {gatewayEnv,endpoint,pinned,binary,owner,routeEnv} from "./gateway.mjs";
import {action} from "./actions.mjs";

async function run(){
  const p=defaultPaths();
  if(process.argv[2]==="gateway"){
    const {port}=endpoint(p);
    if(!pinned(binary)||owner(port))throw Error("端口占用或网关版本不符，已停止。");
    process.title="哈gemin 编排器 · 本地网关";
    console.log("本机网关 127.0.0.1:"+port+"\n使用期间请保留本窗口。任务结束后按 Ctrl+C 停止网关。");
    const c=spawn(binary,["serve","--config",p.byom],{stdio:["inherit","inherit","pipe"],env:gatewayEnv(p),windowsHide:false});
    c.stderr.setEncoding("utf8");
    c.stderr.on("data",chunk=>{for(const line of chunk.split(/\r?\n/))if(line&&!/could not update the Windows user environment/.test(line))console.error(line)});
    process.on("SIGINT",()=>{});
    return new Promise((ok,no)=>{c.once("error",no);c.once("exit",code=>code?no(Error("请检查服务配置。")):ok())});
  }
  if(process.argv[2]!=="cli")throw Error("请从侧栏打开临时 CLI。");
  const ids=JSON.parse(process.env.ROUTER_SELECTION||"[]");
  delete process.env.ROUTER_SELECTION;
  const s=await action("state");
  const models=ids.map(id=>s.items.find(m=>m.id===id));
  if(!s.cli||models.length!==2||models.some((x,i)=>!x||x.problem||!x.unique||!x.allowed.includes(i?"executor":"planner")))throw Error("模型或 CLI 未就绪，请回到侧栏刷新。");
  const env=models.some(x=>x.kind!=="native")?routeEnv(p):process.env;
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"agy-router-"));
  const file=path.join(dir,"settings.json");
  try{
    const orchestrator={planner:models[0].cli,executor:models[1].cli};
    fs.writeFileSync(file,JSON.stringify({orchestrator}),{flag:"wx",mode:0o600});
    console.log("临时会话 · "+models.map(t=>t.cli).join(" → "));
    const result=spawnSync(p.agy,["--model","gemini-pro-orchestrator","--settings",file],{env,stdio:"inherit"});
    if(result.status!==0||result.error)throw Error("CLI 未正常结束，请检查服务登录状态。");
  }finally{if(fs.existsSync(file))fs.unlinkSync(file);fs.rmdirSync(dir)}
}
try{await run()}catch{
  console.error("启动未完成，请检查网关、模型与登录状态。");
  process.exitCode=1;
  if(process.stdin.isTTY){const rl=createInterface({input:process.stdin,output:process.stdout});await rl.question("按回车关闭");rl.close()}
}
