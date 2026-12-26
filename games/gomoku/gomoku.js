// Gomoku rules (five in a row, freestyle). Pure logic (no DOM), loaded by the page, the worker and
// tests/logic-gomoku.test.js. 15 x 15 points, index i = row * 15 + col. Board cells: 0 empty,
// 1 black, 2 white. Black moves first. Five or more in a row (row, column, either slant) wins;
// a full board is a draw. Shapes (shape()) are shared by the threat marks and the computer.
(function (root) {
  'use strict';
  var G = {}, N = 15, NN = N * N;
  var DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
  G.N = N;
  G.DIRS = DIRS;
  G.SIDE = { b: 1, w: 2 };
  G.other = function (s) { return s === 'b' ? 'w' : 'b'; };
  G.rc = function (i) { return [Math.floor(i / N), i % N]; };
  G.at = function (r, c) { return r * N + c; };
  G.inside = function (r, c) { return r >= 0 && r < N && c >= 0 && c < N; };

  G.create = function () {
    var b = [];
    for (var i = 0; i < NN; i++) b.push(0);
    return { board: b, turn: 'b', moves: [], result: null };
  };

  // The run of the same colour through i along one direction: [first, last, length].
  function run(board, i, d) {
    var p = G.rc(i), v = board[i], r, c, a = i, z = i, n = 1;
    for (r = p[0] + d[0], c = p[1] + d[1]; G.inside(r, c) && board[r * N + c] === v; r += d[0], c += d[1]) { z = r * N + c; n++; }
    for (r = p[0] - d[0], c = p[1] - d[1]; G.inside(r, c) && board[r * N + c] === v; r -= d[0], c -= d[1]) { a = r * N + c; n++; }
    return [a, z, n];
  }
  // The five (or longer) through stone i, as [first, last], or null.
  G.fiveAt = function (board, i) {
    if (!board[i]) return null;
    for (var k = 0; k < 4; k++) {
      var x = run(board, i, DIRS[k]);
      if (x[2] >= 5) return [x[0], x[1]];
    }
    return null;
  };
  // Every point of a line from a to b (both ends in).
  G.span = function (a, b) {
    var p = G.rc(a), q = G.rc(b), dr = Math.sign(q[0] - p[0]), dc = Math.sign(q[1] - p[1]), out = [a], r = p[0], c = p[1];
    while (r !== q[0] || c !== q[1]) { r += dr; c += dc; out.push(r * N + c); }
    return out;
  };

  // Place a stone for the side to move. Returns false when the game is over or the point is taken.
  G.move = function (st, i) {
    if (st.result || !(i >= 0 && i < NN) || st.board[i]) return false;
    st.board[i] = G.SIDE[st.turn];
    st.moves.push(i);
    var five = G.fiveAt(st.board, i);
    if (five) st.result = { winner: st.turn, reason: 'five', line: five };
    else if (st.moves.length === NN) st.result = { winner: null, reason: 'full' };
    st.turn = G.other(st.turn);
    return true;
  };
  G.undo = function (st) {
    if (!st.moves.length) return false;
    var i = st.moves.pop();
    st.board[i] = 0;
    st.turn = st.moves.length % 2 ? 'w' : 'b';
    st.result = null;
    return true;
  };
  // Rebuild a game from its move list; stops at the first bad move (the caller compares lengths).
  G.replay = function (list) {
    var st = G.create();
    (list || []).every(function (i) { return G.move(st, i); });
    return st;
  };
  G.resign = function (st, side) { if (!st.result) st.result = { winner: G.other(side), reason: 'resign' }; };
  G.agreeDraw = function (st) { if (!st.result) st.result = { winner: null, reason: 'agreed' }; };

  // ---- shapes ----
  // A line of 9 points through a point p (p in the middle, index 4), seen by one side:
  // 0 empty, 1 own stone, 2 blocked (the other side or off the board). p itself counts as own.
  // shape(line) says what placing p makes along that line:
  //   7 five, 6 open four (2+ points then make five), 5 four (1 point makes five),
  //   4 open three (a point then makes an open four), 3 three (a point then makes a four),
  //   2 open two (a point then makes an open three), 1 two (a point then makes a three), 0 nothing.
  var FIVE = 7, OPEN4 = 6, FOUR = 5, OPEN3 = 4, THREE = 3, OPEN2 = 2, TWO = 1;
  G.SHAPE = { five: FIVE, open4: OPEN4, four: FOUR, open3: OPEN3, three: THREE, open2: OPEN2, two: TWO };
  var memo = new Int8Array(19683).fill(-1), P3 = [1, 3, 9, 27, 81, 243, 729, 2187, 6561];
  function runLen(L) {
    var n = 1, k;
    for (k = 5; k < 9 && L[k] === 1; k++) n++;
    for (k = 3; k >= 0 && L[k] === 1; k--) n++;
    return n;
  }
  function fivePoints(L) {
    var n = 0;
    for (var e = 0; e < 9; e++) {
      if (L[e] !== 0) continue;
      L[e] = 1;
      if (runLen(L) >= 5) n++;
      L[e] = 0;
    }
    return n;
  }
  function calc(L) {
    if (runLen(L) >= 5) return FIVE;
    var f = fivePoints(L);
    if (f >= 2) return OPEN4;
    if (f === 1) return FOUR;
    var best = 0;
    for (var e = 0; e < 9 && best < OPEN3; e++) {
      if (L[e] !== 0) continue;
      L[e] = 1;
      var s = runLen(L) >= 5 ? FIVE : fivePoints(L);
      L[e] = 0;
      // s here: FIVE, or the count of five points after the extra stone.
      if (s !== FIVE) best = Math.max(best, s >= 2 ? OPEN3 : s === 1 ? THREE : 0);
    }
    if (best) return best;
    for (e = 0; e < 9 && best < OPEN2; e++) {
      if (L[e] !== 0) continue;
      L[e] = 1;
      var t = shapeOf(L);
      L[e] = 0;
      best = Math.max(best, t === OPEN3 ? OPEN2 : t === THREE ? TWO : 0);
    }
    return best;
  }
  function code(L) { var c = 0; for (var k = 0; k < 9; k++) if (k !== 4) c += L[k] * P3[k]; return c; }
  function shapeOf(L) {
    var c = code(L);
    if (memo[c] < 0) memo[c] = calc(L.slice());
    return memo[c];
  }
  G.lineShape = function (arr) { var L = arr.slice(); L[4] = 1; return shapeOf(L); };

  // The 4 shapes side v (1 or 2) makes by placing on empty point i: [row, col, slant, slant].
  var LINE = [0, 0, 0, 0, 1, 0, 0, 0, 0];
  G.shapes = function (board, i, v) {
    var r0 = Math.floor(i / N), c0 = i % N, out = [0, 0, 0, 0];
    for (var k = 0; k < 4; k++) {
      var dr = DIRS[k][0], dc = DIRS[k][1], cc = 0;
      for (var j = -4; j <= 4; j++) {
        if (!j) continue;
        var r = r0 + dr * j, c = c0 + dc * j, x;
        if (r < 0 || r >= N || c < 0 || c >= N) x = 2;
        else { x = board[r * N + c]; x = x === 0 ? 0 : x === v ? 1 : 2; }
        cc += x * P3[j + 4];
      }
      if (memo[cc] < 0) {
        for (j = 0; j < 9; j++) LINE[j] = j === 4 ? 1 : Math.floor(cc / P3[j]) % 3;
        memo[cc] = calc(LINE.slice());
      }
      out[k] = memo[cc];
    }
    return out;
  };

  // Points next to a stone (within 2), empty, in board order. The centre on an empty board.
  G.near = function (board, dist) {
    var d = dist || 2, out = [], seen = new Uint8Array(NN), any = false;
    for (var i = 0; i < NN; i++) {
      if (!board[i]) continue;
      any = true;
      var r0 = Math.floor(i / N), c0 = i % N;
      for (var r = Math.max(0, r0 - d); r <= Math.min(N - 1, r0 + d); r++) {
        for (var c = Math.max(0, c0 - d); c <= Math.min(N - 1, c0 + d); c++) {
          var j = r * N + c;
          if (!board[j] && !seen[j]) { seen[j] = 1; out.push(j); }
        }
      }
    }
    if (!any) return [G.at(7, 7)];
    return out.sort(function (a, b) { return a - b; });
  };

  // Threat marks: where side s makes five next move (five) and where it makes an open four
  // (open4, a five can then not be stopped). Sorted point lists.
  G.spots = function (board, s) {
    var v = G.SIDE[s], out = { five: [], open4: [] };
    G.near(board, 1).forEach(function (i) {
      if (board[i]) return;
      var sh = G.shapes(board, i, v), m = Math.max.apply(null, sh);
      if (m === FIVE) out.five.push(i);
      else if (m === OPEN4) out.open4.push(i);
    });
    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
  else root.Gomoku = G;
})(typeof window !== 'undefined' ? window : globalThis);
