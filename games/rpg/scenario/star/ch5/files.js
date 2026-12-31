// Pip Star Crew chapter 5 (Cold Moon): its data files in page order (after chapters 1-4) and its art files.
// Its ids are in ids.js after the /* ch5 */ marks (RULINGS 1).
// learnAdd: techs Kip, Oda and Bex learn in this chapter's level band (REVIEW B3), merged into their learn lists
// by the integrator (star.js join, CH3-6-RULINGS 3). Never edit the ch1/ch2 hero files for these.
'use strict';
module.exports = {
  FILES: ['ch5/heroes.js', 'ch5/skills.js', 'ch5/items.js', 'ch5/foes.js', 'bosses/frosttitan.js', 'ch5/people.js',
    'towns/brindle.js', 'maps/ch5.js', 'dungeons/icevents.js', 'scenes/ch5.js', 'ch5/jobs.js'],
  ART: ['art/ch5/heroes.js', 'art/ch5/people.js', 'art/ch5/foes.js', 'art/bosses/frosttitan.js', 'art/ch5/places.js'],
  learnAdd: { kip: [[20, 'frost3']], oda: [[22, 'mendall2']], bex: [[23, 'charge3']] }
};
