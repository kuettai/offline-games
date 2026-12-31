// Pip Knights24 ch6 foes and bosses (K5). First pass from the K5 curve (build/K5-HANDOVER.md); KI tunes.
// foes[id]: CONTRACT sec 4 shape + ai (tag), role, home (place ids K4 can use), name. moves.target: hero | row | all | self | allies.
// rune: null | { kind: 'clasp', breakBy, text } (a Clasp soldier is "freed" when it breaks). drops[id]: [{ id, pct }], stated %, shown on the loot card.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('foes', {
    minebound: {lv: 26, hp: 311, atk: 34, def: 30, aim: 17, dodge: 6, will: 17, spd: 8, row: 'front', reach: 'S', el: {light: 2}, gold: 479, exp: 418, drop: ['claspiron', 'blueore'], moves: [{name: 'Pick', power: 1.1, target: 'hero'}, {name: 'Brace', power: 0, target: 'self', reach: 'S', status: 'guard'}], rune: {kind: 'clasp', breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune: break it with Lamp, Two Banners or Full Bloom to free this soldier.'}, ai: 'front', role: 'tank', home: ['mineroad', 'bindmines'], name: 'Bound Miner'},
    smeltimp: {lv: 27, hp: 145, atk: 38, def: 14, aim: 18, dodge: 10, will: 31, spd: 12, row: 'back', reach: 'L', el: {water: 2, fire: 0}, gold: 516, exp: 449, drop: ['runeshard', 'tonic'], moves: [{name: 'Slag Spit', power: 1.1, target: 'hero', reach: 'L', status: 'burn'}, {name: 'Heat Wave', power: 0.7, target: 'all', reach: 'L'}], rune: null, ai: 'caster', role: 'mage', home: ['bindmines', 'smelteryard'], name: 'Smelt Imp'},
    cartcrusher: {lv: 28, hp: 277, atk: 54, def: 23, aim: 18, dodge: 8, will: 18, spd: 10, row: 'front', reach: 'S', el: {water: 1.5, earth: 0.5}, gold: 555, exp: 481, drop: ['iron', 'blueore'], moves: [{name: 'Crush', power: 1.3, target: 'hero'}, {name: 'Roll Over', power: 0.8, target: 'row'}], rune: null, ai: 'front', role: 'brute', home: ['smelteryard', 'mineroad'], name: 'Ore Cart Crusher'},
    runesmelter: {lv: 26, hp: 1932, atk: 60, def: 29, aim: 17, dodge: 10, will: 17, spd: 12, row: 'back', reach: 'L', el: {water: 2, fire: 0}, gold: 4790, exp: 5016, drop: ['runeshard', 'amulet'], moves: [{name: 'Slag Pour', power: 1.1, target: 'row', reach: 'L', status: 'burn'}, {name: 'Stoke', power: 0, target: 'self', reach: 'L', status: 'guard'}], rune: {kind: 'clasp', boss: true, breakBy: ['lamp', 'brook'], text: 'Clasp furnace: DEF x2 while it glows. Lamp or Brook puts it out for 2 rounds.'}, ai: 'boss', role: 'boss', home: ['smelteryard'], name: 'Rune Smelter'},
    claspforeman: {lv: 29, hp: 2310, atk: 70, def: 27, aim: 19, dodge: 10, will: 18, spd: 12, row: 'front', reach: 'S', el: {light: 1.5}, gold: 5950, exp: 6156, drop: ['claspiron', 'blueore', 'platecoat'], moves: [{name: 'Rune Hammer', power: 1.5, target: 'hero'}, {name: 'Shift Call', power: 0, target: 'allies', reach: 'S', status: 'atkUp'}], rune: {kind: 'clasp', boss: true, breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp hammer: each hit binds a miner tighter (+10% ATK). Freed, not beaten, if Nell is in the party.'}, ai: 'boss', role: 'boss', home: ['d_bindmines'], name: 'Foreman Harl'}
  });
  RPG.k24Add('bosses', {
    runesmelter: {foe: 'runesmelter', group: 'smelteryard_boss', chapter: 'ch6', lvAt: 26, target: [0.6, 0.8], kind: 'mid', phases: [{at: 1, moves: [{name: 'Slag Pour', power: 1.1, target: 'row', reach: 'L', status: 'burn'}, {name: 'Stoke', power: 0, target: 'self', reach: 'L', status: 'guard'}]}, {at: 0.4, moves: [{name: 'Rune Blast', power: 1, target: 'all', reach: 'L'}, {name: 'Melt', power: 1.6, target: 'hero', reach: 'L'}], text: 'The furnace cracks. Grey runes spill out.'}], adds: ['smeltimp', 'smeltimp']},
    claspforeman: {foe: 'claspforeman', group: 'd_bindmines_boss', chapter: 'ch6', lvAt: 29, target: [0.6, 0.8], kind: 'end', phases: [{at: 1, moves: [{name: 'Rune Hammer', power: 1.5, target: 'hero'}, {name: 'Shift Call', power: 0, target: 'allies', reach: 'S', status: 'atkUp'}]}, {at: 0.5, moves: [{name: 'Cave-in', power: 1, target: 'all', reach: 'M'}, {name: 'Rune Hammer', power: 1.6, target: 'hero', reach: 'S', status: 'daze'}], text: 'Harl breaks the mine props. The roof shakes.'}], adds: ['minebound', 'minebound']}
  });
  RPG.k24Add('drops', {
    minebound: [{id: 'claspiron', pct: 35}, {id: 'blueore', pct: 25}],
    smeltimp: [{id: 'runeshard', pct: 15}, {id: 'tonic', pct: 10}],
    cartcrusher: [{id: 'iron', pct: 50}, {id: 'blueore', pct: 30}],
    runesmelter: [{id: 'runeshard', pct: 100, n: 2}, {id: 'amulet', pct: 100, n: 1}],
    claspforeman: [{id: 'claspiron', pct: 100, n: 1}, {id: 'blueore', pct: 100, n: 1}, {id: 'platecoat', pct: 100, n: 1}]
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
