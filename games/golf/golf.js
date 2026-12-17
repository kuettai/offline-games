// Golf solitaire rules, no DOM. 35 cards in 7 columns of 5, all face up; 16 in the stock, 1 on the waste.
// A card is 0-51: suit = c / 13 (0 spades, 1 hearts, 2 diamonds, 3 clubs), rank = c % 13 + 1 (1 A .. 13 K).
// Play the bottom card of a column (the last one, nearest you) onto the waste when it is one rank up or
// down from the waste's top card. Suit does not matter. K and A do not touch, unless wrap is on.
// Draw a stock card onto the waste when you want or when stuck. The round ends when all 35 are gone
// or the stock is empty and nothing fits.
// Score: cards left in the columns (lower is better). Clearing all 35 scores minus the stock left.
//
// Deal: { cols: [7 arrays of 5, top first], stock: [16, the next card first], start: the first waste card }
// Moves: a column number 0-6 (play its bottom card) or 'd' (draw). Saves keep only the code and the moves.
// A deal comes from a seed. Deals the solver cannot clear are skipped: the seed shuffles again,
// so every deal can be cleared (without wrap; wrap only adds moves).
(function (root) {
  'use strict';
  var MAX_SEED = 100000;
  var RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
  var COLS = 7, ROWS = 5, STOCK = 16, HOLES = 9;

  function suit(c) { return Math.floor(c / 13); }
  function rank(c) { return c % 13 + 1; }
  function red(c) { var s = suit(c); return s === 1 || s === 2; }
  function name(c) { return RANKS[rank(c)] + ' of ' + SUITS[suit(c)]; }
  // Card c may go on the waste card w: one rank apart. wrap: K and A touch too.
  function fits(c, w, wrap) {
    var d = Math.abs(rank(c) - rank(w));
    return d === 1 || (!!wrap && d === 12);
  }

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
  // Deal row by row across the 7 columns; the next card starts the waste, the last 16 are the stock.
  function dealOf(deck) {
    var cols = [[], [], [], [], [], [], []];
    for (var i = 0; i < COLS * ROWS; i++) cols[i % COLS].push(deck[i]);
    return { cols: cols, start: deck[35], stock: deck.slice(36) };
  }

  // The board: { cols, stock (cards still to draw, next first), waste (bottom first), streak, best }.
  function fresh(deal) {
    return { cols: deal.cols.map(function (c) { return c.slice(); }), stock: deal.stock.slice(), waste: [deal.start], streak: 0, best: 0 };
  }
  function top(b) { return b.waste[b.waste.length - 1]; }
  function left(b) { var n = 0; for (var i = 0; i < COLS; i++) n += b.cols[i].length; return n; }
  // Why move m is not allowed, or '' when it is.
  function check(b, m, wrap) {
    if (m === 'd') return b.stock.length ? '' : 'empty';
    if (!(m >= 0 && m < COLS) || m !== Math.floor(m)) return 'pick';
    var col = b.cols[m];
    if (!col.length) return 'pick';
    return fits(col[col.length - 1], top(b), wrap) ? '' : 'fit';
  }
  // Do move m on b (changes b). Caller has checked it.
  function apply(b, m) {
    if (m === 'd') { b.waste.push(b.stock.shift()); b.streak = 0; return; }
    b.waste.push(b.cols[m].pop());
    b.streak++;
    if (b.streak > b.best) b.best = b.streak;
  }
  function cleared(b) { return left(b) === 0; }
  function plays(b, wrap) {
    var out = [];
    for (var i = 0; i < COLS; i++) if (!check(b, i, wrap)) out.push(i);
    return out;
  }
  // The round is over: all cleared, or no stock and nothing fits.
  function over(b, wrap) { return cleared(b) || (!b.stock.length && !plays(b, wrap).length); }
  function score(b) { var n = left(b); return n ? n : 0 - b.stock.length; }

  // ---- solver ----
  // Depth-first search for a line that clears all 35, each board tried once. A board is the column heights,
  // the cards drawn and the waste top's rank (suit never matters): the rest follows from the deal.
  // Column plays are tried before a draw. It gives up after `limit` boards (aborted).
  // Hints search up to LIMIT boards (about 0.1 s on a laptop). A new deal searches less (DEAL_LIMIT, about
  // 15 ms a try): about 1 shuffle in 5 finds a clear that fast, so a deal takes about 0.1 s.
  var LIMIT = 300000, DEAL_LIMIT = 60000, TRIES = 80;
  function Solver(deal, wrap, limit) {
    this.cols = deal.cols; this.stock = deal.stock; this.wrap = !!wrap;
    this.limit = limit || LIMIT; this.dead = new Set(); this.count = 0; this.aborted = false;
  }
  // h: heights (array of 7, changed and put back), s: cards drawn, w: waste top card.
  // Returns the moves that clear from here, in order, or null.
  Solver.prototype.clear = function (h, s, w) {
    var n = h[0] + h[1] + h[2] + h[3] + h[4] + h[5] + h[6];
    if (!n) return [];
    var k = 0, i;
    for (i = 0; i < COLS; i++) k = k * 6 + h[i];
    k = (k * 17 + s) * 13 + w % 13;
    if (this.dead.has(k)) return null;
    if (++this.count > this.limit) { this.aborted = true; return null; }
    for (i = 0; i < COLS; i++) {
      if (!h[i]) continue;
      var c = this.cols[i][h[i] - 1];
      if (!fits(c, w, this.wrap)) continue;
      h[i]--;
      var got = this.clear(h, s, c);
      h[i]++;
      if (got) { got.unshift(i); return got; }
      if (this.aborted) return null;
    }
    if (s < STOCK) {
      var g2 = this.clear(h, s + 1, this.stock[s]);
      if (g2) { g2.unshift('d'); return g2; }
      if (this.aborted) return null;
    }
    this.dead.add(k);
    return null;
  };
  // A line that clears board b: { line: moves or null, sure: the search finished }.
  // line null and sure: b can no longer be cleared.
  function solve(deal, b, wrap, limit) {
    var sv = new Solver(deal, wrap, limit);
    var line = sv.clear(b.cols.map(function (c) { return c.length; }), STOCK - b.stock.length, top(b));
    return { line: line, sure: !sv.aborted, count: sv.count };
  }
  // The move to suggest: the first of a clearing line; else the play that leaves the most plays after it,
  // else a draw. move null when the round is over.
  function hint(deal, b, wrap, limit) {
    if (over(b, wrap)) return { move: null, clearable: false, sure: true };
    var r = solve(deal, b, wrap, limit);
    if (r.line && r.line.length) return { move: r.line[0], clearable: true, sure: true };
    var list = plays(b, wrap), bestM = null, bestN = -1;
    list.forEach(function (m) {
      var nb = { cols: b.cols.map(function (c) { return c.slice(); }), stock: b.stock.slice(), waste: b.waste.slice(), streak: 0, best: 0 };
      apply(nb, m);
      var nn = plays(nb, wrap).length;
      if (nn > bestN) { bestN = nn; bestM = m; }
    });
    if (bestM == null) bestM = 'd';
    return { move: bestM, clearable: false, sure: r.sure };
  }

  // ---- deals and codes ----
  // G-01234. The seed shuffles; a deal that cannot be cleared is shuffled again (tries counts them).
  function formatCode(seed) {
    var s = String(seed);
    while (s.length < 5) s = '0' + s;
    return 'G-' + s;
  }
  function parseCode(text) {
    var m = /^\s*(?:G\s*[-\s#]?|#)?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var seed = parseInt(m[1], 10);
    return { seed: seed, code: formatCode(seed) };
  }
  // known: the tries a save already found, so a reload need not solve again.
  function dealFor(seed, known) {
    var rng = mulberry32((seed * 2654435761 + 29) >>> 0);
    if (known >= 1 && known <= TRIES) {
      for (var k = 1; k < known; k++) shuffle(rng);
      var d0 = dealOf(shuffle(rng)); d0.tries = known;
      return d0;
    }
    for (var tries = 1; tries <= TRIES; tries++) {
      var d = dealOf(shuffle(rng));
      var r = solve(d, fresh(d), false, DEAL_LIMIT);
      if (r.line) { d.tries = tries; d.answer = r.line; return d; }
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
  // Hole n (1-9) of a 9-hole game that starts with code: the seed steps on by 7919 each hole.
  function holeCode(code, n) {
    var c = parseCode(code);
    return c ? formatCode((c.seed + (n - 1) * 7919) % MAX_SEED) : null;
  }
  function randomCode(rnd) { return formatCode(Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function dateKey(date) {
    var d = date || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  // Same for everyone on that local date, no network (FNV hash).
  function dailyCode(date) {
    var s = dateKey(date) + 'GO', h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(h % MAX_SEED);
  }

  // ---- play ----
  // Rebuild the board from the deal and the saved moves. Stops at the first bad move.
  function replay(deal, list, wrap) {
    var b = fresh(deal), ok = 0;
    for (var k = 0; k < (list || []).length; k++) {
      var m = list[k];
      if (over(b, wrap) || check(b, m, wrap)) break;
      apply(b, m);
      ok++;
    }
    return { board: b, ok: ok, over: over(b, wrap), cleared: cleared(b) };
  }
  // Undo goes back over column plays only: a draw showed the next card, so it stays.
  function canUndo(list) { return !!(list && list.length && list[list.length - 1] !== 'd'); }

  var Golf = {
    MAX_SEED: MAX_SEED, RANKS: RANKS, SUITS: SUITS, COLS: COLS, ROWS: ROWS, STOCK: STOCK, HOLES: HOLES,
    suit: suit, rank: rank, red: red, name: name, fits: fits, mulberry32: mulberry32, shuffle: shuffle, dealOf: dealOf,
    fresh: fresh, top: top, left: left, check: check, apply: apply, cleared: cleared, plays: plays, over: over, score: score,
    LIMIT: LIMIT, Solver: Solver, solve: solve, hint: hint, formatCode: formatCode, parseCode: parseCode, dealFor: dealFor,
    fromCode: fromCode, holeCode: holeCode, randomCode: randomCode, dateKey: dateKey, dailyCode: dailyCode,
    replay: replay, canUndo: canUndo
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Golf;
  else root.Golf = Golf;
})(typeof window !== 'undefined' ? window : globalThis);
