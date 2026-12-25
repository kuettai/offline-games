// Klondike rules, no DOM. 52 cards: 7 columns (1..7 cards, only the top face up), a stock of 24, a waste, 4 home piles.
// A card is 0-51: suit = c / 13 (0 spades, 1 hearts, 2 diamonds, 3 clubs), rank = c % 13 + 1 (1 A .. 13 K).
// Hearts and diamonds are red. In a column a card goes on one a rank higher, of the other colour; only a K
// goes in an empty column. When a column's face-up cards are all gone, the card under them turns over.
//
// Board: { cols: [7 arrays, bottom first], down: [7 counts of face-down cards at the bottom],
//          stock: [top last], waste: [top last], home: [4 ranks done, by suit], draw: 1 | 3, passes, score }
// A move is [from, to, n]: piles are 0-6 columns, 7 stock, 8 waste, 9-12 home. [7, 8, 0] turns the stock
// (draw 1 or 3 cards, or turn the waste back over when the stock is empty). n cards (a face-up run) move together.
// Once every column card is face up, the rest go home by themselves (settle) when that wins.
// A deal comes from a seed. Deals the small solver (it sees every card, Draw 1) cannot finish are skipped:
// the seed shuffles again. Saves keep only the code, the draw mode and the moves; the board is rebuilt from them.
(function (root) {
  'use strict';
  var MAX_SEED = 100000;
  var RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
  var STOCK = 7, WASTE = 8, HOME = 9;
  var DRAW = [STOCK, WASTE, 0];
  // Boards the solver looks at before it gives up on a deal.
  var LIMIT = 20000;
  // Standard score (no time bonus): to home +10, waste to a column +5, a card turned over +5,
  // home back to a column -15, turning the waste back over -100 (Draw 1) or -20 (Draw 3). Never below 0.
  var PTS = { home: 10, waste: 5, flip: 5, back: -15, redeal1: -100, redeal3: -20 };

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
  // Deal row by row: column j gets j + 1 cards, the last one face up. The other 24 are the stock (top last).
  function dealCols(deck) {
    var cols = [[], [], [], [], [], [], []], n = 0;
    for (var i = 0; i < 7; i++) for (var j = i; j < 7; j++) cols[j].push(deck[n++]);
    return { cols: cols, stock: deck.slice(n) };
  }
  function fresh(deal, draw) {
    return { cols: deal.cols.map(function (c) { return c.slice(); }), down: [0, 1, 2, 3, 4, 5, 6],
      stock: deal.stock.slice(), waste: [], home: [0, 0, 0, 0], draw: draw === 3 ? 3 : 1, passes: 0, score: 0 };
  }
  function clone(b) {
    return { cols: b.cols.map(function (c) { return c.slice(); }), down: b.down.slice(), stock: b.stock.slice(),
      waste: b.waste.slice(), home: b.home.slice(), draw: b.draw, passes: b.passes, score: b.score };
  }
  // The face-up cards a pile offers: a column's face-up part, the waste's top, a home pile's top.
  function cardsAt(b, p) {
    if (p < STOCK) return b.cols[p];
    if (p === WASTE) return b.waste;
    if (p === STOCK) return b.stock;
    var s = p - HOME;
    return b.home[s] ? [s * 13 + b.home[s] - 1] : [];
  }
  function faceUp(b, p) { return p < STOCK ? b.cols[p].length - b.down[p] : p === STOCK ? 0 : cardsAt(b, p).length ? 1 : 0; }
  function canDraw(b) { return b.stock.length > 0 || b.waste.length > 0; }

  // Why the move [from, to, n] is not allowed, or '' when it is.
  function check(b, from, to, n) {
    if (from === STOCK) return to === WASTE && !n ? (canDraw(b) ? '' : 'empty') : 'pick';
    n = n || 1;
    if (!(from >= 0 && from < 13) || !(to >= 0 && to < 13) || from === to || to === STOCK || to === WASTE || !(n >= 1)) return 'pick';
    var src = cardsAt(b, from);
    if (!src.length) return 'pick';
    if (n > faceUp(b, from)) return from < STOCK && n <= src.length ? 'down' : 'pick';
    var c = src[src.length - n];
    if (to >= HOME) {
      if (from >= HOME) return 'pick';
      return n === 1 && suit(c) === to - HOME && b.home[to - HOME] === rank(c) - 1 ? '' : n > 1 ? 'one' : 'home';
    }
    var dst = b.cols[to];
    if (!dst.length) return rank(c) === 13 ? '' : 'king';
    return fits(c, dst[dst.length - 1]) ? '' : 'fit';
  }
  function add(b, pts) { b.score = Math.max(0, b.score + pts); }
  // Do the move on b (changes b). Caller has checked it. free: no redeal cost (the auto-finish).
  function apply(b, from, to, n, free) {
    if (from === STOCK) {
      if (b.stock.length) {
        for (var i = 0; i < b.draw && b.stock.length; i++) b.waste.push(b.stock.pop());
      } else {
        b.stock = b.waste.reverse(); b.waste = []; b.passes++;
        if (!free) add(b, b.draw === 3 ? PTS.redeal3 : PTS.redeal1);
      }
      return;
    }
    n = n || 1;
    var cards;
    if (from < STOCK) cards = b.cols[from].splice(b.cols[from].length - n, n);
    else if (from === WASTE) cards = [b.waste.pop()];
    else { cards = [(from - HOME) * 13 + b.home[from - HOME] - 1]; b.home[from - HOME]--; }
    if (to >= HOME) { b.home[to - HOME]++; add(b, PTS.home); }
    else {
      Array.prototype.push.apply(b.cols[to], cards);
      if (from === WASTE) add(b, PTS.waste);
      else if (from >= HOME) add(b, PTS.back);
    }
    if (from < STOCK && b.down[from] > 0 && b.cols[from].length === b.down[from]) { b.down[from]--; add(b, PTS.flip); }
  }
  function won(b) { return b.home[0] + b.home[1] + b.home[2] + b.home[3] === 52; }
  function allUp(b) { for (var i = 0; i < 7; i++) if (b.down[i]) return false; return true; }
  // A card on top of a column or the waste that can go home: [from, to, 1] or null.
  function homeMove(b) {
    for (var p = 0; p <= WASTE; p++) {
      if (p === STOCK) continue;
      var src = cardsAt(b, p);
      if (!src.length) continue;
      var c = src[src.length - 1];
      if (b.home[suit(c)] === rank(c) - 1) return [p, HOME + suit(c), 1];
    }
    return null;
  }
  // Auto-finish: once every column card is face up, send cards home (turning the stock as needed).
  // Only done when it wins; returns the auto moves done, in order (none when it would not finish).
  function settle(b) {
    if (won(b) || !allUp(b)) return [];
    var t = clone(b), done = [], idle = 0;
    while (!won(t)) {
      var m = homeMove(t);
      if (m) { apply(t, m[0], m[1], 1, true); done.push(m); idle = 0; continue; }
      if (!canDraw(t) || idle > t.stock.length + t.waste.length + 2) return [];
      apply(t, STOCK, WASTE, 0, true); done.push(DRAW.slice()); idle++;
    }
    done.forEach(function (mv) { apply(b, mv[0], mv[1], mv[2], true); });
    return done;
  }

  // Good moves, best first (the hint and the solver use them): to home; a face-up run that turns a card over;
  // a K run to an empty column off face-down cards; the waste to a column; a part of a run that lets the
  // card under it go home. all: also moves that empty a column (solver).
  function goodMoves(b, all) {
    var out = [], p, t, src, k, c;
    for (p = 0; p <= WASTE; p++) {
      if (p === STOCK) continue;
      src = cardsAt(b, p);
      if (!src.length) continue;
      c = src[src.length - 1];
      if (b.home[suit(c)] === rank(c) - 1) out.push([p, HOME + suit(c), 1]);
    }
    var empty = -1;
    for (t = 0; t < 7; t++) if (!b.cols[t].length) { empty = t; break; }
    for (p = 0; p < 7; p++) {
      src = b.cols[p];
      if (!src.length) continue;
      k = b.down[p]; c = src[k];
      var n = src.length - k;
      if (rank(c) === 13) {
        if (k > 0 && empty >= 0) out.push([p, empty, n]);
      } else if (k > 0 || all) {
        for (t = 0; t < 7; t++) if (t !== p && b.cols[t].length && fits(c, b.cols[t][b.cols[t].length - 1])) { out.push([p, t, n]); break; }
      }
    }
    if (b.waste.length) {
      c = b.waste[b.waste.length - 1];
      for (t = 0; t < 7; t++) {
        if (b.cols[t].length ? fits(c, b.cols[t][b.cols[t].length - 1]) : rank(c) === 13) { out.push([WASTE, t, 1]); break; }
      }
    }
    for (p = 0; p < 7; p++) {
      src = b.cols[p];
      for (k = b.down[p] + 1; k < src.length; k++) {
        var under = src[k - 1];
        if (b.home[suit(under)] !== rank(under) - 1) continue;
        for (t = 0; t < 7; t++) if (t !== p && b.cols[t].length && fits(src[k], b.cols[t][b.cols[t].length - 1])) { out.push([p, t, src.length - k]); break; }
      }
    }
    return out;
  }
  // The cards that come up on the waste by turning the stock, with no other move (one full pass).
  function reachable(b) {
    var t = clone(b), seen = [], steps = Math.ceil(t.stock.length / t.draw) + 1 + Math.ceil((t.stock.length + t.waste.length) / t.draw);
    if (t.waste.length) seen.push(t.waste[t.waste.length - 1]);
    for (var i = 0; i < steps && canDraw(t); i++) {
      apply(t, STOCK, WASTE, 0, true);
      if (t.waste.length && seen.indexOf(t.waste[t.waste.length - 1]) < 0) seen.push(t.waste[t.waste.length - 1]);
    }
    return seen;
  }
  // A card from the waste could play somewhere (home or a column).
  function playable(b, c) {
    if (b.home[suit(c)] === rank(c) - 1) return true;
    for (var t = 0; t < 7; t++) if (b.cols[t].length ? fits(c, b.cols[t][b.cols[t].length - 1]) : rank(c) === 13) return true;
    return false;
  }
  // One good move for the Hint button, or the stock when a card in it can play; null when nothing helps.
  function hint(b) {
    if (won(b)) return null;
    var g = goodMoves(b, false);
    if (g.length) return g[0];
    var top = b.waste.length ? b.waste[b.waste.length - 1] : -1;
    if (canDraw(b) && reachable(b).some(function (c) { return c !== top && playable(b, c); })) return DRAW.slice();
    return null;
  }
  function stuck(b) { return !won(b) && hint(b) == null; }

  // ---- small solver ----
  // Best-first search over boards, each board seen once. It sees the face-down cards (it checks the deal can be won).
  function key(b) {
    var s = b.home.join(',') + '|' + String.fromCharCode.apply(null, b.stock.map(function (x) { return x + 48; })) + '|' +
      String.fromCharCode.apply(null, b.waste.map(function (x) { return x + 48; }));
    var cols = b.cols.map(function (c, i) { return b.down[i] + ':' + String.fromCharCode.apply(null, c.map(function (x) { return x + 48; })); }).sort();
    return s + '|' + cols.join('|');
  }
  function score(b) {
    var h = (52 - (b.home[0] + b.home[1] + b.home[2] + b.home[3])) * 2;
    for (var i = 0; i < 7; i++) h += b.down[i] * 4;
    return h + b.passes * 3;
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
  // Work done, for the speed test (tests/logic-klondike.test.js): boards taken off the heap plus moves tried.
  // It only counts; it never changes a result.
  var WORK = { u: 0 };
  // A list of moves (each followed by settle) or null when it gives up after `limit` boards.
  function solve(start, limit) {
    limit = limit || LIMIT;
    var b0 = clone(start);
    settle(b0);
    if (won(b0)) return [];
    var seen = Object.create(null), heap = new Heap(), count = 0;
    seen[key(b0)] = 1;
    heap.push({ b: b0, f: score(b0), path: null, g: 0 });
    while (heap.a.length && count < limit) {
      var node = heap.pop(), list = goodMoves(node.b, true);
      if (canDraw(node.b) && node.b.passes < 30) list.push(DRAW.slice());
      count++; WORK.u += 1 + list.length;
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
        heap.push({ b: nb, f: score(nb) + (node.g + 1) * 0.5, path: path, g: node.g + 1 });
      }
    }
    return null;
  }

  // ---- deals and codes ----
  function formatCode(seed) {
    var s = String(seed);
    while (s.length < 5) s = '0' + s;
    return 'K-' + s;
  }
  function parseCode(text) {
    var m = /^\s*(?:K\s*[-\s#]?|#)?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var seed = parseInt(m[1], 10);
    return { seed: seed, code: formatCode(seed) };
  }
  // known: the tries a save already found, so a reload need not solve again.
  function dealFor(seed, known) {
    var rng = mulberry32((seed * 2246822519 + 29) >>> 0), d;
    if (known >= 1 && known <= 30) {
      for (var k = 1; k < known; k++) shuffle(rng);
      d = dealCols(shuffle(rng));
      d.tries = known; d.answer = null;
      return d;
    }
    for (var tries = 1; tries <= 30; tries++) {
      d = dealCols(shuffle(rng));
      var sol = solve(fresh(d, 1), LIMIT);
      if (sol) { d.tries = tries; d.answer = sol; return d; }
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
  // Same for everyone on that local date, no network (FNV hash, like FreeCell).
  function dailyCode(date) {
    var s = dateKey(date) + 'KL', h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(h % MAX_SEED);
  }

  // ---- play ----
  // Rebuild the board from the deal and the saved moves. Stops at the first bad move.
  // ok: moves that replayed; auto: for each move, the moves the auto-finish did after it.
  function replay(deal, list, draw) {
    var b = fresh(deal, draw), ok = 0, auto = [];
    for (var k = 0; k < (list || []).length; k++) {
      var m = list[k];
      if (!Array.isArray(m) || check(b, m[0], m[1], m[2])) break;
      apply(b, m[0], m[1], m[2]);
      auto.push(settle(b));
      ok++;
    }
    return { board: b, ok: ok, auto: auto, won: won(b) };
  }
  // Where a tapped card should go: the stock turns; else home, then a column it fits (the longest run
  // there), then an empty column (a K, not one already alone at the bottom of its column). p is the pile,
  // k the card's place in it (the run from k to the top moves). Returns a move or null.
  function bestMove(b, p, k) {
    if (p === STOCK) return canDraw(b) ? DRAW.slice() : null;
    var src = cardsAt(b, p);
    if (!(p < 13) || k < 0 || k >= src.length) return null;
    if (p === WASTE || p >= HOME) k = src.length - 1;
    var n = src.length - k, c = src[k], t;
    if (n > faceUp(b, p)) return null;
    if (n === 1 && p < HOME && !check(b, p, HOME + suit(c), 1)) return [p, HOME + suit(c), 1];
    var best = null, bestLen = -1;
    for (t = 0; t < 7; t++) {
      if (t === p || !b.cols[t].length || check(b, p, t, n)) continue;
      var len = faceUp(b, t);
      if (len > bestLen) { best = t; bestLen = len; }
    }
    if (best != null) return [p, best, n];
    if (rank(c) === 13 && !(p < STOCK && k === 0)) for (t = 0; t < 7; t++) if (t !== p && !b.cols[t].length) return [p, t, n];
    return null;
  }

  var Klondike = {
    MAX_SEED: MAX_SEED, LIMIT: LIMIT, RANKS: RANKS, SUITS: SUITS, STOCK: STOCK, WASTE: WASTE, HOME: HOME, DRAW: DRAW, PTS: PTS,
    suit: suit, rank: rank, red: red, name: name, fits: fits, mulberry32: mulberry32, shuffle: shuffle,
    dealCols: dealCols, fresh: fresh, clone: clone, cardsAt: cardsAt, faceUp: faceUp, canDraw: canDraw, check: check, apply: apply,
    won: won, allUp: allUp, settle: settle, goodMoves: goodMoves, reachable: reachable, hint: hint, stuck: stuck, solve: solve,
    formatCode: formatCode, parseCode: parseCode, dealFor: dealFor, fromCode: fromCode, randomCode: randomCode,
    dateKey: dateKey, dailyCode: dailyCode, replay: replay, bestMove: bestMove, WORK: WORK
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Klondike;
  else root.Klondike = Klondike;
})(typeof window !== 'undefined' ? window : globalThis);
