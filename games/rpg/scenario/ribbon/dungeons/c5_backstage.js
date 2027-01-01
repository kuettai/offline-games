// Pip Ember & Ribbon: the chapter 5 mid-boss dungeon, Backstage (behind the Grand Stage curtain). Rooms 0 Prop Room (way
// in), 1 Rigging Loft (the Runaway Stagehand, behind a rig-bar lock), 2 Costume Racks (east, loot), 3 Fly Gallery (west:
// the rig switch), 4 Trap Room (under the gallery, loot, a cracked wall), 5 Old Dressing Room (secret).
// Tiles as SCENARIO-KIT 3 ('X' cracked wall: press A next to it).
// The boss hint stands at the way in (Nell the stage girl, next to the start).
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c5_backstage.js',
    dungeons: {
      c5_backstage: { name: 'Backstage', bg: 'c5backstage', look: 'c5_backstage', rooms: [
        { name: 'Prop Room', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.......#', '#.r.s.r.#', '#.......#', 'D.......#', '#..r.r..#', '#.......D', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [8, 7], to: 2, toAt: [1, 3] }, { at: [0, 5], to: 3, toAt: [4, 2] }],
          foes: [{ id: 'f1', group: 'c5_g_propchorus3', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'c5_g_imp2', route: row(1, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 8], items: ['bigsalve', 'tea'], gold: 250 } },
          npcs: { nell: { at: [6, 9], who: 'c5_nell', lines: ['Lila! The big stage machine broke loose. It swings everything!', 'Its Counterweight drops on the front dancer. Ouch.',
            'Cut down the Sandbag Rig with fans, and it stops.', 'Or cut all seven Knots first. Frost and Drum cut it.', 'Dob, your Drum Roll with three Steps cuts five!',
            'At half HP the gears grind: three more Knots.'] } } },
        { name: 'Rigging Loft', start: [4, 9],
          tiles: ['#########', '#.......#', '#.p...p.#', '#.......#', '##ppLpp##', '#.X.....#', '#.#.....#', '###.....#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          locks: [{ at: [4, 4], flag: 'c5_backstage_rig', hint: 'Locked. A rig bar blocks the way up. A switch in the fly gallery drops it.' }],
          camp: [6, 7],
          foes: [{ id: 'f3', group: 'c5_g_chorus', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c5_g_stagehand', scene: 'c5_runaway', after: 'c5_stagewon' },
          chests: { c2: { at: [1, 6], items: ['c5_starfan'], gold: 0, secret: true } } },
        { name: 'Costume Racks',
          tiles: ['########', '#s.s.s.#', '#......#', 'D..c...#', '#s.s.s.#', '########'],
          doors: [{ at: [0, 3], to: 0, toAt: [7, 7] }],
          chests: { c3: { at: [6, 1], items: ['tea'], gold: 110 } } },
        { name: 'Fly Gallery',
          tiles: ['######', '#p..p#', '#....D', '#.pp.#', '#....#', '#r..r#', '##D###'],
          doors: [{ at: [5, 2], to: 0, toAt: [1, 5] }, { at: [2, 6], to: 4, toAt: [2, 1] }],
          sw: { at: [1, 4], flag: 'c5_backstage_rig', text: 'Clunk. Up in the loft, the rig bar drops out of the way.' } },
        { name: 'Trap Room',
          tiles: ['##D#####', '#......#', '#.r..r.#', '#.....XD', '#r....r#', '########'],
          doors: [{ at: [2, 0], to: 3, toAt: [2, 5] }, { at: [7, 3], to: 5, toAt: [1, 2] }],
          chests: { c4: { at: [4, 4], items: ['bigsalve'], gold: 100 } } },
        { name: 'Old Dressing Room',
          tiles: ['#####', '#b.c#', 'D...#', '#s..#', '#####'],
          doors: [{ at: [0, 2], to: 4, toAt: [6, 3] }],
          chests: { c5: { at: [3, 3], items: ['bigsalve', 'tea'], gold: 110, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
