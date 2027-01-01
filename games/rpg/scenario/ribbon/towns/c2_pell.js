// Pip Ember & Ribbon: Pell, the chapter 2 town, Lila's seaside village. Three walkable rooms.
// The Harbour (way in and out) has house doors to Nana Pim's house and the Shell Inn. Tiles as SCENARIO-KIT 3.
// npcs: { at, who, lines (under 12 words a bubble), does, shop, job, moves } (moves: CONTRACT.md 5, Lila's only here:
// Charm and Show). No job and no main scene needs a move: Tam's cheer, Gorm's tip and Wen's loft are extras.
// Teaching: Dob (Steps), Ivy (rest, Charm ranks), Reed (gear), Wen (Show), Pim (Knots; the riddle).
(function (root) {
  'use strict';
  var T = {
    file: 'towns/c2_pell.js',
    towns: {
      c2_pell: { name: 'Pell', look: 'pell', rooms: [
        { name: 'Pell Harbour', start: [5, 8], exit: [10, 6],
          // the quay: houses along the top, barrels on the cobbles, the sea along the bottom with a short pier; the coast road leaves east
          tiles: ['###########', '#HHH..HHHt#', '#HHD..HDH.#', '#.........#', '#.w..r..r.#', '#.........#', '#.........E', '#..r...r..#', '#~~~~..~~~#', '#~~~~..~~~#', '#~~~~~~~~~#', '###########'],
          doors: [{ at: [3, 2], to: 1, toAt: [4, 4] }, { at: [7, 2], to: 2, toAt: [4, 4] }],
          npcs: {
            board: { at: [5, 1], who: 'board', does: 'jobs', lines: ['Jobs from Pell folk. Talk to them to start.'] },
            gorm: { at: [1, 4], who: 'c2_gorm', job: 'c2_lostnet', lines: ['Eels sleep in the sea cave, past the lighthouse.', 'A good dance makes me want to tip!'],
              moves: { show: { rank: 1, text: 'Gorm claps along and drops coins in your hat.', gives: { gold: 30, flags: ['c2_gormshow'] } } } },
            reed: { at: [8, 5], who: 'c2_reed', does: 'shop', shop: 'c2_pell',
              lines: ['A fan with more bite makes every Step count.', 'Look, dear. Shell fans, fresh today.'] },
            tam: { at: [2, 6], who: 'c2_tam', job: 'c2_gullthief', lines: ['Lila! Can I come? I throw shells really far!'],
              moves: { charm: { rank: 1, cheer: 'tam', text: 'Tam grins and grabs a bag of shells.', gives: { flags: ['c2_tamcheer'] } } } },
            dob: { at: [6, 4], who: 'c2_dob', lines: ['BUM! Lila! The drum says you are the best.', 'Save your Steps. Then spend them all at once!',
              'One day I will drum for you on a big stage.'] },
            wen: { at: [8, 7], who: 'c2_wen', lines: ['The festival lantern is lit every summer.', 'I never leave my post. Unless a dance is good.'],
              moves: { show: { rank: 2, leave: true, text: 'Old Wen leaves his post to watch. His loft is open.', gives: { shop: 'c2_loft', flags: ['c2_wenshow'] } } } }
          } },
        { name: "Nana Pim's House", look: 'pellIn',
          tiles: ['#########', '#s.s.s.s#', '#.......#', '#.r..c..#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [3, 3] }],
          npcs: {
            pim: { at: [4, 2], who: 'pim', job: 'c2_riddle',
              lines: ['There you are, my little star.', 'Foes tie Knots. Hit what they are weak to.', 'No Knots left, and they lose their turn.',
                'Fans and wind. Those are your gifts.'] }
          } },
        { name: 'The Shell Inn', look: 'pellIn',
          tiles: ['#########', '#bb...rr#', '#.......#', '#.c.c.c.#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [7, 3] }],
          npcs: {
            ivy: { at: [4, 1], who: 'c2_ivy', does: 'rest',
              lines: ['Tired feet, Lila? Sit down.', 'A Charm works when your rank is high enough.', 'Rest here for full HP and EN. Stay the night?'] }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
