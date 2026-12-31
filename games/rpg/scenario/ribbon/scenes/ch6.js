// Pip Ember & Ribbon: chapter 6 story scenes, War Drums (all four heroes; DESIGN 3 line 6). Layered: bg, actors, bubbles.
// Words: under 12 words a bubble, kid-safe, our own names; home is Cinder Vale. who: an actor id or 'say'.
// Main (route map, in order): c6_drums, c6_bram. Open: c6_intro (the reunion at the Old Ferry, maps.ch6.open).
// Dungeons: c6_tortoise / c6_shellbroke (the mid boss), c6_hask / c6_spare (the end boss; c6_spare plays cut c6Dance
// and sets c6done). Events: c6_well, c6_supply (the post job), c6_banner.
(function (root) {
  'use strict';
  var T = {
    file: 'scenes/ch6.js',
    scenes: {
      c6_intro: { bg: 'ferry', main: true, title: 'Chapter 6: War Drums',
        actors: { soren: { at: 0.15, enter: 'slide-l' }, bram: { at: 0.36, enter: 'slide-l', from: 1 }, lila: { at: 0.64, enter: 'slide-r', from: 3 },
          dob: { at: 0.85, enter: 'slide-r', from: 4 } },
        lines: [
          { who: 'say', text: 'The Old Ferry, at dawn. Mist on the river.' },
          { who: 'say', text: 'A food ship bumps the pier. A girl jumps down.' },
          { who: 'lila', pose: 'open', text: 'Soren?! You found me. Like your note said!' },
          { who: 'soren', pose: 'smile', text: 'Dance, I said. I heard you did. All of Bellmarch heard.' },
          { who: 'dob', pose: 'smile', text: 'Ba-dum! I am here too. Hello! Who is the big one?' },
          { who: 'bram', pose: 'smile', text: 'Bram, of the Queen\'s guard. I watch the prince\'s back.' },
          { who: 'lila', pose: 'smile', text: 'Four of us now. Where to?' },
          { who: 'soren', pose: 'flat', text: 'North, to Thornfield. Two armies wait there.' }
        ] },
      c6_drums: { bg: 'hill', main: true, title: 'Drum hill',
        actors: { soren: { at: 0.2, enter: 'fade' }, bram: { at: 0.45, enter: 'slide-l', from: 1 }, lila: { at: 0.7, enter: 'slide-r', from: 2 },
          dob: { at: 0.88, enter: 'slide-r', from: 4 } },
        lines: [
          { who: 'say', text: 'From the hill: two camps, two walls of spears.' },
          { who: 'say', text: 'War drums boom across the wheat.' },
          { who: 'bram', pose: 'sad', text: 'That grey banner. That is Hask\'s banner.' },
          { who: 'soren', pose: 'flat', text: 'Varek\'s general? You know him?' },
          { who: 'bram', pose: 'sad', text: 'Once he was my shield brother. My best friend.' },
          { who: 'dob', pose: 'open', text: 'And what is that? A hill with legs?' },
          { who: 'say', text: 'A Siege Tortoise lumbers into the field, a catapult on its back.' },
          { who: 'lila', pose: 'flat', text: 'First the camp. Then we stop that thing.' }
        ] },
      c6_tortoise: { bg: 'field', main: true, title: 'The Siege Tortoise',
        actors: { dob: { at: 0.25, enter: 'slide-l' }, bram: { at: 0.5, enter: 'slide-l', from: 1 } },
        lines: [
          { who: 'say', text: 'The ground shakes. The Siege Tortoise turns its huge head.' },
          { who: 'dob', pose: 'open', text: 'Its shell is as big as a house!' },
          { who: 'bram', pose: 'flat', text: 'The Catapult first. Then crack the Shell.' },
          { who: 'say', text: 'Tip: Drum and Frost cut the Shell. Ember and Gale, the Catapult.' }
        ] },
      c6_shellbroke: { bg: 'field', main: true, title: 'Shell In',
        actors: { dob: { at: 0.3, enter: 'bounce' }, lila: { at: 0.7, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'The Catapult snaps. The tortoise rolls on its back.' },
          { who: 'say', text: 'It waves its feet, then flips back and plods away.' },
          { who: 'dob', pose: 'smile', text: 'Bye, big fellow! Find a nice pond!' },
          { who: 'lila', pose: 'smile', text: 'Not one stone hit the camp. Well done, Dob.' }
        ],
        gives: { flags: ['c6_shell'], items: ['bigsalve'] } },
      c6_bram: { bg: 'campfire', main: true, title: 'Night fire',
        actors: { bram: { at: 0.3, enter: 'fade' }, soren: { at: 0.7, enter: 'fade', from: 1 }, lila: { at: 0.5, enter: 'slide-r', from: 4 } },
        lines: [
          { who: 'say', text: 'A small fire on the hill. The camp sleeps below.' },
          { who: 'bram', pose: 'sad', text: 'Hask and I guarded the Queen for twenty years.' },
          { who: 'bram', pose: 'flat', text: 'When she fell asleep, he swore to Varek. I ran.' },
          { who: 'soren', pose: 'flat', text: 'He is not a bad man. He is a scared one.' },
          { who: 'bram', pose: 'sad', text: 'Like your brother. Like all of us, that night.' },
          { who: 'lila', pose: 'open', text: 'Then do not beat him. Stop him. I have an idea.' },
          { who: 'lila', pose: 'smile', text: 'Soldiers march to drums. What if the drums play a dance?' }
        ] },
      c6_hask: { bg: 'front', main: true, title: 'The Valley Front',
        actors: { c6_hask: { at: 0.75, enter: 'slide-r' }, bram: { at: 0.25, enter: 'slide-l', from: 1 }, soren: { at: 0.45, enter: 'slide-l', from: 2 } },
        lines: [
          { who: 'say', text: 'Spears on both sides. A grey-bearded general steps out.' },
          { who: 'c6_hask', pose: 'flat', text: 'Bram. So you chose the prince.' },
          { who: 'bram', pose: 'flat', text: 'I chose the Queen. Same as you did, once.' },
          { who: 'c6_hask', pose: 'mad', text: 'The Queen sleeps! Varek holds the crown. I follow the crown.' },
          { who: 'soren', pose: 'flat', text: 'Then fight us, not these soldiers. Just us.' },
          { who: 'say', text: 'Tip: Shield and Fan cut his Knots. Undo him before Charge!' }
        ] },
      c6_spare: { cut: 'c6Dance', bg: 'front', main: true, title: 'The dance on the field',
        actors: { c6_hask: { at: 0.8, enter: 'fade' }, bram: { at: 0.6, enter: 'slide-l' }, lila: { at: 0.4, enter: 'bounce', from: 3 },
          dob: { at: 0.2, enter: 'slide-l', from: 4 } },
        lines: [
          { who: 'say', text: 'Hask raises his spear one last time.' },
          { who: 'say', text: 'Bram lowers his shield. He does not lift it again.' },
          { who: 'c6_hask', pose: 'sad', text: 'Bram... you old fool. I cannot hit an open friend.' },
          { who: 'dob', pose: 'smile', text: 'Now, Lila! Ba-dum, ba-dum, ba-DUM!' },
          { who: 'say', text: 'Lila dances in the gap between the two armies.' },
          { who: 'say', text: 'One by one, the soldiers put down their spears.' },
          { who: 'c6_hask', pose: 'smile', text: 'Well. I have not seen a dance in a long time.' },
          { who: 'c6_hask', pose: 'flat', text: 'Go home to Cinder Vale, prince. My army will follow you.' },
          { who: 'lila', pose: 'smile', text: 'Not an army. Just people walking home.' }
        ],
        gives: { flags: ['c6done'], items: ['bigsalve', 'bigsalve'] } },
      // route-map events (no dead-end costs): a fixed gift, or a fixed choice with one free pick
      c6_well: { bg: 'well', title: 'Old well',
        actors: { dob: { at: 0.35, enter: 'slide-l' }, lila: { at: 0.65, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'An old stone well by the road. The rope is frayed.' },
          { who: 'dob', pose: 'smile', text: 'I bet there is treasure at the bottom!' }
        ],
        choice: [
          { label: 'Climb down', note: '-10% HP', cost: { hp: 10 }, gives: { gold: 600, items: ['c6_valecharm'] }, say: 'Splash! Cold! But there is a charm on a ledge.' },
          { label: 'Drink and go', gives: { items: ['tea'] }, say: 'Sweet, cold water. Someone left tea leaves by the bucket.' }
        ] },
      c6_supply: { bg: 'wagon', title: 'Post wagon',
        actors: { bram: { at: 0.35, enter: 'slide-l' }, soren: { at: 0.65, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'A post wagon sits in the mud, one wheel stuck.' },
          { who: 'bram', pose: 'smile', text: 'Stand back, prince. This is a job for a shield arm.' },
          { who: 'say', text: 'Bram lifts. The wheel pops free. A sack of letters falls out.' },
          { who: 'soren', pose: 'smile', text: 'Letters for the camp. Ivy will want these.' }
        ],
        gives: { items: ['c6_letters'], flags: ['c6_letters'] } },
      c6_banner: { bg: 'hill', title: 'Torn banner',
        actors: { soren: { at: 0.4, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'A torn Cinder Vale banner lies in the thorns.' },
          { who: 'soren', pose: 'sad', text: 'Mother\'s ember-and-crown. It should not lie in the mud.' }
        ],
        choice: [
          { label: 'Pull it free', note: '-10% HP', cost: { hp: 10 }, gives: { items: ['c6_fieldcoat'], gold: 300, flags: ['c6_banner'] }, say: 'Thorns scratch. Under the banner: a folded coat and a purse.' },
          { label: 'Leave it', note: 'Come back later', say: 'You walk on, but you look back once.' }
        ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
