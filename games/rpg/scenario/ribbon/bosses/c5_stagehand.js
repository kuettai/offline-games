// Pip Ember & Ribbon: the chapter 5 mid boss, the Runaway Stagehand (behind the Grand Stage curtain). Lv 13, Lila and Dob.
//   Stagehand (core, 1800 HP, 7 Knots, weak Frost + Drum) and its Sandbag Rig (part, 300 HP, 3 Knots, weak Fan + Gale):
//   band mid boss 2100 / 29, part 3-4 Knots (CONTRACT.md 7). A stage machine gone wild: ropes, pulleys, a crank face.
//   Counterweight: round 3, then every 4 (2 rounds of warning), 45% max HP to the front hero. It needs the Rig: cut the
//   sandbags down and it stops. Or Undo the Stagehand first: Drum Roll with 3 Steps cuts 5, Frost Note 1, a Drum Hit 1.
//   Below half HP: Gear Grind, +3 Knots (phase `knot`). Untuned: no Knots/Steps engine yet (ENGINE-NEEDS.md).
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/c5_stagehand.js',
    foes: {
      c5_stagehand: { name: 'Runaway Stagehand', lv: 13, hp: 1800, atk: 29, def: 14, aim: 22, dodge: 5, will: 8, part: true, core: true, boss: true,
        gold: 400, drop: ['c5_sparegear'], knots: 7, weak: ['frost', 'drum'],
        moves: [{ name: 'Crank Slam', power: 1.1, target: 'front', look: 'bonk' }, { name: 'Curtain Fall', power: 0.6, target: 'all', status: 'soot', base: 40, look: 'burst' },
          { name: 'Rope Lash', power: 1, target: 'lowest', look: 'slash' }] },
      c5_sandbags: { name: 'Sandbag Rig', lv: 13, hp: 300, atk: 18, def: 16, aim: 22, dodge: 4, will: 8, part: true, exp: 0, gold: 0,
        knots: 3, weak: ['fan', 'gale'],
        moves: [{ name: 'Sandbag Drop', power: 0.9, target: 'lowest', look: 'bonk' }] }
    },
    groups: { c5_g_stagehand: { foes: ['c5_stagehand', 'c5_sandbags'], boss: 'c5_stagehand' } },
    bosses: {
      c5_stagehand: { name: 'Runaway Stagehand', lv: 13,
        big: { name: 'Counterweight', at: 3, every: 4, warn: 2, pct: 45, needs: 'c5_sandbags', hint: 'cut down the Sandbag Rig, or Undo the Stagehand first' },
        phases: [{ below: 50, knot: 3, text: 'Gears grind. The Stagehand winds itself tight: +3 Knots.' }] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
