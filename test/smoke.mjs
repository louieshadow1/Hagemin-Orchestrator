import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import os from "node:os";
import path from "node:path";
import {randomUUID} from "node:crypto";
import {action} from "../plugin/app/actions.mjs";
import {seed} from "../plugin/app/template.mjs";
import {resolve, roles} from "../plugin/app/catalog.mjs";

const read = f => JSON.parse(readFileSync(f,"utf8"));

test("name, stable plugin ID, sidecar titles and MIT notice agree", () => {
  const source = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const plugin = JSON.parse(source("plugin/plugin.json"));
  const panel = "plugin/sidecars/orchestrator_router/";
  const sidecar = JSON.parse(source(panel + "sidecar.json"));
  assert.equal(plugin.name, "orchestrator-router");
  assert.equal(plugin.displayName, "哈gemin 编排器");
  for (const name of [sidecar.display_name, sidecar.ui_config.display_name,
                      ...sidecar.ui_config.views.map(view => view.title)]) {
    assert.equal(name, plugin.displayName);
  }
  const html = source(panel + "ui.html");
  assert(html.includes("<h1>" + plugin.displayName + "</h1>"));
  assert(html.includes('<span class="version">' + plugin.version + '</span>'));
  assert.match(source("LICENSE"), /^MIT License\s+Copyright \(c\) 2026 louieshadow1\s+Permission is hereby granted/);
  for (const page of ["README.md","README.en.md"]) {
    const readme = source(page);
    assert(readme.includes(plugin.displayName) && readme.includes('href="LICENSE"'));
    assert(readme.includes("/releases/tag/v" + plugin.version));
  }
});

test("Hajimi avatar embeds the original JPEG without a remote request", () => {
  const local = name => readFileSync(new URL("../" + name, import.meta.url));
  const photo = local("docs/images/hajimi.jpg").toString("base64");
  const layout = local("docs/images/logo.svg").toString();
  const logo = local("plugin/assets/logo.svg").toString();
  assert(photo.length > 0 && layout.includes('href="hajimi.jpg"'));
  assert(logo === layout.replace('href="hajimi.jpg"', 'href="data:image/jpeg;base64,' + photo + '"'));
});
const write = (f,x) => writeFileSync(f,JSON.stringify(x));
const pair = (s,id) => s.plans.find(t => t.id === id);
const models = s => s.active.map(id => s.items.find(m => m.id === id));
function sandbox(t,online=true) {
  const dir = mkdtempSync(path.join(os.tmpdir(),"router-fixture-"));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const p = {data:dir, agy:path.join(dir,"absent"), desktop:path.join(dir,"desktop.json"),
    cli:path.join(dir,"cli.json"), byom:path.join(dir,"gateway.json")};
  const initial = [{userSettings:{retain:9}},{profile:true}];
  write(p.desktop,initial[0]); write(p.cli,initial[1]);
  const cfg = seed(), marker = randomUUID();
  Object.assign(cfg.providers[1],{enabled:true,apiKey:marker});
  if (online) write(p.byom,cfg);
  const mock = {online,account:online,go:online,names:cfg.providers.flatMap(
    provider => provider.models.map(m => provider.id + "/" + m.alias))};
  const call = (op,data = {}) => action(op,data,p,async () => mock);
  const state = () => call("state");
  const update = async (op,data) => call(op,{revision:(await state()).revision,...data});
  return {p,initial,marker,call,state,update,files:() => [read(p.desktop),read(p.cli)]};
}

test("new users can work with native presets without a gateway", async t => {
  const {state,update,initial,files} = sandbox(t,false);
  const s = await state();
  assert(s.onboarding);
  assert.equal(s.recommended,undefined);
  assert.equal(s.plans.filter(p => !p.issue).length,2);
  await assert.rejects(update("apply",{planId:"astra-dp"}),/接入/);
  await update("apply",{planId:"carbon-helium"});
  assert.equal((await state()).activePlan,"carbon-helium");
  await update("undo");
  assert.deepEqual(files(),initial);
});

test("catalog keeps user choice and current windows as connected services change", async t => {
  const {state,p,files,initial} = sandbox(t);
  const cfg = read(p.byom);
  const s = await state();
  assert.equal(s.recommended,undefined);
  assert(!s.study.preferred);
  assert.deepEqual(read(p.byom),cfg);
  assert.equal(s.study.tasks.reduce((n,a)=>n+a.input+a.output,0),8697);
  assert.deepEqual(resolve(s,{planId:"astra-sol"}).changes,[]);
  const [astra,sol]=cfg.providers[0].models;
  Object.assign(astra,{contextWindow:96000});
  Object.assign(sol,{enabled:false});
  write(p.byom,cfg);
  const second = await state();
  assert(pair(second,"astra-sol").issue);
  assert(!pair(second,"astra-dp").issue);
  const {targets,changes}=resolve(second,{planId:"astra-dp"});
  assert.equal(targets.planner.chosen,96000);
  assert(!targets.planner.options.includes(128000));
  assert.deepEqual(changes,[]);
  cfg.providers[1].enabled=false;
  write(p.byom,cfg);
  assert(pair(await state(),"astra-dp").issue);
  assert.deepEqual(files(),initial);
  assert.deepEqual(read(p.byom),cfg);
});

test("all seven presets, with and without CLI sync, preserve unrelated fields and roll back", async t => {
  const {state,update,initial,files} = sandbox(t);
  const s = await state();
  assert.equal(s.plans.length,7);
  for (const {id,issue} of s.plans) {
    assert.equal(issue,"");
    for (const sync of [false,true]) {
      await update("apply",{planId:id,sync});
      const current = await state();
      assert.equal(current.activePlan,id);
      assert.equal(current.synced,sync);
      const [planner,executor] = models(current);
      const [desktop,cli] = files();
      assert.deepEqual(desktop.userSettings,{retain:9,orchestratorModel:planner.slot,orchestratorExecutorModel:executor.slot});
      if (sync) assert.deepEqual(cli,{profile:true,orchestrator:{planner:planner.cli,executor:executor.cli}});
      else assert.deepEqual(cli,initial[1]);
      await update("undo");
      assert.deepEqual(files(),initial);
    }
  }
});

test("a saved service with a new destination needs review before applying the named plan", async t=>{
  const {state,update,files,p,initial}=sandbox(t);
  const base=pair(await state(),"astra-dp");
  const plan=await update("save",{name:"review",planner:base.planner,executor:base.executor});
  const cfg=read(p.byom);
  cfg.providers[1].baseUrl="https://new-service.invalid";
  write(p.byom,cfg);
  const s=await state();
  assert.equal(pair(s,plan.id).changedRoute,true);
  await assert.rejects(update("apply",{planId:plan.id}),/核对/);
  assert.deepEqual(files(),initial);
  assert(!readFileSync(path.join(p.data,"router-v2.json"),"utf8").includes("https://"));
});

test("changed model order never attributes the last desktop selection to a different provider", async t => {
  const {state,update,p,files} = sandbox(t);
  await update("apply",{planId:"astra-dp"});
  const before = files();
  const cfg=read(p.byom);
  cfg.providers.reverse();
  write(p.byom,cfg);
  const drift=await state();
  assert.equal(drift.needsReview,true);
  assert.equal(drift.activePlan,null);
  assert.deepEqual(drift.active,[null,null]);
  assert.match(drift.activeTitle,/核对/);
  await assert.rejects(update("apply",{planId:"astra-dp"}),/核对/);
  assert.deepEqual(files(),before);
  await update("apply",{planId:"astra-dp",reviewed:true});
  const verified=await state();
  assert.equal(verified.needsReview,false);
  assert.deepEqual(models(verified).map(m=>m.kind),["codex","go"]);
  assert.equal(verified.activePlan,"astra-dp");
  await assert.rejects(update("undo"),/核对/);
  assert.equal((await state()).activePlan,"astra-dp");
});

test("old profiles and changed aliases need explicit review, even when slot numbers match", async t => {
  const {state,update,p,files} = sandbox(t);
  const {targets}=resolve(await state(),{planId:"astra-dp"});
  const desk=read(p.desktop);
  Object.assign(desk.userSettings,{orchestratorModel:targets.planner.slot,orchestratorExecutorModel:targets.executor.slot});
  write(p.desktop,desk);
  assert((await state()).needsReview);
  await update("apply",{planId:"astra-dp",reviewed:true});
  assert.equal((await state()).activePlan,"astra-dp");
  const cfg=read(p.byom);
  cfg.providers[1].baseUrl="https://changed.invalid";
  write(p.byom,cfg);
  const revised=await state();
  assert.equal(revised.needsReview,true);
  assert.equal(revised.active[1],null);
  assert.deepEqual(files()[0],desk);
});

test("a settings write never claims a routed session, even if a local gateway is online", async t => {
  const {update,state}=sandbox(t);
  const result=await update("apply",{planId:"astra-dp"});
  const s=await state();
  assert.equal(s.gateway.hostRoute,false);
  assert.equal(s.routeState,"undetected");
  assert.match(result.message,/配置已保存/);
  assert.match(result.message,/路由/);
  assert.doesNotMatch(result.message,/即可使用|已生效/);
  assert.equal(s.syncDefault,false);
  await update("apply",{planId:"carbon-helium"});
  assert.equal((await state()).routeState,"native");
  await update("undo");
  assert.equal((await state()).activePlan,"astra-dp");
});

test("role filters apply to custom pairs, builtin plans, CLI launch and persisted profiles", async t => {
  const {state,update,files,initial,p}=sandbox(t);
  const s=await state();
  const base=pair(s,"carbon-helium");
  const reversed={planner:base.executor,executor:base.planner};
  for(const op of ["apply","save","launch"])await assert.rejects(update(op,reversed),/思考模型/);
  const dual=pair(s,"astra-sol");
  await assert.rejects(update("apply",{planner:dual.planner,executor:dual.planner}),/工作模型/);
  await assert.rejects(update("save",{name:"invalid",planner:dual.executor,executor:dual.planner}),/思考模型/);
  const cfg=read(p.byom);
  cfg.providers[1].models[0].roles=["orchestrator"];
  write(p.byom,cfg);
  const next=await state();
  assert.match(pair(next,"astra-dp").issue,/工作模型/);
  await assert.rejects(update("apply",{planId:"astra-dp"}),/工作模型/);
  assert.deepEqual(files(),initial);
});

test("a shared context change requires consent and is bounded by the catalog", async t => {
  const {state,update,files,initial} = sandbox(t);
  const {planner,executor} = pair(await state(),"astra-dp");
  const plan = {planner:{...planner,tokens:128000},executor};
  await assert.rejects(update("apply",plan),/确认/);
  await assert.rejects(update("apply",{...plan,planner:{...planner,tokens:9000000}}),/范围/);
  await assert.rejects(update("apply",{...plan,executor:{...planner,tokens:64000}}),/同一/);
  assert.deepEqual(files(),initial);
});

test("a saved template and panel state exclude the synthetic credential", async t => {
  const {state,update,marker,p,files,initial} = sandbox(t);
  const {planner,executor} = pair(await state(),"astra-dp");
  const result = await update("save",{planner,executor,name:"Study"});
  const s = await state();
  assert.equal(pair(s,result.id).name,"Study");
  assert(!JSON.stringify(s).includes(marker));
  assert(!readFileSync(path.join(p.data,"router-v2.json"),"utf8").includes(marker));
  assert.deepEqual(files(),initial);
  await update("remove",{id:result.id});
  assert.equal((await state()).plans.length,7);
});

test("stale state cannot overwrite a newer selection", async t => {
  const {call,state,update,files} = sandbox(t);
  const {revision} = await state();
  await update("apply",{planId:"astra-dp",sync:true});
  const before = files();
  await assert.rejects(call("apply",{revision,planId:"astra-sol"}),/刷新/);
  assert.deepEqual(files(),before);
});

test("portable examples match the built-ins and contain only public fields", async t => {
  const s = await sandbox(t).state();
  for (const [planId,name] of [["astra-dp","04-codex-go"],["carbon-helium","05-native"],["astra-sol","06-codex"]]) {
    const data = read(new URL("../examples/" + name + ".json",import.meta.url));
    const expected = {format:"antigravity-router/v2"};
    const {targets} = resolve(s,{planId});
    for (const r of roles) {
      const m = targets[r];
      expected[r] = {service:m.kind,model:m.kind==="native"?m.cli:m.model,effort:m.effort,context:m.tokens};
    }
    assert.deepEqual(data,expected);
    if (planId !== "carbon-helium") {
      const cli = read(new URL("../plugin/examples/" + name.slice(0,2) + ".settings.json",import.meta.url));
      assert.deepEqual(cli.orchestrator,{planner:targets.planner.cli,executor:targets.executor.cli});
    }
  }
});
