// Pip Star Crew chapter 4: every id chapter 4 defines, in ids.js shape (RULINGS 1). Not loaded by the page yet:
// the integrator appends each list to ids.js after a /* ch4 */ mark (or teaches index.js to concat it).
// Bare frozen ids (REVIEW B): heroes rook; techs scan cannon overload shutdown shieldwall repairbeam overclock mend2
// lamp quakefist; combos safehaven rustbreaker cometcannon naptime; status hush; map ch4; people joss; boss hushwarden.
// Everything chapter-local has the c4_ prefix.
(function (root) {
  'use strict';
  var IDS = {
    heroes: ['rook'],
    techs: ['scan', 'cannon', 'overload', 'shutdown', 'shieldwall', 'repairbeam', 'overclock', 'mend2', 'lamp',
      'quakefist'],
    combos: ['safehaven', 'rustbreaker', 'cometcannon', 'naptime'],
    status: ['hush'],
    foes: ['c4_crawler', 'c4_mite', 'c4_bat', 'c4_drone', 'c4_lampbot', 'c4_sprout', 'c4_hound', 'c4_vine',
      'c4_grabarm', 'c4_knot', 'c4_gate', 'c4_sentry', 'c4_wbody', 'c4_wcore', 'c4_warm1', 'c4_warm2', 'c4_hwarden',
      'c4_htip1', 'c4_htip2'],
    groups: ['c4_g_flats', 'c4_g_rocks', 'c4_g_road', 'c4_g_hut', 'c4_g_l0a', 'c4_g_l0b', 'c4_g_l0c', 'c4_g_l0d',
      'c4_g_l0e', 'c4_g_store', 'c4_g_sentry', 'c4_g_tunnel', 'c4_g_kennel', 'c4_g_gate', 'c4_g_l1a', 'c4_g_l1b',
      'c4_g_l1c', 'c4_g_l1d', 'c4_g_l1e', 'c4_g_l1f', 'c4_g_l1g', 'c4_g_warden', 'c4_g_hold'],
    bosses: ['hushwarden', 'c4_holdout'],
    items: ['c4_labgel', 'c4_cell', 'c4_wire', 'c4_bolt', 'c4_rootbit', 'c4_glass', 'c4_pass', 'c4_notes'],
    gear: ['c4_oldarm', 'c4_novaarm', 'c4_caremesh', 'c4_sentrycore', 'c4_ionblaster', 'c4_labwrench',
      'c4_rootfists', 'c4_glowstaff', 'c4_labcoat', 'c4_rootmail', 'c4_surveyor', 'c4_wardenplate', 'c4_dadlens',
      'c4_hushcharm'],
    maps: ['ch4'],
    dungeons: ['c4_lab0', 'c4_lab1'],
    scenes: ['c4_intro', 'c4_door', 'c4_boot', 'c4_pod', 'c4_doors', 'c4_arm', 'c4_console', 'c4_warden', 'c4_dad'],
    jobs: ['c4_podcheck', 'c4_quiet', 'c4_notes'],
    shops: ['c4_camp', 'c4_scrap'],
    towns: ['c4_labcamp'],
    people: ['joss', 'c4_moss', 'c4_gil', 'c4_pru', 'c4_tik', 'c4_board', 'c4_unit7', 'c4_napbot']
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = IDS;
  else root.RPGStarIdsCh4 = IDS;
})(typeof window !== 'undefined' ? window : globalThis);
