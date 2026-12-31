// Pip Knights24 army ui (K2): canvas war map, camera, mini-map, tokens, plan arrows. Browser only.
// STUB from the contract step: the exported names and shapes are frozen (CONTRACT.md); the owner fills the body.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  root.K24UI = root.K24UI || { screens: {} };
  root.K24UI.screens.army = { open: function (host, args) {}, close: function () {} };
  root.K24UI.screens.armyPrep = { open: function (host, args) {}, close: function () {} };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
