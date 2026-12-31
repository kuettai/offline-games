// Pip Knights24 ch1 story (K3): chapter entry, scenes, events, duel words. One file per chapter: story/chN.js (ch1-ch9) + story/void.js.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('chapters', { ch1: { title: 'Seed in the Mud', lv: [1, 5], start: 'ch1_open', boards: ['b_lowferry', 'b_fenedge'], end: 'c1_done' } });
  RPG.k24Add('scenes', { ch1_open: { steps: [{ say: 'aled', text: '...' }, { set: 'c1_start' }] } });
  RPG.k24Add('duels', { du_brask: { grit: 4, script: ['guard', 'guard', 'lunge'], tells: { guard: 'Steady, steady ...', cut: '', lunge: '' }, bluff: null, rounds: 0, win: 'grit' } });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
