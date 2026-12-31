// Pip Ember & Ribbon: the chapter 6 boss dungeon, the Valley Front (the top of the valley, where the two armies meet).
// 3 rooms: the Low Trench, Banner Hill and the Front (General Hask). Tiles as SCENARIO-KIT 3. The boss hint stands at the
// way in (Old Hale, who knows Hask), on a floor tile next to the start. Beating Hask ends the chapter (c6_spare sets c6done).
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c6_front.js',
    dungeons: {
      c6_front: { name: 'The Valley Front', bg: 'front', rooms: [
        { name: 'The Low Trench', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.......#', '#.#...#.#', '#.......#', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'f1', group: 'c6_g_pikemaw', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'c6_g_mole2', route: row(7, 1, 7), sight: 1 }],
          chests: { c1: { at: [7, 1], items: ['bigsalve', 'wakeup'], gold: 400 } },
          npcs: { hale: { at: [6, 9], who: 'hale', lines: ['Hask taught half the guard to fight. Me too.', 'His Charge! hits everyone. Nothing breaks it off.',
            'Undo him before it comes, or raise a Wall.', 'Shield and Fan cut his Knots.', 'He ties his Old Guard back on. Keep cutting.'] } } },
        { name: 'Banner Hill', start: [4, 9],
          tiles: ['####D####', '#.......#', '#..#.#..#', '#.......#', '#.......#', '##.....##', '##......#', '#.X.....#', '#.#.....#', '###.....#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }, { at: [4, 0], to: 2, toAt: [4, 9] }],
          foes: [{ id: 'f3', group: 'c6_g_mawwasp', route: row(3, 1, 7), sight: 1 },
            { id: 'f4', group: 'c6_g_pikemole', route: row(6, 2, 7), sight: 1 }],
          chests: { c2: { at: [1, 8], items: ['c6_galefan'], gold: 0, secret: true }, c3: { at: [7, 9], items: ['bigsalve', 'tea'], gold: 500 } } },
        { name: 'The Front', start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '##.....##', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 1, toAt: [4, 1] }],
          camp: [6, 7],
          foes: [{ id: 'f5', group: 'c6_g_captain', route: [[2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [5, 5], [4, 5], [3, 5]], sight: 1 }],
          boss: { at: [4, 1], group: 'c6_g_hask', scene: 'c6_hask', after: 'c6_spare' } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
