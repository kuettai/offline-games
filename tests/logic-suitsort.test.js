// Suit Sort rules. Run: node --test tests/logic-suitsort.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../games/suitsort/suitsort.js');

// A card from its name: card('7H') is the 7 of hearts.
const card = (t) => 'SHDC'.indexOf(t.slice(-1)) * 13 + ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].indexOf(t.slice(0, -1));
const board = (cols, cells, home) => ({ cols: cols.map((c) => c.map(card)), cells: (cells || [null, null, null, null]).map((c) => (c ? card(c) : null)), home: home || [0, 0, 0, 0] });
const C = S.CELL, H = S.HOME;

test('suitsort: cards, colours and what may sit on what', () => {
  assert.equal(S.name(card('10H')), '10 of hearts');
  assert.equal(S.name(card('KC')), 'K of clubs');
  assert.ok(S.red(card('5D')) && !S.red(card('5S')));
  assert.ok(S.fits(card('6H'), card('7S')), 'red 6 on black 7');
  assert.ok(!S.fits(card('6H'), card('7D')), 'not the same colour');
  assert.ok(!S.fits(card('5H'), card('7S')), 'only one rank higher');
  assert.equal(S.runLen(board([['9C', 'KS', '8H', '7C', '6D']]).cols[0]), 3, 'the run on top: 8H 7C 6D');
});

test('suitsort: single moves to columns, cells and home', () => {
  const b = board([['KS', '6H'], ['7C'], ['AD'], [], [], [], [], []], [null, null, null, '5S']);
  assert.equal(S.check(b, 0, 1, 1), '', '6H on 7C');
  assert.equal(S.check(b, 1, 0, 1), 'fit', '7C on 6H is not allowed');
  assert.equal(S.check(b, 2, H + 2, 1), '', 'A of diamonds goes home');
  assert.equal(S.check(b, 2, H + 0, 1), 'home', 'only to its own suit');
  assert.equal(S.check(b, 0, H + 1, 1), 'home', '6H not before A-5');
  assert.equal(S.check(b, 0, C + 3, 1), 'full');
  assert.equal(S.check(b, 0, C, 1), '');
  assert.equal(S.check(b, C + 3, 3, 1), '', 'cell to an empty column');
  assert.equal(S.check(b, C + 3, 0, 1), '', '5S on 6H from a cell');
  assert.equal(S.check(b, C, 0, 1), 'pick', 'an empty cell has nothing');
  assert.equal(S.check(b, H, 0, 1), 'pick', 'home cards stay home');
  S.apply(b, 0, 1, 1);
  assert.deepEqual(b.cols[0], [card('KS')]);
  assert.deepEqual(b.cols[1], [card('7C'), card('6H')]);
  S.apply(b, 2, H + 2, 1);
  assert.deepEqual(b.home, [0, 0, 1, 0]);
});

test('suitsort: a run moves when there is room: (free cells + 1) x 2 ^ empty columns', () => {
  // A run of 5 on column 0 (9S 8H 7C 6D 5S), a 10H on column 1.
  const cols = [['KD', '9S', '8H', '7C', '6D', '5S'], ['10H'], ['2C'], ['3C'], ['4C'], ['5C'], ['6C'], ['7S']];
  let b = board(cols, ['QH', 'QS', 'QD', 'QC']);
  assert.equal(S.maxRun(b, 1), 1, 'no free cell, no empty column: one card');
  assert.equal(S.check(b, 0, 1, 5), 'many');
  b = board(cols, ['QH', null, null, 'QC']);
  assert.equal(S.maxRun(b, 1), 3);
  assert.equal(S.check(b, 0, 1, 5), 'many');
  b = board(cols, [null, null, null, null]);
  assert.equal(S.maxRun(b, 1), 5);
  assert.equal(S.check(b, 0, 1, 5), '', '4 free cells: 5 cards');
  assert.equal(S.check(b, 0, 1, 4), 'fit', 'the run must start on the card that fits');
  // An empty column doubles it, unless it is the one moved to.
  const c2 = cols.map((c) => c.slice()); c2[7] = [];
  b = board(c2, ['QH', null, 'QD', 'QC']);
  assert.equal(S.maxRun(b, 1), 4);
  assert.equal(S.maxRun(b, 7), 2, 'moving to the empty column itself');
  assert.equal(S.check(b, 0, 7, 3), 'many');
  assert.equal(S.check(b, 0, 7, 2), '');
  // A broken run cannot move together; runs never go to a cell or home.
  b = board([['KD', '9S', '8C', '7H'], ['10H'], [], [], [], [], [], []]);
  assert.equal(S.check(b, 0, 1, 3), 'run', '9S 8C is not a run');
  assert.equal(S.check(b, 0, C, 2), 'one', 'a cell holds one card');
  S.apply(b, 0, 2, 2);
  assert.deepEqual(b.cols[2], [card('8C'), card('7H')]);
});

test('suitsort: safe cards go home by themselves, and all of them once nothing is stuck', () => {
  let b = board([['5H', 'AS'], ['2S', '3D'], [], [], [], [], [], []], [null, null, null, null], [0, 2, 2, 0]);
  const auto = S.settle(b);
  assert.deepEqual(b.home, [1, 2, 2, 0], 'the A of spades goes home');
  assert.equal(auto.length, 1);
  assert.deepEqual(b.cols[1], [card('2S'), card('3D')], 'the 3D waits: a black 2 could still want it');
  assert.ok(!S.sorted(b), '3D sits on the 2S: not sorted');
  // Sorted columns (each runs down from the bottom): everything goes home.
  b = board([['KS', 'QS', 'JH'], ['KH', 'QH']], [null, null, null, null], [11, 10, 13, 13]);
  b.cols.push([], [], [], [], [], []);
  assert.ok(S.sorted(b));
  S.settle(b);
  assert.ok(S.won(b), 'the rest went home');
});

test('suitsort: tap picks home, then a column it fits, then an empty column, then a cell', () => {
  const b = board([['KS', 'AH'], ['QD', '7C'], ['8D'], [], ['2D', '9S', '8H'], ['QC', '6S'], ['3S', '2C'], ['5S']]);
  assert.deepEqual(S.bestMove(b, 0, 1), [0, H + 1, 1], 'an ace goes home');
  assert.deepEqual(S.bestMove(b, 1, 1), [1, 4, 1], '7C on 8H, the longer run (8D also fits)');
  assert.deepEqual(S.bestMove(b, 4, 1), [4, 3, 2], 'a run to the empty column');
  assert.equal(S.bestMove(b, 4, 0), null, 'not 2D with cards out of order on it');
  assert.deepEqual(S.bestMove(b, 5, 1), [5, 3, 1], '6S to the empty column');
  assert.deepEqual(S.bestMove(b, 7, 0), [7, C, 1], 'alone in its column: not to an empty column, but a cell');
  b.cols[3] = [card('KD')];
  assert.deepEqual(S.bestMove(b, 5, 1), [5, C, 1], 'no empty column: a cell');
  assert.equal(S.bestMove(b, 1, 0), null, 'the QD is under a card out of order');
});

test('suitsort: 120 seeded deals: same code same deal, all 52 cards, solver answers replay to a win', () => {
  const seen = new Set();
  for (let s = 0; s < 120; s++) {
    const d = S.fromCode(S.formatCode(s));
    assert.ok(d && d.answer, `deal ${s}`);
    const all = d.cols.flat().sort((a, b) => a - b);
    assert.deepEqual(all, Array.from({ length: 52 }, (_, i) => i), 'one of each card');
    assert.deepEqual(d.cols.map((c) => c.length), [7, 7, 7, 7, 6, 6, 6, 6]);
    assert.ok(S.replay(d, d.answer).won, `${d.code}: the solver's answer wins`);
    seen.add(JSON.stringify(d.cols));
    if (s < 10) assert.deepEqual(S.fromCode(d.code, d.tries).cols, d.cols, 'a save rebuilds the same deal without solving');
  }
  assert.equal(seen.size, 120, 'different codes, different deals');
  assert.deepEqual(S.fromCode('S-00042').cols, S.fromCode('s 42').cols);
});

test('suitsort: a deal the solver cannot finish is skipped for the next shuffle', () => {
  // Seed 43 shuffles twice (found when building it). Its first shuffle is not used.
  const d = S.fromCode('S-00043');
  assert.equal(d.tries, 2);
  const rng = S.mulberry32((43 * 2654435761 + 17) >>> 0);
  const first = S.dealCols(S.shuffle(rng)), second = S.dealCols(S.shuffle(rng));
  assert.equal(S.solve(S.fresh(first)), null, 'the first shuffle is given up on');
  assert.deepEqual(d.cols, second);
  // A board with no way out: nothing moves, nothing goes home.
  const stuck = board([['2S', 'KH'], ['2H', 'KS'], ['2D', 'KC'], ['2C', 'KD'], ['3S', '9H'], ['3H', '9S'], ['3D', '9C'], ['3C', '9D']], ['JS', 'JH', 'JD', 'JC'], [1, 1, 1, 1]);
  assert.ok(S.stuck(stuck));
  assert.equal(S.solve(stuck), null);
});

test('suitsort: codes and the daily', () => {
  assert.equal(S.parseCode('S-01234').code, 'S-01234');
  assert.equal(S.parseCode('1234').code, 'S-01234');
  assert.equal(S.parseCode('#7').code, 'S-00007');
  assert.equal(S.parseCode('s 99999').seed, 99999);
  assert.equal(S.parseCode('S-123456'), null);
  assert.equal(S.parseCode('H-00001'), null);
  assert.equal(S.parseCode(null), null);
  assert.match(S.randomCode(() => 0.5), /^S-50000$/);
  const d1 = new Date(2026, 11, 8, 7), d1b = new Date(2026, 11, 8, 23), d2 = new Date(2026, 11, 9, 7);
  assert.equal(S.dailyCode(d1), S.dailyCode(d1b));
  assert.notEqual(S.dailyCode(d1), S.dailyCode(d2));
});

test('suitsort: save and load: the board comes back from the code and the moves; undo is a pop', () => {
  const d = S.fromCode('S-00001'), moves = d.answer.slice(0, 10);
  const saved = JSON.parse(JSON.stringify({ code: d.code, tries: d.tries, moves }));
  const again = S.fromCode(saved.code, saved.tries), r = S.replay(again, saved.moves);
  assert.equal(r.ok, 10);
  assert.deepEqual(r.board, S.replay(d, moves).board);
  const undone = S.replay(again, saved.moves.slice(0, 9));
  assert.deepEqual(undone.board, S.replay(d, d.answer.slice(0, 9)).board);
  // A bad move stops the replay; the good ones stay.
  const bad = S.replay(again, [moves[0], [0, 0, 1], 'junk', moves[1]]);
  assert.equal(bad.ok, 1);
  assert.equal(S.replay(again, null).ok, 0);
  const all = S.replay(again, d.answer);
  assert.ok(all.won && all.board.home.every((h) => h === 13), 'a win: every suit home to K');
});

test('suitsort: a new deal is quick to make on a phone', () => {
  const times = [];
  for (let s = 0; s < 60; s++) {
    const t0 = process.hrtime.bigint();
    S.fromCode(S.formatCode(5000 + s));
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  times.sort((x, y) => x - y);
  assert.ok(times[Math.floor(times.length * 0.9)] < 400, `p90 ${times[54].toFixed(0)} ms`);
});
