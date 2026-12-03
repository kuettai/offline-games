// Futoshiki board: boxed cells with < > signs in the gaps between them.
// Play, save, codes, timer and stats come from js/latin-ui.js.
(function () {
  'use strict';
  var PATHS = { lt: 'M68 14 32 50l36 36', gt: 'M32 14l36 36-36 36', up: 'M14 68 50 32l36 36', down: 'M14 32l36 36 36-36' };
  var signEls = [];
  function svg(kind) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="' + PATHS[kind] + '" fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function build(boardEl, P, mini) {
    var n = P.size, cells = [], base = [], tracks = '';
    for (var t = 0; t < n - 1; t++) tracks += 'minmax(0, 1fr) minmax(0, .4fr) ';
    tracks += 'minmax(0, 1fr)';
    boardEl.style.gridTemplateColumns = tracks;
    boardEl.style.gridTemplateRows = tracks;
    var said = [];
    for (var i = 0; i < n * n; i++) {
      var el = document.createElement(mini ? 'div' : 'button');
      if (!mini) el.type = 'button';
      el.innerHTML = '<span class="v"></span>';
      el.style.gridRow = String(2 * ((i / n) | 0) + 1);
      el.style.gridColumn = String(2 * (i % n) + 1);
      boardEl.appendChild(el);
      cells.push(el);
      base.push('');
      said.push([]);
    }
    var els = P.signs.map(function (s) {
      var lo = Math.min(s.a, s.b), hi = Math.max(s.a, s.b), r = (lo / n) | 0, c = lo % n;
      var across = hi === lo + 1, smallFirst = s.a === lo;
      var el = document.createElement('span');
      el.className = 'sign' + (across ? '' : ' v');
      el.style.gridRow = String(across ? 2 * r + 1 : 2 * r + 2);
      el.style.gridColumn = String(across ? 2 * c + 2 : 2 * c + 1);
      el.innerHTML = svg(across ? (smallFirst ? 'lt' : 'gt') : (smallFirst ? 'up' : 'down'));
      boardEl.appendChild(el);
      said[lo].push((smallFirst ? 'less' : 'more') + ' than the cell ' + (across ? 'to the right' : 'below'));
      said[hi].push((smallFirst ? 'more' : 'less') + ' than the cell ' + (across ? 'to the left' : 'above'));
      return el;
    });
    cells.forEach(function (el, k) { if (said[k].length) el.dataset.clue = said[k].join(', '); });
    if (!mini) signEls = els;
    return { cells: cells, base: base };
  }
  function mark(P, values, broken) {
    signEls.forEach(function (el, k) { el.classList.toggle('bad', !!broken[k]); });
  }
  LatinUI.start({ id: 'futoshiki', name: 'Futoshiki', logic: Futoshiki, build: build, mark: mark });
})();
