// Pip Ember & Ribbon chapter 7 data: one new move for each hero (learnAdd in ch7/heroes.js) and the Queen's two techs.
// Field names: skills.js / CONTRACT.md 2-4 (arm, el, hits, calm). Techs cost EN and never miss; skills have uses per rest.
// Still Dance + Calm Step in one round is the Shade Storm's "Quiet" (bosses.c7_shadestorm.quiet, ENGINE-NEEDS E6).
(function (root) {
  'use strict';
  var T = {
    file: 'ch7/skills.js',
    techs: {
      shadeheart: { name: 'Shade Heart', kind: 'tech', el: 'ember', cost: 12, power: 62, target: 'foe', text: 'The Shade, held calm. One huge ember blow.' },
      stilldance: { name: 'Still Dance', kind: 'skill', arm: 'fan', uses: 2, hits: 4, mult: 0.5, target: 'foe',
        text: 'Four slow fan sweeps. Steps add sweeps. It quiets a storm.' },
      warbeat: { name: 'War Beat', kind: 'skill', arm: 'drum', uses: 2, hits: 5, mult: 0.45, target: 'foe', text: 'Five big drum hits. Steps add hits.' },
      kingsguard: { name: "Queen's Guard", kind: 'skill', arm: 'shield', uses: 3, hits: 2, mult: 0.9, target: 'foe', text: 'Two shield slams. Counts as Shield.' },
      lullaby: { name: 'Lullaby', kind: 'tech', cost: 8, heal: 60, target: 'heroes', text: 'The old Cinder Vale lullaby. Heals every hero.' },
      dawnlight: { name: 'Dawn Light', kind: 'tech', el: 'gale', cost: 9, power: 40, target: 'foes', text: 'A morning wind on every foe.' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
