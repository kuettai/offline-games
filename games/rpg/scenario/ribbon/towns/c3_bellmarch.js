// Pip Ember & Ribbon: Bellmarch, the chapter 3 town, the stage city on the bay (first visit; ch5 comes back). Three
// walkable rooms: the Market Square (way in and out), the Gull Inn and Madame Ostra's Stage Hall. Tiles as SCENARIO-KIT 3.
// npcs: { at, who, lines (under 12 words a bubble), does, shop, job, moves } (moves: CONTRACT.md 5). Both leads are in
// the party, so all four moves show: Read and Challenge (Soren), Charm and Show (Lila). Ranks 2-3 (Lv 6-10).
// No job and no main scene needs a move. Teaching: Petra (Pass the Beat), Rollo (Calm Step), Otto (gear), Ostra (the stage).
(function (root) {
  'use strict';
  var T = {
    file: 'towns/c3_bellmarch.js',
    towns: {
      c3_bellmarch: { name: 'Bellmarch', look: 'bellmarch', rooms: [
        { name: 'Market Square', start: [5, 8], exit: [5, 10],
          // the market: Madame Ostra's Stage Hall across the top, the Gull Inn on the west side, a row of stalls, the railed fountain
          tiles: ['###########', '#t.HHHHH.t#', '#..HHDHH..#', '#.........#', '#HH.r.r.r.#', '#HD.......#', '#...f.f...#', '#.t..w..t.#', '#...f.f...#', '#r.......r#', '#####E#####'],
          doors: [{ at: [2, 5], to: 1, toAt: [4, 4] }, { at: [5, 2], to: 2, toAt: [4, 4] }],
          npcs: {
            board: { at: [8, 2], who: 'board', does: 'jobs', lines: ['Jobs from Bellmarch folk. Talk to them to start.'] },
            ada: { at: [1, 7], who: 'c3_ada', job: 'c3_tollbridge', lines: ['Toll men on the coast road! They took my cart money.'],
              moves: { read: { rank: 2, text: 'Dusty boots, a sore arm. She fought them herself.', gives: { items: ['tea', 'tea'], flags: ['c3_adaread'] } } } },
            otto: { at: [9, 5], who: 'c3_otto', does: 'shop', shop: 'c3_bellmarch',
              lines: ['Swords, fans, drums. A blade for every Step.', 'City prices, city steel. Have a look.'],
              moves: { read: { rank: 3, text: 'He keeps his best work behind a curtain.', gives: { shop: 'c3_backroom' } } } },
            kell: { at: [8, 8], who: 'c3_kell', lines: ['Knives up, knives down! Who dares to duel me?', 'One sword against my six knives. Fair, yes?'],
              moves: { challenge: { rank: 2, group: 'c3_g_duel', text: 'Kell bows low and hands over a silver pin.', gives: { items: ['c3_jugglerpin'], flags: ['c3_kellwon'] } } } },
            wes: { at: [3, 7], who: 'c3_wes', job: 'c3_lamps', lines: ['My lamps went dark. Wicklings drank the oil!'],
              moves: { charm: { rank: 2, cheer: 'wes', text: 'Wes lights a lamp and runs after you.', gives: { flags: ['c3_wescheer'] } } } },
            rollo: { at: [6, 5], who: 'c3_rollo', lines: ['Calm Step ends Shaded. Keep your friend calm.', 'Dance with me, dancer! The crowd loves a show.'],
              moves: { show: { rank: 2, text: 'A crowd gathers. Coins rain into Rollo\'s hat, and yours.', gives: { gold: 120, flags: ['c3_rolloshow'] } } } }
          } },
        { name: 'The Gull Inn', look: 'bellmarchIn',
          tiles: ['#########', '#bb...bb#', '#.......#', '#.c.c.c.#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [2, 6] }],
          npcs: {
            mira: { at: [4, 1], who: 'c3_mira', does: 'rest',
              lines: ['Welcome to the Gull Inn, travellers.', 'Pass the Beat gives your Steps to a friend.', 'Rest here for full HP and EN. Stay the night?'] },
            fenn: { at: [2, 2], who: 'fenn', job: 'c3_riddle', lines: ['Lila of Pell! You came! The audition is soon.'] }
          } },
        { name: "Madame Ostra's Stage Hall", look: 'bellmarchIn',
          tiles: ['#########', '#rrr.rrr#', '#.......#', '#f.f.f.f#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [5, 3] }],
          npcs: {
            ostra: { at: [4, 2], who: 'ostra', lines: ['I am Madame Ostra. I own the Grand Stage.', 'Dancers come from every town. Few are chosen.',
              'Your guard has a fine face. Very... royal.'] }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
