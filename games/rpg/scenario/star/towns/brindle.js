// Pip Star Crew data: Brindle Base, the chapter 5 moon town: four walkable rooms joined by doors (polish 3 shape).
// Dome Hall (the way in and out, from the shuttle pad) has a door to Tully's Store, one to Nessa's Bunks, and the
// east airlock to the Greenhouse (the other side of the base). Tiles as in towns/wellspring.js: '#' wall, 'H' house,
// 'w' planter, 'f' fence, 's' shelf, 'b' bed, 'c' chair (all solid), '.' floor, 'D' door, 'E' exit. NPCs stand on floor.
// Look 'brindle' (RPG-RULES 3, art/looks-towns.js): the Dome Hall is three snow lanes between drifts ('r'), joined by gaps,
// with the store dome at the top and the bunk dome at the bottom; the Greenhouse is rows of bean plants ('t') and
// planters; store and bunks use 'brindleIn'. ('snow', in art/ch5/places.js, is the old set, kept.) Riddle answers for Chief Hob are in town talk.
(function (root) {
  'use strict';
  var T = {
    file: 'towns/brindle.js',
    towns: {
      c5_brindle: { name: 'Brindle Base', look: 'brindle', rooms: [
        { name: 'Dome Hall', start: [5, 8], exit: [5, 9],
          tiles: ['###########', '#HHH..rr.t#', '#HDH..w...#', '#.........#', '#.rrr.rrrr#', '#.........D', '#rrr.HHH.r#', '#t...HDH..#', '#.........#', '#####E#####'],
          doors: [{ at: [2, 2], to: 1, toAt: [4, 4] }, { at: [6, 7], to: 2, toAt: [4, 4] }, { at: [10, 5], to: 3, toAt: [1, 5] }],
          npcs: { skiff: { at: [3, 8], who: 'skiffpost', does: 'travel', lines: ['The Skiff can take you back to old towns.', 'The ride is free.'] },
            board: { at: [4, 1], who: 'c5_board', does: 'jobs', lines: ['Jobs from Brindle Base. Talk to the folks to start.'] },
            hob: { at: [8, 8], who: 'c5_hob', job: 'c5_hobriddle' },
            quill: { at: [8, 3], who: 'c5_quill', lines: ['The Frost Titan sleeps in the Ice Vents.', 'Frost does nothing to it. Spark hurts it most.', 'Break a fist first. Then you can reach its heart.'] },
            dot: { at: [1, 3], who: 'c5_dot', lines: ['Our dome has two suns in the sky. Both tiny!', 'Chief Hob came here forty years ago.'] }
          } },
        { name: "Tully's Store", look: 'brindleIn',
          tiles: ['#########', '#sss.sss#', '#.......#', '#.c...c.#', '#w.....w#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [2, 3] }],
          npcs: { shop: { at: [4, 2], who: 'c5_tully', lines: ['Warm gear! Cold moon. You need both.'], does: 'shop', shop: 'c5_brindle' } } },
        { name: "Nessa's Bunks", look: 'brindleIn',
          tiles: ['#########', '#bb...bb#', '#.......#', '#..c.c..#', '#b.....b#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [6, 8] }],
          npcs: { inn: { at: [4, 1], who: 'c5_nessa', lines: ['Bunks are warm. Socks are free.', 'We grow beans in the Greenhouse.'], does: 'rest' } } },
        { name: 'Greenhouse',
          tiles: ['###########', '#t.t.t.t.t#', '#.........#', '#.ttt.ttt.#', '#.........#', 'D.........#', '#.www.www.#', '#.........#', '#t.t.t.t.t#', '###########'],
          doors: [{ at: [0, 5], to: 0, toAt: [9, 5] }],
          npcs: {
            pim: { at: [5, 3], who: 'c5_pim', job: 'c5_seedcount' },
            mirri: { at: [5, 6], who: 'c5_mirri', job: 'c5_choir' },
            sprig: { at: [9, 2], who: 'c5_sprig', lines: ['The beans grow best with three lamps.', 'The vault is past the Ice Vents.'] }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
