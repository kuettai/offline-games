// Pip Ember & Ribbon chapter 5: normal foes and their fixed groups (foes mock foes.md, ch5). Lila (Fan, Gale) and Dob
// (Drum, Frost), Lv 11-15. Every foe is weak to Fan, Gale, Drum or Frost (CONTRACT.md 7). Knots: CONTRACT.md 2.
// Stage foes are Madame Ostra's: props, chorus shadows and footlight imps; the districts have Bongles; the harbor gold guards.
// Tuned in 4c (tools/rpg-ribbon-chapters-sim.js): ATK about 3 lower on every plain foe (two heroes meet groups of three);
// the Glass Imp HP 160 (was 180), ATK 18.
(function (root) {
  'use strict';
  var T = {
    file: 'ch5/foes.js',
    foes: {
      c5_prop: { name: 'Prop Puppet', lv: 11, hp: 220, atk: 19, def: 10, aim: 20, dodge: 10, will: 4, gold: 45, drop: ['c5_string'],
        knots: 4, weak: ['gale', 'ember'],
        moves: [{ name: 'String Pull', power: 0.8, target: 'front', status: 'soot', base: 40, look: 'slash' }, { name: 'Wood Whack', power: 1.1, target: 'front', look: 'bonk' }] },
      c5_chorus: { name: 'Chorus Shade', lv: 12, hp: 210, atk: 20, def: 9, aim: 21, dodge: 14, will: 6, gold: 50, drop: ['c5_veil'],
        knots: 4, weak: ['fan', 'frost'],
        moves: [{ name: 'Off Key', power: 0.8, target: 'all', look: 'burst' }, { name: 'Copy Step', power: 1.1, target: 'front', look: 'slash' }] },
      c5_imp: { name: 'Footlight Imp', lv: 12, hp: 160, atk: 18, def: 8, aim: 22, dodge: 15, will: 5, fast: 1, gold: 55, drop: ['c5_wax'],
        knots: 3, weak: ['frost', 'gale'],
        moves: [{ name: 'Hot Wax', power: 0.9, target: 'front', status: 'burn', base: 40, look: 'burst' }, { name: 'Flick', power: 1, target: 'front', look: 'burst' }] },
      c5_bongle: { name: 'Bongle', lv: 13, hp: 280, atk: 21, def: 12, aim: 20, dodge: 6, will: 4, gold: 65, drop: ['c5_drumskin'],
        knots: 5, weak: ['drum', 'sword'],
        moves: [{ name: 'Boom', power: 0.8, target: 'front', status: 'daze', base: 35, look: 'bonk' }, { name: 'Parade Stomp', power: 0.7, target: 'all', look: 'bonk' },
          { name: 'Tighten', wait: true, knot: 1 }] },
      c5_guard: { name: 'Gilded Guard', lv: 14, hp: 300, atk: 23, def: 14, aim: 21, dodge: 7, will: 6, gold: 80, drop: ['c5_button'],
        knots: 5, weak: ['drum', 'fan'],
        moves: [{ name: 'Halberd', power: 1.2, target: 'front', look: 'slash' }, { name: 'Gold Wall', wait: true, knotAll: 1 }] },
      c5_captain: { name: 'Gilded Captain', lv: 14, hp: 650, atk: 23, def: 14, aim: 22, dodge: 8, will: 6, gold: 120, exp: 1800, elite: true,
        drop: ['c5_button', 'bigsalve'], knots: 6, weak: ['fan', 'frost'],
        moves: [{ name: 'Gold Pike', power: 1.2, target: 'front', look: 'slash' }, { name: 'Sweep', power: 0.8, target: 'all', look: 'slash' },
          { name: 'Gold Wall', wait: true, knotAll: 1 }] }
    },
    groups: {
      c5_g_prop: { foes: ['c5_prop', 'c5_prop'] },
      c5_g_chorus: { foes: ['c5_chorus', 'c5_prop'] },
      c5_g_propimp: { foes: ['c5_prop', 'c5_imp'] },
      c5_g_chorus2: { foes: ['c5_chorus', 'c5_chorus'] },
      c5_g_imp2: { foes: ['c5_imp', 'c5_imp', 'c5_prop'] },
      c5_g_bongle2: { foes: ['c5_bongle', 'c5_bongle'] },
      c5_g_bongleimp: { foes: ['c5_bongle', 'c5_imp', 'c5_chorus'] },
      c5_g_guard2: { foes: ['c5_guard', 'c5_guard'] },
      c5_g_guardchorus: { foes: ['c5_guard', 'c5_chorus'] },
      c5_g_propchorus3: { foes: ['c5_prop', 'c5_chorus', 'c5_imp'] },
      c5_g_captain: { foes: ['c5_captain', 'c5_guard'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
