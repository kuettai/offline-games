// Pip Ember & Ribbon chapter 7: Job Board side jobs and the shops. need: { flag } | { won: placeId } | { asks }.
// Every job pays (CONTRACT.md band ch7: 1500-2500 gold); none costs money and none needs a town move. Riddle answers are
// in Cinder Vale talk: Garrick (two knights linked by one chain), Rowan (Sword and Drum crack a mirror), Maud (the Shade
// is an old guard spirit).
(function (root) {
  'use strict';
  var T = {
    file: 'ch7/jobs.js',
    jobs: {
      c7_lostbells: { name: 'The Lost Bell', client: 'Jory, the bell-ringer boy', text: 'The smallest bell fell out of the tower. Find it?',
        need: { flag: 'c7_bells' }, reward: { gold: 1500, exp: 2000, items: ['c7_mooncharm'] }, thanks: 'Ding! The tower sings again. Take this charm.',
        wait: 'The bell tower stands in the keep yard.', after: 'I will ring every bell for the festival!' },
      c7_oldbanner: { name: 'The Orchard Banner', client: 'Hettie, a flower girl', text: 'Husk Knights stand in my orchard. They trample the flowers!',
        need: { won: 'c7_p5' }, reward: { gold: 1800, exp: 2000, items: ['bigsalve', 'bigsalve', 'tea'] }, thanks: 'My flowers can grow again! Thank you!',
        wait: 'The old orchard is just past the town.', after: 'I will bring the best flowers to the festival.' },
      c7_riddle: { name: "Old Maud's Vale Quiz", client: 'Old Maud, the teacher', text: 'I taught you letters, prince. Now, three questions.',
        need: { asks: [
          { q: 'Who guards the great gate?', opts: ['One giant', 'Two knights on one chain', 'Nobody'], right: 1 },
          { q: 'What cracks a mirror?', opts: ['Sword and Drum', 'Ember and Gale', 'A song'], right: 0 },
          { q: 'What is the Shade?', opts: ['A curse', 'A storm cloud', 'An old guard spirit'], right: 2 }
        ] }, reward: { gold: 2500, exp: 2400, items: ['c7_wardmail'] }, thanks: 'Top marks, as always. Take this, my prince.',
        wait: 'Ready for my questions?', wrong: 'Not quite. Ask around the town, then come back.', after: 'Hold your Shade gently. Like a lantern.' }
    },
    shops: {
      c7_cinder: { name: "Rowan's forge", stock: ['bigsalve', 'tea', 'wakeup', 'c7_kingsword', 'c7_starfan', 'c7_royaldrum', 'c7_oathsword', 'c7_wardmail', 'c7_mooncharm'] },
      c7_trader: { name: 'Pass trader', stock: ['bigsalve', 'tea', 'wakeup', 'c7_dancesilk'] },
      c7_vault: { name: 'The old keep vault', stock: ['c7_ribbonfan', 'c7_thunderdrum', 'c7_dancesilk'] }   // opened by Read on Rowan (rank 5)
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
