// Pip Ember & Ribbon chapter 6: its id file, its data files in page order (after the chapter 5 files) and its art files.
// index.js finds this file on its own. The page loads: ids.js, chN/ids.js, base data, FILES, art, cuts, ribbon.js.
'use strict';
module.exports = {
  IDS: 'ch6/ids.js',
  FILES: ['ch6/items.js', 'ch6/foes.js', 'bosses/c6_tortoise.js', 'bosses/c6_hask.js', 'ch6/people.js', 'ch6/jobs.js', 'towns/c6_camp.js',
    'maps/ch6.js', 'dungeons/c6_thornfield.js', 'dungeons/c6_front.js', 'scenes/ch6.js'],
  CUTS: ['cuts/ch6.js'],
  ART: ['art/ch6/places.js', 'art/ch6/people.js', 'art/ch6/foes.js', 'art/bosses/c6_tortoise.js', 'art/bosses/c6_hask.js', 'art/ch6/cuts.js']
};
