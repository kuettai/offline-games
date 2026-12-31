// Pip Ember & Ribbon chapter 2: the cheer helper Tam (CONTRACT.md 6). A cheer is a guest that sits in the one extra
// slot: no EXP, no gear, cannot be targeted, acts once at the end of the strip with its `act`, and goes home at the
// next inn rest or when Lila Charms someone else. Lila gets him by Charm (rank 1) in Pell (towns/c2_pell.js).
// Stats are only there so the engine can show a card; grow is all 0 (a cheer never levels).
(function (root) {
  'use strict';
  var ZERO = { hp: 0, atk: 0, def: 0, aim: 0, dodge: 0, will: 0, en: 0 };
  var T = {
    file: 'ch2/heroes.js',
    heroes: {
      tam: { name: 'Tam', role: 'Cheer', color: '#5fb8a0', guest: true, cheer: true, join: 1,
        base: { hp: 20, atk: 4, def: 2, aim: 12, dodge: 8, will: 1, en: 0 }, grow: ZERO, learn: [], gear: {},
        act: { name: 'Shell Toss', power: 8, target: 'foe', text: 'Tam throws a shell at the front foe.' } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
