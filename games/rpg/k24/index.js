// Pip Knights24 node entry: loads the shared engine (read-only) and every k24 file in page order, returns RPG.
// RPG.k24D is the scenario def. Use: const RPG = require('../games/rpg/k24/index.js'); const D = RPG.k24D;
'use strict';
const { FILES } = require('./files.js');
const RPG = require('../engine/rpg.js');
for (const f of FILES) require('./' + f);
module.exports = RPG;
