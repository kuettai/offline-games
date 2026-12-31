// Pip Ember & Ribbon: chapter 1 story scenes (layered: background, actors, typed bubbles). Owner: the skeleton.
// Words: under 12 words a bubble, kid-safe, our own names; home is Cinder Vale. who: an actor id or 'say'.
// pose: flat | smile | sad | open | mad (+ 'curse': the Shade wakes, a portrait hook, ENGINE-NEEDS.md; 'sleep': the Queen).
// cut: a cut-scene id in cuts/ch1.js, played before the panels.
(function (root) {
  'use strict';
  var T = {
    file: 'scenes/ch1.js',
    scenes: {
      c1_intro: { cut: 'c1Opening', bg: 'throne', main: true, title: 'Chapter 1: Ash on the Crown',
        actors: { queen: { at: 0.5, enter: 'fade', to: 1 }, varek: { at: 0.72, enter: 'slide-r', from: 2 }, soren: { at: 0.28, enter: 'slide-l', from: 3 } },
        lines: [
          { who: 'say', text: 'Cinder Vale. The night the Queen fell asleep.' },
          { who: 'queen', pose: 'sleep', text: 'She sleeps, and she does not wake.' },
          { who: 'varek', pose: 'mad', text: 'Our mother sleeps. And Soren was the last one with her.' },
          { who: 'soren', pose: 'open', text: 'Varek, no! I only sat with her. I sang to her!' },
          { who: 'varek', pose: 'mad', text: 'The crown is mine now. Seize the traitor!' },
          { who: 'soren', pose: 'sad', text: 'I will come back for you, Mother. I promise.' },
          { who: 'say', text: 'Soren runs.' }
        ] },
      c1_flee: { bg: 'keep', main: true, title: "The servants' door",
        actors: { soren: { at: 0.3, enter: 'slide-l' }, c1_nessa: { at: 0.72, enter: 'slide-r', to: 4 } },
        lines: [
          { who: 'say', text: 'A low, dark door behind the kitchens.' },
          { who: 'c1_nessa', pose: 'open', text: 'Prince! This way. The guards are on the main stair.' },
          { who: 'soren', pose: 'flat', text: 'Nessa. If they see you helping me...' },
          { who: 'c1_nessa', pose: 'smile', text: 'They will not. Go east, to Millbrook. Old Hale lives there.' },
          { who: 'soren', pose: 'smile', text: 'My old sword teacher. Thank you, Nessa.' },
          { who: 'say', text: 'Rusty armour clanks in the halls. Empty, but walking.' },
          { who: 'soren', pose: 'open', text: 'Husks? The old armour walks for Varek now?' }
        ],
        gives: { items: ['salve'] } },
      c1_ember: { bg: 'ledge', main: true, title: 'The first glow',
        actors: { soren: { at: 0.5, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'A cold ledge, high in Ember Pass.' },
          { who: 'soren', pose: 'mad', text: 'Traitor. My own brother called me a traitor.' },
          { who: 'say', text: 'His left hand grows hot. Cracks of ember glow.' },
          { who: 'soren', pose: 'curse', text: 'What is this? It burns, but it does not hurt.' },
          { who: 'say', text: 'A voice like coals: "Give me your anger."' },
          { who: 'soren', pose: 'flat', text: 'No. Not like this. I stay calm.' },
          { who: 'say', text: 'New: Shade Surge. Pay HP instead of Steps.' },
          { who: 'say', text: 'Five Surges fill the Shade bar. Then the Shade takes over.' }
        ],
        gives: { flags: ['c1_surge'] } },
      c1_bridge: { cut: 'c1Hound', bg: 'bridge', main: true, title: 'The Ember Bridge',
        actors: { soren: { at: 0.3, enter: 'slide-l' } },
        lines: [
          { who: 'say', text: 'The Ember Bridge sways over the gorge.' },
          { who: 'say', text: 'Chains rattle. A wolf in armour blocks the way.' },
          { who: 'soren', pose: 'flat', text: "Varek's Chain Hound. He sent his best." },
          { who: 'soren', pose: 'mad', text: 'Out of my way. I am going east.' },
          { who: 'say', text: 'Tip: save Steps. Cut all five Knots before Lock Jaw.' }
        ] },
      c1_fall: { bg: 'river', main: true, title: 'The river',
        actors: { soren: { at: 0.5, enter: 'bounce', to: 1 } },
        lines: [
          { who: 'say', text: 'The Chain Hound falls. The old bridge cracks.' },
          { who: 'soren', pose: 'open', text: 'No, no, no!' },
          { who: 'say', text: 'Soren drops into the river far below.' },
          { who: 'say', text: 'Under the water, his hand glows like a coal.' },
          { who: 'say', text: 'The river runs south, all the way to the sea.' }
        ],
        gives: { flags: ['c1done'] } },
      // route-map events (no dead-end costs): a fixed gift, or a fixed choice with one free pick
      c1_shrine: { bg: 'shrine', title: 'Old shrine',
        actors: { soren: { at: 0.4, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'A tiny shrine to the old guard spirits.' },
          { who: 'soren', pose: 'sad', text: 'Mother left candles here every spring.' }
        ],
        choice: [
          { label: 'Light a candle', gives: { items: ['salve', 'tea'] }, say: 'Warm light. Someone left gifts by the stone.' },
          { label: 'Walk on', note: 'Come back later', say: 'You walk on, quiet.' }
        ] },
      c1_cart: { bg: 'mine', title: 'Mine cart',
        actors: { soren: { at: 0.35, enter: 'slide-l' } },
        lines: [
          { who: 'say', text: 'An old mine cart sits at the top of a rail.' },
          { who: 'soren', pose: 'smile', text: 'Faster than walking. Bumpier too.' }
        ],
        choice: [
          { label: 'Ride the cart', note: '-10% HP', cost: { hp: 10 }, gives: { gold: 40, items: ['c1_cinder'] }, say: 'Bump! Ouch! But look: coins in the cart!' },
          { label: 'Walk round', say: 'You take the long path down.' }
        ] },
      c1_crows: { bg: 'ridge', title: 'Crow ridge',
        actors: { soren: { at: 0.4, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'Smoke Crows squawk and fly off the ridge.' },
          { who: 'say', text: 'Something shines in an old nest.' },
          { who: 'soren', pose: 'smile', text: 'A little brass bell. Someone will miss this.' }
        ],
        gives: { items: ['c1_bell'], flags: ['c1_bell'] } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
