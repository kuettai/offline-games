// Pip Climb pacing (v1.85.0; was the v1.32.0 climb): a "regular player" bot (not shipped). Classes and weapons open as
// in the game (D.CLASSES open / openCls, a weapon by that class's best win). Each run: the next open class in turn, its
// next open weapon in turn, at one level above that class's best win (L3 at most; v1.89.0, was L5). On L3 after an L3 win of that class:
// threats, +2 points a L3 win (all at most). After each run it buys the cheapest box it wants: Common, class trees, the
// weapon trees of weapons it has used (picks: the first of the two). Pacts and the shop left out. M.earn pays the
// first-win bonus too. Prints a line a seed: the run that bought the last box, and the wallet / Pips a run on the way.
// Run: node tools/dice-journey.js [seeds=2] [runs=200] [--jobs 2]
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');
const { bot } = require('./dice-sim.js');

const firstOfPick = (n) => !(n.pick && M.NODES.filter((m) => m.pick === n.pick)[0] !== n);
const want = M.NODES.filter((n) => n.tree !== 'pact' && firstOfPick(n)), wantCost = want.reduce((a, n) => a + n.cost, 0);
function journey(sd, maxRuns) {
  const st = M.blank(), won = {}, lv = { won: -1 }, l5w = {}, turnW = {}, thrOrder = [], log = [];
  M.THREATS.forEach((t) => { for (let r = 1; r <= t.ranks; r++) thrOrder.push(t.id); });
  const best = (c) => (won[c] == null ? -1 : won[c]);
  const clsOpen = (k) => k.open < 0 || (k.openCls ? best(k.openCls) : lv.won) >= k.open;
  let full = 0, r90 = 0, ci = 0, fw = 0;
  for (let run = 1; run <= maxRuns; run++) {
    const open = D.CLASSES.filter(clsOpen), k = open[ci++ % open.length];
    const ws = k.weapons.filter((w) => w.open < 0 || best(k.id) >= w.open);
    const w = ws[(turnW[k.id] = (turnW[k.id] || 0) + 1) % ws.length];
    const level = Math.min(D.TOP, best(k.id) + 1);
    let thr = null;
    if (level === D.TOP && l5w[k.id]) {
      thr = {}; let pts = 0;
      for (const id of thrOrder) { if (pts >= 2 * l5w[k.id]) break; thr[id] = (thr[id] || 0) + 1; pts = M.threatPts(thr); }
    }
    const code = 'R' + D.lvl(level).ch + k.ch + w.ch + (k.id === 'warrior' || k.id === 'archer' ? 'N' : '') + '-' + String(sd * 10000 + run).padStart(5, '0');
    const r = bot(code, { own: M.treeOpen(lv) ? M.activeOwn(st) : [], thr });   // v1.88.2 pacts switched off stay out
    const got = M.earn(st, r.s);
    fw += r.s.fwGot || 0;
    if (r.won) { won[k.id] = Math.max(best(k.id), level); lv.won = Math.max(lv.won, level); if (level === D.TOP) l5w[k.id] = (l5w[k.id] || 0) + 1; }
    for (;;) {
      const can = want.filter((n) => !M.cantBuy(st, lv, n.id)).sort((a, b) => a.cost - b.cost);
      if (!can.length) break;
      M.buy(st, lv, can[0].id);
    }
    if (!full && want.every((n) => M.owns(st, n.id))) full = run;
    if (!r90 && M.spentOn(st, null) >= 0.9 * wantCost) r90 = run;
    log.push([run, level, thr ? M.threatPts(thr) : 0, r.won ? 1 : 0, got, st.pips, M.spentOn(st, null)]);
  }
  const at = (n) => log[Math.min(n, log.length) - 1];
  const avg = (a, b) => { const x = log.slice(a, b); return x.length ? Math.round(x.reduce((s, y) => s + y[4], 0) / x.length * 10) / 10 : 0; };
  return { seed: sd, wantCost, full: full || '>' + maxRuns, r90: r90 || '>' + maxRuns, firstWinPips: fw,
    pipsRun: { '1-20': avg(0, 20), '21-50': avg(20, 50), '51-100': avg(50, 100), '101-150': avg(100, 150), '151-200': avg(150, 200) },
    spent: { 20: at(20)[6], 50: at(50)[6], 100: at(100)[6], 150: at(150)[6] }, wallet: { 100: at(100)[5], 150: at(150)[5], end: log[log.length - 1][5] } };
}
module.exports = { journey };
if (require.main === module) {
  const P = require('./dice-par.js');
  const f = P.flags(process.argv.slice(2)), seeds = +f.args[0] || 2, maxRuns = +f.args[1] || 200;
  const tasks = [];
  for (let sd = 0; sd < seeds; sd++) tasks.push({ mod: __filename, fn: 'journey', args: [sd, maxRuns] });
  P.pool(tasks, f.jobs || 2).then((out) => out.forEach((o) => console.log(JSON.stringify(o))));
}
