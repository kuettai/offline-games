// Pip Knights24 engine (K1): gear slots Head, Body, Shield (some heroes), 1-2 Accessories (15.13).
// STUB from the contract step: the exported names and shapes are frozen (CONTRACT.md); the owner fills the body.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  // k24GearSlots(D, hero) -> ["head","body","shield"?,"acc1","acc2"?]  (from D.heroes[hero].shield / .accs)
  RPG.k24GearSlots = function (D, hero) { var H = D.heroes[hero] || {}, s = ["head", "body"]; if (H.shield) s.push("shield"); s.push("acc1"); if ((H.accs || 1) > 1) s.push("acc2"); return s; };
  // k24Equip(D, st, hero, slot, itemId|null) -> { ok, why }; k24HeroStats(D, st, hero) -> { hp, atk, def, aim, dodge, will, spd, reach, el }
  RPG.k24Equip = function (D, st, hero, slot, itemId) { return { ok: false, why: "stub" }; };
  RPG.k24HeroStats = function (D, st, hero) { var H = D.heroes[hero] || {}; return { hp: H.hp || 1, atk: H.atk || 1, def: H.def || 0, aim: H.aim || 0, dodge: H.dodge || 0, will: H.will || 0, spd: H.spd || 1, reach: H.reach || "S", el: null }; };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
