// Pip Climb rules, part 11: the Magician's poker hands. Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var L = priv.L, P = priv.P, T = priv.T, W = priv.W, addBlock = priv.addBlock, addChill = priv.addChill,
      arrowBurn = priv.arrowBurn, fdApply = priv.fdApply, has = priv.has, heal = priv.heal, hitFoe = priv.hitFoe,
      mix = priv.mix, mkDie = priv.mkDie, oilBurn = priv.oilBurn, ouch = priv.ouch, pierceFoe = priv.pierceFoe,
      restless = priv.restless, sdRoll = priv.sdRoll, tr = priv.tr, traitHurt = priv.traitHurt, wolfOk = priv.wolfOk;
  function G() { return priv.G.apply(this, arguments); }   // in a later part
  function afterHits() { return priv.afterHits.apply(this, arguments); }   // in a later part
  function cornered() { return priv.cornered.apply(this, arguments); }   // in a later part
  function mirrorSkin() { return priv.mirrorSkin.apply(this, arguments); }   // in a later part
  function questReward() { return priv.questReward.apply(this, arguments); }   // in a later part
  function weakFoe() { return priv.weakFoe.apply(this, arguments); }   // in a later part
  function winFight() { return priv.winFight.apply(this, arguments); }   // in a later part
  // ---- v1.82.0 the Magician 2: 10 d10 a turn, two zones of 5 (offline-apps-design/magician-2; v1.70.0 magician-build.md) ----
  // f.hands: a Magician fight. f.dice: the turn's 10 dice ({ v, on: -1, z: 'A' / 'B' once placed (no z: not placed),
  // lock: why it is locked (rolled, never re-rolled, still placed), magic: a Magic die }). Placing a die keeps it: a
  // re-roll rolls only the dice not placed (and not locked or Magic). f.hrr: free re-rolls left this turn (2, shared by
  // both zones), then the fight's spares (f.rrLeft, f.trr). f.hrrN: re-rolls made this turn (they seed the faces).
  // f.hn: 0 until you play, 2 once both zones are played (Play is off until each zone holds exactly 5). f.kt: the zone
  // marked to clear a foe die ('A' / 'B' / null) and f.ktj that foe die: the zone clears (or chips) it and plays at half.
  // f.mag: Magic dice set this turn; f.kinds: the hands played this fight (bits, for the Heavy Wager challenge).
  // Rolls: stream 7 like every die, die index 0-9, k = 0 the turn's roll, 300 + the turn's re-roll number.
  D.HAND_IDS = ['high', 'pair', 'two', 'three', 'flush', 'straight', 'full', 'four', 'five'];
  D.HAND_NAME = { high: 'High Card', pair: 'Pair', two: 'Two Pair', three: 'Three of a Kind', flush: 'Flush', straight: 'Straight', full: 'Full House', four: 'Four of a Kind', five: 'Five of a Kind' };
  D.KDICE = 10;   // dice a turn
  D.KSIZE = 5;    // dice a zone, exactly
  D.KZ = ['A', 'B'];
  // tune: rr free re-rolls a turn (both zones); pairX the pair's number x; oddBurn / oddChill an odd pair's status (seeded
  // pick); pairWeak an even pair's foe Weak; twoSt the high pair's status in Two Pair; fourWeak; wager: Heavy Wager's 'half
  // again'. Each x is a share of a number (0.5: half, round down, 1 at least): highX the top die, highB the low die; pairX
  // the pair, pairB the lowest other die; twoX both pairs added, twoB the 5th die; threeX, threeB the lowest other die; flushX / flushB the sum;
  // straightX the sum; fullX the three's and the pair's numbers added (fullB the three's: block, 0 none), fullH the pair's number (heal); fourX.
  // Five of a Kind (any number): clear your statuses, hit fiveX of the foe's max health (its block soaks first), heal
  // fiveH; dn: Hands- (Zone B hits this much less); fiveOnce: how many a fight (the user: once; the Encore artifact: 1 more,
  // that one heals encoreH), fiveOne: one zone a turn (off); past that it plays as Four of a Kind. trade: the share a zone marked to clear a foe die plays at (round down). chainOnes: 1s on the turn's roll
  // that cost Chain Roll's 1 health.
  // v1.82.0 tuned with tools/dice-sim.js (10 dice: hits x0.8, blocks about x0.7, statuses about half, no Full House heal;
  // Encore's 2nd Five heals encoreH 0: forced on, full L5 + all threats 38% with heal 5, 27.5% with 0 (after Weak bands)).
  // v1.92.0 foe Weak 30% a hit (Weak 1 each turn kept it up all fight: full L3 + all threats 79.5%): pairWeak, flushWeak and
  // fourWeak 1 -> 0 with fourX 1.1 -> 1.35 (the v1.86.1 ladder: Four > Full House; Four Weak 1 kept it 71%) -> 22%; Two Pair's even high pair keeps Weak twoSt, and Long Weak (weakX) still gives an even Pair Weak.
  // v1.86.1 hand ladder (the user: Two Pair x2 beat everything): each hand worth more than the one below it (High < Pair <
  // Two Pair < Three < Straight / Flush < Full House < Four < Five). Two Pair: one status; Three blocks; Full House hits on
  // both numbers and heals; High, Two Pair a little less (bot, empty L3, value a zone: 3.9 / 5.3 / 5.8 / 7.2 / 8.0-8.5 / 9.5 / 10.2).
  D.HAND = { rr: 2, highX: 0.34, highB: 0.25, pairX: 0.4, pairB: 0.34, oddBurn: 1, oddChill: 1, pairWeak: 0, twoX: 0.24, twoB: 0.25, twoSt: 1, threeX: 0.8, threeB: 0.25,
    flushX: 0.14, flushB: 0.1, flushBurn: 1, flushChill: 0, flushWeak: 0, straightX: 0.22, fullX: 0.5, fullB: 0, fullH: 0.34, fourX: 1.35, fourWeak: 0,
    fiveX: 1 / 3, fiveH: 10, fiveOnce: 1, encoreH: 0, fiveOne: 0, trade: 0.5, dn: 1, chainOnes: 3, wager: 0.5, glove: 2, scarf: 2 };
  function xOf(m, n) { return n > 0 && m > 0 ? Math.max(1, Math.floor(m * n + 1e-9)) : 0; }
  // 'half', 'the', '1.5 \u00d7': a share in words.
  function xWord(m) { return m === 1 ? '' : m === 0.5 ? 'half of ' : m === 0.2 ? 'a fifth of ' : m === 0.34 || m === 1 / 3 ? 'a third of ' : m === 0.25 ? 'a quarter of ' : m === 0.75 ? 'three quarters of ' : m === 0.15 ? '15% of ' : m < 1 ? Math.round(m * 100) + '% of ' : m + ' \u00d7 '; }
  D.xWord = xWord;
  // Hone (a hand's +, the Magician's gear reward): this much more damage a level (2 levels at most).
  D.HONE = { high: 1, pair: 1, two: 1, three: 1, flush: 1, straight: 1, full: 1, four: 1 };
  D.HONE_MAX = 2;
  D.KPOOL = ['pair', 'two', 'three', 'flush', 'straight', 'full', 'four', 'high', 'herbs'];   // APPEND ONLY (reward draws)
  D.KRARE = ['three', 'flush', 'straight', 'full', 'four'];
  D.KBIG = ['three', 'flush', 'straight', 'full', 'four'];   // Heavy Wager's 'Three of a Kind or better'
  D.KCHAL = ['straight', 'flush', 'full', 'four'];           // Heavy Wager's challenge: all four in one fight
  D.honeLv = function (s, id) { return Math.min(D.HONE_MAX, (s && s.hone && s.hone[id]) || 0); };
  // A hand of dice values (1 to 5; a zone still filling has fewer). magic: a Magic die is in it (Five of a Kind plays as Four).
  // { id, v: the main number, v2: the 2nd (Two Pair's low pair, Full House's pair), rest: the other dice, odd, sum }.
  D.handRank = function (vals, magic) {
    var n = vals.length, c = {}, i, sum = 0;
    for (i = 0; i < n; i++) { c[vals[i]] = (c[vals[i]] || 0) + 1; sum += vals[i]; }
    var g = Object.keys(c).map(Number).map(function (v) { return { v: v, c: c[v] }; }).sort(function (a, b) { return b.c - a.c || b.v - a.v; });
    var rest = function (skip) { return vals.filter(function (v) { return skip.indexOf(v) < 0; }).sort(function (a, b) { return a - b; }); };
    var o = { id: 'high', v: 0, v2: 0, rest: [], odd: false, sum: sum, n: n };
    if (!n) return o;
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (g[0].c === 5) { o.id = magic ? 'four' : 'five'; o.v = g[0].v; return o; }
    if (g[0].c === 4) { o.id = 'four'; o.v = g[0].v; o.rest = rest([g[0].v]); return o; }
    if (n === 5 && g[0].c === 3 && g[1].c === 2) { o.id = 'full'; o.v = g[0].v; o.v2 = g[1].v; return o; }
    if (n === 5 && g.length === 5 && hi - lo === 4) { o.id = 'straight'; return o; }
    var odd = vals.every(function (v) { return v % 2 === 1; }), even = vals.every(function (v) { return v % 2 === 0; });
    if (n === 5 && (odd || even)) { o.id = 'flush'; o.odd = odd; return o; }
    if (g[0].c === 3) { o.id = 'three'; o.v = g[0].v; o.rest = rest([g[0].v]); return o; }
    if (g[0].c === 2 && g[1] && g[1].c === 2) { o.id = 'two'; o.v = g[0].v; o.v2 = g[1].v; o.rest = rest([g[0].v, g[1].v]); return o; }
    if (g[0].c === 2) { o.id = 'pair'; o.v = g[0].v; o.odd = g[0].v % 2 === 1; o.rest = rest([g[0].v]); return o; }
    o.v = hi; o.v2 = lo; return o;
  };
  // An odd pair's status (user: 'random Chill or Burn'): seeded by the room, turn and zone, so the preview shows it.
  function oddPick(s, f, hn, j) { return mix(s.seed, 21, s.floor, s.at, f ? f.turn : 0, hn * 2 + (j || 0)) % 2 ? 'chill' : 'burn'; }
  // What a hand does: { id, name, hit, blk, heal, burn, chill, weak, pierce, clean, half, muted }. vals: its dice; hn: the
  // zone (0: A, 1: B); half: the zone clears a foe die this turn (it plays at D.HAND.trade, round down).
  D.handEval = function (s, vals, magic, hn, half) {
    var f = s.fight, H = D.HAND, r = D.handRank(vals, magic), id = r.id;
    var o = { id: id, name: D.HAND_NAME[id], v: r.v, v2: r.v2, hit: 0, blk: 0, heal: 0, burn: 0, chill: 0, weak: 0, pierce: false, clean: false, half: false, muted: false, n: vals.length };
    var st = function (kind, n) { if (kind === 'weak') o.weak += n; else if (kind === 'burn') o.burn += n; else o.chill += n; };
    if (id === 'five') { o.clean = true; o.hit = xOf(H.fiveX, f ? f.max : 0); o.heal = f && f.fiveN ? H.encoreH : H.fiveH; }   // the 2nd (Encore): encoreH
    else if (id === 'high') { o.hit = xOf(H.highX, r.v); o.blk = xOf(H.highB, r.v2); }
    else if (id === 'pair') {
      o.hit = xOf(H.pairX, r.v); o.blk = r.rest.length ? xOf(H.pairB, r.rest[0]) : 0;
      if (r.odd) { var pk = oddPick(s, f, hn, 0); st(pk, pk === 'burn' ? H.oddBurn : H.oddChill); } else st('weak', H.pairWeak);
    } else if (id === 'two') {
      o.hit = xOf(H.twoX, r.v + r.v2); o.blk = r.rest.length ? xOf(H.twoB, r.rest[0]) : 0;
      st(r.v % 2 ? oddPick(s, f, hn, 0) : 'weak', H.twoSt);   // v1.86.1: the high pair's status only (was each pair's)
    } else if (id === 'three') { o.hit = xOf(H.threeX, r.v); o.blk = xOf(H.threeB, r.rest[0]); }
    else if (id === 'flush') {
      o.hit = xOf(H.flushX, r.sum);
      if (r.odd) { o.burn = H.flushBurn; o.chill = H.flushChill; } else { o.blk = xOf(H.flushB, r.sum); o.weak = H.flushWeak; }
    } else if (id === 'straight') { o.hit = xOf(H.straightX, r.sum); o.pierce = true; }
    else if (id === 'full') { o.hit = xOf(H.fullX, r.v + r.v2); o.blk = xOf(H.fullB, r.v); o.heal = xOf(H.fullH, r.v2); }
    else if (id === 'four') { o.hit = xOf(H.fourX, r.v); o.weak = H.fourWeak; }
    // Hone, the class tree, artifacts, the Hands tree (W), Heavy Wager, Second Act and Hands- (Zone B), Silk Scarf (Zone A).
    o.hit += D.honeLv(s, id) * (D.HONE[id] || 0);
    if (id === 'pair' || id === 'two') o.hit += T(s, 'kPair');
    if (id === 'straight' || id === 'flush') o.hit += T(s, 'kRun');
    if (id === 'full' || id === 'four') o.hit += T(s, 'kBig');
    if (id === 'high') { o.hit += T(s, 'kHigh'); o.blk += T(s, 'kHigh'); }
    if (id === 'pair' || id === 'two') o.blk += T(s, 'kStage');
    if ((id === 'high' || id === 'pair') && has(s, 'glove')) o.hit += H.glove;
    if (id === 'two') o.hit += W(s, 'twoX');
    if (id === 'high') o.burn += W(s, 'highBurn');
    if (id === 'three') o.blk += W(s, 'threeBlk');
    if (id === 'four') o.heal += W(s, 'fourHeal');
    if ((id === 'pair' || id === 'flush') && !r.odd) o.blk += W(s, 'evenBlk');
    if (id === 'pair' && !r.odd) o.weak += W(s, 'weakX');
    if (id === 'pair' && o.burn) o.burn += W(s, 'oddX');
    if (P(s, 'wager') && D.KBIG.indexOf(id) >= 0) o.hit = Math.floor(o.hit * (1 + H.wager));
    if (P(s, 'kRank') && id !== 'five') o.hit += Math.floor(D.HAND_IDS.indexOf(id) * P(s, 'kRank') + 1e-9);   // v1.87.0 Top Billing (the Magician's signature box)
    var g0 = s.gear && s.gear[0];
    if (hn === 1) { o.hit += T(s, 'kSecond'); if (g0 && g0.id === 'hands' && g0.dn) o.hit = Math.max(0, o.hit - H.dn); }
    if (hn === 0 && has(s, 'scarf')) o.blk += H.scarf;
    if (half) {
      o.half = true;
      ['hit', 'blk', 'heal', 'burn', 'chill', 'weak'].forEach(function (k) { o[k] = Math.floor(o[k] * H.trade + 1e-9); });
    }
    if (f && f.mute > 0 && (o.burn || o.chill || o.weak)) { o.burn = o.chill = o.weak = 0; o.muted = true; }
    return o;
  };
  // Dice in zone z (indexes), their numbers, a Magic die in it.
  function kIn(f, z) { var a = []; f.dice.forEach(function (x, i) { if (x.z === z) a.push(i); }); return a; }
  function zVals(f, z) { return kIn(f, z).map(function (i) { return f.dice[i].v; }); }
  function zMagic(f, z) { return kIn(f, z).some(function (i) { return f.dice[i].magic; }); }
  // No Five of a Kind now (D.HAND.fiveOnce a fight, the Encore artifact 1 more; one: Zone A plays one this turn): it plays as Four.
  D.fiveMax = function (s) { return D.HAND.fiveOnce ? D.HAND.fiveOnce + (has(s, 'encore') ? 1 : 0) : Infinity; };
  function noFive(s, f, one) { return !!(one || (f.fiveN || 0) >= D.fiveMax(s)); }
  D.noFive = function (s) { return !!(s.fight && noFive(s, s.fight, false)); };
  function kTradeOn(f) { return !!(f.kt && f.fd && f.fd[f.ktj]); }
  D.kIn = function (s, z) { var f = s.fight; return f && f.hands ? kIn(f, z) : []; };
  // What zone z does now (null while it is empty).
  D.zoneNow = function (s, z) {
    var f = s.fight;
    if (!f || !f.hands) return null;
    var v = zVals(f, z);
    if (!v.length) return null;
    var o = D.handEval(s, v, zMagic(f, z) || noFive(s, f, z === 'B' && D.HAND.fiveOne && D.handRank(zVals(f, 'A')).id === 'five'), z === 'B' ? 1 : 0, f.kt === z && kTradeOn(f));
    if (s.showman && f.hn < 2 && v.length === D.KSIZE) { var oa = z === 'B' ? D.zoneNow(s, 'A') : null; o.show = D.showRoll(s, o.id, z === 'B' ? 1 : 0, oa && oa.n === D.KSIZE ? oa.id : null); }   // v1.82.0 Showman (the preview)
    return o;
  };
  // The preview line: 'Pair of 7s: hit 14, block 3, Chill 1'.
  D.handText = function (o) {
    if (!o) return '';
    var nm = o.id === 'pair' || o.id === 'three' || o.id === 'four' || o.id === 'five' ? o.name + ' of ' + o.v + 's' : o.id === 'two' ? 'Two Pair, ' + o.v + 's and ' + o.v2 + 's' : o.id === 'full' ? 'Full House, ' + o.v + 's over ' + o.v2 + 's' : o.name;
    var p = [];
    if (o.clean) p.push('clear your statuses');
    if (o.hit) p.push('hit ' + o.hit + (o.pierce ? ' through Guard' : ''));
    if (o.blk) p.push('block ' + o.blk);
    if (o.heal) p.push('heal ' + o.heal);
    if (o.burn) p.push('Burn ' + o.burn);
    if (o.chill) p.push('Chill ' + o.chill);
    if (o.weak) p.push('foe Dazed ' + o.weak);
    if (o.show) p.push('Showman: ' + D.showText(o.show));
    return nm + ': ' + (p.length ? p.join(', ') : 'nothing') + (o.half ? ' (half: it clears a foe die)' : '') + (o.muted ? ' (Mute: no Burn, Chill or Dazed)' : '');
  };
  // v1.137.1 the same as an icon line (Icon text, dice-icons.js): '9 {fist} {pierce} + 4 {shield}'.
  D.handShort = function (o) {
    if (!o) return '';
    var p = [];
    if (o.clean) p.push('clear your statuses');
    if (o.hit) p.push(o.hit + ' {fist}' + (o.pierce ? ' {pierce}' : ''));
    if (o.blk) p.push(o.blk + ' {shield}');
    if (o.heal) p.push(o.heal + ' {heart}');
    if (o.burn) p.push(o.burn + ' {burn}');
    if (o.chill) p.push(o.chill + ' {chill}');
    if (o.weak) p.push('foe {dazed}' + o.weak);
    if (o.show) p.push('Showman: ' + D.showText(o.show));
    return (p.length ? p.join(' + ') : 'nothing') + (o.half ? ' (half: clears a foe die)' : '') + (o.muted ? ' ({mute}: no {burn}, {chill} or {dazed})' : '');
  };
  // The hand rules in a line each (How to play, the Hands lookup, the Library, the glossary). [name, does, example].
  D.handRules = function () {
    var H = D.HAND, w = xWord, sp = function (m) { return m === 1 ? 'the' : w(m) + 'the'; };
    return [
      ['High Card', 'Hit ' + sp(H.highX) + ' highest die, block ' + sp(H.highB) + ' lowest (round down, 1 at least).', [9, 6, 4, 2, 1]],
      ['Pair (odd)', 'Hit ' + sp(H.pairX) + ' pair\u2019s number, block ' + sp(H.pairB) + ' lowest other die, Burn ' + H.oddBurn + ' or Chill ' + H.oddChill + ' (the preview shows which).', [7, 7, 1, 4, 10]],
      ['Pair (even)', 'Hit ' + sp(H.pairX) + ' pair\u2019s number, block ' + sp(H.pairB) + ' lowest other die' + (H.pairWeak ? ', foe Dazed ' + H.pairWeak : '') + '.', [6, 6, 1, 4, 9]],
      ['Two Pair', 'Hit ' + w(H.twoX) + 'both pairs\u2019 numbers added, block ' + sp(H.twoB) + ' 5th die; the higher pair\u2019s status at ' + H.twoSt + '.', [8, 8, 3, 3, 6]],
      ['Three of a Kind', 'Hit ' + sp(H.threeX) + ' number' + (H.threeB ? ', block ' + sp(H.threeB) + ' lowest other die' : '') + '.', [9, 9, 9, 2, 5]],
      ['Flush (all odd)', 'Hit ' + sp(H.flushX) + ' sum, Burn ' + H.flushBurn + (H.flushChill ? ', Chill ' + H.flushChill : '') + '.', [1, 3, 5, 7, 9]],
      ['Flush (all even)', 'Hit ' + sp(H.flushX) + ' sum, block ' + sp(H.flushB) + ' sum' + (H.flushWeak ? ', foe Dazed ' + H.flushWeak : '') + '.', [2, 4, 4, 8, 10]],
      ['Straight', '5 in a row (1\u20135 up to 6\u201310): hit ' + sp(H.straightX) + ' sum, through Guard.', [3, 4, 5, 6, 7]],
      ['Full House', 'Hit ' + w(H.fullX) + 'the three\u2019s and the pair\u2019s numbers added' + (H.fullH ? ', heal ' + sp(H.fullH) + ' pair\u2019s number' : '') + '.', [7, 7, 7, 4, 4]],
      ['Four of a Kind', 'Hit ' + sp(H.fourX) + ' number' + (H.fourWeak ? ', foe Dazed ' + H.fourWeak : '') + '.', [6, 6, 6, 6, 2]],
      ['Five of a Kind', 'Any number: clear all your statuses, hit ' + w(H.fiveX) + 'the foe\u2019s max health (its block soaks first), heal ' + H.fiveH + '.' + (H.fiveOnce ? ' Once a fight (Encore: twice' + (H.encoreH !== H.fiveH ? (H.encoreH ? '; the 2nd heals ' + H.encoreH : '; the 2nd heals nothing') : '') + ').' : '') + (H.fiveOne ? ' One zone a turn.' : '') + ' After that, and with a Magic die, it plays as Four of a Kind.', [7, 7, 7, 7, 7]]
    ];
  };
  // The Hands lookup: for each hand id, 'A' / 'B' / 'A B' when a zone plays it now, 'can' when 5 of your 10 dice make
  // it now, else '' (not now). A Magic die counts as its number.
  D.handLook = function (s) {
    var f = s.fight, out = {};
    D.HAND_IDS.forEach(function (id) { out[id] = ''; });
    if (!f || !f.hands) return out;
    var v = f.dice.map(function (x) { return x.v; }), n = v.length, a = [], can = {};
    (function pick(st) {
      if (a.length === D.KSIZE) { can[D.handRank(a.map(function (i) { return v[i]; })).id] = 1; return; }
      for (var i = st; i <= n - (D.KSIZE - a.length); i++) { a.push(i); pick(i + 1); a.pop(); }
    })(0);
    D.HAND_IDS.forEach(function (id) { if (can[id]) out[id] = 'can'; });
    if (noFive(s, f, false)) out.five = 'used';   // once a fight (Encore: twice): it plays as Four of a Kind now
    D.KZ.forEach(function (z) {
      var zi = kIn(f, z);
      if (zi.length !== D.KSIZE) return;
      var id = D.handRank(zVals(f, z), zMagic(f, z) || noFive(s, f, z === 'B' && D.HAND.fiveOne && D.handRank(zVals(f, 'A')).id === 'five')).id;
      out[id] = out[id] && out[id] !== 'can' ? out[id] + ' ' + z : z;
    });
    return out;
  };
  function kLo(s) { return 1 + W(s, 'kLo'); }
  D.handLow = kLo;
  // One die: { u: the draw, v: the face } (Loaded: no 1s / 2s; Heavy Dice: 1 higher, 10 stays 10).
  function kRoll(s, f, i, k) {
    var u = mix(s.seed, 7, s.floor, s.at, f.turn, i, k), lo = kLo(s), v = lo + Math.floor(u / 4294967296 * (11 - lo));
    if (P(s, 'heavy')) v = Math.min(10, v + 1);
    return { u: u, v: v };
  }
  // Why a die can be locked (Hex, Cobweb, Bone Splinter, the foe traits): its tag.
  D.LOCK = { swift: 'Swift', hex: 'Hex', web: 'Cobweb', splint: 'Bone Splinter', thief: 'Dice Thief', sticky: 'Sticky', pair: 'Doubles' };
  // The turn's roll: 10 dice. Hex, Cobweb and Bone Splinter each lock one (from the last die back): the Magician never
  // loses one of its 10.
  function handDeal(s, f, locks) {
    f.dice = [];
    for (var i = 0; i < D.KDICE; i++) f.dice.push(mkDie(kRoll(s, f, i, 0).v, 10, s));
    var at = D.KDICE - 1;
    locks.forEach(function (why) { if (at >= 0) f.dice[at--].lock = why; });
  }
  // Free re-rolls a turn: 2, Worn Chip +1, Warm-Up (the fight's first turn); Frozen, Heavy Dice and Heavy Wager take 1 each.
  // v1.153.0 the re-rolls a fight starts with, all of them: the level's, Paid Rolls, Spare Throw and the tree's Lucky Roll (review bug 5)
  D.fightRR = function (s) { return s.rerolls + P(s, 'rr') + (G(s, 'steady') && (L(s) < 3 || s.cls === 'magician') ? 1 : 0) + (T(s, 'rr') || 0); };
  D.handRR = function (s, f) {
    var n = D.HAND.rr + (has(s, 'chip') && !P(s, 'noDie') ? 1 : 0) + (f.turn === 1 ? T(s, 'kFirst') : 0);
    n -= (f.frz ? 1 : 0) + (P(s, 'heavy') ? 1 : 0) + (P(s, 'wager') ? 1 : 0);
    return Math.max(0, n);
  };
  // The turn begins (its roll is down): its free re-rolls; Chain Roll (the Magician): a 10 on the roll gives 1 more
  // re-roll; D.HAND.chainOnes 1s on it cost 1 health (never below 1).
  function handStart(s, f) {
    f.hrr = D.handRR(s, f); f.hrrN = 0; f.chainUp = false;
    if (P(s, 'chain')) {
      if (f.dice.some(function (x) { return x.v === 10; }) && !P(s, 'noDie')) { f.hrr++; f.chainN = 1; f.chainUp = true; }
      if (f.dice.filter(function (x) { return x.v === 1; }).length >= D.HAND.chainOnes) { var oh = Math.max(0, Math.min(1, s.hp - 1)); s.hp -= oh; f.chainHurt = (f.chainHurt || 0) + oh; ouch(s, oh); }
    }
  }
  // Re-rolls you can still make this turn: free ones, then the fight's spare ones.
  D.handLeft = function (f) { return f && f.hands ? (f.hrr || 0) + Math.max(0, f.rrLeft || 0) + Math.max(0, f.trr || 0) : 0; };
  // A die a re-roll rolls: not placed, not locked, not a Magic die.
  function kFree(x) { return !x.z && !x.lock && !x.magic; }
  D.kFree = kFree;
  D.cantHandReroll = function (s) {
    var f = s.fight;
    if (!f || !f.hands || s.phase !== 'fight') return 'Not your turn.';
    if (f.hn >= 2) return 'You played both zones this turn.';
    if (!D.handLeft(f)) return 'No re-rolls left this turn.';
    if (!f.dice.some(kFree)) return 'Every die is placed or locked: take one out of a zone to roll it again.';
    return '';
  };
  // Re-roll every die not placed. Returns [{ d, from, v }] (out.spare: a spare re-roll was used; out.hurt: Paid Rolls) or null.
  D.handReroll = function (s) {
    if (D.cantHandReroll(s)) return null;
    var f = s.fight, spare = false;
    if (f.hrr > 0) f.hrr--;
    else if (f.rrLeft > 0) { f.rrLeft--; f.rrN++; spare = true; }
    else { f.trr--; f.trrN = (f.trrN || 0) + 1; spare = true; }
    f.hrrN++;
    var lo = Math.max(kLo(s), P(s, 'heavy') ? 2 : 1, has(s, 'spare') ? D.SPARE_MIN : 1);
    var out = [];
    f.dice.forEach(function (x, d) {
      if (!kFree(x)) return;
      var r = kRoll(s, f, d, 300 + f.hrrN), v = r.v, was = x.v;
      if (has(s, 'spare')) v = Math.max(v, D.SPARE_MIN);
      v = restless(s, r.u, 10, was, v, lo);
      x.v = v; delete x.sly; delete x.flip;
      out.push({ d: d, from: was, v: v });
    });
    if (spare && P(s, 'rrHurt')) { var ph = Math.max(0, Math.min(P(s, 'rrHurt'), s.hp - 1)); s.hp -= ph; ouch(s, ph); out.hurt = ph; }   // Paid Rolls: the spare ones
    out.spare = spare;
    sdReroll(s, f, out);
    return out;
  };
  // The Sentry Die re-rolls with your re-rolls (when it is not used), on its own stream.
  function sdReroll(s, f, out) { if (f.sd && f.sd.on < 0) { f.sdN = (f.sdN || 0) + 1; var w = f.sd.v; f.sd.v = sdRoll(s, f, f.sdN); out.sd = { from: w, v: f.sd.v }; } }
  // Place die d in zone z ('A' / 'B'), or take it out (z null: back with the dice not placed). A zone holds 5 at most.
  D.cantKPlace = function (s, d, z) {
    var f = s.fight, x = f && f.hands && f.dice[d];
    if (!x || s.phase !== 'fight') return 'No such die.';
    if (f.hn >= 2) return 'You played both zones this turn.';
    if (z && D.KZ.indexOf(z) < 0) return 'No such zone.';
    if (z && x.z !== z && kIn(f, z).length >= D.KSIZE) return 'Zone ' + z + ' holds 5 dice. Tap one of them, then this die, to swap.';
    return '';
  };
  D.kPlace = function (s, d, z) {
    if (D.cantKPlace(s, d, z)) return false;
    var x = s.fight.dice[d];
    if (z) x.z = z; else delete x.z;
    return true;
  };
  // Swap the places of dice d and e (a zone and the other zone, or a zone and the dice not placed).
  D.kSwap = function (s, d, e) {
    var f = s.fight, a = f && f.hands && f.dice[d], b = f && f.dice[e];
    if (!a || !b || d === e || f.hn >= 2 || s.phase !== 'fight' || (a.z || '') === (b.z || '')) return false;
    var za = a.z, zb = b.z;
    if (zb) a.z = zb; else delete a.z;
    if (za) b.z = za; else delete b.z;
    return true;
  };
  // ---- foe dice (option B, the user): before Play, mark ONE zone to clear foe die j. That zone counts its top die
  // (Stone Weight: its top two added; Lancet +2): that much or more clears the foe die (Bone Splinter: any; it locks a
  // die next turn), less chips it by that much; a Time Bomb: only a die of exactly its number clears it. The zone's hand plays at half (D.HAND.trade, round down). ----
  D.cantTrade = function (s, z, j) {
    var f = s.fight;
    if (!f || !f.hands || s.phase !== 'fight') return 'Not your turn.';
    if (f.hn >= 2) return 'You played both zones this turn.';
    if (!f.fd || !f.fd.length) return 'No foe die on you.';
    if (D.KZ.indexOf(z) < 0) return 'No such zone.';
    if (!f.fd[j]) return 'No foe die there.';
    return '';
  };
  // Mark zone z to clear foe die j (z null: no zone clears this turn).
  D.kTrade = function (s, z, j) {
    var f = s.fight;
    if (!z) { if (f && f.hands && f.hn < 2) { f.kt = null; f.ktj = -1; return true; } return false; }
    if (D.cantTrade(s, z, j)) return false;
    f.kt = z; f.ktj = j;
    return true;
  };
  // What zone z counts on foe die j now: { n, clear, lancet }.
  D.tradeVal = function (s, z, j) {
    var f = s.fight, x = f.fd && f.fd[j], v = zVals(f, z).sort(function (a, b) { return b - a; });
    if (!x || !v.length) return { n: 0, clear: false, lancet: 0 };
    var ln = has(s, 'lancet') && f.lanT !== f.turn ? D.FDT.lancet : 0, n = v[0] + (x.id === 'weight' && v.length > 1 ? v[1] : 0) + ln;
    // A Time Bomb: a die in the zone of exactly its number (the Lancet's +2 counts too); else nothing happens to it.
    if (x.id === 'bomb') { var ex = v.indexOf(x.v) >= 0, lx = !ex && !!ln && v.indexOf(x.v - ln) >= 0; return { n: ex || lx ? x.v : 0, clear: ex || lx, lancet: lx ? ln : 0, bomb: true }; }
    return { n: n, clear: x.id === 'splint' || n >= x.v, lancet: ln };
  };
  function tradeHit(s, f, z, ev) {
    var j = f.ktj, x = f.fd[j], tv = D.tradeVal(s, z, j);
    if (tv.lancet) { f.lanT = f.turn; ev.push({ k: 'lancet', n: tv.lancet }); }
    ev.push({ k: 'trade', z: z, id: x.id });
    if (x.id === 'splint') f.splint = (f.splint || 0) + 1;
    if (tv.bomb && !tv.clear) { ev.push({ k: 'fdmiss', id: x.id, j: j, n: x.v }); return; }   // no die of its number: it stays
    fdApply(s, f, j, tv.n, tv.clear, ev);
  }
  // Can you play? Each zone needs exactly 5 dice.
  D.cantPlay = function (s) {
    var f = s.fight;
    if (!f || !f.hands || s.phase !== 'fight') return 'Not your turn.';
    if (f.hn >= 2) return 'You played both zones this turn.';
    for (var k = 0; k < D.KZ.length; k++) { var n = kIn(f, D.KZ[k]).length; if (n !== D.KSIZE) return 'Zone ' + D.KZ[k] + ' needs 5 dice (' + n + ' now).'; }
    return '';
  };
  // Wild (Path B): Magic dice left this turn; '' or why die d cannot be set; set it to v (it is never re-rolled).
  D.magicLeft = function (s) { var f = s.fight; return f && f.hands ? Math.max(0, W(s, 'kWild') + (f.smag || 0) - (f.mag || 0)) : 0; };   // v1.82.0 + Showman's
  D.cantMagic = function (s, d, v) {
    var f = s.fight, x = f && f.dice[d];
    if (!f || !f.hands || s.phase !== 'fight' || !(W(s, 'kWild') || f.smag)) return 'Only Hands on the Wild path (or a Showman roll) have a Magic die.';
    if (f.hn >= 2) return 'You played both zones this turn.';
    if (!D.magicLeft(s)) return 'Magic die: used this turn.';
    if (!x) return 'No such die.';
    if (x.lock) return 'That die is locked (' + D.LOCK[x.lock] + ').';
    if (x.magic) return 'That die is a Magic die already.';
    if (v != null && !(v >= 1 && v <= 10 && v === (v | 0))) return 'Pick a number from 1 to 10.';
    return '';
  };
  D.magic = function (s, d, v) {
    if (v == null || D.cantMagic(s, d, v)) return false;
    var f = s.fight, x = f.dice[d];
    x.v = v; x.magic = true; f.mag = (f.mag || 0) + 1;
    return true;
  };
  // ---- v1.82.0 the Magician's quest Full Deck and its reward Showman (the user) ----
  // Full Deck: score each of the 9 hands once in a run (s.deck: bits of D.HAND_IDS; s.quests.deck: how many). A zone's
  // dice count as what they make (a Five of a Kind past its once a fight still ticks Five; a Magic die's does not).
  // Showman (s.showman, the rest of the run): the first time each hand is played in a fight (f.shown: bits) it also gets
  // one bonus, seeded (stream 23: seed, floor, room, turn, zone, hand), so a restart rolls the same: D.SHOW[k].
  D.SHOW = [
    { id: 'hit' },
    { id: 'blk' },
    { id: 'heal' },
    { id: 'move', text: 'move a status to the foe (none: immune to the next one)' },
    { id: 'magic', text: 'a Magic die next turn' }
  ];
  D.SHOW_N = { hit: 1, blk: 1, heal: 1 };   // tune (numbers only; the user's start: 3, 3, 2; sims: 3/3/2 empty L3 16.5%, 1/1/1 4%)
  D.DECK_N = D.HAND_IDS.length;
  function bitsN(b) { var n = 0; for (; b; b >>= 1) n += b & 1; return n; }
  D.deckN = function (s) { return bitsN(s.deck || 0); };
  D.deckHas = function (s, id) { return !!((s.deck || 0) & (1 << D.HAND_IDS.indexOf(id))); };
  // The Showman bonus hand id would get in zone k now (k 0: A, 1: B), or null (no Showman, or shown this fight).
  // other: the hand Zone A plays this turn (Zone B gets none for the same hand: A plays it first).
  D.showRoll = function (s, id, k, other) {
    var f = s.fight;
    if (!s.showman || !f || !f.hands) return null;
    var b = 1 << D.HAND_IDS.indexOf(id);
    if ((f.shown || 0) & b || (k === 1 && other === id)) return null;
    return D.SHOW[mix(s.seed, 23, s.floor, s.at, f.turn, k, D.HAND_IDS.indexOf(id)) % D.SHOW.length];
  };
  D.showText = function (x) { return x.id === 'hit' ? 'deal +' + D.SHOW_N.hit : x.id === 'blk' ? 'block +' + D.SHOW_N.blk : x.id === 'heal' ? 'heal ' + D.SHOW_N.heal : x.text; };
  // Your statuses the move bonus can take (the most turns first; Weak, Clumsy, Frozen, Mute).
  var KST = ['weak', 'clumsy', 'freeze', 'mute'];
  function showMove(s, f, ev) {
    var top = null;
    KST.forEach(function (k) { if ((f[k] || 0) > 0 && (!top || f[k] > f[top])) top = k; });
    if (!top) { if (!f.imm5) { f.imm5 = 'next'; ev.push({ k: 'showimm' }); } else ev.push({ k: 'shownone' }); return; }
    var n = f[top]; f[top] = 0;
    // On the foe: Weak, Clumsy and Mute as foe Weak (its hits 30% less); Frozen as Chill.
    if (top === 'freeze') ev.push({ k: 'chill', n: addChill(s, f, n), total: f.chill }); else weakFoe(f, n, ev);
    ev.push({ k: 'showmove', s: top, n: n });
  }
  // Tick the hands zone vals made (Full Deck); at all 9: done, Showman. Returns the quest done list or null.
  function deckTick(s, vals, magic) {
    s.deck = (s.deck || 0) | (1 << D.HAND_IDS.indexOf(D.handRank(vals, magic).id));
    if (typeof D.questState(s, 'deck') !== 'number') return null;
    s.quests.deck = D.deckN(s);
    if (s.quests.deck < D.DECK_N) return null;
    var q = D.quest('deck');
    s.quests.deck = 'done';
    questReward(s, q);
    return [{ id: q.id, name: q.name, msg: q.done }];
  }
  // Play both zones: the zone marked to clear a foe die does that first, then Zone A plays, then Zone B. Returns
  // { ok, ev, hand: Zone A's, hands: [A, B] }; it may end the fight. Traits read each zone as a hand: Nettle Skin (the
  // first a turn), Dull (a 1 in it: the hit 1 less), Odd or Even, Spiked (a 10 in a zone that hits: 1 health).
  D.playHand = function (s) {
    var why = D.cantPlay(s);
    if (why) return { ok: false, msg: why };
    var f = s.fight, ev = [], hands = [], tz = kTradeOn(f) ? f.kt : null;
    f.dice.forEach(function (x) { x.on = 0; });
    f.hn = 2;
    if (tz) tradeHit(s, f, tz, ev);
    f.kt = null; f.ktj = -1;
    for (var k = 0; k < D.KZ.length && s.phase === 'fight'; k++) {
      var z = D.KZ[k], vals = zVals(f, z), o = D.handEval(s, vals, zMagic(f, z) || noFive(s, f, D.HAND.fiveOne && k === 1 && hands[0].id === 'five'), k, z === tz);
      if (o.id === 'five') f.fiveN = (f.fiveN || 0) + 1;
      var sh = D.showRoll(s, o.id, k, hands[0] && hands[0].id);   // v1.82.0 Showman
      if (sh) { f.shown = (f.shown || 0) | (1 << D.HAND_IDS.indexOf(o.id)); o.show = sh; }
      hands.push(o);
      ev.push({ k: 'hand', z: z, id: o.id, name: D.handText(o) });
      if (sh) { if (sh.id === 'hit') o.hit += D.SHOW_N.hit; if (sh.id === 'blk') o.blk += D.SHOW_N.blk; if (sh.id === 'heal') o.heal += D.SHOW_N.heal; }
      var qd = deckTick(s, vals, zMagic(f, z));   // v1.82.0 Full Deck
      if (qd) ev.push({ k: 'quest', list: qd });
      if (sh) ev.push({ k: 'show', z: z, id: sh.id, hand: o.id });
      f.kinds = (f.kinds || 0) | (1 << D.HAND_IDS.indexOf(o.id));
      if (s.ach) { var kc = D.KCHAL.filter(function (id) { return f.kinds & (1 << D.HAND_IDS.indexOf(id)); }).length; s.ach.hands = Math.max(s.ach.hands || 0, kc); }
      var ez = ev.length;
      zonePlay(s, f, o, vals, ev, ez);
      if (s.phase === 'fight') oilBurn(f, ev, ez, false);
      if (sh && s.phase === 'fight' && sh.id === 'move') showMove(s, f, ev);
      if (sh && s.phase === 'fight' && sh.id === 'magic') f.smagNext = (f.smagNext || 0) + 1;
    }
    return { ok: true, ev: ev, hand: hands[0], hands: hands };
  };
  function zonePlay(s, f, o, vals, ev, ev0) {
    if (o.clean) {   // Five of a Kind: your statuses go
      var had = (f.weak || 0) + (f.clumsy || 0) + (f.freeze || 0) + (f.mute || 0);
      f.weak = 0; f.clumsy = 0; f.freeze = 0; f.mute = 0;
      ev.push({ k: 'five', n: had });
    }
    mirrorSkin(s, f, ev);
    cornered(s, f);
    f.bst = null; f.gx = false;
    f.cutA = tr(f, 'dull') && vals.indexOf(1) >= 0 ? 1 : 0;
    f.cutD = tr(f, 'oddeven') && f.turn % 2 === 0 ? 1 : 0;
    f.cutB = tr(f, 'oddeven') && f.turn % 2 === 1 ? 1 : 0;
    if (o.hit > 0) {
      var dn = o.pierce ? pierceFoe(f, o.hit) : hitFoe(f, o.hit);
      ev.push({ k: 'dmg', n: dn, pierce: o.pierce });
      if (vals.indexOf(10) >= 0 && tr(f, 'spiked')) traitHurt(s, 1, 'spiked', ev);
      if (dn >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1), why: 'wolf' });
      if (f.hp <= 0) { winFight(s, ev); return; }
    }
    f.cutA = 0; f.cutD = 0;
    if (o.blk > 0) ev.push({ k: 'block', n: addBlock(s, f, o.blk), total: f.pBlock });
    f.cutB = 0;
    if (o.burn) arrowBurn(f, o.burn, ev);
    if (o.chill) ev.push({ k: 'chill', n: addChill(s, f, o.chill), total: f.chill });
    if (o.weak) weakFoe(f, o.weak, ev);
    if (o.heal) ev.push({ k: 'heal', n: heal(s, o.heal) });
    afterHits(s, f, ev, ev0);
  }

  priv.handDeal = handDeal; priv.handStart = handStart; priv.sdReroll = sdReroll;
})(typeof window !== 'undefined' ? window : globalThis);
