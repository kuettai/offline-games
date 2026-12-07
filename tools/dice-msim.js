// Pip Climb v1.33.0 balance matrix (not shipped): every weapon, empty tree and full tree (Common + class + the
// weapon's best v1.32.0 path), at the given levels, a few processes at a time. Also pacts (with / without).
// Run: node tools/dice-msim.js [codes=500] [levels=0,3,5] [jobs=10] [trees=empty,full] [only=sword,fire] [pacts=id,id] > out.jsonl
// Prints one JSON line a set-up: { id, lv, tree, pact, winPct, clearPct, avgTurns }.
const { execFile } = require('child_process');
const path = require('path');
const M = require('../games/dice/dice-meta.js');
const { branch, LETTER } = require('./dice-wsim.js');
// The best weapon path at L3 in v1.32.0 (REPORT-v1.32.0.md).
const BEST = { sword: 'A-x', dual: 'B-y', long: 'A-x', fire: 'B-x', short: 'B-x', longbow: 'A-y', cross: 'A-y', acid: 'B-y',
  oak: 'B-y', firestaff: 'B-y', rune: 'A-y', storm: 'A-y', tower: 'B-x', spiked: 'B-y', mace: 'B-y', bash: 'A-y' };
const W2C = (w) => require('../games/dice/dice.js').weapon(w).cls;
function own(w, tree) {
  if (tree === 'empty') return [];
  const cls = W2C(w), common = M.NODES.filter((n) => n.tree === 'common').map((n) => n.id);
  const b = BEST[w].split('-');
  return common.concat(branch(cls, 'A', 'x'), branch(cls, 'B', 'x'), branch(w, b[0], b[1]));
}
if (require.main === module) {
  const n = +process.argv[2] || 500, lvs = (process.argv[3] || '0,3,5').split(',').map(Number), jobs = +process.argv[4] || 10;
  const trees = (process.argv[5] || 'empty,full').split(','), only = process.argv[6] && process.argv[6] !== '-' ? process.argv[6].split(',') : M.WEAPON_IDS;
  const pacts = process.argv[7] ? process.argv[7].split(',') : [null];
  const list = [];
  only.forEach((w) => trees.forEach((tree) => lvs.forEach((lv) => pacts.forEach((p) => list.push({ w, tree, lv, pact: p === 'none' ? null : p })))));
  let next = 0, live = 0;
  const sim = path.join(__dirname, 'dice-sim.js');
  const run = () => {
    while (live < jobs && next < list.length) {
      const x = list[next++];
      live++;
      const o = own(x.w, x.tree).concat(x.pact ? [x.pact] : []);
      const code = `const {sim}=require(${JSON.stringify(sim)});const r=sim(${n},0,${x.lv},${JSON.stringify(LETTER[x.w])},{own:${JSON.stringify(o)},thr:null});` +
        'process.stdout.write(JSON.stringify({winPct:r.winPct,clearPct:r.clearPct,avgTurns:r.avgTurns}))';
      execFile(process.execPath, ['-e', code], { maxBuffer: 1 << 20 }, (err, stdout) => {
        live--;
        const r = err ? { error: String(err).slice(0, 300) } : JSON.parse(stdout);
        console.log(JSON.stringify(Object.assign({ id: x.w, lv: x.lv, tree: x.tree, pact: x.pact }, r)));
        run();
      });
    }
  };
  run();
}
module.exports = { own, BEST };
