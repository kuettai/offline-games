// Pip Ember & Ribbon: the chapter 4 end dungeon, the Old Shrine. 2 rooms: the Shrine Hall and the Inner Shrine (The Shade).
// Tiles as SCENARIO-KIT 3 ('X' cracked wall). The boss hint stands at the way in (Brother Ansel, next to the start).
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c4_shrine.js',
    dungeons: {
      c4_shrine: { name: 'The Old Shrine', bg: 'c4shrine', rooms: [
        { name: 'Shrine Hall', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.#...#.#', '#.......#', '#.......#', '##.....##', '#.......#', '#.#...#.#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'f1', group: 'c4_g_lion', route: row(3, 1, 7), sight: 1 },
            { id: 'f2', group: 'c4_g_lionwisp', route: row(6, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 1], items: ['bigsalve', 'wakeup'], gold: 400 } },
          npcs: { ansel: { at: [6, 9], who: 'c4_ansel', lines: ['Your shadow waits inside, my prince. It wears your face.', 'It copies your last move. A big Surge comes back big.',
            'Each Surge you pay makes it stronger.', 'Calm moves cut two of its Knots. Use Hold Fast.', 'Shield and Sword cut it. Undo it before Eclipse.',
            'Do not beat it. Hold it.'] } } },
        { name: 'Inner Shrine', start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '##.....##', '#.....X.#', '#.....#.#', '#.....###', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          camp: [2, 7],
          foes: [{ id: 'f3', group: 'c4_g_snarewisp', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c4_g_shade', scene: 'c4_shade', after: 'c4_truth' },
          chests: { c2: { at: [7, 6], items: ['c4_shrinemail'], gold: 0, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
