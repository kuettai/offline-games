// Pip Ember & Ribbon chapter 3 (The Coast Road): the ids this chapter defines, by table. Same shape as ids.js.
// Local ids carry the c3_ prefix (CONTRACT.md 1); the map id (ch3) and the cheer helper (wes) are bare.
// Flags this chapter sets: c3_dob, c3_milestone, c3_mossdown, c3_audition, c3_adaread, c3_kellwon, c3_wescheer,
// c3_rolloshow, c3_grell, and c3done (the chapter end, with Soren away: CONTRACT.md 6).
(function (root) {
  'use strict';
  var T = {
    file: 'ch3/ids.js',
    ids: {
      heroes: ['wes'],
      foes: ['c3_bandit', 'c3_wickling', 'c3_snatch', 'c3_confetti', 'c3_brute', 'c3_toll', 'c3_kell', 'c3_moss', 'c3_grell', 'c3_fang', 'c3_snap'],
      groups: ['c3_g_bandit2', 'c3_g_wick2', 'c3_g_banditwick', 'c3_g_toll', 'c3_g_brutesnatch', 'c3_g_snatchconf', 'c3_g_conf2', 'c3_g_brute',
        'c3_g_bandit3', 'c3_g_wickconf', 'c3_g_duel', 'c3_g_moss', 'c3_g_grell'],
      bosses: ['c3_bigmoss', 'c3_grell'],
      items: ['c3_bandana', 'c3_lampoil', 'c3_purse', 'c3_hook', 'c3_paperstar', 'c3_note'],
      gear: ['c3_steelsword', 'c3_silkfan', 'c3_bigdrum', 'c3_mossclub', 'c3_starfan', 'c3_tidesword', 'c3_roadcoat', 'c3_stagewrap',
        'c3_dockvest', 'c3_gullmail', 'c3_huntercloak', 'c3_lampcharm', 'c3_jugglerpin'],
      maps: ['ch3'],
      dungeons: ['c3_alley'],
      scenes: ['c3_intro', 'c3_dob', 'c3_moss', 'c3_gates', 'c3_audition', 'c3_grell', 'c3_split', 'c3_milestone', 'c3_street'],
      jobs: ['c3_tollbridge', 'c3_lamps', 'c3_riddle'],
      shops: ['c3_bellmarch', 'c3_trader', 'c3_backroom'],
      towns: ['c3_bellmarch'],
      people: ['c3_ada', 'c3_otto', 'c3_kell', 'c3_wes', 'c3_rollo', 'c3_mira', 'c3_lark']
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonIdParts = root.RPGRibbonIdParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
