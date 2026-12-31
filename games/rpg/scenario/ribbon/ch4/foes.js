// Pip Ember & Ribbon chapter 4: normal foes and their fixed groups (foes mock foes.md, ch4). Soren (Sword, Ember),
// then Soren and Bram (Sword, Shield) from the exile camp on, Lv 11-15. Every foe is weak to Sword, Ember or Shield
// (CONTRACT.md 7). Knots: CONTRACT.md 2 (`knot` ties more on itself, `knotAll` on every foe). `shade: N` adds N Shade
// pips to Soren (CONTRACT.md 4). Groups before the camp are one foe (Soren alone). Orla is Soren's Challenge duel.
(function (root) {
  'use strict';
  var T = {
    file: 'ch4/foes.js',
    foes: {
      c4_pike: { name: 'Legion Pike', lv: 11, hp: 220, atk: 22, def: 10, aim: 20, dodge: 10, will: 4, gold: 45, drop: ['c4_badge'],
        knots: 4, weak: ['ember', 'shield'],
        moves: [{ name: 'Pike Thrust', power: 1.1, target: 'front', look: 'slash' }, { name: 'Form Up', wait: true, knotAll: 1 }] },
      c4_hog: { name: 'Briar Hog', lv: 12, hp: 240, atk: 24, def: 11, aim: 19, dodge: 8, will: 3, gold: 50, drop: ['c4_bristle'],
        knots: 4, weak: ['ember', 'gale'],
        moves: [{ name: 'Gore', power: 1.3, target: 'front', look: 'bite' }, { name: 'Bristle', wait: true, knot: 1 }] },
      c4_wisp: { name: 'Gloom Wisp', lv: 12, hp: 160, atk: 20, def: 7, aim: 21, dodge: 16, will: 6, fast: 1, gold: 55, drop: ['c4_gloomdust'],
        knots: 3, weak: ['shield', 'fan'],
        moves: [{ name: 'Whisper', power: 0.6, target: 'front', shade: 1, look: 'burst' }, { name: 'Flicker', power: 0.9, target: 'front', look: 'burst' }] },
      c4_snare: { name: 'Root Snare', lv: 13, hp: 260, atk: 21, def: 12, aim: 20, dodge: 6, will: 4, gold: 60, drop: ['c4_oldroot'],
        knots: 5, weak: ['ember', 'sword'],
        moves: [{ name: 'Snare', power: 0.7, target: 'front', status: 'daze', base: 40, look: 'slash' }, { name: 'Drink', power: 1, target: 'front', look: 'bite' }] },
      c4_lion: { name: 'Shrine Lion', lv: 14, hp: 320, atk: 26, def: 14, aim: 21, dodge: 6, will: 6, gold: 75, drop: ['c4_shrinebell'],
        knots: 6, weak: ['sword', 'frost'],
        moves: [{ name: 'Stone Paw', power: 1.2, target: 'front', look: 'bonk' }, { name: 'Ward', wait: true, knotAll: 1 }] },
      c4_sergeant: { name: 'Legion Sergeant', lv: 14, hp: 650, atk: 26, def: 14, aim: 21, dodge: 8, will: 6, gold: 120, exp: 1800, elite: true,
        drop: ['c4_badge', 'bigsalve'], knots: 6, weak: ['ember', 'shield'],
        moves: [{ name: 'Halberd', power: 1.2, target: 'front', look: 'slash' }, { name: 'Wide Swing', power: 0.8, target: 'all', look: 'slash' },
          { name: 'Form Up', wait: true, knotAll: 1 }] },
      // Challenge duel (Soren's town move on Captain Orla, rank 3): win once for the Exile Blade's hint and a charm.
      c4_orla: { name: 'Captain Orla', lv: 12, hp: 420, atk: 22, def: 12, aim: 21, dodge: 10, will: 5, gold: 0, exp: 600,
        knots: 4, weak: ['sword'],
        moves: [{ name: 'Quick Cut', power: 1, target: 'front', look: 'slash' }, { name: 'Guard', wait: true, knot: 1 }] }
    },
    groups: {
      c4_g_pike: { foes: ['c4_pike'] },
      c4_g_hog: { foes: ['c4_hog'] },
      c4_g_pike2: { foes: ['c4_pike', 'c4_pike'] },
      c4_g_hogpike: { foes: ['c4_hog', 'c4_pike'] },
      c4_g_hog2: { foes: ['c4_hog', 'c4_hog'] },
      c4_g_pikehog2: { foes: ['c4_pike', 'c4_hog', 'c4_hog'] },
      c4_g_wisp3: { foes: ['c4_wisp', 'c4_snare', 'c4_wisp'] },
      c4_g_wisp2: { foes: ['c4_wisp', 'c4_wisp'] },
      c4_g_snarewisp: { foes: ['c4_snare', 'c4_wisp'] },
      c4_g_snare2: { foes: ['c4_snare', 'c4_snare'] },
      c4_g_snarehog: { foes: ['c4_snare', 'c4_hog'] },
      c4_g_lion: { foes: ['c4_lion', 'c4_lion'] },
      c4_g_lionwisp: { foes: ['c4_lion', 'c4_wisp'] },
      c4_g_sergeant: { foes: ['c4_sergeant', 'c4_pike'] },
      c4_g_duel: { foes: ['c4_orla'], duel: true }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
