// Pip Swap level sim (not shipped). A human-like bot (PipSwap.botRun human: it sees only some swaps and sometimes
// takes a worse one, PipSwap.HUMAN) plays every level on many seeds. It finds how many moves the bot needs and sets m
// so it wins at its tier's rate (v1.198.0 tiers, ps-tiers.js): easy (1-10 of a world) 88%, medium (11-15) 70%, hard
// (16-20) 55%. World 1 is played by the first-time bot (human: 'casual', PipSwap.CASUAL). Then it plays with m and
// sets the star marks from the moves it had left: 2 stars at the middle of its wins, 3 at the top quarter
// (PipSwap.starMarks), and prints the win %. Bosses (a fixed board and drops) keep their hand-set m and s: the sim
// prints the human and first-time bot win % on them (tools/pipswap-boss.js finds a sure line).
// node tools/pipswap-sim.js [seeds=200] [id-id | w<1-7>] [--write]   (--write puts m and s into games/pipswap/levels.js)
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../games/pipswap/pipswap.js');

const args = process.argv.slice(2);
const SEEDS = +(args.find((a) => /^\d+$/.test(a)) || 200);
const span = (args.find((a) => /^\d+-\d+$/.test(a)) || '1-999').split('-').map(Number);
const onlyW = +((args.find((a) => /^w\d$/.test(a)) || 'w0').slice(1)) - 1;
const WRITE = args.includes('--write');
// --json=<file>: also save the picks; --apply <files>: write saved picks into levels.js (runs no games), so two sims
// can run side by side and write once.
const JSON_OUT = (args.find((a) => a.startsWith('--json=')) || '').slice(7);
const APPLY = args.includes('--apply') ? args.filter((a) => a.endsWith('.json')) : null;
const RATE = (def) => ({ easy: 0.88, medium: 0.7, hard: 0.55, boss: 0.25 })[E.tierOf(def.n)];
const FAIR = 1.5;
const BOT = (def) => (E.worldOf(def.n) === 0 ? 'casual' : true);
const pct = (a, p) => a[Math.min(a.length - 1, Math.max(0, Math.ceil(p * a.length) - 1))];

const out = [];
console.log(`Pip Swap level sim, ${SEEDS} seeds a level, human-like bot (World 1: first-time bot)`);
console.log('| Level | Id | Tier | Name | Goals | Kinds | Moves needed p50 | p90 | Moves | Win % | Band | 2 stars at | 3 stars at | 2+ stars % of wins | 3 stars % of wins | Bobbin losses | bob |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const def of APPLY ? [] : E.LEVELS) {
  const n = def.n;
  if (n < span[0] || n > span[1] || (onlyW >= 0 && E.worldOf(n) !== onlyW)) continue;
  if (def.boss) { boss(def); continue; }
  // Moves needed on 200 seeds (Infinity: lost, a bobbin ran out). A bobbin level that cannot reach its rate gets
  // longer bobbins (bob + 2, up to 40). m: the count whose win rate is nearest the tier's rate.
  let bob = def.bob, need;
  for (;;) {
    const dd = bob ? Object.assign({}, def, { bob }) : def;
    need = [];
    // two seed sets: the 200 the table plays (7777777 n + ...) and 200 more, so m does not chase one set's luck
    for (let s = 1; s <= SEEDS; s++) for (const sd of [1000003 * n + s * 7919, 7777777 * n + s * 104729]) { const o = E.botRun(dd, sd, { cap: 80, human: BOT(def) }); need.push(o.won ? o.used : Infinity); }
    need.sort((a, b) => a - b);
    if (!bob || bob >= 40 || need.filter(isFinite).length / need.length >= RATE(def) + 0.04) break;
    bob += 2;
  }
  // A collect goal never asks more than a fair 1.5 of its kind a move with 5 kinds (1.25 with 6): even a player who
  // misses the Spool gets there (tests/logic-pipswap.test.js checks it).
  const fair = Math.max(0, ...def.goals.filter((g) => g.t === 'collect').map((g) => Math.ceil(g.n / (FAIR * 5 / E.kindsOf(def)))));
  let m = Math.min(60, Math.max(6, fair, pct(need, RATE(def))));
  const at = (k) => need.filter((x) => x <= k).length / need.length;
  for (let k = Math.max(6, fair); k <= 60; k++) if (Math.abs(at(k) - RATE(def)) < Math.abs(at(m) - RATE(def)) - 1e-9) m = k;
  const d = Object.assign({}, def, { m }, bob ? { bob } : {});
  const left = []; let won = 0, bl = 0;
  for (let s = 1; s <= SEEDS; s++) {
    const o = E.botRun(d, 7777777 * n + s * 104729, { human: BOT(def) });
    if (o.won) { won++; left.push(o.left); } else if (o.why === 'bobbin') bl++;
  }
  left.sort((a, b) => a - b);
  const sm = E.starMarks(left, m);
  const two = left.filter((x) => x >= sm[0]).length, three = left.filter((x) => x >= sm[1]).length;
  out.push({ n, m, s: sm, bob });
  const p = (x) => (100 * x / Math.max(1, won)).toFixed(0);
  console.log(`| ${E.label(n)} | ${n} | ${E.tierOf(n)} | ${def.name} | ${def.goals.map((g) => g.t + (g.sp ? ' ' + g.sp : '') + (g.n ? ' ' + g.n : '')).join(', ')} | ${E.kindsOf(def)} | ${pct(need, 0.5)} | ${pct(need, 0.9)} | ${m} | ${(100 * won / SEEDS).toFixed(1)} | ${(100 * RATE(def)).toFixed(0)} | ${sm[0]} | ${sm[1]} | ${p(two)} | ${p(three)} | ${bl} | ${bob || ''} |`);
}
// A boss: one board, one drop list; the bots' eyes differ run to run.
function boss(def) {
  const rate = (h) => { let w = 0; const left = []; for (let s = 1; s <= SEEDS; s++) { const o = E.botRun(def, s * 7919, { human: h, eye: s }); if (o.won) { w++; left.push(o.left); } } return [100 * w / SEEDS, left]; };
  const [hu, left] = rate(true), [ca] = rate('casual');
  left.sort((a, b) => a - b);
  console.log(`| ${E.label(def.n)} | ${def.n} | boss | ${def.name} | ${def.goals.map((g) => g.t + (g.sp ? ' ' + g.sp : '') + (g.n ? ' ' + g.n : '')).join(', ')} | ${E.kindsOf(def)} | - | - | ${def.m} | ${hu.toFixed(1)} | 15-30 (casual ${ca.toFixed(1)}) | ${def.s[0]} | ${def.s[1]} | left p50 ${left.length ? left[left.length >> 1] : '-'} | | |`);
}
if (APPLY) APPLY.forEach((f) => out.push(...JSON.parse(fs.readFileSync(f, 'utf8'))));
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(out));
if (WRITE || APPLY) {
  const file = path.join(__dirname, '../games/pipswap/levels.js');
  let src = fs.readFileSync(file, 'utf8');
  for (const o of out) {
    const re = new RegExp(`(\\{ n: ${o.n}, [\\s\\S]*?\\], m: )\\d+, s: \\[\\d+, \\d+\\]`);
    if (!re.test(src)) throw new Error('level ' + o.n + ' not found');
    const keep = E.level(o.n).hs ? E.level(o.n).s : o.s;   // hs: stars set by hand (the needle levels)
    src = src.replace(re, `$1${o.m}, s: [${keep[0]}, ${keep[1]}]`);
    if (o.bob) src = src.replace(new RegExp(`(\\{ n: ${o.n}, [^\\n]*?bob: )\\d+`), `$1${o.bob}`);
  }
  fs.writeFileSync(file, src);
  console.log('wrote ' + out.length + ' levels to games/pipswap/levels.js');
}
