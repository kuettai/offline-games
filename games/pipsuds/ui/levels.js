// Pip Suds start screen: the mode buttons and the level grid (bands, stars, locks). Reads the save, calls back
// with the picked level. ui/play.js owns the save and the board.
(function (root) {
  'use strict';
  var P = root.PipSuds, D = P.Data;
  var LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  function starRow(n) {
    var s = '';
    for (var i = 0; i < 3; i++) s += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    return '<span class="lv-stars" aria-hidden="true">' + s + '</span>';
  }
  var L = {};
  // save: { open, stars: { n: 0..3 } }; cur: the level the next Levels tap plays.
  L.render = function (el, save, cur, onPick) {
    var html = '';
    D.BANDS.forEach(function (b) {
      html += '<h3 class="band">' + b.name + ' <span>' + b.from + '-' + b.to + '</span></h3><div class="lv-row">';
      for (var n = b.from; n <= b.to; n++) {
        var open = n <= save.open, st = save.stars[n] || 0;
        html += '<button type="button" class="lv' + (open ? '' : ' lock') + (n === cur ? ' now' : '') + (st ? ' done' : '') + '" data-n="' + n + '"' +
          (open ? '' : ' disabled') + ' aria-label="Level ' + n + (open ? (st ? ', ' + st + (st === 1 ? ' star' : ' stars') : '') : ', locked') + '">' +
          (open ? '<b>' + n + '</b>' + starRow(st) : LOCK) + '</button>';
      }
      html += '</div>';
    });
    el.innerHTML = html;
    if (!el._bound) {
      el._bound = true;
      el.addEventListener('click', function (e) {
        var b = e.target.closest('button.lv');
        if (b && !b.disabled) el._pick(+b.getAttribute('data-n'));
      });
    }
    el._pick = onPick;
  };
  root.SudsLevelsUI = L;
})(typeof window !== 'undefined' ? window : globalThis);
