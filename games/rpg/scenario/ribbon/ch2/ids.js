// Pip Ember & Ribbon chapter 2 (Lanterns of Pell): the ids this chapter defines, by table. Same shape as ids.js.
// Local ids carry the c2_ prefix (CONTRACT.md 1); the map id (ch2) and the cheer helper (tam) are bare.
// Flags this chapter sets: c2_whistle, c2_tamcheer, c2_gormshow, c2_wenshow, c2_lantern, and c2done (the chapter end).
(function (root) {
  'use strict';
  var T = {
    file: 'ch2/ids.js',
    ids: {
      heroes: ['tam'],
      foes: ['c2_snapkin', 'c2_gull', 'c2_ropeeel', 'c2_kelp', 'c2_tidecrab', 'c2_eel', 'c2_lure'],
      groups: ['c2_g_snap2', 'c2_g_snapgull', 'c2_g_gull2', 'c2_g_eel2', 'c2_g_eelgull', 'c2_g_kelp2', 'c2_g_kelpeel', 'c2_g_crab',
        'c2_g_lantern'],
      bosses: ['c2_lanterneel'],
      items: ['c2_seaglass', 'c2_quill', 'c2_netrope', 'c2_searibbon', 'c2_crabshell', 'c2_whistle', 'c2_biscuit'],
      gear: ['c2_shellfan', 'c2_gullfan', 'c2_sailwrap', 'c2_netvest', 'c2_seacharm', 'c2_ribbonband', 'c2_pearlbell'],
      maps: ['ch2'],
      dungeons: ['c2_seacave'],
      scenes: ['c2_intro', 'c2_stolen', 'c2_cliffs', 'c2_eel', 'c2_found', 'c2_tidepool', 'c2_gullnest', 'c2_wreck'],
      jobs: ['c2_lostnet', 'c2_gullthief', 'c2_riddle'],
      shops: ['c2_pell', 'c2_trader', 'c2_loft'],
      towns: ['c2_pell'],
      people: ['c2_gorm', 'c2_tam', 'c2_reed', 'c2_wen', 'c2_ivy', 'c2_dob', 'c2_sal']
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonIdParts = root.RPGRibbonIdParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
