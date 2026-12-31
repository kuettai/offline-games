// Pip Ember & Ribbon chapter 7 (The Last Stage): the ids this chapter defines, by table. Same shape as ids.js.
// Local ids carry the c7_ prefix (CONTRACT.md 1); heroes and techs are bare (the Queen, the ch7 techs); map ch7.
// Flags this chapter sets: c7_gatekey, c7_bells, c7_tilly, c7_rowanread, c7_garrickwon, c7_shoal, c7_kiln, c7done.
// Optional bosses (foes/foes.md "after ch6"): Grandmother Shoal (Pell Sea Cave, deep pool) and The Old Kiln (Ember
// Pass, sealed forge) sit on two side places of the ch7 map, reached by Lila's food ship and the pass road.
(function (root) {
  'use strict';
  var T = {
    file: 'ch7/ids.js',
    ids: {
      heroes: ['queen'],
      techs: ['lullaby', 'dawnlight', 'shadeheart', 'stilldance', 'warbeat', 'kingsguard'],
      foes: ['c7_knight', 'c7_shade', 'c7_lantern', 'c7_mirror', 'c7_keepcaptain', 'c7_garrick', 'c7_white', 'c7_black', 'c7_varekf', 'c7_storm',
        'c7_wingl', 'c7_wingr', 'c7_shoalf', 'c7_kilnf'],
      groups: ['c7_g_knight2', 'c7_g_shade2', 'c7_g_lantern2', 'c7_g_mirror', 'c7_g_knightshade', 'c7_g_lanternshade', 'c7_g_mirrorknight',
        'c7_g_lanternknight', 'c7_g_shade3', 'c7_g_captain', 'c7_g_duel', 'c7_g_twins', 'c7_g_varek', 'c7_g_storm', 'c7_g_shoal', 'c7_g_kiln'],
      bosses: ['c7_twinknights', 'c7_varek', 'c7_shadestorm', 'c7_shoal', 'c7_kiln'],
      items: ['c7_crest', 'c7_ash', 'c7_wick', 'c7_shard', 'c7_gatekey', 'c7_crownband', 'c7_bell'],
      gear: ['c7_kingsword', 'c7_kilnheart', 'c7_starfan', 'c7_ribbonfan', 'c7_royaldrum', 'c7_thunderdrum', 'c7_oathsword', 'c7_wardmail',
        'c7_dancesilk', 'c7_shoalcrown', 'c7_gatecharm', 'c7_mooncharm', 'c7_queenblade', 'c7_queengown'],
      maps: ['ch7'],
      dungeons: ['c7_lowkeep', 'c7_highkeep', 'c7_seacave', 'c7_forge'],
      scenes: ['c7_intro', 'c7_road', 'c7_gate', 'c7_twins', 'c7_gateopen', 'c7_varek', 'c7_storm', 'c7_quiet', 'c7_forgive', 'c7_festival',
        'c7_sill', 'c7_shoal', 'c7_shoalwon', 'c7_kiln', 'c7_kilnwon', 'c7_market', 'c7_bells', 'c7_letter'],
      jobs: ['c7_lostbells', 'c7_oldbanner', 'c7_riddle'],
      shops: ['c7_cinder', 'c7_trader', 'c7_vault'],
      towns: ['c7_cinder'],
      people: ['c7_garrick', 'c7_tilly', 'c7_rowan', 'c7_bettany', 'c7_jory', 'c7_maud']
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonIdParts = root.RPGRibbonIdParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
