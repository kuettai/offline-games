// Pip Star Crew chapter 5 data: Cold Moon foes (Lv 17-22), the vault guard elite and their fixed groups. Owner: foes job.
// moves: a fixed pattern, one a round in order. target: front | lowest | last | all. fast: pin after the Nth hero.
// el: 2 very weak, 1.5 weak, 0.5 resist, 0 immune (Frost / Gust / Spark / Snap only). EXP from the level unless `exp`.
// machine: the tag Rust Breaker / Overload / Shutdown read (REVIEW D). drop: fixed, every time. Status chill: ch3 owns it.
(function (root) {
  'use strict';
  var T = {
    file: 'ch5/foes.js',
    foes: {
      c5_snowmite: { name: 'Snow Mite', lv: 17, hp: 150, atk: 38, def: 14, aim: 24, dodge: 18, will: 6, gold: 40, drop: ['c5_iceshard'],
        el: { spark: 1.5, frost: 0.5 },
        moves: [{ name: 'Nip', power: 1, target: 'front', look: 'bite' }, { name: 'Snow Spit', el: 'frost', power: 0.9, target: 'lowest', look: 'shot' }] },
      c5_ventbat: { name: 'Vent Bat', lv: 18, hp: 140, atk: 40, def: 10, aim: 27, dodge: 26, will: 6, fast: 1, gold: 42, drop: ['c5_ventdust'],
        el: { frost: 1.5 },
        moves: [{ name: 'Swoop', power: 1, target: 'last' }, { name: 'Hot Puff', el: 'spark', power: 0.5, target: 'all', status: 'burn', base: 25, look: 'burst' }] },
      c5_rimebeetle: { name: 'Rime Beetle', lv: 18, hp: 230, atk: 39, def: 30, aim: 22, dodge: 6, will: 7, gold: 46, drop: ['c5_rimeshell'],
        el: { spark: 2, frost: 0.5 },
        moves: [{ name: 'Ram', power: 1.1, target: 'front' }, { name: 'Shell Up', wait: true }] },
      c5_frostwisp: { name: 'Frost Wisp', lv: 19, hp: 150, atk: 42, def: 10, aim: 28, dodge: 28, will: 9, gold: 44, drop: ['c5_iceshard'],
        el: { spark: 2, frost: 0 },
        moves: [{ name: 'Cold Touch', el: 'frost', power: 0.9, target: 'lowest', status: 'chill', base: 40, look: 'burst' }, { name: 'Sleet', el: 'frost', power: 0.5, target: 'all', look: 'burst' }] },
      c5_rimedrone: { name: 'Rime Drone', lv: 19, hp: 190, atk: 43, def: 22, aim: 26, dodge: 14, will: 8, machine: true, gold: 50, drop: ['c5_coil'],
        el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Zap Beam', el: 'snap', power: 1, target: 'front', look: 'beam' }, { name: 'Scan Light', wait: true }, { name: 'Zap Beam', el: 'snap', power: 1.1, target: 'lowest', look: 'beam' }] },
      c5_rimemoth: { name: 'Rime Moth', lv: 20, hp: 170, atk: 44, def: 12, aim: 29, dodge: 30, will: 8, fast: 1, gold: 48, drop: ['c5_ventdust'],
        el: { spark: 1.5, frost: 0.5 },
        moves: [{ name: 'Flutter', power: 1, target: 'front' }, { name: 'Frost Dust', el: 'frost', power: 0.6, target: 'lowest', status: 'chill', base: 40, look: 'burst' }] },
      c5_crystalcrab: { name: 'Crystal Crab', lv: 20, hp: 270, atk: 45, def: 34, aim: 24, dodge: 8, will: 8, gold: 56, drop: ['c5_crystal'],
        el: { spark: 1.5, frost: 0.5 },
        moves: [{ name: 'Pinch', power: 1.1, target: 'front' }, { name: 'Glint', power: 0.6, target: 'all', look: 'burst' }] },
      c5_woolgrump: { name: 'Woolly Grump', lv: 21, hp: 330, atk: 48, def: 22, aim: 25, dodge: 8, will: 9, gold: 60, drop: ['c5_frostfur'],
        el: { spark: 1.5, frost: 0.5 },
        moves: [{ name: 'Stomp', power: 0.6, target: 'all', look: 'burst' }, { name: 'Bonk', power: 1.2, target: 'lowest', look: 'bonk' }, { name: 'Grumble', wait: true }] },
      c5_ventworm: { name: 'Vent Worm', lv: 21, hp: 290, atk: 49, def: 24, aim: 26, dodge: 10, will: 8, gold: 58, drop: ['c5_ventdust'],
        el: { frost: 1.5, spark: 0.5 },
        moves: [{ name: 'Burrow', wait: true }, { name: 'Steam Up', el: 'spark', power: 0.7, target: 'all', status: 'burn', base: 35, look: 'burst' }, { name: 'Bite', power: 1.2, target: 'front', look: 'bite' }] },
      c5_frostguard: { name: 'Frost Guard', lv: 22, hp: 1100, atk: 55, def: 32, aim: 30, dodge: 10, will: 12, gold: 150, exp: 6000, elite: true,
        drop: ['c5_moongel', 'c5_crystal'], el: { spark: 1.5, frost: 0 },
        moves: [{ name: 'Ice Shield Bash', el: 'frost', power: 1.3, target: 'front' }, { name: 'Cold Wave', el: 'frost', power: 0.6, target: 'all', status: 'chill', base: 45, look: 'burst' },
          { name: 'Brace', wait: true }] }
    },
    groups: {
      c5_g_mite3: { foes: ['c5_snowmite', 'c5_snowmite', 'c5_snowmite'] },
      c5_g_batmite: { foes: ['c5_ventbat', 'c5_snowmite', 'c5_ventbat'] },
      c5_g_beetle2: { foes: ['c5_rimebeetle', 'c5_rimebeetle'] },
      c5_g_wispmite: { foes: ['c5_frostwisp', 'c5_snowmite', 'c5_frostwisp'] },
      c5_g_drone2: { foes: ['c5_rimedrone', 'c5_rimedrone'] },
      c5_g_crab2: { foes: ['c5_crystalcrab', 'c5_crystalcrab'] },
      c5_g_guard: { foes: ['c5_frostguard', 'c5_frostwisp'] },
      c5_g_mouth1: { foes: ['c5_ventbat', 'c5_ventworm'] },
      c5_g_mouth2: { foes: ['c5_rimemoth', 'c5_rimemoth', 'c5_frostwisp'] },
      c5_g_pods1: { foes: ['c5_crystalcrab', 'c5_rimemoth'] },
      c5_g_pods2: { foes: ['c5_woolgrump', 'c5_ventbat'] },
      c5_g_switch1: { foes: ['c5_ventworm', 'c5_rimedrone'] },
      c5_g_switch2: { foes: ['c5_woolgrump', 'c5_frostwisp', 'c5_rimemoth'] },
      c5_g_rest1: { foes: ['c5_crystalcrab', 'c5_woolgrump'] },
      c5_g_heart1: { foes: ['c5_ventworm', 'c5_woolgrump', 'c5_frostwisp'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
