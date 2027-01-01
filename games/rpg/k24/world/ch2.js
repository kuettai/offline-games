// Pip Knights24 ch2 world (K4): Mist Fen (B strip, 3 fog zones that clear as the seed glows) and the Ringmoot ruin
// courtyard (A; flooded until the Gate Hulk falls, then it drains: a well, the cellar, the hall, the bell stair).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG, G = RPG.k24Group;
  var FOG = 'The fog lifts only where the seed glows.';

  RPG.k24Add('boards', {
    b_mistfen: { style: 'B', shape: 'loop', shape: 'loop', shape: 'loop', shape: 'loop', dir: 'side', place: 'mistfen', chapter: 'ch2', name: 'Mist Fen', start: 'fenmouth', end: 'ruingate', travel: 'mistcamp',
      zones: [{ id: 'fog1', name: 'Reed Mist', groups: ['mistfen_g1', 'mistfen_g2'], drops: ['fenwood'] },
        { id: 'fog2', name: 'Eel Pools', groups: ['mistfen_g3', 'mistfen_g4'], drops: ['fenwood'], only: 'Only these eels give the fish Tansy needs.' },
        { id: 'fog3', name: 'Grey Mere', groups: ['mistfen_g5', 'mistfen_g6'], drops: ['wyrmscale'], only: 'Wyrm Scale drops only in the Grey Mere.' }],
      stops: {
        fenmouth: { x: 3, y: 50, zone: 'fog1', kind: 'edge', name: 'Fen Edge', to: { board: 'b_fenedge', stop: 'denmouth' } },
        mistcamp: { x: 14, y: 68, zone: 'fog1', kind: 'camp', name: 'Mist Camp' },
        f1a: { x: 12, y: 28, zone: 'fog1', kind: 'fight', name: 'Crab Flats', group: 'mistfen_g1' },
        tansycamp: { x: 24, y: 80, zone: 'fog1', kind: 'npc', name: 'Burnt Camp', seat: 'tansy', people: 'ferryfolk' },
        f1b: { x: 28, y: 30, zone: 'fog1', kind: 'fight', name: 'Wisp Reeds', group: 'mistfen_g2', sets: 'c2_fen1', scene: 'ch2_glow1' },
        tracks: { x: 36, y: 6, zone: 'fog1', kind: 'chest', name: 'Hidden Tracks', loot: { items: ['downfeather'], gold: 60 } },
        hollow: { x: 20, y: 6, zone: 'fog1', kind: 'edge', name: 'Fog Hollow', to: { board: 'b_foghollow', stop: 'hollowmouth' }, when: 'c2_done' },
        sunkchapel: { x: 8, y: 97, zone: 'fog1', kind: 'shrine', name: 'Sunk Chapel', hidden: true, loot: { runes: ['brook'] } },
        fish1: { x: 42, y: 86, zone: 'fog2', kind: 'job', name: 'Fish Spot', job: 'tansy', sets: 'c2_fish1', loot: { items: ['fenbread'] } },
        f2a: { x: 46, y: 26, zone: 'fog2', kind: 'fight', name: 'Eel Pools', group: 'mistfen_g3' },
        fish2: { x: 56, y: 90, zone: 'fog2', kind: 'job', name: 'Fish Spot', job: 'tansy', sets: 'c2_fish2', loot: { items: ['fenbread'] } },
        rookden: { x: 56, y: 4, zone: 'fog2', kind: 'event', name: "Thief's Rest", seat: 'rook', duel: 'du_rook' },
        f2b: { x: 66, y: 28, zone: 'fog2', kind: 'fight', name: 'Sunk Pier', group: 'mistfen_g4', sets: 'c2_fen2', scene: 'ch2_glow2' },
        fish3: { x: 70, y: 84, zone: 'fog2', kind: 'job', name: 'Fish Spot', job: 'tansy', sets: 'c2_fish3', loot: { items: ['fenbread'] } },
        f3a: { x: 76, y: 34, zone: 'fog3', kind: 'fight', name: 'Grey Mere', group: 'mistfen_g5' },
        mere: { x: 86, y: 72, zone: 'fog3', kind: 'boss', name: 'Mere Heart', group: 'b_mistfen_boss', scene: 'ch2_wyrm', sets: 'c2_fen3' },
        f3b: { x: 88, y: 20, zone: 'fog3', kind: 'fight', name: 'Drowned Road', group: 'mistfen_g6' },
        ruingate: { x: 97, y: 52, zone: 'fog3', kind: 'edge', name: 'Ringmoot', to: { board: 'b_ringmoot', stop: 'gatehouse' }, main: true }
      },
      edges: [['fenmouth', 'mistcamp'], ['fenmouth', 'f1a'], ['mistcamp', 'tansycamp'], ['tansycamp', 'sunkchapel', { hidden: true }], ['f1a', 'f1b'], ['tansycamp', 'f1b'],
        ['f1b', 'tracks', { need: { hero: 'wyn', hint: 'Wyn sees tracks here.', who: 'wyn' } }], ['f1b', 'hollow'],
        ['f1b', 'f2a', { need: { flag: 'c2_fen1', hint: FOG, who: 'aled' } }], ['tansycamp', 'fish1', { need: { flag: 'c2_fen1', hint: FOG, who: 'aled' } }],
        ['fish1', 'f2a'], ['f2a', 'fish2'], ['f2a', 'rookden'], ['f2a', 'f2b'], ['fish2', 'fish3'], ['f2b', 'fish3'],
        ['f2b', 'f3a', { need: { flag: 'c2_fen2', hint: FOG, who: 'aled' } }],
        ['f3a', 'mere'], ['f3a', 'f3b'], ['f3b', 'ruingate', { need: { flag: 'c2_fen3', hint: 'The Mire Wyrm still guards the road.', who: 'aled' } }],
        ['mere', 'ruingate', { need: { flag: 'c2_fen3', hint: 'The Mire Wyrm still guards the road.', who: 'aled' } }]],
      looks: [['c2_fen1', 'fog2'], ['c2_fen2', 'fog3'], ['c2_fen3', 'clear']] },

    // Ringmoot courtyard: a board that changes after an event (4b.2). Before the Gate Hulk: water, the gatehouse and the
    // drowned arch. After (c2_gate): it drains; well, cellar chest (the bell tongue, Clem's item), the hall (castle) and
    // the bell stair (Clem's seat) show. Kit waits at the gate after Millwhistle (c4_done); the old squire's ghost at 12 seats.
    b_ringmoot: { style: 'A', shape: 'plaza', shape: 'plaza', shape: 'plaza', shape: 'plaza', dir: 'wide', place: 'ringmoot', chapter: 'ch2', name: 'Ringmoot', start: 'gatehouse', end: 'arch', travel: 'gatehouse',
      stops: {
        gatehouse: { x: 50, y: 92, kind: 'town', name: 'Gatehouse', seat: 'ewan' },
        gate: { x: 84, y: 90, kind: 'npc', name: 'Castle Gate', seat: 'kit', when: 'c4_done' },
        moat: { x: 18, y: 64, kind: 'fight', name: 'Drowned Moat', group: 'ringmoot_g1', gone: 'c2_gate' },
        court: { x: 50, y: 56, kind: 'event', name: 'Flooded Court', scene: 'ch2_court', turns: [['c2_gate', { name: 'Courtyard', kind: 'road' }]] },
        reedwall: { x: 84, y: 62, kind: 'fight', name: 'Bat Wall', group: 'ringmoot_g2' },
        arch: { x: 50, y: 34, kind: 'dungeon', name: 'Drowned Arch', dungeon: 'd_ringmootruin', main: true },
        well: { x: 10, y: 46, kind: 'camp', name: 'Old Well', when: 'c2_gate' },
        cellar: { x: 10, y: 24, kind: 'chest', name: 'Cellar', when: 'c2_gate', loot: { items: ['bellTongue', 'tonic'] } },
        ghost: { x: 30, y: 6, kind: 'npc', name: 'Old Squire', people: 'oldsquire', when: [{ flag: 'c2_gate' }, { seats: 12 }], gives: { runes: ['stone'] } },
        hall: { x: 50, y: 14, kind: 'castle', name: 'Round Oak Hall', when: 'c2_gate' },
        bellstair: { x: 84, y: 32, kind: 'npc', name: 'Bell Stair', seat: 'clem', when: 'c2_gate' },
        road: { x: 94, y: 8, kind: 'edge', name: 'Land Map', to: { board: 'b_landmap', stop: 'fen' }, when: 'c2_done' },
        back: { x: 12, y: 94, kind: 'edge', name: 'Mist Fen', to: { board: 'b_mistfen', stop: 'ruingate' } }
      },
      edges: [['gatehouse', 'back'], ['gatehouse', 'gate'], ['gatehouse', 'moat'], ['gatehouse', 'court'], ['moat', 'court'], ['court', 'reedwall'],
        ['court', 'arch'], ['court', 'well'], ['well', 'cellar'], ['arch', 'hall'], ['hall', 'ghost'], ['hall', 'bellstair'], ['reedwall', 'bellstair'],
        ['bellstair', 'road'], ['court', 'road', { when: 'c2_done' }]],
      looks: [['c2_gate', 'drained']], look: 'flooded' }
  });

  RPG.k24Add('groups', {
    mistfen_g1: G(['mudcrab', 'mudcrab']),
    mistfen_g2: G(['fogwisp', 'mudcrab'], ['fogwisp']),
    mistfen_g3: G(['fenEel', 'fenEel']),
    mistfen_g4: G(['fenEel', 'mudcrab'], ['fenEel']),
    mistfen_g5: G(['mudcrab', 'mudcrab'], ['fogwisp', 'fogwisp']),
    mistfen_g6: G(['mudcrab', 'fogwisp', 'mudcrab']),
    b_mistfen_boss: G(['mirewyrm'], ['fogwisp'], 'mirewyrm'),
    ringmoot_g1: G(['mudcrab', 'gatebat'], ['gatebat']),
    ringmoot_g2: G(['gatebat', 'gatebat'], ['gatebat'])
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
