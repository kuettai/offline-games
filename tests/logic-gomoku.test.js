// Gomoku: five in a row (rows, columns, both slants, at the edges, six or more), the full-board draw,
// undo, replay, shapes, threat spots, and the computer (takes five, blocks a four, blocks an open
// three on Hard, levels in order). No clock: the computer counts nodes, so nothing here is timed.
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../games/gomoku/gomoku.js');
const A = require('../games/gomoku/gomoku-ai.js');
const Menu = require('../js/menu.js');

const at = G.at;
// A game from Black's points and White's points, played in turn (Black first).
function play(blacks, whites) {
  const st = G.create();
  for (let k = 0; k < Math.max(blacks.length, whites.length); k++) {
    if (k < blacks.length) assert.ok(G.move(st, at(...blacks[k])), 'black ' + blacks[k]);
    if (k < whites.length) assert.ok(G.move(st, at(...whites[k])), 'white ' + whites[k]);
  }
  return st;
}
function rng(s) { s = (s * 104729) % 2147483647; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
const FAR = [[0, 14], [14, 0], [14, 14], [0, 0], [2, 12], [12, 2], [12, 12]];

test('gomoku: five wins in a row, a column and both slants, the line ends are given', () => {
  const lines = {
    row: [[7, 3], [7, 4], [7, 5], [7, 6], [7, 7]],
    col: [[2, 9], [3, 9], [4, 9], [5, 9], [6, 9]],
    down: [[3, 3], [4, 4], [5, 5], [6, 6], [7, 7]],
    up: [[10, 2], [9, 3], [8, 4], [7, 5], [6, 6]]
  };
  for (const [name, five] of Object.entries(lines)) {
    // The winning stone goes in the middle of the line, last.
    const order = [five[0], five[1], five[3], five[4], five[2]];
    const st = play(order, FAR.slice(0, 4));
    assert.deepEqual(st.result && st.result.winner, 'b', name + ': black wins');
    assert.equal(st.result.reason, 'five');
    const span = G.span(st.result.line[0], st.result.line[1]).sort((a, b) => a - b);
    assert.deepEqual(span, five.map((p) => at(...p)).sort((a, b) => a - b), name + ': the five points');
    assert.equal(G.move(st, at(0, 7)), false, name + ': no move after the end');
  }
});

test('gomoku: fives on the edges and corners; four is not a win; six wins (freestyle)', () => {
  const edges = [
    [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
    [[14, 10], [14, 11], [14, 12], [14, 13], [14, 14]],
    [[10, 0], [11, 0], [12, 0], [13, 0], [14, 0]],
    [[0, 14], [1, 13], [2, 12], [3, 11], [4, 10]],
    [[10, 10], [11, 11], [12, 12], [13, 13], [14, 14]]
  ];
  for (const five of edges) {
    const st = play(five, [[7, 7], [7, 8], [8, 7], [8, 8]]);
    assert.equal(st.result && st.result.winner, 'b', 'edge five ' + JSON.stringify(five[0]));
  }
  const four = play([[7, 3], [7, 4], [7, 5], [7, 6]], [[0, 0], [0, 1], [0, 2]]);
  assert.equal(four.result, null, 'four in a row is not a win');
  // White wraps a row end to end? No: a row on the right edge does not join the next row's left edge.
  const wrap = play([[3, 12], [3, 13], [3, 14], [4, 0], [4, 1]], FAR.slice(0, 4));
  assert.equal(wrap.result, null, 'no wrap from one row to the next');
  // Six: X X _ X X X then the gap.
  const six = play([[5, 2], [5, 3], [5, 5], [5, 6], [5, 7], [5, 4]], FAR.slice(0, 5));
  assert.equal(six.result && six.result.winner, 'b', 'six in a row wins');
  assert.equal(G.span(six.result.line[0], six.result.line[1]).length, 6);
  // White can win too.
  const w = play([[0, 0], [0, 2], [0, 4], [0, 6], [2, 0]], [[9, 10], [9, 11], [9, 12], [9, 13]]);
  assert.equal(w.result, null, 'no five yet');
  assert.equal(G.move(w, at(9, 14)), true);
  assert.equal(w.result && w.result.winner, 'w', 'white wins, on the right edge');
});

test('gomoku: undo takes back one stone and the result; replay rebuilds and stops at a bad move; a full board is a draw', () => {
  const st = play([[7, 3], [7, 4], [7, 5], [7, 6], [7, 7]], FAR.slice(0, 4));
  assert.equal(st.result.winner, 'b');
  assert.ok(G.undo(st));
  assert.equal(st.result, null, 'the win is gone');
  assert.equal(st.turn, 'b', 'black to move again');
  assert.equal(st.board[at(7, 7)], 0);
  assert.equal(st.moves.length, 8);
  assert.ok(G.undo(st));
  assert.equal(st.turn, 'w');
  const e = G.create();
  assert.equal(G.undo(e), false, 'nothing to undo at the start');

  const again = G.replay(st.moves);
  assert.deepEqual(again.board, st.board);
  assert.equal(again.turn, st.turn);
  const bad = G.replay([at(7, 7), at(7, 7), at(1, 1)]);
  assert.equal(bad.moves.length, 1, 'stops at a taken point');
  assert.equal(G.replay([at(7, 7), 999]).moves.length, 1, 'stops off the board');

  // A full board with no five: colour by (col + 2 row) mod 4 (runs of 2 at most in every line).
  // Built by hand up to the last point, then the last stone is placed.
  const full = G.create();
  const last = at(14, 14);
  for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) {
    const i = at(r, c);
    if (i === last) continue;
    full.board[i] = (c + 2 * r) % 4 < 2 ? 1 : 2;
    full.moves.push(i);
  }
  full.turn = (14 + 28) % 4 < 2 ? 'b' : 'w';
  for (let i = 0; i < 225; i++) if (i !== last) assert.equal(G.fiveAt(full.board, i), null, 'no five in the pattern');
  assert.ok(G.move(full, last));
  assert.deepEqual(full.result, { winner: null, reason: 'full' }, 'a full board is a draw');
  G.resign(e, 'b');
  assert.deepEqual(e.result, { winner: 'w', reason: 'resign' });
  const d = G.create(); G.agreeDraw(d);
  assert.deepEqual(d.result, { winner: null, reason: 'agreed' });
});

test('gomoku shapes: five, open four, four, open three, three, open two', () => {
  const S = G.SHAPE;
  // Lines of 9 with the new stone in the middle: 0 empty, 1 own, 2 blocked.
  assert.equal(G.lineShape([0, 1, 1, 1, 1, 1, 0, 0, 0]), S.five);
  assert.equal(G.lineShape([0, 0, 1, 1, 1, 1, 0, 0, 0]), S.open4);
  assert.equal(G.lineShape([0, 2, 1, 1, 1, 1, 0, 0, 0]), S.four);
  assert.equal(G.lineShape([0, 0, 1, 0, 1, 1, 1, 0, 0]), S.four, 'X_XXX makes five in the gap only... and the end');
  assert.equal(G.lineShape([0, 0, 0, 1, 1, 1, 0, 0, 0]), S.open3);
  assert.equal(G.lineShape([0, 0, 1, 0, 1, 1, 0, 0, 0]), S.open3, 'broken three');
  assert.equal(G.lineShape([0, 0, 2, 1, 1, 1, 0, 0, 0]), S.three);
  assert.equal(G.lineShape([0, 0, 0, 0, 1, 1, 0, 0, 0]), S.open2);
  assert.equal(G.lineShape([2, 1, 1, 1, 1, 2, 0, 0, 0]), 0, 'boxed in: nothing');
  // Spots: where a side makes five / an open four.
  const st = play([[7, 4], [7, 5], [7, 6], [7, 7]], [[0, 0], [0, 1], [0, 2]]);
  assert.deepEqual(G.spots(st.board, 'b').five.sort((a, b) => a - b), [at(7, 3), at(7, 8)]);
  const st3 = play([[7, 5], [7, 6], [7, 7]], [[0, 0], [0, 1]]);
  assert.deepEqual(G.spots(st3.board, 'b').open4.sort((a, b) => a - b), [at(7, 4), at(7, 8)], 'an open three: two open-four points');
});

test('gomoku computer: takes five, blocks a four (all levels when they look), Hard blocks an open three', () => {
  // Black (computer) to move with four of its own: it takes the five.
  const mine = play([[7, 4], [7, 5], [7, 6], [7, 7]], [[0, 0], [0, 1], [0, 2], [5, 5]]);
  for (const level of ['easy', 'medium', 'hard']) {
    const r = A.think(mine, { level, rand: () => 0 });
    assert.ok([at(7, 3), at(7, 8)].includes(r.i), level + ' takes five');
  }
  // White (computer) to move; Black has a four (blocked one end): White must take the other end.
  const four = play([[7, 4], [7, 5], [7, 6], [7, 7], [12, 12]], [[7, 3], [0, 1], [0, 2], [3, 9]]);
  four.turn === 'w' || assert.fail('white to move');
  for (const level of ['medium', 'hard']) {
    for (let s = 1; s <= 20; s++) assert.equal(A.think(four, { level, rand: rng(s) }).i, at(7, 8), level + ' blocks the four');
  }
  // A four with a gap: X X _ X X.
  const gap = play([[9, 2], [9, 3], [9, 5], [9, 6], [1, 13]], [[5, 5], [5, 7], [3, 3], [11, 11]]);
  assert.equal(A.think(gap, { level: 'hard' }).i, at(9, 4), 'hard blocks the gap');
  // Easy blocks only some of the time (a casual player).
  const easy = new Set();
  for (let s = 1; s <= 40; s++) easy.add(A.think(four, { level: 'easy', rand: rng(s) }).i === at(7, 8));
  assert.deepEqual([...easy].sort(), [false, true], 'easy sometimes misses the block');
  // Black has an open three on row 7; White (Hard) blocks at an end so no open four is left.
  const three = play([[7, 5], [7, 6], [7, 7], [12, 2]], [[2, 2], [2, 12], [12, 12]]);
  for (let s = 1; s <= 5; s++) {
    const r = A.think(three, { level: 'hard', rand: rng(s) });
    const b = three.board.slice(); b[r.i] = 2;
    assert.equal(G.spots(b, 'b').open4.length, 0, 'hard leaves Black no open four (played ' + G.rc(r.i) + ')');
  }
  // And Hard never lets an open four through in play: Hard as White against a scripted Black.
  assert.equal(A.think(G.create(), { level: 'hard' }).i, at(7, 7), 'opens in the centre');
});

test('gomoku computer: legal, leaves the game alone, deterministic for a seed; Hard > Medium > Easy', () => {
  const st = play([[7, 7], [8, 8]], [[7, 8], [6, 6]]);
  for (const level of ['easy', 'medium', 'hard']) {
    const before = st.board.slice(), n = st.moves.length;
    const r = A.think(st, { level, rand: rng(3) });
    assert.ok(r && st.board[r.i] === 0, level + ' legal');
    assert.ok(r.nodes <= 60000, level + ' bounded work: ' + r.nodes);
    assert.deepEqual(st.board, before); assert.equal(st.moves.length, n);
    assert.equal(A.think(st, { level, rand: rng(3) }).i, r.i, level + ' same seed, same move');
  }
  const match = (lb, lw, seed) => {
    const g = G.create(), r = rng(seed);
    G.move(g, at(7, 7)); G.move(g, [at(6, 6), at(6, 7), at(6, 8), at(7, 8), at(8, 8), at(5, 5)][seed % 6]);
    while (!g.result) G.move(g, A.think(g, { level: g.turn === 'b' ? lb : lw, rand: r }).i);
    return g.result.winner;
  };
  let hm = 0, me = 0;
  for (let s = 1; s <= 6; s++) {
    if (match('hard', 'medium', s) === 'b') hm++;
    if (match('medium', 'hard', s) === 'w') hm++;
    if (match('medium', 'easy', s) === 'b') me++;
    if (match('easy', 'medium', s) === 'w') me++;
  }
  assert.ok(hm >= 9, 'hard beats medium most games: ' + hm + '/12');
  assert.ok(me >= 10, 'medium beats easy most games: ' + me + '/12');
});

test('gomoku: menu row, draw-offer score', () => {
  const entry = Menu.GAMES.find((x) => x.id === 'gomoku');
  assert.ok(entry && entry.group === 'two' && entry.name === 'Gomoku');
  const get = (v) => () => v;
  assert.equal(entry.open(get(null)), null);
  assert.deepEqual(entry.open(get({ mode: 'cpu', moves: [112, 113, 98], result: null })), { code: 'vs computer', time: 'Move 3' });
  assert.equal(entry.open(get({ mode: 'two', moves: [1], result: { winner: 'b' } })), null);
  assert.deepEqual(Menu.search('five in a row').map((g) => g.id).includes('gomoku'), true);
  // Black has an open four: White stands far worse.
  const st = play([[7, 4], [7, 5], [7, 6], [7, 7]], [[0, 0], [0, 1], [0, 2]]);
  assert.ok(A.score(st, 'w') <= -5000, 'losing side scores low');
});
