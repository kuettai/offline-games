// Pip Ember & Ribbon chapter 2: its id file, its data files in page order (after ch1's) and its art files.
// index.js finds this file on its own. The page loads: ids.js, chN/ids.js, base data, FILES, art, cuts, ribbon.js.
'use strict';
module.exports = {
  IDS: 'ch2/ids.js',
  FILES: ['ch2/heroes.js', 'ch2/items.js', 'ch2/foes.js', 'bosses/c2_lanterneel.js', 'ch2/people.js', 'ch2/jobs.js', 'towns/c2_pell.js',
    'maps/ch2.js', 'dungeons/c2_seacave.js', 'scenes/ch2.js'],
  CUTS: ['cuts/ch2.js'],
  ART: ['art/ch2/places.js', 'art/ch2/people.js', 'art/ch2/foes.js', 'art/bosses/c2_lanterneel.js', 'art/ch2/cuts.js']
};
