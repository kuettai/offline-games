// Pip Knights24 flow test (KI): a scripted player walks the whole preview through the real screen routes (board
// actions, cut next, duel / fight / army results, dungeons, choices) with every fight and duel won, from New game to
// an ending. It fails on a dead end: a board with nothing left to do before the chapter is done.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
const K24UI = require('../games/rpg/k24/ui/screens.js');
for (const f of require('../games/rpg/k24/ui/files.js')) require('../games/rpg/k24/ui/' + f);
const DAY = new Date(2027, 0, 1, 12, 0), NIGHT = new Date(2027, 0, 1, 22, 0);

function play(maxSteps) {
  const st = K24UI.fresh(D), log = [], has = (n) => !!K24UI.screens[n];
  let route = { screen: 'cut', args: { scene: D.chapters.ch1.start, then: { screen: 'board', args: { board: st.at.board } } } }, next = null;
  K24UI.st = st; K24UI.slot = -1; K24UI.save = () => {}; K24UI.toast = () => {}; K24UI.say = () => {};
  K24UI.go = (screen, args) => { next = { screen, args: args || {} }; };
  const C = K24UI.cutKit, visits = {};
  for (let step = 0; step < maxSteps; step++) {
    const { screen, args } = route; next = null;
    if (screen === 'title') { log.push('title'); return { st, log, end: true }; }
    if (screen === 'cut') {
      const sid = RPG.k24ScenePick(D, st, args.scene);
      const nx = C.next(D, sid, args.then, has);
      C.finish(D, st, sid); if (args.join) K24UI.flow.join(D, st, args.join); K24UI.flow.sync(D, st);
      log.push('cut ' + sid); route = nx; continue;
    }
    if (screen === 'duel') { log.push('duel ' + args.duel); const b = args.back; route = { screen: b.screen, args: Object.assign({}, b.args, { result: 'win', duel: args.duel }) }; continue; }
    if (screen === 'fight5') {
      log.push('fight ' + args.group); const b = args.back || { screen: 'board', args: {} };
      // the drops a player gets most of the time (30%+), so item jobs (Ottilie's Blue Ore) can be done
      ((D.groups[args.group] || {}).foes || []).forEach((x) => (D.drops[x.id] || []).forEach((d) => { if (d.pct >= 30) RPG.k24BagAdd(st, d.id, 1); }));
      route = { screen: b.screen, args: Object.assign({}, b.args, { result: { over: 'win' } }) }; continue;
    }
    if (screen === 'armyPrep') { log.push('army ' + args.battle); args.onMarch(null); next.args.onEnd({ result: 'win' }); route = next; continue; }
    if (screen === 'choice') { route = { screen: 'cut', args: { scene: args.options[0][1], then: args.then } }; continue; }
    if (screen === 'voidenter') { route = args.then; continue; }
    if (screen === 'dungeon') {
      const id = args.dungeon, S = K24UI.dgState(st, id), G = D.dungeons[id];
      const dn = K24UI.dgBack(D, st, args); K24UI.flow.sync(D, st);
      if (dn) { route = dn; continue; }
      if (S.boss) { route = args.back; continue; }
      const rooms = K24UI.dgRooms(D, st, id), r = rooms.find((x) => x.open && x.fights.some((f) => !f.done));
      if (r) { const f = r.fights.find((x) => !x.done); log.push('fight ' + f.group); ((D.groups[f.group] || {}).foes || []).forEach((x) => (D.drops[x.id] || []).forEach((d) => { if (d.pct >= 30) RPG.k24BagAdd(st, d.id, 1); })); route = { screen: 'dungeon', args: Object.assign({}, args, { won: f.key, result: { over: 'win' } }) }; continue; }
      const last = G.rooms[G.rooms.length - 1].boss, fb = { screen: 'dungeon', args: { dungeon: id, back: args.back, won: 'boss' } };
      log.push('dungeon boss ' + id);
      const fight = { screen: 'fight5', args: { group: last.group, back: fb } };
      ((D.groups[last.group] || {}).foes || []).forEach(() => {});
      route = K24UI.flow.bossBefore(D, st, G.boss, last.scene, fight, fb) || fight;
      continue;
    }
    if (screen === 'board') {
      const id = args.board || st.at.board, B = D.boards[id];
      const at = RPG.k24EnterBoard(D, st, id, args.stop && B.stops[args.stop] ? args.stop : null); st.at = { board: id, stop: at };
      const won = args.result && args.result.over === 'win';
      if (args.won && won) RPG.k24Won(D, st, id, args.won);
      const nx = K24UI.flow.back(D, st, id, args); K24UI.flow.sync(D, st);
      if (nx) { route = nx; continue; }
      // pick the nearest stop with something to do; walk there; act
      const pick = nearest(st, id, at);
      if (!pick) return { st, log, dead: id + ' @' + at + ' ch ' + st.ch };
      for (const s of pick.path) RPG.k24Walk(D, st, id, s, pick.date);
      st.at.stop = pick.stop; visits[id + '.' + pick.stop] = (visits[id + '.' + pick.stop] || 0) + 1;
      if (visits[id + '.' + pick.stop] > 6) return { st, log, dead: 'loop at ' + id + '.' + pick.stop };
      const a = K24UI.roam.action(D, st, id, pick.stop, pick.date, has);
      log.push('stop ' + id + '.' + pick.stop);
      if (a.loot) { (a.loot.items || []).forEach((i) => RPG.k24BagAdd(st, i, 1)); RPG.k24Won(D, st, id, pick.stop); }
      if (a.toast || !a.screen) { route = { screen: 'board', args: { board: id } }; RPG.k24Won(D, st, id, pick.stop); continue; }
      if (a.from) st.voidFrom = a.from;
      route = { screen: a.screen, args: a.args };
      continue;
    }
    if (screen === 'castle' || screen === 'menus') { route = { screen: 'board', args: { board: st.at.board } }; continue; }
    return { st, log, dead: 'unknown screen ' + screen };
  }
  return { st, log, dead: 'too many steps' };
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

test('the preview plays from New game to an ending with no dead end', () => {
  const r = play(4000);
  if (r.dead) console.log(r.log.slice(-25).join('\n'));
  if (process.env.K24_FLOW_LOG) console.log(r.log.join('\n'), '\nseats', Object.keys(r.st.seats).join(' '));
  assert.ok(!r.dead, 'dead end: ' + r.dead + ' (flags: ' + Object.keys(r.st.flags).filter((f) => /_done$/.test(f)).join(' ') + ')');
  assert.ok(r.st.flags.c9_done || r.st.flags.end_held || r.st.flags.end_full, 'reached the end');
  for (const s of ['hedda', 'ewan', 'tansy', 'clem', 'saffi', 'linnet']) assert.ok(r.st.seats[s], 'main seat ' + s);
});
