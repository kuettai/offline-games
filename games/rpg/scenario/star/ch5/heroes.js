// Pip Star Crew chapter 5 data: Joss, Kip's dad, a guest for the moon trip (joins in the opening scene, leaves at the
// chapter end). Owner: ch5 (REVIEW B1: ch5 owns the hero; ch4 owns people.joss, his face and town sprite).
// Guest: fixed gear, no EXP, in no combo. grow is all 0, so his Lv 22 stats stay put even if EXP reaches him.
(function (root) {
  'use strict';
  var T = {
    file: 'ch5/heroes.js',
    heroes: {
      joss: { name: 'Joss', role: 'Surveyor', color: '#7a9cff', join: 22, guest: true,
        base: { hp: 176, atk: 54, def: 24, aim: 34, dodge: 22, will: 10, en: 26 },
        grow: { hp: 0, atk: 0, def: 0, aim: 0, dodge: 0, will: 0, en: 0 },
        learn: [[1, 'survey'], [1, 'steady']],
        gear: { weapon: 'c5_surveyrod', armor: 'c5_surveycoat' } }
    },
    // the ch5 band (REVIEW B3): learned from chapter 5 on (star.js tags a chN/ learnAdd with N)
    learnAdd: { kip: [[20, 'frost3']], oda: [[22, 'mendall2']], bex: [[23, 'charge3']] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
