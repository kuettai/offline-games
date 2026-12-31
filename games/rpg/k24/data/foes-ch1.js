// Pip Knights24 ch1 foes and bosses (K5). First pass from the K5 curve (build/K5-HANDOVER.md); KI tunes.
// foes[id]: CONTRACT sec 4 shape + ai (tag), role, home (place ids K4 can use), name. moves.target: hero | row | all | self | allies.
// rune: null | { kind: 'clasp', breakBy, text } (a Clasp soldier is "freed" when it breaks). drops[id]: [{ id, pct }], stated %, shown on the loot card.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('foes', {
    reedrat: {lv: 1, hp: 17, atk: 7, def: 1, aim: 5, dodge: 3, will: 2, spd: 6, row: 'front', reach: 'S', el: {fire: 1.5}, gold: 7, exp: 4, drop: ['fenwood', 'herb'], moves: [{name: 'Bite', power: 1, target: 'hero'}], rune: null, ai: 'pack', role: 'swarm', home: ['lowferry', 'fenedge'], name: 'Reed Rat'},
    mudtoad: {lv: 2, hp: 48, atk: 8, def: 3, aim: 5, dodge: 2, will: 2, spd: 4, row: 'front', reach: 'S', el: {wind: 1.5, earth: 0.5}, gold: 8, exp: 6, drop: ['fenwood', 'fenbread'], moves: [{name: 'Tongue Lash', power: 1, target: 'hero'}, {name: 'Mud Spit', power: 0.8, target: 'row', reach: 'M'}], rune: null, ai: 'guard', role: 'tank', home: ['fenedge'], name: 'Mud Toad'},
    fenEel: {lv: 3, hp: 29, atk: 10, def: 2, aim: 6, dodge: 8, will: 3, spd: 8, row: 'front', reach: 'M', el: {earth: 1.5, water: 0}, gold: 11, exp: 10, drop: ['wyrmscale', 'fenwood'], moves: [{name: 'Snap', power: 1, target: 'hero'}, {name: 'Coil', power: 1.3, target: 'hero'}], rune: null, ai: 'hitlow', role: 'fast', home: ['fenedge'], name: 'Fen Eel'},
    claspfoot: {lv: 3, hp: 36, atk: 10, def: 3, aim: 6, dodge: 4, will: 3, spd: 6, row: 'front', reach: 'S', el: {light: 1.5}, gold: 11, exp: 10, drop: ['iron', 'herb'], moves: [{name: 'Cut', power: 1, target: 'hero'}, {name: 'Shield Bash', power: 0.8, target: 'hero', reach: 'S', status: 'daze'}], rune: {kind: 'clasp', breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune: break it with Lamp, Two Banners or Full Bloom to free this soldier.'}, ai: 'front', role: 'norm', home: ['lowferry', 'fenedge'], name: 'Clasp Footman'},
    claspbow: {lv: 4, hp: 35, atk: 13, def: 3, aim: 6, dodge: 5, will: 3, spd: 7, row: 'back', reach: 'L', el: {wind: 1.5, light: 1.5}, gold: 16, exp: 15, drop: ['iron', 'fenwood'], moves: [{name: 'Shoot', power: 1, target: 'hero', reach: 'L'}, {name: 'Pin Shot', power: 0.7, target: 'hero', reach: 'L', status: 'bind'}], rune: {kind: 'clasp', breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune: break it with Lamp, Two Banners or Full Bloom to free this soldier.'}, ai: 'backrow', role: 'archer', home: ['lowferry', 'fenedge'], name: 'Clasp Bowman'},
    bogwarden: {lv: 5, hp: 164, atk: 26, def: 7, aim: 7, dodge: 4, will: 4, spd: 6, row: 'front', reach: 'S', el: {light: 1.5, wind: 1.5}, gold: 210, exp: 252, drop: ['fenwood', 'iron', 'cap'], moves: [{name: 'Mud Maul', power: 1.2, target: 'hero'}, {name: 'Plate Up', power: 0, target: 'self', reach: 'S', status: 'guard'}], rune: {kind: 'clasp', boss: true, breakBy: ['lamp', 'twobanners', 'heartwood'], text: 'Clasp rune in the mud plate: Lamp breaks it for 2 rounds (DEF -50%).'}, ai: 'boss', role: 'boss', home: ['d_reedden'], name: 'Bog Warden'}
  });
  RPG.k24Add('bosses', {
    bogwarden: {foe: 'bogwarden', group: 'd_reedden_boss', chapter: 'ch1', lvAt: 5, target: [0.6, 0.8], kind: 'end', phases: [{at: 1, moves: [{name: 'Mud Maul', power: 1.2, target: 'hero'}, {name: 'Plate Up', power: 0, target: 'self', reach: 'S', status: 'guard'}]}, {at: 0.5, moves: [{name: 'Mud Maul', power: 1.2, target: 'hero'}, {name: 'Bog Wave', power: 0.7, target: 'row', reach: 'M'}], text: 'The Bog Warden sinks into the mud and calls the rats.', adds: ['reedrat', 'reedrat']}], adds: ['reedrat']}
  });
  RPG.k24Add('drops', {
    reedrat: [{id: 'fenwood', pct: 30}, {id: 'herb', pct: 15}],
    mudtoad: [{id: 'fenwood', pct: 25}, {id: 'fenbread', pct: 10}],
    fenEel: [{id: 'wyrmscale', pct: 8}, {id: 'fenwood', pct: 20}],
    claspfoot: [{id: 'iron', pct: 35}, {id: 'herb', pct: 15}],
    claspbow: [{id: 'iron', pct: 25}, {id: 'fenwood', pct: 20}],
    bogwarden: [{id: 'fenwood', pct: 100, n: 1}, {id: 'iron', pct: 100, n: 1}, {id: 'cap', pct: 100, n: 1}]
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
