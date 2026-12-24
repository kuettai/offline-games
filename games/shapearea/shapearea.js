// Shape Area engine (ShapeArea) for node (tests and tools): loads the parts in games/shapearea/logic/ in order and returns what the last
// part exports. The page does not load this file: it has a script tag for each part, in the same order (CODE-STRUCTURE.md).
'use strict';
var PARTS = ['./logic/core.js', './logic/p5-p6.js', './logic/challenge.js', './logic/solve.js', './logic/codes.js'];
var last;
PARTS.forEach(function (p) { last = require(p); });
module.exports = last;
