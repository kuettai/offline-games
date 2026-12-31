// Pip Star Crew chapter 6: its data files in page order (after the chapter 5 files) and its art files.
// IDS: the chapter's own id manifest (load it on the page right after ids.js; index.js concats it in node).
// index.js adds FILES to the node list; the page loads them after the chapter 5 data, then star.js.
'use strict';
module.exports = {
  IDS: 'ch6/ids.js',
  FILES: ['ch6/heroes.js', 'ch6/skills.js', 'ch6/items.js', 'ch6/foes.js', 'bosses/hushcore.js', 'ch6/people.js',
    'towns/driftdock.js', 'maps/ch6.js', 'dungeons/ringstation.js', 'scenes/ch6.js', 'ch6/jobs.js'],
  ART: ['art/ch6/people.js', 'art/ch6/foes.js', 'art/bosses/hushcore.js', 'art/ch6/places.js']
};
