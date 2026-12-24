// Pip Farm seeds (v1.189.0, offline-apps-design/pipfarm-depth): the seed bag, Gold seeds, the seed stall and the seed packet.
// The bag holds BAG0 seeds (+10 a Bigger bag). Replant seeds that do not fit are "extra": EXTRA_GOLD extra = 1 Gold seed.
// Gold seeds also come from acorns (pf-events.js) and diary stamps (pf-quests.js); they buy the stall's lasting perks.
// No DOM. Saved fields: bag, bags, gold, goldEver, spare, pk (the day of the last packet). Tests: tests/logic-pipfarm-depth.test.js.
(function (root) {
  'use strict';
  var P = root.PipFarm || require('./pipfarm.js');

  var BAG0 = 60, BAG_STEP = 10, EXTRA_GOLD = 20;
  var PACKET_MIN = 60, PACKET_LOW = 1e6;   // the seed packet: 60 minutes of pay, at least 1M; 1 a day
  // The stall: each perk once. id matches PipFarm.PERKS (read by pipfarm.js and pf-quests.js).
  var STALL = [
    { id: 'roots1', name: 'Deep roots I', gold: 2, says: 'Time away pays up to 10 h' },
    { id: 'lucky6', name: 'Lucky 6 Lv 6', gold: 3, says: 'A 6 pays x7 (needs Lucky 6 Lv 5)', need: function (s) { return s.lv.lucky >= 5; } },
    { id: 'twin3', name: 'Twin rows III', gold: 4, says: 'Four or more of a face pay x4 (needs Twin rows Lv 2)', need: function (s) { return s.lv.pair >= 2; } },
    { id: 'reroll', name: 'Spare reroll', gold: 2, says: '2 daily quest rerolls a day' },
    { id: 'roots2', name: 'Deep roots II', gold: 3, says: 'Time away pays up to 12 h', need: function (s) { return !!s.perk.roots1; } },
    { id: 'lucky7', name: 'Lucky 6 Lv 7', gold: 5, says: 'A 6 pays x8', need: function (s) { return !!s.perk.lucky6; } }
  ];
  // Perks that need a shop level still count when bought: the level comes back after a Replant.
  function stallOf(id) { return STALL.filter(function (p) { return p.id === id; })[0] || null; }
  function canPerk(s, id) { var p = stallOf(id); return !!p && !s.perk[id] && s.gold >= p.gold && (!p.need || p.need(s)); }
  function buyPerk(s, id) {
    if (!canPerk(s, id)) return null;
    var p = stallOf(id);
    s.gold -= p.gold; s.perk[id] = 1;
    return { perk: p, got: P.checkGoals(s, null) };
  }
  function bagCost(s) { return 3 + s.bags; }       // Gold seeds: 3, then 4, 5 ...
  function canBag(s) { return s.gold >= bagCost(s); }
  function buyBag(s) {
    if (!canBag(s)) return null;
    var c = bagCost(s);
    s.gold -= c; s.bags++; s.bag += BAG_STEP;
    return { cost: c, bag: s.bag };
  }
  function addGold(s, n) { s.gold += n; s.goldEver += n; }
  // Seeds into the bag. Returns { fit, extra, gold } (extra: seeds over the bag; gold: Gold seeds they made).
  function addSeeds(s, k) {
    var fit = Math.max(0, Math.min(k, s.bag - s.seeds)), extra = k - fit;
    s.seeds += fit;
    s.spare += extra;
    var g = Math.floor(s.spare / EXTRA_GOLD);
    s.spare -= g * EXTRA_GOLD;
    if (g) addGold(s, g);
    return { fit: fit, extra: extra, gold: g };
  }
  // What a Replant of this field would do (for the card): seeds k, how many fit, Gold seeds made.
  function preview(s) {
    var k = P.seedsFor(s.field), fit = Math.max(0, Math.min(k, s.bag - s.seeds)), extra = k - fit;
    return { k: k, fit: fit, extra: extra, gold: Math.floor((s.spare + extra) / EXTRA_GOLD), spare: (s.spare + extra) % EXTRA_GOLD };
  }

  function packetPrice(s) { return Math.max(PACKET_LOW, Math.round(PACKET_MIN * P.payMin(s))); }
  function packetState(s, day) {
    if (!s.lv.auto) return 'auto';
    if (s.pk === day) return 'done';
    if (s.seeds >= s.bag) return 'full';
    return s.pips >= packetPrice(s) ? 'ok' : 'poor';
  }
  function buyPacket(s, day) {
    if (packetState(s, day) !== 'ok') return null;
    var c = packetPrice(s);
    s.pips -= c; s.pk = day;
    addSeeds(s, 1);
    return { cost: c, got: P.checkGoals(s, null) };
  }

  function int(x, lo, hi) { x = +x; return isFinite(x) && x >= lo && x <= hi ? Math.floor(x) : null; }
  P.addPart({
    id: 'seeds',
    fresh: function (s) { s.bag = BAG0; s.bags = 0; s.gold = 0; s.goldEver = 0; s.spare = 0; s.pk = ''; },
    read: function (s, o) {
      var b = int(o.bags, 0, 1e4); if (b != null) s.bags = b;
      ['gold', 'goldEver'].forEach(function (k) { var x = int(o[k], 0, 1e9); if (x != null) s[k] = x; });
      var sp = int(o.spare, 0, EXTRA_GOLD - 1); if (sp != null) s.spare = sp;
      if (s.goldEver < s.gold) s.goldEver = s.gold;
      if (typeof o.pk === 'string' && /^\d{4}-\d\d-\d\d$/.test(o.pk)) s.pk = o.pk;
      // The bag: at least BAG0 + the bags bought; an old save (before v1.189.0) keeps every seed, the bag sized up to fit
      // (rounded up to 10: 185 seeds, a 190 bag). Nothing is taken away.
      var bag = int(o.bag, BAG0, 1e9), min = BAG0 + s.bags * BAG_STEP;
      s.bag = Math.max(bag != null ? bag : 0, min, Math.ceil(s.seeds / BAG_STEP) * BAG_STEP);
    },
    save: function (o, s) { o.bag = s.bag; o.bags = s.bags; o.gold = s.gold; o.goldEver = s.goldEver; o.spare = s.spare; o.pk = s.pk; },
    // P.replant made n.seeds = s.seeds + k; the bag decides what fits.
    replant: function (n, s, r) {
      n.bag = s.bag; n.bags = s.bags; n.gold = s.gold; n.goldEver = s.goldEver; n.spare = s.spare; n.pk = s.pk;
      n.seeds = s.seeds;
      var a = addSeeds(n, r.seeds);
      r.fit = a.fit; r.extra = a.extra; r.gold = a.gold;
    }
  });

  var PFSeeds = {
    BAG0: BAG0, BAG_STEP: BAG_STEP, EXTRA_GOLD: EXTRA_GOLD, PACKET_MIN: PACKET_MIN, STALL: STALL,
    stallOf: stallOf, canPerk: canPerk, buyPerk: buyPerk, bagCost: bagCost, canBag: canBag, buyBag: buyBag,
    addGold: addGold, addSeeds: addSeeds, preview: preview, packetPrice: packetPrice, packetState: packetState, buyPacket: buyPacket
  };
  P.seeds = PFSeeds;
  if (typeof module !== 'undefined' && module.exports) module.exports = PFSeeds;
  else root.PFSeeds = PFSeeds;
})(typeof window !== 'undefined' ? window : globalThis);
