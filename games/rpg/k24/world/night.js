// Pip Knights24 night stops and fallen towns (K4). Shapes: CONTRACT.md sec 4.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('night', { n_corvanecrypt: { board: 'b_fenedge', stop: 'crypt', seat: 'corvane', rumour: 'Only seen after dark.' } });
  RPG.k24Add('gone', { f_reedwick: { place: 'fencauseway', after: 'c7_siege', to: 'coppersteps', rumour: '' } });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
