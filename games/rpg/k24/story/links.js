// Pip Knights24 story links (K3): which scene plays where, for screens and the world line.
// recruit[seatOrGuest] = { scene (the join scene), late?, moved?, garden?, lastcall } (the scene for each place they wait).
// duelScenes[duelId] = { before, win, lose? } (lose: null = back to the talk at full Grit, DESIGN 6.5; either: story goes on).
// bossScenes[bossId] = { before, after, freed? } (freed: played instead of after when people[foe].kin frees them).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('recruit', {
    hedda: { scene: 'ch1_seed' }, ewan: { scene: 'ch2_gate' }, tansy: { scene: 'ch2_tansy_join', job: 'j_tansyfish', ask: 'ch2_camp' },
    rook: { scene: 'ch2_rook_won', ask: 'ch2_rook', late: 'ch2_rook_late' }, ottilie: { scene: 'ch3_ottilie_join', job: 'j_blueore', ask: 'ch3_steps' },
    wat: { scene: 'ch3_wat' }, wyn: { scene: 'ch3_wyn_join', job: 'j_fogstag', ask: 'ch3_reedwick', moved: 'ch3_wyn_moved' },
    clem: { scene: 'ch3_clem_join' }, marta: { scene: 'ch4_marta_join', ask: 'ch4_marta' }, dunstan: { scene: 'ch4_dunstan_won', ask: 'ch4_dunstan' },
    bee: { scene: 'ch4_hives', late: 'ch5_bee_late', lateWon: 'ch5_bee_late_won' }, kit: { scene: 'ch4_kit' }, mags: { scene: 'ch5_docks' },
    iolo: { scene: 'ch5_iolo' }, rosamund: { scene: 'ch5_rosamund', ask: 'ch5_guild' }, ned: { scene: 'ch5_ned', job: 'j_horses' },
    sorrel: { scene: 'ch6_sorrel', also: 'ch8_sorrel_garden' }, nell: { scene: 'ch6_nell' }, anselm: { scene: 'ch6_anselm' },
    horne: { scene: 'ch6_spare', ask: 'ch6_horne', late: 'ch7_horne_late' }, wilda: { scene: 'ch6_wilda' }, tam: { scene: 'ch7_tam' },
    saffi: { scene: 'v_wake' }, linnet: { scene: 'ch8_seat' }, gloamwell: { scene: 'guest_gloamwell' }
  });
  Object.keys(RPG.k24D.recruit).forEach(function (id) { if (RPG.k24D.seats[id]) RPG.k24D.recruit[id].lastcall = 'lc_' + id; });
  RPG.k24Add('duelScenes', {
    du_brask: { before: 'ch1_brask', win: 'ch1_brask_won', lose: null },
    du_rook: { before: 'ch2_rook', win: 'ch2_rook_won', lose: null, late: 'ch2_rook_late' },
    du_banwick: { before: 'ch3_banwick', win: 'ch3_banwick_won', lose: null },
    du_dunstan: { before: 'ch4_dunstan', win: 'ch4_dunstan_won', lose: null },
    du_linnet1: { before: 'ch4_linnet', win: 'ch4_linnet_after', lose: 'ch4_linnet_after', either: true },
    du_sedge: { before: 'ch5_sedge', win: 'ch5_sedge_won', lose: null },
    du_horne: { before: 'ch6_horne', win: 'ch6_horne_won', lose: null },
    du_linnet2: { before: 'ch6_linnet', win: 'ch6_linnet_after', lose: null },
    du_hask: { before: 'ch7_hask', win: 'ch7_hask_won', lose: null },
    du_linnet3: { before: 'ch8_linnet', win: 'ch8_linnet_won', lose: null },
    du_odrec: { before: 'ch9_odrec', win: 'ch9_odrec_won', lose: null }
  });
  RPG.k24Add('bossScenes', {
    bogwarden: { before: 'ch1_warden', after: 'ch1_end' }, mirewyrm: { before: 'ch2_wyrm', after: 'ch2_fog3' },
    gatehulk: { before: 'ch2_ruin', after: 'ch2_hulk' }, fogstag: { before: 'ch3_stag', after: 'ch3_wyn_join' },
    brassram: { before: 'ch3_ram', after: 'ch3_crests' }, millgrinder: { before: 'ch4_grinder', after: null },
    houndpack: { before: 'ch4_hounds', after: 'ch4_hounds_down' }, tallowgolem: { before: 'ch5_golem', after: null },
    sedgegun: { before: 'ch5_sedge_won', after: 'ch5_gate', freed: { foe: 'sedge', scene: 'ch5_sedge_freed' } },
    corve: { before: 'v_corve', after: 'v_corve_down' }, runesmelter: { before: 'ch6_smelter', after: null },
    claspforeman: { before: 'ch6_harl', after: 'ch6_harl_down', freed: { foe: 'harl', scene: 'ch6_harl_freed' } },
    siegetower: { before: 'ch7_tower', after: null }, hask: { before: 'ch7_hask_won', after: 'ch7_siege_won' },
    ironwolves: { before: 'ch8_wolves', after: null }, chainbell: { before: 'ch8_bell', after: 'ch8_bell_down' },
    boundmarshal: { before: 'ch9_marshal', after: 'ch9_heart' }, claspheart: { before: 'ch9_heart', after: 'ch9_heart_down' }
  });
  // KI join: the scene that plays when an army battle is won (the story goes on from there).
  RPG.k24Add('armyScenes', {
    ab_causeway: { win: 'ch3_causeway_won' }, ab_marketgate: { win: 'ch5_gate_won' }, ab_siege: { win: 'ch7_hask' },
    ab_cragpass: { win: 'ch8_pass_won' }, ab_gallowfield: { win: 'ch9_field_won' }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
