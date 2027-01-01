// Pip Star Crew data: the chapter 1 boss, Pump Golem (DESIGN 5.2 boss sheet). Owner: bosses job, one file a boss.
// Parts are foes with part: true; the core part falling ends the fight. The big move needs its maker part up.
// hard: Hits on that part do x0.5 until it is frozen. pierce: Guard does not halve the big move (Ward does).
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/pumpgolem.js',
    foes: {
      golembody: { name: 'Body', lv: 5, hp: 360, atk: 18, def: 6, aim: 12, dodge: 4, will: 4, part: true, core: true, boss: true,
        gold: 150, drop: ['pumpgear'], el: { frost: 1.5 },
        moves: [{ name: 'Slam', power: 1, target: 'front' }, { name: 'Pipe Swing', power: 0.9, target: 'all', status: 'burn', base: 40 },
          { name: 'Slam', power: 1.1, target: 'lowest' }] },
      valvearm: { name: 'Valve Arm', lv: 5, hp: 160, atk: 11, def: 14, aim: 12, dodge: 4, will: 4, part: true, hard: 0.5, exp: 0, gold: 0,
        el: { frost: 0.5 },
        moves: [{ name: 'Steam Jet', el: 'spark', power: 0.8, target: 'front' }] },
      steampuff: { name: 'Steam Puff', lv: 3, hp: 20, atk: 8, def: 2, aim: 10, dodge: 8, will: 0, exp: 10, gold: 0, helper: true,
        moves: [{ name: 'Puff', el: 'spark', power: 0.8, target: 'lowest', status: 'burn', base: 30 }] }
    },
    groups: { g_golem: { foes: ['golembody', 'valvearm'], boss: 'pumpgolem' } },
    bosses: {
      pumpgolem: { name: 'Pump Golem', lv: 5,
        big: { name: 'Steam Burst', at: 7, every: 4, warn: 4, pct: 70, pierce: true, needs: 'valvearm', hint: 'break the Arm' },
        spawn: { part: 'golembody', below: 50, foe: 'steampuff', max: 2, text: 'Pump Golem vents a Steam Puff.', hint: 'Puffs come back while the Body is under half' },
        teach: 'freezelock' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
