// Pip Rails UI, pick from (v1.336.0): when 2 or more stops of the line reach the stop tapped, the bar under the map
// asks which stop the stretch connects from: one numbered chip a source (the same numbers as the marks on the map,
// ui/mapview.js) and Cancel. ui/play.js holds the pick; this file paints the bar and wires its taps.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, $ = U.$;
  var shown = null;   // the pick the bar shows (its stop and sources), so a repaint keeps focus on the chips

  // pk: { to, moves } or null. kb: the source the keys are on (-1: none).
  U.paintFrom = function (pk, kb) {
    var bar = $('p-from');
    if (!pk) { if (!bar.hidden) { bar.hidden = true; bar.innerHTML = ''; } shown = null; return; }
    var key = pk.to + ':' + pk.moves.map(function (m) { return m.from; }).join(',');
    if (shown !== key) {
      shown = key;
      bar.setAttribute('aria-label', 'Connect ' + R.stopName(pk.to) + ' from which stop?');
      bar.innerHTML = pk.moves.map(function (m, i) {
        return '<button type="button" class="fchip" data-from="' + m.from + '" aria-label="' + (i + 1) + ': from ' + U.esc(R.stopName(m.from)) + '"><b aria-hidden="true">' + (i + 1) + '</b>' + U.esc(short(m.from)) + '</button>';
      }).join('') + '<button type="button" class="btn fx" id="p-fromx">Cancel</button>';
      bar.hidden = false;
      if (bar.scrollIntoView && bar.getBoundingClientRect().bottom > innerHeight) bar.scrollIntoView({ block: 'nearest' });   // a short phone, or many sources
    }
    Array.prototype.forEach.call(bar.querySelectorAll('[data-from]'), function (b, i) { b.classList.toggle('on', i === kb); });
    Array.prototype.forEach.call(document.querySelectorAll('#map .srcpk'), function (g, i) { g.classList.toggle('on', i === kb); });
  };
  // A stop's name without its kind: "Bunga Raya stop, Johor" -> "Bunga Raya, Johor" (the chip has little room at 320).
  function short(id) { return R.stopName(id).replace(' stop,', ','); }

  U.wireFrom = function () {
    $('p-from').addEventListener('click', function (e) {
      var b = e.target.closest('[data-from]');
      if (b) { U.chooseFrom(+b.getAttribute('data-from')); return; }
      if (e.target.closest('#p-fromx')) { U.cancelPreview(); U.say('Cancelled'); $('mapbox').focus(); }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
