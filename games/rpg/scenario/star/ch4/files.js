// Pip Star Crew chapter 4: its data files in page order (after the chapter 3 files) and its art files.
// index.js adds FILES to the node list; the page loads them after the chapter 3 data, then star.js.
// Its ids are in ch4/ids.js (RULINGS 1): the integrator merges them into ids.js after a /* ch4 */ mark.
'use strict';
module.exports = {
  FILES: ['ch4/heroes.js', 'ch4/skills.js', 'ch4/items.js', 'ch4/foes.js', 'bosses/hushwarden.js', 'ch4/people.js',
    'towns/c4_labcamp.js', 'maps/ch4.js', 'dungeons/c4_lab0.js', 'dungeons/c4_lab1.js', 'scenes/ch4.js', 'ch4/jobs.js'],
  ART: ['art/ch4/heroes.js', 'art/ch4/people.js', 'art/ch4/foes.js', 'art/bosses/hushwarden.js', 'art/ch4/places.js']
};
