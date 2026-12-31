// Pip Star Crew data: chapter 3 story scenes, Salt Sea (Lumo's chapter). Owner: story job.
// Words: under 12 words a bubble, kid-safe. who: a hero, a person (ch3/people.js) or 'say' (a caption).
// Main (every path, in order): c3_market (the funny one: Squawk the parrot), c3_reader (Lumo joins), c3_drawing
// (Old Orla's drawing; Ice Gale, any order, given before the Wreck). Side: c3_stars (Kip and Lumo). Event:
// c3_tidepool. Boss: c3_wyrm before, c3_iknew after (Lumo's truth; ch3done). Job: c3_booksdone plays after the
// Books Overboard turn-in (Bex carries the books; Sun Lance). Old Orla passed away peacefully, years ago.
(function (root) {
  'use strict';
  var T = {
    file: 'scenes/ch3.js',
    scenes: {
      c3intro: { bg: 'saltsea', main: true, title: 'Chapter 3: Salt Sea',
        actors: { kip: { at: 0.22, enter: 'slide-l' }, bex: { at: 0.5, enter: 'slide-l' }, oda: { at: 0.78, enter: 'slide-r', from: 3 } },
        lines: [
          { who: 'say', text: 'Past the dunes, the ground turns white. A sea of salt.' },
          { who: 'bex', pose: 'smile', text: 'Mara gave us a copy of her old map.' },
          { who: 'kip', pose: 'open', text: 'The lab mark has words on it. Old machine words.' },
          { who: 'oda', pose: 'flat', text: 'Nobody in Ember Dome can read those.' },
          { who: 'bex', pose: 'smile', text: 'Mara says a reader lives in Saltmarket.' },
          { who: 'kip', pose: 'smile', text: 'A market on stilts, over salt? Let us go!' }
        ] },
      c3_market: { bg: 'market', main: true, title: 'Squawk',
        actors: { kip: { at: 0.2, enter: 'slide-l', to: 5 }, c3_squawk: { at: 0.5, enter: 'bounce', from: 1 }, bex: { at: 0.8, enter: 'slide-r', from: 4, to: 4 },
          c3_neri: { at: 0.8, enter: 'slide-r', from: 5 }, oda: { at: 0.2, enter: 'fade', from: 6 } },
        lines: [
          { who: 'say', text: 'Saltmarket. Stalls on tall stilts, ropes, and lots of noise.' },
          { who: 'c3_squawk', pose: 'open', text: 'Squawk! Snacks! Snacks! Lots of snacks!' },
          { who: 'kip', pose: 'open', text: 'Hey! That is my line!' },
          { who: 'c3_squawk', pose: 'smile', text: 'Squawk! That is my line!' },
          { who: 'bex', pose: 'smile', text: 'Ha! The bird got you, Kip.' },
          { who: 'c3_neri', pose: 'smile', text: 'That is Squawk. He copies everyone.' },
          { who: 'oda', pose: 'smile', text: 'Is there a reader of old words here?' },
          { who: 'c3_neri', pose: 'flat', text: 'Lumo, on the library boat. He is shy.' },
          { who: 'c3_squawk', pose: 'open', text: 'Squawk! Shy! Shy! Very shy!' }
        ] },
      c3_reader: { bg: 'library', main: true, title: 'The reader',
        actors: { lumo: { at: 0.5, enter: 'fade', from: 1 }, oda: { at: 0.22, enter: 'slide-l', from: 2 }, kip: { at: 0.78, enter: 'slide-r', from: 5, to: 6 },
          bex: { at: 0.78, enter: 'slide-r', from: 8 } },
        lines: [
          { who: 'say', text: 'A boat full of books. Someone hides behind a shelf.' },
          { who: 'lumo', pose: 'sad', text: 'Oh. Visitors. I... do not do crowds.' },
          { who: 'oda', pose: 'smile', text: 'We are only four. Can you read this?' },
          { who: 'say', text: 'Lumo looks at the map. His eyes go wide.' },
          { who: 'lumo', pose: 'open', text: 'It says "Garden Lab. The helper sleeps below."' },
          { who: 'kip', pose: 'open', text: 'A lab? My dad went looking for one.' },
          { who: 'lumo', pose: 'flat', text: 'A helper... I know a song about a helper.' },
          { who: 'lumo', pose: 'flat', text: 'The way to the lab is past the salt sea.' },
          { who: 'bex', pose: 'flat', text: 'The Salt Wyrm guards that sea. Everyone says so.' },
          { who: 'lumo', pose: 'smile', text: 'Then you need someone who reads its old signs.' },
          { who: 'lumo', pose: 'smile', text: 'May I come along? I can be brave. A bit.' },
          { who: 'say', text: 'Lumo joins the crew!' }
        ],
        gives: { join: ['lumo'], flags: ['c3_lumojoin'] } },
      c3_drawing: { cut: 'drawingMemory', bg: 'rail', main: true, title: 'The old drawing',
        actors: { lumo: { at: 0.5, enter: 'fade' }, oda: { at: 0.2, enter: 'slide-l', from: 2 }, kip: { at: 0.8, enter: 'slide-r', from: 5 } },
        lines: [
          { who: 'say', text: 'Dusk at the market rail. Lumo holds an old drawing.' },
          { who: 'lumo', pose: 'flat', text: 'Old Orla drew this. She was my teacher.' },
          { who: 'oda', pose: 'open', text: 'A garden machine, with a flower on its head.' },
          { who: 'lumo', pose: 'sad', text: 'She said it was a helper. A friendly one.' },
          { who: 'say', text: 'Lumo folds it away fast. He looks at the sea.' },
          { who: 'kip', pose: 'flat', text: 'Hey. You can tell us stuff. Any time.' },
          { who: 'lumo', pose: 'smile', text: 'Thanks. Kip, your Frost. Can I try something?' },
          { who: 'kip', pose: 'smile', text: 'Sure! Come stand right next to me.' },
          { who: 'say', text: 'Frost and wind spin up together. An ice storm!' },
          { who: 'lumo', pose: 'open', text: 'Ice Gale! It hits every foe at once.' },
          { who: 'say', text: 'New combo: Ice Gale. Put Frost and Gust side by side.' }
        ],
        gives: { book: ['icegale'], flags: ['c3_drawing'] } },
      c3_stars: { bg: 'nightsalt', title: 'Star watch',
        actors: { kip: { at: 0.3, enter: 'fade' }, lumo: { at: 0.7, enter: 'fade', from: 2 } },
        lines: [
          { who: 'say', text: 'Night on the salt. The stars look very close.' },
          { who: 'kip', pose: 'sad', text: 'My dad went to find a lab. Four years ago.' },
          { who: 'lumo', pose: 'sad', text: 'Old Orla passed away. Very old, very peaceful.' },
          { who: 'lumo', pose: 'flat', text: 'That was years ago. I still miss her.' },
          { who: 'kip', pose: 'flat', text: 'Missing someone is heavy. Want to share the heavy?' },
          { who: 'lumo', pose: 'smile', text: 'Yes. Half each. That is fair.' },
          { who: 'say', text: 'Kip finds a Star Tonic in his pack. He shares it.' }
        ],
        gives: { items: ['c3_tonic'], flags: ['c3_stars'] } },
      c3_tidepool: { bg: 'saltsea', title: 'Tide pool',
        actors: { kip: { at: 0.3, enter: 'fade' }, bex: { at: 0.7, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'A deep tide pool. Something shiny sits at the bottom.' },
          { who: 'bex', pose: 'smile', text: 'I can reach it. The salt will sting.' }
        ],
        choice: [
          { label: 'Reach in (-10% HP)', cost: { hp: 10 }, gives: { items: ['c3_pearl', 'c3_seagel'], gold: 60 }, say: 'Bex pulls up a pearl and a gel!' },
          { label: 'Walk round', say: 'You walk round the pool.' }
        ] },
      c3_wyrm: { cut: 'wyrmReveal', bg: 'keel', main: true, title: 'The Salt Wyrm',
        actors: { kip: { at: 0.15, enter: 'slide-l' }, lumo: { at: 0.38, enter: 'slide-l' }, bex: { at: 0.62, enter: 'slide-r' }, oda: { at: 0.85, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'The keel shakes. Salt pours down like snow.' },
          { who: 'say', text: 'The Salt Wyrm rises, crusted white, eyes like lamps.' },
          { who: 'lumo', pose: 'open', text: 'A root hums inside its crust. Like the others.' },
          { who: 'bex', pose: 'flat', text: 'That crust will shrug off my fists. I can tell.' },
          { who: 'kip', pose: 'smile', text: 'Then we freeze it. Lumo, next to me!' },
          { who: 'lumo', pose: 'smile', text: 'Ice Gale hits the head, tail and crust at once.' },
          { who: 'oda', pose: 'flat', text: 'Its wave hits hard. I will Guard and mend.' }
        ],
        gives: { book: ['icegale'] } },
      c3_iknew: { bg: 'rail', main: true, title: 'I knew',
        actors: { lumo: { at: 0.5, enter: 'fade', from: 2 }, oda: { at: 0.15, enter: 'slide-l', from: 6 }, bex: { at: 0.85, enter: 'slide-r', from: 7 },
          kip: { at: 0.3, enter: 'slide-l', from: 8 } },
        lines: [
          { who: 'say', text: 'The Salt Wyrm sinks into the salt, calm and sleepy.' },
          { who: 'say', text: 'In its crust: a key, and a root, now quiet.' },
          { who: 'lumo', pose: 'sad', text: 'I have to tell you something. I knew.' },
          { who: 'lumo', pose: 'sad', text: 'Old Orla helped build the Hush. Long ago.' },
          { who: 'lumo', pose: 'sad', text: 'It went wrong. They never taught it to share.' },
          { who: 'lumo', pose: 'sad', text: 'I was scared you would blame her.' },
          { who: 'oda', pose: 'smile', text: 'She tried to make a helper. That is kind.' },
          { who: 'bex', pose: 'smile', text: 'Family tells the truth. You just did.' },
          { who: 'kip', pose: 'smile', text: 'And now we know what the Hush was for.' },
          { who: 'lumo', pose: 'smile', text: 'Then let us teach it to share. Together.' },
          { who: 'say', text: 'The key starts the Salt Skiff. It sails for the lab.' }
        ],
        gives: { flags: ['ch3done', 'c3_truth'] } },
      c3_booksdone: { bg: 'saltsea', title: 'Books on the flats',
        actors: { bex: { at: 0.3, enter: 'slide-l' }, lumo: { at: 0.7, enter: 'slide-r', from: 1 } },
        lines: [
          { who: 'say', text: 'Back across the flats. Bex carries a tall stack of books.' },
          { who: 'lumo', pose: 'open', text: 'You do not have to carry all of them!' },
          { who: 'bex', pose: 'smile', text: 'Your books, my arms. Easy.' },
          { who: 'lumo', pose: 'smile', text: 'Then let me light up your fists. Orla wrote how.' },
          { who: 'say', text: 'Lumo sparks. Bex charges. Light bursts down the road.' },
          { who: 'bex', pose: 'smile', text: 'Sun Lance! Ha! I like this one.' },
          { who: 'say', text: 'New combo: Sun Lance. Put Spark and Charge side by side.' }
        ],
        gives: { book: ['sunlance'] } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
