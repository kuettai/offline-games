// Bug Path rules for node (tests and tools): loads the parts in games/bugpath/logic/ in order and returns what the last
// part exports. The page does not load this file: it has a script tag for each part, in the same order (CODE-STRUCTURE.md).
'use strict';
var PARTS = ['./logic/core.js', './logic/game.js', './logic/waves.js', './logic/bugs.js', './logic/factory.js',
  './logic/step.js'];
var last;
PARTS.forEach(function (p) { last = require(p); });
module.exports = last;
