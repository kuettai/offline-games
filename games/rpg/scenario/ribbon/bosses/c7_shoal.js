// Pip Ember & Ribbon: optional boss, Grandmother Shoal (foes.md "Optional bosses", Lv 24). The Pell Sea Cave, deep pool,
// reached in chapter 7 ("after ch6") by Lila's food ship (maps.ch7 side place). One file a boss. Not needed for the story.
//   One core, 5600 HP, 10 Knots, weak Ember + Drum. Tide Shell: +3 Knots (the mock's 10% heal has no engine field: left out).
//   Great Whirlpool: round 4, then every 4 (2 rounds of warning), 50% to all. Old Song: Bind on one hero. Drop: Shoal Crown.
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/c7_shoal.js',
    foes: {
      c7_shoalf: { name: 'Grandmother Shoal', lv: 24, hp: 5600, atk: 44, def: 34, aim: 36, dodge: 4, will: 16, part: true, core: true, boss: true,
        gold: 2500, drop: ['c7_shoalcrown'], knots: 10, weak: ['ember', 'drum'],
        moves: [{ name: 'Tide Shell', wait: true, knot: 3 }, { name: 'Old Song', power: 0.6, target: 'front', status: 'daze', base: 45, look: 'burst' },
          { name: 'Flipper', power: 1.2, target: 'front', look: 'bonk' }] }
    },
    groups: { c7_g_shoal: { foes: ['c7_shoalf'], boss: 'c7_shoal' } },
    bosses: {
      c7_shoal: { name: 'Grandmother Shoal', lv: 24,
        big: { name: 'Great Whirlpool', at: 4, every: 4, warn: 2, pct: 50, hint: 'Undo her before her pin' },
        phases: [{ below: 50, knot: 3, text: 'Grandmother Shoal hums an old sea song. +3 Knots.' }] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
