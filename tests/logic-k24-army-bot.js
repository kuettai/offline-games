// Pip Knights24 army: a casual, human-like bot (battles-v2/src/sim.js, ported to the RPG.k24Army* API). Node only.
// Casual = one squad at a time, 1-ply greedy (best hit for that squad now, no plan past it), glances at foe threat only
// `look` of the time, and `mistake` of its picks are a random one of its top 4. Seeded, so a run is repeatable.
'use strict';
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D, H = RPG.k24ArmyHelpers;
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function value(A, p) {
  let v = 0;
  p.hits.forEach((h) => { const x = H.get(A, h.id), w = x.banner ? 1.6 : x.cmd ? 1.2 : x.kind === 'gate' ? 1.4 : 1; v += (h.from - h.to) * w; if (h.to <= 0) v += x.banner ? 500 : x.kind === 'gate' ? 60 : 14; });
  if (p.shred) p.hits.forEach((h) => { const x = H.get(A, h.id); v += p.shred * (x.banner ? 9 : x.cmd ? 5 : 2); });
  if (p.ret) v -= (p.ret.from - p.ret.to) * 0.7 + (p.ret.to <= 0 ? 15 : 0);
  (p.heal || []).forEach((h) => { v += (h.to - h.from) * 0.9; });
  return v;
}
function threat(A, B) {   // rough: how many foes could touch each square next turn (straight line, no ground)
  const m = {};
  A.squads.forEach((f) => {
    if (f.side !== 1 || f.out || f.rule === 'still') return;
    const r = (f.rule === 'hold' || f.rule === 'hill' || (f.wake && A.turn < f.wake) ? 0 : H.moveOf(D, f)) + H.rangeOf(D, A, f)[1];
    for (let c = 0; c < B.cols; c++) for (let w = 0; w < B.rows; w++) if (Math.abs(c - f.col) + Math.abs(w - f.row) <= r) m[c + ',' + w] = (m[c + ',' + w] || 0) + (f.cmd ? 2 : 1);
  });
  return m;
}
// Where the squad wants to be: the nearest live banner (or gate first), beside the cart (escort), its post (hold).
function aimOf(A, B, s) {
  if (A.goal === 'escort') { const c = A.squads.find((x) => x.cart); return { col: Math.min(B.cols - 1, c.col + 1), row: c.row + (s.row < c.row ? -1 : 1) }; }
  if (A.goal === 'hold') { const p = B.start[(+s.id.slice(1) - 1) % B.start.length]; return { col: p[0] + 1, row: p[1] }; }
  const gates = A.squads.filter((x) => x.kind === 'gate' && !x.out);
  if (gates.length) return gates[0];
  const bs = A.squads.filter((x) => x.banner && !x.out).sort((a, b) => H.dist(a, s) - H.dist(b, s));
  return bs[0] || s;
}
// Steps from every square to the goal over passable ground (squads ignored), so walls and rivers are walked round.
function field(B, goal) {
  const T = D.army.tune.rules.ground, d = {}, q = [[goal.col, goal.row]];
  d[goal.col + ',' + goal.row] = 0;
  while (q.length) {
    const [c, r] = q.shift(), k = d[c + ',' + r];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = c + dx, y = r + dy; if (x < 0 || y < 0 || x >= B.cols || y >= B.rows) continue;
      const g = T[B.map[y][x]] || T['.']; if (g.cost >= 99 || d[x + ',' + y] != null) continue;
      d[x + ',' + y] = k + 1; q.push([x, y]);
    }
  }
  return (c) => { const v = d[c.col + ',' + c.row]; return v == null ? H.dist(c, goal) + 20 : v; };
}
function botTurn(A, R, o) {
  const B = D.army.battles[A.battle];
  A.squads.filter((s) => s.side === 0 && !s.out && !s.cart).forEach((s) => {
    if (A.over || s.out || s.done) return;
    const th = R() < o.look ? threat(A, B) : null, opts = [], home = { col: s.col, row: s.row }, goal = aimOf(A, B, s), far = field(B, goal);
    const cells = RPG.k24ArmyReach(D, A, s.id).concat([home]);
    cells.forEach((c) => {
      s.col = c.col; s.row = c.row;
      const adv = -0.8 * far(c) - (th ? (th[c.col + ',' + c.row] || 0) * (s.troops < 14 ? 3 : 1) : 0);
      opts.push({ c, v: adv });
      RPG.k24ArmyTargets(D, A, s.id).forEach((t) => { opts.push({ c, t, v: value(A, RPG.k24ArmyPreview(D, A, s.id, t)) + adv * 0.3 }); });
      if (o.powers) s.powers.forEach((pid) => {
        if (!RPG.k24ArmyCanCast(D, A, s.id, pid)) return;
        const P = D.army.powers[pid];
        if (P.aim === 'foe') RPG.k24ArmyPowerTargets(D, A, s.id, pid).forEach((t) => { opts.push({ c, t, pid, v: value(A, RPG.k24ArmyPreview(D, A, s.id, t, pid)) + adv * 0.3 - 2 }); });
        else {
          const p = RPG.k24ArmyPreview(D, A, s.id, null, pid);
          let v = value(A, p) - 6;
          if (P.effect.type === 'half') v = (p.wall.length - 1) * 5 + (th ? (th[c.col + ',' + c.row] || 0) * 3 : 4) - 8;
          opts.push({ c, pid, v: v + adv * 0.3 });
        }
      });
    });
    s.col = home.col; s.row = home.row;
    opts.sort((a, b) => b.v - a.v);
    const pick = R() < o.mistake ? opts[Math.floor(R() * Math.min(4, opts.length))] : opts[0];
    if (pick.c.col !== s.col || pick.c.row !== s.row) RPG.k24ArmyMove(D, A, s.id, pick.c.col, pick.c.row);
    if (pick.pid) RPG.k24ArmyCast(D, A, s.id, pick.pid, pick.t || null);
    else if (pick.t) RPG.k24ArmyAttack(D, A, s.id, pick.t);
    else RPG.k24ArmyWait(D, A, s.id);
  });
  // the cart: the player walks it one square on when the way is clear (a casual player does this most turns)
  A.squads.filter((s) => s.cart && !s.out).forEach((c) => {
    if (A.over || R() < o.mistake) return;
    const fw = RPG.k24ArmyReach(D, A, c.id).filter((q) => q.row === c.row && q.col > c.col).sort((a, b) => b.col - a.col)[0];
    if (fw) RPG.k24ArmyMove(D, A, c.id, fw.col, fw.row);
  });
}
function run(battle, seed, o) {
  const R = rng(seed), st = { seats: o.seats || null }, A = RPG.k24ArmyStart(D, st, battle, o.prep || null, { noPowers: !o.powers, seats24: o.seats24 });
  let guard = 0;
  while (!A.over && guard++ < 40) { botTurn(A, R, o); if (!A.over) RPG.k24ArmyFoePhase(D, A); }
  return { win: A.over === 'win', turn: A.turn, used: Object.keys(A.used).length };
}
function table(battle, o) {
  let w = 0, turns = 0, used = 0;
  const from = o.from || 1, n = o.runs;
  for (let i = from; i < from + n; i++) { const r = run(battle, i * 7919, o); if (r.win) { w++; turns += r.turn; } used += r.used; }
  return { runs: n, wins: w, turns, used };
}
module.exports = { run, table, botTurn, rng };
