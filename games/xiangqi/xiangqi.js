// Xiangqi (Chinese chess) rules, no DOM. Two players on one device.
// Board: 90 cells, index = row * 9 + col. Row 0 is Black's back rank (top),
// row 9 is Red's (bottom). The river lies between rows 4 and 5.
// A cell holds '' or one FEN letter: upper case = Red, lower case = Black.
//   K general, A advisor, B elephant, N horse, R chariot, C cannon, P soldier.
// State is plain JSON (saved by the UI, used by the tests).
(function (root) {
  'use strict';
  var START = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w';
  var GLYPH = { K: '帥', A: '仕', B: '相', R: '俥', N: '傌', C: '炮', P: '兵',
    k: '將', a: '士', b: '象', r: '車', n: '馬', c: '砲', p: '卒' };
  var NAME = { k: 'general', a: 'advisor', b: 'elephant', n: 'horse', r: 'chariot', c: 'cannon', p: 'soldier' };
  var ORTHO = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  var DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  function side(p) { return p ? (p === p.toUpperCase() ? 'r' : 'b') : null; }
  function other(s) { return s === 'r' ? 'b' : 'r'; }
  function on(r, c) { return r >= 0 && r < 10 && c >= 0 && c < 9; }
  function inPalace(s, r, c) { return c >= 3 && c <= 5 && (s === 'r' ? r >= 7 : r <= 2); }
  function ownHalf(s, r) { return s === 'r' ? r >= 5 : r <= 4; }

  // 'rnbakabnr/9/... w' -> { board, turn }. 'w' or 'r' = Red to move.
  function parse(fen) {
    var parts = fen.trim().split(/\s+/), rows = parts[0].split('/'), board = [];
    if (rows.length !== 10) throw new Error('bad position: need 10 rows');
    rows.forEach(function (row) {
      var n = 0;
      for (var i = 0; i < row.length; i++) {
        var ch = row[i];
        if (/[1-9]/.test(ch)) { for (var k = 0; k < +ch; k++) board.push(''); n += +ch; }
        else if (/[kabnrcp]/i.test(ch)) { board.push(ch); n++; }
        else throw new Error('bad position: ' + ch);
      }
      if (n !== 9) throw new Error('bad position: a row needs 9 cells');
    });
    return { board: board, turn: parts[1] === 'b' ? 'b' : 'r' };
  }
  function key(board, turn) { return board.map(function (p) { return p || '.'; }).join('') + turn; }

  function create(fen) {
    var p = parse(fen || START), st = { board: p.board, turn: p.turn, moves: [], counts: {}, result: null };
    st.counts[key(st.board, st.turn)] = 1;
    return st;
  }

  // Where the piece on `i` could go, ignoring checks.
  function pseudo(board, i) {
    var p = board[i], s = side(p), out = [];
    if (!p) return out;
    var r = Math.floor(i / 9), c = i % 9, t = p.toLowerCase();
    function add(rr, cc) {
      if (!on(rr, cc)) return false;
      var q = board[rr * 9 + cc];
      if (side(q) !== s) out.push(rr * 9 + cc);
      return !q;
    }
    if (t === 'k' || t === 'a') {
      (t === 'k' ? ORTHO : DIAG).forEach(function (d) {
        if (inPalace(s, r + d[0], c + d[1])) add(r + d[0], c + d[1]);
      });
    } else if (t === 'b') {
      DIAG.forEach(function (d) {
        var rr = r + 2 * d[0], cc = c + 2 * d[1];
        // Cannot cross the river; blocked by a piece on the "eye" (the middle point).
        if (on(rr, cc) && ownHalf(s, rr) && !board[(r + d[0]) * 9 + c + d[1]]) add(rr, cc);
      });
    } else if (t === 'n') {
      ORTHO.forEach(function (d) {
        // The "leg": the cell next to the horse in the long direction must be empty.
        if (!on(r + d[0], c + d[1]) || board[(r + d[0]) * 9 + c + d[1]]) return;
        if (d[0]) { add(r + 2 * d[0], c - 1); add(r + 2 * d[0], c + 1); }
        else { add(r - 1, c + 2 * d[1]); add(r + 1, c + 2 * d[1]); }
      });
    } else if (t === 'r' || t === 'c') {
      ORTHO.forEach(function (d) {
        var rr = r + d[0], cc = c + d[1], screen = false;
        for (; on(rr, cc); rr += d[0], cc += d[1]) {
          var q = board[rr * 9 + cc];
          if (t === 'r') { if (!add(rr, cc)) break; continue; }
          // Cannon: moves like a chariot, but captures only by jumping exactly one piece.
          if (!screen) { if (q) screen = true; else out.push(rr * 9 + cc); }
          else if (q) { if (side(q) !== s) out.push(rr * 9 + cc); break; }
        }
      });
    } else if (t === 'p') {
      var f = s === 'r' ? -1 : 1;
      add(r + f, c);
      // Across the river a soldier may also step sideways. Never back.
      if (!ownHalf(s, r)) { add(r, c - 1); add(r, c + 1); }
    }
    return out;
  }

  function general(board, s) { return board.indexOf(s === 'r' ? 'K' : 'k'); }
  function attacked(board, i, by) {
    for (var j = 0; j < 90; j++) if (side(board[j]) === by && pseudo(board, j).indexOf(i) >= 0) return true;
    return false;
  }
  // Flying general: the two generals may not face each other on an open file.
  function generalsFace(board) {
    var a = general(board, 'r'), b = general(board, 'b');
    if (a < 0 || b < 0 || a % 9 !== b % 9) return false;
    for (var j = b + 9; j < a; j += 9) if (board[j]) return false;
    return true;
  }
  function inCheck(board, s) {
    var g = general(board, s);
    return g < 0 || attacked(board, g, other(s)) || generalsFace(board);
  }

  // Legal targets for the piece on `i`: no move may leave its own general in check.
  function legal(board, i) {
    var s = side(board[i]);
    return pseudo(board, i).filter(function (t) {
      var b = board.slice();
      b[t] = b[i]; b[i] = '';
      return !inCheck(b, s);
    });
  }
  function allMoves(board, s) {
    var out = [];
    for (var i = 0; i < 90; i++) if (side(board[i]) === s) legal(board, i).forEach(function (t) { out.push([i, t]); });
    return out;
  }
  function targets(st, i) { return st.result || side(st.board[i]) !== st.turn ? [] : legal(st.board, i); }

  // Plays f -> t. Returns false if illegal, else { captured, check, result }.
  // Results: checkmate or stalemate (no legal move = loss, Asian rules), or a
  // draw when the same position (same side to move) occurs for the third time.
  function move(st, f, t) {
    if (targets(st, f).indexOf(t) < 0) return false;
    var p = st.board[f], x = st.board[t];
    st.board[t] = p; st.board[f] = '';
    st.moves.push({ f: f, t: t, p: p, x: x });
    var mover = st.turn;
    st.turn = other(mover);
    var k = key(st.board, st.turn);
    st.counts[k] = (st.counts[k] || 0) + 1;
    var check = inCheck(st.board, st.turn);
    if (!allMoves(st.board, st.turn).length) st.result = { winner: mover, reason: check ? 'checkmate' : 'stalemate' };
    else if (st.counts[k] >= 3) st.result = { winner: null, reason: 'repetition' };
    return { captured: x, check: check, result: st.result };
  }
  function undo(st) {
    var m = st.moves.pop();
    if (!m) return false;
    var k = key(st.board, st.turn);
    if (--st.counts[k] <= 0) delete st.counts[k];
    st.board[m.f] = m.p; st.board[m.t] = m.x;
    st.turn = side(m.p);
    st.result = null;
    return true;
  }
  function resign(st, s) { if (!st.result) st.result = { winner: other(s), reason: 'resign' }; }
  function agreeDraw(st) { if (!st.result) st.result = { winner: null, reason: 'agreed' }; }

  // Rebuild a game from its move list (saves keep only moves). Stops at the first bad move.
  function replay(list, fen) {
    var st = create(fen);
    (list || []).forEach(function (m) { if (!st.result && Array.isArray(m)) move(st, m[0], m[1]); });
    return st;
  }

  var Xiangqi = {
    START: START, GLYPH: GLYPH, NAME: NAME, parse: parse, key: key, create: create, side: side,
    pseudo: pseudo, legal: legal, targets: targets, allMoves: allMoves, inCheck: inCheck,
    generalsFace: generalsFace, move: move, undo: undo, resign: resign, agreeDraw: agreeDraw, replay: replay
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Xiangqi;
  else root.Xiangqi = Xiangqi;
})(typeof window !== 'undefined' ? window : globalThis);
