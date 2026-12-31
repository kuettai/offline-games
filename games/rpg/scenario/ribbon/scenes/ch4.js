// Pip Ember & Ribbon: chapter 4 story scenes (The Shade Wood, Soren's road). Layered: background, actors, typed bubbles.
// Words: under 12 words a bubble, kid-safe, our own names; home is Cinder Vale. who: an actor id or 'say'.
// pose: flat | smile | sad | open | mad (+ 'curse': the Shade in him, a portrait hook, ENGINE-NEEDS A2).
// cut: a cut-scene id in cuts/ch4.js, played before the panels. c4_intro is the cross-cut page: Lila on stage, the same
// days (DESIGN 3: ch4 opens with one comic page of Lila). Bram joins in c4_meet (gives.join, CONTRACT.md 6).
(function (root) {
  'use strict';
  var T = {
    file: 'scenes/ch4.js',
    scenes: {
      c4_intro: { bg: 'c4cross', main: true, title: 'Chapter 4: The Shade Wood',
        actors: { lila: { at: 0.3, enter: 'bounce' }, soren: { at: 0.72, enter: 'fade', to: 1 } },
        lines: [
          { who: 'say', text: 'Bellmarch. The Grand Stage. A full house cheers.' },
          { who: 'lila', pose: 'smile', text: 'Dance, he said. So I dance. Every night.' },
          { who: 'lila', pose: 'sad', text: 'But where are you, Soren?' },
          { who: 'say', text: 'Far north, on the same night. A cold river bank.' },
          { who: 'soren', pose: 'flat', text: 'She is safe on her stage. Good. That was the deal.' },
          { who: 'soren', pose: 'sad', text: 'The hunters follow me. Not her.' },
          { who: 'say', text: 'Smoke rises from the pines. A camp?' }
        ] },
      c4_meet: { bg: 'c4camp', main: true, title: 'The exile camp',
        actors: { soren: { at: 0.28, enter: 'slide-l' }, bram: { at: 0.72, enter: 'slide-r', from: 2 } },
        lines: [
          { who: 'say', text: 'Old tents in the pines. Blue banners, faded and torn.' },
          { who: 'bram', pose: 'mad', text: 'Halt! Who walks into the Queen\'s camp?' },
          { who: 'soren', pose: 'open', text: 'The Queen\'s camp? Then you know her. Bram?' },
          { who: 'bram', pose: 'open', text: 'Prince Soren? Little Soren, with the wooden sword?' },
          { who: 'bram', pose: 'smile', text: 'We are her old guards. We never served Varek.' },
          { who: 'soren', pose: 'sad', text: 'They say I put her to sleep. I did not.' },
          { who: 'bram', pose: 'flat', text: 'I know, lad. My shield is yours again.' },
          { who: 'say', text: 'Bram joins! His shield hits count as Shield.' }
        ],
        gives: { join: ['bram'], items: ['bigsalve'] } },
      c4_wood: { bg: 'c4wood', main: true, title: 'The Shade Wood',
        actors: { soren: { at: 0.3, enter: 'fade' }, bram: { at: 0.7, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'The trees grow close. The light turns purple.' },
          { who: 'say', text: 'A voice like coals: "They called you traitor. Be angry."' },
          { who: 'soren', pose: 'curse', text: 'Stop it. Not now. Not here.' },
          { who: 'bram', pose: 'flat', text: 'Lad, your hand is glowing. Look at me.' },
          { who: 'bram', pose: 'smile', text: 'Breathe with me. In. Out. Hold fast.' },
          { who: 'soren', pose: 'flat', text: 'It is quiet again. How did you do that?' },
          { who: 'bram', pose: 'smile', text: 'Your mother taught me. She had the same glow.' },
          { who: 'say', text: 'Tip: Hold Fast ends Shaded. Gloom Wisps add Shade pips.' }
        ],
        gives: { flags: ['c4_wood'] } },
      c4_lullaby: { cut: 'c4Lullaby', bg: 'c4fire', main: true, title: 'The fire ring',
        actors: { soren: { at: 0.32, enter: 'fade' }, bram: { at: 0.7, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'A ring of stones. A small fire. Night in the wood.' },
          { who: 'soren', pose: 'sad', text: 'Mother sang by the fire when I was small.' },
          { who: 'soren', pose: 'flat', text: '"Little ember, sleep. The wood will keep you."' },
          { who: 'bram', pose: 'sad', text: 'She sang it to calm her own glow, lad.' },
          { who: 'soren', pose: 'open', text: 'Her own glow? She had a Shade too?' },
          { who: 'bram', pose: 'flat', text: 'The old shrine knows. The answers are there.' }
        ],
        gives: { flags: ['c4_song'], items: ['tea', 'tea'] } },
      c4_stag: { cut: 'c4Stag', bg: 'c4glade', main: true, title: 'The Hollow Stag',
        actors: { soren: { at: 0.28, enter: 'slide-l' }, bram: { at: 0.48, enter: 'slide-l' } },
        lines: [
          { who: 'say', text: 'Blue lanterns float in the glade. They are antlers.' },
          { who: 'say', text: 'A huge stag steps out. Its chest is empty.' },
          { who: 'bram', pose: 'flat', text: 'The Hollow Stag. It eats lost anger in the wood.' },
          { who: 'soren', pose: 'mad', text: 'Then it will find plenty of mine.' },
          { who: 'say', text: 'Tip: cut the Lanterns, or Undo the Stag before Blue Fire.' }
        ] },
      c4_stagwon: { bg: 'c4glade', main: true, title: 'Quiet glade',
        actors: { soren: { at: 0.35, enter: 'fade' }, bram: { at: 0.65, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'The blue lanterns go out, one by one.' },
          { who: 'bram', pose: 'smile', text: 'You stayed calm. Even when it called you.' },
          { who: 'soren', pose: 'smile', text: 'I heard your voice. "Hold fast."' },
          { who: 'say', text: 'One antler is left on the moss. A fine shield horn.' }
        ],
        gives: { flags: ['c4_stag'] } },
      c4_shade: { cut: 'c4Shade', bg: 'c4shrine', main: true, title: 'The Shade',
        actors: { soren: { at: 0.26, enter: 'slide-l' }, bram: { at: 0.44, enter: 'slide-l' }, c4_shadow: { at: 0.76, enter: 'fade', to: 4 } },
        lines: [
          { who: 'say', text: 'The inner shrine. A dark mirror stands by the altar.' },
          { who: 'say', text: 'Soren\'s reflection steps out of it. Ember eyes.' },
          { who: 'c4_shadow', pose: 'mad', text: 'You run. You hide. Let me fight for you.' },
          { who: 'soren', pose: 'mad', text: 'You are not me.' },
          { who: 'c4_shadow', pose: 'smile', text: 'I am all you will not feel. Feed me.' },
          { who: 'bram', pose: 'flat', text: 'Do not feed it, lad. Hold it. Like your mother.' },
          { who: 'say', text: 'Tip: each Surge makes it stronger. Calm moves cut two Knots.' }
        ] },
      c4_truth: { bg: 'c4dawn', main: true, title: 'The Old Ferry, at dawn',
        actors: { soren: { at: 0.3, enter: 'fade' }, bram: { at: 0.5, enter: 'fade' }, c4_shadow: { at: 0.76, enter: 'fade', to: 4 } },
        lines: [
          { who: 'say', text: 'The Shade kneels. Its ember eyes grow soft.' },
          { who: 'c4_shadow', pose: 'flat', text: 'I guard your family. I always have.' },
          { who: 'c4_shadow', pose: 'sad', text: 'Anger makes me wild. Calm makes me a shield.' },
          { who: 'soren', pose: 'open', text: 'Then Varek has one too. That is why he was afraid.' },
          { who: 'soren', pose: 'flat', text: 'He took the throne because his Shade scared him.' },
          { who: 'say', text: 'The Shade fades into his hand. The cracks glow warm.' },
          { who: 'say', text: 'Dawn. Soren and Bram reach the Old Ferry.' },
          { who: 'soren', pose: 'smile', text: 'A ship comes up the river. Pink sails?' }
        ],
        gives: { flags: ['c4done'] } },
      // route-map events (no dead-end costs): a fixed gift, or a fixed choice with one free pick
      c4_blind: { bg: 'c4wood', title: "Hunters' blind",
        actors: { soren: { at: 0.35, enter: 'fade' }, bram: { at: 0.6, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'A hunters\' hide of branches. Nobody home.' },
          { who: 'bram', pose: 'flat', text: 'Varek\'s hunters. They left in a hurry.' }
        ],
        choice: [
          { label: 'Search the hide', gives: { items: ['bigsalve', 'tea'], gold: 200, flags: ['c4_blind'] }, say: 'A pack of salves and a purse of coins.' },
          { label: 'Walk on', note: 'Come back later', say: 'You leave the hide alone.' }
        ] },
      c4_oak: { bg: 'c4wood', title: 'Fallen oak',
        actors: { soren: { at: 0.4, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'A giant oak lies across the path. Moss everywhere.' },
          { who: 'say', text: 'Under the roots, pale leaves glow like little moons.' },
          { who: 'soren', pose: 'smile', text: 'Moon Herbs. Wren will be pleased.' }
        ],
        gives: { items: ['c4_herb'], flags: ['c4_herbs'] } },
      c4_stones: { bg: 'c4wood', title: 'Standing stones',
        actors: { soren: { at: 0.35, enter: 'slide-l' }, bram: { at: 0.62, enter: 'slide-l' } },
        lines: [
          { who: 'say', text: 'Five tall stones in a ring. One has a carved crown.' },
          { who: 'bram', pose: 'flat', text: 'Old guards trained here. Hard work, good pay.' }
        ],
        choice: [
          { label: 'Train at the stones', note: '-15% HP', cost: { hp: 15 }, gives: { gold: 300, items: ['c4_shrinebell'] }, say: 'Sore arms. But a bell and coins sit on the crown stone.' },
          { label: 'Rest and walk on', say: 'You walk round the ring.' }
        ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
