// Pip Ember & Ribbon: the chapter 4 mid-boss dungeon, the Stag glade. Rooms 0 Thorn Path (way in), 1 the Glade (boss,
// behind a thorn gate lock), 2 Bramble Run (east), 3 Fox Den (north of the run: the vine lever), 4 Mossy Hollow (west,
// loot, a cracked wall), 5 Stag Shrine (secret, behind the hollow's cracked wall).
// Tiles as SCENARIO-KIT 3 ('X' cracked wall: press A next to it). foes: a fixed route, one step per party step.
// The boss hint stands at the way in (Linnet the scout, on a floor tile next to the start).
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c4_glade.js',
    dungeons: {
      c4_glade: { name: 'Stag glade', bg: 'c4glade', look: 'c4_glade', rooms: [
        { name: 'Thorn Path', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', 'D.......#', '#..t.t..#', '#.......#', '#.......D', '#.tt.tt.#', '#.......#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [8, 5], to: 2, toAt: [1, 2] }, { at: [0, 2], to: 4, toAt: [4, 2] }],
          foes: [{ id: 'f1', group: 'c4_g_hog2', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'c4_g_snarehog', route: row(1, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 8], items: ['bigsalve', 'tea'], gold: 250 } },
          npcs: { lark: { at: [6, 9], who: 'c4_lark', lines: ['Prince! The Lantern Stag lives in the glade.', 'Its antler lanterns throw Blue Fire at everyone.',
            'Cut the Lanterns down with swords, and it stops.', 'Or cut all seven Knots before it throws.', 'Ember and Shield cut the Stag. Save your Steps.',
            'Its call feeds your Shade. Bram can calm you.'] } } },
        { name: 'The Glade', start: [4, 9],
          tiles: ['#########', '#.......#', '#t.....t#', '#.......#', '##ttLtt##', '#.X.....#', '#.#.....#', '###.....#', '#.......#', '#t.....t#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          locks: [{ at: [4, 4], flag: 'c4_glade_vine', hint: 'Locked. A thorn gate, tied shut with vines. A vine rope somewhere pulls it open.' }],
          camp: [6, 7],
          foes: [{ id: 'f3', group: 'c4_g_wisp2', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c4_g_stag', scene: 'c4_stag', after: 'c4_stagwon' },
          chests: { c2: { at: [1, 6], items: ['c4_exileblade'], gold: 0, secret: true } } },
        { name: 'Bramble Run',
          tiles: ['######D#', '#t.t...#', 'D......#', '#.t..t.#', '########'],
          doors: [{ at: [0, 2], to: 0, toAt: [7, 5] }, { at: [6, 0], to: 3, toAt: [2, 4] }] },
        { name: 'Fox Den',
          tiles: ['######', '#t..t#', '#....#', '#.~~.#', '#....#', '##D###'],
          doors: [{ at: [2, 5], to: 2, toAt: [6, 1] }],
          levers: { vine: { at: [1, 2], flag: 'c4_glade_vine', text: 'You pull the vine rope. Far off in the glade, the thorn gate swings open.' } },
          chests: { c3: { at: [4, 2], items: ['tea'], gold: 90 } } },
        { name: 'Mossy Hollow',
          tiles: ['######', '#..t.#', '#....D', '#t...#', '#X...#', '#D####'],
          doors: [{ at: [5, 2], to: 0, toAt: [1, 2] }, { at: [1, 5], to: 5, toAt: [2, 1] }],
          chests: { c4: { at: [4, 4], items: ['bigsalve'], gold: 90 } } },
        { name: 'Stag Shrine',
          tiles: ['##D##', '#...#', '#t.t#', '#...#', '#####'],
          doors: [{ at: [2, 0], to: 4, toAt: [1, 4] }],
          chests: { c5: { at: [2, 3], items: ['bigsalve', 'tea'], gold: 100, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
