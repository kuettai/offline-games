// Pip Ember & Ribbon chapter 6 (War Drums): normal foes and their fixed groups (foes mock foes.md, ch6). All four
// heroes, Lv 16-20 (CONTRACT.md 7: plain HP 300-520 / ATK 28-34, elite 900-1100, Knots plain 4-6, elite 7).
// Knots (CONTRACT.md 2): `knots`, `weak`; move `knot: N` ties N more on itself, `knotAll: N` on every foe (Rally).
// Each place has these groups and no others: nothing random. The duel foe Tull is Soren's Challenge (c6_g_duel).
// Mock moves the engine has no field for were made plain: Pack Howl calls no Pike (it is a knotAll), Dig is a wait.
(function (root) {
  'use strict';
  var T = {
    file: 'ch6/foes.js',
    foes: {
      c6_maskhound: { name: 'Mask Hound', lv: 18, hp: 380, atk: 30, def: 20, aim: 26, dodge: 12, will: 6, gold: 90, drop: ['c6_muzzle'],
        knots: 5, weak: ['ember', 'drum'],
        moves: [{ name: 'Maul', power: 1.1, target: 'front', status: 'burn', base: 25, look: 'bite' },
          { name: 'Pack Howl', wait: true, knotAll: 1 }] },
      c6_wasp: { name: 'Thorn Wasp', lv: 18, hp: 300, atk: 28, def: 16, aim: 28, dodge: 18, will: 6, fast: 1, gold: 85, drop: ['c6_wing'],
        knots: 4, weak: ['gale', 'frost'],
        moves: [{ name: 'Sting', power: 1, target: 'lowest', status: 'burn', base: 30, look: 'slash' },
          { name: 'Swarm', power: 0.5, target: 'all', look: 'burst' }] },
      c6_mole: { name: 'Siege Mole', lv: 19, hp: 460, atk: 31, def: 24, aim: 26, dodge: 10, will: 7, gold: 110, drop: ['c6_claw'],
        knots: 6, weak: ['shield', 'fan'],
        moves: [{ name: 'Dig In', wait: true, knot: 2 }, { name: 'Pop Up', power: 1.4, target: 'last', look: 'bonk' },
          { name: 'Drill', power: 1, target: 'front', look: 'slash' }] },
      c6_pike: { name: 'Legion Pike', lv: 18, hp: 340, atk: 30, def: 22, aim: 27, dodge: 11, will: 6, gold: 95, drop: ['c6_pikehead'],
        knots: 4, weak: ['sword', 'gale'],
        moves: [{ name: 'Pike Thrust', power: 1.1, target: 'front', look: 'slash' }, { name: 'Brace', wait: true, knot: 1 }] },
      c6_captain: { name: 'Legion Captain', lv: 19, hp: 1000, atk: 34, def: 26, aim: 30, dodge: 12, will: 9, gold: 200, exp: 4500, elite: true,
        drop: ['c6_plume', 'bigsalve'], knots: 7, weak: ['ember', 'drum'],
        moves: [{ name: 'Halberd Arc', power: 0.75, target: 'all', look: 'slash' }, { name: 'Big Swing', power: 1.4, target: 'front', look: 'slash' },
          { name: 'Rally', wait: true, knotAll: 1 }] },
      // Challenge duel (Soren's town move on Tull, CONTRACT.md 5): win once for the Scout Charm; lose = back to the talk, full HP.
      c6_tull: { name: 'Corporal Tull', lv: 17, hp: 700, atk: 28, def: 20, aim: 26, dodge: 12, will: 6, gold: 0, exp: 600,
        knots: 5, weak: ['sword', 'ember'],
        moves: [{ name: 'Practice Poke', power: 1, target: 'front', look: 'slash' }, { name: 'Big Helm', wait: true, knot: 2 }] }
    },
    groups: {
      c6_g_maw2: { foes: ['c6_maskhound', 'c6_maskhound'] },
      c6_g_wasp3: { foes: ['c6_wasp', 'c6_wasp', 'c6_wasp'] },
      c6_g_mole2: { foes: ['c6_mole', 'c6_mole'] },
      c6_g_pike3: { foes: ['c6_pike', 'c6_pike', 'c6_pike'] },
      c6_g_pikemaw: { foes: ['c6_pike', 'c6_maskhound', 'c6_pike'] },
      c6_g_waspmole: { foes: ['c6_wasp', 'c6_mole', 'c6_wasp'] },
      c6_g_mawwasp: { foes: ['c6_maskhound', 'c6_wasp', 'c6_wasp'] },
      c6_g_pikemole: { foes: ['c6_pike', 'c6_mole', 'c6_pike'] },
      c6_g_captain: { foes: ['c6_pike', 'c6_captain'] },
      c6_g_duel: { foes: ['c6_tull'], duel: true }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
