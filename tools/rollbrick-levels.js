// Writes games/rollbrick/rollbrick-levels.js: the 60 Roll Brick levels, 10 per idea
// (RollBrick.PLAN), made by RollBrick.make() from fixed seeds and checked by the solver.
// Each band grows in size and par; inside a band they are sorted by par (easiest first).
// Not shipped. Run from the repo root:   node tools/rollbrick-levels.js
// Rewriting the file changes what each level number shows: do it only on purpose.
const fs = require('fs');
const path = require('path');
const R = require('../games/rollbrick/rollbrick.js');

// Size and par range for level k (0-9) of a band.
const BANDS = {
  plain:   (t) => ({ w: 5 + Math.round(t * 4), h: 4 + Math.round(t * 3), lo: 5 + Math.round(t * 11), hi: 7 + Math.round(t * 15) }),
  fragile: (t) => ({ w: 7 + Math.round(t * 2), h: 5 + Math.round(t * 2), lo: 10 + Math.round(t * 10), hi: 13 + Math.round(t * 13) }),
  soft:    (t) => ({ w: 7 + Math.round(t * 3), h: 5 + Math.round(t * 2), lo: 10 + Math.round(t * 12), hi: 13 + Math.round(t * 15) }),
  heavy:   (t) => ({ w: 7 + Math.round(t * 3), h: 5 + Math.round(t * 2), lo: 12 + Math.round(t * 12), hi: 15 + Math.round(t * 15) }),
  two:     (t) => ({ w: 9 + Math.round(t * 1), h: 6 + Math.round(t * 1), lo: 16 + Math.round(t * 12), hi: 20 + Math.round(t * 14) }),
  all:     (t) => ({ w: 9 + Math.round(t * 1), h: 6 + Math.round(t * 1), lo: 20 + Math.round(t * 12), hi: 24 + Math.round(t * 16) })
};

const out = [];
let seed = 0x5eed;
R.PLAN.forEach((band, bi) => {
  const got = [];
  for (let k = 0; k < band.n; k++) {
    const b = BANDS[band.idea](k / (band.n - 1));
    for (let tries = 0; ; tries++) {
      seed = (seed + 0x9e3779b1) >>> 0;
      const lv = R.make(seed, { w: b.w, h: b.h, idea: band.idea, iters: 900, parMax: b.hi });
      if (!lv || lv.par < b.lo) continue;
      const s = R.encode(lv);
      if (got.some((g) => g.s === s)) continue;
      got.push({ s, par: lv.par });
      break;
    }
  }
  got.sort((a, b) => a.par - b.par);
  got.forEach((g) => out.push(g.s));
  console.log(band.idea + ': pars ' + got.map((g) => g.par).join(','));
});
const body = '// Roll Brick levels, written by tools/rollbrick-levels.js (do not edit by hand).\n' +
  '// One string a level: rows split by /, then start x,y, par (fewest moves), idea.\n' +
  '(function (root) {\n  var L = [\n' + out.map((s) => "    '" + s + "'").join(',\n') + '\n  ];\n' +
  "  if (typeof module === 'object' && module.exports) module.exports = L;\n  else root.RollBrickLevels = L;\n})(this);\n";
fs.writeFileSync(path.join(__dirname, '..', 'games', 'rollbrick', 'rollbrick-levels.js'), body);
console.log('wrote ' + out.length + ' levels, ' + body.length + ' bytes');
