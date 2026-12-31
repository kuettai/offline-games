// Pip Ember & Ribbon chapter 2: Job Board side jobs and the shops. need: { flag } | { won: placeId } | { asks }.
// Every job pays (CONTRACT.md band ch2: 50-120 gold); none costs money, and none needs a town move. Riddle answers are
// in Pell talk: Ivy (a Charm works when your rank is high enough), Wen (the festival lantern), Gorm (the sea cave).
(function (root) {
  'use strict';
  var T = {
    file: 'ch2/jobs.js',
    jobs: {
      c2_lostnet: { name: 'The Lost Net', client: 'Gorm the fisher', text: 'Rope Eels tied my net to the rocks. Help?',
        need: { won: 'q10' }, reward: { gold: 60, exp: 40, items: ['c2_biscuit', 'c2_biscuit'] }, thanks: 'My net! Take my biscuits, dancer.',
        wait: 'Net rocks are up the cliff stair, on the left.', after: 'Full nets every day now. Thank you!' },
      c2_gullthief: { name: 'Gull Thief', client: 'Tam, a fisher kid', text: 'A gull took my whistle to its nest!',
        need: { flag: 'c2_whistle' }, reward: { gold: 70, exp: 30, items: ['c2_seacharm'] }, thanks: 'My whistle! Here, my sea charm. For luck.',
        wait: 'The gull nest is up past the cliff stair.', after: 'Tweeet! The gulls fly away now.' },
      c2_riddle: { name: "Nana Pim's Questions", client: 'Nana Pim', text: 'Three questions, little star. Then a gift.',
        need: { asks: [
          { q: 'When does a Charm work?', opts: ['Always', 'When your rank is high enough', 'Only at night'], right: 1 },
          { q: 'What does Pell light every summer?', opts: ['The boats', 'The festival lantern', 'The bakery'], right: 1 },
          { q: 'Where do the eels sleep?', opts: ['The sea cave', 'The well', 'The inn'], right: 0 }
        ] }, reward: { gold: 100, exp: 40, items: ['c2_ribbonband'] }, thanks: 'Clever girl. Your mother wore this ribbon band.',
        wait: 'Ready for my questions, dear?', wrong: 'Not quite. Ask around the harbour, then come back.', after: 'Dance well. Come home safe.' }
    },
    shops: {
      c2_pell: { name: "Mother Reed's sea shop", stock: ['salve', 'tea', 'c2_biscuit', 'c2_shellfan', 'c2_sailwrap'] },
      c2_trader: { name: 'Cliff peddler', stock: ['salve', 'tea', 'wakeup', 'c2_sailwrap'] },
      c2_loft: { name: "Wen's lamp loft", stock: ['c2_netvest', 'wakeup'] }   // opened by Show on Old Wen (rank 2)
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
