// Pip Rails sim: a careful greedy solo bot plays N games (Paris rules, our map) and prints scores by first pencil,
// shape use, and the solo bands. Dev-only, not shipped.
// Run: node tools/piprails-sim.js [--map my|wilds|shores|realms|vale] [--stairs random] [--games 200] [--jobs 2] [--seed 1] [--goals] [--json]
//   [--casual] a human-like bot (noise, now and then a random stretch, no look past a landmark tour); [--nowild] it never
//   uses the wild card. Every run prints how often each Solo quest of the map is met (questRates, % of games).
'use strict';
const path = require('path');
const { fork } = require('child_process');
const G = path.join(__dirname, '..', 'games', 'piprails', 'logic');
const R = require(path.join(G, 'map.js'));
require(path.join(G, 'rules.js')); require(path.join(G, 'score.js')); require(path.join(G, 'quests.js'));
function arg0(n, d) { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }
// STARTS='{"blue":[c,r],...}' in the environment tries other starts on the map (tools/piprails-startpick.js)
// TABLE=<file.js> in the environment plays a draft table (its id names the map it stands in for) (malaysia-v4/gen.js)
if (process.env.TABLE) { const T = require(path.resolve(process.env.TABLE)); R.MAPS[T.id] = T; R.forget(T.id); R.MAP_ID = null; }
{ const id0 = arg0('map', 'my'); if (process.env.STARTS && R.MAPS[id0]) R.MAPS[id0] = Object.assign({}, R.MAPS[id0], { starts: JSON.parse(process.env.STARTS) }); R.use(id0); }
const MAP = R.MAP, D = R.DATA, STAIRS = arg0('stairs', 'fixed'), CASUAL = process.argv.includes('--casual'), NOWILD = process.argv.includes('--nowild');

function arg(n, d) { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); }
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// Bot weights (careful, not perfect: it looks one segment ahead only).
const W = { mob: 0.12, cover: 0.7, junc: 1, fly: 1 };
const tours = { n: 0 };
const dead = { n: 0 };   // shape cards (not the wild, not the switch) with no move at all: a dead end   // Jalan-Jalan stretches the bot took to a landmark (then one more stretch)
function value(S) {
  const L = S.lines[S.round], ls = R.lineScore(L).total;
  const prev = S.lines.slice(0, S.round + 1);
  const j = R.junctions(prev).pts, f = R.flyovers(prev).pts;
  // flexibility: which shapes could the next card use, and how many targets
  const save = { card: S.card, step: S.step, mid: S.mid, branch: S.branch, phase: S.phase };
  let cover = 0, mob = 0;
  S.phase = 'play';
  {
    for (const t of R.SHAPES) { S.card = 'L' + t; S.step = 0; S.mid = -1; S.branch = false; const n = R.moves(S).length; if (n) cover++; mob += n; }
  }
  Object.assign(S, save);
  return ls + W.junc * j + W.fly * f + W.cover * cover + W.mob * mob;
}
function botTurn(S, r) {
  while (S.card && S.phase === 'play') {
    const ms = R.moves(S);
    if (!ms.length) { if (S.step === 0 && 'dkwb'.includes(R.card(S.card).t)) dead.n++; R.skip(S); break; }
    if (NOWILD && S.step === 0 && R.card(S.card).t === 'any') { R.skip(S); break; }
    // a casual player: now and then (1 in 8) just takes a stretch that looks fine, without weighing them all
    if (CASUAL && r() < 0.125) { R.draw(S, ms[Math.floor(r() * ms.length)].link); S.hist = []; continue; }
    let best = null, bv = -1e9;
    const base = value(S);
    for (const m of ms) {
      const T = R.load(JSON.parse(JSON.stringify(Object.assign({}, S, { hist: [] }))));
      R.draw(T, m.link);
      // Jalan-Jalan to a landmark (Guided Tour): it also gets one more stretch from there, to any stop; value the best one
      let v = value(T);
      if (T.step === 1 && !CASUAL) for (const m2 of R.moves(T)) { const T2 = R.load(JSON.parse(JSON.stringify(T))); R.draw(T2, m2.link); v = Math.max(v, value(T2)); }
      v += r() * (CASUAL ? 4 : 0.3);
      if (v > bv) { bv = v; best = m; }
    }
    if (bv < base - 1) { R.skip(S); break; }   // drawing makes things worse: pass
    if (S.step === 0 && R.card(S.card).t === 'any' && MAP.stops[best.to].mon >= 0) tours.n++;
    R.draw(S, best.link);
    S.hist = [];
  }
}
function play(seed, first, goalsOn) {
  const r = rng(seed);
  const goals = goalsOn ? R.dealGoals(r) : [];
  const H = R.newHost(r, STAIRS), S = R.newSheet(first, goals, { stairs: STAIRS, open: H.open });
  const cardsUsed = {};
  tours.n = 0; dead.n = 0;
  while (S.phase !== 'over') {
    while (S.phase === 'play') {
      const got = R.hostFlip(H);
      if (!got.length) throw new Error('deck ran out');
      for (const id of got) { R.pick(S, id); cardsUsed[id] = (cardsUsed[id] || 0) + 1; }
      botTurn(S, r);
      S.hist = [];
    }
    if (S.phase === 'roundEnd') { R.hostNextRound(H, r); R.nextRound(S, { open: H.open }); }
  }
  const F = R.finalScore(S, true);
  const shapes = { d: 0, k: 0, w: 0, b: 0, mon: 0, hub: 0 };
  S.lines.forEach((L) => L.forEach((id) => { const l = MAP.links[id]; [l.a, l.b].forEach((s) => { const x = MAP.stops[s]; if (x.hub) shapes.hub++; else if (x.mon >= 0) shapes.mon++; else shapes[x.sym]++; }); }));
  // the best line's route (its set of districts) and how much the map rule paid
  const bi = F.lines.reduce((a, l, i) => (l.total > F.lines[a].total ? i : a), 0);
  const rule = { bonus: F.lines.reduce((a, l) => a + l.bonus, 0), n: F.lines.reduce((a, l) => a + l.bonusN, 0),
    gates: MAP.stops.filter((x) => x.excl && S.lines.some((L) => L.some((id) => MAP.links[id].a === x.id || MAP.links[id].b === x.id))).length };
  const qs = R.questStats(S), quest = R.quests().map((q) => (qs[q.k] >= q.n ? 1 : 0));
  return { quest, qs, route: F.lines[bi].list.slice().sort().join(''), rule, total: F.total, lines: F.lines.map((l) => l.total), byColor: S.order.map((c, i) => [c, F.lines[i].total]), junc: F.junc.pts, fly: F.fly.pts, goals: F.goalPts, shapes, tours: tours.n, dead: dead.n };
}
function runRange(a, b, goalsOn, seed0) {
  const out = [];
  for (let g = a; g < b; g++) out.push(Object.assign({ first: R.COLORS[g % 4] }, play(seed0 * 100003 + g * 7919 + 1, R.COLORS[g % 4], goalsOn)));
  return out;
}
if (process.argv[2] === '--child') {
  process.on('message', (m) => { process.send(runRange(m.a, m.b, m.goals, m.seed), () => process.exit(0)); });   // exit once sent: a big message is lost by an early exit
} else {
  const N = +arg('games', 200), J = Math.max(1, Math.min(2, +arg('jobs', 2))), goals = !!arg('goals', false), seed = +arg('seed', 1);
  const parts = [];
  for (let j = 0; j < J; j++) parts.push(new Promise((res) => {
    const c = fork(__filename, ['--child', '--map', R.MAP_ID, '--stairs', STAIRS].concat(CASUAL ? ['--casual'] : [], NOWILD ? ['--nowild'] : []));
    c.on('message', res);
    c.send({ a: Math.floor(N * j / J), b: Math.floor(N * (j + 1) / J), goals, seed });
  }));
  Promise.all(parts).then((rs) => {
    const all = [].concat(...rs);
    const mean = (xs) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
    const tot = all.map((x) => x.total).sort((a, b) => a - b);
    const byFirst = {}, byCol = {};
    all.forEach((x) => { (byFirst[x.first] = byFirst[x.first] || []).push(x.total); x.byColor.forEach(([c, v]) => (byCol[c] = byCol[c] || []).push(v)); });
    const sh = { d: 0, k: 0, w: 0, b: 0, mon: 0, hub: 0 };
    all.forEach((x) => { for (const k in sh) sh[k] += x.shapes[k]; });
    const bands = R.bands().map((b) => [b.name + ' ' + b.min + '-' + (b.max > 999 ? '' : b.max), all.filter((x) => x.total >= b.min && x.total <= b.max).length]);
    const routes = {}; all.forEach((x) => { routes[x.route] = (routes[x.route] || 0) + 1; });
    const topR = Object.entries(routes).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => k + ' ' + (100 * v / all.length).toFixed(1) + '%');
    const pencil = Object.values(byFirst).map(mean);
    const res = {
      games: all.length, goals, mean: +mean(tot).toFixed(1), min: tot[0], p10: tot[Math.floor(tot.length * 0.1)], median: tot[Math.floor(tot.length / 2)], p90: tot[Math.floor(tot.length * 0.9)], max: tot[tot.length - 1],
      lineMean: +mean([].concat(...all.map((x) => x.lines))).toFixed(1), junc: +mean(all.map((x) => x.junc)).toFixed(1), fly: +mean(all.map((x) => x.fly)).toFixed(1), goalPts: +mean(all.map((x) => x.goals)).toFixed(1), toursPerGame: +mean(all.map((x) => x.tours)).toFixed(2), deadPerGame: +mean(all.map((x) => x.dead)).toFixed(2),
      byFirstPencil: Object.fromEntries(Object.entries(byFirst).map(([k, v]) => [k, +mean(v).toFixed(1)])),
      lineByColor: Object.fromEntries(Object.entries(byCol).map(([k, v]) => [k, +mean(v).toFixed(1)])),
      stopsVisitedPerGame: Object.fromEntries(Object.entries(sh).map(([k, v]) => [k, +(v / all.length).toFixed(1)])),
      bands,
      casual: CASUAL, nowild: NOWILD,
      qsAll: process.argv.includes('--dump') ? all.map((x) => x.qs) : undefined,
      questRates: Object.fromEntries(R.quests().map((q, k) => [q.id + ' ' + q.k + '>=' + q.n, +(100 * mean(all.map((x) => x.quest[k]))).toFixed(1)])),
      questStatMeans: Object.fromEntries(['total', 'districts', 'landmarks', 'flyTwice', 'junc3', 'hubLines', 'corners', 'run', 'bridges', 'stairSets', 'stairs', 'gatesOnOne', 'wild'].map((k) => [k, +mean(all.map((x) => x.qs[k])).toFixed(2)])),
      map: R.MAP_ID, stairs: D.rule === 'stairs' ? STAIRS : undefined,
      pencilSpreadPct: +(100 * (Math.max(...pencil) - Math.min(...pencil)) / mean(tot)).toFixed(1),
      bestLineRoutes: Object.keys(routes).length, topRoutes: topR,
      ruleBonusPerGame: +mean(all.map((x) => x.rule.bonus)).toFixed(1), ruleUsesPerGame: +mean(all.map((x) => x.rule.n)).toFixed(2), gatesPerGame: +mean(all.map((x) => x.rule.gates)).toFixed(2)
    };
    console.log(JSON.stringify(res, null, arg('json', false) ? 0 : 1));
  });
}
