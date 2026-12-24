// Pip Swap level sim (not shipped). The greedy bot (PipSwap.botPick: the best first clear it sees, never the refill)
// plays every level on many seeds. It finds how many moves the bot needs, sets m so the bot wins at the band's rate
// (1-10: 90%, 11-20: 70%, 21-40: 55%), then plays with m to set the star marks (2 stars: the bot's median score,
// 3 stars: its 85th) and prints the win %.
// node tools/pipswap-sim.js [seeds=200] [from-to] [--write]   (--write puts m and s into games/pipswap/levels.js)
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../games/pipswap/pipswap.js');

const args = process.argv.slice(2);
const SEEDS = +(args.find((a) => /^\d+$/.test(a)) || 200);
const span = (args.find((a) => /^\d+-\d+$/.test(a)) || '1-40').split('-').map(Number);
const WRITE = args.includes('--write');
const RATE = (n) => (n <= 10 ? 0.9 : n <= 20 ? 0.7 : 0.55);
const pct = (a, p) => a[Math.min(a.length - 1, Math.max(0, Math.ceil(p * a.length) - 1))];
const round = (x) => Math.max(500, Math.round(x / 250) * 250);

const out = [];
console.log(`Pip Swap level sim, ${SEEDS} seeds a level`);
console.log('| Level | Name | Goals | Kinds | Moves needed p50 | p90 | Moves | Win % | Shuffles / 100 moves | Best chain | 2 stars | 3 stars | 3-star % |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (let n = span[0]; n <= span[1]; n++) {
  const def = E.level(n);
  const need = [];
  for (let s = 1; s <= SEEDS; s++) { const o = E.botRun(def, 1000003 * n + s * 7919, 80); need.push(o.won ? o.used : Infinity); }
  need.sort((a, b) => a - b);
  const m = Math.min(60, Math.max(8, pct(need, RATE(n))));
  const d = Object.assign({}, def, { m });
  const sc = []; let won = 0, sh = 0, used = 0, chain = 0;
  for (let s = 1; s <= SEEDS; s++) {
    const o = E.botRun(d, 7777777 * n + s * 104729);
    if (o.won) { won++; sc.push(o.score); }
    sh += o.shuffles; used += o.used; chain = Math.max(chain, o.chain);
  }
  sc.sort((a, b) => a - b);
  const s2 = round(sc.length ? pct(sc, 0.5) : 4000), s3 = Math.max(s2 + 500, round(sc.length ? pct(sc, 0.85) : 6000));
  const three = sc.filter((x) => x >= s3).length;
  out.push({ n, m, s: [s2, s3] });
  console.log(`| ${n} | ${def.name} | ${def.goals.map((g) => g.t + (g.n ? ' ' + g.n : '')).join(', ')} | ${E.kindsOf(def)} | ${pct(need, 0.5)} | ${pct(need, 0.9)} | ${m} | ${(100 * won / SEEDS).toFixed(1)} | ${(100 * sh / Math.max(1, used)).toFixed(2)} | ${chain} | ${s2} | ${s3} | ${(100 * three / SEEDS).toFixed(1)} |`);
}
if (WRITE) {
  const file = path.join(__dirname, '../games/pipswap/levels.js');
  let src = fs.readFileSync(file, 'utf8');
  for (const o of out) {
    const re = new RegExp(`(\\{ n: ${o.n}, [\\s\\S]*?\\], m: )\\d+, s: \\[\\d+, \\d+\\]`);
    if (!re.test(src)) throw new Error('level ' + o.n + ' not found');
    src = src.replace(re, `$1${o.m}, s: [${o.s[0]}, ${o.s[1]}]`);
  }
  fs.writeFileSync(file, src);
  console.log('wrote ' + out.length + ' levels to games/pipswap/levels.js');
}
