// Pip Knights24 army data (K2 owns its own numbers): seat roles, pair powers, battles. One sample row each.
// Shapes: CONTRACT.md sec 4 (army). Split per battle when it grows (army/battle-<id>.js), data files are size-exempt.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('army.roles', { ewan: { role: 'Foot', troops: 20 } });
  RPG.k24Add('army.powers', { emberVolley: { pair: ['hedda', 'wyn'], effect: { type: 'area', flat: 12, range: [2, 4] }, colour: '#b5482f', word: 'EMBER VOLLEY' } });
  RPG.k24Add('army.battles', { ab_causeway: { chapter: 'ch3', cols: 10, rows: 8, map: [], start: [], foes: [], turns: 12, goal: 'rout', hints: [] } });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
