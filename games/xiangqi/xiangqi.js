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
        // Other books write the horse H and the elephant E.
        else if (/[he]/i.test(ch)) { board.push({ h: 'n', H: 'N', e: 'b', E: 'B' }[ch]); n++; }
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

  // Threat marks (v1.111.0, issue #25). The piece a cannon on f jumps to reach t, or -1.
  function screenOf(board, f, t) {
    if (!board[f] || board[f].toLowerCase() !== 'c') return -1;
    var d = f % 9 === t % 9 ? (t > f ? 9 : -9) : (t > f ? 1 : -1);
    for (var j = f + d; j !== t; j += d) if (board[j]) return j;
    return -1;
  }
  // Pieces of side s (not the general: that is check) the other side can take with a legal
  // move now, sorted by point: { i, by: [{ f, screen, back }], free }. back: after that
  // capture, s can take back on the point. free: some attacker takes it with no take-back.
  function threats(board, s) {
    var o = other(s), out = {};
    for (var j = 0; j < 90; j++) {
      if (side(board[j]) !== o) continue;
      legal(board, j).forEach(function (t) {
        if (side(board[t]) !== s || board[t].toLowerCase() === 'k') return;
        var e = out[t] || (out[t] = { i: t, by: [], free: false });
        var b = board.slice(), back = false;
        b[t] = b[j]; b[j] = '';
        for (var k = 0; k < 90 && !back; k++) if (side(b[k]) === s && legal(b, k).indexOf(t) >= 0) back = true;
        e.by.push({ f: j, screen: screenOf(board, j, t), back: back });
        if (!back) e.free = true;
      });
    }
    return Object.keys(out).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return out[k]; });
  }
  // The pieces that give check to side s's general: [{ f, screen }].
  function checkers(board, s) {
    var g = general(board, s), out = [];
    if (g < 0) return out;
    for (var j = 0; j < 90; j++) {
      if (side(board[j]) === other(s) && pseudo(board, j).indexOf(g) >= 0) out.push({ f: j, screen: screenOf(board, j, g) });
    }
    return out;
  }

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

  // ---- the computer player ----
  // Its own fast board: Int8Array(90), 0 = empty, 1-7 = Red K A B N R C P, +8 = Black.
  // A move is from | to << 7. Alpha-beta with iterative deepening, a table, killers,
  // history, quiescence on captures and piece tables. Same plan as games/chess/chess.js.
  var KK = 1, AA = 2, BB = 3, NN = 4, RR = 5, CC = 6, PP = 7;
  var CODE = { k: KK, a: AA, b: BB, n: NN, r: RR, c: CC, p: PP };
  function code(ch) { return ch ? CODE[ch.toLowerCase()] + (ch === ch.toUpperCase() ? 0 : 8) : 0; }

  // Move tables, built once. Index [s] is 0 for Red, 1 for Black.
  var RAY = [], NMOV = [], NATK = [], KMOV = [[], []], AMOV = [[], []], BMOV = [[], []], PMOV = [[], []], PATK = [[], []];
  (function () {
    var i, s;
    for (i = 0; i < 90; i++) {
      RAY[i] = []; NMOV[i] = []; NATK[i] = [];
      for (s = 0; s < 2; s++) { KMOV[s][i] = []; AMOV[s][i] = []; BMOV[s][i] = []; PMOV[s][i] = []; PATK[s][i] = []; }
    }
    for (i = 0; i < 90; i++) {
      var r = Math.floor(i / 9), c = i % 9;
      ORTHO.forEach(function (d) {
        var ray = [];
        for (var rr = r + d[0], cc = c + d[1]; on(rr, cc); rr += d[0], cc += d[1]) ray.push(rr * 9 + cc);
        RAY[i].push(ray);
        if (!on(r + d[0], c + d[1])) return;
        var leg = (r + d[0]) * 9 + c + d[1], to = d[0] ? [[r + 2 * d[0], c - 1], [r + 2 * d[0], c + 1]] : [[r - 1, c + 2 * d[1]], [r + 1, c + 2 * d[1]]];
        to.forEach(function (q) {
          if (!on(q[0], q[1])) return;
          NMOV[i].push(q[0] * 9 + q[1], leg);
          NATK[q[0] * 9 + q[1]].push(i, leg);
        });
      });
      for (s = 0; s < 2; s++) {
        var sd = s ? 'b' : 'r', f = s ? 1 : -1;
        if (inPalace(sd, r, c)) {
          ORTHO.forEach(function (d) { if (on(r + d[0], c + d[1]) && inPalace(sd, r + d[0], c + d[1])) KMOV[s][i].push((r + d[0]) * 9 + c + d[1]); });
          DIAG.forEach(function (d) { if (on(r + d[0], c + d[1]) && inPalace(sd, r + d[0], c + d[1])) AMOV[s][i].push((r + d[0]) * 9 + c + d[1]); });
        }
        if (ownHalf(sd, r)) {
          DIAG.forEach(function (d) {
            var rr = r + 2 * d[0], cc = c + 2 * d[1];
            if (on(rr, cc) && ownHalf(sd, rr)) BMOV[s][i].push(rr * 9 + cc, (r + d[0]) * 9 + c + d[1]);
          });
        }
        var pm = [];
        if (on(r + f, c)) pm.push((r + f) * 9 + c);
        if (!ownHalf(sd, r)) { if (c > 0) pm.push(i - 1); if (c < 8) pm.push(i + 1); }
        PMOV[s][i] = pm;
        pm.forEach(function (t) { PATK[s][t].push(i); });
      }
    }
  })();

  // Zobrist keys, two 32-bit halves, from a fixed seed (same numbers every run).
  var ZL = new Int32Array(16 * 90), ZH = new Int32Array(16 * 90), ZSL, ZSH;
  (function () {
    var a = 0x9e3779b9;
    function rnd() {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) | 0;
    }
    for (var i = 0; i < 16 * 90; i++) { ZL[i] = rnd(); ZH[i] = rnd(); }
    ZSL = rnd(); ZSH = rnd();
  })();

  // Piece values (a soldier on its own side = 100) and square tables, seen from Red (row 0 = the far side).
  var VAL = [0, 0, 200, 200, 400, 900, 450, 100];
  function rows(list) { var out = []; list.forEach(function (r) { out.push.apply(out, r); }); return out; }
  var Z9 = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  var PST = [null,
    rows([Z9, Z9, Z9, Z9, Z9, Z9, Z9,                                                    // general
      [0, 0, 0, -25, -40, -25, 0, 0, 0], [0, 0, 0, -10, -5, -10, 0, 0, 0], [0, 0, 0, 0, 10, 0, 0, 0, 0]]),
    rows([Z9, Z9, Z9, Z9, Z9, Z9, Z9,                                                    // advisor
      [0, 0, 0, -5, 0, -5, 0, 0, 0], [0, 0, 0, 0, 10, 0, 0, 0, 0], Z9]),
    rows([Z9, Z9, Z9, Z9, Z9, [0, 0, -5, 0, 0, 0, -5, 0, 0], Z9,                         // elephant
      [-5, 0, 0, 0, 10, 0, 0, 0, -5], Z9, Z9]),
    rows([[0, 10, 20, 15, 5, 15, 20, 10, 0], [10, 30, 40, 50, 30, 50, 40, 30, 10],      // horse
      [15, 35, 45, 50, 50, 50, 45, 35, 15], [15, 40, 45, 50, 50, 50, 45, 40, 15],
      [10, 30, 40, 45, 45, 45, 40, 30, 10], [10, 25, 35, 40, 40, 40, 35, 25, 10],
      [5, 15, 25, 25, 30, 25, 25, 15, 5], [0, 10, 15, 20, 5, 20, 15, 10, 0],
      [-5, 0, 10, 5, -10, 5, 10, 0, -5], [-10, -5, 0, -5, -20, -5, 0, -5, -10]]),
    rows([[20, 25, 25, 30, 30, 30, 25, 25, 20], [25, 30, 30, 40, 50, 40, 30, 30, 25],   // chariot
      [20, 25, 25, 30, 30, 30, 25, 25, 20], [20, 25, 25, 30, 30, 30, 25, 25, 20],
      [20, 25, 25, 30, 30, 30, 25, 25, 20], [15, 25, 20, 25, 25, 25, 20, 25, 15],
      [10, 20, 15, 20, 20, 20, 15, 20, 10], [5, 15, 10, 15, 10, 15, 10, 15, 5],
      [5, 15, 10, 15, 0, 15, 10, 15, 5], [-5, 10, 5, 10, 0, 10, 5, 10, -5]]),
    rows([[10, 10, 0, -10, -15, -10, 0, 10, 10], [5, 5, 0, -5, -10, -5, 0, 5, 5],       // cannon
      [0, 0, 0, -5, -5, -5, 0, 0, 0], Z9, [0, 0, 0, 0, 10, 0, 0, 0, 0], [0, 0, 0, 0, 10, 0, 0, 0, 0],
      [0, 5, 5, 5, 10, 5, 5, 5, 0], [5, 5, 10, 15, 25, 15, 10, 5, 5],
      [0, 5, 5, 10, 15, 10, 5, 5, 0], [0, 0, 5, 10, 10, 10, 5, 0, 0]]),
    rows([[60, 60, 70, 80, 80, 80, 70, 60, 60], [90, 110, 130, 150, 160, 150, 130, 110, 90], // soldier: worth more across the river
      [90, 110, 125, 140, 145, 140, 125, 110, 90], [80, 100, 110, 120, 120, 120, 110, 100, 80],
      [60, 70, 80, 90, 90, 90, 80, 70, 60], [0, 0, -5, 0, 15, 0, -5, 0, 0],
      [0, 0, 0, 0, 5, 0, 0, 0, 0], Z9, Z9, Z9])];
  // PSQ[code * 90 + i]: value + table, plus for Red and minus for Black (Black reads the table upside down).
  var PSQ = new Int16Array(16 * 90);
  (function () {
    for (var t = 1; t <= 7; t++) for (var i = 0; i < 90; i++) {
      PSQ[t * 90 + i] = VAL[t] + PST[t][i];
      PSQ[(t + 8) * 90 + i] = -(VAL[t] + PST[t][(9 - Math.floor(i / 9)) * 9 + i % 9]);
    }
  })();

  // Position for the computer from a board of letters. hist: keys of the earlier positions.
  function position(board, turn) {
    var p = { b: new Int8Array(90), turn: turn === 'b' ? 8 : 0, kg: [-1, -1], lo: 0, hi: 0, sc: 0, rev: 0, hist: [], stack: [] };
    for (var i = 0; i < 90; i++) {
      var x = code(board[i]);
      p.b[i] = x;
      if (!x) continue;
      p.lo ^= ZL[x * 90 + i]; p.hi ^= ZH[x * 90 + i]; p.sc += PSQ[x * 90 + i];
      if ((x & 7) === KK) p.kg[x >> 3] = i;
    }
    if (p.turn) { p.lo ^= ZSL; p.hi ^= ZSH; }
    return p;
  }
  function make(p, m) {
    var f = m & 127, t = m >> 7, b = p.b, pc = b[f], x = b[t], o = pc * 90;
    p.hist.push(p.lo); p.stack.push(m, x, p.rev, p.hi, p.sc);
    b[t] = pc; b[f] = 0;
    p.lo ^= ZL[o + f] ^ ZL[o + t] ^ ZSL; p.hi ^= ZH[o + f] ^ ZH[o + t] ^ ZSH;
    p.sc += PSQ[o + t] - PSQ[o + f];
    if (x) { p.lo ^= ZL[x * 90 + t]; p.hi ^= ZH[x * 90 + t]; p.sc -= PSQ[x * 90 + t]; p.rev = 0; } else p.rev++;
    if ((pc & 7) === KK) p.kg[pc >> 3] = t;
    p.turn ^= 8;
  }
  function unmake(p) {
    var s = p.stack;
    p.sc = s.pop(); p.hi = s.pop(); p.rev = s.pop();
    var x = s.pop(), m = s.pop(), f = m & 127, t = m >> 7, pc = p.b[t];
    p.b[f] = pc; p.b[t] = x; p.turn ^= 8; p.lo = p.hist.pop();
    if ((pc & 7) === KK) p.kg[pc >> 3] = f;
  }
  // A pass, for the null-move test. It breaks the repetition chain (rev = 0).
  function makeNull(p) {
    p.hist.push(p.lo); p.stack.push(0, 0, p.rev, p.hi, p.sc);
    p.lo ^= ZSL; p.hi ^= ZSH; p.rev = 0; p.turn ^= 8;
  }
  function unmakeNull(p) {
    var s = p.stack;
    p.sc = s.pop(); p.hi = s.pop(); p.rev = s.pop(); s.pop(); s.pop();
    p.turn ^= 8; p.lo = p.hist.pop();
  }
  // Is side s8 (0 Red, 8 Black) in check? Chariot, cannon, horse, soldier, or the other general on an open file.
  function checked(p, s8) {
    var b = p.b, g = p.kg[s8 >> 3], th = s8 ^ 8, i, k, l;
    if (g < 0) return true;
    var rays = RAY[g];
    for (i = 0; i < 4; i++) {
      l = rays[i];
      for (k = 0; k < l.length && !b[l[k]]; k++);
      if (k >= l.length) continue;
      var q = b[l[k]];
      if (q === (RR | th) || q === (KK | th)) return true;
      for (k++; k < l.length && !b[l[k]]; k++);
      if (k < l.length && b[l[k]] === (CC | th)) return true;
    }
    l = NATK[g];
    for (i = 0; i < l.length; i += 2) if (b[l[i]] === (NN | th) && !b[l[i + 1]]) return true;
    l = PATK[th >> 3][g];
    for (i = 0; i < l.length; i++) if (b[l[i]] === (PP | th)) return true;
    return false;
  }
  function add(b, out, us, caps, f, t) {
    var q = b[t];
    if (q ? (q & 8) !== us : !caps) out.push(f | t << 7);
  }
  // Moves that ignore checks. caps: captures only (for quiescence).
  function gen(p, out, caps) {
    var b = p.b, us = p.turn, s = us >> 3, i, j, k, l, t, q;
    for (i = 0; i < 90; i++) {
      var pc = b[i];
      if (!pc || (pc & 8) !== us) continue;
      switch (pc & 7) {
        case KK: l = KMOV[s][i]; for (j = 0; j < l.length; j++) add(b, out, us, caps, i, l[j]); break;
        case AA: l = AMOV[s][i]; for (j = 0; j < l.length; j++) add(b, out, us, caps, i, l[j]); break;
        case PP: l = PMOV[s][i]; for (j = 0; j < l.length; j++) add(b, out, us, caps, i, l[j]); break;
        case BB: l = BMOV[s][i]; for (j = 0; j < l.length; j += 2) if (!b[l[j + 1]]) add(b, out, us, caps, i, l[j]); break;
        case NN: l = NMOV[i]; for (j = 0; j < l.length; j += 2) if (!b[l[j + 1]]) add(b, out, us, caps, i, l[j]); break;
        case RR:
          for (j = 0; j < 4; j++) {
            l = RAY[i][j];
            for (k = 0; k < l.length; k++) {
              t = l[k]; q = b[t];
              if (!q) { if (!caps) out.push(i | t << 7); continue; }
              if ((q & 8) !== us) out.push(i | t << 7);
              break;
            }
          }
          break;
        case CC:
          for (j = 0; j < 4; j++) {
            l = RAY[i][j];
            for (k = 0; k < l.length && !b[l[k]]; k++) if (!caps) out.push(i | l[k] << 7);
            for (k++; k < l.length; k++) {
              q = b[l[k]];
              if (!q) continue;
              if ((q & 8) !== us) out.push(i | l[k] << 7);
              break;
            }
          }
          break;
      }
    }
    return out;
  }
  function legalList(p) {
    var list = gen(p, [], false), us = p.turn, out = [];
    for (var i = 0; i < list.length; i++) {
      make(p, list[i]);
      if (!checked(p, us)) out.push(list[i]);
      unmake(p);
    }
    return out;
  }
  function perftP(p, d) {
    var list = gen(p, [], false), us = p.turn, n = 0;
    for (var i = 0; i < list.length; i++) {
      make(p, list[i]);
      if (!checked(p, us)) n += d > 1 ? perftP(p, d - 1) : 1;
      unmake(p);
    }
    return n;
  }
  // Leaf move counts from a position (a FEN string), for the tests.
  function perft(fen, d) { var g = parse(fen); return perftP(position(g.board, g.turn), d); }
  // The game's position, with its past positions for repetition.
  function fromGame(st) {
    var b = st.board.slice(), ms = st.moves, i;
    for (i = ms.length - 1; i >= 0; i--) { b[ms[i].f] = ms[i].p; b[ms[i].t] = ms[i].x; }
    var p = position(b, ms.length ? side(ms[0].p) : st.turn);
    for (i = 0; i < ms.length; i++) make(p, ms[i].f | ms[i].t << 7);
    p.stack.length = 0;   // the search never takes back game moves; hist stays for repetition
    return p;
  }
  // Score for the side to move, in hundredths of a soldier.
  function evaluate(p) { return (p.turn ? -p.sc : p.sc) + 10; }
  // How the position looks for side s ('r' or 'b'), by the same count.
  function score(st, s) { var p = position(st.board, st.turn); return s === 'b' ? -p.sc : p.sc; }

  var MATE = 30000, INF = 32000, TT_BITS = 17, TT_MASK = (1 << TT_BITS) - 1;
  var ttKey = new Int32Array(1 << TT_BITS), ttMove = new Int32Array(1 << TT_BITS), ttScore = new Int16Array(1 << TT_BITS);
  var ttDepth = new Int8Array(1 << TT_BITS), ttFlag = new Int8Array(1 << TT_BITS);
  var S = null;  // the running search: { deadline, nodes, stop, killers, history }

  // Best first: the table move, captures (most valuable victim, least valuable taker), killers, history.
  function order(p, list, best, ply) {
    var b = p.b, sc = new Array(list.length), k = S.killers[ply] || [0, 0], i;
    for (i = 0; i < list.length; i++) {
      var m = list[i], v = b[m >> 7] & 7;
      if (m === best) sc[i] = 1e7;
      else if (v) sc[i] = 1e6 + VAL[v] * 4 - VAL[b[m & 127] & 7] / 10;
      else if (m === k[0]) sc[i] = 8e5;
      else if (m === k[1]) sc[i] = 7e5;
      else sc[i] = S.history[b[m & 127] * 90 + (m >> 7)] || 0;
    }
    for (i = 1; i < list.length; i++) {
      var x = list[i], y = sc[i], j = i - 1;
      while (j >= 0 && sc[j] < y) { list[j + 1] = list[j]; sc[j + 1] = sc[j]; j--; }
      list[j + 1] = x; sc[j + 1] = y;
    }
  }
  function timeUp() {
    if ((++S.nodes & 1023) === 0 && Date.now() > S.deadline) S.stop = true;
    return S.stop;
  }
  // The same position (same side to move) came up before, with nothing taken since: score it as a draw.
  // So the computer steers away from repeating when it is ahead.
  function repeated(p) {
    var h = p.hist, n = h.length;
    for (var i = n - 2, k = 2; i >= 0 && k <= p.rev; i -= 2, k += 2) if (h[i] === p.lo) return true;
    return false;
  }
  function quiesce(p, alpha, beta, ply) {
    if (timeUp()) return 0;
    var stand = evaluate(p);
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    if (ply > 60) return stand;
    var list = gen(p, [], true), us = p.turn;
    order(p, list, 0, ply);
    for (var i = 0; i < list.length; i++) {
      make(p, list[i]);
      if (checked(p, us)) { unmake(p); continue; }
      var s = -quiesce(p, -beta, -alpha, ply + 1);
      unmake(p);
      if (S.stop) return 0;
      if (s >= beta) return s;
      if (s > alpha) alpha = s;
    }
    return alpha;
  }
  // Has the side to move a chariot, horse or cannon (null move is unsafe without one).
  function attackers(p) {
    for (var i = 0; i < 90; i++) {
      var pc = p.b[i];
      if (pc && (pc & 8) === p.turn && (pc & 7) >= NN && (pc & 7) <= CC) return true;
    }
    return false;
  }
  function search(p, depth, alpha, beta, ply, nullOk) {
    if (ply && repeated(p)) return 0;
    var chk = checked(p, p.turn);
    if (chk && ply < 40) depth++;
    if (depth <= 0) return quiesce(p, alpha, beta, ply);
    if (timeUp()) return 0;
    var idx = p.lo & TT_MASK, best = 0, a0 = alpha;
    if (ttKey[idx] === p.hi) {
      best = ttMove[idx];
      if (ply && ttDepth[idx] >= depth) {
        var ts = ttScore[idx];
        if (ts > MATE - 200) ts -= ply; else if (ts < -MATE + 200) ts += ply;
        var tf = ttFlag[idx];
        if (tf === 0 || (tf === 1 && ts >= beta) || (tf === 2 && ts <= alpha)) return ts;
      }
    }
    if (nullOk && !chk && depth >= 3 && ply && beta < MATE - 200 && attackers(p) && evaluate(p) >= beta) {
      makeNull(p);
      var ns = -search(p, depth - 3, -beta, -beta + 1, ply + 1, false);
      unmakeNull(p);
      if (S.stop) return 0;
      if (ns >= beta) return beta;
    }
    var list = gen(p, [], false), us = p.turn, n = 0, bestS = -INF, bestM = 0;
    order(p, list, best, ply);
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      make(p, m);
      if (checked(p, us)) { unmake(p); continue; }
      n++;
      var s;
      if (n === 1) s = -search(p, depth - 1, -beta, -alpha, ply + 1, true);
      else {
        s = -search(p, depth - 1, -alpha - 1, -alpha, ply + 1, true);
        if (s > alpha && s < beta && !S.stop) s = -search(p, depth - 1, -beta, -alpha, ply + 1, true);
      }
      unmake(p);
      if (S.stop) return 0;
      if (s > bestS) { bestS = s; bestM = m; }
      if (s > alpha) alpha = s;
      if (alpha >= beta) {
        if (!p.b[m >> 7]) {
          var k = S.killers[ply] || (S.killers[ply] = [0, 0]);
          if (k[0] !== m) { k[1] = k[0]; k[0] = m; }
          var hk = p.b[m & 127] * 90 + (m >> 7);
          S.history[hk] = (S.history[hk] || 0) + depth * depth;
        }
        break;
      }
    }
    // No legal move: a loss, in check or not (Asian rules).
    if (!n) return -MATE + ply;
    var sv = bestS;
    if (sv > MATE - 200) sv += ply; else if (sv < -MATE + 200) sv -= ply;
    ttKey[idx] = p.hi; ttMove[idx] = bestM; ttDepth[idx] = depth; ttScore[idx] = sv;
    ttFlag[idx] = bestS >= beta ? 1 : bestS <= a0 ? 2 : 0;
    return bestS;
  }
  var LEVELS = {
    easy: { depth: 1, ms: 150, noise: 220 },
    medium: { depth: 4, ms: 500, noise: 30 },
    hard: { depth: 30, ms: 700, noise: 0 }
  };
  // Pick a move for the side to move. opts: { level, ms, depth, rand } (rand: a function giving 0..1).
  // Returns { f, t, depth, score, nodes, ms }, or null when the game is over.
  function think(st, opts) {
    opts = opts || {};
    var L = LEVELS[opts.level] || LEVELS.medium, t0 = Date.now(), rand = opts.rand || Math.random;
    if (st.result) return null;
    var p = fromGame(st), root = legalList(p);
    if (!root.length) return null;
    S = { deadline: t0 + (opts.ms || L.ms), nodes: 0, stop: false, killers: [], history: {} };
    var out = function (m, d, s) { return { f: m & 127, t: m >> 7, depth: d, score: s, nodes: S.nodes, ms: Date.now() - t0 }; };
    if (root.length === 1) return out(root[0], 0, 0);
    var bestM = root[0], bestS = -INF, depth = 0, maxD = opts.depth || L.depth, scores = {};
    for (var d = 1; d <= maxD; d++) {
      var itBest = 0, itS = -INF, alpha = -INF;
      if (d > 1) { root.splice(root.indexOf(bestM), 1); root.unshift(bestM); }
      for (var i = 0; i < root.length; i++) {
        var m = root[i], s;
        make(p, m);
        if (L.noise) s = -search(p, d - 1, -INF, INF, 1, true);    // exact scores, so the noise is fair
        else if (i === 0) s = -search(p, d - 1, -INF, -alpha, 1, true);
        else {
          s = -search(p, d - 1, -alpha - 1, -alpha, 1, true);
          if (s > alpha && !S.stop) s = -search(p, d - 1, -INF, -alpha, 1, true);
        }
        unmake(p);
        if (S.stop) break;
        scores[m] = s;
        if (s > itS) { itS = s; itBest = m; }
        if (s > alpha) alpha = s;
      }
      if (S.stop && d > 1) break;
      if (itBest) { bestM = itBest; bestS = itS; depth = d; }
      if (S.stop || Math.abs(bestS) > MATE - 200) break;
    }
    if (L.noise) {
      var top = -INF;
      root.forEach(function (m) {
        if (scores[m] === undefined) return;
        // Never throw away a mate, and never walk into one.
        var v = scores[m] + (Math.abs(scores[m]) > MATE - 200 ? 0 : (rand() * 2 - 1) * L.noise);
        if (v > top) { top = v; bestM = m; bestS = scores[m]; }
      });
    }
    return out(bestM, depth, bestS);
  }

  var Xiangqi = {
    START: START, GLYPH: GLYPH, NAME: NAME, parse: parse, key: key, create: create, side: side,
    pseudo: pseudo, legal: legal, targets: targets, allMoves: allMoves, inCheck: inCheck,
    generalsFace: generalsFace, threats: threats, checkers: checkers, screenOf: screenOf, move: move, undo: undo, resign: resign, agreeDraw: agreeDraw, replay: replay,
    LEVELS: LEVELS, perft: perft, think: think, score: score
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Xiangqi;
  else root.Xiangqi = Xiangqi;
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
