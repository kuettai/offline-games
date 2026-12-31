// Pip Ember & Ribbon chapter 3: its id file, its data files in page order (after ch2's) and its art files.
// index.js finds this file on its own. The page loads: ids.js, chN/ids.js, base data, FILES, art, cuts, ribbon.js.
'use strict';
module.exports = {
  IDS: 'ch3/ids.js',
  FILES: ['ch3/heroes.js', 'ch3/items.js', 'ch3/foes.js', 'bosses/c3_bigmoss.js', 'bosses/c3_grell.js', 'ch3/people.js', 'ch3/jobs.js',
    'towns/c3_bellmarch.js', 'maps/ch3.js', 'dungeons/c3_alley.js', 'scenes/ch3.js'],
  CUTS: ['cuts/ch3.js'],
  ART: ['art/ch3/places.js', 'art/ch3/people.js', 'art/ch3/foes.js', 'art/bosses/c3_bigmoss.js', 'art/bosses/c3_grell.js', 'art/ch3/cuts.js']
};
