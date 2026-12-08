// Car Park: builds games/carpark/levels.js, our own 200 levels (not shipped).
//   node tools/carpark/build.js [--out games/carpark/levels.js] [--climbs N]
// Each climb starts from a random lot (CarPark.randomLot) and changes it one car at a time
// (take one out, put one in, or both), keeping a change when the hardest position it can reach
// (CarPark.reach) is at least as far from out. Each climb gives at most one level a band
// (CarPark.pick): Easy and Medium a par drawn from the climb number, Hard and Expert the hardest it found. Then 50 a band, spread over the band's pars,
// easiest first. Seeded, so the same run gives the same file.
'use strict';
const fs = require('fs');
const path = require('path');
const P = require('../../games/carpark/carpark.js');
const Run = require('../../js/run.js');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(opt('--out', path.join(__dirname, '../../games/carpark/levels.js')));
const CLIMBS = +opt('--climbs', 400), STEPS = +opt('--steps', 250);

function hardest(lot) {
  const R = P.reach(lot.cars, lot.pos);
  if (!R) return { R: null, max: -1 };
  let m = 0;
  for (let i = 0; i < R.dist.length; i++) if (R.dist[i] > m) m = R.dist[i];
  return { R, max: m };
}
function occupied(lot) {
  const g = new Int8Array(36).fill(-1);
  lot.cars.forEach((c, i) => { for (let k = 0; k < c.len; k++) g[P.cell(c, lot.pos[i], k)] = i; });
  return g;
}
function mutate(lot, rand) {
  const cars = lot.cars.slice(), pos = lot.pos.slice(), what = rand();
  if ((what < 0.4 || cars.length > 14) && cars.length > 3) {
    const i = 1 + Math.floor(rand() * (cars.length - 1));
    cars.splice(i, 1); pos.splice(i, 1);
  }
  if (what >= 0.25) {
    const g = occupied({ cars, pos });
    for (let t = 0; t < 40; t++) {
      const h = rand() < 0.5, len = rand() < 0.3 ? 3 : 2, fixed = Math.floor(rand() * 6), p = Math.floor(rand() * (7 - len));
      if (h && fixed === P.EXIT_ROW) continue;
      const c = h ? { r: fixed, c: p, len, h: true } : { r: p, c: fixed, len, h: false };
      let ok = true;
      for (let k = 0; k < len; k++) if (g[P.cell(c, p, k)] >= 0) ok = false;
      if (!ok) continue;
      cars.push(c); pos.push(p);
      break;
    }
  }
  return { cars, pos };
}

const pools = P.BANDS.map(() => []), seen = new Set();
const t0 = Date.now();
for (let n = 0; n < CLIMBS; n++) {
  const rand = Run.stream(Run.mix(9001, n));
  let lot = P.randomLot(rand, 8 + Math.floor(rand() * 4)), cur = hardest(lot);
  const got = P.BANDS.map(() => null);
  const take = (lt, h) => {
    if (!h.R) return;
    P.BANDS.forEach((b, k) => {
      if (h.max < b.lo) return;
      if (k < 2) {
        // Easy and Medium: not the hardest, but a par drawn for this climb, so the band is spread out.
        if (got[k]) return;
        const t = b.lo + (n % (b.hi - b.lo + 1));
        if (h.max >= t) got[k] = P.pick(lt, h.R, t, t);
        return;
      }
      if (got[k] && got[k].par >= Math.min(h.max, b.hi)) return;
      const g = P.pick(lt, h.R, b.lo, b.hi);
      if (g && (!got[k] || g.par > got[k].par)) got[k] = g;
    });
  };
  take(lot, cur);
  for (let s = 0; s < STEPS; s++) {
    const next = mutate(lot, rand), h = hardest(next);
    if (h.max >= cur.max) { lot = next; cur = h; take(lot, cur); }
  }
  got.forEach((g, k) => { if (g && !seen.has(g.board)) { seen.add(g.board); pools[k].push(g); } });
  if (n % 20 === 19) process.stderr.write(`climb ${n + 1}: ${pools.map((p) => p.length).join(' / ')} (${Math.round((Date.now() - t0) / 1000)} s)\n`);
}

// 50 a band, spread over its pars: take round-robin from each par, then sort by par.
const levels = [];
P.BANDS.forEach((b, k) => {
  const byPar = new Map();
  pools[k].forEach((g) => { if (!byPar.has(g.par)) byPar.set(g.par, []); byPar.get(g.par).push(g); });
  const pars = [...byPar.keys()].sort((x, y) => x - y), pick = [];
  for (let round = 0; pick.length < P.PER_BAND; round++) {
    let any = false;
    for (const p of pars) { const l = byPar.get(p); if (l[round] && pick.length < P.PER_BAND) { pick.push(l[round]); any = true; } }
    if (!any) break;
  }
  if (pick.length < P.PER_BAND) throw new Error(`${b.name}: only ${pick.length} levels; run more --climbs`);
  pick.sort((x, y) => x.par - y.par);
  pick.forEach((g) => levels.push(g.board + String(g.par).padStart(2, '0')));
  process.stderr.write(`${b.name}: par ${pick[0].par}-${pick[pick.length - 1].par}\n`);
});

const body = levels.map((l) => `    '${l}'`).join(',\n');
fs.writeFileSync(OUT, `// Car Park levels: ours, made by tools/carpark/build.js (do not edit by hand).
// 200 strings: 36 board letters, row by row ('.' empty, A the red car), then the par (shortest moves).
// 50 a band: Easy, Medium, Hard, Expert. NEVER reorder or change once shipped: saves and stars use the number.
(function (root) {
  var L = [
${body}
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else root.CarParkLevels = L;
})(typeof window !== 'undefined' ? window : globalThis);
`);
process.stderr.write(`wrote ${levels.length} levels to ${OUT} in ${Math.round((Date.now() - t0) / 1000)} s\n`);
