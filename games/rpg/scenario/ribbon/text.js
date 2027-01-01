// Pip Ember & Ribbon data: UI words for this scenario (title, help, the end of the try-out). Owner: the skeleton.
// The integrator updates `sub` and the end words as chapters ship (one writer: the release step).
(function (root) {
  'use strict';
  var T = {
    file: 'text.js',
    text: {
      title: 'Pip Ember & Ribbon', tag: '7 chapters', sub: 'From Ember Pass to The Last Stage',
      blurb: 'A small party RPG. Prince Soren flees Cinder Vale with an ember in his hand. Far away, Lila dances in Pell.',
      help: [
        'Tap a place on the map to walk there. White circles show what they hold when you arrive.',
        'In a town, walk up to people and press A. Some have a star badge: a town move works on them.',
        'In a fight, pick a move for each hero, then GO. Heroes act left to right.',
        'Foes have Knots: the rope badge under each foe shows how many. A hit of a kind they are weak to cuts one.',
        'Weak kinds show ? until you hit with them once. Each move shows its kinds as small icons: weapons and elements.',
        'No Knots left: the foe is Undone. It skips its next move and takes double damage this round and the next.',
        'Each hero gains a Step each round they spend none (up to 5). Boost a move with +1 to +3 before you pick it: more hits, or more power.',
        'Soren can pay HP instead of Steps: a Shade Surge. Too many and the Shade takes over.',
        'Beaten foes on the map come back now and then (30% each time you pass) for full EXP and the same drops.'
      ],
      endTitle: 'Thanks for trying!', endText: 'More chapters soon!'
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
