// Chess rules and a small computer player, no DOM. Our own code.
// Board: 0x88, 128 cells, sq = row * 16 + file. Row 0 is rank 8 (Black's back rank, top),
// row 7 is rank 1 (White's). A cell holds 0 or a piece: 1 pawn, 2 knight, 3 bishop, 4 rook,
// 5 queen, 6 king; + 8 for Black. Castling keeps the square of each castling rook, so the
// Shuffled start (Chess960 rules) uses the same code: the king ends on g / c, the rook on f / d.
// Moves are ints: from | to << 7 | promo << 14 | flag << 18 (flag 1 double step, 2 en passant,
// 3 castle king side, 4 castle queen side; a castle's "to" is the king's end square).
// Saved games keep tokens: 'e2e4', 'e7e8q', 'O-O', 'O-O-O'.
(function (root) {
  'use strict';
  var P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  var START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  var LETTER = '.PNBRQK..pnbrqk';
  var NAME = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
  var N_D = [-33, -31, -18, -14, 14, 18, 31, 33], K_D = [-17, -16, -15, -1, 1, 15, 16, 17];
  var B_D = [-17, -15, 15, 17], R_D = [-16, -1, 1, 16];

  // ---- hashing (fixed seed, so the same position always has the same hash) ----
  var Z1 = new Int32Array(16 * 128), Z2 = new Int32Array(16 * 128), ZC1 = new Int32Array(4), ZC2 = new Int32Array(4);
  var ZE1 = new Int32Array(8), ZE2 = new Int32Array(8), ZT1, ZT2;
  (function () {
    var s = 0x2545f491;
    function rnd() { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s | 0; }
    for (var i = 0; i < Z1.length; i++) { Z1[i] = rnd(); Z2[i] = rnd(); }
    for (i = 0; i < 4; i++) { ZC1[i] = rnd(); ZC2[i] = rnd(); }
    for (i = 0; i < 8; i++) { ZE1[i] = rnd(); ZE2[i] = rnd(); }
    ZT1 = rnd(); ZT2 = rnd();
  })();

  function name(sq) { return 'abcdefgh'[sq & 7] + (8 - (sq >> 4)); }
  function sqOf(s) {
    if (!/^[a-h][1-8]$/.test(s)) return -1;
    return (8 - +s[1]) * 16 + (s.charCodeAt(0) - 97);
  }
  function rehash(p) {
    var lo = 0, hi = 0, b = p.b;
    for (var sq = 0; sq < 128; sq++) if (!(sq & 0x88) && b[sq]) { lo ^= Z1[b[sq] * 128 + sq]; hi ^= Z2[b[sq] * 128 + sq]; }
    for (var i = 0; i < 4; i++) if (p.castle[i] >= 0) { lo ^= ZC1[i]; hi ^= ZC2[i]; }
    if (p.ep >= 0) { lo ^= ZE1[p.ep & 7]; hi ^= ZE2[p.ep & 7]; }
    if (p.turn) { lo ^= ZT1; hi ^= ZT2; }
    p.lo = lo; p.hi = hi;
  }

  // ---- FEN ----
  // Castling may be KQkq (the outermost rook on that side) or file letters (HAha, Shuffled start).
  function parse(fen) {
    var f = String(fen).trim().split(/\s+/), rows = f[0].split('/');
    if (rows.length !== 8) throw new Error('bad position: need 8 rows');
    var p = { b: new Int8Array(128), turn: f[1] === 'b' ? 8 : 0, castle: [-1, -1, -1, -1], ep: -1,
      half: +f[4] || 0, full: +f[5] || 1, king: [-1, -1], stack: [], hist: [], lo: 0, hi: 0 };
    rows.forEach(function (row, r) {
      var c = 0;
      for (var i = 0; i < row.length; i++) {
        var ch = row[i];
        if (/[1-8]/.test(ch)) { c += +ch; continue; }
        var k = LETTER.indexOf(ch);
        if (k < 1 || ch === '.') throw new Error('bad position: ' + ch);
        if (c > 7) throw new Error('bad position: a row needs 8 cells');
        p.b[r * 16 + c] = k;
        if ((k & 7) === K) p.king[k >> 3] = r * 16 + c;
        c++;
      }
      if (c !== 8) throw new Error('bad position: a row needs 8 cells');
    });
    if (p.king[0] < 0 || p.king[1] < 0) throw new Error('bad position: each side needs a king');
    var cs = f[2] || '-';
    for (var i = 0; i < cs.length && cs !== '-'; i++) {
      var ch = cs[i], black = ch === ch.toLowerCase(), col = black ? 8 : 0, row = black ? 0 : 0x70, ks = p.king[col >> 3];
      if ((ks & 0x70) !== row) continue;
      var L = ch.toLowerCase(), rf = -1, file;
      if (L === 'k') { for (file = 7; file > (ks & 7); file--) if (p.b[row + file] === (R | col)) { rf = row + file; break; } }
      else if (L === 'q') { for (file = 0; file < (ks & 7); file++) if (p.b[row + file] === (R | col)) { rf = row + file; break; } }
      else if (L >= 'a' && L <= 'h') { file = L.charCodeAt(0) - 97; if (p.b[row + file] === (R | col)) rf = row + file; }
      if (rf < 0) continue;
      p.castle[(black ? 2 : 0) + ((rf & 7) > (ks & 7) ? 0 : 1)] = rf;
    }
    if (f[3] && f[3] !== '-') p.ep = sqOf(f[3]);
    rehash(p);
    return p;
  }
  function fen(p) {
    var rows = [];
    for (var r = 0; r < 8; r++) {
      var s = '', e = 0;
      for (var c = 0; c < 8; c++) {
        var k = p.b[r * 16 + c];
        if (!k) { e++; continue; }
        if (e) { s += e; e = 0; }
        s += LETTER[k];
      }
      rows.push(s + (e || ''));
    }
    var cs = '';
    [0, 1, 2, 3].forEach(function (i) {
      var rf = p.castle[i];
      if (rf < 0) return;
      var col = i < 2 ? 0 : 8, row = i < 2 ? 0x70 : 0, out = true, f;
      // KQkq when it is the outermost rook on that side, else its file letter.
      if (i % 2 === 0) { for (f = (rf & 7) + 1; f < 8; f++) if (p.b[row + f] === (R | col)) out = false; }
      else { for (f = 0; f < (rf & 7); f++) if (p.b[row + f] === (R | col)) out = false; }
      var ch = out ? (i % 2 === 0 ? 'k' : 'q') : 'abcdefgh'[rf & 7];
      cs += col ? ch : ch.toUpperCase();
    });
    return rows.join('/') + ' ' + (p.turn ? 'b' : 'w') + ' ' + (cs || '-') + ' ' + (p.ep >= 0 ? name(p.ep) : '-') + ' ' + p.half + ' ' + p.full;
  }

  // ---- attacks, moves ----
  function attacked(b, sq, by) {
    var s, i, pc, d;
    if (by === 0) {
      s = sq + 15; if (!(s & 0x88) && b[s] === P) return true;
      s = sq + 17; if (!(s & 0x88) && b[s] === P) return true;
    } else {
      s = sq - 15; if (!(s & 0x88) && b[s] === (P | 8)) return true;
      s = sq - 17; if (!(s & 0x88) && b[s] === (P | 8)) return true;
    }
    for (i = 0; i < 8; i++) {
      s = sq + N_D[i]; if (!(s & 0x88) && b[s] === (N | by)) return true;
      s = sq + K_D[i]; if (!(s & 0x88) && b[s] === (K | by)) return true;
    }
    for (i = 0; i < 4; i++) {
      d = B_D[i]; s = sq + d;
      while (!(s & 0x88)) { pc = b[s]; if (pc) { if (pc === (B | by) || pc === (Q | by)) return true; break; } s += d; }
      d = R_D[i]; s = sq + d;
      while (!(s & 0x88)) { pc = b[s]; if (pc) { if (pc === (R | by) || pc === (Q | by)) return true; break; } s += d; }
    }
    return false;
  }
  function inCheck(p) { return attacked(p.b, p.king[p.turn >> 3], p.turn ^ 8); }

  function mv(f, t, pr, fl) { return f | (t << 7) | (pr << 14) | (fl << 18); }
  // Pseudo-legal moves into out (an array). caps: captures and queen promotions only (quiescence).
  function gen(p, out, caps) {
    var b = p.b, us = p.turn, them = us ^ 8, sq, pc, t, s, i, d, tg;
    var fwd = us ? 16 : -16, startRow = us ? 1 : 6, lastRow = us ? 7 : 0;
    for (sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      pc = b[sq];
      if (!pc || (pc & 8) !== us) continue;
      t = pc & 7;
      if (t === P) {
        s = sq + fwd;
        if (!b[s]) {
          if ((s >> 4) === lastRow) {
            out.push(mv(sq, s, Q, 0));
            if (!caps) { out.push(mv(sq, s, N, 0)); out.push(mv(sq, s, R, 0)); out.push(mv(sq, s, B, 0)); }
          } else if (!caps) {
            out.push(mv(sq, s, 0, 0));
            if ((sq >> 4) === startRow && !b[s + fwd]) out.push(mv(sq, s + fwd, 0, 1));
          }
        }
        for (i = -1; i <= 1; i += 2) {
          s = sq + fwd + i;
          if (s & 0x88) continue;
          tg = b[s];
          if (tg && (tg & 8) === them) {
            if ((s >> 4) === lastRow) {
              out.push(mv(sq, s, Q, 0));
              if (!caps) { out.push(mv(sq, s, N, 0)); out.push(mv(sq, s, R, 0)); out.push(mv(sq, s, B, 0)); }
            } else out.push(mv(sq, s, 0, 0));
          } else if (s === p.ep && !tg) out.push(mv(sq, s, 0, 2));
        }
      } else if (t === N || t === K) {
        var D = t === N ? N_D : K_D;
        for (i = 0; i < 8; i++) {
          s = sq + D[i];
          if (s & 0x88) continue;
          tg = b[s];
          if (!tg) { if (!caps) out.push(mv(sq, s, 0, 0)); } else if ((tg & 8) === them) out.push(mv(sq, s, 0, 0));
        }
        if (t === K && !caps) castles(p, sq, out);
      } else {
        var DS = t === B ? B_D : t === R ? R_D : K_D, n = DS.length;
        for (i = 0; i < n; i++) {
          d = DS[i]; s = sq + d;
          while (!(s & 0x88)) {
            tg = b[s];
            if (!tg) { if (!caps) out.push(mv(sq, s, 0, 0)); } else { if ((tg & 8) === them) out.push(mv(sq, s, 0, 0)); break; }
            s += d;
          }
        }
      }
    }
    return out;
  }
  // Castling, the same for the normal and the Shuffled start: every square the king and the rook
  // cross or land on is empty (but for those two), and the king is not in check on any square it
  // crosses. Its end square is checked by the usual "own king not in check" test.
  function castles(p, ks, out) {
    var b = p.b, us = p.turn, them = us ^ 8, row = ks & 0x70;
    if (row !== (us ? 0 : 0x70)) return;
    for (var side = 0; side < 2; side++) {
      var rf = p.castle[(us ? 2 : 0) + side];
      if (rf < 0 || b[rf] !== (R | us)) continue;
      var kto = row + (side ? 2 : 6), rto = row + (side ? 3 : 5);
      var lo = Math.min(ks, kto, rf, rto), hi = Math.max(ks, kto, rf, rto), ok = true, s;
      for (s = lo; s <= hi && ok; s++) if (s !== ks && s !== rf && b[s]) ok = false;
      if (!ok) continue;
      var step = kto > ks ? 1 : -1;
      for (s = ks; ok; s += step) { if (attacked(b, s, them)) ok = false; if (s === kto) break; }
      if (ok) out.push(mv(ks, kto, 0, side ? 4 : 3));
    }
  }

  function hp(p, pc, sq) { p.lo ^= Z1[pc * 128 + sq]; p.hi ^= Z2[pc * 128 + sq]; }
  function hashCastle(p) { for (var i = 0; i < 4; i++) if (p.castle[i] >= 0) { p.lo ^= ZC1[i]; p.hi ^= ZC2[i]; } }
  function make(p, m) {
    var b = p.b, from = m & 127, to = (m >> 7) & 127, pr = (m >> 14) & 7, fl = m >> 18;
    var pc = b[from], us = p.turn, i;
    var u = { m: m, cap: 0, c: p.castle.slice(), ep: p.ep, half: p.half, lo: p.lo, hi: p.hi };
    p.stack.push(u);
    p.hist.push(p.lo);
    if (p.ep >= 0) { p.lo ^= ZE1[p.ep & 7]; p.hi ^= ZE2[p.ep & 7]; }
    hashCastle(p);
    p.ep = -1;
    if (fl === 3 || fl === 4) {
      var row = from & 0x70, rf = p.castle[(us ? 2 : 0) + (fl === 4 ? 1 : 0)], rook = R | us;
      var rto = row + (fl === 3 ? 5 : 3);
      b[from] = 0; hp(p, pc, from); b[rf] = 0; hp(p, rook, rf);
      b[to] = pc; hp(p, pc, to); b[rto] = rook; hp(p, rook, rto);
      u.rf = rf;
      p.king[us >> 3] = to;
      p.castle[us ? 2 : 0] = p.castle[us ? 3 : 1] = -1;
      p.half++;
    } else {
      var cap = b[to];
      if (fl === 2) { var cs = to + (us ? -16 : 16); cap = b[cs]; b[cs] = 0; hp(p, cap, cs); }
      else if (cap) hp(p, cap, to);
      u.cap = cap;
      b[from] = 0; hp(p, pc, from);
      var np = pr ? (pr | us) : pc;
      b[to] = np; hp(p, np, to);
      if ((pc & 7) === K) { p.king[us >> 3] = to; p.castle[us ? 2 : 0] = p.castle[us ? 3 : 1] = -1; }
      for (i = 0; i < 4; i++) if (p.castle[i] === from || p.castle[i] === to) p.castle[i] = -1;
      if (fl === 1) { p.ep = (from + to) >> 1; p.lo ^= ZE1[p.ep & 7]; p.hi ^= ZE2[p.ep & 7]; }
      p.half = ((pc & 7) === P || cap) ? 0 : p.half + 1;
    }
    hashCastle(p);
    p.lo ^= ZT1; p.hi ^= ZT2;
    if (us) p.full++;
    p.turn = us ^ 8;
  }
  function unmake(p) {
    var u = p.stack.pop(), m = u.m, b = p.b, from = m & 127, to = (m >> 7) & 127, pr = (m >> 14) & 7, fl = m >> 18;
    p.hist.pop();
    p.turn ^= 8;
    var us = p.turn;
    if (us) p.full--;
    if (fl === 3 || fl === 4) {
      var row = from & 0x70, rto = row + (fl === 3 ? 5 : 3), kp = K | us;
      b[to] = 0; b[rto] = 0;
      b[from] = kp; b[u.rf] = R | us;
      p.king[us >> 3] = from;
    } else {
      var np = b[to], pc = pr ? (P | us) : np;
      b[from] = pc;
      if (fl === 2) { b[to] = 0; b[to + (us ? -16 : 16)] = u.cap; } else b[to] = u.cap;
      if ((pc & 7) === K) p.king[us >> 3] = from;
    }
    p.castle = u.c; p.ep = u.ep; p.half = u.half; p.lo = u.lo; p.hi = u.hi;
  }
  function makeNull(p) {
    p.stack.push({ m: -1, ep: p.ep, lo: p.lo, hi: p.hi, half: p.half });
    p.hist.push(p.lo);
    if (p.ep >= 0) { p.lo ^= ZE1[p.ep & 7]; p.hi ^= ZE2[p.ep & 7]; }
    p.ep = -1; p.lo ^= ZT1; p.hi ^= ZT2; p.turn ^= 8; p.half++;
  }
  function unmakeNull(p) {
    var u = p.stack.pop();
    p.hist.pop();
    p.turn ^= 8; p.ep = u.ep; p.lo = u.lo; p.hi = u.hi; p.half = u.half;
  }
  function legal(p) {
    var list = gen(p, [], false), out = [], us = p.turn;
    for (var i = 0; i < list.length; i++) {
      make(p, list[i]);
      if (!attacked(p.b, p.king[us >> 3], us ^ 8)) out.push(list[i]);
      unmake(p);
    }
    return out;
  }
  function perft(p, depth) {
    if (depth === 0) return 1;
    var list = gen(p, [], false), n = 0, us = p.turn;
    for (var i = 0; i < list.length; i++) {
      make(p, list[i]);
      if (!attacked(p.b, p.king[us >> 3], us ^ 8)) n += depth === 1 ? 1 : perft(p, depth - 1);
      unmake(p);
    }
    return n;
  }

  // ---- move names ----
  function token(m) {
    var fl = m >> 18, pr = (m >> 14) & 7;
    if (fl === 3) return 'O-O';
    if (fl === 4) return 'O-O-O';
    return name(m & 127) + name((m >> 7) & 127) + (pr ? LETTER[pr + 8] : '');
  }
  // Short algebraic name (Nf3, exd5, O-O, e8=Q+, Qxf7#). Call before the move is made.
  function san(p, m, list) {
    var fl = m >> 18, from = m & 127, to = (m >> 7) & 127, pr = (m >> 14) & 7, pc = p.b[from] & 7, s;
    if (fl === 3) s = 'O-O';
    else if (fl === 4) s = 'O-O-O';
    else {
      var cap = p.b[to] || fl === 2;
      if (pc === P) s = (cap ? name(from)[0] + 'x' : '') + name(to) + (pr ? '=' + LETTER[pr] : '');
      else {
        var same = list.filter(function (o) {
          return o !== m && (o >> 18) < 3 && ((o >> 7) & 127) === to && (p.b[o & 127] & 7) === pc;
        }), dis = '';
        if (same.length) {
          var fileClash = same.some(function (o) { return ((o & 127) & 7) === (from & 7); });
          var rowClash = same.some(function (o) { return ((o & 127) >> 4) === (from >> 4); });
          dis = !fileClash ? name(from)[0] : !rowClash ? name(from)[1] : name(from);
        }
        s = LETTER[pc] + dis + (cap ? 'x' : '') + name(to);
      }
    }
    make(p, m);
    if (inCheck(p)) s += legal(p).length ? '+' : '#';
    unmake(p);
    return s;
  }

  // ---- the game: positions, end rules ----
  // Repetition key: pieces, side to move, castling, and en passant only when a capture is really there.
  function posKey(p) {
    var f = fen(p).split(' '), ep = '-';
    if (p.ep >= 0 && legal(p).some(function (m) { return (m >> 18) === 2; })) ep = f[3];
    return f[0] + ' ' + f[1] + ' ' + f[2] + ' ' + ep;
  }
  function material(p) {
    // Too little to mate: K v K, K + one knight or bishop v K, or only bishops all on one colour.
    var minors = 0, knights = 0, colours = {};
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) continue;
      var t = p.b[sq] & 7;
      if (!t || t === K) continue;
      if (t === P || t === R || t === Q) return false;
      minors++;
      if (t === N) knights++; else colours[((sq >> 4) + sq) & 1] = 1;
    }
    if (minors <= 1) return true;
    return knights === 0 && Object.keys(colours).length === 1;
  }
  function create(start) {
    var p = parse(start || START);
    var g = { start: start || START, pos: p, moves: [], keys: [posKey(p)], result: null };
    status(g);
    return g;
  }
  function status(g) {
    var p = g.pos, list = legal(p), key = g.keys[g.keys.length - 1];
    g.result = null;
    if (!list.length) g.result = inCheck(p) ? { winner: p.turn ? 'w' : 'b', reason: 'checkmate' } : { winner: null, reason: 'stalemate' };
    else if (material(p)) g.result = { winner: null, reason: 'material' };
    else if (p.half >= 100) g.result = { winner: null, reason: 'fifty' };
    else if (g.keys.filter(function (k) { return k === key; }).length >= 3) g.result = { winner: null, reason: 'repetition' };
    return list;
  }
  function moves(g) { return g.result ? [] : legal(g.pos); }
  function find(g, tk) {
    var list = moves(g);
    for (var i = 0; i < list.length; i++) if (token(list[i]) === tk) return list[i];
    return 0;
  }
  // Play one move (a token or a move int). Returns the move record, or null if it is not legal.
  function play(g, m) {
    if (g.result) return null;
    var list = legal(g.pos);
    if (typeof m === 'string') { var tk = m; m = 0; list.forEach(function (o) { if (token(o) === tk) m = o; }); }
    if (!m || list.indexOf(m) < 0) return null;
    var p = g.pos, from = m & 127, to = (m >> 7) & 127, fl = m >> 18;
    var rec = { m: m, tk: token(m), san: san(p, m, list), from: from, to: to, pc: p.b[from], side: p.turn ? 'b' : 'w',
      cap: fl === 2 ? (P | (p.turn ^ 8)) : (fl >= 3 ? 0 : p.b[to]) };
    if (fl >= 3) rec.rf = p.castle[(p.turn ? 2 : 0) + (fl === 4 ? 1 : 0)];
    make(p, m);
    g.moves.push(rec);
    g.keys.push(posKey(p));
    status(g);
    return rec;
  }
  function undo(g) {
    if (!g.moves.length) return false;
    unmake(g.pos);
    g.moves.pop(); g.keys.pop();
    status(g);
    return true;
  }
  function resign(g, side) { if (!g.result) g.result = { winner: side === 'w' ? 'b' : 'w', reason: 'resign' }; }
  function agreeDraw(g) { if (!g.result) g.result = { winner: null, reason: 'agreed' }; }
  // Rebuild a game from its start and tokens. Stops at the first bad token.
  function replay(start, list) {
    var g = create(start);
    for (var i = 0; i < (list || []).length; i++) if (!play(g, list[i])) break;
    return g;
  }

  // Shuffled start (Chess960 numbering, 0-959; 518 is the normal start). Bishops on opposite
  // colours, the king between the rooks, Black mirrors White.
  function shuffled(n) {
    n = ((n % 960) + 960) % 960;
    var row = [], i, free = function () { var f = []; for (var j = 0; j < 8; j++) if (!row[j]) f.push(j); return f; };
    row[(n % 4) * 2 + 1] = 'B'; n = Math.floor(n / 4);
    row[(n % 4) * 2] = 'B'; n = Math.floor(n / 4);
    row[free()[n % 6]] = 'Q'; n = Math.floor(n / 6);
    var KN = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]][n], fr = free();
    row[fr[KN[0]]] = 'N'; row[fr[KN[1]]] = 'N';
    fr = free();
    row[fr[0]] = 'R'; row[fr[1]] = 'K'; row[fr[2]] = 'R';
    var w = row.join('');
    for (i = 0; i < 8; i++) if (!row[i]) throw new Error('shuffle');
    return w.toLowerCase() + '/pppppppp/8/8/8/8/PPPPPPPP/' + w + ' w KQkq - 0 1';
  }

  // ---- the computer player: alpha-beta with a small table, quiescence and simple piece tables ----
  var VAL = [0, 100, 320, 330, 500, 900, 0], VAL_E = [0, 120, 300, 320, 520, 930, 0];
  var PST = [null,
    [0, 0, 0, 0, 0, 0, 0, 0, 60, 60, 60, 60, 60, 60, 60, 60, 15, 15, 25, 35, 35, 25, 15, 15, 5, 5, 10, 25, 25, 10, 5, 5,
      0, 0, 5, 20, 20, 5, 0, 0, 5, 0, -5, 5, 5, -5, 0, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    [-50, -35, -25, -25, -25, -25, -35, -50, -35, -15, 0, 5, 5, 0, -15, -35, -25, 5, 12, 15, 15, 12, 5, -25, -25, 5, 15, 22, 22, 15, 5, -25,
      -25, 0, 15, 20, 20, 15, 0, -25, -25, 5, 10, 15, 15, 10, 5, -25, -35, -15, 0, 5, 5, 0, -15, -35, -50, -30, -25, -25, -25, -25, -30, -50],
    [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10,
      -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -12, -10, -10, -12, -10, -20],
    [0, 0, 0, 0, 0, 0, 0, 0, 10, 15, 15, 15, 15, 15, 15, 10, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 3, 7, 7, 5, 0, 0],
    [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5,
      -5, 0, 5, 5, 5, 5, 0, -5, -10, 3, 5, 5, 5, 5, 0, -10, -10, 0, 3, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
      -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 15, 15, -5, -10, -10, -5, 15, 15, 20, 30, 10, 0, 0, 10, 30, 20]];
  var KING_E = [-50, -35, -25, -20, -20, -25, -35, -50, -30, -15, 0, 5, 5, 0, -15, -30, -25, 0, 20, 25, 25, 20, 0, -25, -20, 5, 25, 35, 35, 25, 5, -20,
    -20, 5, 25, 35, 35, 25, 5, -20, -25, 0, 20, 25, 25, 20, 0, -25, -30, -15, 0, 5, 5, 0, -15, -30, -50, -35, -25, -20, -20, -25, -35, -50];
  var PAWN_E = [0, 0, 0, 0, 0, 0, 0, 0, 90, 90, 90, 90, 90, 90, 90, 90, 55, 55, 55, 55, 55, 55, 55, 55, 30, 30, 30, 30, 30, 30, 30, 30,
    15, 15, 15, 15, 15, 15, 15, 15, 5, 5, 5, 5, 5, 5, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  var PHASE = [0, 0, 1, 1, 2, 4, 0];
  // Score for the side to move, in centipawns.
  function evaluate(p) {
    var b = p.b, mg = 0, eg = 0, ph = 0, bish = [0, 0];
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var pc = b[sq];
      if (!pc) continue;
      var t = pc & 7, black = pc & 8, i = black ? (7 - (sq >> 4)) * 8 + (sq & 7) : (sq >> 4) * 8 + (sq & 7);
      var m = VAL[t] + PST[t][i], e = VAL_E[t] + (t === K ? KING_E[i] : t === P ? PAWN_E[i] : PST[t][i]);
      ph += PHASE[t];
      if (t === B) bish[black >> 3]++;
      if (black) { mg -= m; eg -= e; } else { mg += m; eg += e; }
    }
    if (bish[0] >= 2) { mg += 30; eg += 40; }
    if (bish[1] >= 2) { mg -= 30; eg -= 40; }
    if (ph > 24) ph = 24;
    var s = (mg * ph + eg * (24 - ph)) / 24 | 0;
    return (p.turn ? -s : s) + 8;
  }

  var MATE = 30000, INF = 32000, TT_BITS = 17, TT_MASK = (1 << TT_BITS) - 1;
  var ttKey = new Int32Array(1 << TT_BITS), ttMove = new Int32Array(1 << TT_BITS), ttScore = new Int16Array(1 << TT_BITS);
  var ttDepth = new Int8Array(1 << TT_BITS), ttFlag = new Int8Array(1 << TT_BITS);
  var S = null;  // the running search: { p, deadline, nodes, stop, killers, history }

  function order(p, list, best, ply) {
    var b = p.b, sc = new Array(list.length), k = S.killers[ply] || [0, 0];
    for (var i = 0; i < list.length; i++) {
      var m = list[i], to = (m >> 7) & 127, v = b[to] & 7, pr = (m >> 14) & 7;
      if (m === best) sc[i] = 1e7;
      else if (v || (m >> 18) === 2) sc[i] = 1e6 + (v || 1) * 10 - (b[m & 127] & 7);
      else if (pr) sc[i] = 9e5 + pr;
      else if (m === k[0]) sc[i] = 8e5;
      else if (m === k[1]) sc[i] = 7e5;
      else sc[i] = S.history[(b[m & 127] * 128 + to)] || 0;
    }
    // insertion sort, highest first (lists are short)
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
    for (var i = n - 2, k = 0; i >= 0 && k < p.half; i -= 2, k += 2) if (h[i] === p.lo) return true;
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
      if (attacked(p.b, p.king[us >> 3], us ^ 8)) { unmake(p); continue; }
      var s = -quiesce(p, -beta, -alpha, ply + 1);
      unmake(p);
      if (S.stop) return 0;
      if (s >= beta) return s;
      if (s > alpha) alpha = s;
    }
    return alpha;
  }
  function nonPawn(p) {
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var pc = p.b[sq];
      if (pc && (pc & 8) === p.turn && (pc & 7) !== P && (pc & 7) !== K) return true;
    }
    return false;
  }
  function search(p, depth, alpha, beta, ply, nullOk) {
    if (ply && (p.half >= 100 || repeated(p))) return 0;
    var chk = inCheck(p);
    if (chk) depth++;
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
    if (nullOk && !chk && depth >= 3 && ply && beta < MATE - 200 && nonPawn(p) && evaluate(p) >= beta) {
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
      if (attacked(p.b, p.king[us >> 3], us ^ 8)) { unmake(p); continue; }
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
        if (!p.b[(m >> 7) & 127] && !((m >> 14) & 7)) {
          var k = S.killers[ply] || (S.killers[ply] = [0, 0]);
          if (k[0] !== m) { k[1] = k[0]; k[0] = m; }
          var hk = p.b[m & 127] * 128 + ((m >> 7) & 127);
          S.history[hk] = (S.history[hk] || 0) + depth * depth;
        }
        break;
      }
    }
    if (!n) return chk ? -MATE + ply : 0;
    var st = bestS;
    if (st > MATE - 200) st += ply; else if (st < -MATE + 200) st -= ply;
    ttKey[idx] = p.hi; ttMove[idx] = bestM; ttDepth[idx] = depth; ttScore[idx] = st;
    ttFlag[idx] = bestS >= beta ? 1 : bestS <= a0 ? 2 : 0;
    return bestS;
  }
  var LEVELS = {
    easy: { depth: 1, ms: 150, noise: 260 },
    medium: { depth: 3, ms: 350, noise: 35 },
    hard: { depth: 30, ms: 700, noise: 0 }
  };
  // Pick a move for the side to move. opts: { level, ms, rand } (rand: a function giving 0..1).
  // Returns { m, tk, depth, score, nodes, ms }.
  function think(g, opts) {
    opts = opts || {};
    var L = LEVELS[opts.level] || LEVELS.medium, t0 = Date.now(), rand = opts.rand || Math.random;
    var p = g.pos, root = legal(p);
    if (!root.length || g.result) return null;
    // The game's own past positions count for repetition inside the search.
    S = { deadline: t0 + (opts.ms || L.ms), nodes: 0, stop: false, killers: [], history: {} };
    var bestM = root[0], bestS = -INF, depth = 0, maxD = opts.depth || L.depth;
    if (root.length === 1) return { m: root[0], tk: token(root[0]), depth: 0, score: 0, nodes: 0, ms: 0 };
    var scores = {};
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
        // Never throw away a mate in one, and never walk into one.
        var v = scores[m] + (Math.abs(scores[m]) > MATE - 200 ? 0 : (rand() * 2 - 1) * L.noise);
        if (v > top) { top = v; bestM = m; bestS = scores[m]; }
      });
    }
    return { m: bestM, tk: token(bestM), depth: depth, score: bestS, nodes: S.nodes, ms: Date.now() - t0 };
  }

  var Chess = {
    START: START, LETTER: LETTER, NAME: NAME, LEVELS: LEVELS,
    parse: parse, fen: fen, name: name, sqOf: sqOf, legal: legal, perft: perft, inCheck: inCheck, attacked: attacked,
    make: make, unmake: unmake, token: token, san: san, material: material, evaluate: evaluate,
    create: create, moves: moves, find: find, play: play, undo: undo, resign: resign, agreeDraw: agreeDraw,
    replay: replay, shuffled: shuffled, think: think,
    from: function (m) { return m & 127; }, to: function (m) { return (m >> 7) & 127; },
    promo: function (m) { return (m >> 14) & 7; }, flag: function (m) { return m >> 18; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Chess;
  else root.Chess = Chess;
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
