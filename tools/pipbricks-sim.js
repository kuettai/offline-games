#!/usr/bin/env node
// Pip Bricks sim (dev-only): a human-like bot (games/pipbricks/logic/bot.js) plays each level N times.
//   node tools/pipbricks-sim.js [--n 40] [--skill 0.5] [--levels 1-30] [--rise]
'use strict';
const E = require('../games/pipbricks/logic/engine.js');
const B = require('../games/pipbricks/logic/bot.js');
const L = require('../games/pipbricks/data/levels.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const N = +arg('--n', 40), SK = +arg('--skill', 0.5);
const [a, b] = String(arg('--levels', '1-' + L.length)).split('-').map(Number);
const rows = [];
if (process.argv.includes('--rise')) {
  const sc = [], tm = [];
  for (let i = 0; i < N; i++) { const s = B.play(E.newGame('rise', 0, 1000 + i), SK, 77 + i, 900); sc.push(s.score); tm.push(s.t); }
  sc.sort((x, y) => x - y); tm.sort((x, y) => x - y);
  console.log(`rise skill ${SK}: score median ${sc[N >> 1]} (p10 ${sc[Math.floor(N * 0.1)]}, p90 ${sc[Math.floor(N * 0.9)]}), time median ${tm[N >> 1].toFixed(0)} s, min ${tm[0].toFixed(0)} s`);
} else {
  for (let n = a; n <= (b || a); n++) {
    let won = 0, stars = 0, t = 0, to = 0;
    for (let i = 0; i < N; i++) {
      const s = B.play(E.newGame('levels', n, 1000 + i * 7, L), SK, 31 + i * 13, 600);
      if (s.won) { won++; stars += E.stars(s); }
      if (s.timeout) to++;
      t += s.t;
    }
    const w = Math.round(100 * won / N);
    rows.push({ n, win: w });
    console.log(`L${n}: win ${w}%  stars ${won ? (stars / won).toFixed(1) : '-'}  avg ${Math.round(t / N)} s  timeouts ${to}`);
  }
  const band = (x, y) => { const r = rows.filter((q) => q.n >= x && q.n <= y); return r.length ? Math.round(r.reduce((s, q) => s + q.win, 0) / r.length) + '%' : '-'; };
  console.log(`bands skill ${SK}: L1-5 ${band(1, 5)}  L6-15 ${band(6, 15)}  L16-30 ${band(16, 30)}`);
}
