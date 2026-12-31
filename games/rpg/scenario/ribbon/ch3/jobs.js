// Pip Ember & Ribbon chapter 3: Job Board side jobs and the shops. need: { flag } | { won: placeId } | { items } | { asks }.
// Every job pays (CONTRACT.md band ch3: 200-400 gold); none costs money, and none needs a town move. Lamp Oil drops
// from every Wickling (fixed drops), and won fights can be fought again, so it can always be finished. Riddle answers
// are in Bellmarch talk: Petra (Pass the Beat), Rollo (Calm Step), Madame Ostra in her Stage Hall.
(function (root) {
  'use strict';
  var T = {
    file: 'ch3/jobs.js',
    jobs: {
      c3_tollbridge: { name: 'The Toll Bridge', client: 'Ada the carter', text: 'A toll gang took my cart money on the road. Stop them?',
        need: { won: 's7' }, reward: { gold: 240, exp: 200, items: ['bigsalve', 'tea'] }, thanks: 'The road is free again! Take this, with thanks.',
        wait: 'Their captain sits on the toll bridge, back down the road.', after: 'My cart rolls every day now.' },
      c3_lamps: { name: 'Lamp Oil', client: 'Wes, the lamp boy', text: 'I need three jars of lamp oil for the street lamps.',
        need: { items: { c3_lampoil: 3 } }, reward: { gold: 260, exp: 200, items: ['c3_lampcharm'] }, thanks: 'The lamps shine again! Here, my lucky charm.',
        wait: 'Wicklings carry oil. They walk the lantern lane.', after: 'Every lamp in Bellmarch is lit tonight.' },
      c3_riddle: { name: "Fenn's Questions", client: 'Fenn', text: 'A stage needs a clever star. Three questions.',
        need: { asks: [
          { q: 'What does Pass the Beat give a friend?', opts: ['Gold', 'Your Steps', 'A song'], right: 1 },
          { q: 'What ends Shaded?', opts: ['Calm Step', 'A nap', 'Ember Cut'], right: 0 },
          { q: 'Who owns the Grand Stage?', opts: ['Madame Ostra', 'The Queen', 'Old Hale'], right: 0 }
        ] }, reward: { gold: 320, exp: 200, items: ['c3_stagewrap'] }, thanks: 'Bravo! Wear this on stage, little star.',
        wait: 'Ready for my questions?', wrong: 'Not quite. Ask around the city, then come back.', after: 'Break a leg! It means good luck.' }
    },
    shops: {
      c3_bellmarch: { name: "Otto's forge", stock: ['salve', 'bigsalve', 'tea', 'wakeup', 'c3_steelsword', 'c3_silkfan', 'c3_bigdrum', 'c3_roadcoat', 'c3_dockvest'] },
      c3_trader: { name: 'Road peddler', stock: ['salve', 'bigsalve', 'tea', 'wakeup', 'c3_roadcoat', 'c3_lampcharm'] },
      c3_backroom: { name: "Otto's back room", stock: ['c3_gullmail', 'c3_lampcharm'] }   // opened by Read on Otto (rank 3)
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
