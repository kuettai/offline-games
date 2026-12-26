// Pip Farm plots (v1.205.0): the markup of one plot (tilled soil, a crop that grows with the face, the die in front),
// the soil band for Rich soil, and plot boxes for the fx canvas. Reads the state, never changes it.
(function () {
  'use strict';
  var P = PipFarm;
  var PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function face(v) { var on = PIPS[v] || [], h = ''; for (var i = 0; i < 9; i++) h += '<i' + (on.indexOf(i) >= 0 ? ' class="p"' : '') + '></i>'; return h; }
  // Rich soil level -> soil colour band: 0 sandy, 1-4 brown, 5-9 dark, 10+ dark with specks.
  function soilBand(lv) { return lv >= 10 ? 3 : lv >= 5 ? 2 : lv >= 1 ? 1 : 0; }
  // One plot with a die: cls and attrs go on the die (twin, lucky and their badges). i: the plot's place (the wave's
  // order). pcls goes on the plot (tended, tend-now, locked: a 6 till the harvest, kept: a chore's 6, v1.209.0). can: ms since its chore while the watering can fills (-1: none);
  // the can's fill is a CSS animation started that far in, so a redraw never restarts it.
  function dug(v, cls, attrs, i, pcls, can) {
    return '<span class="plot dug' + (pcls || '') + '" style="--i:' + (i || 0) + '"><svg class="crop" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><use href="#pf-c' + v + '"/></svg>' +
      '<span class="die' + cls + '" data-v="' + v + '"' + attrs + ' aria-hidden="true">' + face(v) + '</span>' +
      (pcls && pcls.indexOf('tended') >= 0 ? '<span class="tend" aria-hidden="true"></span>' : '') +
      (pcls && pcls.indexOf('locked') >= 0 ? '<span class="lk" aria-hidden="true"><svg viewBox="0 0 12 14" focusable="false"><use href="#pf-lock"/></svg></span>' : '') +
      (can >= 0 ? '<span class="can" style="--d:-' + Math.round(can) + 'ms;--rest:' + P.CHORE_REST + 'ms" aria-hidden="true"><i></i></span>' : '') + '</span>';
  }
  function empty() { return '<span class="plot"><span class="gap" aria-hidden="true"></span></span>'; }

  // Boxes of the plots relative to a parent element, cached until the size changes (positions are fixed by index).
  var cache = null, key = '';
  function boxes(field, parent) {
    var pr = parent.getBoundingClientRect(), fr = field.getBoundingClientRect(), k = [pr.width, pr.height, fr.left - pr.left, fr.top - pr.top].join(',');
    if (cache && k === key) return cache;
    key = k; cache = [];
    for (var i = 0; i < field.children.length; i++) {
      var r = field.children[i].getBoundingClientRect();
      cache.push({ x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height });
    }
    return cache;
  }
  P.plots = { face: face, soilBand: soilBand, dug: dug, empty: empty, boxes: boxes, forget: function () { cache = null; } };
})();
