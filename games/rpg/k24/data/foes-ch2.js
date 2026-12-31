// Pip Knights24 ch2 foes and bosses (K5). First pass from the K5 curve (build/K5-HANDOVER.md); KI tunes.
// foes[id]: CONTRACT sec 4 shape + ai (tag), role, home (place ids K4 can use), name. moves.target: hero | row | all | self | allies.
// rune: null | { kind: 'clasp', breakBy, text } (a Clasp soldier is "freed" when it breaks). drops[id]: [{ id, pct }], stated %, shown on the loot card.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('foes', {
    bogling: {lv: 5, hp: 31, atk: 12, def: 4, aim: 7, dodge: 4, will: 4, spd: 7, row: 'front', reach: 'S', el: {fire: 1.5}, gold: 21, exp: 21, drop: ['fenwood', 'herb'], moves: [{name: 'Claw', power: 1, target: 'hero'}, {name: 'Mud Fling', power: 0.6, target: 'row', reach: 'M'}], rune: null, ai: 'pack', role: 'swarm', home: ['mistfen'], name: 'Bogling'},
    fogwisp: {lv: 6, hp: 46, atk: 15, def: 4, aim: 7, dodge: 5, will: 8, spd: 7, row: 'back', reach: 'L', el: {light: 2, wind: 1.5, earth: 0}, gold: 28, exp: 29, drop: ['runeshard', 'eyewash'], moves: [{name: 'Chill', power: 1, target: 'hero', reach: 'L'}, {name: 'Fog Veil', power: 0, target: 'all', reach: 'L', status: 'blind'}], rune: null, ai: 'caster', role: 'mage', home: ['mistfen', 'ringmoot'], name: 'Fog Wisp'},
    mudcrab: {lv: 7, hp: 92, atk: 15, def: 10, aim: 8, dodge: 3, will: 5, spd: 5, row: 'front', reach: 'S', el: {wind: 1.5, water: 0.5}, gold: 35, exp: 37, drop: ['iron', 'wyrmscale'], moves: [{name: 'Pinch', power: 1.1, target: 'hero'}, {name: 'Shell Up', power: 0, target: 'self', reach: 'S', status: 'guard'}], rune: null, ai: 'guard', role: 'tank', home: ['mistfen'], name: 'Mud Crab'},
    gatebat: {lv: 7, hp: 52, atk: 16, def: 5, aim: 8, dodge: 10, will: 5, spd: 9, row: 'back', reach: 'M', el: {light: 1.5, wind: 1.5}, gold: 35, exp: 37, drop: ['fenwood', 'antidote'], moves: [{name: 'Bite', power: 0.9, target: 'hero', reach: 'M', status: 'drain'}, {name: 'Screech', power: 0.5, target: 'all', reach: 'M', status: 'daze'}], rune: null, ai: 'hitlow', role: 'fast', home: ['ringmoot'], name: 'Gate Bat'},
    drownedguard: {lv: 8, hp: 95, atk: 23, def: 8, aim: 8, dodge: 4, will: 6, spd: 6, row: 'front', reach: 'S', el: {light: 1.5, fire: 1.5}, gold: 44, exp: 47, drop: ['iron', 'salve'], moves: [{name: 'Rusted Cleave', power: 1.2, target: 'hero'}, {name: 'Sweep', power: 0.7, target: 'row'}], rune: {kind: 'clasp', breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune: break it with Lamp, Two Banners or Full Bloom to free this soldier.'}, ai: 'front', role: 'brute', home: ['ringmoot'], name: 'Drowned Guard'},
    mirewyrm: {lv: 7, hp: 583, atk: 45, def: 8, aim: 8, dodge: 5, will: 5, spd: 7, row: 'front', reach: 'M', el: {earth: 1.5, water: 0.5}, gold: 350, exp: 444, drop: ['wyrmscale', 'salve'], moves: [{name: 'Tail Lash', power: 1, target: 'row', reach: 'M'}, {name: 'Bite', power: 1.4, target: 'hero'}], rune: null, ai: 'boss', role: 'boss', home: ['mistfen'], name: 'Mire Wyrm'},
    gatehulk: {lv: 9, hp: 658, atk: 41, def: 11, aim: 9, dodge: 5, will: 6, spd: 7, row: 'front', reach: 'S', el: {fire: 1.5, water: 1.5}, gold: 550, exp: 696, drop: ['iron', 'greyoak', 'buckler'], moves: [{name: 'Gate Slam', power: 1.3, target: 'hero'}, {name: 'Hinge Sweep', power: 0.8, target: 'row'}], rune: null, ai: 'boss', role: 'boss', home: ['d_ringmootruin'], name: 'Gate Hulk'}
  });
  RPG.k24Add('bosses', {
    mirewyrm: {foe: 'mirewyrm', group: 'b_mistfen_boss', chapter: 'ch2', lvAt: 7, target: [0.6, 0.8], kind: 'mid', phases: [{at: 1, moves: [{name: 'Tail Lash', power: 1, target: 'row', reach: 'M'}, {name: 'Bite', power: 1.4, target: 'hero'}]}, {at: 0.5, moves: [{name: 'Mire Spray', power: 0.8, target: 'all', reach: 'L', status: 'poison'}, {name: 'Coil Crush', power: 1.6, target: 'hero', reach: 'M'}], text: 'The Mire Wyrm dives. Its back row coils rise.', row: 'back'}], adds: []},
    gatehulk: {foe: 'gatehulk', group: 'd_ringmootruin_boss', chapter: 'ch2', lvAt: 9, target: [0.6, 0.8], kind: 'end', phases: [{at: 1, moves: [{name: 'Gate Slam', power: 1.3, target: 'hero'}, {name: 'Hinge Sweep', power: 0.8, target: 'row'}]}, {at: 0.4, moves: [{name: 'Gate Slam', power: 1.4, target: 'hero'}, {name: 'Collapse', power: 1, target: 'all', reach: 'M'}], text: 'The Gate Hulk cracks. Bats pour out of it.', adds: ['gatebat', 'gatebat']}], adds: ['gatebat']}
  });
  RPG.k24Add('drops', {
    bogling: [{id: 'fenwood', pct: 30}, {id: 'herb', pct: 20}],
    fogwisp: [{id: 'runeshard', pct: 4}, {id: 'eyewash', pct: 15}],
    mudcrab: [{id: 'iron', pct: 30}, {id: 'wyrmscale', pct: 10}],
    gatebat: [{id: 'fenwood', pct: 20}, {id: 'antidote', pct: 15}],
    drownedguard: [{id: 'iron', pct: 40}, {id: 'salve', pct: 10}],
    mirewyrm: [{id: 'wyrmscale', pct: 100, n: 2}, {id: 'salve', pct: 100, n: 1}],
    gatehulk: [{id: 'iron', pct: 100, n: 1}, {id: 'greyoak', pct: 100, n: 1}, {id: 'buckler', pct: 100, n: 1}]
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
