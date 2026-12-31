// Pip Star Crew chapter 4 data: Lab Camp side jobs and shops. Owner: jobs job.
// Each job's client is a person in the Lab Camp (towns/c4_labcamp.js): talk takes it, talk again turns it in.
// need: { flag } (a found thing) or { won: place }. Every job pays; none costs money. Jobs never vanish.
// Pod Check and The Quiet Room come from SIDE-QUESTS.md (ch 4); Dad's Notebook is a third, small one for Kip.
// opens: { flag } = the Job Board lists the job only once that flag is set (ENGINE NEEDS E11, same as npc `when`).
(function (root) {
  'use strict';
  var T = {
    file: 'ch4/jobs.js',
    jobs: {
      c4_podcheck: { name: 'Pod Check', client: 'Joss, Kip\'s dad', text: 'Four sleepers still nap in Lab 1. Check their pod lights?',
        opens: { flag: 'ch4done' }, need: { flag: 'c4_pods' }, reward: { gold: 400, exp: 3000, items: ['c4_surveyor'] },
        wait: 'The pod rows are near the Root Heart.', thanks: 'All four are fine. You did well, son.', after: 'Two pairs of goggles. One family.' },
      c4_quiet: { name: 'The Quiet Room', client: 'Rook-7', text: 'An old sentry guards a locked room. It will not stop. Help?',
        opens: { flag: 'c4_rookjoin' }, need: { won: 'c4_p18' }, reward: { gold: 500, exp: 5000, items: ['c4_sentrycore'] },
        wait: 'The Quiet Room is past the sealed hall.', thanks: 'Noted. It rests now. So can I.', after: 'I will choose my own job now. Noted.' },
      c4_notes: { name: "Dad's Notebook", client: 'Digger Moss', text: 'Joss left his notebook at his old survey stake. Fetch it?',
        need: { flag: 'c4_notes' }, reward: { gold: 300, exp: 1500, items: ['c4_labgel', 'c4_labgel'] },
        wait: 'The stake is up the dig road.', thanks: 'His map of the lab! Keep it safe.', after: 'Joss drew neat maps. Like you, Kip.' }
    },
    shops: {
      c4_camp: { name: "Gil's dig shop", stock: ['mendgel', 'cookgel', 'c4_labgel', 'c4_cell', 'c4_ionblaster', 'c4_labwrench', 'c4_rootfists',
        'c4_glowstaff', 'c4_novaarm', 'c4_labcoat', 'c4_rootmail'] },
      c4_scrap: { name: 'Scrap cart', stock: ['cookgel', 'c4_labgel', 'c4_cell', 'c4_labcoat', 'c4_novaarm'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
