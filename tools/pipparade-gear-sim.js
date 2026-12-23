// Pip Parade gear balance (v1.163.0): won% per stage with no gear and with the design's best sets (offline-apps-design/block-quest/gear,
// sims/out-best.txt), through PQGear.stats, so the 1-Epic cap counts. Same bot and seeds as tools/pipparade-sim.js.
// node tools/pipparade-gear-sim.js [runs=200] [level=3]
// Targets (design): Lv 3, Pip Guard + Peg Shot + Brew Sip, Attic: none ~64, best with 1 Epic ~83 (about Lv 4 with no gear, 82).
const PQ = require('../games/pipparade/pipparade.js');
const PQGear = require('../games/pipparade/gear.js');
const bot = require('./pipparade-bot.js');
function play(stage, seed, party, lv, sk, gear) {
  const S = PQ.newRun(stage, 'light', seed, party, lv, sk, null, gear);
  let look = 0;
  while (S.phase !== 'won' && S.phase !== 'lost' && S.t < 600) {
    PQ.tick(S); S.fx.length = 0;
    if ((look += PQ.TICK) >= 0.5 - 1e-9) { look = 0; const a = bot(S, PQ); if (a && a.charm) PQ.useCharm(S); else if (a) PQ.tap(S, a.tap); S.fx.length = 0; }
  }
  return S;
}
// worn: { hero: [tool, trinket] }, every item at +2
function gearOf(worn, party, sk) {
  const g = PQGear.blank();
  for (const h in worn) { g.on[h] = worn[h].slice(); worn[h].forEach((id) => { g.own[id] = PQGear.MAX_UP; }); }
  return PQGear.stats(g, party, sk);
}
const SETS = {
  none: {},
  'best 0 Epic': { pip: ['pencil', 'acorn'], peg: ['needle', 'felt'], brew: ['toothpick', 'button'] },
  'best 1 Epic': { pip: ['fork', 'felt'], peg: ['band', 'acorn'], brew: ['toothpick', 'tealight'] },
  '3 Epics (cap: 1 counts)': { pip: ['fork', 'acorn'], peg: ['band', 'feather'], brew: ['strainer', 'button'] }
};
if (require.main === module) {
  const N = +process.argv[2] || 200, L = +process.argv[3] || 3;
  const party = ['pip', 'peg', 'brew'], sk = { pip: L >= 2 ? 1 : 0, peg: 0, brew: 0 }, lv = { pip: L, peg: L, brew: L };
  console.log(`party ${party.map((id) => PQ.HEROES[id].name + ' ' + PQ.HEROES[id].sk[sk[id]].name).join(', ')}, level ${L}, ${N} runs, Night Light. Items at +2.`);
  console.log('gear'.padEnd(26) + PQ.STAGES.map((s) => s.name.padStart(9)).join(''));
  for (const name in SETS) {
    const gear = gearOf(SETS[name], party, sk);
    const row = PQ.STAGES.map((s, st) => { let w = 0; for (let i = 0; i < N; i++) if (play(st, 1000 + i * 7919, party, lv, sk, gear).phase === 'won') w++; return (100 * w / N).toFixed(1).padStart(9); });
    console.log(name.padEnd(26) + row.join(''));
  }
}
module.exports = { play, gearOf, SETS };
