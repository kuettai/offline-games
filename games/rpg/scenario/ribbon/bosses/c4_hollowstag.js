// Pip Ember & Ribbon: the chapter 4 mid boss, the Lantern Stag (Shade Wood glade). Lv 13, Soren and Bram.
//   Stag (core, 1900 HP, 7 Knots, weak Ember + Shield) and its Antler Lanterns (part, 300 HP, 3 Knots, weak Sword):
//   band mid boss 2200 / 30, part 3-4 Knots (CONTRACT.md 7).
//   Blue Fire: round 3, then every 4 (2 rounds of warning), 40% max HP to all. It needs the Lanterns: cut them down
//   and it stops. Or Undo the Stag (cut all 7 Knots) before its pin: Ember Edge with 3 Steps cuts 5, Bram's Shield
//   Bash 1 more, and a Shield Hit the last. Hollow Call adds 2 Shade pips to Soren: the wood feeds his anger.
//   Below half HP it Bolts: +2 Knots (phase `knot`). Untuned: no Knots/Steps engine yet (ENGINE-NEEDS.md).
// Tuned in 4c (tools/rpg-ribbon-chapters-sim.js): HP 2300 (was 1900), ATK 34 (30).
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/c4_hollowstag.js',
    foes: {
      c4_stag: { name: 'Lantern Stag', lv: 13, hp: 2300, atk: 34, def: 14, aim: 22, dodge: 6, will: 8, part: true, core: true, boss: true,
        gold: 400, drop: ['c4_stagantler'], knots: 7, weak: ['ember', 'shield'],
        moves: [{ name: 'Antler Sweep', power: 0.8, target: 'all', look: 'slash' }, { name: 'Hollow Call', power: 0.5, target: 'front', shade: 2, look: 'burst' },
          { name: 'Stamp', power: 1.2, target: 'front', look: 'bonk' }] },
      c4_lanterns: { name: 'Antler Lanterns', lv: 13, hp: 300, atk: 18, def: 16, aim: 22, dodge: 4, will: 8, part: true, exp: 0, gold: 0,
        knots: 3, weak: ['sword'],
        moves: [{ name: 'Cold Flame', power: 0.6, target: 'front', status: 'burn', base: 35, look: 'burst' }] }
    },
    groups: { c4_g_stag: { foes: ['c4_stag', 'c4_lanterns'], boss: 'c4_hollowstag' } },
    bosses: {
      c4_hollowstag: { name: 'Lantern Stag', lv: 13,
        big: { name: 'Blue Fire', at: 3, every: 4, warn: 2, pct: 40, target: 'all', needs: 'c4_lanterns', hint: 'cut down the Lanterns, or Undo the Stag first' },
        phases: [{ below: 50, knot: 2, text: 'The Lantern Stag bolts to the back of the glade: +2 Knots.' }] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
