// The app's name, in ONE place (v1.202.0). Renaming the app: change name (and short, the home-screen label) here,
// then run node tools/app-title.js: it writes the name into manifest.webmanifest, every page <title> and the home
// page. tests/logic-title.test.js fails while any of them still has the old name. The home also reads this file
// to fill its hidden h1, the tab title and About.
(function (root) {
  'use strict';
  var TITLE = { name: 'Offline Games', short: 'Games' };
  if (typeof module !== 'undefined' && module.exports) module.exports = TITLE;
  else root.TITLE = TITLE;
})(typeof window !== 'undefined' ? window : globalThis);
