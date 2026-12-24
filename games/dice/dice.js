// Pip Climb rules for node (tests, tools/dice-sim.js, other tools): loads the rule parts in
// games/dice/logic/ in order and returns the one Dice object (D). The page does not load this
// file: games/dice/index.html has a script tag for each part, in the same order.
// Rules, run codes, maps, foes, gear, rewards, score: see the part files and CODE-STRUCTURE.md.
'use strict';
var PARTS = ['core', 'cards', 'card-text', 'foes', 'foe-dice', 'map', 'events', 'fight', 'items', 'hits', 'hands',
  'place', 'spells', 'quests', 'turn', 'rewards', 'save'];
var D = require('./logic/core.js');
PARTS.slice(1).forEach(function (p) { require('./logic/' + p + '.js'); });
module.exports = D;
