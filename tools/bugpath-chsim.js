// Bug Path Challenge bot (design bug-path-2/combo-balance part 2). Not shipped. Run from the repo root:
//   node tools/bugpath-chsim.js runs stages trees     e.g. 100 1-30 off,max,key,nokey
// A plain player on a challenge: the set kit, cap, 180 gold, 20 lives; it builds each kit tower once (the Honey Pot
// first), takes each to level 2, then fills up to the cap with its hitters and takes them to the last pick (bot sides).
// Squares: one of the 3 best by road cover (seeded). trees: off (tree off), max (every row, bot sides, kit rows only),
// key (max with the challenge's key box), nokey (max with the key row on its other side). CHX=m:x scales chHp.
const BP = require('../games/bugpath/bugpath.js');
const SIM = require('./bugpath-sim.js');
if (process.env.CHX) process.env.CHX.split(',').forEach((x) => { const [m, k] = x.split(':'); BP.MAPS[m].chHp *= +k; });
const SUP = { glue: 1, sprinkler: 1, barrel: 1, fan: 1, mirror: 1, candle: 1, sugar: 1, honey: 1, lamp: 0 };
function planOf(kit) {
  const hit = kit.filter((k) => !SUP[k]), sup = kit.filter((k) => SUP[k] && k !== 'honey'), out = [];
  if (kit.includes('honey')) out.push('honey');
  hit.forEach((k, i) => { out.push(k); if (sup[i]) out.push(sup[i]); });
  sup.slice(hit.length).forEach((k) => out.push(k));
  kit.filter((k) => k !== 'honey').forEach((k) => out.push('up ' + k));
  for (let i = 0; i < 8; i++) hit.forEach((k) => out.push(k, 'up ' + k, 'up ' + k));
  kit.forEach((k) => out.push('up ' + k, 'up ' + k));
  return out;
}
function treeFor(m, kind) {
  if (kind === 'off') return {};
  const t = SIM.treeOf('max'), C = BP.CHALLENGES[m];
  if (C.key && (kind === 'key' || kind === 'nokey')) {
    const [br, row, side] = C.key.split(':'), n = BP.TREE[br].rows[+row].length, k = BP.treeKey(br, +row);
    t[k] = kind === 'key' ? side : 'abc'[('abc'.indexOf(side) + 1) % n];
  }
  return t;
}
function act(s, plan, rnd) {
  for (let g = 0; g < 6 && plan.length; g++) {
    const it = plan[0];
    if (it.startsWith('up ')) {
      const k = it.slice(3), t = s.towers.filter((x) => x.k === k && x.lvl < 2).sort((a, b) => a.lvl - b.lvl)[0];
      if (!t) { plan.shift(); continue; }
      if (!BP.upgrade(s, t, t.lvl === 1 ? (SIM.BOT_FORKS[BP.worldOf(s.map).id][k] || BP.FORK_TODAY[k]) : undefined)) return; plan.shift();
    } else {
      if (s.cap && s.towers.length >= s.cap) { plan.shift(); continue; }
      if (s.gold < BP.costOf(s, it)) return;
      const tl = SIM.bestTile(s, it, rnd); if (!tl) { plan.shift(); continue; }
      if (s.gold < BP.buildCost(s, it, tl[1], tl[2])) return;
      BP.build(s, it, tl[1], tl[2]); plan.shift();
    }
  }
}
function play(m, kind, seed) {
  const s = BP.newChallenge(m, treeFor(m, kind)), plan = planOf(BP.CHALLENGES[m].kit), rnd = SIM.rngOf(seed);
  let tick = 0;
  while (!s.over) {
    act(s, plan, rnd); BP.startWave(s);
    while (s.running && !s.over && s.time < 5000) { BP.step(s, 0.05); if (++tick % 20 === 0) act(s, plan, rnd); }
    if (s.time >= 5000) break;
  }
  return s;
}
// A player who follows the proven plan loosely (the challenge win %): each build goes on its own square, or with
// NOISE_SQ (0.35) on one of the 3 best free squares by road cover; each step comes one wave late with NOISE_LATE (0.15).
// A step it cannot pay waits (tried again every second, also mid-wave). Upgrades and sells follow the tower, not the square.
const NOISE_SQ = +(process.env.NOISE_SQ || 0.35), NOISE_LATE = +(process.env.NOISE_LATE || 0.15);
function playPlan(m, kind, seed) {
  const s = BP.newChallenge(m, typeof kind === 'object' ? kind : treeFor(m, kind)), rnd = SIM.rngOf(seed), at = {};
  const steps = BP.CHALLENGES[m].plan.map((st) => ({ st, w: st[0] + (seed > 0 && rnd() < NOISE_LATE ? 1 : 0) }));
  // keep the order of steps on one square (an upgrade never before its build)
  for (let i = 1; i < steps.length; i++) if (steps[i].w < steps[i - 1].w && steps[i].st[2] === steps[i - 1].st[2] && steps[i].st[3] === steps[i - 1].st[3]) steps[i].w = steps[i - 1].w;
  steps.sort((a, b) => a.w - b.w);
  function doStep(x) {
    const st = x.st, a = st[1], q = st[2] + ',' + st[3];
    if (a === 'b' || a === 'm') {
      let c = st[2], r = st[3];
      if (seed > 0 && a === 'b' && !BP.TOWERS[st[4]].road && st[4] !== 'honey' && rnd() < NOISE_SQ) { const tl = SIM.bestTile(s, st[4], rnd); if (tl) { c = tl[1]; r = tl[2]; } }
      if (a === 'm') return !!BP.placeBase(s, st[4], c, r) || !BP.canBuild(s, c, r, null, 'pin');
      if (s.gold < BP.buildCost(s, st[4], c, r)) return false;
      const t = BP.build(s, st[4], c, r) || (c !== st[2] || r !== st[3] ? BP.build(s, st[4], st[2], st[3]) : null);
      if (t) at[q] = t; return !!t || s.towers.length >= s.cap;   // no square or the cap: skip it
    }
    const t = at[q]; if (!t || s.towers.indexOf(t) < 0) return true;   // its tower is gone: skip
    if (a === 's') { BP.sell(s, t); delete at[q]; return true; }
    if (a === 'u') return !!BP.upgrade(s, t, st[5] || undefined);
    return true;
  }
  function run(wv) { while (steps.length && steps[0].w <= wv) { if (!doStep(steps[0])) return; steps.shift(); } }
  let tick = 0;
  while (!s.over) {
    run(s.wave + 1); BP.startWave(s);
    while (s.running && !s.over && s.time < 5000) { BP.step(s, 0.05); if (++tick % 20 === 0) run(s.wave); }
    if (s.time >= 5000) break;
  }
  return s;
}
module.exports = { play, playPlan, playPlanTree: playPlan, treeFor };
if (require.main === module) {
  const runs = +(process.argv[2] || 100), kinds = (process.argv[4] || 'off,max,key,nokey').split(',');
  const st = []; (process.argv[3] || '1-30').split(',').forEach((x) => { const [a, b] = x.split('-').map(Number); for (let m = a; m <= (b || a); m++) st.push(m); });
  for (const m of st) {
    const r = {};
    for (const k of kinds) { if ((k === 'key' || k === 'nokey') && !BP.CHALLENGES[m].key) continue; let w = 0, g = 0; for (let i = 1; i <= runs; i++) { const s = (process.env.BOT ? play : playPlan)(m, k, i); if (s.won) { w++; if (s.lives >= 20) g++; } } r[k] = Math.round(1000 * w / runs) / 10 + (g ? '/' + Math.round(1000 * g / runs) / 10 : ''); }
    console.log(JSON.stringify({ m, name: BP.CHALLENGES[m].name, key: BP.CHALLENGES[m].key || null, r }));
  }
}
