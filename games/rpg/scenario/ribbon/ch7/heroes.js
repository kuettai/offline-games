// Pip Ember & Ribbon chapter 7 data: the Queen, a guest for the last fight (CONTRACT.md 6: she joins as form 2 of
// the Varek fight starts, bosses.c7_shadestorm.join), and the techs the four heroes learn in chapter 7 (learnAdd,
// learned from chapter 7 on). Guest: fixed gear, no EXP, in no combo; grow is all 0, so her Lv 25 stats stay put.
// She takes the shared extra slot (rules.extraSlot), and the last fight has no cheer (noCheer on both forms).
(function (root) {
  'use strict';
  var T = {
    file: 'ch7/heroes.js',
    heroes: {
      queen: { name: 'The Queen', role: 'Queen of Cinder Vale', color: '#9b7fe6', join: 25, guest: true,
        base: { hp: 190, atk: 52, def: 30, aim: 34, dodge: 20, will: 14, en: 40 },
        grow: { hp: 0, atk: 0, def: 0, aim: 0, dodge: 0, will: 0, en: 0 },
        learn: [[1, 'lullaby'], [1, 'dawnlight']],
        gear: { weapon: 'c7_queenblade', armor: 'c7_queengown' } }
    },
    learnAdd: { soren: [[23, 'shadeheart']], lila: [[23, 'stilldance']], dob: [[24, 'warbeat']], bram: [[24, 'kingsguard']] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
