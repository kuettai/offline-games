// Spider rules, no DOM. 104 cards (8 runs of A-K) in 10 columns, 50 more in the stock (5 deals of 10).
// A card is 0-103: rank = c % 13 + 1 (1 A .. 13 K); run r = floor(c / 13) (0-7); suit = r % ns, where ns is
// the level (1, 2 or 4 suits): 0 spades, 1 hearts, 2 diamonds, 3 clubs. 1 suit: all spades; 2: spades, hearts.
//
// Board: { ns, cols: [10 arrays, bottom first], down: [face-down cards at the bottom of each], stock: [cards],
//          home: [each run sent home: its 13 cards, K first] }
// A move is [from, to, n] (columns 0-9; n cards from the top) or [STOCK] (deal one card on each column).
// A card goes on one a rank higher, any suit. Only a run of one suit, down in rank, moves together.
// After a move, a full K..A of one suit on top of a column goes home, and a face-down card left on top
// turns face up. Both are part of the move. No deal while a column is empty.
// Saves keep only the code and the moves; the board is rebuilt from them.
(function (root) {
  'use strict';
  var MAX_SEED = 100000, STOCK = 10, NCOL = 10;
  var RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
  var LEVELS = [1, 2, 4];

  function rank(c) { return c % 13 + 1; }
  function suit(c, ns) { return Math.floor(c / 13) % ns; }
  function red(c, ns) { var s = suit(c, ns); return s === 1 || s === 2; }
  function name(c, ns) { return RANKS[rank(c)] + ' of ' + SUITS[suit(c, ns)]; }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(rng) {
    var d = [], i;
    for (i = 0; i < 104; i++) d.push(i);
    for (i = 103; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; }
    return d;
  }
  // 54 cards one by one across the 10 columns (the first four get 6, the rest 5); top card face up.
  function deal(deck, ns) {
    var b = { ns: ns, cols: [], down: [], stock: deck.slice(54), home: [] };
    for (var i = 0; i < NCOL; i++) { b.cols.push([]); b.down.push(0); }
    for (var k = 0; k < 54; k++) b.cols[k % NCOL].push(deck[k]);
    for (i = 0; i < NCOL; i++) b.down[i] = b.cols[i].length - 1;
    return b;
  }
  function clone(b) {
    return { ns: b.ns, cols: b.cols.map(function (c) { return c.slice(); }), down: b.down.slice(), stock: b.stock.slice(), home: b.home.slice() };
  }

  // b may sit on a.
  function fits(b, a) { return rank(a) === rank(b) + 1; }
  // Same suit, one rank lower: they move together.
  function linked(b, a, ns) { return fits(b, a) && suit(a, ns) === suit(b, ns); }
  // Length of the one-suit run on top of column i (face-up cards only).
  function runLen(b, i) {
    var col = b.cols[i], n = col.length ? 1 : 0, up = col.length - b.down[i];
    while (n < up && linked(col[col.length - n], col[col.length - n - 1], b.ns)) n++;
    return n;
  }
  function emptyCols(b) { var n = 0; for (var i = 0; i < NCOL; i++) if (!b.cols[i].length) n++; return n; }

  // Why move m is not allowed, or '' when it is.
  function check(b, m) {
    if (!Array.isArray(m)) return 'pick';
    if (m[0] === STOCK) return !b.stock.length ? 'stock' : emptyCols(b) ? 'empty' : '';
    var from = m[0], to = m[1], n = m[2] || 1;
    if (!(from >= 0 && from < NCOL) || !(to >= 0 && to < NCOL) || from === to || !(n >= 1)) return 'pick';
    var src = b.cols[from];
    if (n > src.length) return 'pick';
    if (n > src.length - b.down[from]) return 'down';
    if (n > runLen(b, from)) return 'run';
    var dst = b.cols[to];
    if (dst.length && !fits(src[src.length - n], dst[dst.length - 1])) return 'fit';
    return '';
  }
  // A full K..A of one suit on top of column i.
  function fullRun(b, i) {
    var col = b.cols[i], L = col.length;
    return L >= 13 && L - b.down[i] >= 13 && rank(col[L - 13]) === 13 && runLen(b, i) >= 13;
  }
  // Do move m on b (changes b; the caller has checked it). Returns what happened by itself:
  // { home: [columns a run went home from], flip: [columns that turned a card over] }.
  function apply(b, m) {
    var touched, i;
    if (m[0] === STOCK) {
      var row = b.stock.splice(0, NCOL);
      for (i = 0; i < row.length; i++) b.cols[i].push(row[i]);
      touched = [];
      for (i = 0; i < row.length; i++) touched.push(i);
    } else {
      var n = m[2] || 1, cards = b.cols[m[0]].splice(b.cols[m[0]].length - n, n);
      Array.prototype.push.apply(b.cols[m[1]], cards);
      touched = [m[1], m[0]];
    }
    var out = { home: [], flip: [] };
    touched.forEach(function (t) {
      if (fullRun(b, t)) {
        var run = b.cols[t].splice(b.cols[t].length - 13, 13);
        b.home.push(run);
        out.home.push(t);
      }
    });
    for (i = 0; i < NCOL; i++) {
      if (b.cols[i].length && b.down[i] >= b.cols[i].length) { b.down[i] = b.cols[i].length - 1; out.flip.push(i); }
    }
    return out;
  }
  function won(b) { return b.home.length === 8; }

  // Every allowed column move (no deal). Each run length that fits a column; to an empty column, each
  // length, unless it is the whole column with nothing face down (that gains nothing).
  function moves(b) {
    var out = [];
    for (var p = 0; p < NCOL; p++) {
      var src = b.cols[p];
      if (!src.length) continue;
      var run = runLen(b, p);
      for (var t = 0; t < NCOL; t++) {
        if (t === p) continue;
        var dst = b.cols[t];
        if (dst.length) {
          var need = rank(dst[dst.length - 1]) - 1;
          for (var n = 1; n <= run; n++) if (rank(src[src.length - n]) === need) { out.push([p, t, n]); break; }
        } else {
          for (var m = run; m >= 1; m--) if (!(m === src.length)) out.push([p, t, m]);
        }
      }
    }
    return out;
  }

  // How good move m is for a player, 0 = it gains nothing. Used by the hint and the solver.
  function worth(b, m) {
    var from = m[0], to = m[1], n = m[2], src = b.cols[from], dst = b.cols[to];
    var k = src.length - n, c = src[k], below = k > 0 ? src[k - 1] : null;
    var opens = k > 0 && k === b.down[from];            // turns a card over
    var clears = k === 0;                                 // empties the column
    var sameDst = dst.length && suit(dst[dst.length - 1], b.ns) === suit(c, b.ns);
    if (!dst.length) {
      // To an empty column: worth it only to turn a card over.
      return opens ? 50 : 0;
    }
    var t = clone(b), got = apply(t, m);
    if (got.home.length) return 100;
    if (opens) return 60 + (sameDst ? 5 : 0);
    var inSeq = below != null && k >= b.down[from] && fits(c, below);   // already sits on a rank higher
    var inSuit = inSeq && suit(below, b.ns) === suit(c, b.ns);
    if (clears) return sameDst ? 45 : 40;
    if (sameDst && !inSuit) return 30 + n;
    if (!inSeq) return 15;
    return 0;
  }
  // The hint: the best move by worth, else a deal, else null.
  function hint(b) {
    var list = moves(b), best = null, bw = 0;
    for (var i = 0; i < list.length; i++) {
      var w = worth(b, list[i]);
      if (w > bw) { bw = w; best = list[i]; }
    }
    if (best) return best;
    if (!check(b, [STOCK])) return [STOCK];
    return null;
  }
  // Where a tapped card should go: a column whose top is one rank higher of the same suit (the longest run
  // there first), then any suit, then an empty column (not for a whole column with nothing face down).
  // k is the card's place in column p; the run from k to the top moves. Returns a move or null.
  function bestMove(b, p, k) {
    var src = b.cols[p];
    if (!(p >= 0 && p < NCOL) || k < 0 || k >= src.length) return null;
    var n = src.length - k, c = src[k], t, best = null, score = -1;
    if (check(b, [p, (p + 1) % NCOL, n]) === 'down' || n > runLen(b, p)) return null;
    for (t = 0; t < NCOL; t++) {
      if (t === p || !b.cols[t].length || check(b, [p, t, n])) continue;
      var top = b.cols[t][b.cols[t].length - 1];
      var s = (suit(top, b.ns) === suit(c, b.ns) ? 100 : 0) + runLen(b, t);
      if (s > score) { score = s; best = t; }
    }
    if (best != null) return [p, best, n];
    if (k > 0) for (t = 0; t < NCOL; t++) if (t !== p && !b.cols[t].length) return [p, t, n];
    return null;
  }
  function stuck(b) { return !won(b) && !moves(b).length && check(b, [STOCK]) !== ''; }

  // ---- small solver (tests and the deal checker; not used in play) ----
  // Best-first over boards, each seen once. Only moves with worth > 0, plus a deal. Null when it gives up.
  function key(b) {
    return b.stock.length + '|' + b.cols.map(function (c, i) { return b.down[i] + ':' + String.fromCharCode.apply(null, c.map(function (x) { return 48 + (x % 13) + 13 * (Math.floor(x / 13) % b.ns); })); }).sort().join('|');
  }
  function score(b) {
    var h = (8 - b.home.length) * 20 + b.stock.length;
    for (var i = 0; i < NCOL; i++) {
      var col = b.cols[i];
      h += b.down[i] * 4;
      for (var k = Math.max(b.down[i], 1); k < col.length; k++) if (!linked(col[k], col[k - 1], b.ns)) h += fits(col[k], col[k - 1]) ? 1 : 3;
      if (!col.length) h -= 3;
    }
    return h;
  }
  function solve(start, limit) {
    limit = limit || 30000;
    var b0 = clone(start);
    if (won(b0)) return [];
    var seen = Object.create(null), heap = [], count = 0;
    var push = function (x) {
      heap.push(x);
      for (var i = heap.length - 1; i > 0;) { var p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; var t = heap[p]; heap[p] = heap[i]; heap[i] = t; i = p; }
    };
    var pop = function () {
      var top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (var i = 0; ;) {
          var l = 2 * i + 1, r = l + 1, m = i;
          if (l < heap.length && heap[l].f < heap[m].f) m = l;
          if (r < heap.length && heap[r].f < heap[m].f) m = r;
          if (m === i) break;
          var t = heap[m]; heap[m] = heap[i]; heap[i] = t; i = m;
        }
      }
      return top;
    };
    seen[key(b0)] = 1;
    push({ b: b0, f: score(b0), path: null, g: 0 });
    while (heap.length && count < limit) {
      var node = pop(), list = moves(node.b).filter(function (m) { return worth(node.b, m) > 0; });
      count++;
      if (!check(node.b, [STOCK])) list.push([STOCK]);
      for (var i = 0; i < list.length; i++) {
        var nb = clone(node.b);
        apply(nb, list[i]);
        var k = key(nb);
        if (seen[k]) continue;
        seen[k] = 1;
        var path = { mv: list[i], up: node.path };
        if (won(nb)) {
          var out = [];
          for (var q = path; q; q = q.up) out.unshift(q.mv);
          return out;
        }
        push({ b: nb, f: score(nb) + (node.g + 1) * 0.25, path: path, g: node.g + 1 });
      }
    }
    return null;
  }

  // ---- deals and codes ----
  // SP1-01234: the level (1, 2 or 4 suits), then a seed.
  function formatCode(ns, seed) {
    var s = String(seed);
    while (s.length < 5) s = '0' + s;
    return 'SP' + ns + '-' + s;
  }
  // A bare number uses level ns (default 1).
  function parseCode(text, ns) {
    var m = /^\s*(?:SP\s*([124])\s*[-\s#]?\s*|([124])\s*-\s*|#)?(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var lv = +(m[1] || m[2] || ns || 1);
    if (LEVELS.indexOf(lv) < 0) lv = 1;
    var seed = parseInt(m[3], 10);
    return { ns: lv, seed: seed, code: formatCode(lv, seed) };
  }
  function dealFor(ns, seed) {
    var rng = mulberry32((seed * 2654435761 + ns * 7919 + 29) >>> 0);
    return deal(shuffle(rng), ns);
  }
  function fromCode(text, ns) {
    var c = parseCode(text, ns);
    if (!c) return null;
    return { code: c.code, ns: c.ns, seed: c.seed, board: dealFor(c.ns, c.seed) };
  }
  function randomCode(ns, rnd) { return formatCode(ns || 1, Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function dateKey(date) {
    var d = date || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  // Same for everyone on that local date and level, no network (FNV hash).
  function dailyCode(date, ns) {
    ns = ns || 1;
    var s = dateKey(date) + 'SP' + ns, h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(ns, h % MAX_SEED);
  }
  // Start 500, -1 a move (a deal too), -1 an undo, +100 a run home.
  function points(b, nMoves, undos) { return 500 - nMoves - (undos || 0) + 100 * b.home.length; }

  // ---- play ----
  // Rebuild the board from the deal and the saved moves. Stops at the first bad move.
  // ok: moves that replayed; auto: what each move did by itself (apply's result).
  function replay(d, list) {
    var b = clone(d.board), ok = 0, auto = [];
    for (var k = 0; k < (list || []).length; k++) {
      var m = list[k];
      if (check(b, m)) break;
      auto.push(apply(b, m));
      ok++;
    }
    return { board: b, ok: ok, auto: auto, won: won(b) };
  }

  var Spider = {
    MAX_SEED: MAX_SEED, STOCK: STOCK, NCOL: NCOL, RANKS: RANKS, SUITS: SUITS, LEVELS: LEVELS,
    rank: rank, suit: suit, red: red, name: name, mulberry32: mulberry32, shuffle: shuffle, deal: deal, clone: clone,
    fits: fits, linked: linked, runLen: runLen, emptyCols: emptyCols, check: check, fullRun: fullRun, apply: apply,
    won: won, moves: moves, worth: worth, hint: hint, bestMove: bestMove, stuck: stuck, solve: solve,
    formatCode: formatCode, parseCode: parseCode, dealFor: dealFor, fromCode: fromCode, randomCode: randomCode,
    dateKey: dateKey, dailyCode: dailyCode, points: points, replay: replay
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Spider;
  else root.Spider = Spider;
})(typeof window !== 'undefined' ? window : globalThis);
