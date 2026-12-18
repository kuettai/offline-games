// Fraction Pieces rules: fractions, typed answers, the generator (600 codes a level),
// the cut lines, the tray solver, codes, daily, and the README worked examples.
const test = require('node:test');
const assert = require('node:assert/strict');
const X = require('../games/fractions/fractions.js');
const { F } = X;

test('fractions: simplest form, add, take, parse, names', () => {
  assert.deepEqual(X.simp(F(8, 12)), F(2, 3));
  assert.deepEqual(X.add(F(2, 3), F(1, 4)), F(11, 12));
  assert.deepEqual(X.sub(F(3, 2), F(5, 6)), F(2, 3));
  assert.equal(X.mText(F(9, 4)), '2 1/4');
  assert.deepEqual(X.parse(' 11 / 12 '), F(11, 12));
  assert.deepEqual(X.parse('4'), F(4, 1));
  assert.equal(X.parse('3/0'), null);
  assert.equal(X.parse('1/2/3'), null);
  assert.equal(X.sizeName(12), 'twelfths');
  assert.equal(X.sizeShort(12), '12ths');
  assert.equal(X.sizeShort(4), 'quarters');
});

test('typed answers: an equal fraction counts with a note; wrong is wrong', () => {
  const p = X.mkAdd('add', '5', 3, 2, '-', 5, 6, X.mulberry32(1));
  assert.deepEqual(p.ans, F(2, 3));
  assert.deepEqual(X.check(p, '2/3'), { ok: true });
  assert.deepEqual(X.check(p, '4/6'), { ok: true, note: 'Counts. Simplest is 2/3.' });
  assert.equal(X.check(p, '3/4').ok, false);
  assert.equal(X.check(p, 'abc').bad, true);
  const q = X.mkEqual('4', 3, 4, 8, X.mulberry32(1));
  assert.equal(X.check(q, '6').ok, true);
  assert.equal(X.check(q, '12/2').note, 'Counts. Simplest is 6.');
});

function checkPuzzle(p) {
  assert.ok(X.valid(p), p.code + ' valid');
  if (p.tray) {
    const idx = X.solutionIdx(p), st = X.trayState(p, idx);
    assert.ok(st.won, p.code + ' the solver wins: ' + JSON.stringify(p.x));
    if (p.kind === 'fill' || p.kind === 'fill2') assert.equal(p.answers.length, 1, p.code + ' one answer');
    if (p.kind === 'fewest') assert.equal(idx.length, p.min);
    assert.ok(p.L <= 24);
    return;
  }
  // Every fitting cut: the lines are whole, and the last line of a sum gives the answer.
  const good = p.cuts.filter(p.fits);
  assert.ok(good.length >= 1 && good.every((c) => c <= 24), p.code + ' a fitting cut');
  assert.ok(p.cuts.length >= 3 && p.cuts.some((c) => !p.fits(c)), p.code + ' wrong sizes to pick from too');
  for (const c of good) {
    const ls = p.lines(c);
    ls.forEach((l) => assert.ok(Number.isInteger(l.a) && l.a > 0, p.code + ' whole line'));
    if (/add|mixadd|addrel|divwhole/.test(p.kind)) assert.ok(X.eq(F(ls[ls.length - 1].a, c), p.ans), p.code + ' last line = answer');
    if (p.kind === 'times') assert.ok(X.eq(F(ls[0].a, c), p.ans));
    if (p.kind === 'howmany') assert.equal(ls.reduce((s, l) => s + l.a, 0), p.ans.n);
    if (p.kind === 'ratio') assert.equal(p.x.N / ls[0].a, ls[1].a);
    if (p.kind === 'set') assert.equal(ls[0].a * p.x.a, p.ans.n);
  }
  assert.ok(!p.printed.some((f) => X.eq(f, p.ans)), p.code + ' the answer is not printed');
  assert.ok(X.check(p, X.fText(p.ans)).ok, p.code + ' its own answer checks');
}

test('generator: 600 codes a level, all valid, many distinct, every style shows up', () => {
  for (const L of X.ORDER) {
    const seen = new Set(), kinds = new Set();
    const t0 = Date.now();
    for (let s = 0; s < 600; s++) {
      const p = X.fromCode(X.formatCode(L, s));
      assert.ok(p, L + ' ' + s);
      checkPuzzle(p);
      seen.add(p.kind + JSON.stringify(p.x));
      kinds.add(p.kind);
    }
    assert.ok(Date.now() - t0 < 3000, L + ' fast');
    assert.ok(seen.size >= 200, L + ' distinct puzzles: ' + seen.size);
    assert.deepEqual([...kinds].sort(), X.LEVELS[L].kinds.slice().sort(), L + ' styles');
  }
});

test('codes and daily', () => {
  assert.deepEqual(X.parseCode('c 77'), { level: 'C', seed: 77, code: 'C-00077' });
  assert.equal(X.parseCode('5-1234').code, '5-01234');
  assert.equal(X.parseCode('7-00001'), null);
  assert.equal(X.parseCode('H-00001'), null);
  assert.equal(JSON.stringify(X.fromCode('6-00123').x), JSON.stringify(X.fromCode('6-123').x), 'same code, same puzzle');
  const d = new Date(2026, 11, 18);
  assert.equal(X.dailyCode('5', d), X.dailyCode('5', new Date(2026, 11, 18, 23, 59)));
  assert.notEqual(X.dailyCode('5', d), X.dailyCode('5', new Date(2026, 11, 19)));
  for (const L of X.ORDER) assert.ok(X.fromCode(X.dailyCode(L, d)), 'daily ' + L);
});

test('tray: a piece that does not fit is refused; fill needs the asked number of pieces', () => {
  const p = X.mkFill('fill', '4', [2, 4, 4, 8, 8, 8, 3], 4, 1);
  const i = (d, skip) => p.tray.findIndex((t, k) => t.d === d && !(skip || []).includes(k));
  let st = X.trayState(p, [i(2), i(4)]);
  assert.equal(X.canPlace(p, st, i(3)), 'big', '1/3 does not fit in 1/4');
  assert.equal(X.canPlace(p, st, i(2)), 'used');
  st = X.trayState(p, [i(2), i(4), i(4, [i(4)])]);
  assert.ok(st.full && !st.won, 'full with 3 pieces is not a win when 4 are asked');
  assert.equal(X.nextPiece(p, st), -1, 'off the only answer: the hint says undo');
});

test('README worked examples solve to their answers', () => {
  const r = X.mulberry32(5);
  // P4 a: Fill 1 with 4 pieces from 1/2, 1/4, 1/4, 1/8 x3, 1/3: 1/2 + 1/4 + 1/8 + 1/8, the only way.
  const a = X.mkFill('fill', '4', [2, 4, 4, 8, 8, 8, 3], 4, 1);
  assert.equal(a.answers.length, 1);
  assert.deepEqual(a.solution, [2, 4, 8, 8]);
  // P4 b: 3/4 = ?/8 -> 6.
  assert.deepEqual(X.mkEqual('4', 3, 4, 8, r).ans, F(6, 1));
  // P4 c: 2/3 of 18 beads -> 12 (18 / 3 = 6 in each group).
  const c = X.mkSet('4', 2, 3, 18, 'beads', r);
  assert.deepEqual(c.ans, F(12, 1));
  assert.equal(c.lines(3)[0].a, 6);
  // P4 d: 2 3/4 = ?/4 -> 11.
  assert.deepEqual(X.mkMixed('4', 'toF', 2, 3, 4, r).ans, F(11, 1));
  // P5 a: 2/3 + 1/4 -> 11/12 (8 twelfths + 3 twelfths).
  const e = X.mkAdd('add', '5', 2, 3, '+', 1, 4, r);
  assert.deepEqual(e.ans, F(11, 12));
  assert.deepEqual(e.lines(12).map((l) => l.a), [8, 3, 11]);
  // P5 b: Left 1 1/2, right 5/6 + ? -> 2/3.
  const b = X.mkBalance('balance', '5', [F(1, 1), F(1, 2)], [F(5, 6)], [2, 3, 6]);
  assert.deepEqual(b.ans, F(2, 3));
  // P5 c: 2/3 x 6 -> 4.
  assert.deepEqual(X.mkTimes('5', 2, 3, 6, r).ans, F(4, 1));
  // P6 a: How many 1/4 pieces fill 2 1/2? -> 10.
  assert.deepEqual(X.mkHowMany('6', 4, 2, 1, 2, r).ans, F(10, 1));
  // P6 b: a bar of 10 bits, red : blue = 2 : 3 -> red 4.
  assert.deepEqual(X.mkRatio('6', 10, 2, 3, 'red', r).ans, F(4, 1));
  // P6 c: 3/4 / 3 -> 1/4 (9/12 / 3 = 3/12).
  const g = X.mkDivWhole('6', 3, 4, 3, r);
  assert.deepEqual(g.ans, F(1, 4));
  assert.deepEqual(g.lines(12).map((l) => l.a), [9, 3]);
  // C a: Left 2 1/4, right 3/4 + 5/6 + ?, fewest unit pieces -> 2 (1/2 + 1/6).
  const h = X.mkBalance('fewest', 'C', [F(1, 1), F(1, 1), F(1, 4)], [F(3, 4), F(5, 6)], [2, 3, 4, 6, 8, 12]);
  assert.deepEqual(h.gap, F(2, 3));
  assert.equal(h.min, 2);
  assert.ok(X.trayState(h, X.solutionIdx(h)).won);
  // C b: Fill 2 wholes with 6 pieces from 1/2, 1/3 x3, 1/4 x3, 1/6 x2 -> 1/2 + 1/4 + 1/4 + 1/3 x3, the only set.
  const k = X.mkFill('fill2', 'C', [2, 3, 3, 3, 4, 4, 4, 6, 6], 6, 2);
  assert.equal(k.answers.length, 1);
  assert.deepEqual(k.solution, [2, 3, 3, 3, 4, 4]);
});
