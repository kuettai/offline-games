// Pip Knights24 ch9 foes and bosses (K5). First pass from the K5 curve (build/K5-HANDOVER.md); KI tunes.
// foes[id]: CONTRACT sec 4 shape + ai (tag), role, home (place ids K4 can use), name. moves.target: hero | row | all | self | allies.
// rune: null | { kind: 'clasp', breakBy, text } (a Clasp soldier is "freed" when it breaks). drops[id]: [{ id, pct }], stated %, shown on the loot card.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('foes', {
    chainguard: {lv: 40, hp: 513, atk: 50, def: 46, aim: 24, dodge: 8, will: 25, spd: 11, row: 'front', reach: 'S', el: {light: 2}, gold: 1126, exp: 943, drop: ['claspiron', 'cragsteel'], moves: [{name: 'Chain Blow', power: 1.2, target: 'hero'}, {name: 'Wall', power: 0, target: 'allies', reach: 'S', status: 'guard'}], rune: {kind: 'clasp', breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune: break it with Lamp, Two Banners or Full Bloom to free this soldier.'}, ai: 'guard', role: 'tank', home: ['gallowcrag'], name: 'Chain Guard'},
    gallowshade: {lv: 41, hp: 258, atk: 54, def: 21, aim: 25, dodge: 13, will: 46, spd: 15, row: 'back', reach: 'L', el: {light: 2, wood: 1.5}, gold: 1183, exp: 989, drop: ['runeshard', 'tonic'], moves: [{name: 'Grey Touch', power: 1.1, target: 'hero', reach: 'L', status: 'weak'}, {name: 'Dread', power: 0.7, target: 'all', reach: 'L', status: 'daze'}], rune: null, ai: 'caster', role: 'mage', home: ['gallowcrag'], name: 'Gallow Shade'},
    claspcaptain: {lv: 43, hp: 491, atk: 79, def: 34, aim: 26, dodge: 11, will: 27, spd: 13, row: 'front', reach: 'M', el: {light: 1.5}, gold: 1300, exp: 1082, drop: ['cragsteel', 'oakheart'], moves: [{name: 'Halberd', power: 1.3, target: 'hero', reach: 'M'}, {name: 'Rally', power: 0, target: 'allies', reach: 'S', status: 'atkUp'}], rune: {kind: 'clasp', breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune: break it with Lamp, Two Banners or Full Bloom to free this soldier.'}, ai: 'front', role: 'brute', home: ['gallowcrag'], name: 'Clasp Captain'},
    boundmarshal: {lv: 43, hp: 4284, atk: 101, def: 47, aim: 26, dodge: 14, will: 27, spd: 16, row: 'front', reach: 'M', el: {light: 1.5}, gold: 13000, exp: 12984, drop: ['oakheart'], moves: [{name: 'Chain Flail', power: 1.4, target: 'row', reach: 'M'}, {name: 'Bell Cape', power: 0, target: 'self', reach: 'S', status: 'guard'}], rune: {kind: 'clasp', boss: true, rune: 'ironclasp', breakBy: ['heartwood', 'twobanners'], text: 'Clasp Heart: Odrec takes half damage until Full Bloom or Two Banners cracks it.'}, ai: 'boss', role: 'boss', home: ['d_gallowkeep'], name: 'Bound Marshal'},
    claspheart: {lv: 45, hp: 4864, atk: 104, def: 46, aim: 27, dodge: 14, will: 28, spd: 16, row: 'back', reach: 'L', el: {wood: 2, light: 1.5}, gold: 14230, exp: 14148, drop: ['oakheart', 'runeshard'], moves: [{name: 'Grey Pull', power: 1, target: 'all', reach: 'L'}, {name: 'Bind All', power: 0, target: 'row', reach: 'L', status: 'bind'}], rune: {kind: 'clasp', boss: true, rune: 'ironclasp', breakBy: ['heartwood'], text: 'The Clasp Heart pulls every Clasp rune in the land. Full Bloom ends it.'}, ai: 'boss', role: 'boss', home: ['d_gallowkeep'], name: 'Clasp Heart'}
  });
  RPG.k24Add('bosses', {
    boundmarshal: {foe: 'boundmarshal', group: 'd_gallowkeep_boss', chapter: 'ch9', lvAt: 43, target: [0.6, 0.8], kind: 'form1', phases: [{at: 1, moves: [{name: 'Chain Flail', power: 1.4, target: 'row', reach: 'M'}, {name: 'Bell Cape', power: 0, target: 'self', reach: 'S', status: 'guard'}]}, {at: 0.5, moves: [{name: 'Chain Flail', power: 1.5, target: 'row', reach: 'M'}, {name: 'Hold Fast', power: 0, target: 'all', reach: 'L', status: 'bind'}], text: 'Odrec drops the chain cape. \'Nobody leaves.\''}], adds: ['chainguard']},
    claspheart: {foe: 'claspheart', group: 'd_gallowkeep_boss2', chapter: 'ch9', lvAt: 45, target: [0.6, 0.8], kind: 'form2', phases: [{at: 1, moves: [{name: 'Grey Pull', power: 1, target: 'all', reach: 'L'}, {name: 'Bind All', power: 0, target: 'row', reach: 'L', status: 'bind'}]}, {at: 0.5, moves: [{name: 'Grey Pull', power: 1.2, target: 'all', reach: 'L'}, {name: 'Heart Lash', power: 1.7, target: 'hero', reach: 'L'}], text: 'The Heart beats faster. The table\'s 24 seats glow.'}], adds: []}
  });
  RPG.k24Add('drops', {
    chainguard: [{id: 'claspiron', pct: 45}, {id: 'cragsteel', pct: 25}],
    gallowshade: [{id: 'runeshard', pct: 20}, {id: 'tonic', pct: 12}],
    claspcaptain: [{id: 'cragsteel', pct: 30}, {id: 'oakheart', pct: 5}],
    boundmarshal: [{id: 'oakheart', pct: 100, n: 1}],
    claspheart: [{id: 'oakheart', pct: 100, n: 1}, {id: 'runeshard', pct: 100, n: 1}]
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
