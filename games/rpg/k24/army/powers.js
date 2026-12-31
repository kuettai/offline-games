// Pip Knights24 army data (K2): the 7 pair powers (battles-v2, pairs fed by cast/BONDS.md). Data only.
// Shape (CONTRACT.md sec 4): { pair, effect: { type: flat|mult|shred|half|heal|area, ... }, colour, word } + name, text,
// aim ('foe' | 'self'), range [lo, hi] (squares, from the caster). Once a battle; uses the squad's action.
//   area : the target and every foe next to it take `flat` (no def, no triangle); `shred` def off for the battle
//   mult : a hit x`mult` on any kind (even a guard); `noBack` = it cannot hit back
//   shred: a normal hit (hit back as usual), then the target's def -`shred` for the battle
//   half : till your next turn, this squad and squads within `radius` take half damage
//   heal : +`heal` troops to this squad and every squad within `radius` (up to full)
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('army.powers', {
    emberVolley: { name: 'Ember Volley', pair: ['hedda', 'wyn'], aim: 'foe', range: [2, 4], effect: { type: 'area', flat: 12 },
      colour: '#b8392c', word: 'EMBER VOLLEY!', text: 'Fire arrows: the target and every foe next to it take 12. No def, no triangle.' },
    thunderCharge: { name: 'Thunder Charge', pair: ['ned', 'ottilie'], aim: 'foe', range: [1, 1], effect: { type: 'mult', mult: 2, noBack: true },
      colour: '#4b6b8c', word: 'THUNDER CHARGE!', text: 'Hit x2 on any kind (even a Banner Guard). It cannot hit back.' },
    shieldBreaker: { name: 'Shield Breaker', pair: ['ewan', 'tam'], aim: 'foe', range: [1, 1], effect: { type: 'shred', shred: 3 },
      colour: '#d8a43a', word: 'SHIELD BREAKER!', text: 'Hit, then its def -3 for the rest of the battle.' },
    ironWall: { name: 'Iron Wall', pair: ['ewan', 'dunstan'], aim: 'self', effect: { type: 'half', radius: 1 },
      colour: '#5f8a3a', word: 'IRON WALL!', text: 'Till your next turn, this squad and squads next to it take half damage.' },
    fieldKitchen: { name: 'Field Kitchen', pair: ['tansy', 'rook'], aim: 'self', effect: { type: 'heal', heal: 8, radius: 2 },
      colour: '#5f8a3a', word: 'FIELD KITCHEN!', text: '+8 troops to this squad and every squad within 2 (up to full).' },
    arrowStorm: { name: 'Arrow Storm', pair: ['wyn', 'sorrel'], aim: 'foe', range: [2, 4], effect: { type: 'mult', mult: 2, noBack: true },
      colour: '#33506d', word: 'ARROW STORM!', text: 'A rain of arrows: x2 on the target, any kind, no hit back.' },
    stoneRain: { name: 'Stone Rain', pair: ['hedda', 'iolo'], aim: 'foe', range: [2, 3], effect: { type: 'area', flat: 5, shred: 1 },
      colour: '#7a6450', word: 'STONE RAIN!', text: 'The target and every foe next to it: def -1 for the rest of the battle, and 5 each.' }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
