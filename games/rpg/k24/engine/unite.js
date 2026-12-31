// Pip Knights24 engine (K1): Unite moves, shared-turn model with cooldown (15.21, UNITE.md option A).
// STUB from the contract step: the exported names and shapes are frozen (CONTRACT.md); the owner fills the body.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  // k24UniteState(D, st, b, uniteId, byHero) -> { ok, why, members, cd, cancels: [heroId] }
  //   why: "" | "not lit" | "<hero> is not in the party" | "<hero> must stand in the front row" | "<hero> is down" | "<hero> already acted" | "Ready in N" | "Used this battle"
  RPG.k24UniteState = function (D, st, b, uniteId, byHero) { var U = D.unites[uniteId] || {}; return { ok: false, why: "stub", members: (U.heroes || []).slice(), cd: 0, cancels: [] }; };
  // k24UniteCd(mult) -> rounds | "once" (from tune.uniteCd); k24UniteCast(D, st, b, uniteId, target, ev) -> ev (pushes { t: "unite", ... })
  RPG.k24UniteCd = function (mult) { var c = RPG.k24Tune.uniteCd; for (var i = 0; i < c.length; i++) if (mult < c[i][0]) return c[i][1]; return "once"; };
  RPG.k24UniteCast = function (D, st, b, uniteId, target, ev) { return ev || []; };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
