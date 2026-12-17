// Gin Rummy rules: no DOM. Used by the page, the worker (the computer) and the tests.
// A card is 0-51: suit * 13 + rank (rank 0 = A ... 12 = K). Suits: spades, hearts, diamonds, clubs.
// A hand is replayed from its seed, its dealer and its move tokens:
//   's' take the stock card, 'p' take the pile card, 'x<c>' throw card c, 'k<c>' throw c and knock.
(function (root) {
  'use strict';
  var RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
  var SYM = ['\u2660', '\u2665', '\u2666', '\u2663'];
  var KNOCK = 10, GIN = 25, UNDERCUT = 25, TARGET = 100, GAME_BONUS = 100, BOX = 25;

  function rank(c) { return c % 13; }
  function suit(c) { return Math.floor(c / 13); }
  function red(c) { var s = suit(c); return s === 1 || s === 2; }
  function value(c) { var r = rank(c); return r >= 9 ? 10 : r + 1; }
  function name(c) { return RANKS[rank(c)] + ' of ' + SUITS[suit(c)]; }
  function short(c) { return RANKS[rank(c)] + SYM[suit(c)]; }
  function card(t) { // '7H' -> the 7 of hearts (tests)
    return 'SHDC'.indexOf(t.slice(-1)) * 13 + RANKS.indexOf(t.slice(0, -1));
  }
  function sum(list) { var n = 0; for (var i = 0; i < list.length; i++) n += value(list[i]); return n; }
  function byRank(a, b) { return rank(a) - rank(b) || suit(a) - suit(b); }
  function bySuit(a, b) { return suit(a) - suit(b) || rank(a) - rank(b); }

  // ---- seeded shuffle ----
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function deck(seed) {
    var d = [], r = rng(seed);
    for (var i = 0; i < 52; i++) d.push(i);
    for (var j = 51; j > 0; j--) { var k = Math.floor(r() * (j + 1)), t = d[j]; d[j] = d[k]; d[k] = t; }
    return d;
  }

  // ---- melds ----
  // Every set and run that can be made from these cards.
  function allMelds(cards) {
    var out = [], byR = {}, has = {};
    cards.forEach(function (c) { (byR[rank(c)] = byR[rank(c)] || []).push(c); has[c] = 1; });
    Object.keys(byR).forEach(function (r) {
      var l = byR[r];
      if (l.length >= 3) {
        if (l.length === 4) out.push(l.slice());
        for (var a = 0; a < l.length; a++) for (var b = a + 1; b < l.length; b++) for (var c = b + 1; c < l.length; c++) out.push([l[a], l[b], l[c]]);
      }
    });
    for (var s = 0; s < 4; s++) {
      for (var lo = 0; lo < 11; lo++) {
        if (!has[s * 13 + lo]) continue;
        var run = [s * 13 + lo];
        for (var hi = lo + 1; hi < 13 && has[s * 13 + hi]; hi++) {
          run.push(s * 13 + hi);
          if (run.length >= 3) out.push(run.slice());
        }
      }
    }
    return out;
  }
  function isMeld(m) {
    if (m.length < 3) return false;
    var r0 = rank(m[0]);
    if (m.every(function (c) { return rank(c) === r0; })) return m.length <= 4;
    var s0 = suit(m[0]), l = m.slice().sort(byRank);
    for (var i = 0; i < l.length; i++) if (suit(l[i]) !== s0 || rank(l[i]) !== rank(l[0]) + i) return false;
    return true;
  }
  // The best melds: least deadwood. Ties: more cards in melds, then the first found (deterministic).
  // Out: { melds: [[c..]], dead: [c..] (low to high), dw }.
  function best(cards) {
    var n = cards.length, idx = {}, ms = allMelds(cards);
    cards.forEach(function (c, i) { idx[c] = i; });
    var masks = ms.map(function (m) { var k = 0; m.forEach(function (c) { k |= 1 << idx[c]; }); return k; });
    var memo = {};
    // f(mask): least deadwood for the cards in mask, and the choice for its lowest card.
    function f(mask) {
      if (!mask) return 0;
      if (memo[mask] !== undefined) return memo[mask].v;
      var low = mask & -mask, li = 31 - Math.clz32(low);
      var v = value(cards[li]) + f(mask & ~low), pick = -1;
      for (var j = 0; j < masks.length; j++) {
        var m = masks[j];
        if ((m & low) && (m & mask) === m) {
          var w = f(mask & ~m);
          if (w < v) { v = w; pick = j; }
        }
      }
      memo[mask] = { v: v, pick: pick };
      return v;
    }
    var full = n ? (1 << n) - 1 : 0, dw = f(full), melds = [], dead = [], mask = full;
    while (mask) {
      var e = memo[mask], low = mask & -mask;
      if (!e || e.pick < 0) { dead.push(cards[31 - Math.clz32(low)]); mask &= ~low; }
      else { melds.push(ms[e.pick].slice().sort(byRank)); mask &= ~masks[e.pick]; }
    }
    dead.sort(byRank);
    melds.sort(function (a, b) { return rank(a[0]) - rank(b[0]) || suit(a[0]) - suit(b[0]); });
    return { melds: melds, dead: dead, dw: dw };
  }
  function deadwood(cards) { return best(cards).dw; }

  // ---- lay offs ----
  // Can card c join meld m (a set of 3, or either end of a run)?
  function fits(m, c) {
    if (m.indexOf(c) >= 0) return false;
    var r0 = rank(m[0]);
    if (m.every(function (x) { return rank(x) === r0; })) return rank(c) === r0 && m.length < 4;
    var l = m.slice().sort(byRank);
    return suit(c) === suit(l[0]) && (rank(c) === rank(l[0]) - 1 || rank(c) === rank(l[l.length - 1]) + 1);
  }
  // Lay off as many of `cards` as fit (runs grow, so a card may fit after another). Returns [[c, meldIndex]] or null
  // when not all of them fit.
  function layAll(melds, cards) {
    var ms = melds.map(function (m) { return m.slice(); }), left = cards.slice(), out = [], moved = true;
    while (left.length && moved) {
      moved = false;
      for (var i = 0; i < left.length; i++) {
        for (var j = 0; j < ms.length; j++) {
          if (fits(ms[j], left[i])) { ms[j].push(left[i]); out.push([left[i], j]); left.splice(i, 1); i--; moved = true; break; }
        }
      }
    }
    return left.length ? null : out;
  }
  // The defender's best: own melds plus lay offs onto the knocker's melds, least deadwood.
  // Out: { melds, dead, dw, lay: [[c, knockerMeldIndex]] }.
  function defend(hand, kMelds) {
    // Cards that could ever be laid off: grow the knocker's melds with anything that fits, until nothing does.
    var ms = kMelds.map(function (m) { return m.slice(); }), cand = [], moved = true;
    while (moved) {
      moved = false;
      hand.forEach(function (c) {
        if (cand.indexOf(c) >= 0) return;
        for (var j = 0; j < ms.length; j++) if (fits(ms[j], c)) { ms[j].push(c); cand.push(c); moved = true; return; }
      });
    }
    var top = best(hand), out = { melds: top.melds, dead: top.dead, dw: top.dw, lay: [] };
    for (var bits = 1; bits < (1 << cand.length); bits++) {
      var S = cand.filter(function (c, i) { return bits & (1 << i); });
      var lay = layAll(kMelds, S);
      if (!lay) continue;
      var rest = best(hand.filter(function (c) { return S.indexOf(c) < 0; }));
      if (rest.dw < out.dw) out = { melds: rest.melds, dead: rest.dead, dw: rest.dw, lay: lay };
    }
    return out;
  }

  // ---- a hand ----
  // dealer 0 or 1; the other player goes first. The deck: 10 to each (one at a time, the first player first),
  // the next card face up on the pile, the rest is the stock (its top is the end of the array).
  function deal(seed, dealer) {
    var d = deck(seed), first = 1 - dealer, hands = [[], []];
    for (var i = 0; i < 20; i++) hands[i % 2 === 0 ? first : dealer].push(d[i]);
    var up = d[20], stock = d.slice(21).reverse();
    return { seed: seed, dealer: dealer, hands: hands, pile: [up], stock: stock, turn: first, phase: 'draw',
      took: -1, log: [], moves: [], end: null };
  }
  // Errors are short codes: 'turn' (not this phase), 'empty', 'took' (the card just taken from the pile),
  // 'have' (not in the hand), 'knock' (deadwood over 10).
  function draw(h, from) {
    if (h.end || h.phase !== 'draw') return 'turn';
    var c;
    if (from === 'pile') {
      if (!h.pile.length) return 'empty';
      c = h.pile.pop(); h.took = c;
    } else {
      if (h.stock.length <= 2) return 'empty';
      c = h.stock.pop(); h.took = -1;
    }
    h.hands[h.turn].push(c);
    h.log.push({ p: h.turn, t: from === 'pile' ? 'p' : 's', c: c });
    h.moves.push(from === 'pile' ? 'p' : 's');
    h.phase = 'throw';
    return '';
  }
  function canThrow(h, c, knock) {
    if (h.end || h.phase !== 'throw') return 'turn';
    var hand = h.hands[h.turn];
    if (hand.indexOf(c) < 0) return 'have';
    if (c === h.took) return 'took';
    if (knock && deadwood(hand.filter(function (x) { return x !== c; })) > KNOCK) return 'knock';
    return '';
  }
  function discard(h, c, knock) {
    var why = canThrow(h, c, knock);
    if (why) return why;
    var hand = h.hands[h.turn];
    hand.splice(hand.indexOf(c), 1);
    h.pile.push(c);
    h.log.push({ p: h.turn, t: knock ? 'k' : 'x', c: c });
    h.moves.push((knock ? 'k' : 'x') + c);
    h.took = -1;
    if (knock) { h.end = settle(h, h.turn); return ''; }
    if (h.stock.length <= 2) { h.end = { draw: true, winner: -1, pts: 0 }; return ''; }
    h.turn = 1 - h.turn;
    h.phase = 'draw';
    return '';
  }
  function play(h, tk) {
    if (tk === 's') return draw(h, 'stock');
    if (tk === 'p') return draw(h, 'pile');
    var c = +tk.slice(1);
    if ((tk[0] === 'x' || tk[0] === 'k') && c >= 0 && c < 52 && String(c) === tk.slice(1)) return discard(h, c, tk[0] === 'k');
    return 'bad';
  }
  // The hand after these tokens; h.ok = how many replayed (a bad token stops it).
  function replay(seed, dealer, moves) {
    var h = deal(seed, dealer), ok = 0;
    for (var i = 0; i < (moves || []).length; i++) { if (play(h, moves[i])) break; ok++; }
    h.ok = ok;
    return h;
  }
  // The end of a hand: k knocked. Out: { knocker, gin, undercut, winner, pts, k: {melds, dead, dw}, d: {melds, dead, dw, lay} }.
  function settle(h, k) {
    var kb = best(h.hands[k]), d = 1 - k, gin = kb.dw === 0;
    var db = gin ? (function () { var b = best(h.hands[d]); b.lay = []; return b; })() : defend(h.hands[d], kb.melds);
    var r = { knocker: k, gin: gin, undercut: false, k: kb, d: db, winner: k, pts: 0 };
    if (gin) r.pts = GIN + db.dw;
    else if (db.dw <= kb.dw) { r.undercut = true; r.winner = d; r.pts = UNDERCUT + kb.dw - db.dw; }
    else r.pts = db.dw - kb.dw;
    return r;
  }

  // ---- the game ----
  // results: the end of each hand played. Out: { score: [a, b], boxes: [a, b], over, winner, bonus: {game, box: [a, b]}, final: [a, b] }.
  function tally(results, target) {
    var t = target || TARGET, score = [0, 0], boxes = [0, 0];
    (results || []).forEach(function (r) { if (r && r.winner >= 0) { score[r.winner] += r.pts; boxes[r.winner]++; } });
    var over = score[0] >= t || score[1] >= t, w = over ? (score[0] > score[1] ? 0 : score[1] > score[0] ? 1 : -1) : -1;
    var out = { score: score, boxes: boxes, over: over, winner: w, final: null, bonus: null };
    if (over) {
      out.bonus = { game: GAME_BONUS, box: [boxes[0] * BOX, boxes[1] * BOX] };
      out.final = [score[0] + out.bonus.box[0] + (w === 0 ? GAME_BONUS : 0), score[1] + out.bonus.box[1] + (w === 1 ? GAME_BONUS : 0)];
    }
    return out;
  }

  // ---- what a player may know ----
  // The cards a player has seen: own hand, the pile, and the public log (a stock card is shown only to who took it).
  function view(h, p) {
    return {
      me: p, hand: h.hands[p].slice(), pile: h.pile.slice(), stockN: h.stock.length, phase: h.phase, turn: h.turn,
      took: h.turn === p ? h.took : -1,
      log: h.log.map(function (e) { return { p: e.p, t: e.t, c: e.t === 's' && e.p !== p ? -1 : e.c }; })
    };
  }

  // ---- the computer ----
  // The best throw: least deadwood after it; ties: the highest card. Not the card just taken.
  function throws(hand, took) {
    return hand.filter(function (c) { return c !== took; }).map(function (c) {
      var rest = hand.filter(function (x) { return x !== c; });
      return { c: c, dw: deadwood(rest) };
    });
  }
  // What Hard knows of the other player: cards they took from the pile and still hold, ranks and runs they passed on.
  function readOpp(v) {
    var o = 1 - v.me, held = {}, passed = [], seen = {};
    v.hand.forEach(function (c) { seen[c] = 1; });
    v.pile.forEach(function (c) { seen[c] = 1; });
    var top = v.log.length && v.log[0].t === 'p' ? v.log[0].c : v.pile[0];
    if (top == null) top = -1;
    v.log.forEach(function (e) {
      if (e.p === o && e.t === 'p') held[e.c] = 1;
      if (e.p === o && e.t === 's' && top >= 0) passed.push(top);
      if (e.t === 'x' || e.t === 'k') { if (e.p === o) delete held[e.c]; top = e.c; seen[e.c] = 1; }
      if (e.t === 'p') { top = -1; seen[e.c] = 1; }
    });
    return { held: Object.keys(held).map(Number), passed: passed, seen: seen };
  }
  // How much the other player may want c (Hard): it melds with a card they took, or it is a rank they did not take.
  function danger(c, opp) {
    var d = 0;
    opp.held.forEach(function (h) {
      if (rank(h) === rank(c)) d += 6;
      else if (suit(h) === suit(c)) { var g = Math.abs(rank(h) - rank(c)); if (g === 1) d += 5; else if (g === 2) d += 2; }
    });
    opp.passed.forEach(function (p) { if (rank(p) === rank(c)) d -= 2; else if (suit(p) === suit(c) && Math.abs(rank(p) - rank(c)) === 1) d -= 1; });
    return d;
  }
  // The cards this player has not seen (the stock and the other hand, less what they know is there).
  function unseen(v, opp) {
    var out = [], held = {};
    opp.held.forEach(function (c) { held[c] = 1; });
    for (var c = 0; c < 52; c++) if (!opp.seen[c] && !held[c]) out.push(c);
    return out;
  }
  // Least deadwood after the best throw from 11 cards (not the card `no`).
  function minAfter(hand, no) {
    var m = 999;
    for (var i = 0; i < hand.length; i++) {
      if (hand[i] === no) continue;
      var d = deadwood(hand.slice(0, i).concat(hand.slice(i + 1)));
      if (d < m) m = d;
    }
    return m;
  }
  // Deadwood expected after drawing one unseen card and throwing the best one.
  function expect(hand, un) {
    if (!un.length) return deadwood(hand);
    var t = 0;
    for (var i = 0; i < un.length; i++) t += minAfter(hand.concat([un[i]]), -1);
    return t / un.length;
  }
  var HARD = { info: 2, look: 0.9, danger: 0.3, slack: 6, lateAt: 12, late: 5 };
  // The choice for this view. Out: 'stock' | 'pile' in the draw phase; { c, knock } in the throw phase.
  // level: 'easy' | 'medium' | 'hard'. rand: a 0-1 function (seeded in tests).
  function think(v, level, rand) {
    var R = rand || Math.random, L = level || 'medium';
    if (v.phase === 'draw') {
      var top = v.pile[v.pile.length - 1];
      if (top == null) return 'stock';
      var now = best(v.hand);
      if (L === 'easy') {
        var m = best(v.hand.concat([top]));
        var inMeld = m.melds.some(function (x) { return x.indexOf(top) >= 0; });
        return inMeld && m.dw < now.dw ? 'pile' : 'stock';
      }
      var after = throws(v.hand.concat([top]), top).reduce(function (a, b) { return b.dw < a ? b.dw : a; }, 999);
      var gain = now.dw - after;
      if (L === 'hard') {
        // One look ahead: the pile card for sure, against the stock card on average.
        var un = unseen(v, readOpp(v));
        return minAfter(v.hand.concat([top]), top) + HARD.info < expect(v.hand, un) ? 'pile' : 'stock';
      }
      return gain > 0 && (gain >= 3 || best(v.hand.concat([top])).melds.some(function (x) { return x.indexOf(top) >= 0; })) ? 'pile' : 'stock';
    }
    var opts = throws(v.hand, v.took);
    opts.sort(function (a, b) { return a.dw - b.dw || value(b.c) - value(a.c) || b.c - a.c; });
    var pick = opts[0];
    if (L === 'easy') {
      var b = best(v.hand), loose = b.dead.filter(function (c) { return c !== v.took; });
      if (loose.length && R() < 0.45) pick = { c: loose[Math.floor(R() * loose.length)] };
      else if (loose.length) pick = { c: loose.slice().sort(function (a, c) { return value(c) - value(a); })[0] };
      pick.dw = deadwood(v.hand.filter(function (x) { return x !== pick.c; }));
      return { c: pick.c, knock: pick.dw <= 5 };
    }
    if (L === 'hard') {
      var opp = readOpp(v), un2 = unseen(v, opp);
      var bestDw = opts[0];
      // Knock: gin always; early as soon as it can; late only when low.
      var limit = v.stockN <= HARD.lateAt ? HARD.late : KNOCK;
      if (bestDw.dw <= limit) return { c: bestDw.c, knock: true };
      var cands = opts.filter(function (o) { return o.dw <= opts[0].dw + HARD.slack; });
      cands.forEach(function (o) {
        var rest = v.hand.filter(function (x) { return x !== o.c; });
        o.s = (1 - HARD.look) * o.dw + HARD.look * expect(rest, un2) + danger(o.c, opp) * HARD.danger;
      });
      cands.sort(function (a, b) { return a.s - b.s || a.dw - b.dw || value(b.c) - value(a.c); });
      return { c: cands[0].c, knock: false };
    }
    return { c: pick.c, knock: pick.dw <= KNOCK };
  }

  // ---- a seat for the tests and the sim: play one hand between two levels ----
  function autoHand(seed, dealer, levels, rand) {
    var h = deal(seed, dealer), guard = 0;
    while (!h.end && guard++ < 400) {
      var v = view(h, h.turn), a = think(v, levels[h.turn], rand);
      var why = typeof a === 'string' ? draw(h, a) : discard(h, a.c, a.knock);
      if (why) throw new Error('bot made an illegal move: ' + why + ' ' + JSON.stringify(a));
    }
    return h;
  }

  var API = {
    RANKS: RANKS, SUITS: SUITS, SYM: SYM, KNOCK: KNOCK, GIN: GIN, UNDERCUT: UNDERCUT, TARGET: TARGET, GAME_BONUS: GAME_BONUS, BOX: BOX,
    rank: rank, suit: suit, red: red, value: value, name: name, short: short, card: card, sum: sum, bySuit: bySuit, byRank: byRank,
    rng: rng, deck: deck, allMelds: allMelds, isMeld: isMeld, best: best, deadwood: deadwood, fits: fits, layAll: layAll, defend: defend,
    deal: deal, draw: draw, canThrow: canThrow, discard: discard, play: play, replay: replay, settle: settle, tally: tally,
    view: view, throws: throws, HARD: HARD, think: think, readOpp: readOpp, autoHand: autoHand
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.Gin = API;
})(typeof self !== 'undefined' ? self : this);
