// Pip Knights24 ch3 world (K4): Copper Steps (A, the passed roam/board.html), Fen Causeway (B strip and a war front
// that moves after the army battle) and Fog Hollow (A side board: Wyn's job boss, the Fog Stag).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG, G = RPG.k24Group;

  RPG.k24Add('boards', {
    // Copper Steps (roam/board.html): the broken bridge is built once Wat sits (a locked edge that says who opens it);
    // Wilda's Back Room shows at the inn after the mines; the Eyrie Ledge is a climb only Nell can make; the Rune Cairn
    // hides a secret edge the Mapmaker's rune shows. Only the upper zone's ore beetles drop Blue Ore (Ottilie's job).
    b_coppersteps: { style: 'A', shape: 'terraces', shape: 'terraces', shape: 'terraces', shape: 'terraces', dir: 'up', place: 'coppersteps', chapter: 'ch3', name: 'Copper Steps', start: 'camp', end: 'north', boss: 'minemouth', travel: 'camp',
      zones: [{ id: 'lower', name: 'Lower Steps', groups: ['coppersteps_g1', 'coppersteps_g2'], drops: ['iron'] },
        { id: 'upper', name: 'Upper Steps', groups: ['coppersteps_g3', 'coppersteps_g4'], drops: ['blueore'], only: 'Blue Ore: only the ore beetles up here.' }],
      stops: {
        camp: { x: 50, y: 90, zone: 'lower', kind: 'camp', name: 'Steps Camp' },
        smithy: { x: 16, y: 86, zone: 'lower', kind: 'town', name: 'Smithy', seat: 'ottilie', job: 'ottilie' },
        slag: { x: 84, y: 86, zone: 'lower', kind: 'fight', name: 'Slag Heap', group: 'coppersteps_g1' },
        cross: { x: 56, y: 70, zone: 'lower', kind: 'road', name: 'Crossroads' },
        inn: { x: 20, y: 70, zone: 'lower', kind: 'inn', name: 'Copper Inn', rumour: 'Some folk are only seen after dark.' },
        orecut: { x: 44, y: 54, zone: 'lower', kind: 'fight', name: 'Ore Cut', group: 'coppersteps_g2' },
        backroom: { x: 6, y: 54, zone: 'lower', kind: 'npc', name: 'Back Room', seat: 'wilda', when: 'c6_mines' },
        bridge: { x: 80, y: 54, zone: 'lower', kind: 'event', name: 'Broken Bridge', turns: [[{ seat: 'wat' }, { name: "Wat's Bridge", kind: 'road' }]] },
        eastbank: { x: 96, y: 42, zone: 'upper', kind: 'chest', name: 'East Bank', loot: { items: ['tonic', 'eyewash'], mats: { blueore: 1 } } },
        lift: { x: 46, y: 38, zone: 'upper', kind: 'fight', name: 'Rope Lift', group: 'coppersteps_g3' },
        upper: { x: 76, y: 30, zone: 'upper', kind: 'fight', name: 'Beetle Seam', group: 'coppersteps_g4' },
        eyrie: { x: 90, y: 16, zone: 'upper', kind: 'chest', name: 'Eyrie Ledge', loot: { items: ['downfeather'], mats: { blueore: 2 } } },
        cairn: { x: 14, y: 36, zone: 'upper', kind: 'shrine', name: 'Rune Cairn', loot: { runes: ['gust'] } },
        cairnvault: { x: 6, y: 12, zone: 'upper', kind: 'chest', name: 'Cairn Vault', hidden: true, loot: { runes: ['lamp'], gold: 200 } },
        minemouth: { x: 34, y: 22, zone: 'upper', kind: 'dungeon', name: 'Steps Mine', dungeon: 'd_stepsmine', main: true },
        north: { x: 58, y: 6, zone: 'upper', kind: 'edge', name: 'Fen Causeway', to: { board: 'b_fencauseway', stop: 'stepsfoot' }, main: true },
        south: { x: 94, y: 72, kind: 'edge', name: 'Land Map', to: { board: 'b_landmap', stop: 'steps' } }
      },
      edges: [['camp', 'south'], ['camp', 'smithy'], ['camp', 'slag'], ['smithy', 'cross'], ['smithy', 'inn'], ['slag', 'cross'], ['cross', 'inn'], ['cross', 'orecut'],
        ['inn', 'backroom'], ['orecut', 'bridge'], ['bridge', 'eastbank', { need: { seat: 'wat', hint: 'Wat can build this bridge.', who: 'wat' } }],
        ['orecut', 'lift'], ['bridge', 'lift'], ['eastbank', 'upper'], ['lift', 'upper'],
        ['upper', 'eyrie', { need: { hero: 'nell', hint: 'Nell can climb this.', who: 'nell' } }],
        ['lift', 'cairn'], ['cairn', 'cairnvault', { hidden: true }], ['lift', 'north'], ['upper', 'north'],
        ['lift', 'minemouth', { need: { flag: 'c3_causeway', hint: 'The Clasp build something in the mine. Win the Causeway first.', who: 'aled' } }],
        ['cairn', 'minemouth', { need: { flag: 'c3_causeway', hint: 'The Clasp build something in the mine. Win the Causeway first.', who: 'aled' } }]],
      looks: [[{ seat: 'wat' }, 'bridge'], ['c6_mines', 'lamps']] },

    // Fen Causeway: a war front (4b.2). Before the Causeway battle the Clasp camps are fights; once it is won (the front
    // passes them) they are your outpost, with a shop, a rest and a new side edge. Reedwick, the causeway hamlet, falls
    // in the siege (ch7) and stays a ruin; its people move to the Copper Inn.
    b_fencauseway: { style: 'B', shape: 'spine', shape: 'spine', shape: 'spine', shape: 'spine', dir: 'side', place: 'fencauseway', chapter: 'ch3', name: 'Fen Causeway', start: 'stepsfoot', end: 'ringroad', travel: 'ferrypost',
      front: [['c3_causeway', 11]],
      zones: [{ id: 'west', name: 'West Dyke', groups: ['fencauseway_g1'], drops: ['fenwood'] },
        { id: 'camp', name: 'Clasp Lines', groups: ['fencauseway_g2', 'fencauseway_g3'], drops: ['claspiron'], only: 'Clasp Iron: only from the Clasp lines.' }],
      stops: {
        stepsfoot: { x: 2, y: 36, zone: 'west', kind: 'edge', name: 'Copper Steps', to: { board: 'b_coppersteps', stop: 'north' } },
        dyke: { x: 16, y: 56, zone: 'west', kind: 'fight', name: 'West Dyke', group: 'fencauseway_g1' },
        ferrypost: { x: 22, y: 78, zone: 'west', kind: 'camp', name: 'Ferry Post' },
        lowdock: { x: 4, y: 96, zone: 'west', kind: 'edge', name: 'Low Ferry Dock', to: { board: 'b_lowferry', stop: 'dock' }, when: 'c3_causeway' },
        reedwick: { x: 26, y: 12, zone: 'west', kind: 'town', name: 'Reedwick', place: 'reedwick', people: 'pedlar' },
        lines1: { x: 38, y: 50, zone: 'camp', kind: 'fight', name: 'Clasp Picket', group: 'fencauseway_g2', clasp: { kind: 'camp', name: 'Our Picket', group: null } },
        lines2: { x: 52, y: 16, zone: 'camp', kind: 'fight', name: 'Clasp Store', group: 'fencauseway_g3', clasp: { kind: 'shop', name: 'Outpost Store', group: null, shop: 'outpost' } },
        banwicktent: { x: 50, y: 86, zone: 'camp', kind: 'event', name: "Banwick's Tent", duel: 'du_banwick', people: 'banwick', main: true, clasp: { kind: 'road', name: 'Empty Tent' } },
        field: { x: 64, y: 50, zone: 'camp', kind: 'army', name: 'Causeway Field', battle: 'ab_causeway', sets: 'c3_causeway', main: true },
        tents: { x: 80, y: 80, zone: 'camp', kind: 'fight', name: 'Clasp Tents', group: 'fencauseway_g2', clasp: { kind: 'inn', name: 'Outpost Tents', group: null } },
        sidepath: { x: 92, y: 97, zone: 'camp', kind: 'chest', name: 'Reed Path', when: 'c3_causeway', loot: { items: ['smokebomb'], mats: { claspiron: 2 } } },
        ringroad: { x: 97, y: 50, zone: 'camp', kind: 'edge', name: 'Ringmoot', to: { board: 'b_ringmoot', stop: 'road' }, main: true }
      },
      edges: [['stepsfoot', 'dyke'], ['stepsfoot', 'ferrypost'], ['ferrypost', 'lowdock'], ['dyke', 'reedwick'], ['dyke', 'lines1'], ['ferrypost', 'lines1'],
        ['reedwick', 'lines2'], ['lines1', 'lines2'], ['lines1', 'banwicktent'], ['banwicktent', 'field'], ['lines2', 'field'], ['field', 'tents'], ['tents', 'sidepath'],
        ['field', 'ringroad', { need: { flag: 'c3_causeway', hint: 'The Clasp hold the road. Win the Causeway battle.', who: 'aled' } }],
        ['tents', 'ringroad', { need: { flag: 'c3_causeway', hint: 'The Clasp hold the road. Win the Causeway battle.', who: 'aled' } }]],
      looks: [['c3_causeway', 'ours'], ['c7_siege', 'reedwick_burnt']] },

    // Fog Hollow: a side board off the Mist Fen (4b.2). Wyn waits at the hunters' camp; the stag walks in the fog.
    b_foghollow: { style: 'A', shape: 'ring', shape: 'ring', shape: 'ring', shape: 'ring', dir: 'up', place: 'foghollow', chapter: 'ch3', name: 'Fog Hollow', start: 'hollowmouth', end: 'stagden', optional: true, travel: 'huntcamp',
      stops: {
        hollowmouth: { x: 50, y: 92, kind: 'edge', name: 'Mist Fen', to: { board: 'b_mistfen', stop: 'hollow' } },
        huntcamp: { x: 16, y: 66, kind: 'npc', name: "Hunters' Camp", seat: 'wyn', job: 'wyn' },
        tracks1: { x: 84, y: 66, kind: 'fight', name: 'Hoof Prints', group: 'foghollow_g1' },
        mossbank: { x: 16, y: 34, kind: 'chest', name: 'Moss Bank', loot: { items: ['antidote', 'herb'] } },
        tracks2: { x: 84, y: 34, kind: 'fight', name: 'Torn Bark', group: 'foghollow_g2' },
        stagden: { x: 50, y: 8, kind: 'boss', name: 'Stag Den', group: 'b_foghollow_boss', scene: 'ch3_stag' }
      },
      edges: [['hollowmouth', 'huntcamp'], ['hollowmouth', 'tracks1'], ['huntcamp', 'mossbank'], ['tracks1', 'tracks2'], ['mossbank', 'tracks2'],
        ['tracks2', 'stagden']],
      looks: [] }
  });

  RPG.k24Add('groups', {
    coppersteps_g1: G(['orebeetle', 'orebeetle']),
    coppersteps_g2: G(['claspspear', 'orebeetle'], ['claspbow']),
    coppersteps_g3: G(['orebeetle', 'orebeetle'], ['claspmage']),
    coppersteps_g4: G(['orebeetle', 'orebeetle', 'orebeetle']),
    fencauseway_g1: G(['claspfoot', 'claspspear'], ['claspbow']),
    fencauseway_g2: G(['claspspear', 'claspspear'], ['claspmage']),
    fencauseway_g3: G(['claspfoot', 'claspspear', 'claspfoot'], ['claspbow', 'claspmage']),
    foghollow_g1: G(['fogwisp', 'mudcrab'], ['fogwisp']),
    foghollow_g2: G(['mudcrab', 'mudcrab'], ['fogwisp', 'fogwisp']),
    b_foghollow_boss: G(['fogstag'], ['fogwisp', 'fogwisp'], 'fogstag')
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
