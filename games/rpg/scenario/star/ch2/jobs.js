// Pip Star Crew chapter 2 data: Wellspring side jobs and shops. Owner: jobs job.
// Each job's client is a person in the Wellspring town (towns/wellspring.js): talk takes it, talk again turns it in.
// need: { flag } (a found thing) or { won: place }. Every job pays; none costs money. wait / after: CONTRACT.md 3.
(function (root) {
  'use strict';
  var T = {
    file: 'ch2/jobs.js',
    jobs: {
      water: { name: 'Water for Wellspring', client: 'Nell, the caravan cook', text: 'Our barrels are dry. Bring jugs from the old well?',
        need: { flag: 'waterjug' }, reward: { gold: 120, exp: 150, items: ['cookgel', 'cookgel', 'cookgel'] },
        wait: 'The old well is up the left track.', thanks: 'Water! Soup for everyone tonight.', after: 'The soup is good. Thank you!' },
      ranch: { name: 'Sand Ranch', client: 'Dov, a ranch keeper', text: 'A Dune Burrower digs up my pen. Chase it off?',
        need: { won: 'q12' }, reward: { gold: 300, exp: 500, items: ['burrowboots'] },
        wait: 'The pen is past the night fire.', thanks: 'My pen is safe. Take these boots!', after: 'The goats are happy again.' },
      kite: { name: 'The Kite', client: 'Pia, a small girl', text: 'My red kite flew off! Moths sit on it.',
        need: { won: 'q7' }, reward: { gold: 90, exp: 100, items: ['kiteribbon'] },
        wait: 'It went to the dune on the right.', thanks: 'My kite! Here, a ribbon for you.', after: 'Look how high it flies!' }
    },
    shops: {
      wellspring: { name: "Tavi's caravan shop", stock: ['mendgel', 'cookgel', 'grease', 'ironfists', 'pipewrench', 'ridervest', 'dunemail', 'sandscarf'] },
      tinker2: { name: 'Rudd the tinker', stock: ['cookgel', 'grease', 'arcblaster', 'dunemail'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
