// Pip Star Crew data: the Lab Camp, chapter 4's small walkable stop (RULINGS 8, REVIEW A9): a dig camp of old
// diggers on the sand above the Buried Lab. Two rooms joined by a door (polish 3 shape, like towns/ember.js):
// Camp Yard (the way in and out, Job Board, Digger Moss, Tik) and Supply Tent (look 'inside': Gil's shop, Pru's cots).
// Look 'labcamp' (RPG-RULES 3, art/looks-towns.js): tents and crates in a ring round the dig pit ('~', glowing lab violet),
// the Supply Tent at the top; the tent inside uses 'labcampIn'. 'r' crate (solid).
// Tiles: '#' wall, 'H' tent (solid, a roof on its top row), 'w' water barrel, 'D' door, '.' floor, 'E' exit;
// inside: 's' shelf, 'b' cot, 'c' table (solid). npcs: { at, who, lines, does, shop, job, when }.
// when: { flag } = the npc shows only once the flag is set (ENGINE NEEDS E11): Rook-7 after he joins,
// Joss after the boss (REVIEW E9: Pod Check opens after the boss). Tik's talk holds the Comet Cannon riddle answer.
(function (root) {
  'use strict';
  var T = {
    file: 'towns/c4_labcamp.js',
    towns: {
      c4_labcamp: { name: 'Lab Camp', look: 'labcamp', rooms: [
        { name: 'Camp Yard', start: [5, 8], exit: [5, 9],
          tiles: ['###########', '#r..HHH..r#', '#w..HDH..w#', '#r.......r#', '#...r~r...#', '#..r~~~r..#', '#...r~r...#', '#HH.....HH#', '#HH.....HH#', '#####E#####'],
          doors: [{ at: [5, 2], to: 1, toAt: [4, 4] }],
          npcs: {
            skiff: { at: [7, 8], who: 'skiffpost', does: 'travel', lines: ['The Skiff can take you back to old towns.', 'The ride is free.'] },
            board: { at: [3, 2], who: 'c4_board', does: 'jobs', lines: ['Jobs from the dig camp. Talk to them to start.'] },
            moss: { at: [7, 2], who: 'c4_moss', job: 'c4_notes', lines: ['I am Moss. I dig old things up.'] },
            tik: { at: [2, 6], who: 'c4_tik',
              lines: ['I peeked in the lab once. Spooky!', 'A console in there asks a question.', 'Old robots say: cannon first, then the spark.'] },
            rook: { at: [8, 5], who: 'c4_unit7', job: 'c4_quiet', when: { flag: 'c4_rookjoin' }, lines: ['Noted. I have a request.'] },
            joss: { at: [3, 8], who: 'joss', job: 'c4_podcheck', when: { flag: 'ch4done' }, lines: ['Kip! Sit with your old dad a bit.'] }
          } },
        { name: 'Supply Tent', look: 'labcampIn',
          tiles: ['#########', '#sss.rrr#', '#.......#', '#.c...bb#', '#r.....r#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [5, 3] }],
          npcs: {
            gil: { at: [2, 2], who: 'c4_gil', does: 'shop', shop: 'c4_camp', lines: ['Gear from the dig. Lab stuff too!', 'Warden tip: Safe Haven blocks its Quiet Pulse Hush!'] },
            pru: { at: [6, 2], who: 'c4_pru', does: 'rest', lines: ['Cots are clean. Soup is hot.', 'Rest here for full HP and EN.'] }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
