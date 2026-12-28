import {defaultPaths} from "./presets_engine.mjs";
import {startGateway,openDesktop} from "./gateway.mjs";
import {action} from "./actions.mjs";
try{
  const p=defaultPaths();
  if(!p.app)throw Error("未找到 Antigravity.exe，请核对标准安装位置。");
  let s=await action("state");
  if(s.needsReview)throw Error("模型位置待核对，请在反重力的「我的方案」确认分工后重试。");
  const byom=s.active.some(id=>id&&!id.startsWith("native-"));
  if(byom&&!s.gateway.online&&s.gateway.canStart){
    await startGateway(p);
    s=await action("state");
  }
  for(const id of s.active){
    const m=s.items.find(x=>x.id===id);
    if(!m||m.problem)throw Error(m?.problem||"请先在插件中应用可用的模型组合。");
  }
  await openDesktop(p,byom);
  console.log("已请求启动，请在新编排会话核对两个模型。");
}catch(e){console.error(/^[\u4e00-\u9fff]/.test(e.message)?e.message:"无法启动，请检查路径和模型服务。");process.exitCode=1}
