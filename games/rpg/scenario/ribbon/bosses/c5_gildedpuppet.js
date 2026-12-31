// Pip Ember & Ribbon: the chapter 5 end boss, the Gilded Puppet (was "Golden Marionette" in the mocks; renamed on the
// name check, build-lead/HANDOVER.md; frozen id c5_gildedpuppet). Madame Ostra's giant gold puppet on the Grand Stage;
// she works it from a box on its back. Lv 15, Lila and Dob. Band end boss 2000 + 2 x 400 / 33, 6 Knots, parts 3-4.
//   Puppet (core, 2000 HP, 6 Knots, weak Gale + Frost), Left Hand (part, 400, 3 Knots, weak Fan + Drum),
//   Ostra's Box (part, 400, 4 Knots, weak Fan + Sword).
//   Ostra's Cue: round 3, then every 4 (3 rounds of warning), 60% max HP to the front hero. It needs the Box: break
//   Ostra's Box and the cue never comes. Or Undo the Puppet first (6 Knots: Gust and Frost Note cut one each; Gale Spin and Ice Chorus
//   cut one too, while they hit every part).
//   The Hand's Strings Bind one hero. Below half HP the Puppet takes a Grand Bow: +2 Knots.
// Tuned in 4c (tools/rpg-ribbon-chapters-sim.js): HP 1500 (was 2000), ATK 24 (33), Ostra's Cue 38% (60%).
(function (root) {
  'use strict';
  var GOLD = 'c5_goldribbon';
  var T = {
    file: 'bosses/c5_gildedpuppet.js',
    foes: {
      c5_puppet: { name: 'Gilded Puppet', lv: 15, hp: 1500, atk: 24, def: 15, aim: 24, dodge: 6, will: 10, part: true, core: true, boss: true,
        gold: 600, drop: [GOLD], knots: 6, weak: ['gale', 'frost'],
        moves: [{ name: 'Grand Bow', power: 0.8, target: 'all', look: 'bonk' }, { name: 'Gold Kick', power: 1.2, target: 'front', look: 'bonk' }] },
      c5_hand: { name: 'Left Hand', lv: 15, hp: 400, atk: 20, def: 14, aim: 24, dodge: 6, will: 8, part: true, exp: 0, gold: 0,
        knots: 3, weak: ['fan', 'drum'],
        moves: [{ name: 'Strings', power: 0.6, target: 'front', status: 'daze', base: 45, look: 'slash' }] },
      c5_box: { name: "Ostra's Box", lv: 15, hp: 400, atk: 18, def: 16, aim: 24, dodge: 4, will: 10, part: true, exp: 0, gold: 0,
        knots: 4, weak: ['fan', 'sword'],
        moves: [{ name: 'Fan Snap', power: 0.7, target: 'lowest', look: 'slash' }] }
    },
    groups: { c5_g_puppet: { foes: ['c5_puppet', 'c5_hand', 'c5_box'], boss: 'c5_gildedpuppet' } },
    bosses: {
      c5_gildedpuppet: { name: 'Gilded Puppet', lv: 15,
        big: { name: "Ostra's Cue", at: 3, every: 4, warn: 3, pct: 38, needs: 'c5_box', hint: "break Ostra's Box, or Undo the Puppet first" },
        phases: [{ below: 50, knot: 2, text: 'The Gilded Puppet takes a Grand Bow. Gold strings pull tight: +2 Knots.' }] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
