// Pip Knights24 world (K4): new ids this line needs, until the integrator folds them into ids.js (CONTRACT.md sec 2.2).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../ids.js') : root.RPG;
  // Bramblewick: the hive hamlet on the Millwhistle Downs that burns (15.9). Reedwick: the causeway hamlet that falls
  // in the siege. brindmarch: the paper land map's own place.
  RPG.k24IdsMore('places', ['bramblewick', 'reedwick', 'brindmarch']);
  RPG.k24IdsMore('fallen', ['f_bramblewick']);
  // Tallowmarket after dark: the thieves' alley night market (DESIGN 4b.2, by the real clock now, 15.11).
  RPG.k24IdsMore('nightStops', ['n_nightmarket']);
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
