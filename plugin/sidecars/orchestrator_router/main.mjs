import {readFileSync} from "node:fs";
import {SidecarApp,Response} from "sidecar_sdk";
import {action} from "../../app/actions.mjs";

if(!process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN)throw Error("请从 Antigravity 插件目录启动。");
const app=new SidecarApp();
for(const k of Object.keys(process.env))if(k.startsWith("ANTIGRAVITY_")||k==="NODE_OPTIONS")delete process.env[k];
const read=f=>readFileSync(new URL(f,import.meta.url),"utf8");
const opt=type=>({contentType:type+"; charset=utf-8",headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}});
const page=read("ui.html");
for(const url of ["/","/sidebar","/pane"])app.page(url,()=>new Response(page,opt("text/html")));
for(const [key,mime,path] of [["ui.css","text/css"],["ui.js","application/javascript"],["logo.svg","image/svg+xml","../../assets/logo.svg"]]){
  const data=read(path||key);
  app.page("/"+key,()=>new Response(data,opt(mime)));
}
let busy=false;
for(const op of ["state","apply","save","remove","undo","launch","start","quota","connect"]){
  app.api("/api/"+op,async data=>{
    if(busy)return {error:"另一个操作正在进行，请稍后重试。"};
    busy=true;
    try{return await action(op,data)}
    catch(e){
      const m=e instanceof Error?e.message:"";
      return {error:/^[\u4e00-\u9fff]/.test(m)&&!/[\\\r\n]/.test(m)&&!(data.key&&m.includes(data.key))?m.slice(0,150):"操作未完成，请先刷新并检查本机配置。"};
    }finally{busy=false}
  },"POST");
}
await app.run();
