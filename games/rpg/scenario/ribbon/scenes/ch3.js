// Pip Ember & Ribbon: chapter 3 story scenes (layered: background, actors, typed bubbles). Owner: the ch2-3 line.
// Words: under 12 words a bubble, kid-safe, our own names; Soren's home is Cinder Vale. who: an actor id or 'say'.
// pose: flat | smile | sad | open | mad (+ 'curse': the Shade wakes). cut: a cut-scene id in cuts/ch3.js.
// c3_dob is the look mock's comic page "Dob catches up" (look/src/panels.js), word for word.
(function (root) {
  'use strict';
  var T = {
    file: 'scenes/ch3.js',
    scenes: {
      c3_intro: { cut: 'c3Meeting', bg: 'c3beach', main: true, title: 'Chapter 3: The Coast Road',
        actors: { lila: { at: 0.3, enter: 'slide-l' }, soren: { at: 0.72, enter: 'bounce', to: 1 } },
        lines: [
          { who: 'say', text: 'Pell beach, morning. The stranger wakes with a start.' },
          { who: 'soren', pose: 'open', text: 'Sorry! I thought you were a hunter.' },
          { who: 'lila', pose: 'mad', text: 'You nearly cut my fan in half!' },
          { who: 'soren', pose: 'sad', text: 'I am Soren. From Cinder Vale, far north.' },
          { who: 'lila', pose: 'flat', text: 'And you need to hide. In a crowd, maybe?' },
          { who: 'soren', pose: 'flat', text: 'A big crowd. A city.' },
          { who: 'lila', pose: 'smile', text: 'I am going to Bellmarch. I need a guard.' },
          { who: 'lila', pose: 'smile', text: 'You owe me a fan. So now you are my guard!' }
        ] },
      c3_dob: { bg: 'c3road', main: true, title: 'Dob catches up',
        actors: { soren: { at: 0.22, enter: 'slide-l' }, lila: { at: 0.45, enter: 'slide-l' }, dob: { at: 0.78, enter: 'bounce', from: 3 } },
        lines: [
          { who: 'say', text: 'The coast road. Pell is far behind.' },
          { who: 'soren', pose: 'flat', text: 'Stop. Something is following us.' },
          { who: 'lila', pose: 'open', text: 'Bandits? Already?' },
          { who: 'say', text: 'BUM. BUM. BUM-BUM-BUM! A drum comes round the bend.' },
          { who: 'dob', pose: 'open', text: 'LILAAA! Wait for meee!' },
          { who: 'lila', pose: 'open', text: 'Dob?! You ran all the way from Pell?' },
          { who: 'dob', pose: 'smile', text: 'Every dancer needs a drum. I am the drum!' },
          { who: 'soren', pose: 'sad', text: 'He is very loud for a secret trip.' },
          { who: 'dob', pose: 'smile', text: 'Loud is my best skill. BUM!' },
          { who: 'lila', pose: 'smile', text: 'Fine. Welcome to the show, Dob.' },
          { who: 'say', text: 'Dob joins the party.' }
        ],
        gives: { join: ['dob'], flags: ['c3_dob'] } },
      c3_moss: { cut: 'c3Moss', bg: 'c3camp', main: true, title: 'The bandit camp',
        actors: { soren: { at: 0.22, enter: 'slide-l' }, lila: { at: 0.45, enter: 'slide-l' }, dob: { at: 0.68, enter: 'slide-l' } },
        lines: [
          { who: 'say', text: 'Tents across the road. A fire. A huge, mossy man.' },
          { who: 'say', text: 'Big Moss, chief of the coast road bandits.' },
          { who: 'dob', pose: 'open', text: 'He is as big as a tree!' },
          { who: 'soren', pose: 'mad', text: 'Then we cut him down like one.' },
          { who: 'lila', pose: 'flat', text: 'Soren. Your hand is glowing. Stay calm.' },
          { who: 'say', text: 'New: Pass the Beat. Lila gives her Steps to a friend.' },
          { who: 'say', text: 'New: Calm Step. It ends Shaded on one hero.' }
        ] },
      c3_gates: { bg: 'c3city', main: true, title: 'Bellmarch gates',
        actors: { soren: { at: 0.22, enter: 'fade' }, lila: { at: 0.5, enter: 'fade' }, dob: { at: 0.75, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'Big Moss runs off into the woods, moss and all.' },
          { who: 'say', text: 'Ahead: Bellmarch, the stage city on the bay.' },
          { who: 'lila', pose: 'open', text: 'Look at the lights! It is bigger than ten Pells!' },
          { who: 'say', text: 'On the gate, a paper: WANTED. A prince with a sword.' },
          { who: 'soren', pose: 'sad', text: 'That drawing is me. Varek wants me found.' },
          { who: 'dob', pose: 'smile', text: 'It looks nothing like you. Your nose is nicer.' }
        ],
        gives: { flags: ['c3_mossdown'] } },
      c3_audition: { bg: 'c3stage', main: true, title: 'The Grand Stage',
        actors: { lila: { at: 0.5, enter: 'bounce' }, ostra: { at: 0.8, enter: 'slide-r' }, fenn: { at: 0.2, enter: 'slide-l' } },
        lines: [
          { who: 'say', text: 'Audition night. Forty dancers. One stage.' },
          { who: 'fenn', pose: 'open', text: 'Lila of Pell! You are next!' },
          { who: 'say', text: 'Lila dances. The fans fly. Dob drums from the wings.' },
          { who: 'say', text: 'The hall goes quiet. Then it roars.' },
          { who: 'ostra', pose: 'smile', text: 'Wonderful. You are my new star, Lila of Pell.' },
          { who: 'lila', pose: 'smile', text: 'Me? On the Grand Stage? Really?' },
          { who: 'ostra', pose: 'flat', text: 'Sign here, dear. We open in seven days.' }
        ],
        gives: { flags: ['c3_audition'], gold: 200 } },
      c3_grell: { cut: 'c3Grell', bg: 'c3roof', main: true, title: 'Hunter Thorne',
        actors: { soren: { at: 0.25, enter: 'slide-l' }, lila: { at: 0.5, enter: 'slide-l' } },
        lines: [
          { who: 'say', text: 'Night. A crossbow clicks on the rooftop.' },
          { who: 'say', text: 'A long coat. A net on his belt. Two hounds.' },
          { who: 'soren', pose: 'flat', text: 'A hunter. One of Varek\'s.' },
          { who: 'lila', pose: 'mad', text: 'He is my guard. You cannot have him!' },
          { who: 'say', text: 'Tip: break a hound, or cut six Knots before Pack Hunt.' }
        ] },
      c3_split: { bg: 'c3inn', main: true, title: 'The note',
        actors: { soren: { at: 0.3, enter: 'fade' }, lila: { at: 0.7, enter: 'fade', to: 3 } },
        lines: [
          { who: 'say', text: 'Thorne limps off over the roofs. "There will be more of us."' },
          { who: 'say', text: 'Late that night, at the Gull Inn.' },
          { who: 'soren', pose: 'sad', text: 'More hunters will come. They will find her too.' },
          { who: 'soren', pose: 'flat', text: 'She has her stage now. I will not spoil it.' },
          { who: 'say', text: 'At dawn, Lila finds a note by the window.' },
          { who: 'lila', pose: 'sad', text: '"Dance. I will find you." Soren...' },
          { who: 'say', text: 'Soren walks north alone, into the Shade Wood.' }
        ],
        gives: { away: ['soren'], items: ['c3_note'], flags: ['c3_grell', 'c3done'] } },
      // route-map events (no dead-end costs): a fixed gift, or a fixed choice with one free pick
      c3_milestone: { bg: 'c3road', title: 'Old milestone',
        actors: { soren: { at: 0.35, enter: 'fade' }, lila: { at: 0.65, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'An old carved stone: BELLMARCH, 3 DAYS.' },
          { who: 'soren', pose: 'smile', text: 'Travellers leave gifts here. For luck.' }
        ],
        gives: { items: ['tea', 'salve'], flags: ['c3_milestone'] } },
      c3_street: { bg: 'c3city', title: 'Street show',
        actors: { lila: { at: 0.4, enter: 'fade' }, dob: { at: 0.65, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'A busy corner. People stop and look at Lila\'s fans.' },
          { who: 'dob', pose: 'smile', text: 'A little show? For practice? BUM!' }
        ],
        choice: [
          { label: 'Dance a little', note: '-10% HP', cost: { hp: 10 }, gives: { gold: 80, items: ['c3_paperstar'] }, say: 'Tired feet, but a hat full of coins!' },
          { label: 'Walk on', say: 'Not today. You walk on.' }
        ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
