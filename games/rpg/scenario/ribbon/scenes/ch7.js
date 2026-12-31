// Pip Ember & Ribbon: chapter 7 story scenes, The Last Stage (all four heroes, then the Queen; DESIGN 3 line 7).
// Words: under 12 words a bubble, kid-safe, our own names; home is Cinder Vale; the crown seat is never named by the
// source word. who: an actor id or 'say'. Main (route map, in order): c7_road, c7_gate. Open: c7_intro.
// Dungeons: c7_twins / c7_gateopen (mid boss); c7_varek (before the last boss), c7_storm (between forms: cut c7Storm, the
// Queen wakes and joins). Ending, in order (maps.ch7.ending): c7_quiet (sets c7done), c7_forgive (Varek is forgiven and
// leaves), c7_festival, c7_sill (cut c7Dawn, the last shot). Optional: c7_shoal / c7_shoalwon, c7_kiln / c7_kilnwon.
// Events: c7_market, c7_bells (the bell job), c7_letter.
(function (root) {
  'use strict';
  var T = {
    file: 'scenes/ch7.js',
    scenes: {
      c7_intro: { bg: 'vale', main: true, title: 'Chapter 7: The Last Stage',
        actors: { soren: { at: 0.15, enter: 'slide-l' }, lila: { at: 0.38, enter: 'slide-l', from: 2 }, dob: { at: 0.62, enter: 'slide-r', from: 3 },
          bram: { at: 0.85, enter: 'slide-r', from: 4 } },
        lines: [
          { who: 'say', text: 'The King Road. Behind them, a whole army walks home.' },
          { who: 'say', text: 'Nobody carries a spear. Somebody is singing.' },
          { who: 'soren', pose: 'flat', text: 'Cinder Vale is two days away. My home.' },
          { who: 'lila', pose: 'smile', text: 'Is it pretty? Tell me it is pretty.' },
          { who: 'soren', pose: 'smile', text: 'Red roofs, a big lake, the old keep on its hill.' },
          { who: 'dob', pose: 'smile', text: 'And a stage? Lila needs a stage.' },
          { who: 'bram', pose: 'flat', text: 'Varek is in that keep. And the Queen, still asleep.' }
        ] },
      c7_road: { bg: 'road', main: true, title: 'Hill road',
        actors: { soren: { at: 0.3, enter: 'fade' }, bram: { at: 0.7, enter: 'slide-r', from: 1 } },
        lines: [
          { who: 'say', text: 'At the top of the hill, Cinder Vale comes into view.' },
          { who: 'say', text: 'Black smoke curls round the keep. Husks walk the walls.' },
          { who: 'bram', pose: 'sad', text: 'The Shade fills the keep. His fear feeds it.' },
          { who: 'soren', pose: 'flat', text: 'Then we bring him something else. Calm.' }
        ] },
      c7_gate: { bg: 'gate', main: true, title: 'The great gate',
        actors: { soren: { at: 0.2, enter: 'slide-l' }, lila: { at: 0.45, enter: 'slide-l', from: 1 }, dob: { at: 0.7, enter: 'slide-r', from: 2 },
          bram: { at: 0.88, enter: 'slide-r', from: 3 } },
        lines: [
          { who: 'say', text: 'The great gate of Cinder Keep. Shut, and chained.' },
          { who: 'dob', pose: 'open', text: 'Knock knock? Anybody home?' },
          { who: 'lila', pose: 'smile', text: 'We go in through the low floors, then up.' },
          { who: 'soren', pose: 'flat', text: 'Floor by floor, to the crown hall. Together.' }
        ] },
      c7_twins: { bg: 'gate', main: true, title: 'The Twin Gate Knights',
        actors: { soren: { at: 0.25, enter: 'slide-l' }, bram: { at: 0.5, enter: 'slide-l', from: 1 } },
        lines: [
          { who: 'say', text: 'Two tall knights stand before the inner gate.' },
          { who: 'say', text: 'One white, one black. One great chain links them.' },
          { who: 'bram', pose: 'flat', text: 'Break one and the Cross Cut stops. Watch the chain.' },
          { who: 'say', text: 'Tip: White fears Sword and Frost. Black fears Ember and Fan.' }
        ] },
      c7_gateopen: { bg: 'keep', main: true, title: 'The way up',
        actors: { dob: { at: 0.3, enter: 'bounce' }, soren: { at: 0.7, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'The chain snaps. The knights fall into empty armour.' },
          { who: 'say', text: 'A big iron key rolls across the floor.' },
          { who: 'dob', pose: 'smile', text: 'Got it! The Gate Key. Up we go!' },
          { who: 'soren', pose: 'flat', text: 'The high floors. Varek is at the top.' }
        ],
        gives: { flags: ['c7_gatekey'] } },
      c7_varek: { bg: 'throne', main: true, title: 'The crown hall',
        actors: { varek: { at: 0.75, enter: 'fade' }, soren: { at: 0.25, enter: 'slide-l', from: 1 }, lila: { at: 0.45, enter: 'slide-l', from: 5 } },
        lines: [
          { who: 'say', text: 'The crown hall. Varek sits on the crown seat, alone.' },
          { who: 'varek', pose: 'mad', text: 'Soren. You came back. The river did not keep you.' },
          { who: 'soren', pose: 'flat', text: 'I came for Mother. And for you, brother.' },
          { who: 'varek', pose: 'sad', text: 'The Shade woke in me that night. I was so scared.' },
          { who: 'varek', pose: 'mad', text: 'If I let go of the crown, it burns everyone!' },
          { who: 'soren', pose: 'flat', text: 'I have it too. It is a guard spirit. It can rest.' },
          { who: 'varek', pose: 'mad', text: 'Then show me! Show me with your sword!' },
          { who: 'say', text: 'Tip: Sword and Gale cut his Knots. Black Ember fills your Shade.' }
        ] },
      c7_storm: { cut: 'c7Storm', bg: 'roof', main: true, title: 'The Shade Storm',
        actors: { soren: { at: 0.2, enter: 'fade' }, lila: { at: 0.4, enter: 'fade', from: 1 }, queen: { at: 0.8, enter: 'slide-r', from: 4 } },
        lines: [
          { who: 'say', text: 'Varek falls to one knee. Black ember pours out of him.' },
          { who: 'say', text: 'It rises over the roof: a storm with eyes of fire.' },
          { who: 'say', text: 'Far below, in a quiet room, the Queen opens her eyes.' },
          { who: 'say', text: 'The storm has let her go.' },
          { who: 'queen', pose: 'open', text: 'Soren! Varek! My boys, where are you?' },
          { who: 'soren', pose: 'open', text: 'Mother? You are awake!' },
          { who: 'queen', pose: 'flat', text: 'I know this storm. Sing it the old lullaby. I will help.' },
          { who: 'say', text: 'The Queen joins the fight!' },
          { who: 'say', text: 'Tip: Calm Step and Still Dance in one round quiet it.' }
        ] },
      c7_quiet: { bg: 'roof', main: true, title: 'Quiet',
        actors: { soren: { at: 0.25, enter: 'fade' }, lila: { at: 0.45, enter: 'fade', from: 1 }, varek: { at: 0.75, enter: 'fade', from: 3 } },
        lines: [
          { who: 'say', text: 'Lila dances slow. Soren breathes slow. The wind drops.' },
          { who: 'say', text: 'The storm shrinks to one small ember, in Varek\'s hand.' },
          { who: 'varek', pose: 'sad', text: 'It is so small. It was so loud.' },
          { who: 'soren', pose: 'smile', text: 'Hold it gently, brother. Like a lantern.' },
          { who: 'lila', pose: 'smile', text: 'See? It only wanted someone to be calm with it.' }
        ],
        gives: { flags: ['c7done'] } },
      c7_forgive: { bg: 'courtyard', main: true, title: 'Morning',
        actors: { queen: { at: 0.5, enter: 'fade' }, varek: { at: 0.78, enter: 'slide-r', from: 1 }, soren: { at: 0.22, enter: 'slide-l', from: 4 } },
        lines: [
          { who: 'say', text: 'Morning in the keep yard. The husks are only old armour now.' },
          { who: 'varek', pose: 'sad', text: 'Mother. I called Soren a traitor. I took your crown.' },
          { who: 'queen', pose: 'smile', text: 'You were afraid, and you were alone. You are forgiven.' },
          { who: 'varek', pose: 'flat', text: 'Then let me go. I must learn to hold my Shade.' },
          { who: 'say', text: 'Varek gives his thin crown-band to Soren.' },
          { who: 'soren', pose: 'smile', text: 'Write to me, brother. And come home when it is calm.' },
          { who: 'varek', pose: 'smile', text: 'I will. Look after her, little brother.' },
          { who: 'say', text: 'Varek bows to the Queen, and walks out of the gate.' }
        ],
        gives: { items: ['c7_crownband'] } },
      c7_festival: { bg: 'festival', main: true, title: 'The peace festival',
        actors: { lila: { at: 0.5, enter: 'bounce' }, dob: { at: 0.2, enter: 'slide-l', from: 1 }, bram: { at: 0.8, enter: 'slide-r', from: 2 },
          pim: { at: 0.35, enter: 'fade', from: 4 }, c6_hask: { at: 0.65, enter: 'fade', from: 5 } },
        lines: [
          { who: 'say', text: 'Lanterns over the lake. The whole vale comes out to dance.' },
          { who: 'dob', pose: 'smile', text: 'Ba-dum, ba-dum! This is the best stage ever!' },
          { who: 'pim', pose: 'smile', text: 'Look at her. My Lila, the star of two kingdoms.' },
          { who: 'c6_hask', pose: 'smile', text: 'Bram, old friend. Do you still dance as badly?' },
          { who: 'bram', pose: 'smile', text: 'Worse. Watch me.' },
          { who: 'lila', pose: 'smile', text: 'No tickets tonight. Everybody dances!' }
        ] },
      c7_sill: { cut: 'c7Dawn', bg: 'window', main: true, title: 'The windowsill',
        actors: { soren: { at: 0.3, enter: 'fade' }, lila: { at: 0.7, enter: 'fade', from: 1 } },
        lines: [
          { who: 'say', text: 'Late at night. A window high in the keep.' },
          { who: 'lila', pose: 'smile', text: 'Will you be king one day?' },
          { who: 'soren', pose: 'flat', text: 'One day. Not yet. Will you go back to Bellmarch?' },
          { who: 'lila', pose: 'smile', text: 'One day. Not yet. There are so many roads.' },
          { who: 'say', text: 'A paper lantern and a crown-band sit on the same windowsill.' }
        ] },
      // optional bosses (foes/foes.md "after ch6")
      c7_shoal: { bg: 'seacave', title: 'The deep pool',
        actors: { lila: { at: 0.3, enter: 'slide-l' }, dob: { at: 0.55, enter: 'slide-l', from: 1 } },
        lines: [
          { who: 'say', text: 'The food ship brought you home to Pell. The cave is cold.' },
          { who: 'say', text: 'The deep pool bubbles. An island lifts its old head.' },
          { who: 'lila', pose: 'open', text: 'Grandmother Shoal! The turtle from Nana\'s stories!' },
          { who: 'dob', pose: 'open', text: 'Stories never said she was THAT big.' }
        ] },
      c7_shoalwon: { bg: 'seacave', title: 'Old friends',
        actors: { lila: { at: 0.5, enter: 'bounce' } },
        lines: [
          { who: 'say', text: 'Grandmother Shoal blinks, slow and kind. She sinks back down.' },
          { who: 'say', text: 'A crown of shells floats up to Lila\'s feet.' },
          { who: 'lila', pose: 'smile', text: 'Thank you, Grandmother. I will dance for you at home.' }
        ],
        gives: { flags: ['c7_shoal'] } },
      c7_kiln: { bg: 'forge', title: 'The Old Kiln',
        actors: { soren: { at: 0.3, enter: 'fade' }, bram: { at: 0.6, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'Deep in Ember Pass, a sealed forge. The air is hot.' },
          { who: 'say', text: 'A huge stone kiln opens two glowing eyes.' },
          { who: 'soren', pose: 'flat', text: 'This is where the Shade was first bound. I can feel it.' },
          { who: 'bram', pose: 'flat', text: 'Stay calm, prince. It will try to fill you up.' }
        ] },
      c7_kilnwon: { bg: 'forge', title: 'The Kiln Heart',
        actors: { soren: { at: 0.5, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'The Old Kiln cools. Its eyes go dim and sleepy.' },
          { who: 'say', text: 'In its heart, a sword glows like a coal.' },
          { who: 'soren', pose: 'smile', text: 'Warm, but it does not burn. Like a calm Shade.' }
        ],
        gives: { flags: ['c7_kiln'] } },
      // route-map events (no dead-end costs): a fixed gift, or a fixed choice with one free pick
      c7_market: { bg: 'market', title: 'Market lane',
        actors: { dob: { at: 0.35, enter: 'slide-l' }, lila: { at: 0.65, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'Empty stalls. One old baker still sells buns.' },
          { who: 'dob', pose: 'smile', text: 'Buns! Can we? Please?' }
        ],
        choice: [
          { label: 'Help her bake', note: '-10% HP', cost: { hp: 10 }, gives: { gold: 900, items: ['bigsalve'] }, say: 'Hot ovens! She pays you in coins and buns.' },
          { label: 'Buy one bun', gives: { items: ['tea'] }, say: 'She waves your coins away and adds some tea.' }
        ] },
      c7_bells: { bg: 'belltower', title: 'Bell tower',
        actors: { soren: { at: 0.4, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'The old bell tower. One small bell lies in the dust.' },
          { who: 'soren', pose: 'smile', text: 'I rang these as a boy. Jory will want it back.' }
        ],
        gives: { items: ['c7_bell'], flags: ['c7_bells'] } },
      c7_letter: { bg: 'keep', title: 'Old study',
        actors: { soren: { at: 0.4, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'Varek\'s old study. A letter sits on the desk.' },
          { who: 'say', text: '"Dear Soren. I am scared of the dark in me."' },
          { who: 'say', text: 'It was never sent.' },
          { who: 'soren', pose: 'sad', text: 'Oh, brother. Why did you not tell me?' }
        ],
        gives: { items: ['bigsalve'], gold: 500 } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
