// Pip Ember & Ribbon: the chapter 3 mid boss, Big Moss, the bandit chief of the coast road (foes mock, ch3). Lv 8.
// A map fight place (maps/ch3.js s11), not a dungeon: the mid
// boss is a boss group on the route map, with a main scene before it (c3_moss) and after it (c3_gates).
//   Big Moss (core, 1100 HP, 6 Knots, weak Ember + Sword). Tree Swing: round 3, then every 4 (2 rounds of warning),
//   35% max HP. Undo him (cut all 6 Knots) before his pin and that round's swing never happens (CONTRACT.md 2).
//   Under 70% he whistles for his boys: up to 2 Road Bandits (spawn). Under half HP the moss grows: +2 Knots.
//   The lesson: two heroes together. Ember Edge (2 hits) + 3 Steps = 5 cuts, and one more weak hit (Ember Cut, or
//   Lila's Pass the Beat giving Soren her Steps the round before).
//   Tuned in 4c (tools/rpg-ribbon-chapters-sim.js): HP 900 (was 1100), ATK 18 (22), Tree Swing 31% (35%).
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/c3_bigmoss.js',
    foes: {
      c3_moss: { name: 'Big Moss', lv: 8, hp: 900, atk: 18, def: 11, aim: 12, dodge: 4, will: 4, part: true, core: true, boss: true,
        gold: 220, drop: ['c3_mossclub'], knots: 6, weak: ['ember', 'sword'],
        moves: [{ name: 'Moss Club', power: 1.3, target: 'front', look: 'bonk' }, { name: 'Stomp', power: 0.7, target: 'all', look: 'bonk' },
          { name: 'Root Down', wait: true, heal: 6 }] }
    },
    groups: { c3_g_moss: { foes: ['c3_moss'], boss: 'c3_bigmoss' } },
    bosses: {
      c3_bigmoss: { name: 'Big Moss', lv: 8,
        big: { name: 'Tree Swing', at: 3, every: 4, warn: 2, pct: 31, hint: 'Undo Big Moss before his pin' },
        spawn: { part: 'c3_moss', below: 70, foe: 'c3_bandit', max: 2, text: 'Big Moss whistles: "Boys! Get them!"', hint: 'under 70% HP he whistles for two bandits' },
        phases: [{ below: 50, knot: 2, text: 'Moss grows over his coat: +2 Knots.' }] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
