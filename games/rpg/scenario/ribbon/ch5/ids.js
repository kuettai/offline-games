// Pip Ember & Ribbon chapter 5 (Star of Bellmarch): the ids this chapter defines, by table. Same shape as ids.js.
// Local ids carry the c5_ prefix (CONTRACT.md 1); the map id is bare (ch5), so is the cheer helper (juno, a hero).
// Flags this chapter sets: c5_star, c5_secret, c5_letter, c5_stage, c5_costume, c5_busk, c5_fountain, c5_tessashow,
// c5_patronshow, c5_clerkcharm, c5_sailorread (Soren's Read on the old sailor: locked in ch5, opens in ch6), and c5done.
(function (root) {
  'use strict';
  var T = {
    file: 'ch5/ids.js',
    ids: {
      heroes: ['juno'],
      foes: ['c5_prop', 'c5_chorus', 'c5_imp', 'c5_bongle', 'c5_guard', 'c5_captain', 'c5_stagehand', 'c5_sandbags', 'c5_puppet', 'c5_hand', 'c5_box'],
      groups: ['c5_g_prop', 'c5_g_chorus', 'c5_g_propimp', 'c5_g_chorus2', 'c5_g_imp2', 'c5_g_bongle2', 'c5_g_bongleimp', 'c5_g_guard2',
        'c5_g_guardchorus', 'c5_g_propchorus3', 'c5_g_captain', 'c5_g_stagehand', 'c5_g_puppet'],
      bosses: ['c5_stagehand', 'c5_gildedpuppet'],
      items: ['c5_string', 'c5_veil', 'c5_wax', 'c5_drumskin', 'c5_button', 'c5_costume'],
      gear: ['c5_silkfan', 'c5_starfan', 'c5_goldribbon', 'c5_paradedrum', 'c5_sparegear', 'c5_stagedress', 'c5_bandcoat', 'c5_gullcharm',
        'c5_lanterncharm'],
      maps: ['ch5'],
      dungeons: ['c5_backstage', 'c5_grandstage'],
      scenes: ['c5_intro', 'c5_star', 'c5_secret', 'c5_runaway', 'c5_stagewon', 'c5_letter', 'c5_puppet', 'c5_free', 'c5_alley', 'c5_busk', 'c5_fountain'],
      jobs: ['c5_costume', 'c5_parade', 'c5_quiz'],
      shops: ['c5_square', 'c5_dock', 'c5_trader', 'c5_backstall'],
      towns: ['c5_bellmarch'],
      people: ['c5_tessa', 'c5_bandleader', 'c5_patron', 'c5_doorman', 'c5_clerk', 'c5_oldsailor', 'c5_nell', 'c5_marlo', 'c5_cook', 'c5_juno', 'c5_pia']
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonIdParts = root.RPGRibbonIdParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
