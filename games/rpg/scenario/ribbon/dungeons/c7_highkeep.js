// Pip Ember & Ribbon: the chapter 7 boss dungeon, Cinder Keep's high floors. 3 rooms: the High Halls, the Mirror
// Stair and the Crown Hall (Varek, then the Shade Storm on the roof: bosses/c7_varek.js forms). Tiles as SCENARIO-KIT 3.
// The boss hint stands at the way in: General Hask, who knows Varek's sword. Beating the Storm ends the game:
// boss.after is c7_quiet, the first of maps.ch7.ending (it sets c7done), then the ending scenes and the credits.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c7_highkeep.js',
    dungeons: {
      c7_highkeep: { name: 'Cinder Keep, high floors', bg: 'keeptop', rooms: [
        { name: 'The High Halls', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.......#', '#.#...#.#', '#.......#', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'f1', group: 'c7_g_lanternshade', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'c7_g_mirrorknight', route: row(7, 1, 7), sight: 1 }],
          chests: { c1: { at: [7, 1], items: ['bigsalve', 'wakeup'], gold: 600 } },
          npcs: { hask: { at: [6, 9], who: 'c6_hask', lines: ['I trained Varek too. His Ash Greatsword hits everyone.', 'Undo him before it falls, or raise a Wall.',
            'Sword and Gale cut his Knots.', 'His Black Ember feeds your Shade, prince. Surge less.', 'Hurt him, and he calls his captains.',
            'And then... I do not know. Something old wakes.'] } } },
        { name: 'The Mirror Stair', start: [4, 9],
          tiles: ['####D####', '#.......#', '#..#.#..#', '#.......#', '#.......#', '##.....##', '##......#', '#.X.....#', '#.#.....#', '###.....#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }, { at: [4, 0], to: 2, toAt: [4, 9] }],
          foes: [{ id: 'f3', group: 'c7_g_knightshade', route: row(3, 1, 7), sight: 1 },
            { id: 'f4', group: 'c7_g_lanternknight', route: row(6, 2, 7), sight: 1 }],
          chests: { c2: { at: [1, 8], items: ['c7_kingsword'], gold: 0, secret: true }, c3: { at: [7, 9], items: ['bigsalve', 'tea'], gold: 700 } } },
        { name: 'The Crown Hall', start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '##.....##', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 1, toAt: [4, 1] }],
          camp: [6, 7],
          foes: [{ id: 'f5', group: 'c7_g_captain', route: [[2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [5, 5], [4, 5], [3, 5]], sight: 1 }],
          boss: { at: [4, 1], group: 'c7_g_varek', scene: 'c7_varek', after: 'c7_quiet' } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
