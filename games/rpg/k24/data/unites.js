// Pip Knights24 Unite numbers (K5): mult, cooldown, reach, rows, effect, downside (UNITE.md sec 3, 15.21).
// Who and when (bond event) is K3's story/bonds.js; the rules are K1's engine/unite.js. Same id in all three.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('unites', { ferry: { heroes: ['aled', 'ewan'], rows: { aled: 'front', ewan: 'front' }, reach: 'S1', mult: 1.6, cd: 2,
    effect: { cover: { by: 'ewan', of: 'aled', rounds: 1 } }, down: null } });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
