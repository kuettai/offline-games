// Pip Ember & Ribbon chapter 3: the cheer helper Wes, Bellmarch's lamp boy (CONTRACT.md 6). Lila gets him by Charm
// (rank 2) in Bellmarch (towns/c3_bellmarch.js). A cheer: no EXP, no gear, cannot be targeted, acts once at the end of
// the strip, and goes home at the next inn rest or when Lila Charms someone else. Dob joins in scene c3_dob (join: 6,
// heroes.js). No new techs this chapter: Pass the Beat (Lv 6), Calm Step (Lv 7) and Ember Cleave (Lv 8) are in heroes.js.
(function (root) {
  'use strict';
  var ZERO = { hp: 0, atk: 0, def: 0, aim: 0, dodge: 0, will: 0, en: 0 };
  var T = {
    file: 'ch3/heroes.js',
    heroes: {
      wes: { name: 'Wes', role: 'Cheer', color: '#f3bf55', guest: true, cheer: true, join: 6,
        base: { hp: 40, atk: 10, def: 4, aim: 14, dodge: 10, will: 2, en: 0 }, grow: ZERO, learn: [], gear: {},
        act: { name: 'Lamp Toss', power: 22, el: 'ember', target: 'foe', text: 'Wes throws a lit lamp at the front foe. Counts as Ember.' } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
