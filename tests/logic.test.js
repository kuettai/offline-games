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
