// Pip Climb v1.32.0 tuning (not shipped): try weapon tree perk numbers straight on s.wt, a few processes at a time.
// Run: node tools/dice-wsim-fx.js <codes> <level> <letter> <jobs> '<label>={"per":1};<label>={...}'
// Each set-up has the full Common tree and the class tree (picks X) under it, as tools/dice-wsim.js does.
const { execFile } = require('child_process');
const path = require('path');
const M = require('../games/dice/dice-meta.js');
const D = require('../games/dice/dice.js');
const W = require('./dice-wsim.js');
const [n, lv, letter, jobs, spec] = process.argv.slice(2);
const cls = D.parseCode('R' + letter + '-00001').cls;
const own = M.NODES.filter((x) => x.tree === 'common').map((x) => x.id).concat(W.branch(cls, 'A', 'x'), W.branch(cls, 'B', 'x'));
const list = spec.split(';').map((p) => { const i = p.indexOf('='); return { l: p.slice(0, i), wt: JSON.parse(p.slice(i + 1) || '{}') }; });
let i = 0, live = 0;
const sim = path.join(__dirname, 'dice-sim.js');
(function run() {
  while (live < +jobs && i < list.length) {
    const x = list[i++]; live++;
    const code = `const {sim}=require(${JSON.stringify(sim)});const r=sim(${n},0,${lv},${JSON.stringify(letter)},{own:${JSON.stringify(own)},thr:null,wt:${JSON.stringify(x.wt)}});process.stdout.write(String(r.winPct))`;
    execFile(process.execPath, ['-e', code], (e, out) => { live--; console.log(letter, 'L' + lv, x.l, JSON.stringify(x.wt), e ? 'ERR ' + String(e).slice(0, 100) : out); run(); });
  }
})();
