// Bug Path combo-balance sim (bug-path-2/combo-balance). Not shipped. Run from the repo root:
//   node tools/bugpath-core.js runs maps cores tree mk   e.g. 50 1-30 rod+barrel,ink+stamp full 31
// A core bot builds only its 2 towers (tools/bugpath-sim.js bot 'core'). Prints one line a map: win % per core.
const SIM = require('./bugpath-sim.js');
const [runs, mapsA, coresA, tree, mk] = [+(process.argv[2] || 50), process.argv[3] || '1-30', process.argv[4] || 'rod+barrel', process.argv[5] || 'full', process.argv[6] || '0'];
const maps = []; mapsA.split(',').forEach((x) => { const [a, b] = x.split('-').map(Number); for (let m = a; m <= (b || a); m++) maps.push(m); });
const cores = coresA.split(',');
process.env.MK = mk;
const out = {};
for (const m of maps) {
  out[m] = {};
  for (const c of cores) {
    const pr = c.split('+'); process.env.CORE = pr.join(','); process.env.KIT = pr.join(',');
    let w = 0; for (let i = 1; i <= runs; i++) if (SIM.run('core', i, m, tree).won) w++;
    out[m][c] = Math.round(1000 * w / runs) / 10;
  }
  console.log(JSON.stringify({ m, tree, mk, r: out[m] }));
}
