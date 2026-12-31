// Pip Ember & Ribbon: chapter 2 story scenes (layered: background, actors, typed bubbles). Owner: the ch2-3 line.
// Words: under 12 words a bubble, kid-safe, our own names; home of the prince is Cinder Vale. who: an actor id or 'say'.
// pose: flat | smile | sad | open | mad. cut: a cut-scene id in cuts/ch2.js, played before the panels.
(function (root) {
  'use strict';
  var T = {
    file: 'scenes/ch2.js',
    scenes: {
      c2_intro: { cut: 'c2Opening', bg: 'c2pier', main: true, title: 'Chapter 2: Lanterns of Pell',
        actors: { lila: { at: 0.3, enter: 'slide-l' }, c2_dob: { at: 0.72, enter: 'slide-r' }, pim: { at: 0.52, enter: 'fade', to: 3 } },
        lines: [
          { who: 'say', text: 'Far south of Cinder Vale, the sea village of Pell.' },
          { who: 'say', text: 'Lantern night. The whole village comes down to the pier.' },
          { who: 'c2_dob', pose: 'smile', text: 'BUM-BUM! Ready, Lila? Everyone is waiting!' },
          { who: 'lila', pose: 'smile', text: 'Ready! Watch the fans fly, Dob.' },
          { who: 'pim', pose: 'smile', text: 'Our little star. Best dancer in Pell.' },
          { who: 'lila', pose: 'flat', text: 'Best in Pell. But I have never left Pell.' }
        ] },
      c2_stolen: { bg: 'c2pier', main: true, title: 'The dark pier',
        actors: { lila: { at: 0.3, enter: 'slide-l' }, c2_dob: { at: 0.72, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'Mid-dance, every light on the pier goes out.' },
          { who: 'say', text: 'Splash! Something long pulls the big lantern into the sea.' },
          { who: 'c2_dob', pose: 'open', text: 'The festival lantern! An eel took it!' },
          { who: 'lila', pose: 'mad', text: 'Not on my lantern night. I will get it back.' },
          { who: 'c2_dob', pose: 'sad', text: 'Alone? The sea cave is past the cliffs!' },
          { who: 'lila', pose: 'smile', text: 'I have two fans and quick feet. I will be fine.' },
          { who: 'say', text: 'New: Charm and Show, Lila\'s town moves. Look for star badges.' }
        ],
        gives: { items: ['salve'] } },
      c2_cliffs: { bg: 'c2cliffs', main: true, title: 'The cliff stair',
        actors: { lila: { at: 0.5, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'A long stair cut into the cliff. Wind and gulls.' },
          { who: 'lila', pose: 'open', text: 'So high! I can see the lighthouse from here.' },
          { who: 'lila', pose: 'flat', text: 'One step at a time. Like a dance.' },
          { who: 'say', text: 'Tip: save Steps for Fan Flurry. Each Step adds a hit.' }
        ] },
      c2_eel: { cut: 'c2Eel', bg: 'c2pool', main: true, title: 'The Lantern Eel',
        actors: { lila: { at: 0.3, enter: 'slide-l' } },
        lines: [
          { who: 'say', text: 'A deep pool. A warm light glows under the water.' },
          { who: 'say', text: 'A huge eel rises. The lantern hangs from its brow.' },
          { who: 'lila', pose: 'mad', text: 'That is our lantern! Give it back!' },
          { who: 'say', text: 'Tip: break the Lure, or cut five Knots before it shines.' }
        ] },
      c2_found: { bg: 'c2beach', main: true, title: 'The stranger',
        actors: { lila: { at: 0.3, enter: 'slide-l' }, fenn: { at: 0.72, enter: 'slide-r', to: 4 } },
        lines: [
          { who: 'say', text: 'The lantern is home. Pell dances until the stars fade.' },
          { who: 'fenn', pose: 'smile', text: 'Bravo! Young lady, you belong on a real stage.' },
          { who: 'lila', pose: 'open', text: 'A real stage? Where?' },
          { who: 'fenn', pose: 'open', text: 'The Grand Stage of Bellmarch. Up the coast road.' },
          { who: 'lila', pose: 'smile', text: 'Bellmarch... I will go. I will really go!' },
          { who: 'say', text: 'Next morning, Lila walks the beach with her bag packed.' },
          { who: 'say', text: 'A young man lies in the foam. A sword lies beside him.' },
          { who: 'lila', pose: 'open', text: 'Hey! Hey, are you all right?' }
        ],
        gives: { flags: ['c2_lantern', 'c2done'] } },
      // route-map events (no dead-end costs): a fixed gift, or a fixed choice with one free pick
      c2_tidepool: { bg: 'c2beach', title: 'Tide pool',
        actors: { lila: { at: 0.4, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'A clear tide pool. Something shines between the shells.' },
          { who: 'lila', pose: 'smile', text: 'Pretty! Like a tiny sky.' }
        ],
        choice: [
          { label: 'Reach in', gives: { items: ['salve', 'c2_seaglass'] }, say: 'Cold! But look: a salve jar and sea glass.' },
          { label: 'Walk on', note: 'Come back later', say: 'You leave the pool be.' }
        ] },
      c2_gullnest: { bg: 'c2cliffs', title: 'Gull nest',
        actors: { lila: { at: 0.4, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'A messy nest full of shiny junk.' },
          { who: 'lila', pose: 'smile', text: 'A tin whistle! This must be Tam\'s.' }
        ],
        gives: { items: ['c2_whistle'], flags: ['c2_whistle'] } },
      c2_wreck: { bg: 'c2beach', title: 'Old wreck',
        actors: { lila: { at: 0.35, enter: 'slide-l' } },
        lines: [
          { who: 'say', text: 'An old boat lies on its side, half in the sand.' },
          { who: 'lila', pose: 'flat', text: 'The hole is small. I could squeeze in.' }
        ],
        choice: [
          { label: 'Squeeze in', note: '-10% HP', cost: { hp: 10 }, gives: { gold: 40, items: ['c2_crabshell'] }, say: 'Scrape! Ouch. But a coin box!' },
          { label: 'Walk round', say: 'You walk round the wreck.' }
        ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
