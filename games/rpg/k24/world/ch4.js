// Pip Knights24 ch4 world (K4): Millwhistle Downs (B strip: mill zone, hive zone, wolf zone). Main path: the Millrace
// (dungeon, Mill Grinder) and the Wolf Den (Hound Pack, end). Bramblewick, the hive hamlet, burns at the chapter's end
// and stays a ruin (15.9); Bee moves to the Smoke Hives. Later chapters add Iolo's feast (ch5), Tam's lost flock and
// the old sword master (ch7). Marta's Lost Ledger draws a hidden edge under the wheel.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG, G = RPG.k24Group;

  RPG.k24Add('boards', {
    b_milldowns: { style: 'B', shape: 'open downs', shape: 'open downs', shape: 'open downs', shape: 'open downs', dir: 'wide', place: 'milldowns', chapter: 'ch4', name: 'Millwhistle Downs', start: 'downsroad', end: 'landroad', boss: 'wolfden', travel: ['downsroad', 'wolfcamp'],
      zones: [{ id: 'mill', name: 'Mill Zone', groups: ['milldowns_g1', 'milldowns_g2'], drops: ['greyoak'] },
        { id: 'hive', name: 'Hive Zone', groups: ['milldowns_g3'], drops: ['honeycomb'], only: 'Honeycomb: only the hive zone wasps.' },
        { id: 'wolf', name: 'Wolf Zone', groups: ['milldowns_g4', 'milldowns_g5'], drops: ['iron'] }],
      stops: {
        downsroad: { x: 8, y: 20, zone: 'mill', kind: 'camp', name: 'Downs Road' },
        millgate: { x: 8, y: 2, zone: 'mill', kind: 'town', name: 'Mill Gate', seat: 'marta', people: 'ferryfolk' },
        ledger: { x: 8, y: 38, zone: 'mill', kind: 'chest', name: 'Grain Loft', loot: { items: ['lostLedger'] } },
        m1: { x: 36, y: 20, zone: 'mill', kind: 'fight', name: 'Flour Yard', group: 'milldowns_g1' },
        millrace: { x: 36, y: 2, zone: 'mill', kind: 'dungeon', name: 'Millrace', dungeon: 'd_millrace', main: true },
        wheelpit: { x: 64, y: 2, zone: 'mill', kind: 'chest', name: 'Under the Wheel', loot: { mats: { greyoak: 2 }, gold: 150 } },
        feast: { x: 36, y: 38, zone: 'mill', kind: 'npc', name: 'Harvest Feast', seat: 'iolo', when: 'c5_done' },
        cross: { x: 64, y: 20, zone: 'mill', kind: 'event', name: 'Crossroads', seat: 'dunstan', duel: 'du_dunstan' },
        swordmaster: { x: 90, y: 12, zone: 'mill', kind: 'npc', name: 'Old Sword Master', people: 'swordmaster', when: 'c7_siege', scene: 'ch7_master' },
        linnetbridge: { x: 64, y: 38, zone: 'mill', kind: 'event', name: 'Mill Bridge', duel: 'du_linnet1', sets: 'c4_linnet1', main: true },
        h1: { x: 36, y: 56, zone: 'hive', kind: 'fight', name: 'Wasp Hedge', group: 'milldowns_g3' },
        bramblewick: { x: 18, y: 68, zone: 'hive', kind: 'town', name: 'Bramblewick', place: 'bramblewick', seat: 'bee' },
        smokehives: { x: 64, y: 56, zone: 'hive', kind: 'npc', name: 'Smoke Hives', seat: 'bee', when: 'c4_done' },
        // KI: Bee's late path (K3 seats.bee.late) needs the wolf pack at the hives beaten: c5_beewolves
        hivewolves: { x: 94, y: 50, zone: 'hive', kind: 'fight', name: 'Hive Wolves', group: 'milldowns_g4', sets: 'c5_beewolves', when: 'c4_cart' },
        w1: { x: 50, y: 76, zone: 'wolf', kind: 'fight', name: 'Wolf Run', group: 'milldowns_g4' },
        wolfcamp: { x: 7, y: 88, zone: 'wolf', kind: 'camp', name: "Shepherd's Hut", when: 'c4_done' },
        lostflock: { x: 30, y: 94, zone: 'wolf', kind: 'npc', name: 'Lost Flock', seat: 'tam', when: 'c7_siege' },
        w2: { x: 92, y: 70, zone: 'wolf', kind: 'fight', name: 'Bone Hill', group: 'milldowns_g5' },
        wolfden: { x: 76, y: 94, zone: 'wolf', kind: 'boss', name: 'Wolf Den', group: 'b_milldowns_boss', sets: 'c4_done', main: true },
        landroad: { x: 96, y: 94, zone: 'wolf', kind: 'edge', name: 'Land Map', to: { board: 'b_landmap', stop: 'downs' } }
      },
      edges: [['downsroad', 'millgate'], ['downsroad', 'ledger'], ['downsroad', 'm1'], ['millgate', 'millrace'], ['m1', 'millrace'],
        ['millrace', 'wheelpit', { need: { seat: 'marta', hint: "Marta can read the ledger's riddle.", who: 'marta' } }],
        ['m1', 'feast'], ['m1', 'cross'], ['cross', 'swordmaster'], ['cross', 'linnetbridge'], ['linnetbridge', 'h1'], ['cross', 'h1', { need: { flag: 'c4_linnet1', hint: 'A rider in a long coat blocks the bridge road.', who: 'linnet' } }], ['h1', 'bramblewick'], ['h1', 'smokehives'], ['bramblewick', 'smokehives'], ['smokehives', 'hivewolves'],
        ['h1', 'w1'], ['w1', 'lostflock'], ['w1', 'wolfcamp'], ['wolfcamp', 'lostflock'], ['w1', 'w2'], ['w2', 'wolfden'], ['w1', 'wolfden'],
        ['wolfden', 'landroad'], ['downsroad', 'landroad', { when: 'c4_done' }]],
      looks: [['c4_done', 'freed'], ['c5_done', 'feast']] }
  });

  RPG.k24Add('groups', {
    milldowns_g1: G(['millwolf', 'claspfoot'], ['claspbow']),
    milldowns_g2: G(['claspspear', 'claspfoot'], ['claspmage']),
    milldowns_g3: G(['hivewasp', 'hivewasp'], ['hivewasp']),
    milldowns_g4: G(['millwolf', 'millwolf']),
    milldowns_g5: G(['millwolf', 'millwolf', 'millwolf']),
    b_milldowns_boss: G(['houndpack', 'millwolf'], ['millwolf'], 'houndpack')
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
