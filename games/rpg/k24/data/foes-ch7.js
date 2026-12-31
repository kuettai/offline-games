// Pip Knights24 ch7 foes and bosses (K5). First pass from the K5 curve (build/K5-HANDOVER.md); KI tunes.
// foes[id]: CONTRACT sec 4 shape + ai (tag), role, home (place ids K4 can use), name. moves.target: hero | row | all | self | allies.
// rune: null | { kind: 'clasp', breakBy, text } (a Clasp soldier is "freed" when it breaks). drops[id]: [{ id, pct }], stated %, shown on the loot card.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('foes', {
    siegeram: {lv: 31, hp: 500, atk: 46, def: 37, aim: 20, dodge: 6, will: 20, spd: 9, row: 'front', reach: 'S', el: {fire: 1.5, water: 1.5}, gold: 583, exp: 582, drop: ['greyoak', 'iron'], moves: [{name: 'Ram', power: 1.3, target: 'hero'}, {name: 'Batter', power: 0.8, target: 'row'}], rune: null, ai: 'guard', role: 'tank', home: ['ringmoot'], name: 'Siege Ram'},
    claspknight: {lv: 32, hp: 469, atk: 69, def: 25, aim: 20, dodge: 9, will: 20, spd: 10, row: 'front', reach: 'M', el: {light: 1.5}, gold: 620, exp: 618, drop: ['claspiron', 'cragsteel'], moves: [{name: 'Lance', power: 1.2, target: 'hero', reach: 'M'}, {name: 'Shield Line', power: 0, target: 'allies', reach: 'S', status: 'guard'}], rune: {kind: 'clasp', breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune: break it with Lamp, Two Banners or Full Bloom to free this soldier.'}, ai: 'front', role: 'brute', home: ['ringmoot'], name: 'Clasp Knight'},
    claspslinger: {lv: 33, hp: 293, atk: 56, def: 19, aim: 21, dodge: 14, will: 21, spd: 15, row: 'back', reach: 'L', el: {wind: 1.5}, gold: 659, exp: 656, drop: ['claspiron', 'salve'], moves: [{name: 'Sling', power: 1, target: 'hero', reach: 'L'}, {name: 'Pitch Pot', power: 0.7, target: 'row', reach: 'L', status: 'burn'}], rune: {kind: 'clasp', breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune: break it with Lamp, Two Banners or Full Bloom to free this soldier.'}, ai: 'backrow', role: 'archer', home: ['ringmoot'], name: 'Clasp Slinger'},
    siegetower: {lv: 31, hp: 3094, atk: 98, def: 39, aim: 20, dodge: 11, will: 20, spd: 13, row: 'back', reach: 'L', el: {fire: 2, water: 1.5}, gold: 5830, exp: 6984, drop: ['greyoak', 'cragsteel', 'towershield'], moves: [{name: 'Arrow Slits', power: 0.8, target: 'all', reach: 'L'}, {name: 'Drop Bridge', power: 1.3, target: 'row', reach: 'L'}], rune: null, ai: 'boss', role: 'boss', home: ['ringmoot'], name: 'Siege Tower'},
    hask: {lv: 34, hp: 3666, atk: 116, def: 33, aim: 21, dodge: 12, will: 21, spd: 16, row: 'front', reach: 'M', el: {light: 1.5, wind: 1.5}, gold: 7000, exp: 8328, drop: ['cragsteel', 'claspiron', 'swiftboots'], moves: [{name: 'Whip Crack', power: 1.3, target: 'hero', reach: 'M'}, {name: 'Bind Lash', power: 0.6, target: 'row', reach: 'M', status: 'bind'}], rune: {kind: 'clasp', boss: true, breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp whip: a hero it binds cannot Unite. Lamp breaks it for 2 rounds.'}, ai: 'boss', role: 'boss', home: ['d_ringmootwalls'], name: 'Warden Hask'}
  });
  RPG.k24Add('bosses', {
    siegetower: {foe: 'siegetower', group: 'd_ringmootwalls_boss', chapter: 'ch7', lvAt: 31, target: [0.6, 0.8], kind: 'mid', phases: [{at: 1, moves: [{name: 'Arrow Slits', power: 0.8, target: 'all', reach: 'L'}, {name: 'Drop Bridge', power: 1.3, target: 'row', reach: 'L'}]}, {at: 0.5, moves: [{name: 'Falling Beams', power: 1.1, target: 'all', reach: 'L', status: 'burn'}], text: 'The tower burns. Its crew jumps down to fight.', adds: ['claspknight']}], adds: ['claspslinger', 'claspknight']},
    hask: {foe: 'hask', group: 'b_ringmootsiege_boss', chapter: 'ch7', lvAt: 34, target: [0.6, 0.8], kind: 'end', phases: [{at: 1, moves: [{name: 'Whip Crack', power: 1.3, target: 'hero', reach: 'M'}, {name: 'Bind Lash', power: 0.6, target: 'row', reach: 'M', status: 'bind'}]}, {at: 0.5, moves: [{name: 'Whip Storm', power: 0.9, target: 'all', reach: 'M'}, {name: 'Whip Crack', power: 1.5, target: 'hero', reach: 'M'}], text: 'Hask calls his hounds back to the wall.', adds: ['ironhound']}], adds: ['ironhound']}
  });
  RPG.k24Add('drops', {
    siegeram: [{id: 'greyoak', pct: 35}, {id: 'iron', pct: 40}],
    claspknight: [{id: 'claspiron', pct: 40}, {id: 'cragsteel', pct: 10}],
    claspslinger: [{id: 'claspiron', pct: 30}, {id: 'salve', pct: 15}],
    siegetower: [{id: 'greyoak', pct: 100, n: 1}, {id: 'cragsteel', pct: 100, n: 1}, {id: 'towershield', pct: 100, n: 1}],
    hask: [{id: 'cragsteel', pct: 100, n: 1}, {id: 'claspiron', pct: 100, n: 1}, {id: 'swiftboots', pct: 100, n: 1}]
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
