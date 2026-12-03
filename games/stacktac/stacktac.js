// Stack Tac Toe rules, no DOM. Two players on one device.
// Board: n x n squares (3, or 4 in the Big variant), index = row * n + col.
// Each square holds a stack, bottom first: [{ p: 1|2, s: 0|1|2 }] (s: 0 small, 1 medium, 2 large).
// Only the top piece of a stack shows and counts. Each player has 3 sizes x `count` pieces
// (count 2 on 3x3, 3 on 4x4). Win: n in a row (row, column or diagonal) of your visible tops.
//
// A move is { f, t, s }: f = -1 places a piece of size s from the reserve, else f is the
// square the mover's top piece leaves. t is the target: empty, or topped by a SMALLER piece
// of either player. A board piece cannot go back to the square it left.
//
// Reveal rule (chosen and documented): the result is read from the board after the whole move.
//   1. If the OPPONENT has a line, the opponent wins, even if the mover also made one. So lifting
//      a piece that reveals an opponent line loses, unless the same piece lands on that line
//      and breaks it.
//   2. Otherwise, if the mover has a line, the mover wins.
// Draw: the same position (stacks + player to move) for the 3rd time, or the player to move has
// no legal move. State is plain JSON (saved by the UI, used by the tests).
(function (root) {
  'use strict';
  var SIZE = ['small', 'medium', 'large'];

  function create(opt) {
    opt = opt || {};
    var n = opt.n === 4 ? 4 : 3, count = n === 4 ? 3 : 2, board = [];
    for (var i = 0; i < n * n; i++) board.push([]);
    var st = { n: n, count: count, board: board, reserve: { 1: [count, count, count], 2: [count, count, count] },
      turn: 1, moves: [], result: null, seen: {} };
    st.seen[key(st)] = 1;
    return st;
  }
  function other(p) { return p === 1 ? 2 : 1; }
  function top(st, i) { var s = st.board[i]; return s.length ? s[s.length - 1] : null; }
  // Position key: every stack bottom-up, then who moves. Reserves follow from the board.
  function key(st) {
    return st.board.map(function (s) { return s.map(function (x) { return x.p + '' + x.s; }).join(''); }).join('/') + ':' + st.turn;
  }
  function fits(st, t, s) { var tp = top(st, t); return !tp || tp.s < s; }

  // Squares a piece can go to: from the reserve (f = -1, size s) or from square f.
  function targets(st, f, s) {
    if (st.result) return [];
    if (f >= 0) {
      var tp = top(st, f);
      if (!tp || tp.p !== st.turn) return [];
      s = tp.s;
    } else if (!(st.reserve[st.turn][s] > 0)) return [];
    var out = [];
    for (var t = 0; t < st.board.length; t++) if (t !== f && fits(st, t, s)) out.push(t);
    return out;
  }
  function allMoves(st) {
    var out = [], i, s;
    for (s = 0; s < 3; s++) targets(st, -1, s).forEach(function (t) { out.push({ f: -1, t: t, s: s }); });
    for (i = 0; i < st.board.length; i++) {
      var tp = top(st, i);
      if (tp && tp.p === st.turn) targets(st, i).forEach(function (t) { out.push({ f: i, t: t, s: tp.s }); });
    }
    return out;
  }
  function lines(n) {
    var L = [], r, c, a, b;
    for (r = 0; r < n; r++) { a = []; b = []; for (c = 0; c < n; c++) { a.push(r * n + c); b.push(c * n + r); } L.push(a, b); }
    a = []; b = [];
    for (r = 0; r < n; r++) { a.push(r * n + r); b.push(r * n + n - 1 - r); }
    L.push(a, b);
    return L;
  }
  // Every line made of player p's visible tops.
  function linesOf(st, p) {
    return lines(st.n).filter(function (l) {
      return l.every(function (i) { var tp = top(st, i); return tp && tp.p === p; });
    });
  }

  // Make a move. Returns the move record, or null if it is not legal.
  function move(st, f, t, s) {
    if (st.result) return null;
    if (f >= 0) { var tp = top(st, f); if (!tp || tp.p !== st.turn) return null; s = tp.s; }
    if (targets(st, f, s).indexOf(t) < 0) return null;
    var me = st.turn, piece, m = { f: f, t: t, s: s, p: me };
    if (f >= 0) piece = st.board[f].pop();
    else { st.reserve[me][s]--; piece = { p: me, s: s }; }
    m.u = top(st, t);  // what it covers (for the UI)
    st.board[t].push(piece);
    st.moves.push(m);
    st.turn = other(me);
    var theirs = linesOf(st, other(me)), mine = linesOf(st, me);
    if (theirs.length) st.result = { winner: other(me), reason: mine.length ? 'both' : 'reveal', line: theirs[0] };
    else if (mine.length) st.result = { winner: me, reason: 'line', line: mine[0] };
    else {
      var k = key(st);
      st.seen[k] = (st.seen[k] || 0) + 1;
      if (st.seen[k] >= 3) st.result = { winner: 0, reason: 'repetition' };
      else if (!allMoves(st).length) st.result = { winner: 0, reason: 'stuck' };
    }
    return m;
  }
  function replay(list, opt) {
    var st = create(opt);
    for (var i = 0; i < list.length; i++) {
      var x = list[i];
      if (!move(st, x[0], x[1], x[2])) break;
    }
    return st;
  }
  function encode(st) { return st.moves.map(function (m) { return [m.f, m.t, m.s]; }); }
  // Undo the last move: replay all but it (games are short).
  function undo(st) {
    if (!st.moves.length) return false;
    var list = encode(st).slice(0, -1), r = replay(list, { n: st.n });
    for (var k in r) st[k] = r[k];
    return true;
  }
  function resign(st, p) { if (!st.result) st.result = { winner: other(p), reason: 'resign' }; }

  var StackTac = {
    SIZE: SIZE, create: create, key: key, top: top, other: other, targets: targets, allMoves: allMoves,
    lines: lines, linesOf: linesOf, move: move, replay: replay, encode: encode, undo: undo, resign: resign
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = StackTac;
  else root.StackTac = StackTac;
})(typeof window !== 'undefined' ? window : globalThis);
