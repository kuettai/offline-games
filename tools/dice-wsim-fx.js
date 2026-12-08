// Pip Climb v1.32.0 tuning (not shipped): try weapon tree perk numbers straight on s.wt, on worker threads.
// Run: node tools/dice-wsim-fx.js <codes> <level> <letter> <jobs> '<label>={"per":1};<label>={...}'
// Each set-up has the full Common tree and the class tree (picks X) under it, as tools/dice-wsim.js does.
const M = require('../games/dice/dice-meta.js');
const D = require('../games/dice/dice.js');
const W = require('./dice-wsim.js');
const [n, lv, letter, jobs, spec] = process.argv.slice(2);
const cls = D.parseCode('R' + letter + '-00001').cls;
const own = M.NODES.filter((x) => x.tree === 'common').map((x) => x.id).concat(W.branch(cls, 'A', 'x'), W.branch(cls, 'B', 'x'));
const list = spec.split(';').map((p) => { const i = p.indexOf('='); return { l: p.slice(0, i), wt: JSON.parse(p.slice(i + 1) || '{}') }; });
// v1.38.1: on worker threads (tools/dice-par.js); lines print in set-up order.
require('./dice-par.js').run(list.map((x) => ({ n: +n, lv: +lv, w: letter, meta: { own, thr: null, wt: x.wt } })), +jobs || 6)
  .then((res) => res.forEach((r, i) => console.log(letter, 'L' + lv, list[i].l, JSON.stringify(list[i].wt), String(r.winPct))));
