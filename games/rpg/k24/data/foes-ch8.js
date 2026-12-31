// Pip Knights24 ch8 foes and bosses (K5). First pass from the K5 curve (build/K5-HANDOVER.md); KI tunes.
// foes[id]: CONTRACT sec 4 shape + ai (tag), role, home (place ids K4 can use), name. moves.target: hero | row | all | self | allies.
// rune: null | { kind: 'clasp', breakBy, text } (a Clasp soldier is "freed" when it breaks). drops[id]: [{ id, pct }], stated %, shown on the loot card.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('foes', {
    ironhound: {lv: 36, hp: 247, atk: 51, def: 21, aim: 22, dodge: 24, will: 23, spd: 20, row: 'front', reach: 'S', el: {water: 1.5, fire: 1.5}, gold: 913, exp: 773, drop: ['cragsteel', 'iron'], moves: [{name: 'Rend', power: 1.1, target: 'hero'}, {name: 'Lunge', power: 1.2, target: 'hero', reach: 'M'}], rune: null, ai: 'pack', role: 'fast', home: ['northroad', 'cragpass'], name: 'Iron Hound'},
    crageagle: {lv: 37, hp: 252, atk: 52, def: 22, aim: 23, dodge: 25, will: 23, spd: 20, row: 'back', reach: 'L', el: {earth: 1.5, wind: 0.5}, gold: 964, exp: 814, drop: ['gullfeather', 'downfeather'], moves: [{name: 'Talon', power: 1.1, target: 'hero', reach: 'L'}, {name: 'Gale Wing', power: 0.6, target: 'all', reach: 'L'}], rune: null, ai: 'hitlow', role: 'fast', home: ['cragpass'], name: 'Crag Eagle'},
    claspwarden: {lv: 38, hp: 315, atk: 56, def: 28, aim: 23, dodge: 13, will: 24, spd: 15, row: 'front', reach: 'M', el: {light: 1.5}, gold: 1017, exp: 856, drop: ['claspiron', 'cragsteel'], moves: [{name: 'Chain Whip', power: 1, target: 'hero', reach: 'M'}, {name: 'Bind Lash', power: 0.6, target: 'hero', reach: 'M', status: 'bind'}], rune: {kind: 'clasp', breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune: break it with Lamp, Two Banners or Full Bloom to free this soldier.'}, ai: 'front', role: 'norm', home: ['northroad', 'cragpass'], name: 'Clasp Warden'},
    ironwolves: {lv: 36, hp: 2884, atk: 76, def: 34, aim: 22, dodge: 12, will: 23, spd: 14, row: 'front', reach: 'S', el: {water: 1.5, fire: 1.5}, gold: 9130, exp: 9276, drop: ['cragsteel', 'ironband'], moves: [{name: 'Iron Fang', power: 1.3, target: 'hero'}, {name: 'Run Down', power: 0.8, target: 'row'}], rune: null, ai: 'boss', role: 'boss', home: ['northroad'], name: 'Iron Wolves'},
    chainbell: {lv: 39, hp: 3616, atk: 86, def: 45, aim: 24, dodge: 13, will: 24, spd: 15, row: 'back', reach: 'L', el: {earth: 1.5, light: 1.5}, gold: 10710, exp: 10788, drop: ['cragsteel', 'oakheart', 'crownhelm'], moves: [{name: 'Toll', power: 0.8, target: 'all', reach: 'L', status: 'daze'}, {name: 'Chain Swing', power: 1.3, target: 'row', reach: 'M'}], rune: {kind: 'clasp', boss: true, breakBy: ['bellchainl', 'bellchainr', 'twobanners'], text: 'The bell rings while both chains stand: every 3rd round all heroes are Dazed. Break a chain to stop it.'}, ai: 'boss', role: 'boss', home: ['d_cragcaves'], name: 'Chain Bell'},
    bellchainl: {lv: 38, hp: 630, atk: 56, def: 36, aim: 23, dodge: 13, will: 24, spd: 15, row: 'front', reach: 'M', el: {earth: 1.5}, gold: 10170, exp: 10272, drop: ['claspiron'], moves: [{name: 'Lash', power: 1, target: 'hero', reach: 'M'}], rune: null, ai: 'guard', role: 'boss', home: ['d_cragcaves'], name: 'Left Chain'},
    bellchainr: {lv: 38, hp: 630, atk: 56, def: 36, aim: 23, dodge: 13, will: 24, spd: 15, row: 'front', reach: 'M', el: {earth: 1.5}, gold: 10170, exp: 10272, drop: ['claspiron'], moves: [{name: 'Lash', power: 1, target: 'hero', reach: 'M'}], rune: null, ai: 'guard', role: 'boss', home: ['d_cragcaves'], name: 'Right Chain'}
  });
  RPG.k24Add('bosses', {
    ironwolves: {foe: 'ironwolves', group: 'northroad_boss', chapter: 'ch8', lvAt: 36, target: [0.6, 0.8], kind: 'mid', phases: [{at: 1, moves: [{name: 'Iron Fang', power: 1.3, target: 'hero'}, {name: 'Run Down', power: 0.8, target: 'row'}]}, {at: 0.5, moves: [{name: 'Iron Fang', power: 1.5, target: 'hero'}, {name: 'Pack Rush', power: 0.9, target: 'all', reach: 'S'}], text: 'The lead wolf howls. Its pack closes in.'}], adds: ['ironhound', 'ironhound']},
    chainbell: {foe: 'chainbell', group: 'd_cragcaves_boss', chapter: 'ch8', lvAt: 39, target: [0.6, 0.8], kind: 'end', phases: [{at: 1, moves: [{name: 'Toll', power: 0.8, target: 'all', reach: 'L', status: 'daze'}, {name: 'Chain Swing', power: 1.3, target: 'row', reach: 'M'}]}, {at: 0.5, moves: [{name: 'Deep Toll', power: 1.1, target: 'all', reach: 'L'}, {name: 'Chain Swing', power: 1.5, target: 'row', reach: 'M'}], text: 'The bell cracks and rings out of tune.'}], adds: ['bellchainl', 'bellchainr']}
  });
  RPG.k24Add('drops', {
    ironhound: [{id: 'cragsteel', pct: 25}, {id: 'iron', pct: 40}],
    crageagle: [{id: 'gullfeather', pct: 35}, {id: 'downfeather', pct: 8}],
    claspwarden: [{id: 'claspiron', pct: 40}, {id: 'cragsteel', pct: 20}],
    ironwolves: [{id: 'cragsteel', pct: 100, n: 2}, {id: 'ironband', pct: 100, n: 1}],
    chainbell: [{id: 'cragsteel', pct: 100, n: 1}, {id: 'oakheart', pct: 100, n: 1}, {id: 'crownhelm', pct: 100, n: 1}],
    bellchainl: [{id: 'claspiron', pct: 100, n: 1}],
    bellchainr: [{id: 'claspiron', pct: 100, n: 1}]
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
