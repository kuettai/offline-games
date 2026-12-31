// Reversi rules. Pure logic (no DOM), loaded by the page and by tests/logic-reversi.test.js.
// Board: 64 squares, index = row * 8 + col (row 0 at the top). 0 empty, 1 Black, 2 White. Black moves first.
// A move puts a disc where it traps a straight run of the other side's discs (8 directions) against one of yours;
// the run flips. No move: that side passes. Neither side can move: the game ends; most discs wins.
(function (root) {
  'use strict';
  var R = {};
  var DIRS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
  R.SIZE = 8;
  R.other = function (p) { return 3 - p; };

  R.start = function () {
    var b = [];
    for (var i = 0; i < 64; i++) b.push(0);
    b[27] = b[36] = 2;   // d4, e5 White
    b[28] = b[35] = 1;   // e4, d5 Black
    return b;
  };
  R.create = function () { return { b: R.start(), turn: 1, moves: [], log: [], result: null }; };

  // The discs a disc of p on square i would flip (empty list: not a legal move).
  R.flips = function (b, i, p) {
    var out = [];
    if (i < 0 || i > 63 || b[i]) return out;
    var o = 3 - p, x0 = i % 8, y0 = (i - x0) / 8;
    for (var k = 0; k < 8; k++) {
      var dx = DIRS[k][0], dy = DIRS[k][1], x = x0 + dx, y = y0 + dy, n = 0;
      while (x >= 0 && x < 8 && y >= 0 && y < 8 && b[y * 8 + x] === o) { x += dx; y += dy; n++; }
      if (n && x >= 0 && x < 8 && y >= 0 && y < 8 && b[y * 8 + x] === p) {
        for (var s = 1; s <= n; s++) out.push((y0 + dy * s) * 8 + x0 + dx * s);
      }
    }
    return out;
  };
  R.canPlay = function (b, i, p) {
    if (b[i]) return false;
    var o = 3 - p, x0 = i % 8, y0 = (i - x0) / 8;
    for (var k = 0; k < 8; k++) {
      var dx = DIRS[k][0], dy = DIRS[k][1], x = x0 + dx, y = y0 + dy, n = 0;
      while (x >= 0 && x < 8 && y >= 0 && y < 8 && b[y * 8 + x] === o) { x += dx; y += dy; n++; }
      if (n && x >= 0 && x < 8 && y >= 0 && y < 8 && b[y * 8 + x] === p) return true;
    }
    return false;
  };
  R.movesFor = function (b, p) {
    var m = [];
    for (var i = 0; i < 64; i++) if (!b[i] && R.canPlay(b, i, p)) m.push(i);
    return m;
  };
  R.legal = function (st) { return st.result ? [] : R.movesFor(st.b, st.turn); };
  R.count = function (b) {
    var c = { 1: 0, 2: 0, 0: 0 };
    for (var i = 0; i < 64; i++) c[b[i]]++;
    return c;
  };
  // Put p's disc on i and flip; returns the flipped squares (the board is changed in place).
  R.place = function (b, i, p) {
    var f = R.flips(b, i, p);
    if (!f.length) return f;
    b[i] = p;
    for (var k = 0; k < f.length; k++) b[f[k]] = p;
    return f;
  };

  function settle(st) {
    var c = R.count(st.b);
    st.result = { winner: c[1] > c[2] ? 1 : c[2] > c[1] ? 2 : 0, score: { 1: c[1], 2: c[2] }, reason: 'end' };
  }
  // A move by the side to move. Returns { i, p, flips, pass } (pass: the side that now has no move and is skipped,
  // or 0) or null when the move is not legal. After it, st.turn is whoever plays next, or st.result is set.
  R.move = function (st, i) {
    if (st.result) return null;
    var p = st.turn, f = R.place(st.b, i, p);
    if (!f.length) return null;
    st.moves.push(i);
    var m = { i: i, p: p, flips: f, pass: 0 };
    var o = 3 - p;
    if (R.movesFor(st.b, o).length) st.turn = o;
    else if (R.movesFor(st.b, p).length) { st.turn = p; m.pass = o; }
    else settle(st);
    st.log.push(m);
    return m;
  };
  R.resign = function (st, p) {
    if (st.result) return;
    var c = R.count(st.b);
    st.result = { winner: 3 - p, score: { 1: c[1], 2: c[2] }, reason: 'resign' };
  };
  // Replay a move list; stops at the first bad move (so the caller can see the list was cut).
  R.replay = function (moves) {
    var st = R.create();
    for (var k = 0; k < moves.length; k++) if (!R.move(st, moves[k])) break;
    return st;
  };
  R.undo = function (st, n) {
    var r = R.replay(st.moves.slice(0, Math.max(0, st.moves.length - (n || 1))));
    st.b = r.b; st.turn = r.turn; st.moves = r.moves; st.log = r.log; st.result = r.result;
    return st;
  };
  // Square names as players write them: a1 top left, h8 bottom right.
  R.name = function (i) { return 'abcdefgh'[i % 8] + (Math.floor(i / 8) + 1); };

  if (typeof module !== 'undefined' && module.exports) module.exports = R;
  else root.Reversi = R;
})(typeof window !== 'undefined' ? window : globalThis);
