// Bug Path Challenge row scan (design bug-path-2/combo-balance part 2). Not shipped. Run from the repo root:
//   node tools/bugpath-chrows.js runs stages [rows=2,3,4]
// For each challenge: the loose-plan player (tools/bugpath-chsim.js playPlan) at the max tree (kit rows only), then
// with each kit tower's row on each other side. Prints win % per box: the row whose sides differ most is the key.
const BP = require('../games/bugpath/bugpath.js');
const CS = require('./bugpath-chsim.js');
const SIM = require('./bugpath-sim.js');
const runs = +(process.argv[2] || 30), rowsA = (process.argv[4] || '2,3,4').split(',').map(Number);
const st = []; (process.argv[3] || '1-30').split(',').forEach((x) => { const [a, b] = x.split('-').map(Number); for (let m = a; m <= (b || a); m++) st.push(m); });
function rate(m, tree) {
  let w = 0;
  for (let i = 1; i <= runs; i++) { const s = playWith(m, tree, i); if (s.won) w++; }
  return Math.round(1000 * w / runs) / 10;
}
function playWith(m, tree, seed) { return CS.playPlanTree(m, tree, seed); }
for (const m of st) {
  const C = BP.CHALLENGES[m], base = SIM.treeOf('max'), out = { m, name: C.name, max: rate(m, base), off: rate(m, {}), rows: {} };
  for (const k of C.kit) {
    if (!BP.TREE[k]) continue;
    BP.TREE[k].rows.forEach((row, i) => {
      if (rowsA.indexOf(i) < 0) return;
      const key = BP.treeKey(k, i), r = {};
      for (let j = 0; j < row.length; j++) { const sd = 'abc'[j], t = Object.assign({}, base); t[key] = sd; r[sd + ':' + row[j].id] = sd === base[key] ? out.max : rate(m, t); }
      out.rows[key] = r;
    });
  }
  console.log(JSON.stringify(out));
}
