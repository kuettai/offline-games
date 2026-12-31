// Pip Knights24 hero stats and weapons (K5). Who they are is K3's (story/people.js); numbers are here.
// One fixed weapon per hero (15.13): weapons[hero].lv[n] = { atk, mats: { matId: n } } for Smithy level n (index 0 = base).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('heroes', { aled: { hp: 40, atk: 9, def: 4, aim: 6, dodge: 4, will: 3, spd: 8, reach: 'M', shield: false, accs: 1, rune: 'heartwood',
    grow: { hp: 6, atk: 2, def: 1, spd: 0.5 }, row: 'front' } });
  RPG.k24Add('weapons', { aled: { name: 'Ferry Pole', reach: 'M', lv: [{ atk: 0, mats: {} }, { atk: 3, mats: { fenwood: 2 } }] } });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
