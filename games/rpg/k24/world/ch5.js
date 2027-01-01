// Pip Knights24 ch5 world (K4): Tallowmarket (A: docks, stables, guild hall, square; the Under-Market dungeon and
// Capt. Sedge at the docks) and the Gull Rocks (A, reached on the paper map only by Mags's boat). By night (real clock)
// the thieves' alley opens a night market; Rook's late path waits there if he was missed in ch2.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG, G = RPG.k24Group;

  RPG.k24Add('boards', {
    b_tallowmarket: { style: 'A', shape: 'grid', shape: 'grid', shape: 'grid', shape: 'grid', dir: 'up', place: 'tallowmarket', chapter: 'ch5', name: 'Tallowmarket', start: 'landgate', end: 'docks', boss: 'docks', travel: 'square',
      nightLook: 'lamps',
      stops: {
        landgate: { x: 50, y: 97, kind: 'edge', name: 'Land Map', to: { board: 'b_landmap', stop: 'tallow' } },
        square: { x: 50, y: 80, kind: 'town', name: 'Market Square' },
        stables: { x: 18, y: 76, kind: 'npc', name: 'Stables', seat: 'ned', job: 'ned' },
        guild: { x: 82, y: 76, kind: 'town', name: 'Guild Hall', seat: 'rosamund', people: 'pedlar' },
        // KI: Ned's job (K3 j_horses): three runaway horses, one per lane (Harbour Road is not built in the preview)
        horse1: { x: 10, y: 94, kind: 'job', name: 'Runaway Horse', job: 'ned', sets: 'c5_horse1' },
        horse2: { x: 90, y: 94, kind: 'job', name: 'Runaway Horse', job: 'ned', sets: 'c5_horse2' },
        horse3: { x: 90, y: 60, kind: 'job', name: 'Runaway Horse', job: 'ned', sets: 'c5_horse3' },
        lane1: { x: 31, y: 64, kind: 'fight', name: 'Tallow Lane', group: 'tallowmarket_g1', nightGroup: 'tallowmarket_gn1' },
        lane2: { x: 66, y: 64, kind: 'fight', name: 'Candle Row', group: 'tallowmarket_g2' },
        alley: { x: 10, y: 48, kind: 'npc', name: "Thieves' Alley", seat: 'rook', when: [{ flag: 'c5_docks' }, { noSeat: 'rook' }], duel: 'du_rook' },
        nightmarket: { x: 8, y: 20, kind: 'shop', name: 'Night Market', night: true, shop: 'nightmarket', rumour: 'Only open after dark.' },
        sewer: { x: 50, y: 48, kind: 'dungeon', name: 'Under-Market', dungeon: 'd_undermarket', main: true },
        grate: { x: 88, y: 48, kind: 'chest', name: 'Locked Grate', loot: { items: ['smokebomb', 'tonic'], gold: 240 } },
        gunline: { x: 69, y: 28, kind: 'fight', name: 'Gun Line', group: 'tallowmarket_g3' },
        army: { x: 31, y: 28, kind: 'army', name: 'Market Gate', battle: 'ab_marketgate' },
        docks: { x: 50, y: 8, kind: 'boss', name: 'The Docks', group: 'b_tallowmarket_boss', duel: 'du_sedge', seat: 'mags', sets: ['c5_docks', 'c5_done'], main: true }
      },
      edges: [['landgate', 'square'], ['stables', 'horse1'], ['guild', 'horse2'], ['lane2', 'horse3'], ['square', 'stables'], ['square', 'guild'], ['square', 'lane1'], ['square', 'lane2'], ['stables', 'lane1'],
        ['guild', 'lane2'], ['lane1', 'alley'], ['alley', 'nightmarket'], ['lane1', 'nightmarket', { night: true }], ['lane1', 'sewer'], ['lane2', 'sewer'],
        ['lane2', 'grate', { need: { hero: 'rook', hint: 'Rook can pick this.', who: 'rook' } }],
        ['sewer', 'gunline', { need: { flag: 'c5_golem', hint: 'The Under-Market is the only way past the gun line.', who: 'aled' } }],
        ['sewer', 'army', { need: { flag: 'c5_golem', hint: 'The Under-Market is the only way past the gun line.', who: 'aled' } }],
        ['gunline', 'docks'], ['army', 'docks']],
      looks: [['c5_docks', 'docks_free'], ['c5_done', 'free']] },

    // Gull Rocks: a C trip by boat. Saffi's ink hut (after the mines); the Mapmaker's rune shows the way to Seal Skerry.
    b_gullrocks: { style: 'A', shape: 'islands', shape: 'islands', shape: 'islands', shape: 'islands', dir: 'wide', place: 'gullrocks', chapter: 'ch5', name: 'Gull Rocks', start: 'landing', end: 'landing', optional: true, travel: 'landing',
      stops: {
        landing: { x: 50, y: 92, kind: 'edge', name: 'Boat', to: { board: 'b_landmap', stop: 'gull' } },
        rocks1: { x: 16, y: 66, kind: 'fight', name: 'Gull Nests', group: 'gullrocks_g1' },
        pools: { x: 84, y: 70, kind: 'chest', name: 'Rock Pools', loot: { mats: { gullfeather: 3 }, items: ['eyewash'] } },
        rocks2: { x: 50, y: 44, kind: 'fight', name: 'Wreck Ridge', group: 'gullrocks_g2' },
        inkhut: { x: 14, y: 14, kind: 'npc', name: 'Ink Hut', seat: 'saffi', when: 'c6_mines' },
        skerry: { x: 86, y: 10, kind: 'edge', name: 'Seal Skerry', hidden: true, to: { board: 'b_landmap', stop: 'skerry' } }
      },
      edges: [['landing', 'rocks1'], ['landing', 'pools'], ['rocks1', 'rocks2'], ['pools', 'rocks2'], ['rocks2', 'inkhut'], ['rocks2', 'skerry', { hidden: true }]],
      looks: [] }
  });

  RPG.k24Add('groups', {
    tallowmarket_g1: G(['dockthug', 'dockthug'], ['claspbow']),
    tallowmarket_g2: G(['claspspear', 'dockthug'], ['claspgunner']),
    tallowmarket_g3: G(['claspspear', 'claspspear'], ['claspgunner', 'claspgunner']),
    tallowmarket_gn1: G(['dockthug', 'dockthug', 'dockthug']),   // night only: the night watch is out
    b_tallowmarket_boss: G(['sedgegun'], ['claspgunner', 'claspgunner'], 'sedgegun'),
    gullrocks_g1: G(['crageagle', 'crageagle']),
    gullrocks_g2: G(['dockthug', 'crageagle'], ['crageagle'])
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
