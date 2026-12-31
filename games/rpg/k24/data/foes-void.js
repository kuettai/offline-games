// Pip Knights24 void foes and bosses (K5). First pass from the K5 curve (build/K5-HANDOVER.md); KI tunes.
// foes[id]: CONTRACT sec 4 shape + ai (tag), role, home (place ids K4 can use), name. moves.target: hero | row | all | self | allies.
// rune: null | { kind: 'clasp', breakBy, text } (a Clasp soldier is "freed" when it breaks). drops[id]: [{ id, pct }], stated %, shown on the loot card.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('foes', {
    inkblot: {lv: 24, hp: 154, atk: 35, def: 13, aim: 16, dodge: 9, will: 15, spd: 12, row: 'front', reach: 'S', el: {light: 2, ink: 0}, gold: 352, exp: 359, drop: ['inkstone'], moves: [{name: 'Smear', power: 1, target: 'hero', reach: 'S', status: 'blind'}], rune: null, ai: 'pack', role: 'swarm', home: ['voidland'], name: 'Ink Blot'},
    greytile: {lv: 25, hp: 364, atk: 38, def: 30, aim: 17, dodge: 6, will: 16, spd: 8, row: 'front', reach: 'S', el: {ink: 1.5, light: 1.5}, gold: 381, exp: 388, drop: ['inkstone', 'runeshard'], moves: [{name: 'Fall', power: 1.2, target: 'hero'}, {name: 'Grey Out', power: 0, target: 'self', reach: 'S', status: 'guard'}], rune: null, ai: 'guard', role: 'tank', home: ['voidland'], name: 'Grey Tile'},
    speckswarm: {lv: 25, hp: 157, atk: 36, def: 13, aim: 17, dodge: 9, will: 16, spd: 12, row: 'back', reach: 'M', el: {wind: 2}, gold: 381, exp: 388, drop: ['inkstone'], moves: [{name: 'Peck', power: 0.8, target: 'all', reach: 'M'}], rune: null, ai: 'hitlow', role: 'swarm', home: ['voidland'], name: 'Speck Swarm'},
    grainhound: {lv: 26, hp: 232, atk: 44, def: 15, aim: 17, dodge: 19, will: 17, spd: 16, row: 'front', reach: 'S', el: {light: 1.5}, gold: 412, exp: 418, drop: ['inkstone', 'salve'], moves: [{name: 'Gnaw', power: 1.1, target: 'hero'}, {name: 'Dot Howl', power: 0, target: 'allies', reach: 'S', status: 'atkUp'}], rune: null, ai: 'pack', role: 'fast', home: ['voidland'], name: 'Grain Hound'},
    corve: {lv: 26, hp: 3229, atk: 103, def: 25, aim: 17, dodge: 10, will: 17, spd: 12, row: 'back', reach: 'L', el: {light: 2, ink: 0}, gold: 4120, exp: 5016, drop: ['inkstone', 'runeshard'], moves: [{name: 'Ink Lance', power: 1.4, target: 'hero', reach: 'L'}, {name: 'Grey Rain', power: 0.7, target: 'all', reach: 'L', status: 'blind'}], rune: {kind: 'clasp', boss: true, rune: 'voidknot', breakBy: ['lamp', 'inkmoon'], text: 'Void Knot: Corve turns to grey tiles (no damage) every other round. Lamp or Tide Ink pins him in colour.'}, ai: 'boss', role: 'boss', home: ['d_voidedge'], name: 'Corve'}
  });
  RPG.k24Add('bosses', {
    corve: {foe: 'corve', group: 'd_voidedge_boss', chapter: 'void', lvAt: 26, target: [0.6, 0.8], kind: 'end', phases: [{at: 1, moves: [{name: 'Ink Lance', power: 1.4, target: 'hero', reach: 'L'}, {name: 'Grey Rain', power: 0.7, target: 'all', reach: 'L', status: 'blind'}]}, {at: 0.5, moves: [{name: 'Void Ring', power: 1, target: 'all', reach: 'L'}, {name: 'Ink Lance', power: 1.6, target: 'hero', reach: 'L'}], text: 'Corve: \'Odrec is long gone. Stay in the grey with me.\'', adds: ['greytile']}], adds: ['inkblot', 'speckswarm']}
  });
  RPG.k24Add('drops', {
    inkblot: [{id: 'inkstone', pct: 30}],
    greytile: [{id: 'inkstone', pct: 25}, {id: 'runeshard', pct: 10}],
    speckswarm: [{id: 'inkstone', pct: 20}],
    grainhound: [{id: 'inkstone', pct: 30}, {id: 'salve', pct: 10}],
    corve: [{id: 'inkstone', pct: 100, n: 1}, {id: 'runeshard', pct: 100, n: 1}]
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
