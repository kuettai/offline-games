// Pip Star Crew data: Brindle Base, the chapter 5 moon town: four walkable rooms joined by doors (polish 3 shape).
// Dome Hall (the way in and out, from the shuttle pad) has a door to Tully's Store, one to Nessa's Bunks, and the
// east airlock to the Greenhouse (the other side of the base). Tiles as in towns/wellspring.js: '#' wall, 'H' house,
// 'w' planter, 'f' fence, 's' shelf, 'b' bed, 'c' chair (all solid), '.' floor, 'D' door, 'E' exit. NPCs stand on floor.
// look 'snow': a moon tile set in art/ch5/places.js (falls back to 'town'). Riddle answers for Chief Hob are in town talk.
(function (root) {
  'use strict';
  var T = {
    file: 'towns/brindle.js',
    towns: {
      c5_brindle: { name: 'Brindle Base', look: 'snow', rooms: [
        { name: 'Dome Hall', start: [5, 8], exit: [5, 9],
          tiles: ['###########', '#HHH...HHH#', '#HDH...HDH#', '#.........#', '#..w...w..#', '#.........D', '#.........#', '#.........#', '#.........#', '#####E#####'],
          doors: [{ at: [2, 2], to: 1, toAt: [4, 4] }, { at: [8, 2], to: 2, toAt: [4, 4] }, { at: [10, 5], to: 3, toAt: [1, 5] }],
          npcs: {
            board: { at: [5, 2], who: 'c5_board', does: 'jobs', lines: ['Jobs from Brindle Base. Talk to the folks to start.'] },
            hob: { at: [4, 6], who: 'c5_hob', job: 'c5_hobriddle' },
            quill: { at: [6, 4], who: 'c5_quill', lines: ['The Frost Titan sleeps in the Ice Vents.', 'Frost does nothing to it. Spark hurts it most.', 'Break a fist first. Then you can reach its heart.'] },
            dot: { at: [7, 7], who: 'c5_dot', lines: ['Our dome has two suns in the sky. Both tiny!', 'Chief Hob came here forty years ago.'] }
          } },
        { name: "Tully's Store", look: 'inside',
          tiles: ['#########', '#sss.sss#', '#.......#', '#.c...c.#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [2, 3] }],
          npcs: { shop: { at: [4, 2], who: 'c5_tully', lines: ['Warm gear! Cold moon. You need both.'], does: 'shop', shop: 'c5_brindle' } } },
        { name: "Nessa's Bunks", look: 'inside',
          tiles: ['#########', '#bb...bb#', '#.......#', '#..c.c..#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [8, 3] }],
          npcs: { inn: { at: [4, 1], who: 'c5_nessa', lines: ['Bunks are warm. Socks are free.', 'We grow beans in the Greenhouse.'], does: 'rest' } } },
        { name: 'Greenhouse',
          tiles: ['###########', '#.........#', '#.ww...ww.#', '#.........#', '#.........#', 'D.........#', '#.........#', '#.ff...ff.#', '#.........#', '###########'],
          doors: [{ at: [0, 5], to: 0, toAt: [9, 5] }],
          npcs: {
            pim: { at: [5, 3], who: 'c5_pim', job: 'c5_seedcount' },
            mirri: { at: [8, 6], who: 'c5_mirri', job: 'c5_choir' },
            sprig: { at: [2, 8], who: 'c5_sprig', lines: ['The beans grow best with three lamps.', 'The vault is past the Ice Vents.'] }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
