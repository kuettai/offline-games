// Pip Knights24 world (K4): route-board rules on top of engine/route.js (read-only): night, fallen towns, back-visits, Void D.
// STUB from the contract step: the exported names and shapes are frozen (CONTRACT.md); the owner fills the body.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  // k24IsNight(date) -> true from tune.nightFrom to tune.nightTo, phone local time (15.11; no rest-till-night button)
  RPG.k24IsNight = function (date) { var h = (date || new Date()).getHours(), T = RPG.k24Tune; return T.nightFrom > T.nightTo ? (h >= T.nightFrom || h < T.nightTo) : (h >= T.nightFrom && h < T.nightTo); };
  // k24StopShown(D, st, boardId, stopId, date) -> bool   (stop.when / stop.gone / stop.night)
  RPG.k24StopShown = function (D, st, boardId, stopId, date) { return true; };
  // k24PlaceGone(D, st, placeId) -> null | { to: placeId, rumour } (15.9: a fallen town, its recruits moved)
  RPG.k24PlaceGone = function (D, st, placeId) { return null; };
  // k24BackVisits(D, st) -> [{ seat, board, stop, rumour }] open now (DESIGN 4b.1)
  RPG.k24BackVisits = function (D, st) { return []; };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
