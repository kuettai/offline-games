// Pip Ember & Ribbon chapter 6: Job Board side jobs and the shops. need: { flag } | { won: placeId } | { asks }.
// Every job pays (CONTRACT.md band ch6: 900-1400 gold); none costs money and none needs a town move. Riddle answers
// are in Thornfield Camp talk: Bess (Drum and Frost crack a shell), Ada (Hask and Bram), Tull (a Rally ties a Knot on every foe).
(function (root) {
  'use strict';
  var T = {
    file: 'ch6/jobs.js',
    jobs: {
      c6_lostskin: { name: 'The Lost Drum Skin', client: 'Corin, the camp drummer', text: 'Siege Moles dug off with my spare drum skin!',
        need: { won: 'c6_p10' }, reward: { gold: 900, exp: 1200, items: ['c6_drumskin', 'bigsalve'] }, thanks: 'My drum skin! Dob, want to play a duet?',
        wait: 'The moles dig in the Mole field, past the camp.', after: 'Ba-dum! The whole camp marches to my beat now.' },
      c6_post: { name: 'Letters for the Camp', client: 'Ivy the scout', text: 'The post wagon is stuck on the road. Bring the letters?',
        need: { flag: 'c6_letters' }, reward: { gold: 1100, exp: 1000, items: ['c6_valecharm'] }, thanks: 'Letters from home! The soldiers will smile tonight.',
        wait: 'The post wagon sits on the road up the valley.', after: 'Every tent has a letter now. Thank you.' },
      c6_riddle: { name: "Quill's Camp Quiz", client: 'Quill, the quartermaster', text: 'Answer my three camp questions, and I pay well.',
        need: { asks: [
          { q: 'What cracks a tortoise shell?', opts: ['Sword and Ember', 'Drum and Frost', 'A loud song'], right: 1 },
          { q: 'Who was Hask\'s shield brother?', opts: ['Bram', 'Old Hale', 'Corin'], right: 0 },
          { q: 'What does a captain\'s Rally do?', opts: ['Heals him', 'Calls a horse', 'Ties a Knot on every foe'], right: 2 }
        ] }, reward: { gold: 1400, exp: 1200, items: ['c6_scoutcharm'] }, thanks: 'Sharp ears! You would make fine quartermasters.',
        wait: 'Ready for my quiz?', wrong: 'Not quite. Listen around the camp, then come back.', after: 'Count your Knots, count your Steps. Good luck.' }
    },
    shops: {
      c6_camp: { name: "Bess's camp forge", stock: ['salve', 'bigsalve', 'tea', 'wakeup', 'c6_warsword', 'c6_silkfan', 'c6_wardrum', 'c6_knightsword', 'c6_fieldcoat'] },
      c6_trader: { name: 'Road peddler', stock: ['bigsalve', 'tea', 'wakeup', 'c6_fieldcoat', 'c6_valecharm'] },
      c6_wagon: { name: "Bess's old wagon", stock: ['c6_galefan', 'c6_stormdrum', 'wakeup'] }   // opened by Read on Bess (rank 4)
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
