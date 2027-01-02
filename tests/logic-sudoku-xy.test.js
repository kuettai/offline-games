// Logic tests for the Sudoku XY-Wing finder (games/sudoku/sudoku-xy.js): finds an XY-Wing from the player's notes only,
// ignores cells with no notes, lists several, agrees with the stepper on the Learn lesson positions, and never clears a
// right digit on many list puzzles. Run: node --test tests/logic-sudoku-xy.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const St = require('../games/sudoku/sudoku-steps.js');
const X = require('../games/sudoku/sudoku-xy.js');
const L = require('../games/sudoku/sudoku-learn.js');
const check = require('./sudoku-finder-check.js');

const mask = (...ds) => ds.reduce((m, d) => m | (1 << d), 0);
// Every other empty cell has notes 5 6 7. Middle cell r5c5 (40) holds 1 2; wings r5c1 (36) 1 3 and r1c5 (4) 2 3.
// r1c1 (0) sees both wings and holds 3 4: it can lose 3.
function board() {
  const b = { v: new Array(81).fill(0), n: new Array(81).fill(mask(5, 6, 7)) };
  b.n[40] = mask(1, 2); b.n[36] = mask(1, 3); b.n[4] = mask(2, 3); b.n[0] = mask(3, 4);
  return b;
}

test('finds an XY-Wing from the notes: middle cell, wings, and the cell that loses z', () => {
  const b = board(), f = X.find(b.v, b.n);
  assert.equal(f.length, 1);
  assert.equal(f[0].digit, 3);
  assert.equal(f[0].pivot, 40);
  assert.deepEqual(f[0].wings.slice().sort((a, z) => a - z), [4, 36]);
  assert.deepEqual(f[0].clear, [[0, mask(3)]]);
  const m = X.marks(f[0]);
  assert.equal(m[40], 'tr-pat');
  assert.equal(m[0], 'tr-clr tr-c3');
  assert.equal(X.say(f, 0), 'XY-Wing, middle cell row 5, column 5 (1 2): row 1, column 1 can lose 3.');
  assert.equal(X.LESSON, 'xy-wing');
  assert.equal(X.KEY, 'og.sudoku.xy');
});

test('uses the notes only: a cell with no notes is never read, lit or cleared', () => {
  let b = board(); b.n[0] = 0;   // the cell to clear has no notes: nothing to say
  assert.equal(X.find(b.v, b.n).length, 0);
  assert.equal(X.bare(b.v, b.n), 1);
  assert.equal(X.say([], 0, 1), 'No XY-Wing in your notes. Some empty cells have no notes: add notes first.');
  b = board(); b.n[36] = 0;   // a wing with no notes is no wing, even if it could only be 1 or 3
  assert.equal(X.find(b.v, b.n).length, 0);
  b = board(); b.v[36] = 1;   // a filled wing: gone
  assert.equal(X.find(b.v, b.n).length, 0);
  assert.equal(X.say([], 0, 0), 'No XY-Wing in your notes.');
});

test('none when the wings share the same pivot digit, a wing has 3 notes, or z differs', () => {
  let b = board(); b.n[4] = mask(1, 3);
  assert.equal(X.find(b.v, b.n).length, 0, 'both wings 1 3');
  b = board(); b.n[4] = mask(2, 3, 8);
  assert.equal(X.find(b.v, b.n).length, 0, 'a wing with 3 notes');
  b = board(); b.n[4] = mask(2, 4);
  assert.equal(X.find(b.v, b.n).filter((f) => f.pivot === 40).length, 0, 'wings 1 3 and 2 4: no shared z');
});

test('lists several, and says which one is lit', () => {
  const b = board();
  // a second one in the last box: middle r9c9 (80) 8 9, wings r7c9 (62) 4 8 and r9c7 (78) 4 9; r8c8 (70) 4 5 loses 4
  b.n[80] = mask(8, 9); b.n[62] = mask(4, 8); b.n[78] = mask(4, 9); b.n[70] = mask(4, 5);
  const f = X.find(b.v, b.n);
  assert.equal(f.length, 2);
  assert.deepEqual([f[1].pivot, f[1].digit, f[1].clear[0][0]], [80, 4, 70]);
  assert.match(X.say(f, 1), new RegExp(' 2 of ' + f.length + '\\.$'));
});

test('agrees with the stepper on the XY-Wing lesson positions (notes as shown)', () => {
  const pos = L.grids('xy-wing').pos;
  assert.ok(pos.length >= 2);
  pos.forEach((p, i) => {
    const P = L.position('xy-wing', i);
    const f = X.find(P.g, P.c);
    assert.ok(f.length >= 1, 'position ' + i);
    assert.equal(f[0].pivot, P.mv.pivot, 'position ' + i);
    assert.deepEqual(f[0].clear, P.mv.clear, 'position ' + i);
    assert.equal(St.find('xyWing', P.g, P.c).pivot, f[0].pivot);
  });
});

test('never clears a right digit: 40 list puzzles walked, right notes, stale extras, bare cells', () => {
  const r = check(X, 10);
  assert.deepEqual(r.wrong.slice(0, 5), []);
  assert.ok(r.found > 20, 'found on ' + r.found + ' of ' + r.checked);
});
