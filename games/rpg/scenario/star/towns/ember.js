// Pip Star Crew data: Ember Dome, the chapter 1 town: four walkable rooms joined by doors. Owner: towns job.
// Market Ring (the way in and out) has a house door to Tess's Gear Shop, one to Nan's Inn, and the east gate to the
// Pipe Yard. Look 'ember' (RPG-RULES 3, art/looks-towns.js): the Market Ring is a round dome plaza, copper pipes ringing the
// well; the Pipe Yard is a maze of pipe runs and crates; shop and inn use 'emberIn'. Tiles: '#' wall, 'H' house (solid, a roof on its top row), 'w' well, 'D' door (doors: to room, toAt),
// '.' floor, 'E' exit to the route map; inside: 's' shelf, 'b' bed, 'c' table; 'p' pipes (all solid).
// npcs: { at, who (people id), lines (talk, under 12 words a bubble), does: shop | rest | jobs, shop, job }.
// The people who teach the basics: Bo (fights, by the way in), Ivy (combos), Tess (gear), Nan (EN and rest).
// The riddle answers are in town talk: Nan (two suns), Bo (techs never miss), Moll (the pipes).
(function (root) {
  'use strict';
  var T = {
    file: 'towns/ember.js',
    towns: {
      ember: { name: 'Ember Dome', look: 'ember', rooms: [
        { name: 'Market Ring', start: [5, 8], exit: [5, 9],
          tiles: ['###########', '##HHH#HHH##', '#.HDH.HDH.#', '#.........#', '#..p.w.p..D', '#.........#', '#.p.....p.#', '##.......##', '###.....###', '#####E#####'],
          doors: [{ at: [3, 2], to: 1, toAt: [4, 4] }, { at: [7, 2], to: 2, toAt: [4, 4] }, { at: [10, 4], to: 3, toAt: [1, 4] }],
          npcs: {
            board: { at: [5, 2], who: 'board', does: 'jobs', lines: ['Jobs from town folk. Talk to them to start.'] },
            bo: { at: [2, 7], who: 'bo',
              lines: ['I am Coach Bo. Fights, step one!', 'Pick a move for each hero, then GO.', 'Hits can miss or crit. Techs never miss.', 'Guard takes half damage. Use it before a big hit.', 'Read the fight log to see what foes did.', 'Pump Works tip: break the Golem\'s Valve Arm first!'] },
            pell: { at: [4, 5], who: 'pell', job: 'lostgoggles', lines: ['Hi! I am Pell from the wind farm.'] },
            fenn: { at: [8, 7], who: 'fenn', job: 'riddle', lines: ['Hm. Young ones! Do you listen well?'] }
          } },
        { name: "Tess's Gear Shop", look: 'emberIn',
          tiles: ['#########', '#sss.sss#', '#.......#', '#.c...c.#', '#p.....p#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [3, 3] }],
          npcs: {
            tess: { at: [4, 2], who: 'tess', does: 'shop', shop: 'ember',
              lines: ['Gear makes you strong. Tap Gear on the map.', 'On the Gear page, tap a skill to read it.', 'Want to see my stock?'] }
          } },
        { name: "Nan's Inn", look: 'emberIn',
          tiles: ['#########', '#bb...bb#', '#.......#', '#..c.c..#', '#r.....r#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [7, 3] }],
          npcs: {
            nan: { at: [4, 1], who: 'nan', does: 'rest',
              lines: ['Techs use EN. That is the blue bar.', 'Rest here or at camp for full HP and EN.', 'Each win gives +2 EN. Grease gives more.', 'Two small suns keep us warm. Rest now?'] }
          } },
        { name: 'Pipe Yard',
          tiles: ['###########', '#pppp.rr..#', '#.....r...#', '#.ppp...w.#', 'D.....p...#', '#.pp..p.r.#', '#.....p...#', '#.rr......#', '#.........#', '###########'],
          doors: [{ at: [0, 4], to: 0, toAt: [9, 4] }],
          npcs: {
            ivy: { at: [3, 8], who: 'ivy',
              lines: ['Two techs side by side can make a combo.', 'Order matters. The strip shows who goes first.', 'Frost and Ward, next to each other... try it!', 'Each combo you find goes in your Book.'] },
            moll: { at: [8, 2], who: 'moll', job: 'nightlights', lines: ['All the pipes lead to the Old Pump Works.'] },
            tam: { at: [8, 7], who: 'tam', job: 'tamcrate', lines: ['My cart tipped over on the loose sand.'] }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
