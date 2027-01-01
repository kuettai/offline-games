// Pip Star Crew chapter 4 data: Buried Lab foes (Lv 12-17), the elite, the job boss and their fixed groups.
// Owner: foes job. moves: a fixed pattern, one a round in order. target: front | lowest | last | all.
// fast: pin after the Nth hero. el: 1.5 weak, 0.5 resist. EXP: set by hand (integrate-ch4: about 70% of the level
// curve, so a no-farming crew meets the Hush Warden at Lv 18).
// drop: fixed, every time. machine: true = Rust Breaker, Overload and Shutdown work on it (ENGINE NEEDS E1).
// Plants (roots) are weak to Spark (heat); machines are weak to Snap and resist Frost (DESIGN 5.2).
(function (root) {
  'use strict';
  var T = {
    file: 'ch4/foes.js',
    foes: {
      c4_crawler: { name: 'Root Crawler', lv: 12, hp: 130, atk: 28, def: 12, aim: 15, dodge: 8, will: 3, gold: 22, exp: 290, drop: ['c4_rootbit'],
        el: { spark: 1.5, frost: 0.5 },
        moves: [{ name: 'Tangle', power: 1, target: 'front', look: 'slash' }, { name: 'Root Whip', power: 0.9, target: 'lowest', look: 'slash' }] },
      c4_mite: { name: 'Glass Mite', lv: 12, hp: 96, atk: 27, def: 18, aim: 17, dodge: 14, will: 2, fast: 1, gold: 20, exp: 290, drop: ['c4_glass'],
        el: { snap: 1.5 },
        moves: [{ name: 'Nip', power: 1, target: 'front', look: 'bite' }, { name: 'Glint', power: 0.6, target: 'all', status: 'daze', base: 30, look: 'burst' }] },
      c4_bat: { name: 'Dune Bat', lv: 13, hp: 112, atk: 30, def: 10, aim: 18, dodge: 18, will: 3, fast: 2, gold: 24, exp: 330, drop: ['c4_wire'],
        el: { frost: 1.5 },
        moves: [{ name: 'Swoop', power: 1.1, target: 'last', look: 'bite' }, { name: 'Screech', power: 0.5, target: 'all', look: 'burst' }] },
      c4_drone: { name: 'Sentry Drone', lv: 14, hp: 150, atk: 32, def: 20, aim: 18, dodge: 12, will: 4, machine: true, gold: 28, exp: 370, drop: ['c4_bolt'],
        el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Zap Bolt', el: 'snap', power: 1, target: 'front', look: 'beam' }, { name: 'Lock On', wait: true }, { name: 'Twin Zap', el: 'snap', power: 1.4, target: 'lowest', look: 'beam' }] },
      c4_lampbot: { name: 'Lamp Bot', lv: 14, hp: 140, atk: 30, def: 18, aim: 17, dodge: 10, will: 5, machine: true, gold: 26, exp: 370, drop: ['c4_glass'],
        el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Flash', el: 'spark', power: 0.7, target: 'all', status: 'daze', base: 35, look: 'burst' }, { name: 'Bonk', power: 1, target: 'front', look: 'bonk' }] },
      c4_sprout: { name: 'Hush Sprout', lv: 15, hp: 170, atk: 33, def: 14, aim: 17, dodge: 9, will: 6, gold: 30, exp: 420, drop: ['c4_rootbit'],
        el: { spark: 1.5, frost: 0.5 },
        moves: [{ name: 'Shh', power: 0.6, target: 'lowest', status: 'hush', base: 40, look: 'burst' }, { name: 'Thorn', power: 1, target: 'front', look: 'slash' }] },
      c4_hound: { name: 'Rust Hound', lv: 15, hp: 185, atk: 35, def: 22, aim: 18, dodge: 12, will: 4, machine: true, gold: 32, exp: 420, drop: ['c4_bolt'],
        el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Gnaw', power: 1.1, target: 'front', look: 'bite' }, { name: 'Pounce', power: 1.2, target: 'last', look: 'bite' }] },
      c4_vine: { name: 'Vine Watcher', lv: 16, hp: 210, atk: 36, def: 16, aim: 19, dodge: 10, will: 6, gold: 34, exp: 470, drop: ['c4_rootbit', 'c4_labgel'],
        el: { spark: 1.5, frost: 0.5 },
        moves: [{ name: 'Lash', power: 0.8, target: 'all', look: 'slash' }, { name: 'Squeeze', power: 1.3, target: 'lowest', look: 'slash' }, { name: 'Watch', wait: true }] },
      c4_grabarm: { name: 'Grab Arm', lv: 16, hp: 200, atk: 38, def: 24, aim: 19, dodge: 6, will: 5, machine: true, gold: 36, exp: 470, drop: ['c4_wire'],
        el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Grab', power: 1.2, target: 'front', status: 'daze', base: 30, look: 'bonk' }, { name: 'Sweep', power: 0.7, target: 'all', look: 'slash' }] },
      c4_knot: { name: 'Root Knot', lv: 17, hp: 260, atk: 39, def: 22, aim: 19, dodge: 6, will: 7, gold: 40, exp: 520, drop: ['c4_rootbit', 'c4_cell'],
        el: { spark: 1.5, frost: 0.5 },
        moves: [{ name: 'Knot Up', wait: true }, { name: 'Crush', power: 1.4, target: 'front', look: 'bonk' }, { name: 'Shh', power: 0.6, target: 'all', status: 'hush', base: 30, look: 'burst' }] },
      c4_gate: { name: 'Gate Guard', lv: 17, hp: 620, atk: 44, def: 26, aim: 20, dodge: 8, will: 7, machine: true, elite: true, gold: 120, exp: 2500,
        drop: ['c4_labgel', 'c4_cell'], el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Gate Slam', power: 0.8, target: 'all', look: 'burst' }, { name: 'Bar Swing', power: 1.4, target: 'lowest', look: 'slash' }, { name: 'Charge Up', wait: true }] },
      c4_sentry: { name: 'Old Sentry', lv: 19, hp: 1500, atk: 48, def: 28, aim: 21, dodge: 8, will: 8, machine: true, elite: true, gold: 200, exp: 5000,
        drop: ['c4_cell', 'c4_labgel'], el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Alarm', power: 0.7, target: 'all', status: 'daze', base: 35, look: 'burst' }, { name: 'Baton', power: 1.4, target: 'front', look: 'bonk' },
          { name: 'Scan Beam', el: 'snap', power: 1.2, target: 'lowest', look: 'beam' }, { name: 'Reboot', wait: true }] }
    },
    groups: {
      c4_g_flats: { foes: ['c4_crawler', 'c4_mite', 'c4_crawler'] },
      c4_g_rocks: { foes: ['c4_bat', 'c4_mite', 'c4_bat'] },
      c4_g_road: { foes: ['c4_crawler', 'c4_bat', 'c4_crawler'] },
      c4_g_hut: { foes: ['c4_drone', 'c4_mite', 'c4_drone'] },
      c4_g_l0a: { foes: ['c4_drone', 'c4_mite', 'c4_lampbot'] },
      c4_g_l0b: { foes: ['c4_lampbot', 'c4_crawler', 'c4_lampbot'] },
      c4_g_l0c: { foes: ['c4_drone', 'c4_drone', 'c4_bat'] },
      c4_g_l0d: { foes: ['c4_sprout', 'c4_lampbot', 'c4_sprout'] },
      c4_g_l0e: { foes: ['c4_hound', 'c4_drone'] },
      c4_g_store: { foes: ['c4_drone', 'c4_lampbot', 'c4_hound'] },
      c4_g_sentry: { foes: ['c4_sentry'] },
      c4_g_tunnel: { foes: ['c4_sprout', 'c4_vine', 'c4_sprout'] },
      c4_g_kennel: { foes: ['c4_hound', 'c4_hound', 'c4_hound'] },
      c4_g_gate: { foes: ['c4_gate', 'c4_hound'] },
      c4_g_l1a: { foes: ['c4_vine', 'c4_sprout', 'c4_vine'] },
      c4_g_l1b: { foes: ['c4_grabarm', 'c4_hound', 'c4_grabarm'] },
      c4_g_l1c: { foes: ['c4_knot', 'c4_sprout', 'c4_vine'] },
      c4_g_l1d: { foes: ['c4_grabarm', 'c4_drone', 'c4_hound'] },
      c4_g_l1e: { foes: ['c4_knot', 'c4_vine', 'c4_knot'] },
      c4_g_l1f: { foes: ['c4_hound', 'c4_grabarm', 'c4_hound'] },
      c4_g_l1g: { foes: ['c4_knot', 'c4_grabarm', 'c4_knot'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
