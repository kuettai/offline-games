// Pip Knights24 items, armor, accessories, materials (K5). Drops and shops give these and runes only (15.13).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('items', { herb: { heal: 30, price: 10, target: 'hero', battle: true } });
  RPG.k24Add('armor', { cap: { slot: 'head', def: 1, price: 40, who: null } });
  RPG.k24Add('accs', { boots: { mods: { spd: 1 }, pct: null, price: 60 } });
  RPG.k24Add('mats', { iron: { price: 8, from: [] } });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
