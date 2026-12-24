// Pip Swap level sim (not shipped). A human-like bot (PipSwap.botRun human: it sees only some swaps and sometimes
// takes a worse one, PipSwap.HUMAN) plays every level on many seeds. It finds how many moves the bot needs and sets m
// so it wins at the band's rate (a level that brings something new: 85%; 1-10: 90%, 11-20: 70%, 21-80: 55%; 81-140 the world's 2-5: 70%). World 1
// (1-20) is played by the first-time bot (human: 'casual', PipSwap.CASUAL) at 85% for 1-10 and 75% for 11-20. Then it
// plays with m and sets the star marks from the moves it had left: 2 stars at the middle of its wins, 3 at the top
// quarter (PipSwap.starMarks), and prints the win %.
// node tools/pipswap-sim.js [seeds=200] [from-to] [--write]   (--write puts m and s into games/pipswap/levels.js)
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../games/pipswap/pipswap.js');

const args = process.argv.slice(2);
const SEEDS = +(args.find((a) => /^\d+$/.test(a)) || 200);
const span = (args.find((a) => /^\d+-\d+$/.test(a)) || '1-' + E.LEVELS.length).split('-').map(Number);
const WRITE = args.includes('--write');
// Worlds 5-7 (81-140, v1.193.0): a teach level (tip) 85%, the world's levels 2-5 70%, the rest 55%.
const RATE = (def) => (def.tip || def.n <= 10 ? 0.85 : def.n <= 20 ? 0.75 : def.n > 80 && (def.n - 81) % 20 < 5 ? 0.7 : 0.55);
const FAIR = 1.5;
const BOT = (def) => (def.n <= 20 ? 'casual' : true);
const pct = (a, p) => a[Math.min(a.length - 1, Math.max(0, Math.ceil(p * a.length) - 1))];

const out = [];
console.log(`Pip Swap level sim, ${SEEDS} seeds a level, human-like bot (World 1: first-time bot)`);
console.log('| Level | Name | Goals | Kinds | Moves needed p50 | p90 | Moves | Win % | Band | 2 stars at | 3 stars at | 2+ stars % of wins | 3 stars % of wins | Bobbin losses |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (let n = span[0]; n <= span[1]; n++) {
  const def = E.level(n);
  const need = [];
  for (let s = 1; s <= SEEDS; s++) { const o = E.botRun(def, 1000003 * n + s * 7919, { cap: 80, human: BOT(def) }); need.push(o.won ? o.used : Infinity); }
  need.sort((a, b) => a - b);
  // A collect goal never asks more than a fair 1.5 of its kind a move with 5 kinds (1.25 with 6): even a player who
  // misses the Spool gets there (tests/logic-pipswap.test.js checks it).
  const fair = Math.max(0, ...def.goals.filter((g) => g.t === 'collect').map((g) => Math.ceil(g.n / (FAIR * 5 / E.kindsOf(def)))));
  const m = Math.min(60, Math.max(8, fair, pct(need, RATE(def))));
  const d = Object.assign({}, def, { m });
  const left = []; let won = 0, bl = 0;
  for (let s = 1; s <= SEEDS; s++) {
    const o = E.botRun(d, 7777777 * n + s * 104729, { human: BOT(def) });
    if (o.won) { won++; left.push(o.left); } else if (o.why === 'bobbin') bl++;
  }
  left.sort((a, b) => a - b);
  const sm = E.starMarks(left, m);
  const two = left.filter((x) => x >= sm[0]).length, three = left.filter((x) => x >= sm[1]).length;
  out.push({ n, m, s: sm });
  const p = (x) => (100 * x / Math.max(1, won)).toFixed(0);
  console.log(`| ${n} | ${def.name} | ${def.goals.map((g) => g.t + (g.sp ? ' ' + g.sp : '') + (g.n ? ' ' + g.n : '')).join(', ')} | ${E.kindsOf(def)} | ${pct(need, 0.5)} | ${pct(need, 0.9)} | ${m} | ${(100 * won / SEEDS).toFixed(1)} | ${(100 * RATE(def)).toFixed(0)} | ${sm[0]} | ${sm[1]} | ${p(two)} | ${p(three)} | ${bl} |`);
}
if (WRITE) {
  const file = path.join(__dirname, '../games/pipswap/levels.js');
  let src = fs.readFileSync(file, 'utf8');
  for (const o of out) {
    const re = new RegExp(`(\\{ n: ${o.n}, [\\s\\S]*?\\], m: )\\d+, s: \\[\\d+, \\d+\\]`);
    if (!re.test(src)) throw new Error('level ' + o.n + ' not found');
    const keep = E.level(o.n).hs ? E.level(o.n).s : o.s;   // hs: stars set by hand (the needle levels)
    src = src.replace(re, `$1${o.m}, s: [${keep[0]}, ${keep[1]}]`);
  }
  fs.writeFileSync(file, src);
  console.log('wrote ' + out.length + ' levels to games/pipswap/levels.js');
}
