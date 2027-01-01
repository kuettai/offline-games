// Pip Star Crew chapter 6 data: the Drift Dock side jobs and shops (v2/SIDE-QUESTS.md ch 6). Owner: jobs job.
// Clients stand in towns/driftdock.js. Ring Repair: the three bridge switches of the Ring Station (one a floor) each set a
// flag; need.flags (all of them) is new (ENGINE NEEDS). Last Letters: the crew writes home at the Post deck place on the
// route map (scene c6_post sets c6_sent); no travel back (CH3-6-RULINGS 9). Every job pays; none costs money.
(function (root) {
  'use strict';
  var T = {
    file: 'ch6/jobs.js',
    jobs: {
      c6_ringrepair: { name: 'Ring Repair', client: 'Juno, the station mechanic', text: 'Three bridges in the Ring Station are broken. Fix them?',
        need: { flags: ['c6_bridge1', 'c6_bridge2', 'c6_bridge3'] }, reward: { gold: 900, exp: 6000, items: ['c6_driftpass'] },
        wait: 'One bridge a floor. Look for the red switch.', thanks: 'All three! The ring hums again. Take my pass.',
        after: 'Trams run to every spoke now.' },
      c6_letters: { name: 'Last Letters', client: 'Dot, the post drone', text: 'Write home before the Core? The post deck sends them.',
        need: { flag: 'c6_sent' }, reward: { gold: 1000, exp: 5000, items: ['c6_postmark'] },
        wait: 'The post deck is past the dock. Beep!', thanks: 'Four letters, flying home. A stamp for you!',
        after: 'Beep! Letters always find home.' }
    },
    shops: {
      c6_dockshop: { name: "Vendy's station stall", stock: ['c6_stargel', 'c6_ringcell', 'c6_lifedew', 'c6_ringblaster', 'c6_gardenwrench',
        'c6_ringfists', 'c6_skystaff', 'c6_driftsuit', 'c6_ringplate', 'c6_insulsuit'] },
      c6_repairdrone: { name: 'A repair drone', stock: ['c6_stargel', 'c6_ringcell', 'c6_lifedew', 'c6_driftsuit', 'c6_ringplate'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
