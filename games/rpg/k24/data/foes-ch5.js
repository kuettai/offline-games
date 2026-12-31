// Pip Knights24 ch5 foes and bosses (K5). First pass from the K5 curve (build/K5-HANDOVER.md); KI tunes.
// foes[id]: CONTRACT sec 4 shape + ai (tag), role, home (place ids K4 can use), name. moves.target: hero | row | all | self | allies.
// rune: null | { kind: 'clasp', breakBy, text } (a Clasp soldier is "freed" when it breaks). drops[id]: [{ id, pct }], stated %, shown on the loot card.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('foes', {
    dockthug: {lv: 21, hp: 284, atk: 47, def: 18, aim: 15, dodge: 7, will: 14, spd: 8, row: 'front', reach: 'S', el: {light: 1.5}, gold: 271, exp: 279, drop: ['iron', 'gullfeather'], moves: [{name: 'Cudgel', power: 1.2, target: 'hero'}, {name: 'Shove', power: 0.8, target: 'hero', reach: 'S', status: 'daze'}], rune: null, ai: 'front', role: 'brute', home: ['tallowmarket', 'harbourroad'], name: 'Dock Thug'},
    claspgunner: {lv: 22, hp: 182, atk: 40, def: 13, aim: 15, dodge: 10, will: 14, spd: 12, row: 'back', reach: 'L', el: {water: 2, wind: 1.5}, gold: 296, exp: 305, drop: ['claspiron', 'salve'], moves: [{name: 'Fire Shot', power: 1.2, target: 'hero', reach: 'L', status: 'burn'}, {name: 'Volley', power: 0.7, target: 'row', reach: 'L'}], rune: {kind: 'clasp', breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune: break it with Lamp, Two Banners or Full Bloom to free this soldier.'}, ai: 'backrow', role: 'archer', home: ['tallowmarket', 'harbourroad'], name: 'Clasp Gunner'},
    gullraider: {lv: 23, hp: 185, atk: 39, def: 14, aim: 16, dodge: 18, will: 15, spd: 15, row: 'back', reach: 'L', el: {earth: 1.5, wind: 0.5}, gold: 323, exp: 332, drop: ['gullfeather'], moves: [{name: 'Dive', power: 1.1, target: 'hero', reach: 'L'}, {name: 'Snatch', power: 0.6, target: 'hero', reach: 'L', status: 'steal'}], rune: null, ai: 'hitlow', role: 'fast', home: ['gullrocks', 'harbourroad'], name: 'Gull Raider'},
    tallowgolem: {lv: 21, hp: 2434, atk: 81, def: 22, aim: 15, dodge: 8, will: 14, spd: 10, row: 'front', reach: 'S', el: {fire: 2, water: 0.5}, gold: 2710, exp: 3348, drop: ['honeycomb', 'gullfeather', 'ring'], moves: [{name: 'Wax Fist', power: 1.4, target: 'hero'}, {name: 'Wax Glue', power: 0, target: 'hero', reach: 'M', status: 'bind'}], rune: null, ai: 'boss', role: 'boss', home: ['tallowmarket'], name: 'Tallow Golem'},
    sedgegun: {lv: 24, hp: 2220, atk: 74, def: 23, aim: 16, dodge: 9, will: 15, spd: 11, row: 'back', reach: 'L', el: {water: 1.5, wind: 1.5}, gold: 3520, exp: 4308, drop: ['claspiron', 'gullfeather', 'kite'], moves: [{name: 'Aimed Shot', power: 1.5, target: 'hero', reach: 'L'}, {name: 'Crew Volley', power: 0.8, target: 'row', reach: 'L'}], rune: {kind: 'clasp', boss: true, breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune on her gun: freed, not beaten, if Mags is in the party.'}, ai: 'boss', role: 'boss', home: ['d_undermarket'], name: 'Captain Sedge'}
  });
  RPG.k24Add('bosses', {
    tallowgolem: {foe: 'tallowgolem', group: 'd_undermarket_boss', chapter: 'ch5', lvAt: 21, target: [0.6, 0.8], kind: 'mid', phases: [{at: 1, moves: [{name: 'Wax Fist', power: 1.4, target: 'hero'}, {name: 'Wax Glue', power: 0, target: 'hero', reach: 'M', status: 'bind'}]}, {at: 0.5, moves: [{name: 'Hot Wax', power: 0.9, target: 'all', reach: 'M', status: 'burn'}, {name: 'Wax Fist', power: 1.5, target: 'hero'}], text: 'The Tallow Golem melts and spreads.'}], adds: []},
    sedgegun: {foe: 'sedgegun', group: 'b_tallowmarket_boss', chapter: 'ch5', lvAt: 24, target: [0.6, 0.8], kind: 'end', phases: [{at: 1, moves: [{name: 'Aimed Shot', power: 1.5, target: 'hero', reach: 'L'}, {name: 'Crew Volley', power: 0.8, target: 'row', reach: 'L'}]}, {at: 0.5, moves: [{name: 'Broadside', power: 1, target: 'all', reach: 'L', status: 'burn'}, {name: 'Aimed Shot', power: 1.6, target: 'hero', reach: 'L'}], text: 'Sedge orders \'All guns!\''}], adds: ['claspgunner', 'claspgunner']}
  });
  RPG.k24Add('drops', {
    dockthug: [{id: 'iron', pct: 40}, {id: 'gullfeather', pct: 15}],
    claspgunner: [{id: 'claspiron', pct: 30}, {id: 'salve', pct: 12}],
    gullraider: [{id: 'gullfeather', pct: 35}],
    tallowgolem: [{id: 'honeycomb', pct: 100, n: 1}, {id: 'gullfeather', pct: 100, n: 1}, {id: 'ring', pct: 100, n: 1}],
    sedgegun: [{id: 'claspiron', pct: 100, n: 1}, {id: 'gullfeather', pct: 100, n: 1}, {id: 'kite', pct: 100, n: 1}]
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
