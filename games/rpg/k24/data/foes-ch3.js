// Pip Knights24 ch3 foes and bosses (K5). First pass from the K5 curve (build/K5-HANDOVER.md); KI tunes.
// foes[id]: CONTRACT sec 4 shape + ai (tag), role, home (place ids K4 can use), name. moves.target: hero | row | all | self | allies.
// rune: null | { kind: 'clasp', breakBy, text } (a Clasp soldier is "freed" when it breaks). drops[id]: [{ id, pct }], stated %, shown on the loot card.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('foes', {
    orebeetle: {lv: 10, hp: 141, atk: 18, def: 13, aim: 9, dodge: 3, will: 7, spd: 5, row: 'front', reach: 'S', el: {fire: 1.5, water: 1.5}, gold: 66, exp: 71, drop: ['blueore', 'iron'], moves: [{name: 'Ram', power: 1.1, target: 'hero'}, {name: 'Harden', power: 0, target: 'self', reach: 'S', status: 'guard'}], rune: null, ai: 'guard', role: 'tank', home: ['coppersteps'], name: 'Ore Beetle'},
    stepsbandit: {lv: 10, hp: 81, atk: 21, def: 6, aim: 9, dodge: 11, will: 7, spd: 11, row: 'front', reach: 'S', el: {light: 1.5}, gold: 66, exp: 71, drop: ['iron', 'smokebomb'], moves: [{name: 'Stab', power: 1, target: 'hero'}, {name: 'Pickpocket', power: 0.6, target: 'hero', reach: 'S', status: 'steal'}], rune: null, ai: 'thief', role: 'fast', home: ['coppersteps', 'fencauseway'], name: 'Steps Bandit'},
    fogdeer: {lv: 11, hp: 94, atk: 22, def: 7, aim: 10, dodge: 12, will: 8, spd: 11, row: 'front', reach: 'M', el: {fire: 1.5}, gold: 79, exp: 84, drop: ['greyoak', 'fenbread'], moves: [{name: 'Antler', power: 1, target: 'hero'}, {name: 'Bound', power: 1.2, target: 'hero', reach: 'L'}], rune: null, ai: 'hitlow', role: 'fast', home: ['foghollow'], name: 'Fog Deer'},
    claspspear: {lv: 12, hp: 122, atk: 24, def: 9, aim: 10, dodge: 6, will: 8, spd: 8, row: 'front', reach: 'M', el: {light: 1.5, wind: 1.5}, gold: 92, exp: 98, drop: ['claspiron', 'iron'], moves: [{name: 'Thrust', power: 1, target: 'hero', reach: 'M'}, {name: 'Line Pierce', power: 0.8, target: 'row', reach: 'M'}], rune: {kind: 'clasp', breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune: break it with Lamp, Two Banners or Full Bloom to free this soldier.'}, ai: 'front', role: 'norm', home: ['coppersteps', 'fencauseway'], name: 'Clasp Spear'},
    claspmage: {lv: 13, hp: 88, atk: 24, def: 7, aim: 11, dodge: 6, will: 16, spd: 8, row: 'back', reach: 'L', el: {light: 2, earth: 1.5}, gold: 107, exp: 114, drop: ['runeshard', 'tonic'], moves: [{name: 'Ember Bolt', power: 1.2, target: 'hero', reach: 'L', status: 'burn'}, {name: 'Bind Word', power: 0, target: 'hero', reach: 'L', status: 'bind'}, {name: 'Ward', power: 0, target: 'allies', reach: 'L', status: 'guard'}], rune: {kind: 'clasp', breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune: break it with Lamp, Two Banners or Full Bloom to free this soldier.'}, ai: 'caster', role: 'mage', home: ['fencauseway', 'coppersteps'], name: 'Clasp Mage'},
    brassdrone: {lv: 13, hp: 164, atk: 33, def: 11, aim: 11, dodge: 5, will: 9, spd: 7, row: 'back', reach: 'L', el: {water: 2, earth: 1.5}, gold: 107, exp: 114, drop: ['iron', 'blueore'], moves: [{name: 'Bolt', power: 1, target: 'hero', reach: 'L'}, {name: 'Steam Blast', power: 0.7, target: 'row', reach: 'L'}], rune: null, ai: 'backrow', role: 'brute', home: ['coppersteps'], name: 'Brass Drone'},
    fogstag: {lv: 12, hp: 1044, atk: 52, def: 12, aim: 10, dodge: 6, will: 8, spd: 14, row: 'front', reach: 'M', el: {fire: 1.5, light: 1.5}, gold: 920, exp: 1176, drop: ['greyoak', 'boots'], moves: [{name: 'Antler Charge', power: 1.3, target: 'row', reach: 'M'}, {name: 'Fog Step', power: 0, target: 'self', reach: 'S', status: 'dodge'}], rune: null, ai: 'boss', role: 'boss', home: ['foghollow'], name: 'Fog Stag'},
    brassram: {lv: 14, hp: 1149, atk: 54, def: 18, aim: 11, dodge: 7, will: 9, spd: 9, row: 'front', reach: 'S', el: {water: 2, earth: 1.5, fire: 0.5}, gold: 1240, exp: 1572, drop: ['blueore', 'helm'], moves: [{name: 'Ram', power: 1.5, target: 'hero'}, {name: 'Steam Vent', power: 0.7, target: 'row', reach: 'M', status: 'burn'}], rune: null, ai: 'boss', role: 'boss', home: ['d_stepsmine'], name: 'Brass Ram'}
  });
  RPG.k24Add('bosses', {
    fogstag: {foe: 'fogstag', group: 'b_foghollow_boss', chapter: 'ch3', lvAt: 12, target: [0.6, 0.8], kind: 'side', phases: [{at: 1, moves: [{name: 'Antler Charge', power: 1.3, target: 'row', reach: 'M'}, {name: 'Fog Step', power: 0, target: 'self', reach: 'S', status: 'dodge'}]}, {at: 0.5, moves: [{name: 'Mist Kick', power: 1.2, target: 'hero', reach: 'L'}, {name: 'White Out', power: 0, target: 'all', reach: 'L', status: 'blind'}], text: 'The Fog Stag vanishes into the mist.'}], adds: []},
    brassram: {foe: 'brassram', group: 'd_stepsmine_boss', chapter: 'ch3', lvAt: 14, target: [0.6, 0.8], kind: 'end', phases: [{at: 1, moves: [{name: 'Ram', power: 1.5, target: 'hero'}, {name: 'Steam Vent', power: 0.7, target: 'row', reach: 'M', status: 'burn'}]}, {at: 0.5, moves: [{name: 'Full Charge', power: 1.2, target: 'row'}, {name: 'Boiler Burst', power: 0.9, target: 'all', reach: 'M', status: 'burn'}], text: 'The Brass Ram backs up for a charge. Its crew steps forward.'}], adds: ['claspspear', 'claspmage']}
  });
  RPG.k24Add('drops', {
    orebeetle: [{id: 'blueore', pct: 35}, {id: 'iron', pct: 30}],
    stepsbandit: [{id: 'iron', pct: 30}, {id: 'smokebomb', pct: 12}],
    fogdeer: [{id: 'greyoak', pct: 20}, {id: 'fenbread', pct: 15}],
    claspspear: [{id: 'claspiron', pct: 25}, {id: 'iron', pct: 35}],
    claspmage: [{id: 'runeshard', pct: 10}, {id: 'tonic', pct: 8}],
    brassdrone: [{id: 'iron', pct: 40}, {id: 'blueore', pct: 15}],
    fogstag: [{id: 'greyoak', pct: 100, n: 1}, {id: 'boots', pct: 100, n: 1}],
    brassram: [{id: 'blueore', pct: 100, n: 2}, {id: 'helm', pct: 100, n: 1}]
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
