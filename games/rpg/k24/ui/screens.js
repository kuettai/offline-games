// Pip Knights24 screens (K6): the screen registry every k24 ui file adds to. Browser only, no game rules here.
// One file per screen: ui/castle.js, rooms.js, smithy.js, runehall.js, seatboard.js, muster.js, fight5.js, fight5-art.js,
// duel.js, board.js, menus.js. Each adds K24UI.screens.<name> = { open(host, args), close() }.
// fight5 follows battle-ui-v2 (layout A, kit.js back views + slim strips, rows overlap 20/30, 'side nobody covers').
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  K24UI.open = function (name, host, args) { var s = K24UI.screens[name]; if (!s) throw new Error('k24ui: no screen ' + name); if (K24UI.cur && K24UI.cur.close) K24UI.cur.close(); K24UI.cur = s; s.open(host, args || {}); return s; };
  K24UI.screens.castle = { open: function (host) { host.textContent = 'Ringmoot'; }, close: function () {} };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
