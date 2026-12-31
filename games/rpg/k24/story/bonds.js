// Pip Knights24 bonds (K3): SLOT for the cast work's bonds.json (rpg3-knights/cast/bonds.json, not landed yet).
// K3 copies it here as data (no fetch: the page is offline and loads only scripts). Shape: CONTRACT.md sec 4.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('bonds', { ferry: { heroes: ['aled', 'ewan'], room: 'warroom', flag: 'c2_gate', night: false, scene: 'bond_ferry' } });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
