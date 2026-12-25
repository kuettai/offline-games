// Klondike rules. Run: node --test tests/logic-klondike.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../games/klondike/klondike.js');

// A card from its name: card('7H') is the 7 of hearts.
const card = (t) => 'SHDC'.indexOf(t.slice(-1)) * 13 + ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].indexOf(t.slice(0, -1));
// cols: arrays of names, down: face-down counts.
const board = (cols, down, o) => Object.assign({
  cols: cols.map((c) => c.map(card)), down: down || cols.map(() => 0), stock: [], waste: [], home: [0, 0, 0, 0], draw: 1, passes: 0, score: 0
}, o || {});
const ST = K.STOCK, WA = K.WASTE, H = K.HOME;

test('klondike: the deal: 1..7 cards a column, top face up, 24 in the stock', () => {
  const d = K.fromCode('K-00001');
  assert.deepEqual(d.cols.map((c) => c.length), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(d.stock.length, 24);
  assert.deepEqual(d.cols.flat().concat(d.stock).sort((a, b) => a - b), Array.from({ length: 52 }, (_, i) => i), 'one of each card');
  const b = K.fresh(d, 1);
  assert.deepEqual(b.down, [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(b.draw, 1);
  assert.equal(K.fresh(d, 3).draw, 3);
});

test('klondike: columns build down in other colours; only a K goes in an empty column', () => {
  const b = board([['KS', 'QH'], ['JC'], ['KD'], [], ['5D', '6S'], [], []], [0, 0, 0, 0, 1, 0, 0]);
  assert.equal(K.check(b, 1, 0, 1), '', 'JC on QH');
  assert.equal(K.check(b, 0, 1, 1), 'fit', 'QH on JC: no');
  assert.equal(K.check(b, 1, 3, 1), 'king', 'a J to an empty column: no');
  assert.equal(K.check(b, 2, 3, 1), '', 'a K to an empty column');
  assert.equal(K.check(b, 0, 3, 2), '', 'K-led run to an empty column');
  assert.equal(K.check(b, 4, 0, 2), 'down', 'a face-down card cannot move');
  assert.equal(K.check(b, 0, H + 0, 1), 'home', 'K not before A-Q');
  assert.equal(K.check(b, 0, H + 1, 2), 'one', 'one card at a time home');
  assert.equal(K.check(b, 0, ST, 1), 'pick');
  assert.equal(K.check(b, 0, WA, 1), 'pick', 'nothing goes on the waste');
  K.apply(b, 1, 0, 1);
  assert.deepEqual(b.cols[0], [card('KS'), card('QH'), card('JC')]);
});

test('klondike: a face-down card turns over when the cards on it leave (+5)', () => {
  const b = board([['9C', '8D', '7S'], ['8H'], [], [], [], [], []], [2, 0, 0, 0, 0, 0, 0]);
  assert.equal(K.faceUp(b, 0), 1);
  K.apply(b, 0, 1, 1);
  assert.equal(b.down[0], 1, '8D turns over');
  assert.equal(b.score, 5);
  assert.equal(K.check(b, 0, 1, 1), 'fit');
});

test('klondike: the stock turns 1 or 3, the waste turns back over, and the score', () => {
  let b = board([[], [], [], [], [], [], []], null, { stock: ['AS', '2S', '3S', '4S'].map(card) });
  K.apply(b, ST, WA, 0);
  assert.deepEqual(b.waste, [card('4S')], 'the top of the stock (last) is turned');
  K.apply(b, ST, WA, 0); K.apply(b, ST, WA, 0); K.apply(b, ST, WA, 0);
  assert.equal(b.stock.length, 0);
  assert.equal(K.check(b, ST, WA, 0), '');
  b.score = 150;
  K.apply(b, ST, WA, 0);
  assert.deepEqual(b.stock, ['AS', '2S', '3S', '4S'].map(card), 'waste turned back: same order as before');
  assert.equal(b.passes, 1);
  assert.equal(b.score, 50, 'Draw 1 redeal -100');
  K.apply(b, ST, WA, 0); K.apply(b, ST, WA, 0); K.apply(b, ST, WA, 0); K.apply(b, ST, WA, 0); K.apply(b, ST, WA, 0);
  assert.equal(b.score, 0, 'never below 0');
  b = board([[], [], [], [], [], [], []], null, { draw: 3, stock: ['AS', '2S', '3S', '4S'].map(card), score: 30 });
  K.apply(b, ST, WA, 0);
  assert.deepEqual(b.waste, ['4S', '3S', '2S'].map(card), 'Draw 3 turns three');
  K.apply(b, ST, WA, 0);
  assert.deepEqual(b.waste.slice(-1), [card('AS')]);
  K.apply(b, ST, WA, 0);
  assert.equal(b.score, 10, 'Draw 3 redeal -20');
  assert.equal(K.check(board([[], [], [], [], [], [], []]), ST, WA, 0), 'empty', 'nothing to turn');
  // Points: home +10, waste to column +5, home back -15.
  b = board([['AH'], ['3C'], [], [], [], [], []], null, { waste: [card('2H')] });
  K.apply(b, 0, H + 1, 1); assert.equal(b.score, 10);
  K.apply(b, WA, 1, 1); assert.equal(b.score, 15);
  b.home[1] = 1;
  b.cols[2] = [card('2S')];
  K.apply(b, H + 1, 2, 1); assert.equal(b.score, 0, 'AH back onto 2S: -15');
  assert.deepEqual(b.home, [0, 0, 0, 0]);
});

test('klondike: auto-finish once every column card is face up, and only then', () => {
  // Everything up, some cards in the stock: the rest go home through the stock.
  const cols = [['KS', 'QH'], ['KH', 'QS'], [], [], [], [], []];
  let b = board(cols, null, { home: [11, 11, 13, 12], stock: [card('KC')] });
  const auto = K.settle(b);
  assert.ok(K.won(b) && auto.length > 0, 'won by the auto moves');
  assert.ok(auto.some((m) => m[0] === ST), 'it turned the stock');
  // A face-down card left: no auto moves.
  b = board(cols, [1, 0, 0, 0, 0, 0, 0], { home: [11, 11, 13, 12], stock: [card('KC')] });
  assert.deepEqual(K.settle(b), []);
  assert.ok(!K.won(b));
});

test('klondike: tap choices', () => {
  const b = board([['AH'], ['9C', '8D'], ['9S'], [], ['KC'], ['5S', 'KD', 'QC'], ['JS']], [0, 0, 0, 0, 0, 1, 0], { stock: [card('2C')], waste: [card('10H')] });
  assert.deepEqual(K.bestMove(b, ST, 0), K.DRAW, 'the stock turns');
  assert.deepEqual(K.bestMove(b, 0, 0), [0, H + 1, 1], 'an ace goes home');
  assert.deepEqual(K.bestMove(b, 1, 1), [1, 2, 1], '8D on 9S');
  assert.deepEqual(K.bestMove(b, WA, 0), [WA, 6, 1], 'the waste 10H on JS');
  assert.deepEqual(K.bestMove(b, 5, 1), [5, 3, 2], 'KD QC to the empty column (off a face-down card)');
  assert.equal(K.bestMove(b, 4, 0), null, 'a K alone at the bottom stays');
  assert.equal(K.bestMove(b, 5, 0), null, 'a face-down card does not move');
  const none = board([[], [], [], [], [], [], []]);
  assert.equal(K.bestMove(none, ST, 0), null, 'empty stock and waste');
});

test('klondike: hint finds a good move, the stock, or says nothing helps', () => {
  let b = board([['AH'], [], [], [], [], [], []]);
  assert.deepEqual(K.hint(b), [0, H + 1, 1]);
  b = board([['5C', '9H'], ['10S'], [], [], [], [], []], [1, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(K.hint(b), [0, 1, 1], 'a move that turns a card over');
  b = board([['10S'], [], [], [], [], [], []], null, { stock: [card('2C'), card('9H'), card('3D')] });
  assert.deepEqual(K.hint(b), K.DRAW, 'the 9H in the stock can play');
  b = board([['10S'], [], [], [], [], [], []], null, { stock: [card('2C'), card('3D')] });
  assert.equal(K.hint(b), null, 'nothing in the stock plays');
  assert.ok(K.stuck(b));
  // Draw 3: only every third card comes up.
  b = board([['10S'], [], [], [], [], [], []], null, { draw: 3, stock: [card('9H'), card('2C'), card('3D')] });
  assert.deepEqual(K.reachable(b), [card('9H')]);
  b = board([['10S'], [], [], [], [], [], []], null, { draw: 3, stock: [card('2C'), card('9H'), card('3D')] });
  assert.equal(K.hint(b), null, 'the 9H is never on top in Draw 3');
});

test('klondike: 100 seeded deals: same code same deal, solver answers replay to a win', () => {
  const seen = new Set();
  for (let s = 0; s < 100; s++) {
    const d = K.fromCode(K.formatCode(s));
    assert.ok(d && d.answer, `deal ${s}`);
    assert.ok(K.replay(d, d.answer, 1).won, `${d.code}: the solver's answer wins`);
    seen.add(JSON.stringify(d.cols));
    if (s < 10) {
      const again = K.fromCode(d.code, d.tries);
      assert.deepEqual([again.cols, again.stock], [d.cols, d.stock], 'a save rebuilds the same deal without solving');
    }
  }
  assert.equal(seen.size, 100, 'different codes, different deals');
});

test('klondike: a deal the solver cannot finish is skipped for the next shuffle', () => {
  let s = 0, d;
  while ((d = K.fromCode(K.formatCode(s))).tries === 1) s++;
  const rng = K.mulberry32((s * 2246822519 + 29) >>> 0);
  const first = K.dealCols(K.shuffle(rng));
  for (let k = 2; k < d.tries; k++) K.shuffle(rng);
  const used = K.dealCols(K.shuffle(rng));
  assert.equal(K.solve(K.fresh(first, 1)), null, 'the first shuffle is given up on');
  assert.deepEqual(d.cols, used.cols);
});

test('klondike: codes and the daily', () => {
  assert.equal(K.parseCode('K-01234').code, 'K-01234');
  assert.equal(K.parseCode('1234').code, 'K-01234');
  assert.equal(K.parseCode('#7').code, 'K-00007');
  assert.equal(K.parseCode('k 99999').seed, 99999);
  assert.equal(K.parseCode('K-123456'), null);
  assert.equal(K.parseCode('S-00001'), null, 'a FreeCell code is not a Klondike code');
  assert.equal(K.parseCode(null), null);
  assert.match(K.randomCode(() => 0.5), /^K-50000$/);
  const d1 = new Date(2026, 11, 8, 7), d1b = new Date(2026, 11, 8, 23), d2 = new Date(2026, 11, 9, 7);
  assert.equal(K.dailyCode(d1), K.dailyCode(d1b));
  assert.notEqual(K.dailyCode(d1), K.dailyCode(d2));
});

test('klondike: save and load: the board comes back from the code, the mode and the moves', () => {
  const d = K.fromCode('K-00001'), moves = d.answer.slice(0, 12);
  const saved = JSON.parse(JSON.stringify({ code: d.code, tries: d.tries, draw: 1, moves }));
  const again = K.fromCode(saved.code, saved.tries), r = K.replay(again, saved.moves, saved.draw);
  assert.equal(r.ok, 12);
  assert.deepEqual(r.board, K.replay(d, moves, 1).board);
  const bad = K.replay(again, [moves[0], [0, 0, 1], 'junk', moves[1]], 1);
  assert.equal(bad.ok, 1, 'a bad move stops the replay');
  assert.equal(K.replay(again, null, 1).ok, 0);
  // Draw 3 on the same deal: three cards come up.
  const r3 = K.replay(again, [K.DRAW], 3);
  assert.equal(r3.board.waste.length, 3);
  const all = K.replay(again, d.answer, 1);
  assert.ok(all.won && all.board.home.every((h) => h === 13) && all.board.score > 0, 'a win: every suit home to K, a score');
});

// Speed: the work a deal takes (Klondike.WORK: boards the solver takes off its heap plus moves tried) is the same on
// every run, so it is checked first and never depends on how busy the machine is. The budget is the p90 work of these
// 60 deals at v1.205.1 plus 25%. Wall time is still checked (p90 under 600 ms) on a quiet machine; when the 1-minute
// load average is over a quarter of the cores, the wall limit widens to 3000 ms. It read about 260-310 ms alone.
test('klondike: a new deal is quick to make on a phone (p90 work; wall time when the machine is quiet)', () => {
  const os = require('node:os'), busy = os.loadavg()[0] > os.cpus().length / 4, wallMax = busy ? 3000 : 600;
  const times = [], work = [];
  for (let s = 0; s < 60; s++) {
    const t0 = process.hrtime.bigint(), u = K.WORK.u;
    K.fromCode(K.formatCode(5000 + s));
    work.push(K.WORK.u - u); times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  times.sort((x, y) => x - y); work.sort((x, y) => x - y);
  assert.ok(work[54] <= 102160, `p90 work ${work[54]} (budget 102160)`);
  assert.ok(times[54] < wallMax, `p90 ${times[54].toFixed(0)} ms (limit ${wallMax} ms${busy ? ', machine busy' : ''})`);
});
