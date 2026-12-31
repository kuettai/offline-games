// Cat Naps: codes, the rules, the solver, the board draw (one answer, found without guessing), taps, hearts,
// hints, save / load. Run: node --test tests/logic-catnaps.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../games/catnaps/logic/catnaps.js');

const blank = (n) => new Array(n * n).fill(0);
const answerCells = (b) => b.sol.map((c, r) => r * b.n + c);

test('catnaps: codes (E- Easy, M- Medium, H- Hard; 5 digits or a yymmdd daily)', () => {
  assert.deepEqual(C.parseCode('m-04213'), { code: 'M-04213', level: 'medium', seed: 4213, daily: false });
  assert.deepEqual(C.parseCode(' H 261231 '), { code: 'H-261231', level: 'hard', seed: 261231, daily: true });
  assert.equal(C.parseCode('E-261331'), null, 'month 13');
  assert.equal(C.parseCode('X-04213'), null);
  assert.equal(C.parseCode('E-123'), null);
  assert.equal(C.dailyCode('medium', new Date(2026, 11, 31)), 'M-261231');
  assert.match(C.randomCode('easy', () => 0.5), /^E-50000$/);
  assert.deepEqual(Object.values(C.LEVELS).map((l) => l.n), [5, 7, 9]);
});

test('catnaps: clashes name every broken rule (row, column, patch, touch, corners too)', () => {
  // 4 x 4, patches: top half 0, bottom-left 1, bottom-right 2 (only the check is used here).
  const n = 4, region = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 1, 1, 2, 2];
  const kinds = (cats) => C.clashes(n, region, cats).map((x) => x.kind).sort();
  assert.deepEqual(kinds([0, 3]), ['patch', 'row']);
  assert.deepEqual(kinds([8, 12]), ['col', 'patch']);
  assert.deepEqual(kinds([9, 14]), ['touch']);
  assert.deepEqual(kinds([5, 10]), ['touch'], 'a corner is a touch');
  assert.deepEqual(kinds([1, 12]), [], 'far apart, other rows, columns and patches');
  assert.deepEqual(C.around(n, 0).sort((a, b) => a - b), [1, 4, 5]);
  assert.equal(C.around(n, 5).length, 8);
});

test('catnaps: the solver counts answers and stops at the limit', () => {
  // A 5 x 5 with stripes for patches (one patch a row): many answers.
  const n = 5, stripes = [];
  for (let i = 0; i < 25; i++) stripes.push(Math.floor(i / 5));
  const all = C.count(n, stripes, 1000);
  assert.equal(all, 14, 'one a row and column, no touching: 5 x 5 has 14 such placements');
  assert.equal(C.count(n, stripes, 1), 1, 'stops at the limit');
  // An X on one answer's cell leaves one.
  const found = [];
  C.count(n, stripes, 5, null, found);
  assert.equal(found.length, 5);
  assert.ok(found.every((s) => C.isSolved(n, stripes, s.map((c, r) => r * n + c))), 'each found answer keeps the rules');
  // Xs and cats narrow it: an X on row 0 column 0 drops those answers; a cat forces its cell.
  const marks = blank(n);
  marks[0] = C.X;
  const withX = C.count(n, stripes, 1000, marks), withCat = C.count(n, stripes, 1000, Object.assign(blank(n), { 0: C.CAT }));
  assert.equal(withX + withCat, 14, 'answers with and without a cat at the corner add up');
  assert.ok(withCat > 0 && withX > 0);
});

test('catnaps: same code = same board; another code, another board; patches in one piece, one cat each', () => {
  const a = C.board('medium', 4213), b = C.create('m04213');
  assert.deepEqual(a.region, b.region);
  assert.deepEqual(a.sol, b.sol);
  assert.notDeepEqual(C.board('medium', 4214).region, a.region);
  for (const lv of Object.keys(C.LEVELS)) {
    const d = C.board(lv, 777), n = d.n;
    assert.equal(d.region.length, n * n);
    for (let g = 0; g < n; g++) assert.ok(C.connected(n, d.region, g), lv + ': patch ' + g + ' in one piece');
    assert.ok(C.isSolved(n, d.region, answerCells(d)), lv + ': the answer keeps every rule');
  }
  // Pinned so a change to the draw is caught (NEVER change it once shipped).
  assert.equal(C.board('easy', 30517).region.join(''), PIN_E);
  assert.equal(C.board('hard', 261231).sol.join(''), PIN_H);
});
const PIN_E = '0011101111213132433324433';
const PIN_H = '528041736';

test('catnaps: every board has exactly one answer, and deduce() reaches it with no guessing', () => {
  const N = { easy: 150, medium: 80, hard: 30 };
  for (const lv of Object.keys(N)) {
    for (let k = 0; k < N[lv]; k++) {
      const seed = (k * 7919 + 101) % 100000, d = C.board(lv, seed);
      assert.equal(C.count(d.n, d.region, 2), 1, lv + ' ' + seed + ': one answer');
      const r = C.logicSolve(d.n, d.region);
      assert.ok(r.solved, lv + ' ' + seed + ': solved by logic');
      assert.deepEqual(r.cats, answerCells(d), lv + ' ' + seed + ': logic finds the answer');
    }
  }
});

test('catnaps: deduce() steps are always right (a cat step is in the answer, an X step is not)', () => {
  for (const lv of ['easy', 'medium', 'hard']) {
    const d = C.board(lv, 4242), cells = new Set(answerCells(d)), marks = blank(d.n);
    let step, n = 0;
    while ((step = C.deduce(d.n, d.region, marks))) {
      assert.equal(cells.has(step.i), step.kind === 'cat', lv + ' step ' + n + ': ' + step.why);
      assert.ok(step.why && step.why.length > 10);
      marks[step.i] = step.kind === 'cat' ? C.CAT : C.X;
      n++;
    }
    assert.equal(marks.filter((m) => m === C.CAT).length, d.n);
  }
});

test('catnaps: a tap on X clears it with no mistake; a cat clears too; a wrong cat costs a heart', () => {
  const st = C.create('E-00042'), n = st.n, cells = answerCells(st);
  const right = cells[0], wrong = cells[0] % n === 0 ? right + 1 : right - 1;
  assert.equal(C.tap(st, right).mark, C.X);
  const cleared = C.tap(st, right);
  assert.equal(cleared.mark, C.EMPTY);
  assert.equal(cleared.mistake, false);
  assert.equal(st.mistakes, 0);
  assert.equal(C.heartsLeft(st), 3);
  C.setMark(st, right, C.CAT);
  assert.equal(st.mistakes, 0);
  assert.equal(C.tap(st, right).mark, C.EMPTY, 'a tap on a cat clears it');
  assert.equal(st.mistakes, 0);
  C.setMark(st, wrong, C.CAT);
  assert.equal(st.marks[wrong], C.X, 'a wrong cat leaves a red X');
  assert.deepEqual(st.wrong, [wrong]);
  assert.equal(C.heartsLeft(st), 2);
  assert.equal(C.tap(st, wrong).ok, false, 'a red X stays');
  // Every right cat: a win.
  for (const i of cells) C.setMark(st, i, C.CAT);
  assert.equal(st.result, 'win');
  assert.equal(C.tap(st, cells[0]).ok, false, 'nothing moves after the end');
});

test('catnaps: three wrong cats = out of hearts = lose', () => {
  const st = C.create('M-01234'), cells = new Set(answerCells(st));
  let made = 0;
  for (let i = 0; i < st.marks.length && made < 3; i++) if (!cells.has(i)) { C.setMark(st, i, C.CAT); made++; }
  assert.equal(st.mistakes, 3);
  assert.equal(st.result, 'lose');
});

test('catnaps: hints take off a wrong X first, then give logical steps until the board is solved', () => {
  const st = C.create('H-05555'), cells = answerCells(st);
  st.marks[cells[3]] = C.X;
  const h = C.hint(st);
  assert.deepEqual([h.i, h.kind], [cells[3], 'unx']);
  let guard = 0;
  while (!st.result && guard++ < 200) assert.ok(C.useHint(st));
  assert.equal(st.result, 'win');
  assert.equal(st.mistakes, 0, 'a hint never costs a heart');
  assert.ok(st.hints > 1);
  assert.equal(C.hint(st), null);
});

test('catnaps: save and load keep the marks, red Xs, hearts and hints; a bad save is refused', () => {
  const st = C.create('E-31415'), cells = answerCells(st), set = new Set(cells);
  const wrong = st.marks.findIndex((_, i) => !set.has(i));
  C.setMark(st, cells[0], C.CAT);
  C.setMark(st, wrong, C.CAT);
  C.useHint(st);
  const o = JSON.parse(JSON.stringify(C.encode(st)));
  const back = C.decode(o);
  assert.deepEqual(back.marks, st.marks);
  assert.deepEqual(back.wrong, [wrong]);
  assert.equal(back.mistakes, 1);
  assert.equal(back.hints, 1);
  assert.equal(C.decode({ code: 'E-31415', marks: 'xyz' }), null);
  assert.equal(C.decode({ code: 'Q-1', marks: '' }), null);
  const cheat = Object.assign({}, o, { marks: o.marks.slice(0, wrong) + '2' + o.marks.slice(wrong + 1) });
  assert.equal(C.decode(cheat), null, 'a saved cat on a wrong cell');
  const solved = Object.assign({}, o, { marks: st.marks.map((_, i) => (set.has(i) ? 2 : 0)).join('') });
  assert.equal(C.decode(solved).result, 'win');
});
