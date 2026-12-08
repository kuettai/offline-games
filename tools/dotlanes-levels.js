// Writes games/dotlanes/dotlanes-levels.js: 10 levels for each size 5 x 5 .. 9 x 9,
// made by DotLanes.make() (one answer each), easiest first in each size (fewest
// solver steps, then fewest pairs). Not shipped. Run from the repo root:
//   node tools/dotlanes-levels.js
// Rewriting the file changes what each level number shows: do it only on purpose.
const fs = require('fs');
const path = require('path');
const D = require('../games/dotlanes/dotlanes.js');

const PER = 10;
const POOL = 60;   // boards made per size; the PER hardest are kept (was 30 of these 60 before v1.58)
const out = [];
for (const n of [5, 6, 7, 8, 9]) {
  const got = [], seen = new Set();
  for (let seed = 0; got.length < POOL; seed++) {
    const b = D.make(n, 100000 + seed);
    const s = D.encode(b);
    if (seen.has(s)) continue;
    seen.add(s);
    got.push({ s, nodes: b.nodes, k: b.dots.length });
  }
  // Keep the PER with the most solver steps (the less obvious ones), then put them easiest first.
  got.sort((a, b) => b.nodes - a.nodes || a.k - b.k);
  const keep = got.slice(0, PER).sort((a, b) => a.nodes - b.nodes || a.k - b.k);
  keep.forEach((x) => out.push(x.s));
  console.log(n + ' x ' + n + ': ' + keep.length + ' levels, pairs ' + keep.map((x) => x.k).join(','));
}
const body = '// Dot Lanes levels, written by tools/dotlanes-levels.js (do not edit by hand).\n' +
  '// One string a level: the answer, a letter per cell (a = pair 1), upper case on the dots.\n' +
  '(function (root) {\n  var L = [\n' + out.map((s) => "    '" + s + "'").join(',\n') + '\n  ];\n' +
  "  if (typeof module === 'object' && module.exports) module.exports = L;\n  else root.DotLanesLevels = L;\n})(this);\n";
fs.writeFileSync(path.join(__dirname, '..', 'games', 'dotlanes', 'dotlanes-levels.js'), body);
console.log('wrote ' + out.length + ' levels, ' + body.length + ' bytes');
