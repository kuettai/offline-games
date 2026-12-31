// Pip Ember & Ribbon data: UI words for this scenario (title, help, the end of the try-out). Owner: the skeleton.
// The integrator updates `sub` and the end words as chapters ship (one writer: the release step).
(function (root) {
  'use strict';
  var T = {
    file: 'text.js',
    text: {
      title: 'Pip Ember & Ribbon', tag: 'Try-out', sub: 'Chapter 1: Ash on the Crown',
      blurb: 'A small party RPG. Prince Soren flees Cinder Vale with an ember in his hand. Far away, Lila dances in Pell.',
      help: [
        'Tap a place on the map to walk there. White circles show what they hold when you arrive.',
        'In a town, walk up to people and press A. Some have a star badge: a town move works on them.',
        'In a fight, pick a move for each hero, then GO. Heroes act left to right.',
        'Foes have Knots: rope pips. A hit they are weak to cuts one Knot.',
        'No Knots left: the foe is Undone. It loses its next move and takes double damage.',
        'Each hero gains a Step each round. Spend Steps for more hits or a stronger tech.',
        'Soren can pay HP instead of Steps: a Shade Surge. Too many and the Shade takes over.',
        'Won fights can be fought again for full EXP and the same drops.'
      ],
      endTitle: 'Thanks for trying!', endText: 'More chapters are coming.'
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
