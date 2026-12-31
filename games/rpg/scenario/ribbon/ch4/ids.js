// Pip Ember & Ribbon chapter 4 (The Shade Wood): the ids this chapter defines, by table. Same shape as ids.js.
// Local ids carry the c4_ prefix (CONTRACT.md 1); the map id is bare (ch4), so is the new tech (calmember).
// Flags this chapter sets: c4_wood, c4_song, c4_stag, c4_herbs, c4_blind, c4_orlawon, c4_odoread, c4_corinread,
// c4_keeperread, c4_maidcharmed (Lila's Charm on the shrine maid: locked in ch4, opens in ch6), and c4done.
(function (root) {
  'use strict';
  var T = {
    file: 'ch4/ids.js',
    ids: {
      techs: ['calmember'],
      foes: ['c4_pike', 'c4_hog', 'c4_wisp', 'c4_snare', 'c4_lion', 'c4_sergeant', 'c4_orla', 'c4_stag', 'c4_lanterns', 'c4_shadebody'],
      groups: ['c4_g_pike', 'c4_g_hog', 'c4_g_pike2', 'c4_g_hogpike', 'c4_g_wisp2', 'c4_g_snarewisp', 'c4_g_snare2', 'c4_g_hog2', 'c4_g_pikehog2', 'c4_g_wisp3',
        'c4_g_lion', 'c4_g_lionwisp', 'c4_g_sergeant', 'c4_g_snarehog', 'c4_g_duel', 'c4_g_stag', 'c4_g_shade'],
      bosses: ['c4_hollowstag', 'c4_shade'],
      items: ['c4_badge', 'c4_bristle', 'c4_gloomdust', 'c4_oldroot', 'c4_shrinebell', 'c4_herb'],
      gear: ['c4_pinesword', 'c4_exileblade', 'c4_oakshield', 'c4_stagantler', 'c4_rangercoat', 'c4_shrinemail', 'c4_wispcharm',
        'c4_locket', 'c4_shadeember'],
      maps: ['ch4'],
      dungeons: ['c4_glade', 'c4_shrine'],
      scenes: ['c4_intro', 'c4_meet', 'c4_wood', 'c4_lullaby', 'c4_stag', 'c4_stagwon', 'c4_shade', 'c4_truth', 'c4_blind', 'c4_oak', 'c4_stones'],
      jobs: ['c4_lostscout', 'c4_herbs', 'c4_drill'],
      shops: ['c4_camp', 'c4_peddler', 'c4_backtent', 'c4_yard'],
      towns: ['c4_camp', 'c4_yard'],
      people: ['c4_orla', 'c4_odo', 'c4_tamm', 'c4_wren', 'c4_corin', 'c4_lark', 'c4_keeper', 'c4_tilly', 'c4_ansel', 'c4_shrinemaid', 'c4_shadow']
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonIdParts = root.RPGRibbonIdParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
