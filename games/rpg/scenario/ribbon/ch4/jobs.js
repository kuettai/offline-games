// Pip Ember & Ribbon chapter 4: Job Board side jobs and the shops. need: { flag } | { won: placeId } | { asks }.
// Band ch4 (CONTRACT.md 7): job gold 500-900. No job needs a town move (Lila's or Soren's). Orla's Drill answers are
// in camp talk: Tamm (Bram's Hold Fast ends Shaded), Odo (a Shield hit counts as Shield), Corin (the Old Ferry).
(function (root) {
  'use strict';
  var T = {
    file: 'ch4/jobs.js',
    jobs: {
      c4_lostscout: { name: 'The Lost Scout', client: 'Corin, a young guard', text: 'My sister Linnet went to Root hollow. Roots grabbed her path!',
        need: { won: 'c4_p9' }, reward: { gold: 600, exp: 600, items: ['bigsalve', 'tea'] }, thanks: 'Linnet sent a gull: she is safe! Thank you.',
        wait: 'Root hollow is past the Thorn path.', after: 'Linnet waits at the Stag glade. She knows the way.' },
      c4_herbs: { name: 'Moon Herbs', client: 'Wren, a healer girl', text: 'I need Moon Herbs. They grow under the fallen oak.',
        need: { flag: 'c4_herbs' }, reward: { gold: 500, exp: 400, items: ['c4_locket'] }, thanks: 'They glow! Here, my mum gave me this locket.',
        wait: 'The fallen oak lies past the hunters blind.', after: 'The sick ones sleep well now. Thank you, sir.' },
      c4_drill: { name: "Orla's Drill", client: 'Captain Orla', text: 'Every guard here knows three things. Do you?',
        need: { asks: [
          { q: 'Who ends Shaded with Hold Fast?', opts: ['Bram', 'Odo', 'Nobody'], right: 0 },
          { q: 'What does a shield hit count as?', opts: ['Sword', 'Ember', 'Shield'], right: 2 },
          { q: 'Where do the roads meet at dawn?', opts: ['The Grand Stage', 'The Old Ferry', 'The keep'], right: 1 }
        ] }, reward: { gold: 900, exp: 500, items: ['c4_wispcharm'] }, thanks: 'Good. You listen like a guard, my prince.',
        wait: 'Ready for my drill?', wrong: 'No. Ask around the camp, then come back.', after: 'Stand tall. The Queen would be proud.' }
    },
    shops: {
      c4_camp: { name: "Odo's stores", stock: ['salve', 'bigsalve', 'tea', 'wakeup', 'c4_pinesword', 'c4_oakshield', 'c4_rangercoat'] },
      c4_peddler: { name: 'Wood peddler', stock: ['bigsalve', 'tea', 'wakeup', 'c4_rangercoat', 'c4_wispcharm'] },
      c4_backtent: { name: "Odo's back tent", stock: ['c4_exileblade', 'bigsalve'] },   // opened by Read on Odo (rank 3)
      c4_yard: { name: "Tilly's bells", stock: ['salve', 'bigsalve', 'tea', 'wakeup', 'c4_oakshield'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
