// Pip Ember & Ribbon: Thornfield Camp, the chapter 6 town, a tent camp of the Queen's old guards and Pell's sailors.
// Three walkable rooms: the Camp Square (way in and out), the Mess Tent (rest) and the Command Tent. Tiles as SCENARIO-KIT 3.
// npcs: { at, who, lines (under 12 words a bubble), does, shop, job, moves, when } (moves: CONTRACT.md 5; all four owners
// are in the party now, so Read, Challenge, Charm and Show all show). Ranks 3-5 (Lv 16-20 gives rank 4, Lv 20 rank 5).
// Crossover (CONTRACT.md 5): the ch4 shrine maid (Lila's Charm) and the ch5 old sailor (Soren's Read) wait in the Command
// Tent with `when: { flag: 'c5done' }`, now open with all four heroes. They are the ch4-5 line's people: this file adds them
// only when their ids are loaded (the page: RPGRibbonIdParts; node: ch4/ids.js + ch5/ids.js), so ch6 checks alone on this branch.
(function (root) {
  'use strict';
  var NODE = typeof module !== 'undefined' && module.exports;
  function has(ch, id) {   // is person `id` listed in chapter `ch`'s ids? (the ch4-5 line's files)
    var list = [];
    if (NODE) { try { list = [require('../' + ch + '/ids.js')]; } catch (e) { list = []; } } else list = root.RPGRibbonIdParts || [];
    return list.some(function (p) { return ((p.ids && p.ids.people) || []).indexOf(id) >= 0; });
  }
  var command = {
    hale: { at: [2, 2], who: 'hale', lines: ['My prince. Look at you. Calm eyes now.', 'Hask was the best of us. Talk, before you fight.'] },
    fenn: { at: [6, 2], who: 'fenn', lines: ['Our troupe came north with the food ship.', 'A dancer between two armies? Only Lila would try.'] }
  };
  // The crossover move is the ch4-5 line's own (towns/c4_yard.js Mira, towns/c5_bellmarch.js Bask): same npc key, rank,
  // text and gives, so a move that pays once pays once across the two towns. Only the talk lines are new here.
  if (has('ch4', 'c4_shrinemaid')) command.mira = { at: [2, 4], who: 'c4_shrinemaid', when: { flag: 'c5done' },
    lines: ['The Shade Wood shrine sent me. I wanted to meet Lila.'],
    moves: { charm: { rank: 2, text: 'Mira smiles and opens the old garden gate.', gives: { flags: ['c4_maidcharmed'], items: ['c4_wispcharm', 'bigsalve'] } } } };
  if (has('ch5', 'c5_oldsailor')) command.bask = { at: [6, 4], who: 'c5_oldsailor', when: { flag: 'c5done' },
    lines: ['Bellmarch ships bring bread now, not spears.'],
    moves: { read: { rank: 3, text: 'His tattoo is the Queen\'s crest. He knows the river ways.', gives: { flags: ['c5_sailorread'], items: ['bigsalve', 'bigsalve'] } } } };
  var T = {
    file: 'towns/c6_camp.js',
    towns: {
      c6_camp: { name: 'Thornfield Camp', look: 'thornfield', rooms: [
        { name: 'Camp Square', start: [5, 8], exit: [4, 11],
          // an army camp in the thorn fields: the mess and command tents up top, a stake palisade round the drill yard
          // (a training dummy in the middle), thorn bushes along the south track
          tiles: ['###########', '#HH..r.HHt#', '#HD..r.DHt#', '#.........#', '#.fff.fff.#', '#.f.....f.#', '#.f..r..f.#', '#.f.....f.#', '#..f...f..#', '#t.......t#', '#tt..r..tt#', '####E######'],
          doors: [{ at: [2, 2], to: 1, toAt: [4, 4] }, { at: [7, 2], to: 2, toAt: [4, 4] }],
          npcs: {
            board: { at: [4, 1], who: 'board', does: 'jobs', lines: ['Jobs from the camp. Talk to them to start.'] },
            bess: { at: [9, 5], who: 'c6_bess', does: 'shop', shop: 'c6_camp',
              lines: ['Drum and Frost crack a tortoise shell. Mark my words.', 'Four heroes, four weapons. Let me sharpen them all.'],
              moves: { read: { rank: 4, text: 'She guards an old wagon round the back.', gives: { shop: 'c6_wagon' } } } },
            corin: { at: [1, 4], who: 'c6_corin', job: 'c6_lostskin', lines: ['Dob! You play the drum too? Teach me!'] },
            ivy: { at: [1, 7], who: 'c6_ivy', job: 'c6_post', lines: ['I scout the hills. I know every goat path.'],
              moves: { charm: { rank: 3, text: 'Kit grins. She shows you her secret cache of supplies.', gives: { items: ['bigsalve', 'bigsalve', 'tea'], flags: ['c6_ivy'] } } } },
            quill: { at: [6, 6], who: 'c6_quill', job: 'c6_riddle', lines: ['Count your Knots and count your Steps.', 'One shield wall wins more than ten swords.'],
              moves: { show: { rank: 5, text: 'Quill forgets his ledger and claps along. He tips you.', gives: { gold: 1200, flags: ['c6_quill'] } } } },
            tull: { at: [4, 6], who: 'c6_tull', lines: ['Their captains Rally. That ties a Knot on every foe.', 'Spar with me, prince? I want to learn.'],
              moves: { challenge: { rank: 4, group: 'c6_g_duel', text: 'Tull sits down hard and laughs. "Good match!"', gives: { items: ['c6_scoutcharm'], flags: ['c6_tullwon'] } } } }
          } },
        { name: 'The Mess Tent', look: 'thornfieldIn',
          tiles: ['#########', '#rr...rr#', '#.......#', '#.ccc.b.#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [2, 3] }],
          npcs: {
            ada: { at: [4, 1], who: 'c6_ada', does: 'rest',
              lines: ['Sit. Eat. Nobody fights hungry in my tent.', 'Hask and Bram were shield brothers once, in the Queen\'s guard.', 'Rest here for full HP and EN?'] }
          } },
        { name: 'The Command Tent', look: 'thornfieldIn',
          tiles: ['#########', '#s.ccc.s#', '#.......#', '#.......#', '#r.....r#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [7, 3] }],
          npcs: command }
      ] }
    }
  };
  if (NODE) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
