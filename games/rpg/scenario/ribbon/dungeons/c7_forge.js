// Pip Ember & Ribbon: optional dungeon, the Sealed Forge in Ember Pass (The Old Kiln, bosses/c7_kiln.js), where the
// family Shade was first bound. A side place of maps.ch7 in chapter 7 ("after ch6", foes/foes.md). 2 rooms: the Cold
// Forge and the Kiln Room. The hint stands at the way in: Old Hale. Not needed for the story.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c7_forge.js',
    dungeons: {
      c7_forge: { name: 'The Sealed Forge', bg: 'forge', rooms: [
        { name: 'The Cold Forge', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.#...#.#', '#.......#', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'f1', group: 'c7_g_shade3', route: row(3, 1, 7), sight: 1 }, { id: 'f2', group: 'c7_g_mirror', route: row(6, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 9], items: ['bigsalve', 'wakeup'], gold: 900 } },
          npcs: { hale: { at: [6, 9], who: 'hale', lines: ['Your many-times grandmother bound the Shade here.', 'The Old Kiln still burns. Ember barely warms it.',
            'Frost, Gale and Shield cut its Knots.', 'First Ember fills your Shade bar at once.', 'Keep Calm Step or Hold Fast ready, my prince.'] } } },
        { name: 'The Kiln Room', start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '##.....##', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          camp: [6, 7],
          boss: { at: [4, 1], group: 'c7_g_kiln', scene: 'c7_kiln', after: 'c7_kilnwon' } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
