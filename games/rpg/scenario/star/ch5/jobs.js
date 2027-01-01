// Pip Star Crew chapter 5 data: Brindle Base side jobs and shops. Owner: jobs job.
// Each job's client is a person in towns/brindle.js: talk takes it, talk again turns it in. Every job pays.
// Two needs the engine does not read yet (HANDOVER ENGINE NEEDS): need.items (hold N of a key item) and need.flags
// (all of these flags); and reward.book (adds a combo to the Combo Book). Hob's riddle uses the riddle rule (asks).
(function (root) {
  'use strict';
  var T = {
    file: 'ch5/jobs.js',
    jobs: {
      c5_seedcount: { name: 'Seed Count', client: 'Pim, the vault keeper-bot', text: 'Five seed pods froze in the Ice Vents. Please count them home.',
        need: { items: { c5_seedpod: 5 } }, reward: { gold: 700, exp: 5000, items: ['c5_gsscroll', 'c5_moongel'], book: ['greenshield'] },
        wait: 'Two pods sit behind a gate. Look for a switch.', thanks: 'Five! Here is a scroll, for when Rook-7 is back.',
        after: 'The pods are safe. Thank you, seed friends.' },
      c5_choir: { name: 'Frozen Choir', client: 'Mirri, the base singer', text: 'The ice sings at three echo spots. Can Lumo play each note?',
        need: { flags: ['c5_echo1', 'c5_echo2', 'c5_echo3'] }, reward: { gold: 600, exp: 4000, items: ['c5_echostaff'] },
        wait: 'Low, middle, high. They sit along the ice road.', thanks: 'All three notes! Lumo, this staff sings too.',
        after: 'I hum your song every night now.' },
      c5_hobriddle: { name: "Hob's Quiz", client: 'Chief Hob', text: 'New folk get my quiz. Three questions about our base.',
        need: { asks: [
          { q: 'How many suns are in our sky?', opts: ['One', 'Two', 'Three'], right: 1 },
          { q: 'How long has Hob lived here?', opts: ['Four years', 'Ten years', 'Forty years'], right: 2 },
          { q: 'How many lamps do the beans need?', opts: ['Three', 'Five', 'None'], right: 0 }
        ] }, reward: { gold: 400, exp: 2500, items: ['c5_snowboots'] },
        wait: 'Ready for my quiz?', wrong: 'Not quite! Ask around and try again.', thanks: 'All right! Take my old snow boots.',
        after: 'You know Brindle better than my cat does.' }
    },
    shops: {
      c5_brindle: { name: "Tully's store", stock: ['c5_thawgel', 'c5_moongel', 'c5_rimeblaster', 'c5_moonwrench', 'c5_glacierfists', 'c5_starstaff', 'c5_furcoat', 'c5_heatcoat'] },
      c5_trader: { name: 'Moon trader', stock: ['c5_thawgel', 'c5_moongel', 'c5_ventplate', 'c5_furcoat', 'c5_heatcoat'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
