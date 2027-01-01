// Pip Ember & Ribbon: the chapter 4 end dungeon, the Old Shrine. Rooms 0 Shrine Hall (way in), 1 Inner Shrine (The Shade,
// behind a seal lock), 2 Candle Crypt (west, loot, a cracked wall), 3 Bell Alcove (east), 4 Reliquary (north of the
// alcove: the seal key chest), 5 Sealed Vault (secret, behind the crypt's cracked wall).
// Tiles as SCENARIO-KIT 3 ('X' cracked wall). The boss hint stands at the way in (Brother Ansel, next to the start).
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c4_shrine.js',
    dungeons: {
      c4_shrine: { name: 'The Old Shrine', bg: 'c4shrine', look: 'c4_shrine', rooms: [
        { name: 'Shrine Hall', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.c...c.#', '#.......#', '#.......D', '##.....##', '#.......#', '#.c...c.#', 'D.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [0, 8], to: 2, toAt: [5, 4] }, { at: [8, 4], to: 3, toAt: [1, 3] }],
          foes: [{ id: 'f1', group: 'c4_g_lion', route: row(3, 1, 7), sight: 1 },
            { id: 'f2', group: 'c4_g_lionwisp', route: row(6, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 1], items: ['bigsalve', 'wakeup'], gold: 400 } },
          npcs: { ansel: { at: [6, 9], who: 'c4_ansel', lines: ['Your shadow waits inside, my prince. It wears your face.', 'It copies your last move. A big Surge comes back big.',
            'Each Surge you pay makes it stronger.', 'Calm moves cut two of its Knots. Use Hold Fast.', 'Shield and Sword cut it. Undo it before Eclipse.',
            'Do not beat it. Hold it.'] } } },
        { name: 'Inner Shrine', start: [4, 9],
          tiles: ['#########', '#.......#', '#.s...s.#', '#.......#', '###sLs###', '#.....X.#', '#.....#.#', '#.....###', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          locks: [{ at: [4, 4], flag: 'c4_shrine_seal', hint: 'Locked. A sealed shrine door. Its seal key lies in the Reliquary.' }],
          camp: [2, 7],
          foes: [{ id: 'f3', group: 'c4_g_snarewisp', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c4_g_shade', scene: 'c4_shade', after: 'c4_truth' },
          chests: { c2: { at: [7, 6], items: ['c4_shrinemail'], gold: 0, secret: true } } },
        { name: 'Candle Crypt',
          tiles: ['#######', 'DX.s..#', '#.....#', '#.c.c.#', '#.....D', '#s...s#', '#######'],
          doors: [{ at: [6, 4], to: 0, toAt: [1, 8] }, { at: [0, 1], to: 5, toAt: [3, 2] }],
          chests: { c3: { at: [3, 5], items: ['wakeup'], gold: 90 } } },
        { name: 'Bell Alcove',
          tiles: ['###D##', '#....#', '#.c..#', 'D....#', '#..c.#', '######'],
          doors: [{ at: [0, 3], to: 0, toAt: [7, 4] }, { at: [3, 0], to: 4, toAt: [3, 3] }] },
        { name: 'Reliquary',
          tiles: ['#######', '#s...s#', '#..c..#', '#.....#', '###D###'],
          doors: [{ at: [3, 4], to: 3, toAt: [3, 1] }],
          chests: { c4: { at: [1, 2], items: ['tea'], gold: 90, flag: 'c4_shrine_seal' } } },
        { name: 'Sealed Vault',
          tiles: ['#####', '#c..#', '#...D', '#...#', '#s.s#', '#####'],
          doors: [{ at: [4, 2], to: 2, toAt: [1, 1] }],
          chests: { c5: { at: [2, 4], items: ['bigsalve', 'tea'], gold: 110, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
