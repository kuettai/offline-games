// Pip Ember & Ribbon chapter 1: normal foes and their fixed groups (foes mock foes.md, ch1). Soren alone, Lv 1-5.
// Knots (CONTRACT.md 2): `knots` = rope pips, `weak` = kinds that cut one (arm: sword fan shield drum, el: ember gale
// frost). Every ch1 foe is weak to Sword or Ember, so Soren can always cut it. Move `knot: N` = the foe ties N more
// Knots on itself (Shield Up). Groups: one or two foes (a solo hero). The duel foe Brin is Soren's Challenge (c1_g_duel).
(function (root) {
  'use strict';
  var T = {
    file: 'ch1/foes.js',
    foes: {
      c1_husk: { name: 'Husk Soldier', lv: 1, hp: 30, atk: 7, def: 3, aim: 9, dodge: 5, will: 0, gold: 3, drop: ['c1_crest'],
        knots: 2, weak: ['ember', 'frost'],
        moves: [{ name: 'Rust Cut', power: 1, target: 'front', look: 'slash' }, { name: 'Shield Up', wait: true, knot: 1 }] },
      c1_wraith: { name: 'Banner Wraith', lv: 2, hp: 28, atk: 7, def: 2, aim: 10, dodge: 10, will: 1, fast: 1, gold: 5, drop: ['c1_banner'],
        knots: 3, weak: ['sword', 'gale'],
        moves: [{ name: 'Wrap', power: 0.8, target: 'front', status: 'daze', base: 35, look: 'slash' }, { name: 'Flap', power: 1, target: 'front' }] },
      c1_mite: { name: 'Ash Mite', lv: 2, hp: 26, atk: 6, def: 2, aim: 10, dodge: 9, will: 0, gold: 4, drop: ['c1_ashdust'],
        knots: 2, weak: ['sword', 'frost'],
        moves: [{ name: 'Nip', power: 0.9, target: 'front', look: 'bite' }, { name: 'Ash Puff', power: 0.5, target: 'front', status: 'soot', base: 50, look: 'burst' }] },
      c1_pup: { name: 'Coal Pup', lv: 3, hp: 38, atk: 8, def: 4, aim: 11, dodge: 8, will: 1, gold: 6, drop: ['c1_cinder'],
        knots: 3, weak: ['sword', 'frost'],
        moves: [{ name: 'Hot Bite', power: 1, target: 'front', status: 'burn', base: 35, look: 'bite' }, { name: 'Bite', power: 1, target: 'front', look: 'bite' }] },
      c1_crow: { name: 'Smoke Crow', lv: 4, hp: 34, atk: 9, def: 3, aim: 12, dodge: 12, will: 1, fast: 1, gold: 8, drop: ['c1_feather'],
        knots: 2, weak: ['ember', 'gale'],
        moves: [{ name: 'Peck', power: 1, target: 'front', look: 'bite' }, { name: 'Soot Wing', power: 0.6, target: 'front', status: 'soot', base: 45, look: 'burst' }] },
      c1_captain: { name: 'Husk Captain', lv: 4, hp: 90, atk: 11, def: 6, aim: 11, dodge: 6, will: 2, gold: 25, exp: 200, elite: true,
        drop: ['c1_crest', 'salve'], knots: 4, weak: ['ember', 'sword'],
        moves: [{ name: 'Rust Cut', power: 1, target: 'front', look: 'slash' }, { name: 'Big Cut', power: 1.4, target: 'front', look: 'slash' },
          { name: 'Shield Up', wait: true, knot: 2 }] },
      // Challenge duel (Soren's town move on Brin, CONTRACT.md 5): win once for the Guard Charm; lose = back to the talk, full HP.
      c1_brin: { name: 'Brin', lv: 3, hp: 60, atk: 8, def: 5, aim: 11, dodge: 8, will: 2, gold: 0, exp: 40,
        knots: 3, weak: ['sword'],
        moves: [{ name: 'Spear Poke', power: 1, target: 'front', look: 'slash' }, { name: 'Guard', wait: true, knot: 1 }] }
    },
    groups: {
      c1_g_husk2: { foes: ['c1_husk', 'c1_husk'] },
      c1_g_wraithhusk: { foes: ['c1_wraith', 'c1_husk'] },
      c1_g_wraith2: { foes: ['c1_wraith', 'c1_wraith'] },
      c1_g_mite2: { foes: ['c1_mite', 'c1_mite'] },
      c1_g_pup2: { foes: ['c1_pup', 'c1_pup'] },
      c1_g_crow2: { foes: ['c1_crow', 'c1_crow'] },
      c1_g_captain: { foes: ['c1_captain'] },
      c1_g_mitehusk: { foes: ['c1_mite', 'c1_husk'] },
      c1_g_crowmite: { foes: ['c1_crow', 'c1_mite'] },
      c1_g_pupcrow: { foes: ['c1_pup', 'c1_crow'] },
      c1_g_duel: { foes: ['c1_brin'], duel: true }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
