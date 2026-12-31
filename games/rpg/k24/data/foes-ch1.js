// Pip Knights24 ch1 foes and boss (K5). One file per chapter: data/foes-chN.js (+ data/foes-void.js).
// row: where it stands by default; reach: S | M | L | spell (foe AI uses the same row rules, 15.19).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('foes', { reedrat: { lv: 1, hp: 22, atk: 7, def: 2, aim: 4, dodge: 4, will: 0, spd: 6, row: 'front', reach: 'S', el: {}, gold: 4, exp: 5,
    drop: ['fenwood'], moves: [{ name: 'Bite', power: 1, target: 'hero' }], rune: null } });
  RPG.k24Add('bosses', { bogwarden: { foe: 'bogwarden', group: 'd_reedden_boss', chapter: 'ch1', lvAt: 5, target: [0.6, 0.8] } });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
