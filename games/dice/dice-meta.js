// Pip Climb meta-progression for node (tests, tools): loads the parts in games/dice/meta/ in order and
// returns the one DiceMeta object (M). The page does not load this file: games/dice/index.html has a
// script tag for each part, in the same order. Pips, hero trees, pacts, threats: see the parts and CODE-STRUCTURE.md.
'use strict';
var PARTS = ['trees', 'weapon-trees', 'pacts', 'player'];
var M = require('./meta/trees.js');
PARTS.slice(1).forEach(function (p) { require('./meta/' + p + '.js'); });
module.exports = M;
