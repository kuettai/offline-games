// Pip Star Crew data: chapter 2 story scenes, Wind Road (Bex's chapter). Owner: story job.
// Words: under 12 words a bubble, kid-safe. who: a hero, a person (ch2/people.js) or 'say' (a caption).
// gives also uses three party fields (ch2/ENGINE-NEEDS.md): join (a hero joins at max(join lv, party average - 1)),
// guest (joins with fixed gear, no combos, no EXP), leave (gear goes back to the bag; guests just go).
// 'sandslide' is a route-map event with a fixed choice (CONTRACT.md 4).
(function (root) {
  'use strict';
  var T = {
    file: 'scenes/ch2.js',
    scenes: {
      ch2intro: { bg: 'dunes', main: true, title: 'Chapter 2: Wind Road',
        actors: { kip: { at: 0.3, enter: 'slide-l' }, oda: { at: 0.72, enter: 'slide-r', from: 1 } },
        lines: [
          { who: 'say', text: 'The wells of Ember Dome fill again. For now.' },
          { who: 'oda', pose: 'flat', text: 'The roots go on, past the dunes.' },
          { who: 'kip', pose: 'open', text: 'Wellspring is out that way. They should know.' },
          { who: 'oda', pose: 'smile', text: 'Then we walk the Wind Road.' },
          { who: 'kip', pose: 'smile', text: 'I packed snacks. Lots of snacks.' }
        ] },
      wagon: { bg: 'wagon', main: true, title: 'The stuck wagon',
        actors: { bex: { at: 0.5, enter: 'fade' }, kip: { at: 0.2, enter: 'slide-l', from: 2 }, oda: { at: 0.8, enter: 'slide-r', from: 2, to: 6 },
          mara: { at: 0.8, enter: 'slide-r', from: 7 } },
        lines: [
          { who: 'say', text: 'A big red wagon, sunk to its wheels in sand.' },
          { who: 'bex', pose: 'flat', text: 'Hnnng! Back off, moths! This wagon stays up!' },
          { who: 'kip', pose: 'open', text: 'She is holding a whole wagon. Alone!' },
          { who: 'oda', pose: 'flat', text: 'Let us help. Kip, the moths!' },
          { who: 'say', text: 'The moths flee. The wagon thumps down, safe.' },
          { who: 'bex', pose: 'flat', text: 'I did not need help. But... thanks.' },
          { who: 'oda', pose: 'smile', text: 'I am Oda. This is Kip.' },
          { who: 'mara', pose: 'smile', text: 'Captain Mara, of the Red Kite. Bex is ours.' },
          { who: 'mara', pose: 'flat', text: 'We are stuck till the road is clear.' },
          { who: 'bex', pose: 'flat', text: 'The Moth Cave. Their queen sends the sand.' },
          { who: 'mara', pose: 'smile', text: 'Then we go together. All four of us.' },
          { who: 'say', text: 'Bex joins the crew! Captain Mara comes along for now.' }
        ],
        gives: { join: ['bex'], guest: ['mara'], flags: ['bexjoin'] } },
      sayit: { bg: 'nightfire', main: true, title: 'Say it',
        actors: { bex: { at: 0.3, enter: 'fade' }, mara: { at: 0.72, enter: 'slide-r', from: 2 } },
        lines: [
          { who: 'say', text: 'Night. The fire pops. Bex sits apart.' },
          { who: 'bex', pose: 'sad', text: 'Last year I ran into a storm after a thief.' },
          { who: 'mara', pose: 'flat', text: 'And we waited for you.' },
          { who: 'bex', pose: 'sad', text: 'You lost the water. The trip home. My fault.' },
          { who: 'mara', pose: 'smile', text: 'We waited because you are family. Say it.' },
          { who: 'bex', pose: 'flat', text: '...Family waits. Family helps.' },
          { who: 'mara', pose: 'smile', text: 'Good. So let your new friends help too.' }
        ] },
      sandslide: { bg: 'dunes', title: 'Sand slide',
        actors: { kip: { at: 0.3, enter: 'fade' }, bex: { at: 0.7, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'The dune slips. A crate pokes out of the sand.' },
          { who: 'bex', pose: 'smile', text: 'I can dig it out. It will sting a bit.' }
        ],
        choice: [
          { label: 'Dig in (-10% HP)', cost: { hp: 10 }, gives: { items: ['cookgel', 'grubshell'], gold: 40 }, say: 'You dig out an old crate!' },
          { label: 'Go round', say: 'You walk round the slide.' }
        ] },
      queen: { cut: 'queenReveal', bg: 'cave', main: true, title: 'The Dust Queen',
        actors: { kip: { at: 0.22, enter: 'slide-l' }, bex: { at: 0.5, enter: 'slide-l' }, oda: { at: 0.78, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'Deep in the cave, wings as wide as a wagon.' },
          { who: 'say', text: 'The Dust Queen. A root hums inside her nest.' },
          { who: 'oda', pose: 'open', text: 'The roots again. They made her angry.' },
          { who: 'bex', pose: 'flat', text: 'Her wings make the storm. I will smash one.' },
          { who: 'kip', pose: 'smile', text: 'My Snap can charge your fists. Go right after me!' },
          { who: 'bex', pose: 'smile', text: 'Shock and rush. Side by side. Got it.' },
          { who: 'say', text: 'New combo: Arc Rush. Put Snap and Charge next to each other.' }
        ],
        gives: { book: ['arcrush'] } },
      horn: { bg: 'wagon', main: true, title: 'The horn',
        actors: { kip: { at: 0.2, enter: 'bounce' }, bex: { at: 0.45, enter: 'bounce' }, oda: { at: 0.7, enter: 'bounce', to: 5 }, mara: { at: 0.85, enter: 'fade', from: 2 } },
        lines: [
          { who: 'say', text: 'The Dust Queen flies off, calm. The sand settles.' },
          { who: 'kip', pose: 'smile', text: 'The road is clear! The wagons can roll!' },
          { who: 'mara', pose: 'flat', text: 'Look at our old map. See this mark?' },
          { who: 'oda', pose: 'open', text: 'A lab under the sand. Where the roots go.' },
          { who: 'kip', pose: 'sad', text: 'Dad went to find an old lab...' },
          { who: 'mara', pose: 'smile', text: 'Bex. You go with them. That is an order.' },
          { who: 'bex', pose: 'smile', text: 'Aye, Captain. Family helps.' },
          { who: 'say', text: 'Mara blows the horn. The Red Kite rolls home.' },
          { who: 'say', text: 'Bex waves until the wagons are gone.' }
        ],
        gives: { leave: ['mara'], flags: ['ch2done'] } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
