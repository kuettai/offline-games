// Pip Star Crew chapter 4 data: Rook-7, the caretaker robot (joins in the c4_boot scene in the Buried Lab), and the
// techs Kip, Oda and Bex learn in this chapter's level band (REVIEW B3), as a learnAdd table (ENGINE NEEDS E13).
// Owner: heroes job. Stats at level L = base + grow * (L - 1). Rook joins at Lv 17 (or party average - 1 if higher).
// A machine: no techs, skills only (SKILLS.md 1), so en is 0. Slow and tough; grows least DODGE (DESIGN 5).
// back: the level floor when Rook-7 returns in ch 6 (DESIGN 7.1). This file sets Rook's base + grow once (RULINGS 11).
(function (root) {
  'use strict';
  var T = {
    file: 'ch4/heroes.js',
    heroes: {
      rook: { name: 'Rook-7', role: 'Android', color: '#7d7ff7', join: 17, back: 24, machine: true,
        base: { hp: 52, atk: 12, def: 8, aim: 9, dodge: 3, will: 4, en: 0 },
        grow: { hp: 7, atk: 2.1, def: 1.6, aim: 0.7, dodge: 0.3, will: 0.4, en: 0 },
        learn: [[1, 'scan'], [1, 'cannon'], [1, 'overload'], [19, 'shutdown'], [20, 'shieldwall'], [24, 'repairbeam']],
        gear: { weapon: 'c4_oldarm', armor: 'c4_caremesh' } }
    },
    // merged into each hero's learn list by star.js join() (REVIEW A3); never edit the ch1/ch2 hero files
    learnAdd: { kip: [[18, 'overclock']], oda: [[15, 'mend2'], [16, 'lamp']], bex: [[17, 'quakefist']] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
