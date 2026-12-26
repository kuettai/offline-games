// Pip Flip rules, no DOM. A push-your-luck card game for 2-4 seats (each a person or a bot).
// Each go: Flip one card or Stay. A number you already have is a Bust (0 this round), unless a Spare saves you.
// Seven different numbers is a Seven row: +15, and the round ends for everyone.
//
// Cards (62 with our COPIES): numbers 0-12 (copies in COPIES), 'spare' 'gust' 'nap' 'peek' x3, '+2'..'+6' and 'x2' x1.
// + and x2 are bonus cards: never a duplicate, never a bust, not part of a Seven row.
// Gust: a player still in flips 3 cards now, one by one (a bust stops it). Gust, Nap and Peek flipped in a Gust wait
// until the Gust is done, then work for the one who flipped them. Nap: a player still in stays now.
// Peek: see the next card, Take it (as if flipped) or Bury it (to the bottom). Spare: keep it; it saves your next bust.
// A second Spare goes to a player still in who has none (you pick), or is thrown away.
//
// State (plain JSON, saved whole): { v, n, seats: [{name, bot: ''|'easy'|'medium'|'hard'}], opts: {to, chip}, rs,
//   round, start, turn (the last go), scores, deck (top last), discard, hands: [{nums, mods, spare, st, dup}],
//   phase: 'auto'|'go'|'pick'|'peek'|'round'|'game', deal: [players to get the opening card], gust: {p, left, by} | null,
//   todo: [{p, k}], pick: {p, k, opts} | null, peek: {p, c} | null, result, shuffles }
(function (root) {
  'use strict';
  // The number-card table, the one place to change it: copies of 0, 1, .. 12 (44 cards). The rest of the deck is fixed.
  var COPIES = [2, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6];
  var ACTIONS = ['spare', 'gust', 'nap', 'peek'];
  var MODS = ['+2', '+3', '+4', '+5', '+6', 'x2'];
  var GUST_N = 3, SEVEN = 7, SEVEN_BONUS = 15, TARGETS = [100, 150, 200];
  var LEVELS = ['easy', 'medium', 'hard'];
  // Thorny mode (opts.mean): 11 more cards, and a Stay is not safe from them. Gust and Nap still hit only players in.
  // 's7' Sweep 7 (one of the 7s) and 'c12' Twin 12 (one of the 12s) are numbers; 'pinch' 'knock' 'nudge' x2 are
  // actions; '-2' '-4' '-6' '-8' and '/2' (Half) are Thorns, given to another player.
  var MEAN_ACTS = ['pinch', 'knock', 'nudge'];
  var THORNS = ['-2', '-4', '-6', '-8', '/2'];

  function fullDeck(mean) {
    var d = [], i, k;
    for (i = 0; i < COPIES.length; i++) for (k = 0; k < COPIES[i]; k++) d.push(mean && k === 0 && (i === 7 || i === 12) ? (i === 7 ? 's7' : 'c12') : i);
    for (i = 0; i < ACTIONS.length; i++) for (k = 0; k < 3; k++) d.push(ACTIONS[i]);
    d = d.concat(MODS);
    if (mean) { for (i = 0; i < MEAN_ACTS.length; i++) d.push(MEAN_ACTS[i], MEAN_ACTS[i]); d = d.concat(THORNS); }
    return d;
  }
  function isNum(c) { return typeof c === 'number' || c === 's7' || c === 'c12'; }
  function val(c) { return c === 's7' ? 7 : c === 'c12' ? 12 : c; }
  function isMod(c) { return MODS.indexOf(c) >= 0; }
  function isThorn(c) { return THORNS.indexOf(c) >= 0; }
  function cardName(c) {
    if (typeof c === 'number') return String(c);
    if (c === 's7') return 'Sweep 7';
    if (c === 'c12') return 'Twin 12';
    if (c === 'x2') return '\u00d72';
    if (c === '/2') return 'Half';
    if (isThorn(c)) return 'Thorn \u2212' + c.slice(1);
    if (isMod(c)) return c;
    return c.charAt(0).toUpperCase() + c.slice(1);
  }
  function holds(h, v) { var k = 0; for (var i = 0; i < h.nums.length; i++) if (val(h.nums[i]) === v) k++; return k; }
  // Would number card c bust hand h? Sweep 7 never does as it lands; Twin 12 lets a row hold two 12s.
  function wouldBust(h, c) {
    if (c === 's7') return false;
    var v = val(c), k = holds(h, v);
    if (!k) return false;
    if (v === 12 && k === 1 && (c === 'c12' || h.nums.indexOf('c12') >= 0)) return false;
    return true;
  }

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

  function cleanSeats(seats) {
    seats = (seats || []).slice(0, 4);
    while (seats.length < 2) seats.push({});
    return seats.map(function (s, i) {
      s = s || {};
      var name = String(s.name == null ? '' : s.name).replace(/\s+/g, ' ').trim().slice(0, 12);
      return { name: name || DEF_NAMES[i], bot: LEVELS.indexOf(s.bot) >= 0 ? s.bot : '' };
    });
  }
  var DEF_NAMES = ['Fox', 'Owl', 'Bun', 'Mole'];

  function create(seats, opts, seed) {
    seats = cleanSeats(seats);
    opts = opts || {};
    var n = seats.length;
    var st = { v: 1, n: n, seats: seats, opts: { to: TARGETS.indexOf(+opts.to) >= 0 ? +opts.to : 150, chip: opts.chip !== false, mean: !!opts.mean },
      rs: (seed == null ? Math.floor(Math.random() * 4294967296) : seed) >>> 0, round: 0, start: -1, turn: 0,
      scores: [], deck: [], discard: [], hands: [], phase: 'auto', deal: [], gust: null, todo: [], pick: null, peek: null,
      result: null, shuffles: 0, ev: [] };
    for (var i = 0; i < n; i++) st.scores.push(0);
    st.deck = shuffle(st, fullDeck(st.opts.mean));
    startRound(st);
    return st;
  }
  function emptyHand() { return { nums: [], mods: [], spare: false, st: 'in', dup: null }; }
  function startRound(st) {
    st.round++;
    st.start = (st.start + 1) % st.n;
    st.turn = (st.start + st.n - 1) % st.n;
    st.hands = [];
    st.deal = [];
    for (var i = 0; i < st.n; i++) { st.hands.push(emptyHand()); st.deal.push((st.start + i) % st.n); }
    st.gust = null; st.todo = []; st.pick = null; st.peek = null; st.result = null;
    st.phase = 'auto';
  }
  // Cards of a round go to the discard pile; the deck is not shuffled between rounds.
  function nextRound(st) {
    if (st.phase !== 'round') return 'phase';
    st.ev = [];
    for (var i = 0; i < st.n; i++) {
      var h = st.hands[i];
      st.discard = st.discard.concat(h.nums, h.mods);
      if (h.dup != null) st.discard.push(h.dup);
      if (h.spare) st.discard.push('spare');
    }
    startRound(st);
    settle(st);
    return '';
  }

  // The next card; an empty deck takes the discard pile, shuffled.
  function draw(st) {
    if (!st.deck.length && st.discard.length) {
      st.deck = shuffle(st, st.discard);
      st.discard = [];
      st.shuffles++;
      st.ev.push({ t: 'shuffle' });
    }
    return st.deck.length ? st.deck.pop() : null;
  }
  function inPlayers(st) {
    var out = [];
    for (var i = 0; i < st.n; i++) if (st.hands[i].st === 'in') out.push(i);
    return out;
  }
  // Players not bust: still in or stayed. The Thorny cards can hit them; Gust and Nap cannot hit a stayed row.
  function upPlayers(st) {
    var out = [];
    for (var i = 0; i < st.n; i++) if (st.hands[i].st === 'in' || st.hands[i].st === 'stay') out.push(i);
    return out;
  }
  // The number a Pinch by p takes from q: q's biggest number p can hold (never Sweep 7), or null.
  function pinchCard(st, p, q) {
    var hq = st.hands[q], hp = st.hands[p], best = null;
    hq.nums.forEach(function (c) { if (c !== 's7' && !wouldBust(hp, c) && (best == null || val(c) > val(best))) best = c; });
    return best;
  }
  // The number a Knock takes off q: the biggest (a plain card before a special one of the same value).
  function knockCard(h) {
    var best = null;
    h.nums.forEach(function (c) { if (best == null || val(c) > val(best) || (val(c) === val(best) && typeof best !== 'number')) best = c; });
    return best;
  }

  // A card lands with player p (why: 'go' | 'deal' | 'gust' | 'take').
  function land(st, p, c, why) {
    var h = st.hands[p];
    st.ev.push({ t: 'card', p: p, c: c, why: why });
    if (isNum(c)) {
      if (wouldBust(h, c)) {
        if (h.spare) {
          h.spare = false;
          st.discard.push('spare', c);
          st.ev.push({ t: 'save', p: p, c: c });
        } else {
          h.st = 'bust'; h.dup = c;
          st.ev.push({ t: 'bust', p: p, c: c });
        }
        return;
      }
      addNum(st, p, c);
      return;
    }
    if (isMod(c)) { h.mods.push(c); return; }
    if (isThorn(c)) { st.todo.push({ p: p, k: c }); return; }
    if (c === 'spare') {
      if (!h.spare && h.st === 'in') { h.spare = true; st.ev.push({ t: 'spare', p: p }); }
      else st.todo.push({ p: p, k: 'spare' });
      return;
    }
    st.discard.push(c);
    st.todo.push({ p: p, k: c });
  }

  // A number that does not bust joins p's row (a Sweep 7 clears the row first); 7 numbers is a Seven row.
  function addNum(st, p, c) {
    var h = st.hands[p];
    if (c === 's7') {
      st.discard = st.discard.concat(h.nums, h.mods);
      st.ev.push({ t: 'sweep', p: p, k: h.nums.length + h.mods.length });
      h.nums = []; h.mods = [];
    }
    h.nums.push(c);
    if (h.nums.length >= SEVEN && h.st !== 'seven') {
      h.st = 'seven';
      st.ev.push({ t: 'seven', p: p });
      endRound(st, 'seven');
    }
  }
  // Who an action card of owner p can hit.
  function targets(st, p, k) {
    var opts = inPlayers(st);
    if (k === 'spare') opts = opts.filter(function (q) { return q !== p && !st.hands[q].spare; });
    else if (k === 'nudge') opts = upPlayers(st);
    else if (k === 'pinch') opts = st.hands[p].st === 'bust' ? [] : upPlayers(st).filter(function (q) { return q !== p && pinchCard(st, p, q) != null; });
    else if (k === 'knock') opts = upPlayers(st).filter(function (q) { return q !== p && st.hands[q].nums.length; });
    else if (isThorn(k)) {
      opts = upPlayers(st).filter(function (q) { return q !== p; });
      if (!opts.length && st.hands[p].st !== 'bust') opts = [p];
    }
    return opts;
  }
  // Start an action card's effect for its owner p.
  function startAction(st, p, k) {
    var opts = targets(st, p, k);
    if (k === 'peek') {
      if (st.hands[p].st !== 'in') { st.ev.push({ t: 'toss', p: p, k: k }); return; }
      if (!st.deck.length && st.discard.length) { st.deck = shuffle(st, st.discard); st.discard = []; st.shuffles++; st.ev.push({ t: 'shuffle' }); }
      if (!st.deck.length) { st.ev.push({ t: 'toss', p: p, k: k }); return; }
      st.peek = { p: p, c: st.deck[st.deck.length - 1] };
      st.ev.push({ t: 'peek', p: p });
      return;
    }
    if (!opts.length) {
      if (k === 'spare' || isThorn(k)) st.discard.push(k);
      st.ev.push({ t: 'toss', p: p, k: k });
      return;
    }
    if (opts.length === 1) { apply(st, p, k, opts[0]); return; }
    st.pick = { p: p, k: k, opts: opts };
  }
  function apply(st, by, k, q) {
    if (k === 'gust') { st.gust = { p: q, left: GUST_N, by: by }; st.ev.push({ t: 'gust', by: by, p: q }); }
    else if (k === 'nap') { st.hands[q].st = 'stay'; st.ev.push({ t: 'nap', by: by, p: q }); }
    else if (k === 'spare') { st.hands[q].spare = true; st.ev.push({ t: 'give', by: by, p: q }); }
    else if (k === 'nudge') { st.gust = { p: q, left: 1, by: by, one: 1 }; st.ev.push({ t: 'nudge', by: by, p: q }); }
    else if (isThorn(k)) { st.hands[q].mods.push(k); st.ev.push({ t: 'thorn', by: by, p: q, c: k }); }
    else if (k === 'knock') {
      var hq = st.hands[q], c = knockCard(hq);
      hq.nums.splice(hq.nums.indexOf(c), 1);
      st.discard.push(c);
      st.ev.push({ t: 'knock', by: by, p: q, c: c });
    } else if (k === 'pinch') {
      var pc = pinchCard(st, by, q), hs = st.hands[q];
      hs.nums.splice(hs.nums.indexOf(pc), 1);
      st.ev.push({ t: 'pinch', by: by, p: q, c: pc });
      addNum(st, by, pc);
    }
  }

  // Run what needs no choice until a choice, an animated step (a Gust flip, an opening card) or the round end.
  function settle(st) {
    for (var guard = 0; guard < 200; guard++) {
      if (st.phase === 'round' || st.phase === 'game') return;
      if (st.pick) { st.phase = 'pick'; return; }
      if (st.peek) { st.phase = 'peek'; return; }
      if (st.gust) {
        var gh = st.hands[st.gust.p];
        if (st.gust.left > 0 && (gh.st === 'in' || (st.gust.one && gh.st === 'stay'))) { st.phase = 'auto'; return; }
        // A Nudge ends with a stay.
        if (st.gust.one && gh.st === 'in') { gh.st = 'stay'; st.ev.push({ t: 'stay', p: st.gust.p, nudge: 1 }); }
        st.gust = null;
      }
      if (st.todo.length) { var a = st.todo.shift(); startAction(st, a.p, a.k); continue; }
      while (st.deal.length && st.hands[st.deal[0]].st !== 'in') st.deal.shift();
      if (st.deal.length) { st.phase = 'auto'; return; }
      var ins = inPlayers(st);
      if (!ins.length) { endRound(st, 'out'); return; }
      for (var i = 1; i <= st.n; i++) {
        var q = (st.turn + i) % st.n;
        if (st.hands[q].st === 'in') { st.turn = q; break; }
      }
      st.phase = 'go';
      return;
    }
  }

  // ---- moves: each returns '' when done (events in st.ev), or a reason word (nothing changes) ----
  function step(st) {
    if (st.phase !== 'auto') return 'phase';
    st.ev = [];
    var c;
    if (st.gust) {
      var g = st.gust;
      c = draw(st);
      if (c == null) { endRound(st, 'empty'); return ''; }
      g.left--;
      land(st, g.p, c, g.one ? 'nudge' : 'gust');
    } else if (st.deal.length) {
      var p = st.deal.shift();
      c = draw(st);
      if (c == null) { endRound(st, 'empty'); return ''; }
      land(st, p, c, 'deal');
    } else return 'phase';
    settle(st);
    return '';
  }
  function flip(st) {
    if (st.phase !== 'go') return 'phase';
    st.ev = [];
    var c = draw(st);
    if (c == null) { endRound(st, 'empty'); return ''; }
    land(st, st.turn, c, 'go');
    settle(st);
    return '';
  }
  function stay(st) {
    if (st.phase !== 'go') return 'phase';
    st.ev = [];
    st.hands[st.turn].st = 'stay';
    st.ev.push({ t: 'stay', p: st.turn });
    settle(st);
    return '';
  }
  function pick(st, q) {
    if (st.phase !== 'pick' || !st.pick || st.pick.opts.indexOf(q) < 0) return 'pick';
    st.ev = [];
    var pk = st.pick;
    st.pick = null;
    apply(st, pk.p, pk.k, q);
    settle(st);
    return '';
  }
  function take(st) {
    if (st.phase !== 'peek' || !st.peek) return 'phase';
    st.ev = [];
    var p = st.peek.p;
    st.peek = null;
    var c = st.deck.pop();
    land(st, p, c, 'take');
    settle(st);
    return '';
  }
  function bury(st) {
    if (st.phase !== 'peek' || !st.peek) return 'phase';
    st.ev = [];
    var p = st.peek.p;
    st.peek = null;
    st.deck.unshift(st.deck.pop());
    st.ev.push({ t: 'bury', p: p });
    settle(st);
    return '';
  }

  // ---- scoring ----
  // Numbers, x2, Half (round down), + cards, Thorns, never below 0, then the Seven row +15.
  function roundPoints(h) {
    if (h.st === 'bust') return 0;
    var s = 0, i, m;
    for (i = 0; i < h.nums.length; i++) s += val(h.nums[i]);
    if (h.mods.indexOf('x2') >= 0) s *= 2;
    for (i = 0; i < h.mods.length; i++) if (h.mods[i] === '/2') s = Math.floor(s / 2);
    for (i = 0; i < h.mods.length; i++) { m = h.mods[i]; if (m !== 'x2' && m !== '/2') s += m.charAt(0) === '-' ? -(+m.slice(1)) : +m.slice(1); }
    s = Math.max(0, s);
    if (h.nums.length >= SEVEN) s += SEVEN_BONUS;
    return s;
  }
  function held(k) { return k === 'spare' || isThorn(k); }
  function endRound(st, why) {
    if (st.pick && held(st.pick.k)) st.discard.push(st.pick.k);
    st.deal = []; st.gust = null; st.pick = null; st.peek = null;
    st.todo.forEach(function (a) { if (held(a.k)) st.discard.push(a.k); });
    st.todo = [];
    var add = [], seven = -1, i;
    for (i = 0; i < st.n; i++) {
      add.push(roundPoints(st.hands[i]));
      if (st.hands[i].st === 'seven') seven = i;
    }
    for (i = 0; i < st.n; i++) st.scores[i] += add[i];
    var max = Math.max.apply(null, st.scores), top = [];
    for (i = 0; i < st.n; i++) if (st.scores[i] === max) top.push(i);
    st.result = { add: add, why: why, seven: seven, winner: -1, tie: false };
    if (max >= st.opts.to && top.length === 1) { st.result.winner = top[0]; st.phase = 'game'; }
    else { st.result.tie = max >= st.opts.to; st.phase = 'round'; }
    st.ev.push({ t: st.phase });
  }

  // ---- who acts now, and the bust chance ----
  function actor(st) {
    if (st.phase === 'go') return st.turn;
    if (st.phase === 'pick') return st.pick.p;
    if (st.phase === 'peek') return st.peek.p;
    if (st.phase === 'auto') return st.gust ? st.gust.p : st.deal.length ? st.deal[0] : -1;
    return -1;
  }
  // The cards a flip can give: the deck, or the discard pile when the deck is empty (it is shuffled in).
  function pool(st) { return st.deck.length ? st.deck : st.discard; }
  function bustChance(st, p) {
    var d = pool(st), h = st.hands[p];
    if (!d.length || !h.nums.length) return 0;
    var bad = 0;
    for (var i = 0; i < d.length; i++) if (isNum(d[i]) && wouldBust(h, d[i])) bad++;
    return bad / d.length;
  }

  // ---- bots ----
  function lvl(st, p) { return st.seats[p].bot || 'medium'; }
  function standing(st, p) { return st.scores[p] + roundPoints(st.hands[p]); }
  function bestOther(st, p) {
    var b = -1;
    for (var i = 0; i < st.n; i++) if (i !== p) b = Math.max(b, standing(st, i));
    return b;
  }
  // The mean gain of a safe card for p, over the cards a flip can give.
  function safeGain(st, p) {
    var d = pool(st), h = st.hands[p], x2 = h.mods.indexOf('x2') >= 0, tot = 0, k = 0;
    for (var i = 0; i < d.length; i++) {
      var c = d[i];
      if (c === 's7') tot += 7 - roundPoints(h);
      else if (isNum(c)) {
        if (wouldBust(h, c)) continue;
        var g = val(c) * (x2 ? 2 : 1);
        if (h.nums.length === SEVEN - 1) g += SEVEN_BONUS + 4;
        tot += g;
      } else if (c === 'x2') tot += x2 ? 0 : roundPoints(h) - modSum(h);
      else if (isMod(c)) tot += +c.slice(1);
      else if (c === 'spare') tot += h.spare ? 0 : 3;
      else tot += 1;
      k++;
    }
    return k ? tot / k : 0;
  }
  function modSum(h) { var s = 0; h.mods.forEach(function (m) { if (m.charAt(0) === '+') s += +m.slice(1); }); return s; }
  function goChoice(st, p, rng) {
    var h = st.hands[p], cur = roundPoints(h), pb = h.spare ? 0 : bustChance(st, p), L = lvl(st, p);
    if (!h.nums.length && !h.mods.length) return 'flip';
    if (L === 'easy') return cur >= 15 || (h.nums.length && rng() < 0.25) ? 'stay' : 'flip';
    if (L === 'medium') return (pb >= 0.3 || cur >= 25) ? 'stay' : 'flip';
    // Hard: expected gain of one more flip, with a margin from where it stands in the game.
    var mine = st.scores[p] + cur, other = bestOther(st, p);
    if (mine >= st.opts.to && mine > other) return 'stay';
    if (other >= st.opts.to && mine <= other) return 'flip';
    var lose = h.spare ? 2 : cur;
    var ev = (1 - pb) * safeGain(st, p) - pb * lose;
    var lead = mine - other, margin = lead > 30 ? 1.5 : lead < -40 ? -2 : 0;
    if (h.nums.length >= 5 && pb < 0.45) margin -= 1;
    return ev > margin ? 'flip' : 'stay';
  }
  function choosePick(st, by, k, opts, rng) {
    var L = lvl(st, by);
    if (L === 'easy') return opts[Math.floor(rng() * opts.length)];
    var others = opts.filter(function (q) { return q !== by; });
    if (!others.length) return opts[0];
    var best = others[0], bv = -Infinity;
    others.forEach(function (q) {
      var h = st.hands[q], v, hard = L === 'hard';
      if (k === 'spare') v = -st.scores[q];
      else if (k === 'pinch') v = val(pinchCard(st, by, q)) + (hard ? standing(st, q) / 25 : 0);
      else if (k === 'knock') v = hard ? (h.nums.length >= 5 ? 20 : 0) + val(knockCard(h)) + standing(st, q) / 10 : standing(st, q);
      else if (k === 'nudge') {
        if (!hard) v = h.nums.length;
        else { var npb = h.spare ? 0 : bustChance(st, q); v = npb * (roundPoints(h) + 5) + (h.st === 'stay' ? 3 : 0) + standing(st, q) / 50; }
      } else if (isThorn(k)) v = hard ? roundPoints(h) + standing(st, q) / 10 : standing(st, q);
      else if (k === 'gust') {
        if (L === 'medium') v = h.nums.length;
        else { var pb = h.spare ? 0 : bustChance(st, q); v = (1 - Math.pow(1 - pb, GUST_N)) * (roundPoints(h) + 5) + standing(st, q) / 50; }
      } else {
        if (L === 'medium') v = standing(st, q);
        else v = standing(st, q) / 10 - roundPoints(h);
      }
      // Thorny only: a tie goes to a random row, so the first seat is not the one always hit.
      if (st.opts.mean) v += rng() * 0.5;
      if (v > bv) { bv = v; best = q; }
    });
    if (L === 'hard' && k === 'nap' && opts.indexOf(by) >= 0) {
      var me = st.hands[by], mpb = me.spare ? 0 : bustChance(st, by);
      if (roundPoints(me) >= 18 && mpb >= 0.25) return by;
    }
    return best;
  }
  // The move for whoever acts now: { t: 'flip'|'stay'|'pick'|'take'|'bury', q }.
  function botMove(st, rng) {
    rng = rng || Math.random;
    if (st.phase === 'go') return { t: goChoice(st, st.turn, rng) };
    if (st.phase === 'pick') return { t: 'pick', q: choosePick(st, st.pick.p, st.pick.k, st.pick.opts, rng) };
    if (st.phase === 'peek') {
      var p = st.peek.p, c = st.peek.c, h = st.hands[p];
      if (isNum(c) && wouldBust(h, c) && !h.spare) return { t: 'bury' };
      if (c === 's7' && roundPoints(h) > 12) return { t: 'bury' };
      if (lvl(st, p) === 'hard' && isNum(c) && val(c) <= 1 && h.nums.length < 5) return { t: 'bury' };
      return { t: 'take' };
    }
    return null;
  }
  function doMove(st, m) {
    if (!m) return 'move';
    if (m.t === 'flip') return flip(st);
    if (m.t === 'stay') return stay(st);
    if (m.t === 'pick') return pick(st, m.q);
    if (m.t === 'take') return take(st);
    if (m.t === 'bury') return bury(st);
    return 'move';
  }

  // A saved game: shape check only, so a broken save starts fresh.
  function valid(st) {
    if (!st || typeof st !== 'object' || st.v !== 1 || !(st.n >= 2 && st.n <= 4)) return false;
    if (!Array.isArray(st.seats) || st.seats.length !== st.n || !Array.isArray(st.hands) || st.hands.length !== st.n) return false;
    if (!Array.isArray(st.scores) || st.scores.length !== st.n || !Array.isArray(st.deck) || !Array.isArray(st.discard)) return false;
    if (['auto', 'go', 'pick', 'peek', 'round', 'game'].indexOf(st.phase) < 0) return false;
    if (st.phase === 'pick' && !(st.pick && Array.isArray(st.pick.opts))) return false;
    if (st.phase === 'peek' && !st.peek) return false;
    if ((st.phase === 'round' || st.phase === 'game') && !st.result) return false;
    for (var i = 0; i < st.n; i++) { var h = st.hands[i]; if (!h || !Array.isArray(h.nums) || !Array.isArray(h.mods)) return false; }
    return count(st) === fullDeck(st.opts && st.opts.mean).length;
  }
  // Every card is somewhere: deck, discard, a row, or a Spare waiting to be given.
  function count(st) {
    var k = st.deck.length + st.discard.length;
    st.hands.forEach(function (h) { k += h.nums.length + h.mods.length + (h.dup != null ? 1 : 0) + (h.spare ? 1 : 0); });
    (st.todo || []).forEach(function (a) { if (held(a.k)) k++; });
    if (st.pick && held(st.pick.k)) k++;
    return k;
  }

  var api = { COPIES: COPIES, ACTIONS: ACTIONS, MODS: MODS, MEAN_ACTS: MEAN_ACTS, THORNS: THORNS, val: val, isThorn: isThorn,
    wouldBust: wouldBust, upPlayers: upPlayers, pinchCard: pinchCard, knockCard: knockCard, targets: targets, GUST_N: GUST_N, SEVEN: SEVEN, SEVEN_BONUS: SEVEN_BONUS, TARGETS: TARGETS,
    LEVELS: LEVELS, DEF_NAMES: DEF_NAMES, fullDeck: fullDeck, isNum: isNum, isMod: isMod, cardName: cardName,
    create: create, nextRound: nextRound, step: step, flip: flip, stay: stay, pick: pick, take: take, bury: bury,
    roundPoints: roundPoints, actor: actor, bustChance: bustChance, inPlayers: inPlayers, botMove: botMove, doMove: doMove,
    valid: valid, count: count, cleanSeats: cleanSeats, settle: settle, standing: standing };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PipFlip = api;
})(typeof window !== 'undefined' ? window : this);
