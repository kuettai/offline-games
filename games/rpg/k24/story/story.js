// Pip Knights24 story (K3): recruit conditions, seat hints, chapter step helpers (DESIGN 3, 4b.1, 15.9).
// STUB from the contract step: the exported names and shapes are frozen (CONTRACT.md); the owner fills the body.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  // k24CanJoin(D, st, seatId) -> { ok, why }   (from D.seats[seatId].join: { flag | seats | item | duel | job | hero | night })
  RPG.k24CanJoin = function (D, st, seatId) { return { ok: false, why: "stub" }; };
  // k24SeatHint(D, st, seatId, layer: 0 vague | 1 board | 2 stop) -> text; k24SeatCount(st) -> lit seats
  RPG.k24SeatHint = function (D, st, seatId, layer) { var S = D.seats[seatId] || {}; return (S.hint || [])[layer || 0] || ""; };
  RPG.k24SeatCount = function (st) { return Object.keys(st.seats || {}).length; };
  // k24BondsLit(D, st) -> [uniteId] whose bond event is done (st.flags["bond_" + id])
  RPG.k24BondsLit = function (D, st) { return Object.keys(D.bonds).filter(function (k) { return st.flags && st.flags["bond_" + k]; }); };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
