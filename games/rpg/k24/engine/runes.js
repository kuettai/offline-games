// Pip Knights24 engine (K1): rune slots, attach, spell levels and uses per battle by hero level (15.8, 15.18).
// Slots: head, rhand, lhand (open by hero level, tune.slotOpen) hold spell runes or body runes; weapon holds a weapon
// rune. A hero with a fixed rune (D.heroes[h].rune: Aled's Heartwood, Linnet, Hedda, Saffi, ...) has it in the head
// slot for good. Spell runes: 4 levels, level n opens at hero level tune.spellOpen[n-1] (or, for a rune with
// seatsAt: [1, 8, 16, 24], at that many lit seats: Heartwood grows with the table). Uses per battle per level come
// from the hero's level (k24RuneUses), never from the rune. Attached runes state their % on the card. Pure, no DOM.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  var SLOTS = ['head', 'rhand', 'lhand', 'weapon'];

  function fixedOf(D, hero) { return (D.heroes[hero] && D.heroes[hero].rune) || null; }

  // k24RuneSlots(D, st, hero) -> [{ slot: head|rhand|lhand|weapon, open, rune, fixed }]
  RPG.k24RuneSlots = function (D, st, hero) {
    var T = RPG.k24Tune, H = st.heroes[hero] || {}, R = H.runes || {}, fx = fixedOf(D, hero);
    return SLOTS.map(function (s) {
      if (s === 'head' && fx) return { slot: s, open: true, rune: fx, fixed: true };
      return { slot: s, open: (H.lv || 1) >= T.slotOpen[s], rune: R[s] || null, fixed: false };
    });
  };

  // k24Attach(D, st, hero, slot, runeId|null) -> { ok, why }. A rune comes from the bag (st.bag) and goes back on
  // removal; moving one between heroes is free (15.8 Rune Hall). null removes. A fixed rune cannot move.
  RPG.k24Attach = function (D, st, hero, slot, runeId) {
    var H = st.heroes[hero];
    if (!H) return { ok: false, why: 'not recruited' };
    if (SLOTS.indexOf(slot) < 0) return { ok: false, why: 'no such slot' };
    var info = RPG.k24RuneSlots(D, st, hero).filter(function (x) { return x.slot === slot; })[0];
    if (info.fixed) return { ok: false, why: 'a fixed rune cannot be removed' };
    if (!info.open) return { ok: false, why: 'opens at Lv ' + RPG.k24Tune.slotOpen[slot] };
    H.runes = H.runes || {};
    if (runeId == null) { if (H.runes[slot]) RPG.k24BagAdd(st, H.runes[slot]); delete H.runes[slot]; return { ok: true, why: '' }; }
    var U = D.runes[runeId];
    if (!U) return { ok: false, why: 'not a rune' };
    if (U.fixed) return { ok: false, why: 'only ' + U.fixed + ' can hold it' };
    if (slot === 'weapon' && !(U.kind === 'attach' && U.on === 'weapon')) return { ok: false, why: 'weapon runes only' };
    if (slot !== 'weapon' && U.kind === 'attach' && U.on === 'weapon') return { ok: false, why: 'goes on the weapon' };
    if (!RPG.k24BagTake(st, runeId)) return { ok: false, why: 'not in the bag' };
    if (H.runes[slot]) RPG.k24BagAdd(st, H.runes[slot]);
    H.runes[slot] = runeId;
    return { ok: true, why: '' };
  };

  // k24RuneUses(lv) -> [l1, l2, l3, l4] uses per battle; k24SpellOpen(lv) -> highest open spell level (0-4)
  RPG.k24RuneUses = function (lv) { var u = [0, 0, 0, 0]; RPG.k24Tune.usesAt.forEach(function (x) { if (lv >= x[0]) u = x[1].slice(); }); return u; };
  RPG.k24SpellOpen = function (lv) { return RPG.k24Tune.spellOpen.filter(function (l) { return lv >= l; }).length; };

  // Seat gates of a rune that grows with the table: K5 data { openBy: 'seats', open: [1, 8, 16, 24] } (old K1 key: seatsAt).
  function seatGates(U) { return U.openBy === 'seats' ? (U.open || [1, 8, 16, 24]) : U.seatsAt || null; }
  RPG.k24SeatGates = seatGates;
  // Open levels of one rune for a hero: hero level, or lit seats for a rune that grows with the table.
  function openFor(D, st, hero, U) {
    var at = seatGates(U);
    if (at) { var n = RPG.k24SeatCount ? RPG.k24SeatCount(st) : 0; return at.filter(function (x) { return n >= x; }).length; }
    return RPG.k24SpellOpen((st.heroes[hero] || {}).lv || 1);
  }
  RPG.k24RuneOpen = function (D, st, hero, rune) { return D.runes[rune] ? openFor(D, st, hero, D.runes[rune]) : 0; };

  // k24Spells(D, st, b, hero) -> [{ rune, slot, el, n (1-4), name, target, power, heal, status, uses, left }]
  //   every open spell level of every spell rune the hero holds. b may be null (out of battle: left = uses).
  RPG.k24Spells = function (D, st, b, hero) {
    var out = [], lv = (st.heroes[hero] || {}).lv || 1, uses = RPG.k24RuneUses(lv);
    RPG.k24RuneSlots(D, st, hero).forEach(function (s) {
      var U = s.rune && D.runes[s.rune];
      if (!U || U.kind !== 'spell' || !s.open) return;
      var open = Math.min(openFor(D, st, hero, U), (U.levels || []).length);
      for (var n = 1; n <= open; n++) {
        var L = U.levels[n - 1], u = uses[n - 1] || (seatGates(U) ? 1 : 0);
        if (!u) continue;
        var used = b && b.hs[hero] && b.hs[hero].casts && b.hs[hero].casts[s.rune] ? b.hs[hero].casts[s.rune][n - 1] || 0 : 0;
        out.push({ rune: s.rune, slot: s.slot, el: U.el || null, n: n, name: L.name, target: L.target, power: L.power || 0,
          heal: L.heal || 0, status: L.status || null, cure: !!L.cure, raise: !!L.raise, uses: u, left: Math.max(0, u - used) });
      }
    });
    return out;
  };
  // Spend one cast of rune level n in this fight. Returns false when none is left.
  RPG.k24SpendCast = function (D, st, b, hero, rune, n) {
    var sp = RPG.k24Spells(D, st, b, hero).filter(function (x) { return x.rune === rune && x.n === n; })[0];
    if (!sp || sp.left <= 0) return false;
    var hs = b.hs[hero]; hs.casts = hs.casts || {}; hs.casts[rune] = hs.casts[rune] || [0, 0, 0, 0];
    hs.casts[rune][n - 1]++;
    return true;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
