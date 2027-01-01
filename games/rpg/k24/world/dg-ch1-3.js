// Pip Knights24 dungeons, ch1-3 (K4, deep; RPG-RULES 4): room graphs of 10-12 small rooms each (dg-rooms.js shape):
// dead ends with loot, side rooms, a secret room shown from another room, locks opened from another room, a camp.
// Boss groups are '<dungeon>_boss' (K5 fills D.bosses[id].group with the same id). A boss may set a world flag (sets).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./dg-rooms.js') : root.RPG, G = RPG.k24Group;
  var Rm = RPG.k24Room, F = RPG.k24Foe;

  RPG.k24Add('dungeons', {
    // ch1: the Reed Den under the Fen Edge, a winding reed tunnel (4 x 4). 10 rooms. The Reed Key in the Eel Nook
    // opens the camp door; the root lever in the Root Store shows the hidden Feather Hollow off the Root Hall.
    d_reedden: { name: 'Reed Den', chapter: 'ch1', boss: 'bogwarden', bg: 'reeds', map: {
      start: 'mouth',
      rooms: {
        mouth: Rm('Den Mouth', [1, 3], 'mouth', { foes: [F('r1', 'd_reedden_g1')] }),
        rathole: Rm('Rat Hole', [0, 3], 'dead', { chests: { c_rathole: { items: ['herb'], gold: 0, was: 'k1' } } }),
        reeds: Rm('Reed Tunnel', [1, 2], 'hall', { foes: [F('r2', 'd_reedden_g2')] }),
        nook: Rm('Eel Nook', [0, 2], 'dead', { key: 'reedkey', chests: { c_nook: { items: ['herb'], gold: 30, was: 'k1' } } }),
        bend: Rm('Root Bend', [2, 2], 'hall', { foes: [F('r3', 'd_reedden_g2')] }),
        store: Rm('Root Store', [3, 2], 'side', { lever: 'roots', chests: { c_store: { items: ['salve'], gold: 40, was: 'k2' } } }),
        hall: Rm('Root Hall', [2, 1], 'hall', { foes: [F('r4', 'd_reedden_g3')] }),
        hollow: Rm('Feather Hollow', [3, 1], 'secret', { chests: { c_hollow: { items: ['downfeather'], gold: 0, secret: true, was: 'k3' } } }),
        camp: Rm('Reed Camp', [2, 0], 'camp'),
        pool: Rm("Warden's Pool", [1, 0], 'boss', { foes: [F('r5', 'd_reedden_g3')],
          boss: { group: 'd_reedden_boss', scene: 'ch1_warden', sets: 'c1_done' } })
      },
      doors: [['mouth', 'rathole'], ['mouth', 'reeds'], ['reeds', 'nook'], ['reeds', 'bend'], ['bend', 'store'], ['bend', 'hall'],
        ['hall', 'hollow', { secret: 'roots' }], ['hall', 'camp', { lock: 'reedkey' }], ['camp', 'pool']],
      keys: { reedkey: 'Reed Key' },
      levers: { roots: { text: 'The roots pull back. A low door opens in the Root Hall.', verb: 'Pull the root lever' } }
    } },

    // ch2: the Ringmoot Ruin, a ring of walks round the drowned Inner Court (4 x 4). 12 rooms. Three old valves in
    // three rooms, turned in order (a wrong one resets them), drain the court; a cracked stair wall shows the vault.
    d_ringmootruin: { name: 'Ringmoot Ruin', chapter: 'ch2', boss: 'gatehulk', bg: 'ruin', map: {
      start: 'arch',
      rooms: {
        arch: Rm('Drowned Arch', [1, 3], 'mouth', { foes: [F('g1', 'd_ringmootruin_g1')], chests: { c_arch: { items: ['tonic'], gold: 60, was: 'k1' } } }),
        swalk: Rm('South Walk', [1, 2], 'hall', { foes: [F('g2', 'd_ringmootruin_g2')] }),
        wwalk: Rm('West Walk', [0, 2], 'hall', { foes: [F('g3', 'd_ringmootruin_g2')], lever: 'v1' }),
        wtower: Rm('West Tower', [0, 1], 'dead', { chests: { c_wtower: { items: ['eyewash', 'herb'], gold: 0, was: 'k2' } } }),
        loft: Rm('Bat Loft', [0, 0], 'side', { foes: [F('g6', 'd_ringmootruin_g1')] }),
        nwalk: Rm('North Walk', [1, 0], 'hall', { foes: [F('g4', 'd_ringmootruin_g3')] }),
        etower: Rm('East Tower', [2, 0], 'side', { lever: 'v3' }),
        cellar: Rm('Dry Cellar', [2, 1], 'camp'),
        sluice: Rm('Sluice Room', [2, 2], 'side', { lever: 'v2' }),
        stair: Rm('Old Stair', [3, 1], 'side', { foes: [F('g5', 'd_ringmootruin_g3')], lever: 'crack' }),
        vault: Rm('Sunken Vault', [3, 2], 'secret', { chests: {
          c_vault1: { items: ['antidote'], mats: { iron: 2 }, gold: 0, secret: true, was: 'k4' },
          c_vault2: { items: ['downfeather'], mats: { wyrmscale: 1 }, gold: 0, secret: true, was: 'k3' } } }),
        court: Rm('Inner Court', [1, 1], 'boss', { foes: [F('g7', 'd_ringmootruin_g3')],
          boss: { group: 'd_ringmootruin_boss', scene: 'ch2_hulk', sets: ['c2_gate', 'c2_done'] } })
      },
      doors: [['arch', 'swalk'], ['swalk', 'wwalk'], ['swalk', 'sluice'], ['wwalk', 'wtower'], ['wtower', 'loft'], ['loft', 'nwalk'],
        ['nwalk', 'etower'], ['etower', 'cellar'], ['cellar', 'sluice'], ['cellar', 'stair'], ['sluice', 'vault', { secret: 'crack' }],
        ['nwalk', 'court', { lever: 'v3' }]],
      keys: {},
      levers: {
        v1: { text: 'Water gurgles. One valve of three.', verb: 'Turn the first valve', set: 'valves', order: 1, wrong: 'The valves stick. Start again.' },
        v2: { text: 'The water drops. Two valves of three.', verb: 'Turn the second valve', set: 'valves', order: 2, wrong: 'The valves stick. Start again.' },
        v3: { text: 'The court gate rises out of the water.', verb: 'Turn the third valve', set: 'valves', order: 3, wrong: 'The valves stick. Start again.' },
        crack: { text: 'The cracked wall gives. A way down to the Sluice Room opens.', verb: 'Search the cracked wall' }
      }
    } },

    // ch3: the Steps Mine, a deep shaft with galleries off each side (3 x 5). 11 rooms. The winch in the Winch Room
    // lifts the cart gate; a search in the Beetle Gallery finds the old seam off the Upper Shaft.
    d_stepsmine: { name: 'Steps Mine', chapter: 'ch3', boss: 'brassram', bg: 'mine', map: {
      start: 'mouth',
      rooms: {
        mouth: Rm('Mine Mouth', [1, 4], 'mouth', { foes: [F('s1', 'd_stepsmine_g1')] }),
        lamp: Rm('Lamp Room', [0, 4], 'dead', { chests: { c_lamp: { items: ['tonic'], mats: { blueore: 1 }, gold: 0, was: 'k1' } } }),
        track: Rm('Cart Track', [1, 3], 'hall', { foes: [F('s2', 'd_stepsmine_g2')] }),
        pocket: Rm('Ore Pocket', [2, 3], 'dead', { chests: { c_pocket: { items: ['salve'], gold: 60, was: 'k3' } } }),
        gate: Rm('Cart Gate', [1, 2], 'hall', { foes: [F('s3', 'd_stepsmine_g2'), F('s4', 'd_stepsmine_g3')] }),
        winch: Rm('Winch Room', [0, 2], 'side', { foes: [F('s5', 'd_stepsmine_g1')], lever: 'winch' }),
        gallery: Rm('Beetle Gallery', [2, 2], 'side', { foes: [F('s6', 'd_stepsmine_g3')], lever: 'seam',
          chests: { c_gallery: { items: ['salve'], gold: 60, was: 'k3' } } }),
        upper: Rm('Upper Shaft', [1, 1], 'hall'),
        seam: Rm('Old Seam', [2, 1], 'secret', { chests: { c_seam: { items: ['smokebomb'], mats: { blueore: 2 }, gold: 0, secret: true, was: 'k2' } } }),
        camp: Rm("Miners' Camp", [0, 1], 'camp'),
        works: Rm('Ram Works', [1, 0], 'boss', { foes: [F('s7', 'd_stepsmine_g3')],
          boss: { group: 'd_stepsmine_boss', scene: 'ch3_ram', sets: 'c3_done' } })
      },
      doors: [['mouth', 'lamp'], ['mouth', 'track'], ['track', 'pocket'], ['track', 'gate'], ['gate', 'winch'], ['gate', 'gallery'],
        ['gate', 'upper', { lever: 'winch' }], ['upper', 'seam', { secret: 'seam' }], ['upper', 'camp'], ['upper', 'works']],
      keys: {},
      levers: {
        winch: { text: 'The winch turns. The cart gate lifts.', verb: 'Turn the winch' },
        seam: { text: 'Old ore shines behind the beetles. A seam opens off the Upper Shaft.', verb: 'Search the gallery wall' }
      }
    } }
  });

  RPG.k24Add('groups', {
    d_reedden_g1: G(['reedrat', 'reedrat']),
    d_reedden_g2: G(['reedrat', 'fenEel'], ['claspbow']),
    d_reedden_g3: G(['claspfoot', 'fenEel'], ['claspbow']),
    d_reedden_boss: G(['bogwarden'], ['claspbow'], 'bogwarden'),
    d_ringmootruin_g1: G(['gatebat', 'gatebat']),
    d_ringmootruin_g2: G(['mudcrab', 'gatebat'], ['fogwisp']),
    d_ringmootruin_g3: G(['mudcrab', 'mudcrab'], ['gatebat', 'fogwisp']),
    d_ringmootruin_boss: G(['gatehulk'], ['gatebat', 'gatebat'], 'gatehulk'),
    d_stepsmine_g1: G(['orebeetle', 'orebeetle']),
    d_stepsmine_g2: G(['claspspear', 'orebeetle'], ['claspmage']),
    d_stepsmine_g3: G(['claspfoot', 'claspspear'], ['claspbow', 'claspmage']),
    d_stepsmine_boss: G(['brassram', 'claspspear'], ['claspmage'], 'brassram')
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
