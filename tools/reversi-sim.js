#!/usr/bin/env node
// Reversi bot matches (dev-only, not shipped): node tools/reversi-sim.js [games=40] [seed=1]
// Each pair plays half its games with each colour. 'random' = any legal square; 'human' = a casual first-time
// player: takes a free corner 70% of the time, else the most flips with a little noise, 20% a careless square.
'use strict';
const R = require('../games/reversi/reversi.js');
const A = require('../games/reversi/reversi-ai.js');
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function bot(kind, b, p, rnd) {
  const ms = R.movesFor(b, p);
  if (kind === 'random') return ms[Math.floor(rnd() * ms.length)];
  if (kind === 'human') {
    if (rnd() < 0.2) return ms[Math.floor(rnd() * ms.length)];
    const c = ms.filter((i) => [0, 7, 56, 63].includes(i));
    if (c.length && rnd() < 0.7) return c[0];
    return ms.map((i) => ({ i, v: R.flips(b, i, p).length + rnd() * 2 })).sort((a, d) => d.v - a.v)[0].i;
  }
  return A.pick(b, p, kind, rnd);
}
function game(k1, k2, rnd) {   // k1 plays Black
  const st = R.create();
  while (!st.result) R.move(st, bot(st.turn === 1 ? k1 : k2, st.b, st.turn, rnd));
  return st.result.winner;
}
function match(a, b, n, seed) {
  const rnd = rng(seed);
  let wa = 0, wb = 0, d = 0;
  for (let g = 0; g < n; g++) {
    const aBlack = g % 2 === 0, w = aBlack ? game(a, b, rnd) : game(b, a, rnd);
    if (!w) d++; else if ((w === 1) === aBlack) wa++; else wb++;
  }
  return { a, b, n, wa, wb, d, pct: Math.round(100 * wa / n) };
}
module.exports = { match, game, rng };
if (require.main === module) {
  const n = +process.argv[2] || 40, seed = +process.argv[3] || 1;
  const pairs = [['easy', 'random'], ['human', 'easy'], ['medium', 'easy'], ['medium', 'human'], ['hard', 'medium'], ['hard', 'easy']];
  for (const [a, b] of pairs) {
    const t = Date.now(), r = match(a, b, n, seed);
    console.log(a + ' vs ' + b + ': ' + r.wa + '-' + r.wb + ' (draws ' + r.d + ') = ' + r.pct + '% for ' + a + '  [' + ((Date.now() - t) / 1000).toFixed(1) + 's]');
  }
}
