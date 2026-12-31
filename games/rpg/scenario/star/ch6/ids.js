// Pip Star Crew chapter 6 (The Drift): the ids this chapter defines, by table. Same shape as ids.js, ch6 ids only
// (CH3-6-RULINGS 1). Chapter-local ids carry the c6_ prefix; heroes, techs, combos, statuses and maps use the
// bare frozen ids (REVIEW B). In node it exports the lists; on the page it adds them to RPGStarIds (load it right
// after ids.js), so star.build sees one manifest. The integrator may instead paste these after a /* ch6 */ mark.
// Ids this chapter USES from other chapters are listed in ch6-data/HANDOVER.md (cross refs).
(function (root) {
  'use strict';
  var IDS = {
    techs: ['snap3', 'secondwind', 'ironstance'],
    combos: ['dawnbreak'],
    foes: ['c6_drone', 'c6_sprout', 'c6_mite', 'c6_sentry', 'c6_vine', 'c6_mote', 'c6_crawler', 'c6_keeper', 'c6_glowray', 'c6_knot',
      'c6_wallroot', 'c6_liftguard', 'c6_ringwarden',
      'c6_shell', 'c6_root', 'c6_core', 'c6_eyel', 'c6_eyer', 'c6_heart'],
    groups: ['c6_g_drone3', 'c6_g_sproutmite', 'c6_g_sentry2', 'c6_g_vinemite', 'c6_g_rootwall', 'c6_g_crawlmote', 'c6_g_glow2',
      'c6_g_keeperknot', 'c6_g_ringwarden',
      'c6_g_airlock', 'c6_g_cargo', 'c6_g_store', 'c6_g_lift', 'c6_g_liftguard', 'c6_g_deck', 'c6_g_pods', 'c6_g_roothall',
      'c6_g_corering', 'c6_g_lastcamp',
      'c6_g_hush1', 'c6_g_hush2', 'c6_g_hush3'],
    bosses: ['c6_hush1', 'c6_hush2', 'c6_hush3'],
    items: ['c6_stargel', 'c6_ringcell', 'c6_lifedew', 'c6_ringbolt', 'c6_hushdust', 'c6_starglass', 'c6_vineknot',
      'c6_carekey', 'c6_gardenseed'],
    gear: ['c6_ringblaster', 'c6_starblaster', 'c6_gardenwrench', 'c6_ringfists', 'c6_dawnfists', 'c6_skystaff', 'c6_novacannon',
      'c6_driftsuit', 'c6_ringplate', 'c6_starcloak', 'c6_postmark', 'c6_quietbell', 'c6_driftpass', 'c6_ringstar'],
    maps: ['ch6'],
    dungeons: ['c6_ring'],
    scenes: ['c6_intro', 'c6_drift', 'c6_airleak', 'c6_beam', 'c6_window', 'c6_post', 'c6_quiet', 'c6_core',
      'c6_late', 'c6_form3', 'c6_calm', 'c6_wrestle', 'c6_end_kip', 'c6_end_oda', 'c6_end_bex', 'c6_end_lumo', 'c6_end_rook'],
    jobs: ['c6_ringrepair', 'c6_letters'],
    shops: ['c6_dockshop', 'c6_repairdrone'],
    towns: ['c6_dock'],
    people: ['c6_juno', 'c6_dot', 'c6_vendy', 'c6_lin', 'c6_ozzie', 'c6_board', 'c6_gardener', 'c6_hal', 'c6_rosa']
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = IDS;
  else if (root.RPGStarIds) Object.keys(IDS).forEach(function (t) { root.RPGStarIds[t] = (root.RPGStarIds[t] || []).concat(IDS[t]); });
})(typeof window !== 'undefined' ? window : globalThis);
