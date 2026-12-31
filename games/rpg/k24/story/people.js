// Pip Knights24 people (K3): who each hero / person is, their join rule and fixed rune id. Numbers are K5's (data/heroes-stats.js).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('people', { odrec: { name: 'Marshal Odrec', rune: 'ironclasp', side: 'foe' } });
  RPG.k24Add('seats', { hedda: { no: 1, chapter: 'ch1', room: 'runehall', squad: 'Rune', join: { flag: 'c1_seed' }, rune: 'kilnmark', main: true,
    hint: ['A rune carver follows the glow.', 'Low Ferry', 'the reed bank'], late: null, moves: null } });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
