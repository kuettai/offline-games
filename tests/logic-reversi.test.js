// Reversi rules and computer (games/reversi/reversi.js, reversi-ai.js): start, legal moves, flips in all 8 directions,
// edges, passes, the end and its count, undo and replay, resign, the computer picks legal moves, and its levels.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const R = require('../games/reversi/reversi.js');
const A = require('../games/reversi/reversi-ai.js');
const Sim = require('../tools/reversi-sim.js');

// A board from 8 strings: B black, W white, anything else empty.
function board(rows) { return rows.join('').split('').map((c) => (c === 'B' ? 1 : c === 'W' ? 2 : 0)); }
const sq = (n) => 'abcdefgh'.indexOf(n[0]) + (Number(n[1]) - 1) * 8;
const sorted = (a) => a.slice().sort((x, y) => x - y);

test('start: 4 discs in the middle, Black first with 4 moves', () => {
  const st = R.create();
  assert.deepStrictEqual(R.count(st.b), { 0: 60, 1: 2, 2: 2 });
  assert.strictEqual(st.b[sq('d4')], 2); assert.strictEqual(st.b[sq('e5')], 2);
  assert.strictEqual(st.b[sq('e4')], 1); assert.strictEqual(st.b[sq('d5')], 1);
  assert.strictEqual(st.turn, 1);
  assert.deepStrictEqual(sorted(R.legal(st)), sorted(['d3', 'c4', 'f5', 'e6'].map(sq)));
});

test('flips: a disc traps lines in all 8 directions at once', () => {
  const b = board([
    '........',
    '.B.B.B..',
    '..WWW...',
    '.BWxWB..',
    '..WWW...',
    '.B.B.B..',
    '........',
    '........']);
  const at = sq('d4');
  const f = R.flips(b, at, 1);
  assert.deepStrictEqual(sorted(f), sorted(['c3', 'd3', 'e3', 'c4', 'e4', 'c5', 'd5', 'e5'].map(sq)));
  assert.ok(R.canPlay(b, at, 1));
  assert.deepStrictEqual(R.flips(b, at, 2), [], 'White has nothing to trap there');
  const c = b.slice(); R.place(c, at, 1);
  assert.strictEqual(R.count(c)[2], 0);
});

test('flips: each direction on its own, long runs, and no flip past a gap or the edge', () => {
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
  for (const [dx, dy] of dirs) {
    const b = new Array(64).fill(0), x0 = 3, y0 = 3;
    b[(y0 + dy) * 8 + x0 + dx] = 2; b[(y0 + 2 * dy) * 8 + x0 + 2 * dx] = 1;
    assert.deepStrictEqual(R.flips(b, y0 * 8 + x0, 1), [(y0 + dy) * 8 + x0 + dx], 'dir ' + dx + ',' + dy);
  }
  const run = board(['BWWWWWW.', '........', '........', '........', '........', '........', '........', '........']);
  assert.strictEqual(R.flips(run, sq('h1'), 1).length, 6, 'a run of six');
  const gap = board(['BW.W....', '........', '........', '........', '........', '........', '........', '........']);
  assert.deepStrictEqual(R.flips(gap, sq('e1'), 1), [], 'a gap breaks the line');
  const edge = board(['WWWW....', '........', '........', '........', '........', '........', '........', '........']);
  assert.deepStrictEqual(R.flips(edge, sq('e1'), 1), [], 'no disc of yours at the far end (edge)');
  const wrap = board(['.......W', 'B.......', '........', '........', '........', '........', '........', '........']);
  assert.deepStrictEqual(R.flips(wrap, sq('g1'), 1), [], 'lines never wrap round the edge');
  assert.deepStrictEqual(R.flips(run, sq('a1'), 2), [], 'a taken square');
});

test('move: flips, the turn passes, a bad move is refused', () => {
  const st = R.create();
  assert.strictEqual(R.move(st, sq('a1')), null);
  const m = R.move(st, sq('d3'));
  assert.deepStrictEqual(m.flips, [sq('d4')]);
  assert.strictEqual(m.pass, 0);
  assert.strictEqual(st.turn, 2);
  assert.deepStrictEqual(R.count(st.b), { 0: 59, 1: 4, 2: 1 });
});

test('pass: a side with no move is skipped and the other plays again', () => {
  // Random games until a move leaves the other side with no move while the mover still has one.
  let seen = 0;
  for (let seed = 1; seed < 400 && seen < 5; seed++) {
    const rnd = Sim.rng(seed), st = R.create();
    while (!st.result) {
      const ms = R.legal(st), m = R.move(st, ms[Math.floor(rnd() * ms.length)]);
      if (m.pass) {
        seen++;
        assert.strictEqual(m.pass, 3 - m.p, 'the other side passes');
        assert.strictEqual(st.turn, m.p, 'the mover plays again');
        assert.strictEqual(st.result, null);
        assert.deepStrictEqual(R.movesFor(st.b, m.pass), []);
        assert.ok(R.movesFor(st.b, m.p).length > 0);
        break;
      }
    }
  }
  assert.ok(seen >= 5, 'passes found: ' + seen);
});

test('end: a full board; a board where neither side can move; the count decides', () => {
  const st = R.create();
  st.b = board([
    'BBBBBBBB', 'BBBBBBBB', 'BBBBBBBB', 'BBBBBBBB',
    'WWWWWWWW', 'WWWWWWWW', 'WWWWWWWW', 'WWWWWWW.']);
  st.turn = 1;
  const m = R.move(st, sq('h8'));   // traps h7..h5 (up to h4) and g7..e5 (up to d4)
  assert.deepStrictEqual(sorted(m.flips), sorted(['h5', 'h6', 'h7', 'e5', 'f6', 'g7'].map(sq)));
  assert.ok(st.result, 'full board: over');
  assert.deepStrictEqual(st.result, { winner: 1, score: { 1: 39, 2: 25 }, reason: 'end' });
  // Not full, but White has no discs left: over at once.
  const st2 = R.create();
  st2.b = board(['BW......', '........', '........', '........', '........', '........', '........', '........']);
  st2.turn = 1;
  R.move(st2, sq('c1'));
  assert.deepStrictEqual(st2.result, { winner: 1, score: { 1: 3, 2: 0 }, reason: 'end' });
  // A draw: Black c1 makes 3 black discs on row 1; 3 white on row 8; neither side can move.
  const st3 = R.create();
  st3.b = board(['BW......', '........', '........', '........', '........', '........', '........', 'WWW.....']);
  st3.turn = 1;
  R.move(st3, sq('c1'));
  assert.deepStrictEqual(st3.result, { winner: 0, score: { 1: 3, 2: 3 }, reason: 'end' });
});

test('a whole game between two random players ends with a counted result; replay and undo agree', () => {
  const rnd = Sim.rng(7);
  for (let g = 0; g < 30; g++) {
    const st = R.create();
    let guard = 0;
    while (!st.result && guard++ < 70) {
      const ms = R.legal(st);
      assert.ok(ms.length, 'the side to move always has a move');
      R.move(st, ms[Math.floor(rnd() * ms.length)]);
    }
    assert.ok(st.result);
    const c = R.count(st.b);
    assert.deepStrictEqual([st.result.score[1], st.result.score[2]], [c[1], c[2]]);
    assert.strictEqual(st.result.winner, c[1] > c[2] ? 1 : c[2] > c[1] ? 2 : 0);
    assert.deepStrictEqual(R.movesFor(st.b, 1).concat(R.movesFor(st.b, 2)), []);
    const re = R.replay(st.moves);
    assert.deepStrictEqual(re.b, st.b);
    assert.deepStrictEqual(re.result, st.result);
    const n = st.moves.length;
    R.undo(st, 3);
    assert.strictEqual(st.moves.length, n - 3);
    assert.strictEqual(st.result, null);
    assert.deepStrictEqual(st.b, R.replay(st.moves).b);
  }
});

test('replay stops at a bad move; resign gives the other side the win', () => {
  const st = R.replay([sq('d3'), sq('a1'), sq('c3')]);
  assert.strictEqual(st.moves.length, 1);
  R.resign(st, 2);
  assert.strictEqual(st.result.winner, 1);
  assert.strictEqual(st.result.reason, 'resign');
  assert.strictEqual(R.move(st, sq('c3')), null, 'no moves after the end');
  assert.strictEqual(R.name(0), 'a1'); assert.strictEqual(R.name(63), 'h8');
});

test('the computer: every level picks a legal move, all game long, both colours', () => {
  const rnd = Sim.rng(3);
  for (const level of ['easy', 'medium', 'hard']) {
    const st = R.create();
    while (!st.result) {
      const i = A.pick(st.b, st.turn, level, rnd);
      assert.ok(R.legal(st).includes(i), level + ' picked ' + i);
      R.move(st, i);
    }
  }
  assert.strictEqual(A.pick(board(['B.......', '........', '........', '........', '........', '........', '........', '.......W']), 1, 'hard'), -1);
});

test('the computer: Medium and Hard take a free corner', () => {
  // Black can take a1 (traps b2 against c3) or play elsewhere.
  const b = board([
    '........',
    '.W......',
    '..B.....',
    '...BW...',
    '...WB...',
    '........',
    '........',
    '........']);
  assert.ok(R.canPlay(b, sq('a1'), 1));
  assert.strictEqual(A.pick(b, 1, 'hard'), sq('a1'));
  let n = 0;
  for (let s = 1; s <= 20; s++) if (A.pick(b, 1, 'medium', Sim.rng(s)) === sq('a1')) n++;
  assert.ok(n >= 18, 'medium takes the corner ' + n + '/20');
});

test('levels: Easy beats random, a casual human-like bot beats Easy, Medium beats Easy, Hard beats Medium', () => {
  const er = Sim.match('easy', 'random', 200, 11);
  const he = Sim.match('human', 'easy', 200, 12);
  const me = Sim.match('medium', 'easy', 30, 13);
  const hm = Sim.match('hard', 'medium', 16, 14);
  assert.ok(er.pct >= 55, 'easy vs random ' + er.pct + '%');
  assert.ok(he.pct >= 45, 'a first-time human can beat Easy: ' + he.pct + '%');
  assert.ok(me.pct >= 80, 'medium vs easy ' + me.pct + '%');
  assert.ok(hm.pct >= 70, 'hard vs medium ' + hm.pct + '%');
});
