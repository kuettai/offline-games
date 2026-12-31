// Pip Knights24 engine (K1): rune slots, attach, spell levels and uses per battle by hero level (15.8, 15.18).
// STUB from the contract step: the exported names and shapes are frozen (CONTRACT.md); the owner fills the body.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  // k24RuneSlots(D, st, hero) -> [{ slot: head|rhand|lhand|weapon, open, rune, fixed }]
  RPG.k24RuneSlots = function (D, st, hero) {
    var T = RPG.k24Tune, H = st.heroes[hero] || {}, R = H.runes || {};
    return ["head", "rhand", "lhand", "weapon"].map(function (s) { return { slot: s, open: (H.lv || 1) >= T.slotOpen[s], rune: R[s] || null, fixed: !!(D.heroes[hero] && D.heroes[hero].rune && R[s] === D.heroes[hero].rune) }; });
  };
  // k24Attach(D, st, hero, slot, runeId|null) -> { ok, why }  (null removes; a fixed rune cannot be removed)
  RPG.k24Attach = function (D, st, hero, slot, runeId) { return { ok: false, why: "stub" }; };
  // k24RuneUses(lv) -> [l1, l2, l3, l4] uses per battle; k24SpellOpen(lv) -> highest open spell level (0-4)
  RPG.k24RuneUses = function (lv) { var u = [0, 0, 0, 0]; RPG.k24Tune.usesAt.forEach(function (x) { if (lv >= x[0]) u = x[1].slice(); }); return u; };
  RPG.k24SpellOpen = function (lv) { return RPG.k24Tune.spellOpen.filter(function (l) { return lv >= l; }).length; };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
