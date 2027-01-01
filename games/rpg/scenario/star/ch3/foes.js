// Pip Star Crew chapter 3 data: Salt Sea foes (Lv 9-12), two elites and their fixed groups. Owner: foes job.
// moves: a fixed pattern, one a round in order. target: front | lowest | last | all. fast: pin after the Nth hero.
// el: 2 very weak, 1.5 weak, 0.5 resist. EXP comes from the level (EXP-CURVE.md) unless `exp` is set.
// drop: fixed, every time. Salt Sea foes are mostly weak to Frost or Snap; Chill (status) is new (ENGINE NEEDS 3).
(function (root) {
  'use strict';
  var T = {
    file: 'ch3/foes.js',
    foes: {
      c3_imp: { name: 'Salt Imp', lv: 9, hp: 72, atk: 19, def: 7, aim: 15, dodge: 14, will: 3, gold: 16, drop: ['c3_saltrock'],
        el: { gust: 1.5 },
        moves: [{ name: 'Grab', power: 1, target: 'front' }, { name: 'Salt Toss', power: 0.8, target: 'lowest', status: 'daze', base: 25, look: 'burst' }] },
      c3_crab: { name: 'Brine Crab', lv: 9, hp: 112, atk: 20, def: 18, aim: 13, dodge: 5, will: 3, gold: 18, drop: ['c3_reefshell'],
        el: { frost: 1.5, snap: 0.5 },
        moves: [{ name: 'Pinch', power: 1, target: 'front' }, { name: 'Big Claw', power: 1.2, target: 'lowest', look: 'bite' }] },
      c3_jelly: { name: 'Spray Jelly', lv: 10, hp: 82, atk: 20, def: 5, aim: 16, dodge: 12, will: 4, gold: 18, drop: ['c3_jellydrop'],
        el: { spark: 1.5, snap: 0.5 },
        moves: [{ name: 'Cold Sting', el: 'frost', power: 0.9, target: 'lowest', status: 'chill', base: 35, look: 'bite' }, { name: 'Spray', el: 'frost', power: 0.5, target: 'all', look: 'burst' }] },
      c3_gull: { name: 'Gale Gull', lv: 10, hp: 78, atk: 22, def: 6, aim: 17, dodge: 16, will: 3, fast: 1, gold: 19, drop: ['kitefeather'],
        el: { snap: 1.5, gust: 0.5 },
        moves: [{ name: 'Dive', el: 'gust', power: 1.2, target: 'last' }, { name: 'Peck', power: 1, target: 'front', look: 'bite' }] },
      c3_eel: { name: 'Reef Eel', lv: 11, hp: 120, atk: 24, def: 9, aim: 17, dodge: 12, will: 4, gold: 22, drop: ['c3_eelskin'],
        el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Zap', el: 'snap', power: 0.9, target: 'front', status: 'daze', base: 30, look: 'beam' }, { name: 'Coil', power: 1.2, target: 'lowest' }] },
      c3_snail: { name: 'Crust Snail', lv: 11, hp: 172, atk: 22, def: 24, aim: 12, dodge: 3, will: 5, gold: 24, drop: ['c3_pearl'],
        el: { frost: 1.5, gust: 1.5 },
        moves: [{ name: 'Shell Bash', power: 1.1, target: 'front' }, { name: 'Hide', wait: true }] },
      c3_rat: { name: 'Bilge Rat', lv: 12, hp: 106, atk: 26, def: 9, aim: 18, dodge: 16, will: 3, fast: 2, gold: 24, drop: ['c3_saltrock'],
        el: { spark: 1.5 },
        moves: [{ name: 'Nibble', power: 1, target: 'lowest', look: 'bite' }, { name: 'Scurry', power: 0.9, target: 'front' }] },
      c3_anchorcrab: { name: 'Anchor Crab', lv: 12, hp: 430, atk: 28, def: 20, aim: 16, dodge: 6, will: 5, gold: 90, exp: 1500, elite: true,
        drop: ['c3_reefshell', 'c3_seagel'], el: { frost: 1.5, snap: 0.5 },
        moves: [{ name: 'Anchor Swing', power: 0.7, target: 'all', look: 'burst' }, { name: 'Crush', power: 1.4, target: 'lowest', look: 'bite' }, { name: 'Brace', wait: true }] },
      c3_barnacle: { name: 'Barnacle Hulk', lv: 12, hp: 400, atk: 27, def: 16, aim: 15, dodge: 6, will: 6, gold: 90, exp: 1500, elite: true,
        drop: ['c3_pearl', 'c3_seagel'], el: { frost: 1.5, spark: 1.5 },
        moves: [{ name: 'Barnacle Spray', el: 'frost', power: 0.6, target: 'all', status: 'chill', base: 30, look: 'burst' }, { name: 'Slam', power: 1.3, target: 'front' }, { name: 'Shut Tight', wait: true }] }
    },
    groups: {
      c3_g_crab2: { foes: ['c3_crab', 'c3_crab'] },
      c3_g_gullimp: { foes: ['c3_gull', 'c3_imp', 'c3_imp'] },
      c3_g_imp3: { foes: ['c3_imp', 'c3_imp', 'c3_imp'] },
      c3_g_jelly3: { foes: ['c3_jelly', 'c3_jelly', 'c3_crab'] },
      c3_g_gull2: { foes: ['c3_gull', 'c3_gull', 'c3_jelly'] },
      c3_g_eelsnail: { foes: ['c3_eel', 'c3_snail'] },
      c3_g_eel2: { foes: ['c3_eel', 'c3_jelly', 'c3_eel'] },
      c3_g_anchor: { foes: ['c3_anchorcrab', 'c3_crab'] },
      c3_g_rat3: { foes: ['c3_rat', 'c3_rat', 'c3_rat'] },
      c3_g_ratsnail: { foes: ['c3_rat', 'c3_snail', 'c3_rat'] },
      c3_g_jellyeel: { foes: ['c3_jelly', 'c3_eel', 'c3_jelly'] },
      c3_g_snail2: { foes: ['c3_snail', 'c3_snail', 'c3_jelly'] },
      c3_g_barnacle: { foes: ['c3_barnacle', 'c3_rat'] },
      c3_g_deck: { foes: ['c3_gull', 'c3_rat', 'c3_eel'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
