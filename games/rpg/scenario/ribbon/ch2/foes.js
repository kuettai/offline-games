// Pip Ember & Ribbon chapter 2: normal foes and their fixed groups (foes mock foes.md, ch2). Lila alone, Lv 1-5.
// Knots (CONTRACT.md 2): every ch2 foe is weak to Fan or Gale, so Lila can always cut it. Foe moves run in order by
// round (no dice in what a foe picks). Move `knot: N` = ties N more Knots on itself. `heal: N` (Kelp Creep's Soak) =
// heals itself N% max HP: a new foe-move field (data-ch2-3/ENGINE-NEEDS.md 3); with `wait` it is a plain wait until then.
(function (root) {
  'use strict';
  var T = {
    file: 'ch2/foes.js',
    foes: {
      c2_snapkin: { name: 'Snapkin', lv: 1, hp: 28, atk: 5, def: 2, aim: 9, dodge: 6, will: 0, gold: 3, drop: ['c2_seaglass'],
        knots: 2, weak: ['fan', 'drum'],
        moves: [{ name: 'Snip', power: 1, target: 'front', look: 'bite' }, { name: 'Hide', wait: true, knot: 1 }] },
      c2_gull: { name: 'Gullet Gull', lv: 2, hp: 32, atk: 7, def: 2, aim: 11, dodge: 11, will: 1, fast: 1, gold: 5, drop: ['c2_quill'],
        knots: 2, weak: ['gale', 'sword'],
        moves: [{ name: 'Snatch', power: 1, target: 'front', look: 'bite' }, { name: 'Squawk', power: 0.5, target: 'front', status: 'soot', base: 45, look: 'burst' }] },
      c2_ropeeel: { name: 'Rope Eel', lv: 3, hp: 36, atk: 8, def: 3, aim: 11, dodge: 8, will: 1, gold: 7, drop: ['c2_netrope'],
        knots: 3, weak: ['fan', 'ember'],
        moves: [{ name: 'Lash', power: 1, target: 'front', look: 'slash' }, { name: 'Coil', wait: true, knot: 1 }, { name: 'Lash', power: 1, target: 'front', look: 'slash' }] },
      c2_kelp: { name: 'Kelp Creep', lv: 4, hp: 46, atk: 8, def: 4, aim: 11, dodge: 5, will: 2, gold: 9, drop: ['c2_searibbon'],
        knots: 3, weak: ['gale', 'ember'],
        moves: [{ name: 'Tangle', power: 0.8, target: 'front', status: 'daze', base: 35, look: 'slash' }, { name: 'Soak', wait: true, heal: 15 },
          { name: 'Slap', power: 1, target: 'front', look: 'bonk' }] },
      c2_tidecrab: { name: 'Tide Crab', lv: 4, hp: 90, atk: 10, def: 6, aim: 11, dodge: 5, will: 2, gold: 22, exp: 160, elite: true,
        drop: ['c2_crabshell', 'salve'], knots: 4, weak: ['fan', 'gale'],
        moves: [{ name: 'Pinch', power: 1, target: 'front', look: 'bite' }, { name: 'Big Pinch', power: 1.4, target: 'front', look: 'bite' },
          { name: 'Shell Up', wait: true, knot: 2 }] }
    },
    groups: {
      c2_g_snap2: { foes: ['c2_snapkin', 'c2_snapkin'] },
      c2_g_snapgull: { foes: ['c2_snapkin', 'c2_gull'] },
      c2_g_gull2: { foes: ['c2_gull', 'c2_gull'] },
      c2_g_eel2: { foes: ['c2_ropeeel', 'c2_ropeeel'] },
      c2_g_eelgull: { foes: ['c2_ropeeel', 'c2_gull'] },
      c2_g_kelp2: { foes: ['c2_kelp', 'c2_kelp'] },
      c2_g_kelpeel: { foes: ['c2_kelp', 'c2_ropeeel'] },
      c2_g_crab: { foes: ['c2_tidecrab'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
