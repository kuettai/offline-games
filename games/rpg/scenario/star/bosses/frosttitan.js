// Pip Star Crew data: the chapter 5 boss, Frost Titan (DESIGN 5.2: Lv 23; tuned to 10,400 HP by the ch5 sim). One file a boss.
// Parts: Body 7,400 (the core: break it and the fight is won), Left Fist 1,000, Right Fist 1,000, Ice Heart 1,000.
// The Ice Heart is the weak point: `opens` = it cannot be targeted until either Fist breaks, then it takes x2.
// Big move Titan Quake, round 6 (countdown from 4): every hero loses 75% max HP (Guard, Ward II or Steady halve it).
// phases (REVIEW A6 names): at 60% the Body's roar Chills every hero; under 25% Titan Quake comes every 3 rounds.
// Immune to Frost; very weak to Spark (REVIEW A7: no Charge weakness). Lesson: Star Fall on the Heart, Spark first,
// since the combo takes its first part's element (a Frost-led Star Fall does nothing to the Body or the Fists).
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/frosttitan.js',
    foes: {
      c5_titanbody: { name: 'Frost Titan', lv: 23, hp: 7400, atk: 78, def: 30, aim: 34, dodge: 6, will: 12, part: true, core: true, boss: true,
        gold: 2000, drop: ['c5_sunstone'], el: { frost: 0, spark: 2 },
        moves: [{ name: 'Stomp', power: 1.1, target: 'front', look: 'bonk' }, { name: 'Frost Breath', el: 'frost', power: 0.55, target: 'all', status: 'chill', base: 40, look: 'burst' },
          { name: 'Glare', wait: true }, { name: 'Stomp', power: 1.25, target: 'lowest', look: 'bonk' }] },
      c5_fistl: { name: 'Left Fist', lv: 23, hp: 1000, atk: 64, def: 26, aim: 32, dodge: 6, will: 10, part: true, exp: 0, gold: 0,
        el: { frost: 0, spark: 1.5 },
        moves: [{ name: 'Slam', power: 1, target: 'front', look: 'bonk' }, { name: 'Smash', power: 1.2, target: 'lowest', look: 'bonk' }] },
      c5_fistr: { name: 'Right Fist', lv: 23, hp: 1000, atk: 64, def: 26, aim: 32, dodge: 6, will: 10, part: true, exp: 0, gold: 0,
        el: { frost: 0, spark: 1.5 },
        moves: [{ name: 'Sweep', power: 0.5, target: 'all', look: 'slash' }, { name: 'Slam', power: 1, target: 'last', look: 'bonk' }] },
      c5_iceheart: { name: 'Ice Heart', lv: 23, hp: 1000, atk: 40, def: 10, aim: 30, dodge: 0, will: 8, part: true, exp: 0, gold: 0,
        opens: ['c5_fistl', 'c5_fistr'], el: { spark: 2 },
        moves: [{ name: 'Hum', wait: true }, { name: 'Cold Pulse', el: 'frost', power: 0.4, target: 'all', status: 'chill', base: 30, look: 'burst' }] }
    },
    groups: { c5_g_titan: { foes: ['c5_fistl', 'c5_titanbody', 'c5_iceheart', 'c5_fistr'], boss: 'c5_frosttitan' } },
    bosses: {
      c5_frosttitan: { name: 'Frost Titan', lv: 23,
        big: { name: 'Titan Quake', at: 6, warn: 4, pct: 75, hint: 'Guard, Ward II or Steady; break a Fist to reach the Heart' },
        phases: [
          { below: 60, status: 'chill', base: 70, text: 'The Titan roars. Frost fills the hall!' },
          { below: 25, big: 'Titan Quake', every: 3, text: 'Cracks run up the Titan. Titan Quake comes faster!' }
        ],
        teach: 'starfall' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
