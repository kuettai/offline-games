// Pip Star Crew chapter 6 (The Drift): the ids this chapter defines, by table, and the ids it USES from other
// chapters (ch3-5 lines write those; the names here are this line's best guess, see ch6-data/HANDOVER.md).
// The integrator copies `ids` into ids.js after a /* ch6 */ mark in each list, then deletes this file.
// Two new tables: `arena` (post-game boss rematches, ch6/arena.js) and the single `credits` (ch6/credits.js).
'use strict';
module.exports = {
  ids: {
    techs: ['c6_snap3', 'c6_repairbeam', 'c6_oldwords', 'c6_secondwind', 'c6_ironstance'],
    combos: ['c6_dawnbreak'],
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
      'c6_letter_ivy', 'c6_letter_nell', 'c6_letter_salt', 'c6_letter_moon', 'c6_driftpass', 'c6_carekey', 'c6_gardenseed'],
    gear: ['c6_ringblaster', 'c6_starblaster', 'c6_gardenwrench', 'c6_ringfists', 'c6_dawnfists', 'c6_skystaff', 'c6_novacannon',
      'c6_driftsuit', 'c6_ringplate', 'c6_starcloak', 'c6_postmark', 'c6_quietbell', 'c6_ringstar'],
    maps: ['ch6'],
    dungeons: ['c6_ring'],
    scenes: ['c6_intro', 'c6_drift', 'c6_wrestle', 'c6_airleak', 'c6_beam', 'c6_window', 'c6_late', 'c6_quiet', 'c6_core',
      'c6_form2', 'c6_form3', 'c6_calm', 'c6_end_kip', 'c6_end_oda', 'c6_end_bex', 'c6_end_lumo', 'c6_end_rook', 'c6_arena'],
    jobs: ['c6_ringrepair', 'c6_letters'],
    shops: ['c6_dockshop', 'c6_repairdrone'],
    towns: ['c6_dock'],
    people: ['c6_juno', 'c6_dot', 'c6_vendy', 'c6_lin', 'c6_ozzie', 'c6_board', 'c6_cargo', 'c6_gardener', 'c6_hal', 'c6_rosa'],
    arena: ['c6_ar_golem', 'c6_ar_queen', 'c6_ar_burrower', 'c6_ar_wyrm', 'c6_ar_warden', 'c6_ar_sentry', 'c6_ar_titan', 'c6_ar_hush']
  },
  // Ids from chapters 3-5 that chapter 6 uses. Guessed names: rename here and in the files listed in HANDOVER.md
  // (one sed per id) once those chapters land. The data test stubs any that are not defined yet.
  external: {
    heroes: ['c3_lumo', 'c4_rook', 'c5_joss'],
    techs: ['c3_song', 'c4_cannon', 'c5_cometshot'],
    combos: ['c3_icegale', 'c4_safehaven', 'c5_starfall'],
    status: ['c4_hush'],
    maps: ['ch5'],
    groups: ['c3_g_wyrm', 'c4_g_warden', 'c4_g_sentry', 'c5_g_titan'],
    people: ['c3_libkeeper', 'c5_singer']
  }
};
