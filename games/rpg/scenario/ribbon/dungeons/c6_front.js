// Pip Ember & Ribbon: the chapter 6 boss dungeon, the Valley Front (the top of the valley, where the two armies meet).
// Rooms (index kept for old saves): 0 the Low Trench, 1 Banner Hill (the barricade lock up to the Front), 2 the Front
// (General Hask), 3 the Dispatch Tent (the pass that opens the barricade), 4 the Sandbag Nook, 5 the Old Dugout (secret,
// behind the Low Trench's cracked wall). Tiles as SCENARIO-KIT 3; 'r' sandbags and crates. The boss hint stands at the
// way in (Old Hale, who knows Hask), on a floor tile next to the start. Beating Hask ends the chapter (c6_spare sets c6done).
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c6_front.js',
    dungeons: {
      c6_front: { name: 'The Valley Front', bg: 'front', look: 'c6_front', rooms: [
        { name: 'The Low Trench', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#r......#', '#.......#', '#.r...r.#', '#.......#', 'D.......#', '#.rr.rr.#', '#.......#', '#......XD', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [0, 5], to: 3, toAt: [4, 3] }, { at: [8, 8], to: 5, toAt: [1, 2] }],
          foes: [{ id: 'f1', group: 'c6_g_pikemaw', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'c6_g_mole2', route: row(7, 1, 7), sight: 1 }],
          chests: { c1: { at: [7, 1], items: ['bigsalve', 'wakeup'], gold: 400 } },
          npcs: { hale: { at: [6, 9], who: 'hale', lines: ['Hask taught half the guard to fight. Me too.', 'His Charge! hits everyone. Nothing breaks it off.',
            'Undo him before it comes, or raise a Wall.', 'Shield and Fan cut his Knots.', 'He ties his Old Guard back on. Keep cutting.'] } } },
        { name: 'Banner Hill', start: [4, 9],
          tiles: ['####D####', '####L####', '#..#.#..#', '#.......#', '#.......D', '##.....##', '##......#', '#.X.....#', '#.#.....#', '###.....#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }, { at: [4, 0], to: 2, toAt: [4, 9] }, { at: [8, 4], to: 4, toAt: [1, 2] }],
          locks: [{ at: [4, 1], flag: 'c6_fr_pass', hint: 'A barricade. The guard wants a signed pass from the Dispatch Tent down in the trench.' }],
          foes: [{ id: 'f3', group: 'c6_g_mawwasp', route: row(3, 1, 7), sight: 1 },
            { id: 'f4', group: 'c6_g_pikemole', route: row(6, 2, 7), sight: 1 }],
          chests: { c2: { at: [1, 8], items: ['c6_galefan'], gold: 0, secret: true }, c3: { at: [7, 9], items: ['bigsalve', 'tea'], gold: 500 } } },
        { name: 'The Front', start: [4, 9],
          tiles: ['#########', '#.......#', '#.r...r.#', '#.......#', '##.....##', '#.......#', '#.......#', '#r.....r#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 1, toAt: [4, 1] }],
          camp: [6, 7],
          foes: [{ id: 'f5', group: 'c6_g_captain', route: [[2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [5, 5], [4, 5], [3, 5]], sight: 1 }],
          boss: { at: [4, 1], group: 'c6_g_hask', scene: 'c6_hask', after: 'c6_spare' } },
        { name: 'The Dispatch Tent', start: [4, 3],
          tiles: ['######', '#c..s#', '#....#', '#....D', '#b...#', '######'],
          doors: [{ at: [5, 3], to: 0, toAt: [1, 5] }],
          chests: { c4: { at: [2, 1], items: ['tea'], gold: 100, flag: 'c6_fr_pass' } } },
        { name: 'The Sandbag Nook', start: [1, 2],
          tiles: ['#####', '#r.r#', 'D...#', '#r..#', '#####'],
          doors: [{ at: [0, 2], to: 1, toAt: [7, 4] }],
          chests: { c5: { at: [3, 3], items: ['salve', 'wakeup'], gold: 90 } } },
        { name: 'The Old Dugout', start: [1, 2],
          tiles: ['######', '#.r.r#', 'D....#', '#r...#', '######'],
          doors: [{ at: [0, 2], to: 0, toAt: [7, 8] }],
          chests: { c6: { at: [4, 3], items: ['bigsalve'], gold: 110, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
