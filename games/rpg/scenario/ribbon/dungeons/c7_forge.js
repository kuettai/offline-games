// Pip Ember & Ribbon: optional dungeon, the Sealed Forge in Ember Pass (The Old Kiln, bosses/c7_kiln.js), where the
// family Shade was first bound. A side place of maps.ch7 in chapter 7 ("after ch6", foes/foes.md). Rooms (index kept for
// old saves): 0 the Cold Forge (the sluice lock), 1 the Kiln Room, 2 the Bellows Room (the switch that opens the sluice),
// 3 the Ash Store, 4 the First Anvil (secret, behind the Ash Store's cracked wall). '~' glowing slag, 'p' pipes, 'r' ore. The hint stands at the way in: Old Hale. Not needed for the story.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c7_forge.js',
    dungeons: {
      c7_forge: { name: 'The Sealed Forge', bg: 'forge', look: 'c7_forge', rooms: [
        { name: 'The Cold Forge', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#~~...~~#', '#.......#', '#.......#', '##~~L~~##', 'D.......#', '#.......#', '#.p...p.#', '#.......D', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [8, 8], to: 2, toAt: [1, 2] }, { at: [0, 5], to: 3, toAt: [4, 3] }],
          locks: [{ at: [4, 4], flag: 'c7_fg_bellows', hint: 'A stuck iron sluice. It needs steam from the Bellows Room to lift.' }],
          foes: [{ id: 'f1', group: 'c7_g_shade3', route: row(3, 1, 7), sight: 1 }, { id: 'f2', group: 'c7_g_mirror', route: row(6, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 9], items: ['bigsalve', 'wakeup'], gold: 900 } },
          npcs: { hale: { at: [6, 9], who: 'hale', lines: ['Your many-times grandmother bound the Shade here.', 'The Old Kiln still burns. Ember barely warms it.',
            'Frost, Gale and Shield cut its Knots.', 'First Ember fills your Shade bar at once.', 'Keep Calm Step or Hold Fast ready, my prince.'] } } },
        { name: 'The Kiln Room', start: [4, 9],
          tiles: ['#########', '#.......#', '#~.....~#', '#.......#', '##.....##', '#.......#', '#.~...~.#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          camp: [6, 7],
          boss: { at: [4, 1], group: 'c7_g_kiln', scene: 'c7_kiln', after: 'c7_kilnwon' } },
        { name: 'The Bellows Room', start: [1, 2],
          tiles: ['#######', '#p.p..#', 'D.....#', '#..~..#', '#r...r#', '#######'],
          doors: [{ at: [0, 2], to: 0, toAt: [7, 8] }],
          sw: { at: [5, 1], flag: 'c7_fg_bellows', text: 'Whoosh! The old bellows puff. Far off, the sluice hisses open.' },
          chests: { c3: { at: [3, 4], items: ['tea', 'salve'], gold: 110 } } },
        { name: 'The Ash Store', start: [4, 3],
          tiles: ['######', '#r.rr#', '#....#', '#....D', '#.r..#', '#...X#', '####D#'],
          doors: [{ at: [5, 3], to: 0, toAt: [1, 5] }, { at: [4, 6], to: 4, toAt: [2, 1] }],
          chests: { c4: { at: [2, 1], items: ['salve', 'wakeup'], gold: 90 } } },
        { name: 'The First Anvil', start: [2, 1],
          tiles: ['##D##', '#...#', '#.r.#', '#...#', '#~.~#', '#####'],
          doors: [{ at: [2, 0], to: 3, toAt: [4, 5] }],
          chests: { c5: { at: [2, 3], items: ['bigsalve'], gold: 120, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
