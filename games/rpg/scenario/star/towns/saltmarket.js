// Pip Star Crew data: Saltmarket, a market on stilts over the salt sea: five walkable rooms joined by doors
// (polish 3 town shape, like towns/wellspring.js). Owner: towns job.
// Market Deck (the way in and out) has a door into Neri's Stall, one into Hob's Inn, the top gate to the Library
// Boat and the east gate to the Far Pier (the other side of the market). Tiles: '#' wall, 'H' house (solid, a 'D'
// under its roof is its door), 'w' well, 's' shelf, 'b' bed, 'c' table (all solid), '.' floor, 'D' door, 'E' exit.
// Look 'saltmarket' (RPG-RULES 3, art/looks-towns.js): white salt planks and pale blue brine; the Market Deck is a wide open
// deck ringed by the sea, with '~' brine channels crossed by stilt walkways; the Far Pier is two stilt piers out over the
// shallows; stall, inn and Library Boat use 'saltmarketIn'. '~' brine, 'r' salt sacks (solid).
// Every Squawk riddle answer is said somewhere in this town (Dot, the shelves, Squawk).
(function (root) {
  'use strict';
  var T = {
    file: 'towns/saltmarket.js',
    towns: {
      c3_saltmarket: { name: 'Saltmarket', look: 'saltmarket', rooms: [
        { name: 'Market Deck', start: [5, 8], exit: [5, 9],
          tiles: ['~~~~~D~~~~~', '~HH.....HH~', '~HD.~.~.DH~', '~...~.~...~', '~~.~~.~~.~~', '~.........D', '~..~~.~~..~', '~..~~.~~..~', '~.........~', '~~~~~E~~~~~'],
          doors: [{ at: [2, 2], to: 1, toAt: [4, 4] }, { at: [8, 2], to: 2, toAt: [4, 4] }, { at: [5, 0], to: 3, toAt: [4, 7] }, { at: [10, 5], to: 4, toAt: [1, 4] }],
          npcs: { skiff: { at: [7, 8], who: 'skiffpost', does: 'travel', lines: ['The Skiff can take you back to old towns.', 'The ride is free.'] },
            board: { at: [5, 2], who: 'c3_board', does: 'jobs', lines: ['Jobs from Saltmarket folk. Talk to them to start.'] },
            tibb: { at: [9, 7], who: 'c3_tibb', job: 'c3_thieves', lines: ['I keep the market safe. Mostly.'] },
            dot: { at: [1, 7], who: 'c3_dot',
              lines: ['The Salt Wyrm is weak to cold. Grandpa says so.', 'Ice AND wind? It would freeze solid!', 'Its crust shrugs off hits. Use techs on it.'] }
          } },
        { name: "Neri's Stall", look: 'saltmarketIn',
          tiles: ['#########', '#sss.sss#', '#.......#', '#.c...c.#', '#r.....r#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [2, 3] }],
          npcs: { shop: { at: [4, 2], who: 'c3_neri', does: 'shop', shop: 'c3_market',
            lines: ['Salt, gels and sea gear! Best on the stilts.', 'Star Tonic gives back EN. Good before a big fight.'] } } },
        { name: "Hob's Inn", look: 'saltmarketIn',
          tiles: ['#########', '#bb...bb#', '#.......#', '#..c.c..#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [8, 3] }],
          npcs: { inn: { at: [4, 1], who: 'c3_hob', does: 'rest', lines: ['The waves rock you to sleep. Rest here?'] } } },
        { name: 'Library Boat', look: 'saltmarketIn',
          tiles: ['#########', '#sss.sss#', '#.......#', '#.s...s.#', '#.s...s.#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 8], to: 0, toAt: [5, 1] }],
          npcs: {
            marn: { at: [4, 2], who: 'c3_marn', job: 'c3_books', lines: ['Shh. This is a library. Mostly a boat.'] },
            shelf1: { at: [1, 5], who: 'c3_shelf', lines: ['A book: "Combos need their parts side by side."', 'A note: "Some combos need one part FIRST."'] },
            shelf2: { at: [7, 5], who: 'c3_shelf', lines: ['A book: "Lull sings small foes to sleep."', 'A book: "Wind goes first. Then the shock rides it."'] }
          } },
        { name: 'Far Pier',
          tiles: ['~~~~~~~~~~~', '~.rHHH....~', '~...~~~...~', '~...~~~...~', 'D.........~', '~~~.~~~.~~~', '~~~.~~~.~~~', '~.r...r...~', '~~~~~~~~~~~'],
          doors: [{ at: [0, 4], to: 0, toAt: [9, 5] }],
          npcs: {
            squawk: { at: [3, 3], who: 'c3_squawk', job: 'c3_parrot', lines: ['Squawk! Wind before spark... no!', 'Squawk! Wind before SHOCK!'] },
            gill: { at: [8, 3], who: 'c3_gill', does: 'shop', shop: 'c3_tinker', lines: ['Old ship parts, fixed like new.'] },
            dock: { at: [8, 7], who: 'c3_dock', lines: ['An old skiff, tied up tight. No key.', 'They say the Wyrm swallowed the key.'] }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
