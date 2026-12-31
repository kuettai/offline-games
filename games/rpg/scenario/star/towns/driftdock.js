// Pip Star Crew data: the Drift Dock, chapter 6's small station hub (REVIEW A9): four walkable rooms joined by doors.
// Dock Hall (the way in and out: Job Board, Dot, Old Ozzie) has a door to Vendy's Stall (trader), one to the Pod Room
// (rest) and the east gate to the Repair Bay (Juno). Tiles as in towns/wellspring.js ('p' pipes, solid). Owner: towns job.
// look 'dock' / 'inside': tile sets (art/ch6/places.js adds 'dock'; 'inside' is polish 3's).
(function (root) {
  'use strict';
  var T = {
    file: 'towns/driftdock.js',
    towns: {
      c6_dock: { name: 'Drift Dock', look: 'dock', rooms: [
        { name: 'Dock Hall', start: [5, 8], exit: [5, 9],
          tiles: ['###########', '#HHH...HHH#', '#HDH...HDH#', '#.........#', '#..p...p..#', 'D.........#', '#.........#', '#.........#', '#.........#', '#####E#####'],
          doors: [{ at: [2, 2], to: 1, toAt: [4, 4] }, { at: [8, 2], to: 2, toAt: [4, 4] }, { at: [0, 5], to: 3, toAt: [9, 5] }],
          npcs: {
            board: { at: [5, 2], who: 'c6_board', does: 'jobs', lines: ['Jobs on the Drift. Talk to the people to start.'] },
            dot: { at: [4, 6], who: 'c6_dot', job: 'c6_letters' },
            ozzie: { at: [7, 7], who: 'c6_ozzie', lines: ['I kept this ring lit for forty years.', 'The roots came up the core shaft last spring.',
              'Up the spokes is the Ring Station. The Core sleeps there.'] }
          } },
        { name: "Vendy's Stall", look: 'inside',
          tiles: ['#########', '#sss.sss#', '#.......#', '#.c...c.#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [2, 3] }],
          npcs: { shop: { at: [4, 2], who: 'c6_vendy', lines: ['Beep! Station goods. Best in the sky.'], does: 'shop', shop: 'c6_dockshop' } } },
        { name: 'Pod Room', look: 'inside',
          tiles: ['#########', '#bb...bb#', '#.......#', '#..c.c..#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [8, 3] }],
          npcs: { pods: { at: [4, 1], who: 'c6_lin', lines: ['Sleep pods, warm and quiet. Rest up.'], does: 'rest' } } },
        { name: 'Repair Bay',
          tiles: ['###########', '#.........#', '#.ppp.....#', '#.p.p..pp.#', '#.ppp..pp.#', '#.........D', '#.........#', '#.........#', '#.........#', '###########'],
          doors: [{ at: [10, 5], to: 0, toAt: [1, 5] }],
          npcs: {
            juno: { at: [5, 3], who: 'c6_juno', job: 'c6_ringrepair' },
            ozzie2: { at: [3, 7], who: 'c6_ozzie', lines: ['Juno fixes anything. Except my old knees.',
              'The old deck speakers sing low, then middle, then high.'] }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
