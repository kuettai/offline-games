// Golf solitaire rules. Run: node --test tests/logic-golf.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../games/golf/golf.js');

// A card from its name: card('7H') is the 7 of hearts.
const card = (t) => 'SHDC'.indexOf(t.slice(-1)) * 13 + ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].indexOf(t.slice(0, -1));
const board = (cols, waste, stock) => ({ cols: cols.map((c) => c.map(card)), waste: waste.map(card), stock: (stock || []).map(card), streak: 0, best: 0 });

test('golf: one rank up or down, any suit; K and A only with wrap', () => {
  assert.ok(G.fits(card('5C'), card('6H')) && G.fits(card('7S'), card('6H')), '5 and 7 on a 6');
  assert.ok(!G.fits(card('6C'), card('6H')) && !G.fits(card('8C'), card('6H')), 'not the same rank, not two away');
  assert.ok(G.fits(card('QD'), card('KS')), 'a Q on a K');
  assert.ok(!G.fits(card('AD'), card('KS')) && !G.fits(card('KD'), card('AS')), 'K and A do not touch');
  assert.ok(G.fits(card('AD'), card('KS'), true) && G.fits(card('KD'), card('AS'), true), 'with wrap they do');
  assert.ok(G.fits(card('2D'), card('AS'), true) && !G.fits(card('QD'), card('AS'), true), 'wrap adds only K-A');
});

test('golf: the deal is 7 x 5, a waste card and 16 in the stock', () => {
  const d = G.dealOf(G.shuffle(G.mulberry32(7)));
  assert.equal(d.cols.length, 7);
  assert.ok(d.cols.every((c) => c.length === 5));
  assert.equal(d.stock.length, 16);
  const all = [].concat(...d.cols, d.stock, [d.start]).sort((a, b) => a - b);
  assert.deepEqual(all, Array.from({ length: 52 }, (_, i) => i), 'all 52 cards once');
});

test('golf: plays, draws, streak, round end and score', () => {
  const b = board([['9S', '5C'], ['KD'], [], [], [], [], []], ['6H'], ['2S']);
  assert.equal(G.check(b, 0), '', '5C on 6H');
  assert.equal(G.check(b, 1), 'fit', 'K on 6 does not fit');
  assert.equal(G.check(b, 2), 'pick', 'an empty column has nothing');
  assert.equal(G.check(b, 'd'), '');
  assert.deepEqual(G.plays(b), [0]);
  G.apply(b, 0);
  assert.equal(G.top(b), card('5C'));
  assert.equal(b.streak, 1);
  assert.equal(G.check(b, 0), 'fit', '9 on 5 does not fit');
  assert.ok(!G.over(b), 'the stock still has a card');
  G.apply(b, 'd');
  assert.equal(b.streak, 0, 'a draw ends the streak');
  assert.equal(b.best, 1);
  assert.equal(G.top(b), card('2S'));
  assert.equal(G.check(b, 'd'), 'empty');
  assert.ok(G.over(b), 'no stock, nothing fits: over');
  assert.equal(G.score(b), 2, 'two cards left');
  const c = board([['3S'], [], [], [], [], [], []], ['4H'], ['2S', '9D', 'JC']);
  G.apply(c, 0);
  assert.ok(G.cleared(c) && G.over(c));
  assert.equal(G.score(c), -3, 'a clear scores minus the stock left');
});

test('golf: replay stops at a bad move; undo goes back to the last draw only', () => {
  const d = G.fromCode('G-00001');
  const r = G.replay(d, d.answer);
  assert.ok(r.cleared && r.over && r.ok === d.answer.length, 'the saved answer clears the deal');
  const bad = G.replay(d, [99, 'd']);
  assert.equal(bad.ok, 0);
  assert.ok(G.canUndo([0, 'd', 3]) && !G.canUndo([0, 'd']) && !G.canUndo([]));
});

test('golf: every deal can be cleared; the code makes the same deal; tries reload it', () => {
  for (let s = 0; s < 40; s++) {
    const d = G.dealFor(s);
    assert.ok(d && d.answer, 'deal ' + s);
    assert.ok(G.replay(d, d.answer).cleared, 'deal ' + s + ' clears');
    const again = G.dealFor(s, d.tries);
    assert.deepEqual(again.cols, d.cols);
    assert.deepEqual(again.stock, d.stock);
    assert.equal(again.start, d.start);
  }
  assert.deepEqual(G.fromCode('G-00042').cols, G.fromCode('42').cols);
});

test('golf: hints follow a clearing line to a clear', () => {
  const d = G.fromCode('G-00077');
  let b = G.fresh(d), n = 0;
  while (!G.over(b) && n < 60) {
    const h = G.hint(d, b, false);
    assert.ok(h.clearable, 'still clearable at move ' + n);
    assert.equal(G.check(b, h.move), '', 'the hint is a legal move');
    G.apply(b, h.move); n++;
  }
  assert.ok(G.cleared(b), 'hints alone clear the deal');
  // A board that cannot be cleared: the hint says so, and still gives a move.
  const stuck = board([['KS', '9C'], [], [], [], [], [], []], ['8H'], ['2D']);
  const fake = { cols: stuck.cols, stock: stuck.stock };
  const h = G.hint(fake, stuck, false);
  assert.ok(!h.clearable && h.sure && h.move === 0, JSON.stringify(h));
});

test('golf: codes, 9-hole codes and the daily', () => {
  assert.deepEqual(G.parseCode('g-123'), { seed: 123, code: 'G-00123' });
  assert.deepEqual(G.parseCode(' 7 '), { seed: 7, code: 'G-00007' });
  assert.equal(G.parseCode('nope'), null);
  assert.equal(G.parseCode('G-123456'), null);
  assert.equal(G.holeCode('G-00100', 1), 'G-00100');
  assert.equal(G.holeCode('G-00100', 2), 'G-08019');
  assert.equal(G.holeCode('G-99999', 3), G.formatCode((99999 + 2 * 7919) % 100000));
  const holes = new Set(Array.from({ length: 9 }, (_, i) => G.holeCode('G-00500', i + 1)));
  assert.equal(holes.size, 9, '9 different deals');
  const day = new Date(2026, 11, 17);
  assert.equal(G.dailyCode(day), G.dailyCode(new Date(2026, 11, 17, 23, 59)));
  assert.notEqual(G.dailyCode(day), G.dailyCode(new Date(2026, 11, 18)));
  assert.match(G.dailyCode(day), /^G-\d{5}$/);
});
