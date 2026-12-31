// Pip Knights24: every k24 file in page order, from each folder's own files.js (node only).
// Order: registry, ids, tune, then data (K5), story (K3), world (K4), engine (K1), army (K2), ui (K6).
// CSS: CSS lists the k24 style sheets, also checked against play.html.
'use strict';
const DIRS = ['data', 'story', 'world', 'engine', 'army', 'ui'];
const FILES = ['k24.js', 'ids.js', 'tune.js'].concat(...DIRS.map((d) => require('./' + d + '/files.js').map((f) => d + '/' + f)));
const CSS = ['css/k24.css', 'army/army.css'];
module.exports = { FILES, CSS, DIRS };
