// Pip Knights24 screens (K6): the screen registry every k24 ui file adds to. Browser only, no game rules here.
// One file per screen (ui/files.js has the list and page order). Each adds K24UI.screens.<name> = { open(host, args), close() }.
// fight5 follows battle-ui-v2 (layout A, kit.js back views + slim strips, rows overlap 20/30, 'side nobody covers').
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  // Walnut ink for the shared cut-scene player (games/rpg/ui/cut-player.js reads RPGCutInk on load; play.html loads it after the k24 files).
  if (root.document && !root.RPGCutInk) root.RPGCutInk = '#3b2617';
  K24UI.open = function (name, host, args) { var s = K24UI.screens[name]; if (!s) throw new Error('k24ui: no screen ' + name); if (K24UI.cur && K24UI.cur.close) K24UI.cur.close(); K24UI.cur = s; s.open(host, args || {}); return s; };
  K24UI.has = function (name) { return !!K24UI.screens[name]; };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
