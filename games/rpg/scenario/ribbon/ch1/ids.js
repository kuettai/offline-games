// Pip Ember & Ribbon chapter 1 (Ash on the Crown): the ids this chapter defines, by table. Same shape as ids.js.
// Local ids carry the c1_ prefix (CONTRACT.md 1); the map id is bare (ch1). Places live inside maps.ch1 (p0..p17).
// Flags this chapter sets: c1_surge, c1_bell, c1_brinwon, c1_tobbread, c1_wickread, and c1done (the chapter end).
(function (root) {
  'use strict';
  var T = {
    file: 'ch1/ids.js',
    ids: {
      foes: ['c1_husk', 'c1_wraith', 'c1_mite', 'c1_pup', 'c1_crow', 'c1_captain', 'c1_brin', 'c1_hound', 'c1_chain'],
      groups: ['c1_g_husk2', 'c1_g_wraithhusk', 'c1_g_wraith2', 'c1_g_mite2', 'c1_g_pup2', 'c1_g_crow2', 'c1_g_captain',
        'c1_g_mitehusk', 'c1_g_crowmite', 'c1_g_pupcrow', 'c1_g_duel', 'c1_g_hound'],
      bosses: ['c1_chainhound'],
      items: ['c1_crest', 'c1_banner', 'c1_ashdust', 'c1_cinder', 'c1_feather', 'c1_bell'],
      gear: ['c1_guardsword', 'c1_emberblade', 'c1_huntcoat', 'c1_keepmail', 'c1_ironguard', 'c1_guardcharm', 'c1_houndcollar',
        'c1_hearth', 'c1_crowcharm'],
      maps: ['ch1'],
      dungeons: ['c1_bridge'],
      scenes: ['c1_intro', 'c1_flee', 'c1_ember', 'c1_bridge', 'c1_fall', 'c1_shrine', 'c1_cart', 'c1_crows'],
      jobs: ['c1_lostpick', 'c1_crowbell', 'c1_riddle'],
      shops: ['c1_millbrook', 'c1_trader', 'c1_backroom'],
      towns: ['c1_millbrook'],
      people: ['c1_nessa', 'c1_tobb', 'c1_sella', 'c1_marta', 'c1_wick', 'c1_brin']
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonIdParts = root.RPGRibbonIdParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
