// Pip Ember & Ribbon: the shared ids (the skeleton's own files: heroes, skills, items, people). Bare ids, no prefix.
// Each chapter lists its own ids in chN/ids.js (same shape; local ids carry the cN_ prefix, CONTRACT.md 1).
// ribbon.js mergeIds joins every id file; an id listed twice, defined but not listed, or listed but not defined fails
// (tools/rpg-check.js ribbon, tests/logic-rpg-ribbon-*.test.js). Add an id to your chapter's chN/ids.js, then define it.
(function (root) {
  'use strict';
  var T = {
    file: 'ids.js',
    ids: {
      heroes: ['soren', 'lila', 'dob', 'bram'],
      techs: ['embercut', 'emberedge', 'breath', 'cleave', 'emberarc', 'cinderfall',
        'gust', 'flurry', 'passbeat', 'mendstep', 'calmstep', 'galespin', 'encore', 'whirlwind',
        'frostnote', 'drumroll', 'quickbeat', 'icechorus', 'bigboom', 'frostfinale',
        'shieldbash', 'holdfast', 'cover', 'oathstrike', 'wallup', 'lastwall'],
      status: ['daze', 'burn', 'soot'],
      items: ['salve', 'bigsalve', 'tea', 'wakeup'],
      gear: ['oldsword', 'princecoat', 'reedfan', 'dancewrap', 'tindrum', 'drumvest', 'oldblade', 'oldmail'],
      people: ['varek', 'queen', 'hale', 'pim', 'fenn', 'ostra', 'board']
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonIdParts = root.RPGRibbonIdParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
