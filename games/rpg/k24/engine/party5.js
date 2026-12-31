// Pip Knights24 engine (K1): party of 5 in 2 rows (3 front, 2 back), any 5 (15.2), split groups, bench catch-up (15.3).
// STUB from the contract step: the exported names and shapes are frozen (CONTRACT.md); the owner fills the body.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  // k24Party(st) -> { front: [ids], back: [ids] }   (st.formation; Aled is not forced in)
  RPG.k24Party = function (st) { var f = st.formation || { front: st.party.slice(0, 3), back: st.party.slice(3, 5) }; return { front: f.front.slice(), back: f.back.slice() }; };
  // k24SetParty(D, st, front, back) -> { ok, why }; k24Split(D, st, groups: [[ids]...]) -> { ok, why }; k24Rejoin(st)
  RPG.k24SetParty = function (D, st, front, back) { return { ok: false, why: "stub" }; };
  RPG.k24Split = function (D, st, groups) { return { ok: false, why: "stub" }; };
  RPG.k24Rejoin = function (st) { delete st.split; };
  // k24CatchUp(st, hero) -> new level (party average + tune.benchCatchUp, never lower than now)
  RPG.k24CatchUp = function (st, hero) { var ls = st.party.map(function (h) { return st.heroes[h].lv; }); var avg = Math.floor(ls.reduce(function (a, b) { return a + b; }, 0) / (ls.length || 1)); return Math.max(st.heroes[hero].lv, avg + RPG.k24Tune.benchCatchUp); };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
