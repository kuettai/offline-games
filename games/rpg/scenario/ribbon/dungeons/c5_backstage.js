// Pip Ember & Ribbon: the chapter 5 mid-boss dungeon, Backstage (behind the Grand Stage curtain). 2 rooms: the Prop
// Room and the Rigging Loft (the Runaway Stagehand). Tiles as SCENARIO-KIT 3 ('X' cracked wall: press A next to it).
// The boss hint stands at the way in (Nell the stage girl, next to the start).
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c5_backstage.js',
    dungeons: {
      c5_backstage: { name: 'Backstage', bg: 'c5backstage', rooms: [
        { name: 'Prop Room', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.......#', '#.#.#.#.#', '#.......#', '#.......#', '#..#.#..#', '#.......#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'f1', group: 'c5_g_propchorus3', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'c5_g_imp2', route: row(1, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 8], items: ['bigsalve', 'tea'], gold: 250 } },
          npcs: { nell: { at: [6, 9], who: 'c5_nell', lines: ['Lila! The big stage machine broke loose. It swings everything!', 'Its Counterweight drops on the front dancer. Ouch.',
            'Cut down the Sandbag Rig with fans, and it stops.', 'Or cut all seven Knots first. Frost and Drum cut it.', 'Dob, your Drum Roll with three Steps cuts five!',
            'At half HP the gears grind: three more Knots.'] } } },
        { name: 'Rigging Loft', start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '##.....##', '#.X.....#', '#.#.....#', '###.....#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          camp: [6, 7],
          foes: [{ id: 'f3', group: 'c5_g_chorus', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c5_g_stagehand', scene: 'c5_runaway', after: 'c5_stagewon' },
          chests: { c2: { at: [1, 6], items: ['c5_starfan'], gold: 0, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
