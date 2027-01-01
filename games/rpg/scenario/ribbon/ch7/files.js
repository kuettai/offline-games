// Pip Ember & Ribbon chapter 7: its id file, its data files in page order (after the chapter 6 files) and its art files.
// index.js finds this file on its own. The page loads: ids.js, chN/ids.js, base data, FILES, art, cuts, ribbon.js.
'use strict';
module.exports = {
  IDS: 'ch7/ids.js',
  FILES: ['ch7/heroes.js', 'ch7/skills.js', 'ch7/items.js', 'ch7/foes.js', 'bosses/c7_twinknights.js', 'bosses/c7_varek.js', 'bosses/c7_shoal.js',
    'bosses/c7_kiln.js', 'ch7/people.js', 'ch7/jobs.js', 'towns/c7_cinder.js', 'maps/ch7.js', 'dungeons/c7_lowkeep.js', 'dungeons/c7_highkeep.js',
    'dungeons/c7_seacave.js', 'dungeons/c7_forge.js', 'scenes/ch7.js'],
  CUTS: ['cuts/ch7.js'],
  ART: ['art/ch7/places.js', 'art/ch7/people.js', 'art/ch7/foes.js', 'art/ch7/queen.js', 'art/bosses/c7_twinknights.js', 'art/bosses/c7_varek.js',
    'art/bosses/c7_shadestorm.js', 'art/bosses/c7_shoal.js', 'art/bosses/c7_kiln.js', 'art/ch7/cuts.js',
    'art/looks-towns.js', 'art/looks-dungeons.js']   // RPG-RULES 3 + 4: every town's and dungeon's own look (all chapters)
};
