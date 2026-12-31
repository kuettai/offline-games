// Pip Ember & Ribbon chapter 7 (The Last Stage): normal foes and their fixed groups (foes mock foes.md, ch7). All
// four heroes, Lv 21-25 (CONTRACT.md 7: plain HP 450-700 / ATK 38-42, elite 1300-1500, Knots plain 5-7, elite 8).
// Each place has these groups and no others: nothing random. Move `shade: N` adds N pips to Soren's Shade bar (Echo).
// Mock moves with no engine field were made plain: Echo adds Shade (it copies no move), Reflect is a wait + Knots.
// The duel foe Old Garrick is Soren's Challenge (c7_g_duel). The Keep Captain is the elite (not in the mock list).
(function (root) {
  'use strict';
  var T = {
    file: 'ch7/foes.js',
    foes: {
      c7_knight: { name: 'Husk Knight', lv: 23, hp: 600, atk: 38, def: 30, aim: 32, dodge: 10, will: 10, gold: 140, drop: ['c7_crest'],
        knots: 6, weak: ['frost', 'drum'],
        moves: [{ name: 'Twin Cut', power: 1.2, target: 'front', look: 'slash' }, { name: 'Shield Up', wait: true, knot: 2 }] },
      c7_shade: { name: 'Ember Shade', lv: 23, hp: 480, atk: 40, def: 22, aim: 34, dodge: 16, will: 12, fast: 1, gold: 130, drop: ['c7_ash'],
        knots: 5, weak: ['fan', 'shield'],
        moves: [{ name: 'Black Flame', power: 1, target: 'front', status: 'burn', base: 35, look: 'burst' },
          { name: 'Echo', power: 0.6, target: 'front', shade: 1, look: 'burst' }] },
      c7_lantern: { name: 'Void Lantern', lv: 24, hp: 450, atk: 38, def: 20, aim: 34, dodge: 18, will: 14, gold: 135, drop: ['c7_wick'],
        knots: 5, weak: ['gale', 'sword'],
        moves: [{ name: 'Dark Glow', power: 1, target: 'lowest', look: 'beam' }, { name: 'Snuff', power: 0.5, target: 'all', status: 'soot', base: 30, look: 'burst' }] },
      c7_mirror: { name: 'Mirror Sentinel', lv: 24, hp: 700, atk: 42, def: 34, aim: 34, dodge: 8, will: 14, gold: 180, drop: ['c7_shard'],
        knots: 7, weak: ['sword', 'drum'],
        moves: [{ name: 'Reflect', wait: true, knot: 2 }, { name: 'Shatter', power: 0.8, target: 'all', look: 'burst' }] },
      c7_keepcaptain: { name: 'Keep Captain', lv: 24, hp: 1400, atk: 42, def: 34, aim: 36, dodge: 12, will: 14, gold: 300, exp: 8000, elite: true,
        drop: ['c7_crest', 'bigsalve'], knots: 8, weak: ['ember', 'fan'],
        moves: [{ name: 'Great Halberd', power: 1.4, target: 'front', look: 'slash' }, { name: 'Wide Arc', power: 0.75, target: 'all', look: 'slash' },
          { name: 'Rally', wait: true, knotAll: 1 }] },
      // Challenge duel (Soren's town move on Garrick, CONTRACT.md 5): win once for the Gate Charm; lose = back to the talk, full HP.
      c7_garrick: { name: 'Old Garrick', lv: 23, hp: 1100, atk: 38, def: 30, aim: 34, dodge: 10, will: 12, gold: 0, exp: 1500,
        knots: 6, weak: ['sword', 'gale'],
        moves: [{ name: 'Halberd Hook', power: 1.1, target: 'front', look: 'slash' }, { name: 'Old Stance', wait: true, knot: 2 }] }
    },
    groups: {
      c7_g_knight2: { foes: ['c7_knight', 'c7_knight'] },
      c7_g_shade2: { foes: ['c7_shade', 'c7_shade'] },
      c7_g_lantern2: { foes: ['c7_lantern', 'c7_lantern'] },
      c7_g_mirror: { foes: ['c7_mirror'] },
      c7_g_knightshade: { foes: ['c7_knight', 'c7_shade', 'c7_knight'] },
      c7_g_lanternshade: { foes: ['c7_lantern', 'c7_shade', 'c7_lantern'] },
      c7_g_mirrorknight: { foes: ['c7_knight', 'c7_mirror'] },
      c7_g_lanternknight: { foes: ['c7_lantern', 'c7_knight', 'c7_lantern'] },
      c7_g_shade3: { foes: ['c7_shade', 'c7_shade', 'c7_shade'] },
      c7_g_captain: { foes: ['c7_shade', 'c7_keepcaptain'] },
      c7_g_duel: { foes: ['c7_garrick'], duel: true }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
