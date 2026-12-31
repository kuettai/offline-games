// Pip Star Crew chapter 5 (Cold Moon): every id this chapter defines, same shape as ids.js, ch5 ids only.
// The integrator merges these lists into ids.js after a /* ch5 */ mark (CH3-6-RULINGS 1). Heroes, techs, combos and
// maps use the bare frozen ids (ch3-6-review/REVIEW.md B); everything chapter-local starts with c5_.
// Used from other chapters (not defined here): heroes kip oda bex lumo rook; techs frost spark charge mendall song
// shieldwall; status chill (ch3 owns); map ch4 (from).
(function (root) {
  'use strict';
  var IDS = {
    heroes: ['joss'],
    techs: ['survey', 'steady', 'cometshot', 'frost3', 'mendall2', 'charge3'],
    combos: ['starfall', 'greenshield'],
    status: [],
    foes: ['c5_snowmite', 'c5_ventbat', 'c5_rimebeetle', 'c5_frostwisp', 'c5_rimedrone', 'c5_rimemoth', 'c5_crystalcrab',
      'c5_woolgrump', 'c5_ventworm', 'c5_frostguard', 'c5_titanbody', 'c5_fistl', 'c5_fistr', 'c5_iceheart'],
    groups: ['c5_g_mite3', 'c5_g_batmite', 'c5_g_beetle2', 'c5_g_wispmite', 'c5_g_drone2', 'c5_g_crab2', 'c5_g_guard',
      'c5_g_mouth1', 'c5_g_mouth2', 'c5_g_pods1', 'c5_g_pods2', 'c5_g_switch1', 'c5_g_switch2', 'c5_g_rest1', 'c5_g_heart1', 'c5_g_titan'],
    bosses: ['c5_frosttitan'],
    items: ['c5_thawgel', 'c5_moongel', 'c5_sunleaf', 'c5_iceshard', 'c5_ventdust', 'c5_rimeshell', 'c5_crystal', 'c5_frostfur',
      'c5_coil', 'c5_seedpod', 'c5_drillcart', 'c5_firstseed', 'c5_gsscroll', 'c5_starchart'],
    gear: ['c5_rimeblaster', 'c5_moonwrench', 'c5_glacierfists', 'c5_starstaff', 'c5_echostaff', 'c5_furcoat', 'c5_ventplate',
      'c5_keepercloak', 'c5_snowboots', 'c5_sunstone', 'c5_surveyrod', 'c5_surveycoat'],
    maps: ['ch5'],
    dungeons: ['c5_icevents'],
    scenes: ['c5_door', 'c5_landing', 'c5_drill', 'c5_doorknows', 'c5_titan', 'c5_note', 'c5_twogoggles', 'c5_stars',
      'c5_icebridge', 'c5_garden'],
    jobs: ['c5_seedcount', 'c5_choir', 'c5_hobriddle'],
    shops: ['c5_brindle', 'c5_trader'],
    towns: ['c5_brindle'],
    people: ['c5_tully', 'c5_nessa', 'c5_board', 'c5_hob', 'c5_dot', 'c5_pim', 'c5_mirri', 'c5_sprig', 'c5_vault']
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = IDS;
  else root.RPGStarIds5 = IDS;
})(typeof window !== 'undefined' ? window : globalThis);
