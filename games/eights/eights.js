// Crazy Eights rules, no DOM. One deck; 2 players get 7 cards, 3-4 players 5 each.
// A card is 0-51: suit = c / 13 (0 spades, 1 hearts, 2 diamonds, 3 clubs), rank = c % 13 + 1 (1 A .. 13 K).
// Play a card of the asked suit or the top card's rank. An 8 fits anything and names the next suit.
// No card fits: draw (until one fits, or 1 then pass, by option). First to empty the hand wins the round;
// the others add the points left in their hands (8 = 50, J Q K = 10, A = 1, 2-10 = pips). To 100: the
// game ends when someone reaches it and the lowest score wins; or one round only.
//
// State (plain JSON, saved whole): { n, opts: { draw: 'until'|'one', to: 100|0 }, rs (rng state), round,
//   start, hands: [[cards]], stock: [cards, top last], pile: [cards, top last], suit, turn, drew (cards drawn
//   this turn), phase: 'play'|'suit'|'round'|'game', passes, scores, last: {p, kind, c, suit, n}, result,
//   played: [4 suit counts this round], lacks: [[4 bools] a player] (they drew when that suit was asked) }
(function (root) {
  'use strict';
  var RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
  var SUIT1 = ['spade', 'heart', 'diamond', 'club'];

  function suit(c) { return Math.floor(c / 13); }
  function rank(c) { return c % 13 + 1; }
  function red(c) { var s = suit(c); return s === 1 || s === 2; }
  function name(c) { return RANKS[rank(c)] + ' of ' + SUITS[suit(c)]; }
  function points(c) { var r = rank(c); return r === 8 ? 50 : r > 10 ? 10 : r; }
  function handPoints(h) { var t = 0; for (var i = 0; i < h.length; i++) t += points(h[i]); return t; }

  // mulberry32, its state kept in the game so a reload goes on the same way.
  function rnd(st) {
    st.rs = (st.rs + 0x6D2B79F5) >>> 0;
    var t = st.rs;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(st, d) {
    for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(rnd(st) * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; }
    return d;
  }

  function create(n, opts, seed) {
    n = Math.max(2, Math.min(4, n | 0 || 2));
    opts = opts || {};
    var st = { n: n, opts: { draw: opts.draw === 'one' ? 'one' : 'until', to: opts.to === 0 ? 0 : 100 },
      rs: (seed == null ? Math.floor(Math.random() * 4294967296) : seed) >>> 0, round: 0, start: -1,
      scores: [], result: null };
    for (var i = 0; i < n; i++) st.scores.push(0);
    deal(st);
    return st;
  }
  // A new round: shuffle, deal, flip a start card (an 8 goes back in the stock).
  function deal(st) {
    var d = [], i;
    for (i = 0; i < 52; i++) d.push(i);
    shuffle(st, d);
    var k = st.n === 2 ? 7 : 5;
    st.hands = [];
    for (i = 0; i < st.n; i++) st.hands.push([]);
    for (var r = 0; r < k; r++) for (i = 0; i < st.n; i++) st.hands[i].push(d.pop());
    while (rank(d[d.length - 1]) === 8) {
      var e = d.pop(), at = Math.floor(rnd(st) * d.length);
      d.splice(at, 0, e);
    }
    st.pile = [d.pop()];
    st.stock = d;
    st.suit = suit(st.pile[0]);
    st.round++;
    st.start = (st.start + 1) % st.n;
    st.turn = st.start;
    st.drew = 0; st.passes = 0;
    st.phase = 'play';
    st.last = null;
    st.played = [0, 0, 0, 0];
    st.played[st.suit]++;
    st.lacks = [];
    for (i = 0; i < st.n; i++) st.lacks.push([false, false, false, false]);
    return st;
  }
  function top(st) { return st.pile[st.pile.length - 1]; }
  function fits(st, c) { return rank(c) === 8 || suit(c) === st.suit || rank(c) === rank(top(st)); }
  function legal(st, p) {
    if (p == null) p = st.turn;
    var h = st.hands[p], out = [];
    for (var i = 0; i < h.length; i++) if (fits(st, h[i])) out.push(h[i]);
    return out;
  }
  // Cards left to draw: the stock, plus the pile under its top (shuffled in when the stock runs out).
  function drawable(st) { return st.stock.length + st.pile.length - 1; }
  function canDraw(st) {
    if (st.phase !== 'play' || legal(st).length || !drawable(st)) return false;
    return st.opts.draw === 'until' || st.drew === 0;
  }
  function canPass(st) {
    if (st.phase !== 'play') return false;
    if (st.opts.draw === 'one' && st.drew > 0) return true;
    return !legal(st).length && !drawable(st);
  }

  // Each move returns '' when done, or a reason word when it is not allowed (nothing changes).
  function play(st, c) {
    if (st.phase !== 'play') return 'phase';
    var h = st.hands[st.turn], i = h.indexOf(c);
    if (i < 0) return 'card';
    if (!fits(st, c)) return 'fit';
    h.splice(i, 1);
    st.pile.push(c);
    st.played[suit(c)]++;
    st.lacks[st.turn][suit(c)] = false;
    st.passes = 0;
    st.last = { p: st.turn, kind: 'play', c: c };
    if (rank(c) === 8 && h.length) { st.phase = 'suit'; return ''; }
    st.suit = suit(c);
    if (!h.length) { endRound(st, st.turn); return ''; }
    next(st);
    return '';
  }
  function pickSuit(st, s) {
    if (st.phase !== 'suit' || !(s >= 0 && s < 4)) return 'phase';
    st.suit = s | 0;
    st.last = { p: st.turn, kind: 'play', c: top(st), suit: st.suit };
    st.phase = 'play';
    next(st);
    return '';
  }
  function draw(st) {
    if (!canDraw(st)) return legal(st).length ? 'fits' : 'draw';
    if (!st.stock.length) {
      var t = st.pile.pop();
      st.stock = shuffle(st, st.pile);
      st.pile = [t];
    }
    if (st.drew === 0) st.lacks[st.turn][st.suit] = true;
    var c = st.stock.pop();
    st.hands[st.turn].push(c);
    st.drew++;
    st.last = { p: st.turn, kind: 'draw', c: c, n: st.drew };
    return '';
  }
  function pass(st) {
    if (!canPass(st)) return 'pass';
    st.last = { p: st.turn, kind: 'pass' };
    st.passes++;
    // Nobody can play or draw: the round is blocked; fewest points wins it.
    if (st.passes >= st.n && !drawable(st)) {
      var best = 0;
      for (var i = 1; i < st.n; i++) if (handPoints(st.hands[i]) < handPoints(st.hands[best])) best = i;
      endRound(st, best, true);
      return '';
    }
    next(st);
    return '';
  }
  function next(st) { st.turn = (st.turn + 1) % st.n; st.drew = 0; }

  function endRound(st, w, blocked) {
    var add = [];
    for (var i = 0; i < st.n; i++) {
      add.push(i === w ? 0 : handPoints(st.hands[i]));
      st.scores[i] += add[i];
    }
    st.phase = 'round';
    st.result = { winner: w, add: add, blocked: !!blocked, game: null };
    var over = !st.opts.to || st.scores.some(function (x) { return x >= st.opts.to; });
    if (over) {
      var g = 0;
      if (st.opts.to) for (i = 1; i < st.n; i++) if (st.scores[i] < st.scores[g]) g = i;
      st.result.game = st.opts.to ? g : w;
      st.phase = 'game';
    }
  }
  function nextRound(st) {
    if (st.phase !== 'round') return 'phase';
    st.result = null;
    deal(st);
    return '';
  }

  // ---- computer players ----
  // A move: { t: 'play', c, s (the suit for an 8) } | { t: 'draw' } | { t: 'pass' }.
  function suitCounts(h) {
    var n = [0, 0, 0, 0];
    for (var i = 0; i < h.length; i++) if (rank(h[i]) !== 8) n[suit(h[i])]++;
    return n;
  }
  function bestSuit(st, p, level, rng) {
    var h = st.hands[p].slice(), n;
    var i8 = h.indexOf(top(st));
    if (i8 >= 0) h.splice(i8, 1);
    n = suitCounts(h);
    if (level === 'easy') return Math.floor(rng() * 4);
    var nx = (p + 1) % st.n, best = 0, bs = -1;
    for (var s = 0; s < 4; s++) {
      var v = n[s] * 10 + (level === 'hard' && st.lacks[nx][s] ? 15 : 0) - (level === 'hard' ? st.played[s] * 0.1 : 0);
      if (v > bs) { bs = v; best = s; }
    }
    return best;
  }
  function botMove(st, level, rng) {
    rng = rng || Math.random;
    var p = st.turn;
    if (st.phase === 'suit') return { t: 'suit', s: bestSuit(st, p, level, rng) };
    var L = legal(st, p);
    if (!L.length) return canDraw(st) ? { t: 'draw' } : { t: 'pass' };
    var pick;
    if (level === 'easy') pick = L[Math.floor(rng() * L.length)];
    else {
      var h = st.hands[p], n = suitCounts(h), nx = (p + 1) % st.n, near = st.hands[nx].length <= 2;
      var plain = L.filter(function (c) { return rank(c) !== 8; });
      var eights = L.filter(function (c) { return rank(c) === 8; });
      var score = function (c) {
        var s = suit(c), v = n[s] * 10;
        if (level === 'hard') {
          v += points(c) * 0.8;                       // dump high cards first
          if (st.lacks[nx][s]) v += 25;               // the next player has none of it
          if (s !== st.suit && n[s] < n[st.suit]) v -= 5;
        }
        return v;
      };
      if (plain.length && !(level === 'hard' && near && eights.length && h.length <= 3)) {
        pick = plain[0];
        for (var i = 1; i < plain.length; i++) if (score(plain[i]) > score(pick)) pick = plain[i];
      } else pick = eights.length ? eights[0] : plain[0];
    }
    var m = { t: 'play', c: pick };
    if (rank(pick) === 8) {
      var copy = { hands: st.hands, pile: st.pile.concat([pick]), n: st.n, lacks: st.lacks, played: st.played };
      m.s = bestSuit(copy, p, level, rng);
    }
    return m;
  }
  // Do a bot move on st.
  function doBot(st, m) {
    if (m.t === 'suit') return pickSuit(st, m.s);
    if (m.t === 'draw') return draw(st);
    if (m.t === 'pass') return pass(st);
    var e = play(st, m.c);
    if (!e && st.phase === 'suit') e = pickSuit(st, m.s);
    return e;
  }
  // One whole game between bots (for tests): levels a player, returns st.
  function simGame(levels, opts, seed) {
    var st = create(levels.length, opts, seed), guard = 0;
    var r = { rs: (seed * 7 + 1) >>> 0 }, rng = function () { return rnd(r); };
    while (st.phase !== 'game' && guard++ < 20000) {
      if (st.phase === 'round') { nextRound(st); continue; }
      var e = doBot(st, botMove(st, levels[st.turn], rng));
      if (e) throw new Error('bot move refused: ' + e);
    }
    return st;
  }
  function valid(st) {
    if (!st || typeof st !== 'object' || !(st.n >= 2 && st.n <= 4) || !Array.isArray(st.hands) || st.hands.length !== st.n) return false;
    if (!Array.isArray(st.stock) || !Array.isArray(st.pile) || !st.pile.length || !Array.isArray(st.scores)) return false;
    var seen = {}, all = st.stock.concat(st.pile);
    st.hands.forEach(function (h) { all = all.concat(h); });
    if (all.length !== 52) return false;
    for (var i = 0; i < 52; i++) { var c = all[i]; if (!(c >= 0 && c < 52) || seen[c]) return false; seen[c] = 1; }
    return ['play', 'suit', 'round', 'game'].indexOf(st.phase) >= 0 && st.turn >= 0 && st.turn < st.n && st.suit >= 0 && st.suit < 4;
  }

  var E = { RANKS: RANKS, SUITS: SUITS, SUIT1: SUIT1, suit: suit, rank: rank, red: red, name: name, points: points, handPoints: handPoints,
    create: create, deal: deal, top: top, fits: fits, legal: legal, drawable: drawable, canDraw: canDraw, canPass: canPass,
    play: play, pickSuit: pickSuit, draw: draw, pass: pass, nextRound: nextRound, botMove: botMove, doBot: doBot, simGame: simGame, valid: valid };
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
  else root.Eights = E;
})(typeof self !== 'undefined' ? self : this);
