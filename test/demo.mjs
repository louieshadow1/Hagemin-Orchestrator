// Optional browser test. Use a local Playwright installation with a Chromium browser.
import {createRequire} from "node:module";
import {mkdirSync,readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";

const [modulePath = "playwright", executablePath] = process.argv.slice(2);
const {chromium} = createRequire(import.meta.url)(modulePath);
const url = new URL("../dist/demo.html", import.meta.url);
const guide = new URL("../dist/guide.html", import.meta.url);
const output = new URL("../dist/checks/", import.meta.url);
mkdirSync(output,{recursive:true});
const browser = await chromium.launch({executablePath,headless:true,
  args:["--disable-background-networking","--no-first-run","--disable-sync","--disable-extensions"]});
const problems = [];
try {
  const context = await browser.newContext({viewport:{width:1000,height:880},serviceWorkers:"block"});
  await context.route("**/*", route => {
    const href = route.request().url();
    if (href === url.href || href === guide.href || href.startsWith("data:")) return route.continue();
    problems.push("Unexpected request " + new URL(href).protocol);
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(3900);
  page.on("pageerror", err => problems.push(err.message));
  page.on("console", msg => { if (msg.type()==="error") problems.push(msg.text().slice(0,150)); });
  page.on("popup", () => problems.push("Unexpected popup"));
  const find = selector => page.locator(selector);
  const tap = (act, id) => find('[data-act="'+act+'"]'+(id?'[data-id="'+id+'"]':'')).first().click();
  const snap = name => page.screenshot({path:fileURLToPath(new URL(name+".png",output)),fullPage:true,animations:"disabled"});
  const checkLayout = async () => assert.equal(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth + 1), true, "horizontal overflow");
  const checkHajimi = async () => {
    const art = find(".art img");
    await art.evaluate(img => img.decode());
    await find("header img").evaluate(img => img.decode());
    const valid = await art.evaluate(img => {
      const image = img.getBoundingClientRect();
      const card = img.closest(".intro, .hero");
      const frame = card.getBoundingClientRect();
      const text = card.querySelector("h2").getBoundingClientRect();
      return image.width > 45 && image.right <= frame.right && image.left > text.right &&
        image.top >= frame.top && image.bottom < frame.bottom;
    });
    assert(valid, "Hajimi must clear the card title and borders at " + page.viewportSize().width);
  };
  const checkArtworkSizes = async () => {
    const original = page.viewportSize();
    for (const width of [280,320,375,510,511,696,821,1000]) {
      await page.setViewportSize({ width, height:850 });
      await checkHajimi();
      const fits = await find("header h1").evaluate(h => {
        const title = h.getBoundingClientRect();
        const status = document.querySelector("#health").getBoundingClientRect();
        return title.right <= status.left && h.scrollWidth <= h.clientWidth + 1 &&
          title.height < 1.6 * parseFloat(getComputedStyle(h).fontSize);
      });
      assert(fits, "Keep the complete plugin name on one line at " + width);
      await checkLayout();
    }
    await page.setViewportSize(original);
  };
  await page.goto(url.href);
  assert.equal(await find("header h1").innerText(), "哈gemin 编排器");
  assert.equal(await page.title(), "哈gemin 编排器 · 离线体验");
  assert.deepEqual(problems,[]);
  await find('[data-act="codex"]').waitFor();
  await checkArtworkSizes();
  await snap("start");
  const menu=await find('nav button:not(.manual)').allTextContents();
  assert.deepEqual(menu,["我的模型","我的编排器","我的方案"]);
  await tap("pairPreview");
  assert.match(await find("#planner-model option:checked").innerText(),/Astra/);
  assert.match(await find("#executor-model option:checked").innerText(),/flash/i);
  await tap("windows","balanced");
  await find("#executor-tokens").selectOption("64000");
  await snap("roles");
  await tap("review");
  await find("#allowContext").check();
  await find("#store").check();
  await find("#planName").fill("日常开发");
  await snap("review");
  await tap("services");
  await tap("pairPreview");
  assert.doesNotMatch(await find("#planner-model").innerText(),/Helium|Hydrogen|Sonnet|Sol/);
  assert.doesNotMatch(await find("#executor-model").innerText(),/Carbon|Opus|Astra/);
  await tap("services");
  assert.equal(await find(".paths [data-act=audience]").count(),4);
  assert(!await find(".starter").textContent().then(v=>v.includes("80/80")));
  const pairLabels=async()=>Promise.all(["planner","executor"].map(r=>find("#"+r+"-model option:checked").innerText()));
  await tap("guided");
  assert((await pairLabels()).every(t=>t.includes("Gemini")));
  await tap("services"); await tap("audience","mix");
  await snap("mixed");
  await tap("guided");
  let labels=await pairLabels();
  assert.match(labels[0],/Gemini/);
  assert.match(labels[1],/Example Model/);
  await tap("review");
  assert.match(await find(".destinations").textContent(),/Antigravity.*示例 API/);
  const saveExample=async name=>{
    await find("#store").check();
    await find("#planName").fill(name);
    await tap("save");
    assert.equal(await find(".hero h2").innerText(),"原生 Gemini");
  };
  await saveExample("补测试");
  await tap("services");await find("#mixPlanner").selectOption("codex");await tap("guided");
  labels=await pairLabels();
  assert.match(labels[0],/Astra/);assert.match(labels[1],/Example Model/);
  await tap("review");await saveExample("排查疑难");
  const switchTo=async name=>{
    await find(".plan").filter({hasText:name}).locator("[data-act=quick]").click();
    assert.equal(await find(".hero h2").innerText(),name);
    assert.match(await find(".hero").innerText(),/Example Model/);
  };
  await switchTo("补测试");await switchTo("排查疑难");
  await tap("undo");await tap("confirm");
  assert.equal(await find(".hero h2").innerText(),"补测试");
  await tap("undo");await tap("confirm");
  assert.equal(await find(".hero h2").innerText(),"原生 Gemini");
  console.log("PASS manual walkthrough: two save-only profiles, same executor, swap planner, undo both");
  await find("#restart").click();
  await tap("audience","mix");await find("#mixPlanner").selectOption("codex");
  await tap("services"); await find("#mixWorker").selectOption("go"); await tap("guided");
  assert.match((await pairLabels())[1],/flash/i);
  await tap("services");await tap("audience","api");await tap("guided");
  assert((await pairLabels()).every(t=>t.includes("Example Model")));
  await tap("services");await tap("audience","chat");await tap("guided");
  assert.match(await find("#executor-model option:checked").innerText(),/Sol/);
  await tap("windows","balanced");
  assert.equal(await find("#executor-tokens").inputValue(),"256000");
  await tap("windows","large");
  assert.equal(await find("#planner-tokens").inputValue(),"272000");
  await tap("windows","current");
  await tap("services");
  await tap("api");
  assert.equal(await find('input[type="password"],input[name="key"]').count(),0);
  await tap("demoUse");
  assert.match(await find("#planner-model option:checked").textContent(),/Example Model/);
  assert.match(await find("#executor-model option:checked").textContent(),/Example Model/);
  await tap("services");
  await tap("codex");
  assert.equal(await find("#planner-tokens").inputValue(),"272000");
  assert.match(await find("#executor-model option:checked").innerText(),/Sol/);
  await tap("windows","balanced");
  assert.equal(await find("#planner-tokens").inputValue(),"128000");
  await tap("review");
  assert(await find('[data-act="apply"]').isDisabled());
  await find("#allowContext").check();
  await find("#store").check();
  await find("#planName").fill("社区测试");
  await tap("apply");
  assert.equal(await find(".hero h2").textContent(),"社区测试");
  assert.match(await find(".hero").textContent(),/128K/);
  assert.match(await find(".hero").textContent(),/256K/);
  await tap("undo"); await tap("confirm");
  await tap("quick","astra-sol");
  assert.equal(await find(".hero h2").textContent(),"双 Codex");
  await tap("help");
  const portable = await find("#portable").textContent();
  assert.equal(JSON.parse(portable).format,"antigravity-router/v2");
  await find("#bodyRole").selectOption("executor");
  assert.equal(JSON.parse(await find("#body").textContent()).contents[0].role,"user");
  await tap("home"); await tap("import"); await find("#planData").fill(portable);
  await tap("parse");
  await find("#planner-model").waitFor();
  for (const file of ["04-codex-go","05-native","06-codex"]) {
    await tap("home"); await tap("import");
    const raw = readFileSync(new URL("../examples/" + file + ".json", import.meta.url), "utf8");
    await find("#planData").fill(raw);
    await tap("parse");
    await find("#planner-model").waitFor();
    const sample = JSON.parse(raw);
    for (const r of ["planner","executor"]) {
      const ctx = await find("#" + r + "-tokens").inputValue();
      assert.equal(ctx, String(sample[r].context ?? ""));
    }
  }
  await tap("home");
  await tap("quick","astra-dp");
  assert.match(await find(".hero").textContent(),/272K/);
  await find("#restart").click();
  await find('[data-act="codex"]').waitFor();
  await tap("home");
  assert.equal(await find("article.plan").count(),7);
  await tap("quick","astra-dp");
  assert.match(await find(".routeStatus").innerText(),/离线模拟/);
  await checkArtworkSizes();
  await snap("library");
  await checkLayout();
  await page.setViewportSize({width:375,height:850});
  await checkLayout();
  await checkHajimi();
  await snap("small-home");
  await tap("help");await find("summary").filter({hasText:"实测能说明"}).click();
  await tap("evidence"); await checkLayout();
  assert.equal((await find(".results").textContent()).match(/缺测/g)?.length,2);
  await tap("close"); await tap("home");
  await tap("tune"); await checkLayout();
  await find("#mode").click(); await checkLayout();
  assert.equal(await find("html").getAttribute("data-theme"),"light");
  await snap("narrow");
  assert.deepEqual(problems,[]);
  if (process.argv.includes("--guide")) {
    await page.setViewportSize({width:1160,height:889});
    await page.goto(guide.href);
    assert.equal(await find("header h1").innerText(), "哈gemin 编排器");
    assert.equal(await page.title(), "哈gemin 编排器 · 介绍与使用指南");
    await checkLayout();
    await page.screenshot({path:fileURLToPath(new URL("guide.png",output))});
    assert.equal(await find("section").count(),11);
    assert.equal(await find("input,script,iframe,form").count(),0);
    assert(await page.evaluate(()=>Array.from(document.links).every(a=>a.protocol==="https:" || document.getElementById(a.hash.slice(1)))));
    await find('.cards a[href="#mix"]').click();
    await find("#mix details summary").click();
    assert(await find("#mix img").evaluate(x=>x.naturalWidth>0));
    for(const width of [275,360,700,1000]){
      await page.setViewportSize({width,height:850});await checkLayout();
    }
    assert.deepEqual(problems,[]);
    console.log("PASS manual, 4 starter links, 11 anchors, screenshot, no scripts, forms or network, 5 widths");
  }
  console.log("PASS demo: native, Codex, API only, Go and custom mixes, consent, undo, Body, import, layouts, zero external requests");
} catch(e) {
  console.error(problems);
  throw e;
} finally {
  await browser.close();
}
