// Pip Knights24 engine (K1): the Smithy, one fixed weapon per hero grown by level for gold + materials (15.13).
// STUB from the contract step: the exported names and shapes are frozen (CONTRACT.md); the owner fills the body.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  // k24SmithCost(D, st, hero) -> { lv, next, gold, mats: { matId: n }, cap, ok, why }
  RPG.k24SmithCost = function (D, st, hero) { var lv = (st.heroes[hero] || {}).wlv || 0; return { lv: lv, next: lv + 1, gold: RPG.k24Tune.smithGold[lv + 1] || 0, mats: {}, cap: RPG.k24Tune.smithCap[st.smithTier || 0], ok: false, why: "stub" }; };
  // k24SmithUp(D, st, hero) -> { ok, why, lv }  (pays and raises st.heroes[hero].wlv)
  RPG.k24SmithUp = function (D, st, hero) { return { ok: false, why: "stub", lv: (st.heroes[hero] || {}).wlv || 0 }; };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
