// Logic tests for the Sudoku Skyscraper finder (games/sudoku/sudoku-sky.js): finds a skyscraper from the player's notes
// only, ignores cells with no notes and lines with the digit placed, lists several, agrees with the stepper on the Learn
// lesson positions, and never clears a right digit on many list puzzles. Run: node --test tests/logic-sudoku-sky.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const St = require('../games/sudoku/sudoku-steps.js');
const K = require('../games/sudoku/sudoku-sky.js');
const L = require('../games/sudoku/sudoku-learn.js');
const check = require('./sudoku-finder-check.js');

const mask = (...ds) => ds.reduce((m, d) => m | (1 << d), 0);
// Every empty cell has notes 1 2 3 (no 5) but the skyscraper on 5: row 1 holds 5 in columns 1 and 5, row 5 in columns
// 1 and 6. Free ends r1c5 (4) and r5c6 (41); r2c6 (14) and r4c5 (31) see both and hold a 5. Row 9 has three 5s (72,
// 76, 77) so no column or row 9 makes another one.
function board() {
  const b = { v: new Array(81).fill(0), n: new Array(81).fill(mask(1, 2, 3)) };
  [0, 4, 36, 41, 14, 31, 72, 76, 77].forEach((x) => { b.n[x] = mask(1, 5); });
  return b;
}

test('finds a skyscraper from the notes: the 4 cells, and which cells lose the digit', () => {
  const b = board(), f = K.find(b.v, b.n);
  assert.equal(f.length, 1);
  assert.equal(f[0].digit, 5);
  assert.deepEqual(f[0].cells, [0, 4, 36, 41]);
  assert.deepEqual(f[0].clear.map((e) => e[0]), [14, 31]);
  const m = K.marks(f[0]);
  assert.equal(m[0], 'tr-pat');
  assert.equal(m[14], 'tr-clr tr-c5');
  assert.equal(K.say(f, 0), 'Skyscraper on 5: row 2, column 6 and row 4, column 5 can lose 5.');
  assert.equal(K.LESSON, 'skyscraper');
  assert.equal(K.KEY, 'og.sudoku.sky');
});

test('uses the notes only: a cell with no notes is never read, lit or cleared', () => {
  let b = board(); b.n[14] = 0; b.n[31] = 0;   // the two cells to clear have no notes: nothing to say
  assert.equal(K.find(b.v, b.n).length, 0);
  b = board(); b.n[4] = 0;   // a free end with no notes: it might hold anything, not a link the player wrote
  assert.equal(K.find(b.v, b.n).length, 0);
  b = board(); b.n[2] = 0;   // a bare cell in row 1 could be a 5: the row has 3 spots
  assert.equal(K.find(b.v, b.n).length, 0);
  assert.ok(K.find(b.v, b.n).every((f) => !f.cells.includes(2) && f.clear.every((e) => e[0] !== 2)));
  assert.equal(K.bare(b.v, b.n), 1);
  assert.equal(K.say([], 0, 1), 'No skyscraper in your notes. Some empty cells have no notes: add notes first.');
  assert.equal(K.say([], 0, 0), 'No skyscraper in your notes.');
});

test('none when it is an X-Wing, a line has 3 spots, or the digit is already placed in a line', () => {
  let b = board(); b.n[41] = mask(1, 2); b.n[40] = mask(1, 5);   // row 5 on columns 1 and 5: an X-Wing, no free end
  assert.equal(K.find(b.v, b.n).filter((f) => f.cells.includes(0) && f.cells.includes(36)).length, 0);
  b = board(); b.n[7] = mask(5, 2);   // row 1 has 5 in three cells
  assert.equal(K.find(b.v, b.n).filter((f) => f.cells.includes(0)).length, 0);
  b = board(); b.v[8] = 5; b.n[8] = 0;   // row 1 has a 5 placed: its two 5 notes are stale, no link
  assert.equal(K.find(b.v, b.n).filter((f) => f.cells.includes(0)).length, 0);
});

test('lists several, and says which one is lit', () => {
  const b = board();
  // 9 in columns 2 (r7, r9: 55, 73) and 8 (r7, r8: 61, 70), and in r8c1 (63): two more, by columns and by rows
  [55, 73, 61, 70, 63].forEach((x) => { b.n[x] |= mask(9); });
  const f = K.find(b.v, b.n);
  assert.equal(f.length, 3);
  assert.deepEqual(f.map((x) => x.digit + x.base + x.clear[0][0]), ['5row14', '9row73', '9col63']);
  assert.match(K.say(f, 1), new RegExp(' 2 of ' + f.length + '\\.$'));
});

test('agrees with the stepper on the Skyscraper lesson positions (notes as shown)', () => {
  const pos = L.grids('skyscraper').pos;
  assert.ok(pos.length >= 2);
  pos.forEach((p, i) => {
    const P = L.position('skyscraper', i);
    const f = K.find(P.g, P.c);
    assert.ok(f.length >= 1, 'position ' + i);
    assert.equal(f[0].digit, P.mv.digit, 'position ' + i);
    assert.deepEqual(f[0].clear, P.mv.clear, 'position ' + i);
    assert.deepEqual(St.find('skyscraper', P.g, P.c).cells, f[0].cells);
  });
});

test('never clears a right digit: 40 list puzzles walked, right notes, stale extras, bare cells', () => {
  const r = check(K, 10);
  assert.deepEqual(r.wrong.slice(0, 5), []);
  assert.ok(r.found > 20, 'found on ' + r.found + ' of ' + r.checked);
});
