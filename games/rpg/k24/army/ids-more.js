// Pip Knights24 army (K2): new ids this line needs, until the integrator folds them into ids.js (CONTRACT.md sec 2.2).
// Cast renames (cast/CAST.md, 2027-01-01): Capt. Varn -> Capt. Banwick (Dunstan's brother), Warden Kroll -> Warden Hask,
// new Foreman Harl (Nell's uncle). Old ids 'varn' and 'kroll' stay in ids.js until KI drops them.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../ids.js') : root.RPG;
  RPG.k24IdsMore('people', ['banwick', 'hask', 'harl']);
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
