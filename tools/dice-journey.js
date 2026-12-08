// Pip Climb v1.32.0: how many runs fill the trees (not shipped). A bot player climbs: each run is at one level
// above the best won (L5 at most), the classes take turns as they open (Archer after a win, Mage after an L2 win,
// Guardian after a Mage win), each class plays its first weapon. After each run it buys the cheapest box it can
// (Common and class trees; a pick: the first of the two). Prints the runs to fill Common + all 4 class trees, then the
// Pips a run after that and the runs a weapon tree (both branches, one side of each pick) takes at that rate.
// Run: node tools/dice-journey.js [seeds=4] [max runs=120] [--jobs N]
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');
const { bot } = require('./dice-sim.js');

const want = M.NODES.filter((n) => !M.WT[n.tree] && n.tree !== 'pact' && !(n.pick && M.NODES.filter((m) => m.pick === n.pick)[0] !== n));
const wtCost = M.NODES.filter((n) => n.tree === 'fire' && !(n.pick && n.id.slice(-1) === 'y')).reduce((a, n) => a + n.cost, 0);
// One seed's climb (run on a worker thread by tools/dice-par.js).
function journey(sd, maxRuns) {
  const st = M.blank(), lv = { won: -1, wonM: -1 };
  let full = 0, late = [];
  for (let run = 1; run <= maxRuns; run++) {
    const open = D.CLASSES.filter((k) => k.id === 'warrior' || (k.id === 'archer' && lv.won >= 0) || (k.id === 'mage' && lv.won >= 2) || (k.id === 'guardian' && lv.wonM >= 0));
    const k = open[run % open.length], w = k.weapons[0], level = Math.min(5, lv.won + 1);
    const code = 'R' + D.LEVELS[level].ch + k.ch + w.ch + (k.id === 'warrior' || k.id === 'archer' ? 'N' : '') + '-' + String(sd * 1000 + run).padStart(5, '0');
    const r = bot(code, { own: M.treeOpen(lv) ? st.own : [], thr: null });
    M.earn(st, r.s);
    if (r.won) { lv.won = Math.max(lv.won, level); if (k.id === 'mage') lv.wonM = Math.max(lv.wonM, level); }
    for (;;) {
      const can = want.filter((n) => !M.cantBuy(st, lv, n.id)).sort((a, b) => a.cost - b.cost);
      if (!can.length) break;
      M.buy(st, lv, can[0].id);
    }
    if (!full && want.every((n) => M.owns(st, n.id))) full = run;
    if (full && run > full) late.push(M.pips(r.s));
    if (full && late.length >= 10) break;
  }
  const lp = late.length ? late.reduce((a, b) => a + b, 0) / late.length : 0;
  return { seed: sd, runsToFill: full || ('>' + maxRuns), latePips: Math.round(lp * 10) / 10, weaponRuns: lp ? Math.round(wtCost / lp * 10) / 10 : null, earned: st.earned };
}
module.exports = { journey };
if (require.main === module) {
  // v1.38.1: the seeds run on --jobs worker threads (default 6, tools/dice-par.js); lines print in seed order.
  const P = require('./dice-par.js');
  const f = P.flags(process.argv.slice(2)), seeds = +f.args[0] || 4, maxRuns = +f.args[1] || 120;
  const tasks = [];
  for (let sd = 0; sd < seeds; sd++) tasks.push({ mod: __filename, fn: 'journey', args: [sd, maxRuns] });
  P.pool(tasks, f.jobs || 6).then((out) => {
    out.forEach((o) => console.log(JSON.stringify(o)));
    console.log('Common + class boxes to buy:', want.length, '=', want.reduce((a, n) => a + n.cost, 0), 'Pips; a weapon tree:', wtCost, 'Pips');
  });
}
