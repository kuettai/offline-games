// Pip Star Crew data: chapter 1 story scenes (layered: background, actors, typed bubbles). Owner: story job.
// Words: short (under 12 words a bubble), kid-safe. who: an actor id or 'say' (a caption, no tail).
// actors: { id: { at: 0..1 across, enter: slide-l | slide-r | fade | bounce, from: first line, to: last line } }
// pose: flat | smile | sad | open | mad. cut: a cut-scene id (cuts/*.js) played before the panels. gives: { book: [combo], flags: [..], items: [..], gold } when the scene ends.
(function (root) {
  'use strict';
  var T = {
    file: 'scenes/ch1.js',
    scenes: {
      intro: { bg: 'dome', main: true, title: 'Chapter 1: Dry Wells',
        actors: { kip: { at: 0.3, enter: 'slide-l', from: 1 }, oda: { at: 0.72, enter: 'slide-r', from: 3 } },
        lines: [
          { who: 'say', text: 'Ember Dome. Two small suns. One big problem.' },
          { who: 'kip', pose: 'open', text: 'The wells are dry. All of them!' },
          { who: 'kip', pose: 'flat', text: 'No water, no air plants. No air.' },
          { who: 'oda', pose: 'flat', text: 'The pipes all lead to the Old Pump Works.' },
          { who: 'kip', pose: 'smile', text: 'Then we go down there. Today.' },
          { who: 'oda', pose: 'smile', text: 'I bring the wrench. You bring the jokes.' }
        ] },
      goggles: { cut: 'gogglesMemory', bg: 'well', main: true, title: 'The goggles',
        actors: { kip: { at: 0.32, enter: 'fade' }, oda: { at: 0.72, enter: 'slide-r', from: 2 } },
        lines: [
          { who: 'say', text: 'The old well at the edge of town.' },
          { who: 'kip', pose: 'sad', text: 'Dad used to fix this pump.' },
          { who: 'oda', pose: 'flat', text: 'You still wear his goggles strap.' },
          { who: 'kip', pose: 'sad', text: 'He went to find an old lab. Four years ago.' },
          { who: 'oda', pose: 'smile', text: 'Then let us fix his well for him.' },
          { who: 'kip', pose: 'smile', text: 'Yeah. Let us go!' }
        ] },
      roots: { cut: 'golemReveal', bg: 'pumps', main: true, title: 'Quiet roots',
        actors: { kip: { at: 0.3, enter: 'slide-l' }, oda: { at: 0.7, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'Deep in the Pump Works, roots hum in the pipes.' },
          { who: 'oda', pose: 'open', text: 'Roots? Down here? They are drinking the wells.' },
          { who: 'say', text: 'Oda touches a root. It goes quiet.' },
          { who: 'kip', pose: 'open', text: 'How did you do that?' },
          { who: 'oda', pose: 'flat', text: 'I do not know. Something big is waking up.' },
          { who: 'kip', pose: 'flat', text: 'That valve arm makes the steam. My Frost can slow it.' },
          { who: 'oda', pose: 'smile', text: 'And my Ward can hold it still. Side by side!' },
          { who: 'say', text: 'New combo: Freeze Lock. Put Frost and Ward next to each other.' }
        ],
        gives: { book: ['freezelock'] } },
      hush: { bg: 'pumps', main: true, title: 'Hush',
        actors: { kip: { at: 0.3, enter: 'bounce' }, oda: { at: 0.7, enter: 'bounce' } },
        lines: [
          { who: 'say', text: 'The Pump Golem powers down with a long sigh.' },
          { who: 'kip', pose: 'smile', text: 'We did it! Hear that? Water!' },
          { who: 'say', text: 'Far below, a root whispers one word.' },
          { who: 'say', text: '"Hush."' },
          { who: 'oda', pose: 'sad', text: 'It is not over. The roots go deeper.' },
          { who: 'kip', pose: 'flat', text: 'Then so do we. Together.' }
        ],
        gives: { flags: ['ch1done'] } },
      // route-map events (DESIGN: no dead-end costs). choice: shown after the last line.
      dunes: { bg: 'dunes', title: 'Loose sand',
        actors: { kip: { at: 0.3, enter: 'slide-l' }, oda: { at: 0.72, enter: 'slide-r', from: 2 } },
        lines: [
          { who: 'say', text: 'The sand slides under your boots.' },
          { who: 'kip', pose: 'open', text: 'Look! A crate corner sticks out.' },
          { who: 'oda', pose: 'flat', text: 'Digging in this heat will tire us out.' },
          { who: 'kip', pose: 'smile', text: 'Or we walk round. Your call!' }
        ],
        choice: [
          { label: 'Dig it out (-10% HP)', note: 'See what is under the sand', cost: { hp: 10 }, gives: { items: ['tamcrate'], flags: ['tamcrate'], gold: 25 }, say: 'You dig out a crate and 25 gold!' },
          { label: 'Walk round', note: 'No cost. You can come back.', say: 'You walk round the soft sand. The crate can wait.' }
        ] },
      shade: { bg: 'shade', title: 'Windmill shade',
        actors: { kip: { at: 0.3, enter: 'slide-l' }, oda: { at: 0.72, enter: 'bounce', from: 2 } },
        lines: [
          { who: 'say', text: 'The windmills hum. Something shines in the sand.' },
          { who: 'kip', pose: 'open', text: 'Small goggles! These must be Pell\'s.' },
          { who: 'oda', pose: 'smile', text: 'Let us take them back to him.' }
        ],
        gives: { flags: ['goggles'], items: ['goggles'] } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
