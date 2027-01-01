// Pip Star Crew chapter 3 data: Saltmarket side jobs and shops. Owner: jobs job.
// Each job's client is a person in the Saltmarket town (towns/saltmarket.js): talk takes it, talk again turns it in.
// need: { won: place } | { asks } (riddle) | { items: [ids] } (have each one: ENGINE NEEDS 7). Every job pays.
// scene: a story scene played right after the turn-in (ENGINE NEEDS 8): Books Overboard shows Bex carrying the books.
(function (root) {
  'use strict';
  var T = {
    file: 'ch3/jobs.js',
    jobs: {
      c3_books: { name: 'Books Overboard', client: 'Keeper Marn, of the library boat',
        text: "Old Orla's notes sank with the Gull. Find all three?",
        need: { items: ['c3_note1', 'c3_note2', 'c3_note3'] }, reward: { gold: 200, exp: 1200, items: ['c3_lancescroll'] },
        wait: 'Three notes, in the wreck of the Gull.', thanks: 'All three! Lumo, she wrote this scroll for you.',
        after: 'Orla would be glad. Read gently.', scene: 'c3_booksdone' },
      c3_thieves: { name: 'Salt Thieves', client: 'Guard Tibb', text: 'Salt Imps took a stall of salt. Get it back?',
        need: { won: 'q6' }, reward: { gold: 250, exp: 900, items: ['c3_impcharm'] },
        wait: 'Their den is in the stilt rocks.', thanks: 'The imps were hungry! We gave them lunch. Here.',
        after: 'The imps sweep the deck now. Funny little things.' },
      c3_parrot: { name: "Squawk's Riddle", client: 'Squawk the parrot', text: 'Squawk! Three questions! Answers in town!',
        need: { asks: [
          { q: 'Squawk! Which goes FIRST?', opts: ['Shock', 'Wind', 'Light'], right: 1 },
          { q: 'Squawk! What is the Wyrm weak to?', opts: ['Heat', 'Cold', 'Noise'], right: 1 },
          { q: 'Squawk! What shrugs off hits?', opts: ['The crust', 'The tail', 'The head'], right: 0 }
        ] }, reward: { gold: 150, exp: 400, items: ['c3_dropscroll'] },
        wait: 'Squawk! Ready? Ready?', wrong: 'Squawk! Wrong! Ask around!', thanks: 'Squawk! Clever! Take the scroll!',
        after: 'Squawk! Wind before shock!' }
    },
    shops: {
      c3_market: { name: "Neri's stall", stock: ['cookgel', 'c3_seagel', 'c3_tonic', 'c3_harpoon', 'c3_anchorwrench', 'c3_tidefists', 'c3_coralstaff', 'c3_saltmail', 'c3_kelpwrap'] },
      c3_tinker: { name: 'Gill the tinker', stock: ['c3_seagel', 'c3_tonic', 'grease', 'c3_sailcoat', 'c3_kelpwrap', 'c3_coralstaff'] },
      c3_trader: { name: 'Driftwood trader', stock: ['cookgel', 'c3_seagel', 'c3_tonic', 'c3_saltmail', 'c3_harpoon'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
