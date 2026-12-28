// Combined with the sidecar view at build time. Only the tab's memory is changed.
function makeSimulator(initial, resolve, namedPlan) {
  const state = structuredClone(initial);
  const history = [];
  const model = id => state.items.find(item => item.id === id);
  const starter = state.plans.find(p => p.id === "carbon-helium");
  let cli = roles.map(role => starter[role].id);
  let counter = 0;
  state.active = [...cli];
  state.routeState = "demo";
  function read() {
    state.synced = state.active.every((id,i) => cli[i] === id);
    for (const plan of state.plans) {
      plan.current = roles.every((r,i) => plan[r].id === state.active[i] &&
        (plan[r].tokens == null || plan[r].tokens === model(state.active[i]).tokens));
      plan.cliMatch = roles.every((r,i) => plan[r].id === cli[i]);
    }
    const match = state.plans.find(p => p.current);
    state.activePlan = match?.id || null;
    state.activeTitle = match?.name || "自定义组合";
    state.undo = history.at(-1)?.label || "";
    state.undoContext = !!history.at(-1)?.context;
    return structuredClone(state);
  }
  function update(message) {
    state.onboarding = false;
    state.revision++;
    return {message:"离线演示 · " + message};
  }
  return function simulate(op,data) {
    if (op === "state") return read();
    if (op === "undo") {
      const step = history.at(-1);
      if (!step || (step.context && !data.allowContext)) throw Error("请先确认撤销范围。");
      history.pop();
      state.active = step.active;
      cli = step.cli;
      state.items.forEach((m,i) => { m.tokens = step.windows[i]; });
      return update("已还原上次组合。");
    }
    if (op === "remove") {
      state.plans = state.plans.filter(p => p.rank || p.id !== data.id);
      return update("已移除这份临时方案。");
    }
    if (op !== "apply" && op !== "save") throw Error("离线体验不连接外部服务。");
    const {targets,changes} = resolve(state, data);
    if (op === "apply" && changes.length && !data.allowContext) throw Error("请先确认上下文变更。");
    if (op === "save" || data.store) {
      const newPlan = namedPlan(data.name, targets, data.edit || "sample-" + ++counter);
      const others = state.plans.filter(p => p.rank || p.id !== newPlan.id);
      if (others.some(p => p.name === newPlan.name)) throw Error("请换一个方案名。");
      if (others.filter(p => !p.rank).length >= 40) throw Error("最多保存 40 套方案。");
      state.plans = [newPlan, ...others];
    }
    if (op === "save") return update("已保存到当前标签页，刷新后清空。");
    const next = roles.map(r => targets[r].id);
    if (changes.length || next.some((id,i) => state.active[i] !== id || (data.sync && cli[i] !== id))) {
      history.push({active:state.active, cli, windows:state.items.map(m => m.tokens),
        label:state.activeTitle, context:!!changes.length});
      if (history.length > 20) history.shift();
    }
    for (const c of changes) for (const item of state.items) {
      if (item.family === c.family) item.tokens = c.to;
    }
    state.active = next;
    state.syncDefault = !!data.sync;
    if (data.sync) cli = next;
    return update("已模拟切换。可点「撤销」，或在「使用与 Body」查看两种角色的请求示例。");
  };
}
