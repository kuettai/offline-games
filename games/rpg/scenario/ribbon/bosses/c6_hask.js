// Pip Ember & Ribbon: the chapter 6 end boss, General Hask (foes.md ch6, Lv 20). The Valley Front. One file a boss.
//   Bram's old friend from the Queen's guard, now Varek's general. 4000 HP, 8 Knots, weak Shield + Fan.
//   Charge!: round 3, then every 4 (3 rounds of warning), 50% max HP to every hero. Nothing breaks it off, so Undo him
//   before his pin (Bram's Shield Bash and Oath Strike, Lila's Fan Flurry with Steps), or Wall Up / Last Wall.
//   Old Guard: he ties 2 Knots back on. Below 30% Bram lowers his shield and Hask's spear shakes (phase text).
//   A calmed win (`calm: true`, the Star ch6 field): he is spared, not beaten (scene c6_spare; DESIGN 3 "spared").
// Tuned in 4c (tools/rpg-ribbon-chapters-sim.js): HP 4300 (was 4000), ATK 41 (40).
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/c6_hask.js',
    foes: {
      c6_general: { name: 'General Hask', lv: 20, hp: 4300, atk: 41, def: 30, aim: 32, dodge: 10, will: 12, part: true, core: true, boss: true,
        gold: 900, drop: ['c6_badge'], knots: 8, weak: ['shield', 'fan'],
        moves: [{ name: 'Banner Spear', power: 1.2, target: 'front', look: 'slash' }, { name: 'Sweep', power: 0.7, target: 'all', look: 'slash' },
          { name: 'Old Guard', wait: true, knot: 2 }] }
    },
    groups: { c6_g_hask: { foes: ['c6_general'], boss: 'c6_hask' } },
    bosses: {
      c6_hask: { name: 'General Hask', lv: 20, calm: true,
        big: { name: 'Charge!', at: 3, every: 4, warn: 3, pct: 50, hint: 'Undo him before his pin, or Wall Up' },
        phases: [{ below: 60, text: 'Hask looks at Bram. "You still fight like the old days."' },
          { below: 30, text: 'Bram lowers his shield. Hask\'s spear shakes.' }] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
