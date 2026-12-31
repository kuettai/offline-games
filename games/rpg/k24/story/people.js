// Pip Knights24 people (K3): people who talk but are not party members. { name, rune, side, kin?, freed? }.
// kin: the hero whose presence frees this foe instead of beating them (cast story hook; RPG.k24Freed in story.js).
// freed: where the kin must be: 'party' (in the party of 5) or 'squad' (in the army squad that faces them).
// Hero numbers are K5's (data/heroes.js); hero names and roles are in story/text.js; seats in story/seats.js.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('people', {
    odrec: { name: 'Marshal Odrec', rune: 'ironclasp', side: 'foe', kin: 'linnet', freed: 'party' },
    corve: { name: 'Corve', rune: 'voidknot', side: 'foe', kin: 'saffi', freed: 'party' },
    brask: { name: 'Sgt Brask', rune: 'clasp', side: 'foe', kin: null },
    banwick: { name: 'Capt. Banwick', rune: 'clasp', side: 'foe', kin: 'dunstan', freed: 'squad' },
    varn: { name: 'Capt. Banwick', rune: 'clasp', side: 'foe', alias: 'banwick' },
    sedge: { name: 'Capt. Sedge', rune: 'clasp', side: 'foe', kin: 'mags', freed: 'party' },
    hask: { name: 'Warden Hask', rune: 'clasp', side: 'foe', kin: null },
    kroll: { name: 'Warden Hask', rune: 'clasp', side: 'foe', alias: 'hask' },
    harl: { name: 'Foreman Harl', rune: 'clasp', side: 'foe', kin: 'nell', freed: 'party' },
    oldsquire: { name: 'Old Squire Ewan', rune: null, side: 'npc' },
    granghost: { name: 'Grandad\'s ghost', rune: null, side: 'npc' },
    swordmaster: { name: 'the old sword master', rune: null, side: 'npc' },
    pedlar: { name: 'the pedlar', rune: null, side: 'npc' },
    deserters: { name: 'a deserter family', rune: null, side: 'npc' },
    ferryfolk: { name: 'Low Ferry folk', rune: null, side: 'npc' },
    nightwatch: { name: 'the night watch', rune: null, side: 'npc' },
    sailor: { name: 'a sailor', rune: null, side: 'npc' },
    miller: { name: 'the miller', rune: null, side: 'npc' },
    innkeep: { name: 'the innkeeper', rune: null, side: 'npc' },
    sickminer: { name: 'a sick miner', rune: null, side: 'npc' },
    clasper: { name: 'a Clasp soldier', rune: 'clasp', side: 'foe' },
    guildwife: { name: 'the guild wife', rune: null, side: 'npc' },
    feastcook: { name: 'the feast cook', rune: null, side: 'npc' }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
