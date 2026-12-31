// Pip Ember & Ribbon chapter 1: Job Board side jobs and the shops. need: { flag } | { won: placeId } | { asks }.
// Every job pays (CONTRACT.md band ch1: 60-100 gold); none costs money. Riddle answers are in Millbrook talk:
// Marta (only a weak hit cuts a Knot), Sella (three Steps on one move), Tobb (the Ember Bridge).
(function (root) {
  'use strict';
  var T = {
    file: 'ch1/jobs.js',
    jobs: {
      c1_lostpick: { name: 'The Lost Pick', client: 'Old Tobb, a coal miner', text: 'Coal Pups chased me out of my den. Clear them?',
        need: { won: 'p12' }, reward: { gold: 60, exp: 40, items: ['tea', 'tea'] }, thanks: 'My den is quiet again. Take my tea.',
        wait: 'The Coal den is past the Cold ledge.', after: 'I dig every day now. Thank you, lad.' },
      c1_crowbell: { name: 'The Crow Bell', client: 'Wick, a farm boy', text: 'Smoke Crows took my bell up the ridge!',
        need: { flag: 'c1_bell' }, reward: { gold: 70, exp: 30, items: ['c1_hearth'] }, thanks: 'My bell! Here, my nan made this charm.',
        wait: 'The crows sit on Crow ridge, up the pass.', after: 'Ding ding! My goats come home now.' },
      c1_riddle: { name: "Old Hale's Questions", client: 'Old Hale', text: 'Answer three questions, and I know you listened.',
        need: { asks: [
          { q: 'What cuts a Knot?', opts: ['Any hit', 'A hit it is weak to', 'A heal'], right: 1 },
          { q: 'How many Steps can one move spend?', opts: ['One', 'Three', 'Five'], right: 1 },
          { q: 'What hangs over the gorge?', opts: ['The Ember Bridge', 'The King Road', 'The Old Mill'], right: 0 }
        ] }, reward: { gold: 100, exp: 40, items: ['c1_crowcharm'] }, thanks: 'Good. You still listen, my prince.',
        wait: 'Ready for my questions?', wrong: 'Not quite. Ask around the square, then come back.', after: 'Go east. Stay calm. Stay kind.' }
    },
    shops: {
      c1_millbrook: { name: "Sella's forge", stock: ['salve', 'tea', 'c1_guardsword', 'c1_huntcoat'] },
      c1_trader: { name: 'Pass peddler', stock: ['salve', 'tea', 'wakeup', 'c1_huntcoat'] },
      c1_backroom: { name: "Sella's back room", stock: ['c1_ironguard', 'wakeup'] }   // opened by Read on Sella (rank 2)
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
