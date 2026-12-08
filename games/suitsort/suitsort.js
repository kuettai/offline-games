// Suit Sort rules, no DOM. 52 cards in 8 columns, 4 spare cells, 4 home piles (one a suit, A to K).
// A card is 0-51: suit = c / 13 (0 spades, 1 hearts, 2 diamonds, 3 clubs), rank = c % 13 + 1 (1 A .. 13 K).
// Hearts and diamonds are red. In a column a card goes on one a rank higher, of the other colour.
//
// Board: { cols: [8 arrays, bottom first], cells: [4 cards or null], home: [4 ranks done, by suit] }
// A move is [from, to, n]: piles are 0-7 columns, 8-11 cells, 12-15 home. n cards (a run) move together;
// a run of n is allowed when n <= (empty cells + 1) * 2^(empty columns, not counting the one moved to).
// After each move, safe cards go home by themselves (settle): an A or 2, or a card whose two
// other-colour cards one rank lower are home. When every column runs down in rank, all go home (finish).
// A deal comes from a seed. Deals the small solver cannot finish are skipped: the seed shuffles again.
// Saves keep only the code and the moves; the board is rebuilt from them.
(function (root) {
  'use strict';
  var MAX_SEED = 100000;
  var RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
  var CELL = 8, HOME = 12;
  // Boards the solver looks at before it gives up on a deal (about 0.5% of deals; under 1 s on a laptop).
  var LIMIT = 20000;

  function suit(c) { return Math.floor(c / 13); }
  function rank(c) { return c % 13 + 1; }
  function red(c) { var s = suit(c); return s === 1 || s === 2; }
  function name(c) { return RANKS[rank(c)] + ' of ' + SUITS[suit(c)]; }
  // b may sit on a in a column.
  function fits(b, a) { return rank(a) === rank(b) + 1 && red(a) !== red(b); }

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
    for (i = 0; i < 52; i++) d.push(i);
    for (i = 51; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; }
    return d;
  }
  // Deal one by one across the 8 columns: the first four get 7, the rest 6.
  function dealCols(deck) {
    var cols = [[], [], [], [], [], [], [], []];
    deck.forEach(function (c, i) { cols[i % 8].push(c); });
    return cols;
  }
  function fresh(cols) { return { cols: cols.map(function (c) { return c.slice(); }), cells: [null, null, null, null], home: [0, 0, 0, 0] }; }
  function clone(b) { return { cols: b.cols.map(function (c) { return c.slice(); }), cells: b.cells.slice(), home: b.home.slice() }; }

  function emptyCells(b) { var n = 0; for (var i = 0; i < 4; i++) if (b.cells[i] == null) n++; return n; }
  function emptyCols(b, except) { var n = 0; for (var i = 0; i < 8; i++) if (i !== except && !b.cols[i].length) n++; return n; }
  // Most cards that may move at once onto pile `to`.
  function maxRun(b, to) { return (emptyCells(b) + 1) * Math.pow(2, emptyCols(b, to)); }
  // Length of the run (down in rank, colours swapping) on top of column i.
  function runLen(col) {
    var n = col.length ? 1 : 0;
    while (n < col.length && fits(col[col.length - n], col[col.length - n - 1])) n++;
    return n;
  }
  function cardsAt(b, p) {
    if (p < CELL) return b.cols[p];
    if (p < HOME) return b.cells[p - CELL] == null ? [] : [b.cells[p - CELL]];
    return [];
  }

  // Why the move [from, to, n] is not allowed, or '' when it is.
  function check(b, from, to, n) {
    n = n || 1;
    if (!(from >= 0 && from < HOME) || !(to >= 0 && to < 16) || from === to || !(n >= 1)) return 'pick';
    var src = cardsAt(b, from);
    if (src.length < n) return 'pick';
    if (n > 1 && (from >= CELL || runLen(src) < n)) return 'run';
    var c = src[src.length - n];
    if (to >= HOME) return n === 1 && suit(c) === to - HOME && b.home[to - HOME] === rank(c) - 1 ? '' : 'home';
    if (to >= CELL) return n === 1 && b.cells[to - CELL] == null ? '' : n > 1 ? 'one' : 'full';
    var dst = b.cols[to];
    if (dst.length && !fits(c, dst[dst.length - 1])) return 'fit';
    if (n > maxRun(b, to)) return 'many';
    return '';
  }
  // Do the move on b (changes b). Caller has checked it.
  function apply(b, from, to, n) {
    n = n || 1;
    var cards;
    if (from < CELL) cards = b.cols[from].splice(b.cols[from].length - n, n);
    else { cards = [b.cells[from - CELL]]; b.cells[from - CELL] = null; }
    if (to >= HOME) b.home[to - HOME]++;
    else if (to >= CELL) b.cells[to - CELL] = cards[0];
    else Array.prototype.push.apply(b.cols[to], cards);
  }
  function won(b) { return b.home[0] + b.home[1] + b.home[2] + b.home[3] === 52; }
  // Every column runs down in rank from the bottom: nothing is stuck, it can all go home.
  function sorted(b) {
    for (var i = 0; i < 8; i++) {
      var c = b.cols[i];
      for (var k = 1; k < c.length; k++) if (rank(c[k]) > rank(c[k - 1])) return false;
    }
    return true;
  }
  // A card may go home by itself when no card in play could still want to sit on it.
  function safe(b, c) {
    var r = rank(c);
    if (b.home[suit(c)] !== r - 1) return false;
    if (r <= 2) return true;
    return red(c) ? b.home[0] >= r - 1 && b.home[3] >= r - 1 : b.home[1] >= r - 1 && b.home[2] >= r - 1;
  }
  // Send safe cards home (or all of them once sorted). Returns the auto moves done, in order.
  function settle(b) {
    var done = [], again = true;
    var all = sorted(b);
    while (again) {
      again = false;
      for (var p = 0; p < HOME; p++) {
        var src = cardsAt(b, p);
        if (!src.length) continue;
        var c = src[src.length - 1];
        if (b.home[suit(c)] === rank(c) - 1 && (all || safe(b, c))) {
          apply(b, p, HOME + suit(c), 1);
          done.push([p, HOME + suit(c), 1]);
          again = true;
        }
      }
    }
    return done;
  }

  // Every allowed move. Runs: each length that fits a non-empty column; to an empty column,
  // each length (the longest first). One card to the first empty cell only.
  function moves(b) {
    var out = [], ec = emptyCells(b), firstCell = b.cells.indexOf(null);
    for (var p = 0; p < HOME; p++) {
      var src = cardsAt(b, p);
      if (!src.length) continue;
      var top = src[src.length - 1];
      if (b.home[suit(top)] === rank(top) - 1) out.push([p, HOME + suit(top), 1]);
      var run = p < CELL ? runLen(src) : 1;
      for (var t = 0; t < 8; t++) {
        if (t === p) continue;
        var dst = b.cols[t];
        if (dst.length) {
          var under = dst[dst.length - 1];
          // Only one length can fit: the card a rank below `under`.
          for (var n = 1; n <= run; n++) {
            if (fits(src[src.length - n], under)) { if (n <= (ec + 1) * Math.pow(2, emptyCols(b, t))) out.push([p, t, n]); break; }
          }
        } else if (!(p < CELL && src.length === run)) {
          // Moving a whole column to an empty one gains nothing.
          var lim = Math.min(run, (ec + 1) * Math.pow(2, emptyCols(b, t)));
          for (var m = lim; m >= 1; m--) out.push([p, t, m]);
        }
      }
      if (p < CELL && firstCell >= 0) out.push([p, CELL + firstCell, 1]);
    }
    return out;
  }

  // ---- small solver ----
  // Best-first search over boards, each board seen once (cells and columns in any order count as one).
  // Gives a list of moves (each followed by settle) or null when it gives up after `limit` boards.
  function key(b) {
    var cs = b.cells.map(function (c) { return c == null ? 99 : c; }).sort(function (x, y) { return x - y; });
    var cols = b.cols.map(function (c) { return String.fromCharCode.apply(null, c.map(function (x) { return x + 48; })); }).sort();
    return cs.join(',') + '|' + cols.join('|');
  }
  // Lower is better: cards not home, plus cards sitting on a lower card of a column, plus full cells.
  function score(b) {
    var h = (52 - (b.home[0] + b.home[1] + b.home[2] + b.home[3])) * 3;
    for (var i = 0; i < 8; i++) {
      var c = b.cols[i];
      // Each card above the lowest card still to go home in its column is in the way.
      var lowAt = -1, low = 99;
      for (var k = 0; k < c.length; k++) {
        var need = rank(c[k]) - b.home[suit(c[k])];
        if (need < low) { low = need; lowAt = k; }
      }
      if (lowAt >= 0) h += (c.length - 1 - lowAt) * 2;
      h += c.length - runLen(c);
    }
    h += 4 - emptyCells(b);
    h -= emptyCols(b, -1) * 2;
    return h;
  }
  function Heap() { this.a = []; }
  Heap.prototype.push = function (x) {
    var a = this.a, i = a.length;
    a.push(x);
    while (i > 0) { var p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; var t = a[p]; a[p] = a[i]; a[i] = t; i = p; }
  };
  Heap.prototype.pop = function () {
    var a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      var i = 0;
      for (;;) {
        var l = 2 * i + 1, r = l + 1, m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break;
        var t = a[m]; a[m] = a[i]; a[i] = t; i = m;
      }
    }
    return top;
  };
  function solve(start, limit) {
    limit = limit || LIMIT;
    var b0 = clone(start);
    settle(b0);
    if (won(b0)) return [];
    var seen = Object.create(null), heap = new Heap(), count = 0;
    seen[key(b0)] = 1;
    heap.push({ b: b0, f: score(b0), path: null, g: 0 });
    while (heap.a.length && count < limit) {
      var node = heap.pop(), list = moves(node.b);
      count++;
      for (var i = 0; i < list.length; i++) {
        var mv = list[i], nb = clone(node.b);
        apply(nb, mv[0], mv[1], mv[2]);
        settle(nb);
        var k = key(nb);
        if (seen[k]) continue;
        seen[k] = 1;
        var path = { mv: mv, up: node.path };
        if (won(nb)) {
          var out = [];
          for (var q = path; q; q = q.up) out.unshift(q.mv);
          return out;
        }
        // The moves made count too: it keeps answers short and finds more of them.
        heap.push({ b: nb, f: score(nb) + (node.g + 1), path: path, g: node.g + 1 });
      }
    }
    return null;
  }

  // ---- deals and codes ----
  // S-01234. The seed shuffles; a deal the solver cannot finish is shuffled again (tries counts them).
  function formatCode(seed) {
    var s = String(seed);
    while (s.length < 5) s = '0' + s;
    return 'S-' + s;
  }
  function parseCode(text) {
    var m = /^\s*(?:S\s*[-\s#]?|#)?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var seed = parseInt(m[1], 10);
    return { seed: seed, code: formatCode(seed) };
  }
  // known: the tries a save already found, so a reload need not solve again.
  function dealFor(seed, known) {
    var rng = mulberry32((seed * 2654435761 + 17) >>> 0);
    if (known >= 1 && known <= 20) {
      for (var k = 1; k < known; k++) shuffle(rng);
      return { cols: dealCols(shuffle(rng)), tries: known, answer: null };
    }
    for (var tries = 1; tries <= 20; tries++) {
      var cols = dealCols(shuffle(rng)), sol = solve(fresh(cols), LIMIT);
      if (sol) return { cols: cols, tries: tries, answer: sol };
    }
    return null;
  }
  function fromCode(text, known) {
    var c = parseCode(text);
    if (!c) return null;
    var d = dealFor(c.seed, known);
    if (!d) return null;
    d.code = c.code; d.seed = c.seed;
    return d;
  }
  function randomCode(rnd) { return formatCode(Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function dateKey(date) {
    var d = date || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  // Same for everyone on that local date, no network (FNV hash, like Letter Sums).
  function dailyCode(date) {
    var s = dateKey(date) + 'SS', h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(h % MAX_SEED);
  }

  // ---- play ----
  // Rebuild the board from the deal and the saved moves. Stops at the first bad move.
  // ok: moves that replayed; auto: for each move, the cards that went home by themselves after it.
  function replay(deal, list) {
    var b = fresh(deal.cols), ok = 0, auto = [];
    settle(b);
    for (var k = 0; k < (list || []).length; k++) {
      var m = list[k];
      if (!Array.isArray(m) || check(b, m[0], m[1], m[2] || 1)) break;
      apply(b, m[0], m[1], m[2] || 1);
      auto.push(settle(b));
      ok++;
    }
    return { board: b, ok: ok, auto: auto, won: won(b) };
  }
  // Where a tapped card should go: home, then a column it fits on, then an empty column, then a cell.
  // p is the pile, k the card's place in it (a run from k to the top moves). Returns a move or null.
  function bestMove(b, p, k) {
    var src = cardsAt(b, p);
    if (p >= HOME || k < 0 || k >= src.length) return null;
    var n = src.length - k, c = src[k], t;
    if (n === 1 && !check(b, p, HOME + suit(c), 1)) return [p, HOME + suit(c), 1];
    // A column it fits on: the longest run there first (it keeps runs together).
    var best = null, bestLen = -1;
    for (t = 0; t < 8; t++) {
      if (t === p || !b.cols[t].length || check(b, p, t, n)) continue;
      var len = runLen(b.cols[t]);
      if (len > bestLen) { best = t; bestLen = len; }
    }
    if (best != null) return [p, best, n];
    // An empty column, unless the card is alone in a column already (or in a cell, when a cell holds it fine).
    if (!(p < CELL && k === 0)) for (t = 0; t < 8; t++) if (t !== p && !b.cols[t].length && !check(b, p, t, n)) return [p, t, n];
    if (p < CELL && n === 1) { var e = b.cells.indexOf(null); if (e >= 0) return [p, CELL + e, 1]; }
    return null;
  }
  function stuck(b) { return !won(b) && moves(b).length === 0; }

  var SuitSort = {
    MAX_SEED: MAX_SEED, LIMIT: LIMIT, RANKS: RANKS, SUITS: SUITS, CELL: CELL, HOME: HOME,
    suit: suit, rank: rank, red: red, name: name, fits: fits, mulberry32: mulberry32, shuffle: shuffle,
    dealCols: dealCols, fresh: fresh, clone: clone, emptyCells: emptyCells, emptyCols: emptyCols, maxRun: maxRun,
    runLen: runLen, cardsAt: cardsAt, check: check, apply: apply, won: won, sorted: sorted, safe: safe, settle: settle,
    moves: moves, solve: solve, formatCode: formatCode, parseCode: parseCode, dealFor: dealFor, fromCode: fromCode,
    randomCode: randomCode, dateKey: dateKey, dailyCode: dailyCode, replay: replay, bestMove: bestMove, stuck: stuck
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SuitSort;
  else root.SuitSort = SuitSort;
})(typeof window !== 'undefined' ? window : globalThis);
