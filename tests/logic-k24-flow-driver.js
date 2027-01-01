// Pip Knights24 scripted player (KI, dev only, not shipped): walks the preview through the real screen routes with
// every fight and duel won. Used by tests/logic-k24-flow.test.js (node) and tests/e2e-pipknights24.js (in the page,
// where each route is also opened as the real screen). makeDriver(RPG, K24UI) -> { start(), step(route), st, log }.
(function (root) {
  'use strict';
  function makeDriver(RPG, K24UI, opts) {
    opts = opts || {};
    const D = RPG.k24D, DAY = new Date(2027, 0, 1, 12, 0), NIGHT = new Date(2027, 0, 1, 22, 0);
    const st = opts.st || K24UI.fresh(D), log = [], has = (n) => !!K24UI.screens[n], C = K24UI.cutKit, visits = {};
    let next = null;
    const start = () => ({ screen: 'cut', args: { scene: D.chapters.ch1.start, then: { screen: 'board', args: { board: st.at.board } } } });
    // one route -> the next route, or { end } / { dead }
    function step(route) {
    const go0 = K24UI.go, save0 = K24UI.save, toast0 = K24UI.toast;
    K24UI.go = (screen, args) => { next = { screen, args: args || {} }; }; K24UI.save = () => {}; K24UI.toast = () => {};
    try { return step1(route); } finally { K24UI.go = go0; K24UI.save = save0; K24UI.toast = toast0; }
    }
    function step1(route) {
    { const { screen, args } = route; next = null;
    if (screen === 'title') { log.push('title'); return { end: true }; }
    if (screen === 'cut') {
      const sid = RPG.k24ScenePick(D, st, args.scene);
      const nx = C.next(D, sid, args.then, has);
      C.finish(D, st, sid); K24UI.flow.afterScene(D, st, sid, args.join);
      log.push('cut ' + sid); return nx;
    }
    if (screen === 'duel') { log.push('duel ' + args.duel); const b = args.back; return { screen: b.screen, args: Object.assign({}, b.args, { result: 'win', duel: args.duel }) }; }
    if (screen === 'fight5') {
      log.push('fight ' + args.group); const b = args.back || { screen: 'board', args: {} };
      // the drops a player gets most of the time (30%+), so item jobs (Ottilie's Blue Ore) can be done
      ((D.groups[args.group] || {}).foes || []).forEach((x) => (D.drops[x.id] || []).forEach((d) => { if (d.pct >= 30) RPG.k24BagAdd(st, d.id, 1); }));
      return { screen: b.screen, args: Object.assign({}, b.args, { result: { over: 'win' } }) };
    }
    if (screen === 'armyPrep') { log.push('army ' + args.battle); args.onMarch(null); next.args.onEnd({ result: 'win' }); return next; }
    if (screen === 'choice') { return { screen: 'cut', args: { scene: args.options[0][1], then: args.then } }; }
    if (screen === 'voidenter') { return args.then; }
    if (screen === 'walk') {   // 15.22 walk maps: a dungeon walk plays as its room map; a town, ruin or the castle yard goes back out
      const at = String(args.at || '');
      if (at.indexOf('dg:') === 0) return step1({ screen: 'dungeon', args: Object.assign({}, args, { dungeon: at.slice(3) }) });
      return args.back || { screen: 'board', args: { board: st.at.board } };
    }
    if (screen === 'dungeon') {
      // walk the room map (world/dgmap.js k24DgPlan): fight what is in the way, take keys, levers and chests, then the boss
      const id = args.dungeon, G = D.dungeons[id];
      const dn = K24UI.dgBack(D, st, args); K24UI.flow.sync(D, st);
      if (dn) { return dn; }
      const S = K24UI.dgState(st, id), base = { dungeon: id, back: args.back };
      if (S.boss) { return args.back; }
      for (let n = 0; n < 300; n++) {
        const p = RPG.k24DgPlan(D, st, id);
        if (!p) return { dead: 'dungeon ' + id + ' stuck in ' + S.at };
        if (p.done) return args.back;
        if (p.move) { const m = RPG.k24DgMove(D, st, id, p.move); if (!m.ok) return { dead: 'dungeon ' + id + ' move ' + p.move + ': ' + m.why }; log.push('room ' + id + '.' + p.move); continue; }
        if (p.take) { const t = RPG.k24DgTake(D, st, id, p.take); if (!t.ok) return { dead: 'dungeon ' + id + ' take ' + p.take + ': ' + t.why }; continue; }
        if (p.fight) {
          log.push('fight ' + p.group); ((D.groups[p.group] || {}).foes || []).forEach((x) => (D.drops[x.id] || []).forEach((d) => { if (d.pct >= 30) RPG.k24BagAdd(st, d.id, 1); }));
          return { screen: 'dungeon', args: Object.assign({}, base, { won: p.fight, result: { over: 'win' } }) };
        }
        if (p.boss) {
          const last = RPG.k24DgBossRoom(D, id).boss, fb = { screen: 'dungeon', args: { dungeon: id, back: args.back, won: 'boss' } };
          log.push('dungeon boss ' + id);
          const fight = { screen: 'fight5', args: { group: last.group, back: fb } };
          return K24UI.flow.bossBefore(D, st, G.boss, last.scene, fight, fb) || fight;
        }
      }
      return { dead: 'dungeon ' + id + ': too many room steps' };
    }
    if (screen === 'board') {
      const id = args.board || st.at.board, B = D.boards[id];
      const at = RPG.k24EnterBoard(D, st, id, args.stop && B.stops[args.stop] ? args.stop : null); st.at = { board: id, stop: at };
      const won = args.result && args.result.over === 'win';
      if (args.won && won) RPG.k24Won(D, st, id, args.won);
      const nx = K24UI.flow.back(D, st, id, args); K24UI.flow.sync(D, st);
      if (nx) { return nx; }
      // pick the nearest stop with something to do; walk there; act
      const pick = nearest(st, id, at);
      if (!pick) return { dead: id + ' @' + at + ' ch ' + st.ch };
      for (const s of pick.path) RPG.k24Walk(D, st, id, s, pick.date);
      st.at.stop = pick.stop; visits[id + '.' + pick.stop] = (visits[id + '.' + pick.stop] || 0) + 1;
      if (visits[id + '.' + pick.stop] > 6) return { dead: 'loop at ' + id + '.' + pick.stop };
      const a = K24UI.roam.action(D, st, id, pick.stop, pick.date, has);
      log.push('stop ' + id + '.' + pick.stop);
      if (a.loot) { (a.loot.items || []).forEach((i) => RPG.k24BagAdd(st, i, 1)); RPG.k24Won(D, st, id, pick.stop); }
      if (a.toast || !a.screen) { RPG.k24Won(D, st, id, pick.stop); return { screen: 'board', args: { board: id } }; }
      if (a.from) st.voidFrom = a.from;
      return { screen: a.screen, args: a.args };
    }
    if (screen === 'castle' || screen === 'menus') { return { screen: 'board', args: { board: st.at.board } }; }
    return { dead: 'unknown screen ' + screen };
  }
  return { dead: 'too many steps' };
}
// What a main-path player wants next on a board: a main stop not done, a recruit who can join, a job spot, a
// chapter scene not seen, then an edge to a board of the current chapter not yet cleared.
function nearest(st, id, from) {
  const W = RPG.k24World(st), done = (s) => W.won[id] && W.won[id][s];
  for (const date of [DAY, NIGHT]) {
    const seen = { [from]: [] }, q = [from], hits = [];
    while (q.length) {
      const s = q.shift();
      for (const n of RPG.k24Next(D, st, id, s, date)) if (!seen[n]) { seen[n] = seen[s].concat([n]); q.push(n); }
    }
    for (const s of Object.keys(seen)) {
      const V = RPG.k24StopView(D, st, id, s, date); if (!V || s === from && !seen[s].length && done(s)) continue;
      const S = D.boards[id].stops[s], f = st.flags;
      const want = (S.kind === 'boss' && !done(s)) || (S.duel && !f[S.duel]) || (V.scene && !(st.seen || {})[V.scene] && S.kind !== 'fight') ||
        (V.seat && !st.seats[V.seat] && !st.flags['joined_' + V.seat] && K24UI.flow.canRecruit(D, st, V.seat)) || (S.kind === 'job' && S.sets && !f[S.sets]) || (S.kind === 'dungeon' && S.main && !K24UI.dgState(st, S.dungeon).boss) ||
        (S.kind === 'army' && S.battle && !f['army_' + S.battle]) ||
        (S.kind === 'fight' && S.sets && !f[[].concat(S.sets)[0]]) || (S.kind === 'chest' && !done(s) && V.loot);
      if (want) hits.push({ stop: s, path: seen[s], date, n: seen[s].length });
    }
    // else an edge stop to a board this chapter still needs
    if (!hits.length) for (const s of Object.keys(seen)) {
      const V = RPG.k24StopView(D, st, id, s, date); const to = V && V.to && V.to.board;
      // the boards this chapter needs, plus where a recruit can join now (the Seat Board hint), via the land map
      const chB = ((D.chapters[st.ch] || {}).boards || []).concat(RPG.k24Ids.seats.filter((x) => !st.seats[x] && K24UI.flow.canRecruit(D, st, x)).map((x) => (RPG.k24SeatWhere(D, st, x) || {}).board));
      const need = chB.includes(to) || (to === 'b_landmap' && !chB.includes(id)) || (id === 'b_landmap' && chB.includes(to));
      if (to && to !== 'return' && D.boards[to] && need && to !== id && !(W.left && W.left[id + '>' + to + ':' + st.ch + ':' + RPG.k24SeatCount(st)]))
        hits.push({ stop: s, path: seen[s], date, n: 100 + seen[s].length, edge: id + '>' + to + ':' + st.ch + ':' + RPG.k24SeatCount(st) });
    }
    if (hits.length) { hits.sort((a, b) => a.n - b.n); if (hits[0].edge) { W.left = W.left || {}; W.left[hits[0].edge] = true; } return hits[0]; }
  }
  return null;
}

    return { start, step, st, log, nearest };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { makeDriver };
  else root.K24Driver = { makeDriver };
})(typeof window !== 'undefined' ? window : globalThis);
