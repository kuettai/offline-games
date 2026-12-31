// Pip Ember & Ribbon chapter 1: its id file, its data files in page order (after the base files) and its art files.
// index.js finds this file on its own. The page loads: ids.js, ch1/ids.js, base data, FILES, art, cuts, ribbon.js.
'use strict';
module.exports = {
  IDS: 'ch1/ids.js',
  FILES: ['ch1/items.js', 'ch1/foes.js', 'bosses/c1_chainhound.js', 'ch1/people.js', 'ch1/jobs.js', 'towns/c1_millbrook.js',
    'maps/ch1.js', 'dungeons/c1_bridge.js', 'scenes/ch1.js'],
  CUTS: ['cuts/ch1.js'],
  ART: ['art/ch1/places.js', 'art/ch1/people.js', 'art/ch1/foes.js', 'art/bosses/c1_chainhound.js']
};
