// Pip Ember & Ribbon: chapter 5 story scenes (Star of Bellmarch, Lila's road, the same days as ch4). Layered panels.
// Words: under 12 words a bubble, kid-safe, our own names; home is Cinder Vale. who: an actor id or 'say'.
// c5_intro is the map's open scene: the cross-cut page (Soren in the wood, DESIGN 3) and Ostra's signing fee, the
// fixed gold gift for the shared purse (CONTRACT.md 6: gold 1500). c5_letter is the gull letter (a comic page in
// DESIGN 3; here panels). cut: a cut-scene id in cuts/ch5.js, played before the panels.
(function (root) {
  'use strict';
  var T = {
    file: 'scenes/ch5.js',
    scenes: {
      c5_intro: { bg: 'c5cross', main: true, title: 'Chapter 5: Star of Bellmarch',
        actors: { soren: { at: 0.72, enter: 'fade', to: 1 }, lila: { at: 0.28, enter: 'bounce' }, ostra: { at: 0.72, enter: 'slide-r', from: 2 } },
        lines: [
          { who: 'say', text: 'Far north, in a purple wood. The same days.' },
          { who: 'soren', pose: 'flat', text: 'Stay calm. Stay kind. Then I find her again.' },
          { who: 'say', text: 'Bellmarch. The morning after her first big show.' },
          { who: 'ostra', pose: 'smile', text: 'My little star! Sign here. Two years on my stage.' },
          { who: 'lila', pose: 'open', text: 'Two years? On the Grand Stage? Every night?' },
          { who: 'ostra', pose: 'smile', text: 'And a signing fee. Fifteen hundred gold, darling.' },
          { who: 'lila', pose: 'smile', text: 'Dob! We are rich! We can send Nana a present!' },
          { who: 'say', text: 'Got 1500 gold: Ostra\'s signing fee.' }
        ],
        gives: { gold: 1500 } },
      c5_star: { bg: 'c5stage', main: true, title: 'Opening night',
        actors: { lila: { at: 0.4, enter: 'bounce' }, dob: { at: 0.66, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'The Grand Stage. A thousand lanterns. A full house.' },
          { who: 'dob', pose: 'smile', text: 'Boom, boom, bada-boom! They know your name, Lila!' },
          { who: 'lila', pose: 'smile', text: 'I dreamed of this since I was tiny.' },
          { who: 'lila', pose: 'sad', text: 'Why do I feel a little empty, then?' },
          { who: 'dob', pose: 'open', text: 'Maybe you miss a certain grumpy guard?' },
          { who: 'lila', pose: 'mad', text: 'Dob! Drum, please. Not talk.' }
        ],
        gives: { flags: ['c5_star'] } },
      c5_secret: { bg: 'c5office', main: true, title: "Ostra's office",
        actors: { lila: { at: 0.26, enter: 'slide-l' }, dob: { at: 0.44, enter: 'slide-l' }, ostra: { at: 0.76, enter: 'fade', to: 4 } },
        lines: [
          { who: 'say', text: 'A door left open. Voices. Maps on a big desk.' },
          { who: 'ostra', pose: 'flat', text: 'Every full house fills my purse. Every purse buys ships.' },
          { who: 'ostra', pose: 'smile', text: 'And every ship sails north, for King Varek\'s war.' },
          { who: 'lila', pose: 'open', text: 'My dances pay for a war?' },
          { who: 'dob', pose: 'sad', text: 'Lila... the hunters. Soren. It is the same Varek.' },
          { who: 'lila', pose: 'mad', text: 'Then the show stops. Tonight.' }
        ],
        gives: { flags: ['c5_secret'] } },
      c5_runaway: { cut: 'c5Stagehand', bg: 'c5backstage', main: true, title: 'The Runaway Stagehand',
        actors: { lila: { at: 0.28, enter: 'slide-l' }, dob: { at: 0.48, enter: 'slide-l' } },
        lines: [
          { who: 'say', text: 'Ropes snap. Pulleys spin. Sandbags swing in the dark.' },
          { who: 'say', text: 'The big stage machine wakes up with a crank face.' },
          { who: 'dob', pose: 'open', text: 'Ostra set the Stagehand loose on us!' },
          { who: 'lila', pose: 'mad', text: 'Then we dance round it. Ready, Dob?' },
          { who: 'say', text: 'Tip: cut the Sandbag Rig, or Undo it before Counterweight.' }
        ] },
      c5_stagewon: { bg: 'c5backstage', main: true, title: 'Quiet ropes',
        actors: { lila: { at: 0.35, enter: 'fade' }, dob: { at: 0.65, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'The crank stops. The sandbags settle. Dust everywhere.' },
          { who: 'dob', pose: 'smile', text: 'Look, a spare gear! It would make a great drum.' },
          { who: 'lila', pose: 'flat', text: 'Keep it. We need the whole city to hear us.' }
        ],
        gives: { flags: ['c5_stage'] } },
      c5_letter: { bg: 'c5roof', main: true, title: 'The gull letter',
        actors: { lila: { at: 0.4, enter: 'fade' }, dob: { at: 0.66, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'A rooftop at dusk. Gulls everywhere.' },
          { who: 'lila', pose: 'flat', text: 'Dear Soren. I danced. You were right. And wrong.' },
          { who: 'lila', pose: 'sad', text: 'A stage is not the point. People are the point.' },
          { who: 'lila', pose: 'smile', text: 'Tonight I stop the show. Wait for me. Lila.' },
          { who: 'say', text: 'A gull takes the letter north.' },
          { who: 'dob', pose: 'smile', text: 'And a P.S. from Dob: hi! Bring snacks.' }
        ],
        gives: { flags: ['c5_letter'] } },
      c5_puppet: { cut: 'c5Puppet', bg: 'c5stage', main: true, title: 'The Gilded Puppet',
        actors: { lila: { at: 0.26, enter: 'slide-l' }, dob: { at: 0.44, enter: 'slide-l' }, ostra: { at: 0.76, enter: 'fade', to: 4 } },
        lines: [
          { who: 'say', text: 'The trapdoor opens. A giant gold puppet rises.' },
          { who: 'ostra', pose: 'mad', text: 'Nobody stops my show! Not even my star!' },
          { who: 'lila', pose: 'mad', text: 'Madame Ostra! This show is over.' },
          { who: 'say', text: 'Ostra climbs into a box on its back.' },
          { who: 'say', text: 'Tip: break Ostra\'s Box, or Undo the Puppet before her cue.' }
        ] },
      c5_free: { bg: 'c5dawn', main: true, title: 'The Old Ferry, at dawn',
        actors: { lila: { at: 0.32, enter: 'bounce' }, dob: { at: 0.56, enter: 'slide-r' }, ostra: { at: 0.8, enter: 'fade', to: 4 } },
        lines: [
          { who: 'say', text: 'The puppet sits down with a gold creak.' },
          { who: 'ostra', pose: 'sad', text: 'The ships are yours. No more war money.' },
          { who: 'say', text: 'In the street, Lila dances for free. Everyone joins.' },
          { who: 'lila', pose: 'smile', text: 'Load the ships with food, not swords! Go north!' },
          { who: 'say', text: 'Dawn. A ship with pink sails reaches the Old Ferry.' },
          { who: 'dob', pose: 'open', text: 'Lila, look! On the jetty! Is that...?' },
          { who: 'lila', pose: 'smile', text: 'Soren. You found me. Or I found you.' }
        ],
        gives: { flags: ['c5done'] } },
      // route-map events (no dead-end costs): a fixed gift, or a fixed choice with one free pick
      c5_alley: { bg: 'c5street', title: 'Back alley',
        actors: { lila: { at: 0.4, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'A narrow alley by the stage door. Washing lines.' },
          { who: 'say', text: 'Ribbons flap on a high line. A costume!' },
          { who: 'lila', pose: 'smile', text: 'Tessa\'s costume. Up we go, hop!' }
        ],
        gives: { items: ['c5_costume'], flags: ['c5_costume'] } },
      c5_busk: { bg: 'c5street', title: 'Busker corner',
        actors: { lila: { at: 0.35, enter: 'slide-l' }, dob: { at: 0.62, enter: 'slide-l' } },
        lines: [
          { who: 'say', text: 'A busy corner. A hat on the ground for coins.' },
          { who: 'dob', pose: 'smile', text: 'One dance? Just for fun? I will drum!' }
        ],
        choice: [
          { label: 'Dance for the crowd', note: '-10% HP', cost: { hp: 10 }, gives: { gold: 250, flags: ['c5_busk'] }, say: 'Tired feet. But the hat is full of coins!' },
          { label: 'Walk on', say: 'You wave and walk on.' }
        ] },
      c5_fountain: { bg: 'c5street', title: 'Wishing fountain',
        actors: { lila: { at: 0.4, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'An old fountain with a stone gull on top.' },
          { who: 'lila', pose: 'sad', text: 'I wish Soren was here. And Nana.' }
        ],
        choice: [
          { label: 'Make a wish', gives: { items: ['bigsalve', 'tea'], flags: ['c5_fountain'] }, say: 'Splash! Someone left salves on the rim. Lucky.' },
          { label: 'Walk on', note: 'Come back later', say: 'You walk on, smiling.' }
        ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
