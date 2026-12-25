// Pip Swap boss solver (not shipped). A boss has one board and one drop list (def.fixed), so a line of swaps always
// plays out the same. A beam search finds a winning line within the boss's moves: each round it tries every legal
// swap from each kept board and keeps the best boards by goal progress. It prints the line and its moves left, and the
// human and first-time bot win % on the same board (their eyes differ run to run).
// node tools/pipswap-boss.js [id ...] [--beam=60] [--runs=200] [--json=<file>] [--tune [--write]]   (no ids: every boss)
// --tune: first set m so the human bot wins about 22% (15-30) while the first-time bot still wins some, then solve;
// --write puts m and the star marks (2 stars at the middle of the human bot's wins, 3 at its top quarter) in levels.js.
// The lines go to tests/data/pipswap-boss-lines.json, which tests/logic-pipswap-tiers.test.js replays on the engine.
'use strict';
const fs = require('fs');
const E = require('../games/pipswap/pipswap.js');
const args = process.argv.slice(2);
const opt = (k, d) => { const a = args.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const BEAM = +opt('beam', 60), RUNS = +opt('runs', 200), JSON_OUT = opt('json', '');
const TUNE = args.includes('--tune'), WRITE = args.includes('--write');
const ids = args.filter((a) => /^\d+$/.test(a)).map(Number);
const bosses = E.LEVELS.filter((l) => l.boss && (!ids.length || ids.indexOf(l.n) >= 0));

const copy = (S) => JSON.parse(JSON.stringify(S));
// goal progress 0..1 a goal, summed, plus a little for score; a won board scores by its moves left
function worth(S) {
  if (S.over === 'won') return 1000 + S.left;
  if (S.over) return -1;
  let v = 0;
  S.goals.forEach((g) => { v += Math.min(1, (g.t === 'score' ? S.score : g.got) / Math.max(1, g.n)); });
  // part way: a needle nearer the cushion, a thread further along
  if (S.cushion >= 0 && E.needleDist) { const D = E.needleDist(S); S.p.forEach((x, i) => { if (E.isNeedle(x)) v += 0.5 * (1 - Math.min(D[i], 24) / 24); }); }
  if (S.thr) S.thr.forEach((P) => { if (!P.done) v += 0.5 * (P.front + 1) / P.cells.length; });
  return v * 10 + S.score / 1e5;
}
function solve(def) {
  let beam = [{ S: E.start(def, 1), line: [] }], best = null;
  for (let d = 0; d < def.m && beam.length; d++) {
    const next = [], seen = new Set();
    for (const b of beam) {
      for (const mv of E.legalMoves(b.S)) {
        const S = copy(b.S); E.move(S, mv[0], mv[1]);
        const key = S.p.join(',') + '|' + S.goals.map((g) => g.got).join(',');
        if (seen.has(key)) continue; seen.add(key);
        const o = { S, line: b.line.concat([mv]), w: worth(S) };
        if (S.over === 'won') { if (!best || S.left > best.S.left) best = o; continue; }
        if (!S.over) next.push(o);
      }
    }
    if (best) break;   // the shortest win found (its moves left is the most a line this long gets)
    next.sort((a, b) => b.w - a.w);
    beam = next.slice(0, BEAM);
  }
  return best;
}
function botRate(def, human) {
  let w = 0; const left = [];
  for (let s = 1; s <= RUNS; s++) { const o = E.botRun(def, s * 7919, { human }); if (o.won) { w++; left.push(o.left); } }
  return { pct: 100 * w / RUNS, left: left.sort((a, b) => a - b) };
}
const out = {};
console.log('| Boss | Id | Name | Goals | Moves | Solver line | Solver moves left | Human bot win % | First-time bot win % | Bot left p50 | Stars set |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
function need(def, human) {
  const a = [];
  for (let s = 1; s <= RUNS; s++) { const o = E.botRun(def, s * 7919, { cap: 80, human }); a.push(o.won ? o.used : Infinity); }
  return a;
}
function tune(def) {
  const hu = need(def, true), ca = need(def, 'casual'), at = (a, m) => a.filter((x) => x <= m).length / a.length;
  const fair = Math.max(8, ...def.goals.filter((g) => g.t === 'collect').map((g) => Math.ceil(g.n / (1.5 * 5 / E.kindsOf(def)))));
  let m = fair;
  for (let k = fair; k <= 40; k++) if (Math.abs(at(hu, k) - 0.22) < Math.abs(at(hu, m) - 0.22)) m = k;
  while (m < 40 && at(ca, m) === 0 && at(hu, m + 1) <= 0.3) m++;
  return m;
}
const picks = [];
for (const def0 of bosses) {
  let def = def0;
  if (TUNE) def = Object.assign({}, def0, { m: tune(def0) });
  const t0 = Date.now(), sol = solve(def), hu = botRate(def, true), ca = botRate(def, 'casual');
  if (sol) out[def.n] = sol.line;
  if (TUNE) { const sm = E.starMarks(hu.left, def.m); picks.push({ n: def.n, m: def.m, s: [Math.max(2, sm[0]), Math.min(def.m, Math.max(3, sm[1]))] }); }   // 2 stars at 2 left or more
  console.log(`| ${E.label(def.n)} W${E.worldOf(def.n) + 1} | ${def.n} | ${def.name} | ${def.goals.map((g) => E.goalText(Object.assign({ k: -1 }, g, { n: g.n || '' })).trim()).join(', ')} | ${def.m} | ${sol ? sol.line.length + ' swaps' : 'NONE'} | ${sol ? sol.S.left : '-'} | ${hu.pct.toFixed(1)} | ${ca.pct.toFixed(1)} | ${hu.left.length ? hu.left[hu.left.length >> 1] : '-'} | ${def.s.join(' / ')} | ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(out));
if (WRITE) {
  const file = require('path').join(__dirname, '../games/pipswap/levels.js');
  let src = fs.readFileSync(file, 'utf8');
  picks.forEach((o) => {
    const re = new RegExp(`(\\{ n: ${o.n}, [\\s\\S]*?\\], m: )\\d+, s: \\[\\d+, \\d+\\]`);
    if (!re.test(src)) throw new Error('boss ' + o.n + ' not found');
    src = src.replace(re, `$1${o.m}, s: [${o.s[0]}, ${o.s[1]}]`);
  });
  fs.writeFileSync(file, src);
  console.log('wrote ' + picks.length + ' bosses');
}
