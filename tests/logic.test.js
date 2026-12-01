// Game logic tests. Run: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const Sudoku = require('../games/sudoku/sudoku.js');
const G = require('../games/2048/game2048.js');

// ---------- Sudoku ----------
test('sudoku: generated puzzles have exactly one solution, matching the stored one', () => {
  for (const diff of ['easy', 'medium', 'hard']) {
    for (let seed = 1; seed <= 30; seed++) {
      const g = Sudoku.generate(diff, Sudoku.mulberry32(seed * 7919 + diff.length));
      assert.ok(Sudoku.isValidSolution(g.solution), 'solution is a valid grid');
      assert.equal(Sudoku.countSolutions(g.puzzle, 2), 1, `${diff} seed ${seed} unique`);
      const solved = Sudoku.solve(g.puzzle).solution;
      assert.deepEqual(solved, g.solution);
      g.puzzle.forEach((v, i) => { if (v) assert.equal(v, g.solution[i]); });
      assert.equal(g.puzzle.filter(Boolean).length, g.clues);
    }
  }
});

test('sudoku: difficulty changes the number of givens', () => {
  const avg = (d) => {
    let s = 0;
    for (let i = 0; i < 10; i++) s += Sudoku.generate(d, Sudoku.mulberry32(100 + i)).clues;
    return s / 10;
  };
  const e = avg('easy'), m = avg('medium'), h = avg('hard');
  assert.ok(e > m && m > h, `easy ${e} > medium ${m} > hard ${h}`);
  assert.ok(h <= 30);
});

test('sudoku: counter detects multiple and zero solutions', () => {
  assert.equal(Sudoku.countSolutions(new Array(81).fill(0), 2), 2);
  const bad = new Array(81).fill(0);
  bad[0] = 5; bad[1] = 5;
  assert.equal(Sudoku.countSolutions(bad, 2), 0);
});

test('sudoku: solves a known hard puzzle', () => {
  const p = '800000000003600000070090200050007000000045700000100030001000068008500010090000400'
    .split('').map(Number);
  const r = Sudoku.solve(p, { limit: 2 });
  assert.equal(r.count, 1);
  assert.equal(r.solution.join(''),
    '812753649943682175675491283154237896369845721287169534521974368438526917796318452');
});

// ---------- Sudoku puzzle codes ----------
const PINNED_M48213 = '602000000800060502051000000138290000000018000047006000905073081003009605080005039';
const PINNED_DAILY_E_20261201 = 'E-74942';
const CODES = ['E-00000', 'E-00001', 'E-48213', 'E-99999', 'M-00001', 'M-48213', 'M-71234', 'M-99999',
  'H-00001', 'H-00042', 'H-48213', 'H-99999'];

test('sudoku codes: same code gives the identical puzzle on repeated runs', () => {
  for (const code of CODES) {
    const a = Sudoku.fromCode(code);
    for (let run = 0; run < 3; run++) {
      // Interleave other generation and Math.random use: must not leak into the code's puzzle.
      Sudoku.generate('medium');
      const b = Sudoku.fromCode(code);
      assert.equal(b.puzzle.join(''), a.puzzle.join(''), code + ' puzzle repeatable');
      assert.equal(b.solution.join(''), a.solution.join(''), code + ' solution repeatable');
    }
    assert.equal(a.code, code);
  }
  // Pinned output: catches any change that would break codes already shared.
  assert.equal(Sudoku.fromCode('M-48213').puzzle.join(''), PINNED_M48213);
});

test('sudoku codes: different seeds and levels give different puzzles', () => {
  for (const d of ['E', 'M', 'H']) {
    const seen = new Set();
    for (let s = 0; s < 15; s++) seen.add(Sudoku.fromCode(`${d}-${s}`).puzzle.join(''));
    assert.equal(seen.size, 15, d + ': 15 seeds give 15 different puzzles');
  }
  const e = Sudoku.fromCode('E-12345').solution.join('');
  const m = Sudoku.fromCode('M-12345').solution.join('');
  assert.notEqual(e, m, 'same number on another level is another grid');
});

test('sudoku codes: every coded puzzle has exactly one solution and the right level', () => {
  const givens = { E: 40, M: 32 };
  for (const d of ['E', 'M', 'H']) {
    for (let s = 0; s < 20; s++) {
      const g = Sudoku.fromCode(`${d}-${s * 4999}`);
      assert.equal(Sudoku.countSolutions(g.puzzle, 2), 1, g.code + ' unique');
      assert.deepEqual(Sudoku.solve(g.puzzle).solution, g.solution);
      if (givens[d]) assert.equal(g.clues, givens[d], g.code + ' givens');
      else assert.ok(g.clues >= 24 && g.clues <= 30, g.code + ' hard givens ' + g.clues);
    }
  }
});

test('sudoku codes: parsing and formatting', () => {
  assert.deepEqual(Sudoku.parseCode('M-48213'), { difficulty: 'medium', seed: 48213, code: 'M-48213' });
  assert.equal(Sudoku.parseCode(' m 48213 ').code, 'M-48213');
  assert.equal(Sudoku.parseCode('h7').code, 'H-00007');
  assert.equal(Sudoku.parseCode('E#00042').code, 'E-00042');
  for (const bad of ['', 'X-123', 'M-', 'M-123456', 'M--1', '48213', 'M-12a', null, undefined]) {
    assert.equal(Sudoku.parseCode(bad), null, 'invalid: ' + bad);
    assert.equal(Sudoku.fromCode(bad), null);
  }
  assert.match(Sudoku.randomCode('hard'), /^H-\d{5}$/);
  assert.equal(Sudoku.randomCode('easy', () => 0.999999), 'E-99999');
});

test('sudoku daily: seed is stable for a date and changes by day and level', () => {
  const d1 = new Date(2026, 11, 1, 0, 5);
  const d1late = new Date(2026, 11, 1, 23, 55);
  const d2 = new Date(2026, 11, 2, 9, 0);
  assert.equal(Sudoku.dateKey(d1), '20261201');
  for (const lvl of ['easy', 'medium', 'hard']) {
    const c = Sudoku.dailyCode(lvl, d1);
    assert.equal(Sudoku.dailyCode(lvl, d1late), c, lvl + ' same all day');
    assert.equal(Sudoku.dailyCode(lvl, new Date(d1.getTime())), c);
    assert.notEqual(Sudoku.dailyCode(lvl, d2), c, lvl + ' changes next day');
    assert.equal(Sudoku.parseCode(c).difficulty, lvl);
  }
  assert.equal(Sudoku.dailyCode('easy', d1), PINNED_DAILY_E_20261201);
  const ms = new Set(['easy', 'medium', 'hard'].map((l) => Sudoku.dailyCode(l, d1).slice(2)));
  assert.equal(ms.size, 3, 'levels get different daily seeds');
});

// ---------- 2048 ----------
const mv = (values, dir) => {
  const r = G.move(G.fromValues(values), dir);
  return { values: G.toValues(r.cells), score: r.score, moved: r.moved };
};
const row = (a) => [...a, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

test('2048: basic merges to the left', () => {
  assert.deepEqual(mv(row([2, 2, 0, 0]), 'left').values.slice(0, 4), [4, 0, 0, 0]);
  assert.deepEqual(mv(row([2, 0, 0, 2]), 'left').values.slice(0, 4), [4, 0, 0, 0]);
  assert.deepEqual(mv(row([2, 2, 2, 0]), 'left').values.slice(0, 4), [4, 2, 0, 0]);
  assert.deepEqual(mv(row([2, 2, 2, 2]), 'left').values.slice(0, 4), [4, 4, 0, 0]);
  assert.deepEqual(mv(row([4, 4, 8, 8]), 'left').values.slice(0, 4), [8, 16, 0, 0]);
  assert.deepEqual(mv(row([2, 4, 8, 16]), 'left').values.slice(0, 4), [2, 4, 8, 16]);
});

test('2048: a tile merges only once per move', () => {
  // 4,4,8 must give 8,8 (not 16).
  assert.deepEqual(mv(row([4, 4, 8, 0]), 'left').values.slice(0, 4), [8, 8, 0, 0]);
  assert.deepEqual(mv(row([0, 8, 4, 4]), 'right').values.slice(0, 4), [0, 0, 8, 8]);
});

test('2048: right, up and down directions', () => {
  assert.deepEqual(mv(row([2, 2, 2, 0]), 'right').values.slice(0, 4), [0, 0, 2, 4]);
  const col = [2, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0];
  const up = mv(col, 'up').values;
  assert.deepEqual([up[0], up[4], up[8], up[12]], [4, 8, 0, 0]);
  const down = mv(col, 'down').values;
  assert.deepEqual([down[0], down[4], down[8], down[12]], [0, 0, 4, 8]);
});

test('2048: score is the sum of merged tiles; no-op move is not a move', () => {
  assert.equal(mv(row([4, 4, 8, 8]), 'left').score, 24);
  const r = mv(row([2, 4, 8, 16]), 'left');
  assert.equal(r.moved, false);
  assert.equal(r.score, 0);
  assert.equal(mv(row([0, 2, 0, 0]), 'left').moved, true);
});

test('2048: canMove and addRandom', () => {
  const full = G.fromValues([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2]);
  assert.equal(G.canMove(full), false);
  assert.equal(G.addRandom(full), -1);
  const pair = G.fromValues([2, 2, 4, 8, 4, 8, 16, 32, 8, 16, 32, 64, 16, 32, 64, 128]);
  assert.equal(G.canMove(pair), true);
  const empty = G.fromValues(new Array(16).fill(0));
  const at = G.addRandom(empty, () => 0.5);
  assert.ok(at >= 0 && [2, 4].includes(empty[at].v));
  assert.equal(G.toValues(G.newBoard()).filter(Boolean).length, 2);
});
