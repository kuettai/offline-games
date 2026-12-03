// Stack Tac Toe rules. Run: node --test tests/logic-stacktac.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../games/stacktac/stacktac.js');

const S = 0, M = 1, L = 2;
const tops = (st) => st.board.map((s) => (s.length ? s[s.length - 1].p + 'sml'[s[s.length - 1].s] : '.'));

test('stacktac: start position, reserves and 27 opening moves', () => {
  const st = T.create();
  assert.equal(st.n, 3);
  assert.deepEqual(st.reserve, { 1: [2, 2, 2], 2: [2, 2, 2] });
  assert.equal(st.turn, 1);
  assert.equal(T.allMoves(st).length, 27, '3 sizes x 9 empty squares');
  const big = T.create({ n: 4 });
  assert.equal(big.n, 4);
  assert.deepEqual(big.reserve[2], [3, 3, 3]);
  assert.equal(T.lines(4).length, 10);
});

test('stacktac: a piece covers only a strictly smaller piece, of either player', () => {
  const st = T.create();
  assert.ok(T.move(st, -1, 4, M));            // P1 medium centre
  assert.equal(T.move(st, -1, 4, S), null, 'small cannot cover medium');
  assert.equal(T.move(st, -1, 4, M), null, 'same size cannot cover');
  assert.ok(T.move(st, -1, 4, L), 'large covers medium');   // P2
  assert.deepEqual(tops(st)[4], '2l');
  assert.equal(st.board[4].length, 2, 'the covered medium stays under it');
  assert.ok(!T.targets(st, -1, L).includes(4), 'nothing covers a large');
  // P1 covers its own smaller piece too.
  assert.ok(T.move(st, -1, 0, S));
  assert.ok(T.move(st, -1, 1, S));
  assert.ok(T.move(st, -1, 0, M), 'cover own small');
  assert.equal(st.board[0].length, 2);
});

test('stacktac: reserve runs out; only your own top piece moves; not back to the same square', () => {
  const st = T.create();
  T.move(st, -1, 0, S); T.move(st, -1, 8, S);
  T.move(st, -1, 1, S); T.move(st, -1, 7, S);
  assert.equal(st.reserve[1][S], 0);
  assert.deepEqual(T.targets(st, -1, S), [], 'no small left in reserve');
  assert.equal(T.move(st, -1, 2, S), null);
  assert.equal(T.move(st, 8, 2), null, 'cannot move the opponent piece');
  assert.deepEqual(T.targets(st, 0).includes(0), false, 'cannot drop back where it was');
  assert.ok(T.move(st, 0, 2), 'move own small to an empty square');
  assert.equal(st.board[0].length, 0);
  assert.equal(T.move(st, 2, 7), null, 'small cannot cover small');
});

test('stacktac: moving a piece reveals what was under it', () => {
  const st = T.create();
  T.move(st, -1, 4, S);       // P1 small
  T.move(st, -1, 4, L);       // P2 large covers it
  assert.equal(tops(st)[4], '2l');
  T.move(st, -1, 0, S);       // P1
  T.move(st, 4, 2);           // P2 lifts the large away
  assert.equal(tops(st)[4], '1s', 'P1 small shows again');
  assert.equal(tops(st)[2], '2l');
});

test('stacktac: three in a row of visible tops wins; a covered piece does not count', () => {
  const st = T.create();
  T.move(st, -1, 0, S); T.move(st, -1, 3, S);
  T.move(st, -1, 1, S); T.move(st, -1, 1, M);   // P2 covers 1, so P1 has no row there
  T.move(st, -1, 2, M);
  assert.equal(st.result, null, 'row 0 is not all P1 tops');
  T.move(st, -1, 5, M);
  T.move(st, -1, 4, L); T.move(st, -1, 8, L);
  T.move(st, -1, 1, L);                         // P1 large covers the P2 medium: row 0 is P1
  assert.deepEqual(st.result, { winner: 1, reason: 'line', line: [0, 1, 2] });
  assert.equal(T.move(st, -1, 6, L), null, 'no moves after the end');
  assert.deepEqual(T.allMoves(st), []);
});

test('stacktac: a diagonal and a column win; 4 in a row on the big board', () => {
  let st = T.replay([[-1, 0, 0], [-1, 1, 0], [-1, 4, 1], [-1, 2, 1], [-1, 8, 2]]);
  assert.equal(st.result.winner, 1);
  assert.deepEqual(st.result.line, [0, 4, 8]);
  st = T.replay([[-1, 0, 0], [-1, 1, 0], [-1, 4, 0], [-1, 2, 0], [-1, 8, 1]], { n: 4 });
  assert.equal(st.result, null, '3 in a row is not enough on 4x4');
});

test('stacktac: lifting a piece that reveals an opponent line loses', () => {
  // P2 small on 2 is covered by a P1 medium; P2 also holds 0 and 1.
  const k = T.replay([
    [-1, 4, S], [-1, 2, S],   // P1 small 4, P2 small 2
    [-1, 2, M], [-1, 0, S],   // P1 medium covers 2, P2 small 0
    [-1, 8, S], [-1, 1, M],   // P1 small 8, P2 medium 1: top row P2 P2 P1, no line
  ]);
  assert.equal(k.result, null);
  assert.ok(T.move(k, 2, 5), 'P1 lifts the medium to 5');
  assert.deepEqual(k.result, { winner: 2, reason: 'reveal', line: [0, 1, 2] }, 'the lift revealed P2 row 0-1-2');
});

test('stacktac: a lift that reveals a line is safe if the same piece lands on that line', () => {
  const k = T.replay([
    [-1, 4, S], [-1, 2, S],
    [-1, 2, L], [-1, 0, S],   // P1 large covers P2 small on 2
    [-1, 8, S], [-1, 1, M],   // top row: P2, P2, P1
  ]);
  assert.equal(k.result, null);
  assert.ok(T.move(k, 2, 1), 'P1 large lifts from 2 and covers P2 medium on 1');
  assert.equal(k.result, null, 'the revealed row 0-1-2 is broken at 1');
  assert.equal(tops(k).join(','), '2s,1l,2s,.,1s,.,.,.,1s');
});

test('stacktac: a move that makes lines for both players: the opponent wins', () => {
  const b = T.replay([
    [-1, 0, S], [-1, 4, S],   // P1 0, P2 small 4
    [-1, 4, L], [-1, 1, S],   // P1 large covers 4, P2 1
    [-1, 3, S], [-1, 7, M],   // P1 3, P2 7: column 1-4-7 waits under the large
    [-1, 2, M], [-1, 6, M],   // P1 2, P2 6
  ]);
  assert.equal(b.result, null);
  assert.ok(T.move(b, 4, 6), 'large lifts from 4 and covers 6: P1 column 0-3-6, and P2 column 1-4-7 shows');
  assert.equal(T.linesOf(b, 1).length, 1);
  assert.deepEqual(b.result, { winner: 2, reason: 'both', line: [1, 4, 7] });
});

test('stacktac: same position three times is a draw', () => {
  const st = T.replay([[-1, 0, L], [-1, 8, L]]);
  for (let i = 0; i < 4 && !st.result; i++) {
    T.move(st, 0, 1); if (st.result) break;
    T.move(st, 8, 7); if (st.result) break;
    T.move(st, 1, 0); if (st.result) break;
    T.move(st, 7, 8);
  }
  assert.deepEqual(st.result, { winner: 0, reason: 'repetition' });
  assert.equal(st.moves.length, 10, 'start position seen at moves 2, 6 and 10');
});

test('stacktac: undo replays to the move before; resign; replay of a bad list stops', () => {
  const st = T.replay([[-1, 4, M], [-1, 4, L], [-1, 0, S]]);
  assert.ok(T.undo(st));
  assert.equal(st.moves.length, 2);
  assert.equal(st.turn, 1);
  assert.equal(st.reserve[1][S], 2);
  assert.ok(T.undo(st) && T.undo(st));
  assert.equal(T.undo(st), false);
  assert.deepEqual(st.board.every((s) => !s.length), true);
  T.resign(st, 1);
  assert.deepEqual(st.result, { winner: 2, reason: 'resign' });
  const bad = T.replay([[-1, 4, L], [-1, 4, S], [-1, 0, S]]);
  assert.equal(bad.moves.length, 1, 'stops at the first illegal move');
  assert.deepEqual(T.encode(T.replay([[-1, 4, M], [4, 0, 1]])), [[-1, 4, 1]], 'P2 cannot move a P1 piece');
});
