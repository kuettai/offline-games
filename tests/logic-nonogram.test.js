// Logic tests for Nonogram (v1.9.0). Run: node --test tests/logic-nonogram.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const N = require('../games/nonogram/nonogram.js');
require('../games/nonogram/pictures.js');

// Pinned in v1.9.0: the first 80 pictures, and three random codes.
const PICTURE_HASH = '3a4117a9764d';
const RANDOM_PINS = ['0a8ca6a47d', '8d71caedbe', '58bdf9c6b1'];

const L = (s) => s.split('').map((c) => (c === '?' ? -1 : c === '#' ? 1 : 0));
const S = (a) => (a ? a.map((x) => (x === -1 ? '?' : x ? '#' : '.')).join('') : null);
const grid = (rows) => rows.join('').split('').map((c) => (c === '.' ? 0 : 1));

// Brute force: every 0/1 line that agrees with what is known and has these runs.
function brute(line, clue) {
  const n = line.length, fits = [];
  for (let m = 0; m < 1 << n; m++) {
    const g = []; for (let i = 0; i < n; i++) g.push((m >> i) & 1);
    if (g.some((v, i) => line[i] !== -1 && line[i] !== v)) continue;
    if (N.sameRuns(N.runs(g), clue)) fits.push(g);
  }
  if (!fits.length) return null;
  return line.map((_, i) => (fits.every((f) => f[i] === 1) ? 1 : fits.every((f) => f[i] === 0) ? 0 : -1));
}

test('nonogram: runs and clues', () => {
  assert.deepEqual(N.runs([1, 1, 0, 1, 0, 0, 1, 1, 1]), [2, 1, 3]);
  assert.deepEqual(N.runs([0, 0, 0]), []);
  assert.deepEqual(N.runs([1, 1, 1]), [3]);
  const c = N.clues(grid(N.EXAMPLE), 5);
  assert.deepEqual(c.rows, [[1, 1], [5], [5], [3], [1]]);
  assert.deepEqual(c.cols, [[2], [4], [4], [4], [2]]);
});

test('nonogram: the line solver is right on known lines', () => {
  assert.equal(S(N.solveLine(L('??????????'), [8])), '??######??');
  assert.equal(S(N.solveLine(L('??????????'), [3, 2, 3])), '###.##.###');
  assert.equal(S(N.solveLine(L('?????'), [])), '.....');
  assert.equal(S(N.solveLine(L('???#??????'), [1, 1])), '??.#.?????');
  assert.equal(S(N.solveLine(L('#????'), [2])), '##...');
  assert.equal(S(N.solveLine(L('#.???'), [2])), null, 'a contradiction');
  assert.equal(S(N.solveLine(L('???'), [4])), null, 'too long');
  assert.equal(S(N.solveLine(L('?????'), [1, 1, 1])), '#.#.#');
  // Random known lines against brute force.
  const rnd = N.mulberry32(42);
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(rnd() * 10), truth = [], line = [];
    for (let i = 0; i < n; i++) truth.push(rnd() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) line.push(rnd() < 0.4 ? truth[i] : -1);
    const clue = N.runs(truth);
    assert.deepEqual(N.solveLine(line, clue), brute(line, clue), `line ${S(line)} clue ${clue}`);
    if (rnd() < 0.3) {   // and a clue that may not fit at all
      const bad = clue.concat([1 + Math.floor(rnd() * 3)]);
      assert.deepEqual(N.solveLine(line, bad), brute(line, bad));
    }
  }
});

test('nonogram: grid solver solves the example and stops when line logic cannot finish', () => {
  const g = grid(N.EXAMPLE);
  const r = N.solve(N.clues(g, 5), 5);
  assert.equal(r.status, 'solved');
  assert.deepEqual(r.grid, g);
  assert.ok(N.lineSolvable(g, 5));
  // Two diagonals: two answers, so line logic is stuck.
  const two = grid(['#.', '.#']);
  assert.equal(N.solve(N.clues(two, 2), 2).status, 'stuck');
  assert.ok(!N.lineSolvable(two, 2));
});

test('nonogram: every bundled picture is line-solvable (so its answer is the only one) and fits', () => {
  const counts = {};
  const seen = new Set();
  for (const p of N.PICTURES) {
    counts[p.size] = (counts[p.size] || 0) + 1;
    assert.ok(N.lineSolvable(p.grid, p.size), `${p.size}x${p.size} ${p.title} solves by line logic`);
    const r = N.solve(N.clues(p.grid, p.size), p.size);
    assert.deepEqual(r.grid, p.grid, p.title + ': the solver reaches the picture');
    assert.ok(Math.max(...N.clues(p.grid, p.size).rows.map((x) => x.length)) <= ({ 5: 3, 10: 5, 15: 4, 20: 5 })[p.size], p.title + ': row clues fit');
    assert.ok(p.title && p.title.length <= 12, 'a short title: ' + p.title);
    assert.ok(p.colors.every((c, i) => (p.grid[i] ? /^#[0-9a-f]{6}$/.test(c) : c === '')), p.title + ': a colour for each filled square');
    const key = p.size + p.rows.join('');
    assert.ok(!seen.has(key), 'no picture twice: ' + p.title);
    seen.add(key);
  }
  assert.deepEqual(counts, { 5: 20, 10: 40, 15: 20, 20: 4 });
});

test('nonogram: the picture list is append-only (codes keep their picture)', () => {
  // Hash of the first 80 pictures as shipped in v1.9.0. Add pictures at the end; never edit these.
  const h = crypto.createHash('sha1').update(JSON.stringify(N.PICTURES.slice(0, 80).map((p) => [p.size, p.title, p.rows]))).digest('hex').slice(0, 12);
  assert.equal(h, PICTURE_HASH);
  assert.equal(N.fromCode('N10-0002').title, 'Heart');
  assert.equal(N.fromCode('N15-0001').title, 'Owl');
});

test('nonogram: 100 random seeds per size are line-solvable, fit, and look like pictures', () => {
  for (const size of [5, 10, 15]) {   // 20 and 25: tests/logic-tune.test.js
    for (let seed = 0; seed < 100; seed++) {
      const g = N.randomGrid(size, seed).grid, cl = N.clues(g, size);
      assert.ok(N.lineSolvable(g, size), `R${size}-${seed}`);
      assert.ok(Math.max(...cl.rows.map((x) => x.length)) <= N.MAX_RUNS[size], 'row clues fit');
      const fill = g.reduce((a, b) => a + b, 0) / g.length;
      assert.ok(fill >= 0.35 && fill <= 0.66, 'fill ' + fill);
    }
  }
});

test('nonogram: codes are deterministic and parse strictly', () => {
  assert.deepEqual(N.fromCode('R10-01234').grid, N.fromCode('r10 1234').grid);
  assert.equal(N.fromCode('R10-01234').code, 'R10-01234');
  assert.notDeepEqual(N.fromCode('R10-01234').grid, N.fromCode('R10-01235').grid);
  assert.equal(N.parseCode('N10-7').code, 'N10-0007');
  assert.equal(N.parseCode('n5#20').code, 'N5-0020');
  for (const bad of ['N5-0000', 'N5-0021', 'N10-0041', 'N15-0021', 'R7-00001', 'R10-100000', 'T5-01234', 'X', '', null]) {
    assert.equal(N.parseCode(bad), null, 'rejects ' + bad);
  }
  // Same grid every run, and pinned: a change to the generator would break shared codes.
  const pin = (code) => crypto.createHash('sha1').update(N.fromCode(code).grid.join('')).digest('hex').slice(0, 10);
  assert.deepEqual(['R5-00000', 'R10-01234', 'R15-99999'].map(pin), RANDOM_PINS);
  assert.ok(/^R(5|10|15)-\d{5}$/.test(N.randomCode(10)));
});

test('nonogram: daily is stable for a date, from the list, and differs by size', () => {
  const d = new Date(2026, 11, 3, 9, 0), late = new Date(2026, 11, 3, 23, 59);
  for (const size of [5, 10, 15, 20]) {   // 25 x 25 has no pictures: a random daily (logic-tune)
    const c = N.dailyCode(size, d);
    assert.equal(c, N.dailyCode(size, late), 'same all day');
    assert.ok(new RegExp('^N' + size + '-\\d{4}$').test(c) && N.parseCode(c), 'a list picture: ' + c);
  }
  const days = new Set();
  for (let k = 0; k < 30; k++) days.add(N.dailyCode(10, new Date(2026, 0, 1 + k)));
  assert.ok(days.size >= 15, 'it changes from day to day: ' + days.size + ' of 30');
  assert.equal(N.dateKey(d), '20261203');
});

test('nonogram: timing of random generation (p95 per size)', () => {
  for (const size of [5, 10, 15]) {
    const t = [];
    for (let seed = 500; seed < 700; seed++) { const a = process.hrtime.bigint(); N.randomGrid(size, seed); t.push(Number(process.hrtime.bigint() - a) / 1e6); }
    t.sort((a, b) => a - b);
    const p95 = t[Math.floor(t.length * 0.95)];
    console.log(`# random ${size}x${size}: p50 ${t[100].toFixed(2)} ms, p95 ${p95.toFixed(2)} ms, max ${t[t.length - 1].toFixed(2)} ms`);
    assert.ok(p95 < 60, `p95 ${p95} ms (a phone is 3-5x slower; budget 300 ms)`);
  }
});

