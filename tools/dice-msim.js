// Pip Climb v1.33.0 balance matrix (not shipped): every weapon, empty tree and full tree (Common + class + the
// weapon's best v1.32.0 path), at the given levels, on worker threads. Also pacts (with / without).
// Run: node tools/dice-msim.js [codes=500] [levels=0,3,5] [jobs=6] [trees=empty,full] [only=sword,fire] [pacts=id,id] [--jobs N] > out.jsonl
// Prints one JSON line a set-up: { id, lv, tree, pact, winPct, clearPct, avgTurns }.
const M = require('../games/dice/dice-meta.js');
const { branch, LETTER } = require('./dice-wsim.js');
// The best weapon path at L3 in v1.32.0 (REPORT-v1.32.0.md).
const BEST = { sword: 'A-x', dual: 'B-y', long: 'A-x', fire: 'B-x', short: 'B-x', longbow: 'A-y', cross: 'A-y', acid: 'B-y',
  oak: 'B-y', firestaff: 'B-y', rune: 'A-y', storm: 'A-y', tower: 'B-x', spiked: 'B-y', mace: 'B-y', bash: 'A-y', hands: 'A-x' };
const W2C = (w) => require('../games/dice/dice.js').weapon(w).cls;
function own(w, tree) {
  if (tree === 'empty') return [];
  const cls = W2C(w), common = M.NODES.filter((n) => n.tree === 'common').map((n) => n.id);
  const b = BEST[w].split('-');
  return common.concat(branch(cls, 'A', 'x'), branch(cls, 'B', 'x'), branch(w, b[0], b[1]));
}
if (require.main === module) {
  // v1.38.1: the codes of every set-up are split over --jobs worker threads (tools/dice-par.js); lines print in set-up order.
  const P = require('./dice-par.js');
  const f = P.flags(process.argv.slice(2)), args = f.args, jobs = f.jobs || +args[2] || 6;
  const n = +args[0] || 500, lvs = (args[1] || '0,3,5').split(',').map(Number);
  const trees = (args[3] || 'empty,full').split(','), only = args[4] && args[4] !== '-' ? args[4].split(',') : M.WEAPON_IDS;
  const pacts = args[5] ? args[5].split(',') : [null];
  const list = [];
  only.forEach((w) => trees.forEach((tree) => lvs.forEach((lv) => pacts.forEach((p) => list.push({ w, tree, lv, pact: p === 'none' ? null : p })))));
  P.run(list.map((x) => ({ n, lv: x.lv, w: LETTER[x.w], meta: { own: own(x.w, x.tree).concat(x.pact ? [x.pact] : []), thr: null } })), jobs).then((res) => res.forEach((r, i) => {
    const x = list[i];
    console.log(JSON.stringify({ id: x.w, lv: x.lv, tree: x.tree, pact: x.pact, winPct: r.winPct, clearPct: r.clearPct, avgTurns: r.avgTurns }));
  }));
}
module.exports = { own, BEST };
