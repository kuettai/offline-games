// Pip Ember & Ribbon: the chapter 4 end boss, The Shade (the Old Shrine), Soren's own shadow. Lv 15, Soren and Bram.
//   One body: 2600 HP, ATK 34, 8 Knots, weak Shield + Sword (band end boss 2600 / 34, 8 Knots, CONTRACT.md 7).
//   The fight is built around the Surge (DESIGN 4.3). Three new boss fields, ENGINE-NEEDS ch4 #1-#2:
//     mirror: 'soren'  - its Mirror move repeats Soren's last move back at him (a Surge-powered hit comes back big);
//     feed: { atk: 3 } - each Shade Surge Soren pays makes it ATK +3 for the rest of the fight (a greedy player loses);
//     calmCut: 2       - a calm: true move (Bram's Hold Fast, Calm Ember) cuts 2 of its Knots, whoever it targets.
//   Eclipse: round 4, then every 4 (2 rounds of warning), 50% max HP to the front hero. No part stops it: Undo the
//   Shade before its pin (Hold Fast 2 + Shield Bash + Steps). Below half HP it ties 2 more Knots.
//   A calmed win: `calm: true` (Star ch6 #8 name) - the win words say he holds it, he does not beat it.
// Tuned in 4c (tools/rpg-ribbon-chapters-sim.js): HP 1850 (was 2600), ATK 26 (34), Eclipse 41% (50%).
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/c4_shade.js',
    foes: {
      c4_shadebody: { name: 'The Shade', lv: 15, hp: 1850, atk: 26, def: 16, aim: 24, dodge: 10, will: 10, part: true, core: true, boss: true,
        gold: 600, drop: ['c4_shadeember'], knots: 8, weak: ['shield', 'sword'],
        moves: [{ name: 'Mirror', mirror: true, power: 1, target: 'front', look: 'slash' }, { name: 'Shadow Cut', power: 1.1, target: 'front', look: 'slash' },
          { name: 'Dark Echo', power: 0.6, target: 'all', shade: 1, look: 'burst' }] }
    },
    groups: { c4_g_shade: { foes: ['c4_shadebody'], boss: 'c4_shade' } },
    bosses: {
      c4_shade: { name: 'The Shade', lv: 15, mirror: 'soren', feed: { atk: 3 }, calmCut: 2, calm: true,
        big: { name: 'Eclipse', at: 4, every: 4, warn: 2, pct: 41, hint: 'Undo the Shade before it moves: calm moves cut 2 Knots' },
        phases: [{ below: 50, knot: 2, text: 'The Shade flares. It looks like Soren, angry: +2 Knots.' }] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
