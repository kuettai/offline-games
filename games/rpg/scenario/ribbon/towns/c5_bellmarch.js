// Pip Ember & Ribbon: Bellmarch, the chapter 5 town, the stage city on the bay. Three walkable rooms.
// The Square (way in and out) has doors to the troupe house (rest, Fenn) and the harbor gate. Tiles as SCENARIO-KIT 3.
// Town moves (CONTRACT.md 5): Lila's only this chapter. Charm: Juno (rank 3, a cheer helper), Posy (rank 2, her back
// stall). Show: Tessa (rank 2, a tip), Gus (rank 3, leaves his post), Lord Pembry (rank 4, a big tip).
// Locked: old sailor Bask, Read rank 3 (Soren's, frozen id c5_oldsailor). No main spot or job needs any move.
// Teaching: Bea (Pass the Beat), Marlo (Drum), Bask (the Old Ferry, said in plain talk so Fenn's Quiz needs no Read).
(function (root) {
  'use strict';
  var T = {
    file: 'towns/c5_bellmarch.js',
    towns: {
      c5_bellmarch: { name: 'Bellmarch', look: 'c5city', rooms: [
        { name: 'Bellmarch Square', start: [5, 8], exit: [5, 9],
          tiles: ['###########', '#HHHH.HHHH#', '#HHDH.HHDH#', '#.........#', '#....w....#', '#.........#', '#.........#', '#.........#', '#.........#', '#####E#####'],
          doors: [{ at: [3, 2], to: 1, toAt: [4, 4] }, { at: [8, 2], to: 2, toAt: [5, 7] }],
          npcs: {
            board: { at: [5, 1], who: 'board', does: 'jobs', lines: ['Jobs from Bellmarch folk. Talk to them to start.'] },
            juno: { at: [2, 4], who: 'c5_juno', lines: ['Pins up! Pins down! Want a juggler for a friend?'],
              moves: { charm: { rank: 3, text: 'Juno grins. "I will follow you anywhere, star!"', cheer: 'juno' } } },
            tessa: { at: [8, 4], who: 'c5_tessa', job: 'c5_costume', lines: ['Oh, the star of the Grand Stage! Hello!'],
              moves: { show: { rank: 2, text: 'Tessa claps and gives you a little gift.', gives: { items: ['tea', 'tea'], flags: ['c5_tessashow'] } } } },
            pembry: { at: [7, 7], who: 'c5_patron', lines: ['I only tip the very best dancers.', 'Show me something grand, and we will see.'],
              moves: { show: { rank: 4, text: 'Lord Pembry stands and cheers. A fat purse!', gives: { gold: 600, flags: ['c5_patronshow'] } } } },
            gus: { at: [1, 7], who: 'c5_doorman', lines: ['Stage door. Madame Ostra says nobody in.', 'Unless... no. Nobody.'],
              moves: { show: { rank: 3, text: 'Gus forgets his post to watch. He drops a charm.', gives: { items: ['c5_lanterncharm'] }, leave: true } } },
            rook: { at: [4, 6], who: 'c5_bandleader', job: 'c5_parade', lines: ['The parade needs drums. Ours ran off!'] },
            pia: { at: [9, 6], who: 'c5_pia', does: 'shop', shop: 'c5_square', lines: ['Fans and dresses for the stage! Look here.'] }
          } },
        { name: 'The Troupe House', look: 'inside',
          tiles: ['#########', '#bb...bb#', '#.......#', '#..c.c..#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [3, 3] }],
          npcs: {
            bea: { at: [2, 2], who: 'c5_cook', does: 'rest',
              lines: ['Our star! Sit, eat, sleep.', 'Pass the Beat gives your Steps to a friend, dear.', 'Rest here for full HP and EN.'] },
            fenn: { at: [6, 2], who: 'fenn', job: 'c5_quiz', lines: ['Lila! The whole city knows your name now.', 'But fame is a funny thing. Be careful.'] }
          } },
        { name: 'The Harbor', look: 'c5city',
          tiles: ['###########', '#wwwwwwwww#', '#.........#', '#.........#', '#.........#', '#.........#', '#.........#', '#.........#', '#####D#####'],
          doors: [{ at: [5, 8], to: 0, toAt: [8, 3] }],
          npcs: {
            marlo: { at: [2, 3], who: 'c5_marlo', does: 'shop', shop: 'c5_dock', lines: ['A drum hit counts as Drum, little drummer.', 'Drums and coats, fresh off the boats!'] },
            ivy: { at: [8, 3], who: 'c5_clerk', lines: ['Ships, ships, ships. All going north for Varek.', 'I keep a little stall too. Not for strangers.'],
              moves: { charm: { rank: 2, text: 'Posy laughs. "Fine, star. Come see my back stall."', gives: { shop: 'c5_backstall', flags: ['c5_clerkcharm'] } } } },
            bask: { at: [5, 5], who: 'c5_oldsailor', lines: ['The north boats meet at the Old Ferry, at dawn.', 'I know more. But I only talk to a sharp eye.'],
              moves: { read: { rank: 3, text: 'His tattoo is the Queen\'s crest. He knows the river ways.', gives: { flags: ['c5_sailorread'], items: ['bigsalve', 'bigsalve'] } } } }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
