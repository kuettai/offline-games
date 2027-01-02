// Pip Star Crew data: the Drift Dock, chapter 6's small station hub (REVIEW A9): four walkable rooms joined by doors.
// Dock Hall (the way in and out: Job Board, Dot, Old Ozzie) has a door to Vendy's Stall (trader), one to the Pod Room
// (rest) and the east gate to the Repair Bay (Juno). Tiles as in towns/wellspring.js ('p' pipes, solid). Owner: towns job.
// Look 'driftdock' (RPG-RULES 3, art/looks-towns.js): the Dock Hall is hull corridors round the core shaft (green roots 't'
// come up it), the stall in a hull block, the Pod Room through an east hatch; the Repair Bay is machines ('p') and crates
// ('r'); stall and pods use 'driftdockIn'. ('dock', in art/ch6/places.js, is the old set, kept.)
(function (root) {
  'use strict';
  var T = {
    file: 'towns/driftdock.js',
    towns: {
      c6_dock: { name: 'Drift Dock', look: 'driftdock', rooms: [
        { name: 'Dock Hall', start: [5, 8], exit: [5, 9],
          tiles: ['###########', '#...p.p...#', '#.#HHH#...D', '#.#HDH#.p.#', '#.........#', 'D..##.##..#', '#..#t.t#..#', '#..#...#..#', '#.........#', '#####E#####'],
          doors: [{ at: [4, 3], to: 1, toAt: [4, 4] }, { at: [10, 2], to: 2, toAt: [4, 4] }, { at: [0, 5], to: 3, toAt: [9, 5] }],
          npcs: { skiff: { at: [7, 8], who: 'skiffpost', does: 'travel', lines: ['The Skiff can take you back to old towns.', 'The ride is free.'] },
            board: { at: [8, 2], who: 'c6_board', does: 'jobs', lines: ['Jobs on the Drift. Talk to the people to start.'] },
            dot: { at: [5, 6], who: 'c6_dot', job: 'c6_letters' },
            ozzie: { at: [8, 7], who: 'c6_ozzie', lines: ['I kept this ring lit for forty years.', 'The roots came up the core shaft last spring.',
              'Up the spokes is the Ring Station. The Core sleeps there.'] }
          } },
        { name: "Vendy's Stall", look: 'driftdockIn',
          tiles: ['#########', '#sss.sss#', '#.......#', '#.c...c.#', '#p.....p#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [4, 4] }],
          npcs: { shop: { at: [4, 2], who: 'c6_vendy', lines: ['Beep! Station goods. Best in the sky.'], does: 'shop', shop: 'c6_dockshop' } } },
        { name: 'Pod Room', look: 'driftdockIn',
          tiles: ['#########', '#bb...bb#', '#.......#', '#..c.c..#', '#bb...bb#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [9, 2] }],
          npcs: { pods: { at: [4, 1], who: 'c6_lin', lines: ['Sleep pods, warm and quiet. Rest up.'], does: 'rest' } } },
        { name: 'Repair Bay',
          tiles: ['###########', '#rr.....rr#', '#.........#', '#.pppp.pp.#', '#.p..p....#', '#.........D', '#.rr...rr.#', '#.........#', '#r.......r#', '###########'],
          doors: [{ at: [10, 5], to: 0, toAt: [1, 5] }],
          npcs: {
            juno: { at: [3, 4], who: 'c6_juno', job: 'c6_ringrepair' },
            ozzie2: { at: [6, 7], who: 'c6_ozzie', lines: ['Juno fixes anything. Except my old knees.',
              'The old deck speakers sing low, then middle, then high.'] }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
