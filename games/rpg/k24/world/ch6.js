// Pip Knights24 ch6 world (K4): Mine Road (B strip). The Clasp guard zone is a war front: after the mines are cleared
// it turns into a miners' zone with a camp and a shop. Main path: the Bind Mines (dungeon, Rune Smelter) and the Clasp
// Foreman in the yard (end). Anselm stays with the sick miners; Horne's duel; Nell is found at the mine mouth.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG, G = RPG.k24Group;

  RPG.k24Add('boards', {
    b_mineroad: { style: 'B', shape: 'ladder', shape: 'ladder', shape: 'ladder', shape: 'ladder', dir: 'side', place: 'mineroad', chapter: 'ch6', name: 'Mine Road', start: 'roadfoot', end: 'landroad', boss: 'foreman', travel: 'roadfoot',
      front: [['c6_mines', 11]],
      zones: [{ id: 'road', name: 'Cart Road', groups: ['mineroad_g1'], drops: ['iron'] },
        { id: 'guard', name: 'Clasp Guard', groups: ['mineroad_g2', 'mineroad_g3'], drops: ['claspiron', 'runeshard'], only: 'Rune Shards: only from the guard zone.' }],
      stops: {
        roadfoot: { x: 3, y: 50, zone: 'road', kind: 'camp', name: 'Road Foot' },
        carts: { x: 16, y: 24, zone: 'road', kind: 'fight', name: 'Ore Carts', group: 'mineroad_g1' },
        escort: { x: 22, y: 76, zone: 'road', kind: 'army', name: 'Escort Road', battle: 'ab_mineroad' },
        guard1: { x: 36, y: 24, zone: 'guard', kind: 'fight', name: 'Guard Post', group: 'mineroad_g2', clasp: { kind: 'camp', name: "Miners' Camp", group: null } },
        horne: { x: 42, y: 80, zone: 'guard', kind: 'event', name: 'Spear Gate', seat: 'horne', duel: 'du_horne' },
        guard2: { x: 58, y: 24, zone: 'guard', kind: 'fight', name: 'Chain Store', group: 'mineroad_g3', clasp: { kind: 'shop', name: "Miners' Shop", group: null, shop: 'miners' } },
        minemouth: { x: 62, y: 72, zone: 'guard', kind: 'dungeon', name: 'Bind Mines', dungeon: 'd_bindmines', seat: 'nell', main: true },
        chainwalk: { x: 76, y: 8, zone: 'guard', kind: 'event', name: 'Chain Walk', duel: 'du_linnet2', when: 'c6_mines', main: true },
        sickcamp: { x: 76, y: 94, zone: 'guard', kind: 'npc', name: 'Sick Camp', seat: 'anselm', when: 'c6_mines' },
        foreman: { x: 82, y: 34, zone: 'guard', kind: 'boss', name: 'Smelter Yard', group: 'b_mineroad_boss', sets: 'c6_done', main: true },
        landroad: { x: 97, y: 50, zone: 'guard', kind: 'edge', name: 'Land Map', to: { board: 'b_landmap', stop: 'mines' } },
        back: { x: 3, y: 88, zone: 'road', kind: 'edge', name: 'Land Map', to: { board: 'b_landmap', stop: 'mines' } }
      },
      edges: [['roadfoot', 'back'], ['roadfoot', 'carts'], ['roadfoot', 'escort'], ['carts', 'guard1'], ['escort', 'guard1'], ['escort', 'horne'],
        ['guard1', 'guard2'], ['guard1', 'minemouth'], ['horne', 'minemouth'], ['guard2', 'minemouth'], ['minemouth', 'sickcamp'], ['guard2', 'chainwalk'], ['chainwalk', 'foreman'],
        ['minemouth', 'foreman', { need: { flag: 'c6_mines', hint: 'The Foreman waits for the Smelter. Clear the mines.', who: 'aled' } }],
        ['foreman', 'landroad']],
      looks: [['c6_mines', 'miners'], ['c6_done', 'free']] }
  });

  RPG.k24Add('groups', {
    mineroad_g1: G(['minebound', 'minebound'], ['claspbow']),
    mineroad_g2: G(['claspspear', 'minebound'], ['claspmage', 'claspgunner']),
    mineroad_g3: G(['claspknight', 'minebound', 'minebound'], ['claspmage']),
    b_mineroad_boss: G(['claspforeman', 'minebound'], ['smeltimp'], 'claspforeman')
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
