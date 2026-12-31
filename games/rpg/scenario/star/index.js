// Pip Star Crew node entry: loads every data file in page order (tests check this list matches the page's tags)
// and returns the scenario def, the same one the page builds.
'use strict';
const FILES = ['ids.js', 'heroes.js', 'skills.js', 'items.js', 'foes.js', 'bosses/pumpgolem.js', 'maps/ch1.js',
  'dungeons/pumpworks.js', 'scenes/ch1.js', 'jobs.js', 'text.js', 'people.js', 'towns/ember.js'].concat(require('./ch2/files.js').FILES, require('./ch3/files.js').FILES, require('./ch4/files.js').FILES, require('./ch5/files.js').FILES, require('./ch6/files.js').FILES);
const star = require('./star.js');
const ids = require('./ids.js');
const parts = FILES.filter((f) => f !== 'ids.js').map((f) => require('./' + f));
module.exports = star.build(parts, ids);
Object.defineProperty(module.exports, 'FILES', { value: FILES });
