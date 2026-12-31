// Pip Knights24 ch1 world (K4): route boards, dungeons, foe group placement. One file per chapter: world/chN.js + world/void.js.
// Boards use the shared engine/route.js board shape (read-only), plus k24 keys: when, gone, night, need, looks (DESIGN 4b.4).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('boards', { b_lowferry: { style: 'A', place: 'lowferry', chapter: 'ch1', stops: {}, edges: [], looks: [] } });
  RPG.k24Add('dungeons', { d_reedden: { chapter: 'ch1', rooms: {}, boss: 'bogwarden' } });
  RPG.k24Add('groups', { lowferry_g1: { foes: [{ id: 'reedrat', row: 'front' }, { id: 'claspbow', row: 'back' }] } });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
