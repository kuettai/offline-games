// Spider rules. Run: node --test tests/logic-spider.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../games/spider/spider.js');

// A card from rank and run: card(7, 1) is a 7 of run 1 (hearts with 2 or 4 suits).
const card = (r, run) => (run || 0) * 13 + r - 1;
// A board from columns of [rank, run] pairs; down = face-down counts.
const board = (ns, cols, down, stock) => {
  const b = { ns, cols: [], down: [], stock: stock || [], home: [] };
  for (let i = 0; i < 10; i++) { b.cols.push((cols[i] || []).map(([r, run]) => card(r, run))); b.down.push((down || [])[i] || 0); }
  return b;
};

test('spider: cards, suits per level and names', () => {
  assert.equal(S.rank(card(1, 0)), 1);
  assert.equal(S.rank(card(13, 7)), 13);
  assert.equal(S.suit(card(5, 7), 1), 0, '1 suit: all spades');
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((r) => S.suit(card(1, r), 2)), [0, 1, 0, 1, 0, 1, 0, 1]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((r) => S.suit(card(1, r), 4)), [0, 1, 2, 3, 0, 1, 2, 3]);
  assert.equal(S.name(card(10, 1), 2), '10 of hearts');
  assert.equal(S.name(card(12, 3), 4), 'Q of clubs');
  assert.ok(S.red(card(3, 2), 4) && !S.red(card(3, 3), 4));
});

test('spider: the deal: 104 cards, 54 in 10 columns (6,6,6,6,5..), tops face up, 50 in the stock', () => {
  for (const ns of S.LEVELS) {
    const d = S.fromCode('SP' + ns + '-00042');
    const b = d.board;
    assert.deepEqual(b.cols.map((c) => c.length), [6, 6, 6, 6, 5, 5, 5, 5, 5, 5]);
    assert.deepEqual(b.down, [5, 5, 5, 5, 4, 4, 4, 4, 4, 4]);
    assert.equal(b.stock.length, 50);
    const all = [].concat(...b.cols, b.stock).sort((x, y) => x - y);
    assert.deepEqual(all, Array.from({ length: 104 }, (_, i) => i), 'each card once');
    assert.deepEqual(S.fromCode('SP' + ns + '-00042').board, b, 'same code, same deal');
  }
  assert.notDeepEqual(S.fromCode('SP1-00042').board.cols, S.fromCode('SP2-00042').board.cols, 'levels shuffle differently');
});

test('spider: codes, daily', () => {
  assert.equal(S.parseCode('SP2-123').code, 'SP2-00123');
  assert.equal(S.parseCode('sp4 99999').code, 'SP4-99999');
  assert.equal(S.parseCode('4-7').code, 'SP4-00007');
  assert.equal(S.parseCode('1234', 2).code, 'SP2-01234', 'a bare number uses the level');
  assert.equal(S.parseCode('1234').code, 'SP1-01234');
  assert.equal(S.parseCode('SP3-1'), null, 'no 3-suit level');
  assert.equal(S.parseCode('abc'), null);
  assert.equal(S.parseCode('123456'), null);
  const day = new Date(2026, 11, 17);
  assert.match(S.dailyCode(day, 2), /^SP2-\d{5}$/);
  assert.equal(S.dailyCode(day, 2), S.dailyCode(new Date(2026, 11, 17, 23, 59), 2), 'same all day');
  assert.notEqual(S.dailyCode(day, 1), S.dailyCode(new Date(2026, 11, 18), 1));
  assert.match(S.randomCode(4, () => 0.5), /^SP4-50000$/);
});

test('spider: build down any suit; only a run of one suit moves together', () => {
  // col 0: 9H 8S 7S (2 suits); col 1: 9S; col 2: 8H; col 3: empty; col 4: 5S face down, then 4S.
  const b = board(2, [[[9, 1], [8, 0], [7, 0]], [[9, 0]], [[8, 1]], [], [[5, 0], [4, 0]]], [0, 0, 0, 0, 1]);
  assert.equal(S.runLen(b, 0), 2, '8S 7S, not the 9H');
  assert.equal(S.check(b, [0, 2, 1]), '', '7S on 8H: any suit');
  assert.equal(S.check(b, [0, 1, 2]), '', '8S 7S on 9S');
  assert.equal(S.check(b, [0, 3, 3]), 'run', '9H 8S 7S is two suits: it does not move as one');
  assert.equal(S.check(b, [0, 3, 2]), '', 'a run to an empty column');
  assert.equal(S.check(b, [2, 1, 1]), '', '8H on 9S');
  assert.equal(S.check(b, [4, 0, 2]), 'down', 'a face-down card does not move');
  assert.equal(S.check(b, [1, 2, 1]), 'fit', '9S on 8H: not a rank higher');
  assert.equal(S.check(b, [0, 0, 1]), 'pick');
  assert.equal(S.check(b, [0, 1, 4]), 'pick', 'more cards than the column has');
});

test('spider: after a move the card below turns face up; a deal needs every column filled', () => {
  const b = board(1, [[[5, 0], [9, 0], [4, 0]], [[5, 1]], [[2, 0]], [[2, 0]], [[2, 0]], [[2, 0]], [[2, 0]], [[2, 0]], [[2, 0]], [[2, 0]]],
    [2], Array.from({ length: 20 }, (_, i) => card(13, i % 8)));
  const got = S.apply(b, [0, 1, 1]);
  assert.deepEqual(got.flip, [0]);
  assert.equal(b.down[0], 1, '9S is face up now');
  assert.equal(S.check(b, [S.STOCK]), '');
  const dealt = S.apply(b, [S.STOCK]);
  assert.equal(b.stock.length, 10);
  assert.deepEqual(b.cols.map((c) => c.length), [3, 3, 2, 2, 2, 2, 2, 2, 2, 2]);
  assert.deepEqual(dealt.home, []);
  b.cols[2] = [];
  assert.equal(S.check(b, [S.STOCK]), 'empty', 'no deal with an empty column');
  b.cols[2] = [card(3, 0)]; b.stock = [];
  assert.equal(S.check(b, [S.STOCK]), 'stock');
});

test('spider: a full K..A of one suit goes home; with 8 runs home the game is won', () => {
  // col 0: a face-down 3, then K..2 of spades; col 1: the A of spades.
  const col0 = [[3, 2]];
  for (let r = 13; r >= 2; r--) col0.push([r, 0]);
  const b = board(4, [col0, [[1, 0]]], [1]);
  assert.equal(S.runLen(b, 0), 12);
  assert.equal(S.fullRun(b, 0), false);
  const got = S.apply(b, [1, 0, 1]);
  assert.deepEqual(got.home, [0]);
  assert.deepEqual(got.flip, [0], 'the 3 turns over');
  assert.equal(b.home.length, 1);
  assert.equal(b.home[0].length, 13);
  assert.equal(S.rank(b.home[0][0]), 13, 'K first');
  assert.equal(S.points(b, 1, 0), 599);
  assert.equal(S.points(b, 3, 2), 595);
  // Not one suit: no home.
  const mix = [];
  for (let r = 13; r >= 2; r--) mix.push([r, r === 7 ? 1 : 0]);
  const b2 = board(2, [mix, [[1, 0]]]);
  b2.down[0] = 0;
  assert.deepEqual(S.apply(b2, [1, 0, 1]).home, []);
  b.home = Array.from({ length: 8 }, () => []);
  assert.ok(S.won(b));
});

test('spider: tap picks same suit first, then any suit, then an empty column', () => {
  // col 0: 7S; col 1: 8H; col 2: 8S; col 3: empty.
  let b = board(2, [[[9, 0], [7, 0]], [[8, 1]], [[8, 0]], []]);
  assert.deepEqual(S.bestMove(b, 0, 1), [0, 2, 1], 'on the 8 of spades');
  b = board(2, [[[9, 0], [7, 0]], [[8, 1]], [[5, 0]], []]);
  assert.deepEqual(S.bestMove(b, 0, 1), [0, 1, 1], 'on the 8 of hearts');
  b = board(2, [[[9, 0], [7, 0]], [[5, 1]], [[5, 0]], []]);
  assert.deepEqual(S.bestMove(b, 0, 1), [0, 3, 1], 'to the empty column');
  b = board(2, [[[7, 0]], [[5, 1]], [[5, 0]], []]);
  assert.equal(S.bestMove(b, 0, 0), null, 'a card alone in a column does not go to another empty one');
  b = board(2, [[[9, 1], [8, 0], [7, 0]], [[9, 0]]]);
  assert.equal(S.bestMove(b, 0, 0), null, 'not a one-suit run');
  assert.deepEqual(S.bestMove(b, 0, 1), [0, 1, 2]);
});

test('spider: the hint prefers a run home, then turning a card over; else deal; else null', () => {
  const col0 = [];
  for (let r = 13; r >= 2; r--) col0.push([r, 0]);
  let b = board(1, [col0, [[1, 0]], [[5, 0], [6, 0]], [[7, 0]]], [0, 0, 1]);
  assert.deepEqual(S.hint(b), [1, 0, 1], 'the A completes the run');
  b = board(1, [[[9, 0]], [[3, 0], [8, 0]], [[3, 0], [4, 0]], [[3, 0], [3, 0]]], [0, 1, 1, 1]);
  assert.deepEqual(S.hint(b), [1, 0, 1], '8 on 9 turns a card over');
  b = board(1, [[[9, 0]], [[3, 0]], [[3, 0]], [[3, 0]], [[3, 0]], [[3, 0]], [[3, 0]], [[3, 0]], [[3, 0]], [[3, 0]]], [], Array.from({ length: 10 }, (_, i) => i));
  assert.deepEqual(S.hint(b), [S.STOCK]);
  b.stock = [];
  assert.equal(S.hint(b), null);
  assert.ok(S.stuck(b), 'no moves and no stock: stuck');
});

test('spider: the solver wins a 1-suit deal, and replay rebuilds it', () => {
  const d = S.fromCode('SP1-00002');
  const sol = S.solve(d.board, 30000);
  assert.ok(sol && sol.length > 50, 'solved');
  const r = S.replay(d, sol);
  assert.equal(r.ok, sol.length);
  assert.ok(r.won);
  assert.equal(r.board.home.length, 8);
  // A bad move stops the replay.
  const r2 = S.replay(d, [sol[0], [0, 0, 1], sol[1]]);
  assert.equal(r2.ok, 1);
});
