// Animal Chess (Dou Shou Qi, Jungle) rules, no DOM. Two players on one device, or the computer.
// Board: 63 squares, index = row * 7 + col. Row 0 is Blue's back row (rank 9, top), row 8 is
// Red's (rank 1, bottom). A square holds '' or one letter: upper case = Red, lower case = Blue.
//   R rat 1, C cat 2, D dog 3, W wolf 4, P leopard 5, T tiger 6, L lion 7, E elephant 8.
// Blue moves first. Option ert (Elephant can take Rat): true is the main rule, false the variant.
// State is plain JSON (saved by the UI as a move list, used by the tests).
(function (root) {
  'use strict';
  var START = 'l5t/1d3c1/r1p1w1e/7/7/7/E1W1P1R/1C3D1/T5L b';
  var RANK = { r: 1, c: 2, d: 3, w: 4, p: 5, t: 6, l: 7, e: 8 };
  var KIND = ['', 'rat', 'cat', 'dog', 'wolf', 'leopard', 'tiger', 'lion', 'elephant'];
  var LETTER = ['', 'r', 'c', 'd', 'w', 'p', 't', 'l', 'e'];
  var NAME = { r: 'Rat', c: 'Cat', d: 'Dog', w: 'Wolf', p: 'Leopard', t: 'Tiger', l: 'Lion', e: 'Elephant' };
  var DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  var DEN = { r: 59, b: 3 };                       // d1 and d9
  var TRAPS = { r: [58, 60, 52], b: [2, 4, 10] };  // the three squares round each den

  function side(p) { return p ? (p === p.toUpperCase() ? 'r' : 'b') : null; }
  function other(s) { return s === 'r' ? 'b' : 'r'; }
  function rankOf(p) { return RANK[p.toLowerCase()]; }
  function on(r, c) { return r >= 0 && r < 9 && c >= 0 && c < 7; }
  function water(i) { var r = Math.floor(i / 7), c = i % 7; return r >= 3 && r <= 5 && (c === 1 || c === 2 || c === 4 || c === 5); }
  function denOf(i) { return i === DEN.r ? 'r' : i === DEN.b ? 'b' : null; }
  // Whose trap this is ('r' = next to Red's den: a Blue animal there has rank 0 against Red).
  function trapOf(i) { return TRAPS.r.indexOf(i) >= 0 ? 'r' : TRAPS.b.indexOf(i) >= 0 ? 'b' : null; }
  function where(i) { return 'abcdefg'[i % 7] + (9 - Math.floor(i / 7)); }
  function opts0(o) { return { ert: !(o && o.ert === false) }; }

  function parse(fen) {
    var parts = fen.trim().split(/\s+/), rows = parts[0].split('/'), board = [];
    if (rows.length !== 9) throw new Error('bad position: need 9 rows');
    rows.forEach(function (row) {
      var n = 0;
      for (var i = 0; i < row.length; i++) {
        var ch = row[i];
        if (/[1-7]/.test(ch)) { for (var k = 0; k < +ch; k++) board.push(''); n += +ch; }
        else if (RANK[ch.toLowerCase()]) { board.push(ch); n++; }
        else throw new Error('bad position: ' + ch);
      }
      if (n !== 7) throw new Error('bad position: a row needs 7 squares');
    });
    board.forEach(function (p, i) {
      if (p && water(i) && rankOf(p) !== 1) throw new Error('bad position: only a rat may swim');
    });
    return { board: board, turn: parts[1] === 'r' ? 'r' : 'b' };
  }
  function key(board, turn) { return board.map(function (p) { return p || '.'; }).join('') + turn; }

  function create(fen, o) {
    var p = parse(fen || START), st = { board: p.board, turn: p.turn, opts: opts0(o), moves: [], counts: {}, quiet: 0, result: null };
    st.counts[key(st.board, st.turn)] = 1;
    return st;
  }

  // Can the animal on f take the one on t (t is next to f, or across the water for a jump)?
  function canTake(board, f, t, o) {
    var a = board[f], x = board[t];
    if (!a || !x || side(a) === side(x)) return false;
    // A rat in the water is taken only by a rat in the water; a rat in the water takes nothing on land.
    if (water(t)) return water(f);
    if (water(f)) return false;
    // In a trap next to the taker's den the animal has rank 0: anyone takes it.
    if (trapOf(t) === side(a)) return true;
    var ra = rankOf(a), rx = rankOf(x);
    if (ra === 1 && rx === 8) return true;          // the rat beats the elephant (from land)
    if (ra === 8 && rx === 1) return opts0(o).ert;  // the option
    return ra >= rx;
  }
  // Lion or tiger jump from i in direction d: { to, over: [water squares] }, or null.
  function jumpLine(i, d) {
    var r = Math.floor(i / 7) + d[0], c = i % 7 + d[1], over = [];
    while (on(r, c) && water(r * 7 + c)) { over.push(r * 7 + c); r += d[0]; c += d[1]; }
    return over.length && on(r, c) ? { to: r * 7 + c, over: over } : null;
  }
  // Where the animal on i may go. Every move is legal: there is no check in this game.
  function targets0(board, i, o) {
    var p = board[i], s = side(p), out = [];
    if (!p) return out;
    var r = Math.floor(i / 7), c = i % 7, k = rankOf(p);
    function add(t) { if (!board[t] || canTake(board, i, t, o)) out.push(t); }
    DIRS.forEach(function (d) {
      if (!on(r + d[0], c + d[1])) return;
      var n = (r + d[0]) * 7 + c + d[1];
      if (denOf(n) === s) return;                   // never into your own den
      if (!water(n)) { if (side(board[n]) !== s) add(n); return; }
      if (k === 1) { if (side(board[n]) !== s) add(n); return; }
      if (k !== 6 && k !== 7) return;
      var j = jumpLine(i, d);
      // Any rat in the water on the line blocks the jump.
      if (!j || j.over.some(function (q) { return board[q]; })) return;
      if (side(board[j.to]) !== s) add(j.to);
    });
    return out;
  }
  // Jumps the lion or tiger on i could make but a rat blocks: [{ to, by }] (for the hint X).
  function blockedJumps(board, i) {
    var p = board[i], out = [];
    if (!p || (rankOf(p) !== 6 && rankOf(p) !== 7)) return out;
    DIRS.forEach(function (d) {
      var j = jumpLine(i, d);
      if (!j) return;
      var by = j.over.filter(function (q) { return board[q]; });
      if (by.length) out.push({ to: j.to, by: by[0] });
    });
    return out;
  }
  function isJump(f, t) { var d = Math.abs(f - t); return d !== 1 && d !== 7; }
  function allMoves(board, s, o) {
    var out = [];
    for (var i = 0; i < 63; i++) if (side(board[i]) === s) targets0(board, i, o).forEach(function (t) { out.push([i, t]); });
    return out;
  }
  function targets(st, i) { return st.result || side(st.board[i]) !== st.turn ? [] : targets0(st.board, i, st.opts); }
  // Foe animals that could take the one on i now: [squares]. Used for the threat marks.
  function attackers(board, i, o) {
    var s = side(board[i]), out = [];
    if (!s) return out;
    for (var j = 0; j < 63; j++) if (side(board[j]) === other(s) && targets0(board, j, o).indexOf(i) >= 0) out.push(j);
    return out;
  }
  // Foe animals one step from the den of side s (they could walk in next move).
  function denDanger(board, s) {
    return TRAPS[s].filter(function (t) { return side(board[t]) === other(s); });
  }
  function count(board, s) { var n = 0; for (var i = 0; i < 63; i++) if (side(board[i]) === s) n++; return n; }

  // Plays f -> t. Returns false if illegal, else { taken, jump, result }.
  // Wins: into the foe den, all foe animals taken, or the foe has no move.
  // Draws: the same position (same side to move) a third time, or 100 moves in a row with no take.
  function move(st, f, t) {
    if (targets(st, f).indexOf(t) < 0) return false;
    var p = st.board[f], x = st.board[t], mover = st.turn;
    st.board[t] = p; st.board[f] = '';
    st.moves.push({ f: f, t: t, p: p, x: x, q: st.quiet });
    st.quiet = x ? 0 : st.quiet + 1;
    st.turn = other(mover);
    var k = key(st.board, st.turn);
    st.counts[k] = (st.counts[k] || 0) + 1;
    if (denOf(t) === st.turn) st.result = { winner: mover, reason: 'den' };
    else if (!count(st.board, st.turn)) st.result = { winner: mover, reason: 'all' };
    else if (!allMoves(st.board, st.turn, st.opts).length) st.result = { winner: mover, reason: 'stuck' };
    else if (st.counts[k] >= 3) st.result = { winner: null, reason: 'repetition' };
    else if (st.quiet >= 100) st.result = { winner: null, reason: 'quiet' };
    return { taken: x, jump: isJump(f, t), result: st.result };
  }
  function undo(st) {
    var m = st.moves.pop();
    if (!m) return false;
    var k = key(st.board, st.turn);
    if (--st.counts[k] <= 0) delete st.counts[k];
    st.board[m.f] = m.p; st.board[m.t] = m.x;
    st.turn = side(m.p); st.quiet = m.q;
    st.result = null;
    return true;
  }
  function resign(st, s) { if (!st.result) st.result = { winner: other(s), reason: 'resign' }; }
  function agreeDraw(st) { if (!st.result) st.result = { winner: null, reason: 'agreed' }; }

  // Rebuild a game from its move list (saves keep only moves). Stops at the first bad move.
  function replay(list, o, fen) {
    var st = create(fen, o);
    (list || []).forEach(function (m) { if (!st.result && Array.isArray(m)) move(st, m[0], m[1]); });
    return st;
  }

  // ---- the computer player ----
  // Its own fast board: Int8Array(63), 0 = empty, rank 1-8, +16 for Blue. A move is from | to << 6.
  // Alpha-beta with iterative deepening, a table, killers, history and quiescence on takes,
  // the same plan as games/chess/chess.js. A move into the den ends the search as a win.
  var BLUE = 16, W = new Uint8Array(63), TRAP = new Uint8Array(63), NB = [], JMP = [];
  var DEN_NEAR = [TRAPS.b, TRAPS.r];   // [s]: the squares next to the FOE den of side s (0 Red, 1 Blue)
  var OWN_DEN = [DEN.r, DEN.b];
  (function () {
    for (var i = 0; i < 63; i++) {
      W[i] = water(i) ? 1 : 0;
      TRAP[i] = trapOf(i) === 'r' ? 1 : trapOf(i) === 'b' ? 2 : 0;
      var r = Math.floor(i / 7), c = i % 7;
      NB[i] = []; JMP[i] = [];
      DIRS.forEach(function (d) {
        NB[i].push(on(r + d[0], c + d[1]) ? (r + d[0]) * 7 + c + d[1] : -1);
        JMP[i].push(W[i] ? null : jumpLine(i, d));
      });
    }
  })();
  function code(ch) { return ch ? RANK[ch.toLowerCase()] + (ch === ch.toUpperCase() ? 0 : BLUE) : 0; }

  var ZL = new Int32Array(32 * 63), ZH = new Int32Array(32 * 63), ZSL, ZSH;
  (function () {
    var a = 0x2545f491;
    function rnd() {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) | 0;
    }
    for (var i = 0; i < 32 * 63; i++) { ZL[i] = rnd(); ZH[i] = rnd(); }
    ZSL = rnd(); ZSH = rnd();
  })();

  // Values (design section 4) and a pull towards the foe den.
  var VAL = [0, 400, 200, 300, 350, 450, 800, 900, 1000];
  var ADV = [0, 5, 4, 4, 5, 6, 7, 7, 6];
  var PSQ = new Int16Array(32 * 63);
  (function () {
    for (var k = 1; k <= 8; k++) for (var i = 0; i < 63; i++) {
      var r = Math.floor(i / 7), c = i % 7;
      // Red heads for the Blue den (row 0, col 3); Blue for the Red den (row 8, col 3).
      var dr = r + Math.abs(c - 3), db = 8 - r + Math.abs(c - 3);
      var near = function (d) { return ADV[k] * (11 - d) + (d <= 2 ? 25 : 0); };
      PSQ[k * 63 + i] = VAL[k] + near(dr);
      PSQ[(k + BLUE) * 63 + i] = -(VAL[k] + near(db));
    }
  })();

  function position(board, turn, o) {
    var p = { b: new Int8Array(63), turn: turn === 'b' ? BLUE : 0, ert: opts0(o).ert, cnt: [0, 0], won: 0,
      lo: 0, hi: 0, sc: 0, rev: 0, hist: [], stack: [] };
    for (var i = 0; i < 63; i++) {
      var x = code(board[i]);
      p.b[i] = x;
      if (!x) continue;
      p.cnt[x >> 4]++;
      p.lo ^= ZL[x * 63 + i]; p.hi ^= ZH[x * 63 + i]; p.sc += PSQ[x * 63 + i];
    }
    if (p.turn) { p.lo ^= ZSL; p.hi ^= ZSH; }
    return p;
  }
  function make(p, m) {
    var f = m & 63, t = m >> 6, b = p.b, pc = b[f], x = b[t], o = pc * 63, s = pc >> 4;
    p.hist.push(p.lo); p.stack.push(m, x, p.rev, p.hi, p.sc, p.won);
    b[t] = pc; b[f] = 0;
    p.lo ^= ZL[o + f] ^ ZL[o + t] ^ ZSL; p.hi ^= ZH[o + f] ^ ZH[o + t] ^ ZSH;
    p.sc += PSQ[o + t] - PSQ[o + f];
    if (x) {
      p.lo ^= ZL[x * 63 + t]; p.hi ^= ZH[x * 63 + t]; p.sc -= PSQ[x * 63 + t]; p.rev = 0;
      if (!--p.cnt[s ^ 1]) p.won = 1;
    } else p.rev++;
    if (t === OWN_DEN[s ^ 1]) p.won = 1;
    p.turn ^= BLUE;
  }
  function unmake(p) {
    var s = p.stack;
    p.won = s.pop(); p.sc = s.pop(); p.hi = s.pop(); p.rev = s.pop();
    var x = s.pop(), m = s.pop(), f = m & 63, t = m >> 6, pc = p.b[t];
    p.b[f] = pc; p.b[t] = x; p.turn ^= BLUE; p.lo = p.hist.pop();
    if (x) p.cnt[(pc >> 4) ^ 1]++;
  }
  function take(p, f, t, a, x) {
    if (W[t]) return W[f] === 1;
    if (W[f]) return false;
    if (TRAP[t] === (a >> 4) + 1) return true;
    var ra = a & 15, rx = x & 15;
    if (ra === 1 && rx === 8) return true;
    if (ra === 8 && rx === 1) return p.ert;
    return ra >= rx;
  }
  function gen(p, out, caps) {
    var b = p.b, us = p.turn, s = us >> 4, den = OWN_DEN[s], i, d, n, q, k;
    for (i = 0; i < 63; i++) {
      var pc = b[i];
      if (!pc || (pc & BLUE) !== us) continue;
      k = pc & 15;
      for (d = 0; d < 4; d++) {
        n = NB[i][d];
        if (n < 0 || n === den) continue;
        if (W[n] && k !== 1) {
          if (k !== 6 && k !== 7) continue;
          var j = JMP[i][d], ov = j.over, z;
          for (z = 0; z < ov.length && !b[ov[z]]; z++);
          if (z < ov.length) continue;
          n = j.to;
        }
        q = b[n];
        if (!q) { if (!caps) out.push(i | n << 6); }
        else if ((q & BLUE) !== us && take(p, i, n, pc, q)) out.push(i | n << 6);
      }
    }
    return out;
  }
  // Does side to move have an animal next to the foe den (so it walks in now)?
  function denNext(p, s) {
    var l = DEN_NEAR[s], b = p.b;
    for (var i = 0; i < 3; i++) if (b[l[i]] && (b[l[i]] >> 4) === s) return true;
    return false;
  }
  function perftP(p, d) {
    var list = gen(p, [], false), n = 0;
    for (var i = 0; i < list.length; i++) {
      make(p, list[i]);
      n += d > 1 && !p.won ? perftP(p, d - 1) : 1;
      unmake(p);
    }
    return n;
  }
  // Leaf move counts (a won position is a leaf), for the tests.
  function perft(fen, d, o) { var g = parse(fen || START); return perftP(position(g.board, g.turn, o), d); }
  function fromGame(st) {
    var b = st.board.slice(), ms = st.moves, i;
    for (i = ms.length - 1; i >= 0; i--) { b[ms[i].f] = ms[i].p; b[ms[i].t] = ms[i].x; }
    var p = position(b, ms.length ? side(ms[0].p) : st.turn, st.opts);
    for (i = 0; i < ms.length; i++) make(p, ms[i].f | ms[i].t << 6);
    p.stack.length = 0;
    return p;
  }
  function evaluate(p) { return (p.turn ? -p.sc : p.sc) + 10; }
  function score(st, s) { var p = position(st.board, st.turn, st.opts); return s === 'b' ? -p.sc : p.sc; }

  var MATE = 30000, INF = 32000, TT_BITS = 16, TT_MASK = (1 << TT_BITS) - 1;
  var ttKey = new Int32Array(1 << TT_BITS), ttMove = new Int32Array(1 << TT_BITS), ttScore = new Int16Array(1 << TT_BITS);
  var ttDepth = new Int8Array(1 << TT_BITS), ttFlag = new Int8Array(1 << TT_BITS), ttOpt = new Int8Array(1 << TT_BITS);
  var S = null;

  function order(p, list, best, ply) {
    var b = p.b, sc = new Array(list.length), k = S.killers[ply] || [0, 0], i;
    for (i = 0; i < list.length; i++) {
      var m = list[i], v = b[m >> 6] & 15;
      if (m === best) sc[i] = 1e7;
      else if (v) sc[i] = 1e6 + VAL[v] * 4 - VAL[b[m & 63] & 15] / 10;
      else if (m === k[0]) sc[i] = 8e5;
      else if (m === k[1]) sc[i] = 7e5;
      else sc[i] = S.history[b[m & 63] * 63 + (m >> 6)] || 0;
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
  function repeated(p) {
    var h = p.hist, n = h.length;
    for (var i = n - 2, k = 2; i >= 0 && k <= p.rev; i -= 2, k += 2) if (h[i] === p.lo) return true;
    return false;
  }
  function quiesce(p, alpha, beta, ply) {
    if (p.won) return -MATE + ply;
    var s = p.turn >> 4;
    if (denNext(p, s)) return MATE - ply - 1;
    if (timeUp()) return 0;
    // A foe next to our den walks in next move unless we take it: no standing pat then.
    var danger = denNext(p, s ^ 1), stand = danger ? -MATE + ply + 2 : evaluate(p);
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    if (ply > 60) return stand;
    var list = gen(p, [], true), best = stand;
    order(p, list, 0, ply);
    for (var i = 0; i < list.length; i++) {
      make(p, list[i]);
      var v = -quiesce(p, -beta, -alpha, ply + 1);
      unmake(p);
      if (S.stop) return 0;
      if (v > best) best = v;
      if (v >= beta) return v;
      if (v > alpha) alpha = v;
    }
    return best;
  }
  function search(p, depth, alpha, beta, ply) {
    if (p.won) return -MATE + ply;
    var s = p.turn >> 4;
    if (denNext(p, s)) return MATE - ply - 1;
    if (ply && (p.rev >= 100 || repeated(p))) return 0;
    if (depth <= 0) return quiesce(p, alpha, beta, ply);
    if (timeUp()) return 0;
    var idx = p.lo & TT_MASK, best = 0, a0 = alpha, opt = p.ert ? 1 : 0;
    if (ttKey[idx] === p.hi && ttOpt[idx] === opt) {
      best = ttMove[idx];
      if (ply && ttDepth[idx] >= depth) {
        var ts = ttScore[idx];
        if (ts > MATE - 200) ts -= ply; else if (ts < -MATE + 200) ts += ply;
        var tf = ttFlag[idx];
        if (tf === 0 || (tf === 1 && ts >= beta) || (tf === 2 && ts <= alpha)) return ts;
      }
    }
    var list = gen(p, [], false), bestS = -INF, bestM = 0;
    if (!list.length) return -MATE + ply;   // no move: a loss
    order(p, list, best, ply);
    for (var i = 0; i < list.length; i++) {
      var m = list[i], v;
      make(p, m);
      if (i === 0) v = -search(p, depth - 1, -beta, -alpha, ply + 1);
      else {
        v = -search(p, depth - 1, -alpha - 1, -alpha, ply + 1);
        if (v > alpha && v < beta && !S.stop) v = -search(p, depth - 1, -beta, -alpha, ply + 1);
      }
      unmake(p);
      if (S.stop) return 0;
      if (v > bestS) { bestS = v; bestM = m; }
      if (v > alpha) alpha = v;
      if (alpha >= beta) {
        if (!p.b[m >> 6]) {
          var k = S.killers[ply] || (S.killers[ply] = [0, 0]);
          if (k[0] !== m) { k[1] = k[0]; k[0] = m; }
          var hk = p.b[m & 63] * 63 + (m >> 6);
          S.history[hk] = (S.history[hk] || 0) + depth * depth;
        }
        break;
      }
    }
    var sv = bestS;
    if (sv > MATE - 200) sv += ply; else if (sv < -MATE + 200) sv -= ply;
    ttKey[idx] = p.hi; ttMove[idx] = bestM; ttDepth[idx] = depth; ttScore[idx] = sv; ttOpt[idx] = opt;
    ttFlag[idx] = bestS >= beta ? 1 : bestS <= a0 ? 2 : 0;
    return bestS;
  }
  var LEVELS = {
    easy: { depth: 1, ms: 150, noise: 260 },
    medium: { depth: 4, ms: 500, noise: 40 },
    hard: { depth: 40, ms: 700, noise: 0 }
  };
  // Pick a move for the side to move. opts: { level, ms, depth, rand }.
  // Returns { f, t, depth, score, nodes, ms }, or null when the game is over.
  function think(st, opts) {
    opts = opts || {};
    var L = LEVELS[opts.level] || LEVELS.medium, t0 = Date.now(), rand = opts.rand || Math.random;
    if (st.result) return null;
    var p = fromGame(st), root = gen(p, [], false);
    if (!root.length) return null;
    S = { deadline: t0 + (opts.ms || L.ms), nodes: 0, stop: false, killers: [], history: {} };
    var out = function (m, d, v) { return { f: m & 63, t: m >> 6, depth: d, score: v, nodes: S.nodes, ms: Date.now() - t0 }; };
    if (root.length === 1) return out(root[0], 0, 0);
    // A move into the den wins at once: take it.
    var den = OWN_DEN[(p.turn >> 4) ^ 1];
    for (var w = 0; w < root.length; w++) if (root[w] >> 6 === den) return out(root[w], 1, MATE - 1);
    var bestM = root[0], bestS = -INF, depth = 0, maxD = opts.depth || L.depth, scores = {};
    for (var d = 1; d <= maxD; d++) {
      var itBest = 0, itS = -INF, alpha = -INF;
      if (d > 1) { root.splice(root.indexOf(bestM), 1); root.unshift(bestM); }
      for (var i = 0; i < root.length; i++) {
        var m = root[i], v;
        make(p, m);
        if (L.noise) v = -search(p, d - 1, -INF, INF, 1);
        else if (i === 0) v = -search(p, d - 1, -INF, -alpha, 1);
        else {
          v = -search(p, d - 1, -alpha - 1, -alpha, 1);
          if (v > alpha && !S.stop) v = -search(p, d - 1, -INF, -alpha, 1);
        }
        unmake(p);
        if (S.stop) break;
        scores[m] = v;
        if (v > itS) { itS = v; itBest = m; }
        if (v > alpha) alpha = v;
      }
      if (S.stop && d > 1) break;
      if (itBest) { bestM = itBest; bestS = itS; depth = d; }
      if (S.stop || Math.abs(bestS) > MATE - 200) break;
    }
    if (L.noise) {
      var top = -INF;
      root.forEach(function (m) {
        if (scores[m] === undefined) return;
        // Never throw away a win, and never walk into a loss.
        var v = scores[m] + (Math.abs(scores[m]) > MATE - 200 ? 0 : (rand() * 2 - 1) * L.noise);
        if (v > top) { top = v; bestM = m; bestS = scores[m]; }
      });
    }
    return out(bestM, depth, bestS);
  }

  var AnimalChess = {
    START: START, RANK: RANK, KIND: KIND, LETTER: LETTER, NAME: NAME, DEN: DEN, TRAPS: TRAPS,
    parse: parse, key: key, create: create, side: side, rankOf: rankOf, water: water, denOf: denOf, trapOf: trapOf, where: where,
    canTake: canTake, targets: targets, moves: targets0, allMoves: allMoves, blockedJumps: blockedJumps, isJump: isJump,
    attackers: attackers, denDanger: denDanger, move: move, undo: undo, resign: resign, agreeDraw: agreeDraw, replay: replay,
    LEVELS: LEVELS, perft: perft, think: think, score: score
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = AnimalChess;
  else root.AnimalChess = AnimalChess;
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
