// Pip Star Crew chapter 6 data: The Drift foes (Lv 22-27), two elites, the root wall and their fixed groups.
// Owner: foes job. moves: a fixed pattern, one a round in order. target: front | lowest | last | all.
// fast: pin after the Nth hero. el: 2 very weak, 1.5 weak, 0.5 resist. EXP from the level unless `exp` is set.
// drop: fixed, every time.
// Status hush (no techs for 2 rounds; skills ok) is ch4's (REVIEW B5). machine: the REVIEW D tag (ch4 adds it).
// The root wall group uses regrow: 'allInRound' (REVIEW D: every foe stands back up at full HP at the round's end
// unless all fell in that one round; ENGINE NEEDS).
(function (root) {
  'use strict';
  var T = {
    file: 'ch6/foes.js',
    foes: {
      c6_drone: { name: 'Patrol Drone', lv: 22, hp: 260, atk: 56, def: 24, aim: 34, dodge: 30, will: 6, fast: 1, gold: 50, drop: ['c6_ringbolt'],
        machine: true, el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Zap', el: 'snap', power: 1, target: 'front', look: 'shot' }, { name: 'Buzz', power: 0.5, target: 'all', look: 'burst' }] },
      c6_sprout: { name: 'Hush Sprout', lv: 22, hp: 300, atk: 54, def: 26, aim: 30, dodge: 20, will: 8, gold: 48, drop: ['c6_vineknot'],
        el: { spark: 1.5, gust: 1.5 },
        moves: [{ name: 'Lash', power: 1, target: 'front', look: 'slash' }, { name: 'Seed Spit', power: 0.8, target: 'lowest', status: 'daze', base: 30, look: 'shot' }] },
      c6_mite: { name: 'Void Mite', lv: 23, hp: 220, atk: 58, def: 20, aim: 36, dodge: 36, will: 6, fast: 2, gold: 52, drop: ['c6_starglass'],
        el: { frost: 1.5 },
        moves: [{ name: 'Bite', power: 1.1, target: 'last', look: 'bite' }, { name: 'Nip', power: 1, target: 'lowest', look: 'bite' }] },
      c6_sentry: { name: 'Ring Sentry', lv: 24, hp: 420, atk: 62, def: 40, aim: 34, dodge: 16, will: 8, hard: 0.7, gold: 64, drop: ['c6_ringbolt'],
        machine: true, el: { snap: 1.5 },
        moves: [{ name: 'Beam', el: 'snap', power: 1, target: 'lowest', look: 'beam' }, { name: 'Brace', wait: true }, { name: 'Sweep', power: 0.6, target: 'all', look: 'burst' }] },
      c6_vine: { name: 'Sky Vine', lv: 24, hp: 340, atk: 60, def: 28, aim: 34, dodge: 22, will: 8, gold: 60, drop: ['c6_vineknot'],
        el: { spark: 1.5, frost: 0.5 },
        moves: [{ name: 'Wrap', power: 0.9, target: 'front', status: 'daze', base: 35, look: 'slash' }, { name: 'Whip', power: 0.5, target: 'all', look: 'slash' }] },
      c6_mote: { name: 'Hush Mote', lv: 25, hp: 240, atk: 58, def: 22, aim: 38, dodge: 34, will: 12, gold: 62, drop: ['c6_hushdust'],
        el: { spark: 1.5, snap: 0.5 },
        moves: [{ name: 'Shh', power: 0.7, target: 'lowest', status: 'hush', base: 35, look: 'burst' }, { name: 'Drift', power: 1, target: 'front', look: 'bonk' }] },
      c6_crawler: { name: 'Hull Crawler', lv: 25, hp: 460, atk: 66, def: 38, aim: 34, dodge: 14, will: 8, gold: 70, drop: ['c6_ringbolt'],
        machine: true, el: { snap: 1.5, gust: 1.5 },
        moves: [{ name: 'Grind', power: 1, target: 'front', look: 'bite' }, { name: 'Curl Up', wait: true }, { name: 'Slam', power: 1.2, target: 'lowest', look: 'bonk' }] },
      c6_keeper: { name: 'Quiet Keeper', lv: 26, hp: 420, atk: 66, def: 32, aim: 38, dodge: 26, will: 14, gold: 76, drop: ['c6_hushdust'],
        el: { spark: 1.5 },
        moves: [{ name: 'Shush', power: 0.5, target: 'all', status: 'hush', base: 25, look: 'burst' }, { name: 'Press', power: 1.1, target: 'front', look: 'bonk' }] },
      c6_glowray: { name: 'Glow Ray', lv: 26, hp: 360, atk: 70, def: 26, aim: 42, dodge: 40, will: 10, fast: 1, gold: 74, drop: ['c6_starglass'],
        el: { frost: 1.5 },
        moves: [{ name: 'Dive', power: 1.2, target: 'last', look: 'slash' }, { name: 'Flash', el: 'spark', power: 0.5, target: 'all', status: 'daze', base: 30, look: 'burst' }] },
      c6_knot: { name: 'Root Knot', lv: 27, hp: 620, atk: 72, def: 40, aim: 36, dodge: 10, will: 12, gold: 84, drop: ['c6_vineknot'],
        el: { spark: 1.5, gust: 1.5, frost: 0.5 },
        moves: [{ name: 'Crush', power: 1.2, target: 'front', look: 'bonk' }, { name: 'Grow', wait: true }, { name: 'Thorns', power: 0.6, target: 'all', look: 'slash' }] },
      c6_wallroot: { name: 'Wall Root', lv: 25, hp: 300, atk: 50, def: 30, aim: 30, dodge: 8, will: 10, gold: 40, drop: ['c6_vineknot'],
        el: { spark: 1.5, gust: 1.5, frost: 1.5 },
        moves: [{ name: 'Poke', power: 1, target: 'front', look: 'slash' }, { name: 'Tangle', power: 0.5, target: 'all', look: 'slash' }] },
      c6_liftguard: { name: 'Lift Guard', lv: 26, hp: 1500, atk: 74, def: 40, aim: 38, dodge: 18, will: 12, gold: 300, exp: 7500, elite: true,
        machine: true, drop: ['c6_stargel', 'c6_ringcell'], el: { snap: 1.5 },
        moves: [{ name: 'Clamp', power: 1.3, target: 'lowest', look: 'bite' }, { name: 'Siren', power: 0.7, target: 'all', look: 'burst' }, { name: 'Charge Up', wait: true }] },
      c6_ringwarden: { name: 'Ring Warden', lv: 27, hp: 1800, atk: 78, def: 42, aim: 40, dodge: 16, will: 14, gold: 340, exp: 8000, elite: true,
        drop: ['c6_stargel', 'c6_hushdust'], el: { spark: 1.5, frost: 0.5 },
        moves: [{ name: 'Hush Bell', power: 0.6, target: 'all', status: 'hush', base: 30, look: 'burst' }, { name: 'Gavel', power: 1.4, target: 'lowest', look: 'bonk' },
          { name: 'Toll', wait: true }] }
    },
    groups: {
      c6_g_drone3: { foes: ['c6_drone', 'c6_drone', 'c6_drone'] },
      c6_g_sproutmite: { foes: ['c6_sprout', 'c6_mite', 'c6_sprout'] },
      c6_g_sentry2: { foes: ['c6_sentry', 'c6_drone', 'c6_sentry'] },
      c6_g_vinemite: { foes: ['c6_vine', 'c6_mite', 'c6_vine'] },
      c6_g_rootwall: { foes: ['c6_wallroot', 'c6_wallroot', 'c6_wallroot'], regrow: 'allInRound' },
      c6_g_crawlmote: { foes: ['c6_crawler', 'c6_mote', 'c6_mote'] },
      c6_g_glow2: { foes: ['c6_glowray', 'c6_vine', 'c6_glowray'] },
      c6_g_keeperknot: { foes: ['c6_keeper', 'c6_knot'] },
      c6_g_ringwarden: { foes: ['c6_ringwarden', 'c6_mote'] },
      // Ring Station walkers (dungeons/ringstation.js)
      c6_g_airlock: { foes: ['c6_drone', 'c6_mite', 'c6_drone'] },
      c6_g_cargo: { foes: ['c6_crawler', 'c6_drone'] },
      c6_g_store: { foes: ['c6_sentry', 'c6_mite', 'c6_mite'] },
      c6_g_lift: { foes: ['c6_sentry', 'c6_crawler'] },
      c6_g_liftguard: { foes: ['c6_drone', 'c6_liftguard', 'c6_drone'] },
      c6_g_deck: { foes: ['c6_mote', 'c6_keeper', 'c6_mote'] },
      c6_g_pods: { foes: ['c6_vine', 'c6_sprout', 'c6_glowray'] },
      c6_g_roothall: { foes: ['c6_knot', 'c6_vine', 'c6_knot'] },
      c6_g_corering: { foes: ['c6_keeper', 'c6_glowray', 'c6_keeper'] },
      c6_g_lastcamp: { foes: ['c6_knot', 'c6_mote', 'c6_crawler'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
