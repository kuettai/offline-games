// Pip Ember & Ribbon: the Exile Camp, the chapter 4 town (the Queen's old guards, hiding in the pines). Three rooms.
// The Square (way in and out) has tent doors to Odo's tent (the shop) and the mess tent (rest). Tiles as SCENARIO-KIT 3.
// Town moves (CONTRACT.md 5): Soren's only this chapter. Read: Odo (rank 3, opens his back tent), Corin (rank 2).
// Challenge: Captain Orla (rank 3, duel c4_g_duel). Teaching: Tamm (Hold Fast), Odo (Shield), Corin (the Old Ferry).
(function (root) {
  'use strict';
  var T = {
    file: 'towns/c4_camp.js',
    towns: {
      c4_camp: { name: 'The Exile Camp', look: 'exileCamp', rooms: [
        { name: 'Camp Square', start: [5, 8], exit: [0, 7],
          // a clearing in the pines: two canvas tents at the top, a campfire ringed with log seats, the trail out to the west
          tiles: ['###########', '#tHH...HHt#', '#tDH...HDt#', '#.........#', '#t..r.r..t#', '#t.r.w.r.t#', '#t..r.r..t#', 'E.........#', '#tt.f.f..t#', '#ttt...ttt#', '###########'],
          doors: [{ at: [2, 2], to: 1, toAt: [4, 4] }, { at: [8, 2], to: 2, toAt: [4, 4] }],
          npcs: {
            board: { at: [5, 1], who: 'board', does: 'jobs', lines: ['Jobs from the camp. Talk to the folk to start.'] },
            orla: { at: [8, 6], who: 'c4_orla', job: 'c4_drill', lines: ['Prince Soren. We guard the Queen, even now.', 'Spar with me, if you want my respect.'],
              moves: { challenge: { rank: 3, group: 'c4_g_duel', text: 'Orla lowers her blade. "You fight like her."', gives: { items: ['c4_rangercoat'], flags: ['c4_orlawon'] } } } },
            corin: { at: [9, 3], who: 'c4_corin', job: 'c4_lostscout', lines: ['We meet the boats at the Old Ferry, at dawn.'],
              moves: { read: { rank: 2, text: 'He keeps looking at the trees. He is scared for someone.', gives: { flags: ['c4_corinread'], items: ['tea'] } } } },
            wren: { at: [3, 8], who: 'c4_wren', job: 'c4_herbs', lines: ['Hello! Are you the real prince? You look tired.'] }
          } },
        { name: "Odo's Tent", look: 'exileCampIn',
          tiles: ['#########', '#rr.s.rr#', '#.......#', '#.r...c.#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [2, 3] }],
          npcs: {
            odo: { at: [4, 2], who: 'c4_odo', does: 'shop', shop: 'c4_camp',
              lines: ['A shield hit counts as Shield, lad. Bram knows.', 'Swords, shields, salves. Look here.'],
              moves: { read: { rank: 3, text: 'His eyes slide to a flap at the back. Something hidden?', gives: { shop: 'c4_backtent', flags: ['c4_odoread'] } } } }
          } },
        { name: 'The Mess Tent', look: 'exileCampIn',
          tiles: ['#########', '#b.b.b.b#', '#.......#', '#.ccc.r.#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [8, 3] }],
          npcs: {
            tamm: { at: [4, 1], who: 'c4_tamm', does: 'rest',
              lines: ['Soup, prince? It is mostly roots.', 'Bram says his Hold Fast ends Shaded. Calms you down.', 'Sleep here. Full HP and EN by morning.'] }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
