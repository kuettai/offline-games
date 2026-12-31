// Pip Knights24 dungeons, ch1-3 (K4, deep): floors of rooms with walking foes, chests, a gate and switch, a cracked
// wall with a secret chest, a camp, a refill pad and a boss room. engine/dungeon.js shape + { chapter, boss, floors }.
// Boss groups are '<dungeon>_boss' (K5 fills D.bosses[id].group with the same id). A boss may set a world flag (sets).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./dg-rooms.js') : root.RPG, G = RPG.k24Group;
  var R = RPG.k24Rooms, row = RPG.k24Patrol, D2 = RPG.k24Doors;

  RPG.k24Add('dungeons', {
    // ch1: the Reed Den, under the Fen Edge. 1 floor, 3 rooms. The Bog Warden waits in the pool.
    d_reedden: { name: 'Reed Den', chapter: 'ch1', boss: 'bogwarden', floors: 1, bg: 'reeds', rooms: [
      { name: 'Den Mouth', floor: 1, start: [4, 9], exit: [4, 10], tiles: R.mouth, doors: D2(0),
        foes: [{ id: 'r1', group: 'd_reedden_g1', route: row(6, 1, 7), sight: 1 }, { id: 'r2', group: 'd_reedden_g2', route: row(3, 1, 7), sight: 1 }],
        chests: { k1: { at: [7, 8], items: ['herb', 'herb'], gold: 30 } } },
      { name: 'Root Hall', floor: 1, start: [4, 9], tiles: R.gate, doors: D2(1),
        sw: { at: [7, 8], text: 'The roots pull back. The gate opens.' }, pad: [1, 9],
        foes: [{ id: 'r3', group: 'd_reedden_g2', route: row(5, 3, 7), sight: 1 }, { id: 'r4', group: 'd_reedden_g3', route: row(2, 1, 7), sight: 1 }],
        chests: { k2: { at: [7, 1], items: ['salve'], gold: 40 }, k3: { at: [1, 6], items: ['downfeather'], gold: 0, secret: true } } },
      { name: "Warden's Pool", floor: 1, start: [4, 9], tiles: R.boss, doors: D2(2, true), camp: [2, 7],
        foes: [{ id: 'r5', group: 'd_reedden_g3', route: row(6, 3, 7), sight: 1 }],
        boss: { at: [4, 1], group: 'd_reedden_boss', scene: 'ch1_warden', sets: 'c1_done' } }
    ] },

    // ch2: the Ringmoot ruin under the drowned arch. 2 floors, 4 rooms. The Gate Hulk holds the inner gate.
    d_ringmootruin: { name: 'Ringmoot Ruin', chapter: 'ch2', boss: 'gatehulk', floors: 2, bg: 'ruin', rooms: [
      { name: 'Drowned Arch', floor: 1, start: [4, 9], exit: [4, 10], tiles: R.mouth, doors: D2(0),
        foes: [{ id: 'g1', group: 'd_ringmootruin_g1', route: row(6, 1, 7), sight: 1 }, { id: 'g2', group: 'd_ringmootruin_g2', route: row(1, 1, 7), sight: 1 }],
        chests: { k1: { at: [1, 8], items: ['tonic'], gold: 60 } } },
      { name: 'Flooded Hall', floor: 1, start: [4, 9], tiles: R.gate, doors: D2(1), pad: [1, 9],
        // three old valves, turned in order (a wrong one resets them), open the hall gate and drain the room
        sw: [{ at: [1, 8], order: 1, text: 'Water gurgles.' }, { at: [7, 8], order: 2, text: 'The water drops.' }, { at: [7, 4], order: 3, text: 'The gate rises out of the water.' }],
        wrong: 'The valves stick. Start again.', swScene: 'ch2_valves',
        foes: [{ id: 'g3', group: 'd_ringmootruin_g2', route: row(6, 3, 6), sight: 1 }, { id: 'g4', group: 'd_ringmootruin_g3', route: row(1, 1, 7), sight: 1 }],
        chests: { k2: { at: [7, 2], items: ['eyewash', 'herb'], gold: 0 }, k4: { at: [1, 6], items: ['antidote'], mats: { iron: 2 }, gold: 0, secret: true } } },
      { name: 'Old Stair', floor: 2, start: [4, 9], tiles: R.stair, doors: D2(2),
        foes: [{ id: 'g5', group: 'd_ringmootruin_g3', route: row(7, 1, 7), sight: 1 }, { id: 'g6', group: 'd_ringmootruin_g1', route: row(1, 1, 7), sight: 1 }],
        chests: { k3: { at: [7, 4], items: ['downfeather'], mats: { wyrmscale: 1 }, gold: 0, secret: true } } },
      { name: 'Inner Gate', floor: 2, start: [4, 9], tiles: R.boss, doors: D2(3, true), camp: [6, 7],
        foes: [{ id: 'g7', group: 'd_ringmootruin_g3', route: row(3, 2, 6), sight: 1 }],
        boss: { at: [4, 1], group: 'd_ringmootruin_boss', scene: 'ch2_hulk', sets: ['c2_gate', 'c2_done'] } }
    ] },

    // ch3: the Steps Mine, where the Clasp build the Brass Ram. 2 floors, 4 rooms, ore beetles and Clasp crews.
    d_stepsmine: { name: 'Steps Mine', chapter: 'ch3', boss: 'brassram', floors: 2, bg: 'mine', rooms: [
      { name: 'Mine Mouth', floor: 1, start: [4, 9], exit: [4, 10], tiles: R.mouth, doors: D2(0),
        foes: [{ id: 's1', group: 'd_stepsmine_g1', route: row(6, 1, 7), sight: 1 }, { id: 's2', group: 'd_stepsmine_g2', route: row(3, 1, 7), sight: 1 }],
        chests: { k1: { at: [1, 8], items: ['tonic'], mats: { blueore: 1 }, gold: 0 } } },
      { name: 'Cart Gate', floor: 1, start: [4, 9], tiles: R.gate, doors: D2(1),
        sw: { at: [1, 8], text: 'The winch turns. The cart gate lifts.' }, pad: [7, 9],
        foes: [{ id: 's3', group: 'd_stepsmine_g2', route: row(4, 1, 7), sight: 1 }, { id: 's4', group: 'd_stepsmine_g3', route: row(1, 1, 7), sight: 1 }],
        chests: { k2: { at: [1, 6], items: ['smokebomb'], mats: { blueore: 2 }, gold: 0, secret: true } } },
      { name: 'Beetle Gallery', floor: 2, start: [4, 9], tiles: R.hall, doors: D2(2),
        foes: [{ id: 's5', group: 'd_stepsmine_g1', route: row(7, 1, 7), sight: 1 }, { id: 's6', group: 'd_stepsmine_g3', route: row(3, 1, 7), sight: 1 }],
        chests: { k3: { at: [7, 1], items: ['salve', 'salve'], gold: 120 } } },
      { name: 'Ram Works', floor: 2, start: [4, 9], tiles: R.boss, doors: D2(3, true), camp: [2, 7],
        foes: [{ id: 's7', group: 'd_stepsmine_g3', route: row(6, 3, 7), sight: 1 }],
        boss: { at: [4, 1], group: 'd_stepsmine_boss', scene: 'ch3_ram', sets: 'c3_done' } }
    ] }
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
