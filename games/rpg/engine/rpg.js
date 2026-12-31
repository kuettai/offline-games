// RPG engine node entry: loads the parts in page order (tests check this list matches the page's tags).
'use strict';
const PARTS = ['core.js', 'chance.js', 'stats.js', 'combo.js', 'battle.js', 'effects.js', 'parts.js', 'forms.js', 'route.js', 'dungeon.js', 'gear.js', 'story.js', 'save.js', 'words.js', 'town.js', 'party.js'];
let RPG = null;
for (const p of PARTS) RPG = require('./' + p);
Object.defineProperty(RPG, 'PARTS', { value: PARTS });
module.exports = RPG;
