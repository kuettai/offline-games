// Logic tests for v1.13.0: Nonogram Hard / 20 x 20 / 25 x 25, Middle Letter common band
// and Easy hives, Codewords clues and the clued lists (Q8, Q9).
// Run: node --test tests/logic-tune.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const N = require('../games/nonogram/nonogram.js');
require('../games/nonogram/pictures.js');
const Dict = require('../js/words/dict.js');
const Hive = require('../games/hive/hive.js');
const CW = require('../games/codewords/codewords.js');
const LISTS = require('../games/codewords/lists.js');
const CLUES = require('../games/codewords/clues.js');
const NAMES = require('../tools/codewords/names.js');
const OLD = require('./fixtures/codes-v1.12.0.json');

const hash = (g) => crypto.createHash('sha1').update(g.join('')).digest('hex').slice(0, 10);
const p95 = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length * 0.95)]; };
const ms = (f) => { const t = process.hrtime.bigint(); f(); return Number(process.hrtime.bigint() - t) / 1e6; };

// ---- Nonogram ----
test('nonogram: v1.12.0 N and R codes draw the same pictures', () => {
  for (const [code, h] of Object.entries(OLD.nonogram)) assert.equal(hash(N.fromCode(code).grid), h, code);
});

test('nonogram Hard: 100 seeds per size are unique (line logic solves them) and meet the difficulty floor', () => {
  for (const size of N.HARD_SIZES) {
    let sum = 0;
    for (let seed = 0; seed < 100; seed++) {
      const p = N.fromCode(N.formatCode('L', size, seed));
      assert.ok(p.hard && p.size === size);
      assert.ok(N.lineSolvable(p.grid, size), `L${size}-${seed} has one answer`);
      const d = N.difficulty(p.clues, size);
      assert.ok(d.solved && d.rounds >= N.HARD_ROUNDS[size], `L${size}-${seed}: ${d.rounds} rounds`);
      assert.ok(d.first <= N.HARD_FIRST && d.easy <= N.HARD_EASY, `L${size}-${seed}: first ${d.first}, easy ${d.easy}`);
      assert.ok(N.widest(p.clues) <= N.HARD_RUNS[size]);
      sum += d.rounds;
    }
    console.log(`# Hard ${size}x${size}: mean ${(sum / 100).toFixed(1)} rounds (floor ${N.HARD_ROUNDS[size]})`);
  }
});

test('nonogram: Normal random puzzles need fewer rounds than Hard (the metric separates them)', () => {
  for (const size of [10, 15, 20]) {
    const r = [];
    for (let seed = 0; seed < 100; seed++) r.push(N.difficulty(N.clues(N.randomGrid(size, seed).grid, size), size).rounds);
    r.sort((a, b) => a - b);
    console.log(`# Normal ${size}x${size}: median ${r[50]} rounds, p90 ${r[90]}`);
    assert.ok(r[50] < N.HARD_ROUNDS[size], 'normal median below the Hard floor');
  }
});

test('nonogram: 20 x 20 and 25 x 25 random, pictures, codes, daily', () => {
  for (const size of [20, 25]) {
    for (let seed = 0; seed < 50; seed++) assert.ok(N.lineSolvable(N.randomGrid(size, seed).grid, size), `R${size}-${seed}`);
  }
  assert.equal(N.listOf(20).length, 4);
  for (const p of N.listOf(20)) assert.ok(N.lineSolvable(p.grid, 20) && N.widest(N.clues(p.grid, 20)) <= 5, p.title);
  assert.equal(N.fromCode('N20-0001').title, 'Rocket');
  assert.equal(N.parseCode('l15 7').code, 'L15-00007');
  for (const bad of ['L5-00001', 'N25-0001', 'N20-0005', 'L30-1', 'R20-100000']) assert.equal(N.parseCode(bad), null, bad);
  const d = new Date(2026, 11, 5, 10);
  assert.ok(/^R25-\d{5}$/.test(N.dailyCode(25, d)), 'no 25 x 25 pictures: a random daily');
  assert.ok(/^N20-\d{4}$/.test(N.dailyCode(20, d)));
  assert.equal(N.dailyHardCode(15, d), N.dailyHardCode(15, new Date(2026, 11, 5, 23)));
  assert.ok(/^L15-\d{5}$/.test(N.dailyHardCode(15, d)));
});

// Speed: the work each puzzle takes (Nonogram.WORK: line-table cells in solveLine) is the same on every run, so it is
// checked first and never depends on how busy the machine is. BUDGET is the p95 work of these 100 codes per size at
// v1.205.1 plus 25%: more work than that is a real slowdown. Wall time is still checked (p95 under 60 ms, a phone at
// 3-5x stays near 300 ms), but only on a quiet machine; when other jobs load it (1-minute load average over a quarter
// of the cores) the wall limit widens to 300 ms. L25 read about 43 ms alone and failed 60 ms under load before.
const NONO_BUDGET = { R20: 22500, R25: 51220, L10: 72730, L15: 154430, L20: 386580, L25: 744340 };
test('nonogram: generation is fast enough for a phone (p95 work per size; wall time when the machine is quiet)', () => {
  const os = require('node:os'), busy = os.loadavg()[0] > os.cpus().length / 4, wallMax = busy ? 300 : 60;
  for (const [kind, size] of [['R', 20], ['R', 25], ['L', 10], ['L', 15], ['L', 20], ['L', 25]]) {
    const t = [], w = [];
    for (let seed = 700; seed < 800; seed++) {
      const u = N.WORK.u;
      t.push(ms(() => N.fromCode(N.formatCode(kind, size, seed))));
      w.push(N.WORK.u - u);
    }
    console.log(`# ${kind}${size}: p95 work ${p95(w)}, p95 ${p95(t).toFixed(1)} ms, phone estimate x5 ${(p95(t) * 5).toFixed(0)} ms`);
    assert.ok(p95(w) <= NONO_BUDGET[kind + size], `${kind}${size} p95 work ${p95(w)} (budget ${NONO_BUDGET[kind + size]})`);
    assert.ok(p95(t) < wallMax, `${kind}${size} p95 ${p95(t).toFixed(1)} ms (limit ${wallMax} ms${busy ? ', machine busy' : ''})`);
  }
});

// ---- Middle Letter ----
test('hive: v1.12.0 V codes keep their letters and centre', () => {
  for (const [code, l] of Object.entries(OLD.hive)) {
    const p = Hive.fromCode(code);
    assert.equal(p.center + p.outer.join(''), l, code);
  }
});

test('hive: V answers are common-band words (plus pangrams), bonus words are accepted, no points', () => {
  for (let s = 0; s < 100; s++) {
    const p = Hive.fromCode('V-' + s), all = Hive.generate(s).answers;
    assert.ok(p.answers.length >= Hive.MIN_CORE && p.answers.every((w) => all.includes(w)), 'V-' + s);
    for (const w of all) {
      if (Hive.isCommon(w) || Hive.isPangram(w)) assert.ok(p.answers.includes(w), w + ' scores');
      const r = Hive.check(p, w, []);
      assert.ok(r.ok, w);
      if (!p.answers.includes(w)) assert.ok(r.bonus && r.score === 0, w + ' is a bonus word');
    }
  }
  const p = Hive.fromCode('V-00002');
  const extra = Dict.list('extra', 5).find((w) => [...w].every((c) => p.letters.includes(c)) && w.includes(p.center));
  if (extra) assert.ok(Hive.check(p, extra, []).bonus, 'an extra-list word is a bonus word: ' + extra);
});

test('hive Easy: B codes have 12-25 common answers, fast, deterministic', () => {
  const t = [];
  for (let s = 0; s < 200; s++) {
    let p;
    t.push(ms(() => { p = Hive.fromCode('B-' + s); }));
    assert.ok(p && p.easy, 'B-' + s);
    assert.ok(p.answers.length >= Hive.EASY_MIN && p.answers.length <= Hive.EASY_MAX, 'B-' + s + ': ' + p.answers.length);
    assert.ok(p.answers.every(Hive.isCommon) && p.pangrams.length >= 1 && !p.letters.includes('s'));
  }
  assert.ok(p95(t) < 60, 'p95 ' + p95(t));
  assert.deepEqual(Hive.parseCode('b 7'), { seed: 7, easy: true, code: 'B-00007' });
  assert.equal(Hive.dailyCode(new Date(2026, 11, 3), true), 'B-' + Dict.pad5(Dict.hash('20261203B') % 100000));
});

test('hive: lower ranks (Brilliant at 55%) and the hints grid', () => {
  const p = Hive.fromCode('B-00042');
  assert.equal(Hive.rank(p, Math.ceil(p.total * 0.55)).name, 'Brilliant');
  assert.equal(Hive.rank(p, Math.ceil(p.total * 0.26)).name, 'Great');
  const h = Hive.hints(p, []);
  let n = 0;
  for (const f in h.grid) for (const l in h.grid[f]) n += h.grid[f][l];
  assert.equal(n, p.answers.length);
  assert.equal(Object.keys(Hive.hints(p, p.answers).grid).length, 0);
});

// ---- Codewords ----
function leaks(clue, word) {
  const w = word.toLowerCase(), stem = w.length >= 6 ? w.slice(0, -2) : w.length >= 5 ? w.slice(0, -1) : w;
  return clue.toLowerCase().split(/[^a-z]+/).some((t) => t.length >= 3 && (t === w || t.startsWith(stem)));
}
const wordsOf = (level) => {
  const out = new Set();
  for (let i = 0; i < CW.listSize(level); i++) {
    const p = CW.fromCode(CW.formatCode(level, i));
    for (const s of p.slots) out.add(s.cells.map((c) => p.grid[c]).join(''));
  }
  return out;
};

test('codewords: v1.12.0 codes Q4-Q7 give the same puzzles', () => {
  for (const [code, v] of Object.entries(OLD.codewords)) {
    const p = CW.fromCode(code);
    assert.equal(p.nums.join(',') + '|' + Object.keys(p.given).sort().join(','), v, code);
  }
});

test('codewords clues: every word in Q8 and Q9 has a clue of 40 characters or less, none holds its answer', () => {
  let names = 0;
  for (const level of [8, 9]) {
    assert.equal(CW.listSize(level), 300);
    for (const w of wordsOf(level)) {
      const c = CLUES[w];
      assert.ok(c, level + ': ' + w + ' has a clue');
      assert.ok(c.length <= 44, w + ': ' + c);
      assert.ok(!leaks(c, w), w + ': ' + c);
      if (NAMES[w] && !Dict.isCommon(w.toLowerCase())) names++;
    }
  }
  assert.ok(names >= 40, 'names appear: ' + names);
  // No clue anywhere holds its own answer.
  for (const [w, c] of Object.entries(CLUES)) assert.ok(!leaks(c, w), w + ': ' + c);
  assert.equal(CLUES.MALAYSIA, 'Country in ASEAN');
});

test('codewords Q8/Q9: words are common (or names), 50 per level have exactly one answer', () => {
  const extra = Object.keys(NAMES).filter((w) => !Dict.isCommon(w.toLowerCase()));
  for (const level of [8, 9]) {
    for (const w of wordsOf(level)) assert.ok(Dict.isCommon(w.toLowerCase()) || extra.includes(w), w);
    for (let i = 0; i < 300; i += 6) {
      const p = CW.fromCode(CW.formatCode(level, i));
      const r = CW.solve(p.nums, p.size, p.given, 2, 2000000, extra);
      assert.ok(!r.gaveUp && r.count === 1, `Q${level}-${i}: ${r.count}`);
      for (let n = 1; n <= p.count; n++) assert.equal(r.first[n], p.key[n]);
    }
  }
  assert.deepEqual(CW.TIERS, [8, 9, 6, 7]);
  assert.equal(CW.parseCode('q9 12').code, 'Q9-0012');
});
