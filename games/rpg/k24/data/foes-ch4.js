// Pip Knights24 ch4 foes and bosses (K5). First pass from the K5 curve (build/K5-HANDOVER.md); KI tunes.
// foes[id]: CONTRACT sec 4 shape + ai (tag), role, home (place ids K4 can use), name. moves.target: hero | row | all | self | allies.
// rune: null | { kind: 'clasp', breakBy, text } (a Clasp soldier is "freed" when it breaks). drops[id]: [{ id, pct }], stated %, shown on the loot card.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('foes', {
    millwolf: {lv: 16, hp: 132, atk: 30, def: 10, aim: 12, dodge: 14, will: 11, spd: 13, row: 'front', reach: 'S', el: {fire: 1.5}, gold: 160, exp: 168, drop: ['greyoak', 'herb'], moves: [{name: 'Bite', power: 1, target: 'hero'}, {name: 'Howl', power: 0, target: 'allies', reach: 'S', status: 'atkUp'}], rune: null, ai: 'pack', role: 'fast', home: ['milldowns'], name: 'Mill Wolf'},
    hivewasp: {lv: 17, hp: 104, atk: 25, def: 9, aim: 13, dodge: 7, will: 11, spd: 10, row: 'back', reach: 'M', el: {fire: 2, wind: 1.5}, gold: 179, exp: 188, drop: ['honeycomb', 'antidote'], moves: [{name: 'Sting', power: 0.9, target: 'hero', reach: 'M', status: 'poison'}], rune: null, ai: 'hitlow', role: 'swarm', home: ['milldowns'], name: 'Hive Wasp'},
    millhand: {lv: 18, hp: 224, atk: 44, def: 15, aim: 13, dodge: 6, will: 12, spd: 8, row: 'front', reach: 'S', el: {light: 1.5}, gold: 200, exp: 209, drop: ['claspiron', 'greyoak'], moves: [{name: 'Flail', power: 1.2, target: 'hero'}, {name: 'Grain Toss', power: 0.5, target: 'row', reach: 'M', status: 'blind'}], rune: {kind: 'clasp', breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune: break it with Lamp, Two Banners or Full Bloom to free this soldier.'}, ai: 'front', role: 'brute', home: ['millwhistle', 'milldowns'], name: 'Clasp Millhand'},
    millgrinder: {lv: 16, hp: 1685, atk: 101, def: 18, aim: 12, dodge: 7, will: 11, spd: 9, row: 'front', reach: 'S', el: {water: 1.5, earth: 1.5}, gold: 1600, exp: 2016, drop: ['greyoak', 'iron', 'gloves'], moves: [{name: 'Grind', power: 1.4, target: 'hero'}, {name: 'Chaff Storm', power: 0.6, target: 'all', reach: 'L', status: 'blind'}], rune: null, ai: 'boss', role: 'boss', home: ['millwhistle'], name: 'Mill Grinder'},
    houndpack: {lv: 19, hp: 2369, atk: 71, def: 18, aim: 14, dodge: 8, will: 12, spd: 10, row: 'front', reach: 'S', el: {fire: 1.5}, gold: 2230, exp: 2784, drop: ['honeycomb', 'greyoak', 'cape'], moves: [{name: 'Pack Bite', power: 1, target: 'hero'}, {name: 'Circle', power: 0.8, target: 'row'}], rune: null, ai: 'boss', role: 'boss', home: ['d_millrace'], name: 'Hound Pack'}
  });
  RPG.k24Add('bosses', {
    millgrinder: {foe: 'millgrinder', group: 'd_millrace_boss', chapter: 'ch4', lvAt: 16, target: [0.6, 0.8], kind: 'mid', phases: [{at: 1, moves: [{name: 'Grind', power: 1.4, target: 'hero'}, {name: 'Chaff Storm', power: 0.6, target: 'all', reach: 'L', status: 'blind'}]}, {at: 0.5, moves: [{name: 'Wheel Roll', power: 1.1, target: 'row'}, {name: 'Grind', power: 1.6, target: 'hero'}], text: 'The jammed wheel breaks loose and spins faster.'}], adds: []},
    houndpack: {foe: 'houndpack', group: 'b_milldowns_boss', chapter: 'ch4', lvAt: 19, target: [0.6, 0.8], kind: 'end', phases: [{at: 1, moves: [{name: 'Pack Bite', power: 1, target: 'hero'}, {name: 'Circle', power: 0.8, target: 'row'}]}, {at: 0.5, moves: [{name: 'Frenzy', power: 0.7, target: 'all', reach: 'S'}, {name: 'Throat Bite', power: 1.6, target: 'hero'}], text: 'Warden Hask\'s whistle: the pack goes wild.', adds: ['millwolf']}], adds: ['millwolf', 'millwolf']}
  });
  RPG.k24Add('drops', {
    millwolf: [{id: 'greyoak', pct: 20}, {id: 'herb', pct: 20}],
    hivewasp: [{id: 'honeycomb', pct: 30}, {id: 'antidote', pct: 15}],
    millhand: [{id: 'claspiron', pct: 30}, {id: 'greyoak', pct: 20}],
    millgrinder: [{id: 'greyoak', pct: 100, n: 1}, {id: 'iron', pct: 100, n: 1}, {id: 'gloves', pct: 100, n: 1}],
    houndpack: [{id: 'honeycomb', pct: 100, n: 1}, {id: 'greyoak', pct: 100, n: 1}, {id: 'cape', pct: 100, n: 1}]
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
