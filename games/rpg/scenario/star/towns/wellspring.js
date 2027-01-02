// Pip Star Crew data: Wellspring, the chapter 2 caravan stop: four walkable rooms joined by doors. Owner: towns job.
// Caravan Square (the way in and out) has a door to Tavi's Stall, one to Oll's Inn, and the west gate to Ranch Road.
// Tiles as in towns/ember.js ('f' fence, '~' water, 't' palm, 'r' crate, all solid). NPCs stand on floor.
// Look 'wellspring' (RPG-RULES 3, art/looks-towns.js): the square is an oasis pool ringed by palms with caravan tents on its
// sides; Ranch Road is a fenced corral; stall and inn use 'wellspringIn'.
(function (root) {
  'use strict';
  var T = {
    file: 'towns/wellspring.js',
    towns: {
      wellspring: { name: 'Wellspring', look: 'wellspring', rooms: [
        { name: 'Caravan Square', start: [5, 8], exit: [5, 9],
          tiles: ['###t###t###', '#t...t...t#', '#HH.....HH#', '#DH.~~~.HD#', '#...~~~...#', 'D..t~~~t..#', '#...~~~...#', '#.t.....t.#', '#.........#', '#####E#####'],
          doors: [{ at: [1, 3], to: 1, toAt: [4, 4] }, { at: [9, 3], to: 2, toAt: [4, 4] }, { at: [0, 5], to: 3, toAt: [9, 5] }],
          npcs: { skiff: { at: [3, 8], who: 'skiffpost', does: 'travel', lines: ['The Skiff can take you back to old towns.', 'The ride is free.'] },
            board: { at: [5, 2], who: 'board2', does: 'jobs', lines: ['Jobs from Wellspring folk. Talk to them to start.'] },
            nell: { at: [3, 4], who: 'nell', job: 'water' },
            crew: { at: [7, 8], who: 'kitecrew', lines: ['The Red Kite has been stuck for days.', 'Bex never sleeps. She keeps watch.'] }
          } },
        { name: "Tavi's Stall", look: 'wellspringIn',
          tiles: ['#########', '#sss.sss#', '#.......#', '#.c...c.#', '#t.....r#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [1, 4] }],
          npcs: { shop: { at: [4, 2], who: 'tavi', lines: ['Caravan goods! Fresh from three domes.'], does: 'shop', shop: 'wellspring' } } },
        { name: "Oll's Inn", look: 'wellspringIn',
          tiles: ['#########', '#bb...bb#', '#.......#', '#..c.c..#', '#t.....t#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [9, 4] }],
          npcs: { inn: { at: [4, 1], who: 'oll', lines: ['Rest here. The wind is loud, the beds are soft.'], does: 'rest' } } },
        { name: 'Ranch Road',
          tiles: ['###########', '#t..fff...#', '#...f.f.r.#', '#.t.f.f.r.#', '#...f.f...#', '#.........D', '#.fffff...#', '#.......t.#', '#t.r......#', '###########'],
          doors: [{ at: [10, 5], to: 0, toAt: [1, 5] }],
          npcs: {
            dov: { at: [7, 4], who: 'dov', job: 'ranch' },
            pia: { at: [3, 7], who: 'pia', job: 'kite' }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
