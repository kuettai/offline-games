// Pip Ember & Ribbon: the chapter 2 boss, the Lantern Eel (foes mock, ch2). It stole Pell's festival lantern and hangs
// it from the glowing Lure on its brow. Sea Cave pool. Lv 5, Lila alone. One file a boss.
//   Eel (core, 420 HP, 5 Knots, weak Fan + Gale) and its Lure (part, 100 HP, 2 Knots, weak Gale).
//   Lure Light: round 3, then every 4 (2 rounds of warning), 40% max HP and Bind. It needs the Lure: break the Lure and
//   it stops. Or Undo the Eel (cut all 5 Knots) before its pin, and that round's light never shines (CONTRACT.md 2).
//   The lesson: save 2 Steps, then Fan Flurry (3 hits + 2 = 5 hits, each Fan) cuts all 5 Knots at once; Gust (Gale)
//   cuts the Lure. Under half HP it dives for 1 round (no part can be hit, none acts) and comes up with +2 Knots.
//   Tuned in 4b (tools/rpg-ribbon-chapters-sim.js): HP 340, ATK 11, Lure Light 33%, Lure 80 HP.
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/c2_lanterneel.js',
    foes: {
      c2_eel: { name: 'Lantern Eel', lv: 5, hp: 340, atk: 11, def: 7, aim: 12, dodge: 7, will: 4, part: true, core: true, boss: true,
        gold: 140, drop: ['c2_pearlbell'], knots: 5, weak: ['fan', 'gale'],
        moves: [{ name: 'Tail Slap', power: 1.2, target: 'front', look: 'slash' }, { name: 'Bite', power: 1, target: 'front', look: 'bite' },
          { name: 'Splash', power: 0.8, target: 'front', status: 'soot', base: 35, look: 'burst' }] },
      c2_lure: { name: 'Lure', lv: 5, hp: 80, atk: 8, def: 8, aim: 12, dodge: 4, will: 4, part: true, exp: 0, gold: 0,
        knots: 2, weak: ['gale'],
        moves: [{ name: 'Flicker', power: 0.5, target: 'front', status: 'soot', base: 30, look: 'beam' }] }
    },
    groups: { c2_g_lantern: { foes: ['c2_eel', 'c2_lure'], boss: 'c2_lanterneel' } },
    bosses: {
      c2_lanterneel: { name: 'Lantern Eel', lv: 5,
        big: { name: 'Lure Light', at: 3, every: 4, warn: 2, pct: 33, status: 'daze', base: 60, needs: 'c2_lure', hint: 'break the Lure, or Undo the Eel first' },
        dive: { part: 'c2_eel', below: 50, rounds: 1, text: 'The Lantern Eel dives under the pool!' },
        phases: [{ below: 50, knot: 2, text: 'It comes up coiled tight: +2 Knots.' }] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
