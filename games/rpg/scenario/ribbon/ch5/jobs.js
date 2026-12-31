// Pip Ember & Ribbon chapter 5: Job Board side jobs and the shops. need: { flag } | { won: placeId } | { asks }.
// Band ch5 (CONTRACT.md 7): job gold 500-900; shop prices set for the 1500 gift (c5_intro) plus ch5 earnings.
// No job needs a town move. Fenn's Quiz answers are in Bellmarch talk: Bea (Pass the Beat gives Steps), Marlo
// (a drum hit counts as Drum), Bask (the Old Ferry; his locked Read is not needed: he says it in plain talk).
(function (root) {
  'use strict';
  var T = {
    file: 'ch5/jobs.js',
    jobs: {
      c5_costume: { name: 'The Lost Costume', client: 'Tessa the tailor', text: 'My best costume blew away! Into the back alley!',
        need: { flag: 'c5_costume' }, reward: { gold: 600, exp: 500, items: ['c5_stagedress'] }, thanks: 'My ribbons! Here, wear this dress. It suits you.',
        wait: 'The back alley is near the stage door.', after: 'You dance like the wind, dear.' },
      c5_parade: { name: 'Parade Panic', client: 'Bandleader Rook', text: 'Our parade drums ran off! Bongles, in the Drum district!',
        need: { won: 'c5_p9' }, reward: { gold: 700, exp: 600, items: ['c5_paradedrum'] }, thanks: 'The parade is saved! Take a drum, little drummer.',
        wait: 'The Drum district is up the hill road.', after: 'Boom, boom! Thank you, Lila and Dob.' },
      c5_quiz: { name: "Fenn's Quiz", client: 'Fenn', text: 'A star must know three things. Ready, Lila?',
        need: { asks: [
          { q: 'What does Pass the Beat give?', opts: ['HP', 'Steps', 'Gold'], right: 1 },
          { q: 'What does a drum hit count as?', opts: ['Drum', 'Fan', 'Frost'], right: 0 },
          { q: 'Where do the boats meet at dawn?', opts: ['Pell beach', 'The Old Ferry', 'The Grand Stage'], right: 1 }
        ] }, reward: { gold: 900, exp: 500, items: ['c5_gullcharm'] }, thanks: 'A true star. Fame is not the point, you know.',
        wait: 'Ready for my quiz?', wrong: 'Not quite. Ask around town, then come back.', after: 'Dance for the people, Lila. Always.' }
    },
    shops: {
      c5_square: { name: 'Square stalls', stock: ['salve', 'bigsalve', 'tea', 'wakeup', 'c5_silkfan', 'c5_stagedress'] },
      c5_dock: { name: "Marlo's dock market", stock: ['bigsalve', 'tea', 'wakeup', 'c5_paradedrum', 'c5_bandcoat'] },
      c5_trader: { name: 'Street peddler', stock: ['bigsalve', 'tea', 'wakeup', 'c5_lanterncharm'] },
      c5_backstall: { name: "Posy's back stall", stock: ['c5_starfan', 'c5_gullcharm'] }   // opened by Charm on Posy (rank 2)
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
