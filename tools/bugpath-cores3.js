// Bug Path combo-balance: the smart bot with a 2-tower core in its kit (design bug-path-2/combo-balance). Not shipped.
//   node tools/bugpath-cores3.js runs stages cores tree [mk]     e.g. 50 1-30 rod+barrel,ink+stamp full 0
// Kit: the world's required towers, the core, then the bot's own kit, 6 in all; the core is built early (EXTRA at
// step 3: a, b, ups, a 2nd a) and the smart plan goes on. Prints a line a stage: win % per core.
const BP = require('../games/bugpath/bugpath.js');
const SIM = require('./bugpath-sim.js');
const [runs, stA, coresA, tree, mk] = [+(process.argv[2] || 50), process.argv[3] || '1-30', process.argv[4] || 'rod+barrel', process.argv[5] || 'full', process.argv[6] || '0'];
const st = []; stA.split(',').forEach((x) => { const [a, b] = x.split('-').map(Number); for (let m = a; m <= (b || a); m++) st.push(m); });
process.env.MK = mk;
const BASE = { 1: ['pin', 'ink', 'glue', 'lamp', 'stamp'] };
for (const m of st) {
  const W = BP.worldOf(m).id, r = {};
  for (const c of coresA.split(',')) {
    const [a, b] = c.split('+'), kit = [];
    (BP.REQUIRED[W] || []).concat([a, b], SIM.KITS[W] || BASE[1]).forEach((k) => { if (kit.length < 6 && !kit.includes(k)) kit.push(k); });
    process.env.KIT = kit.join(','); process.env.EXTRA = [a, b, 'up ' + a, 'up ' + b, a, 'up ' + a, 'up ' + a, 'up ' + b].join(','); process.env.EXTRA_AT = '3';
    let w = 0; for (let i = 1; i <= runs; i++) if (SIM.run('smart', i, m, tree).won) w++;
    r[c] = Math.round(1000 * w / runs) / 10;
  }
  console.log(JSON.stringify({ m, tree, mk, r }));
}
