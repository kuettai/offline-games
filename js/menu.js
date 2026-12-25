// Home menu (Menu) for node (tests and tools): loads the parts in js/menu/ in order and returns what the last
// part exports. The page does not load this file: it has a script tag for each part, in the same order (CODE-STRUCTURE.md).
'use strict';
var PARTS = ['./menu/core.js', './menu/icons.js', './menu/games.js', './menu/lists.js', './menu/updates.js', './menu/sheet.js', './menu/draw.js'];
var last;
PARTS.forEach(function (p) { last = require(p); });
module.exports = last;
