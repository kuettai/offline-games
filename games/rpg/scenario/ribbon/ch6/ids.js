// Pip Ember & Ribbon chapter 6 (War Drums): the ids this chapter defines, by table. Same shape as ids.js.
// Local ids carry the c6_ prefix (CONTRACT.md 1); the map id is bare (ch6). Places live inside maps.ch6 (c6_p0..).
// Flags this chapter sets: c6_letters, c6_skin, c6_shell, c6_ivy, c6_quill, c6_bessread, c6_tullwon, c6_banner, c6done.
// The two crossover people (c4_shrinemaid, c5_oldsailor) are the ch4-5 line's ids; towns/c6_camp.js adds them when present.
(function (root) {
  'use strict';
  var T = {
    file: 'ch6/ids.js',
    ids: {
      foes: ['c6_maskhound', 'c6_wasp', 'c6_mole', 'c6_pike', 'c6_captain', 'c6_tull', 'c6_shell', 'c6_catapult', 'c6_general'],
      groups: ['c6_g_maw2', 'c6_g_wasp3', 'c6_g_mole2', 'c6_g_pike3', 'c6_g_pikemaw', 'c6_g_waspmole', 'c6_g_mawwasp', 'c6_g_pikemole',
        'c6_g_captain', 'c6_g_duel', 'c6_g_tortoise', 'c6_g_hask'],
      bosses: ['c6_tortoise', 'c6_hask'],
      items: ['c6_muzzle', 'c6_wing', 'c6_claw', 'c6_plume', 'c6_pikehead', 'c6_drumskin', 'c6_letters'],
      gear: ['c6_warsword', 'c6_dawnblade', 'c6_silkfan', 'c6_galefan', 'c6_wardrum', 'c6_stormdrum', 'c6_knightsword', 'c6_fieldcoat',
        'c6_shellplate', 'c6_badge', 'c6_scoutcharm', 'c6_valecharm', 'c6_shrinebell', 'c6_seacharm'],
      maps: ['ch6'],
      dungeons: ['c6_thornfield', 'c6_front'],
      scenes: ['c6_intro', 'c6_drums', 'c6_tortoise', 'c6_shellbroke', 'c6_bram', 'c6_hask', 'c6_spare', 'c6_well', 'c6_supply', 'c6_banner'],
      jobs: ['c6_lostskin', 'c6_post', 'c6_riddle'],
      shops: ['c6_camp', 'c6_trader', 'c6_wagon'],
      towns: ['c6_camp'],
      people: ['c6_hask', 'c6_quill', 'c6_tull', 'c6_ivy', 'c6_bess', 'c6_ada', 'c6_corin']
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonIdParts = root.RPGRibbonIdParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
