// Skyscrapers board: clue numbers around a framed grid of tower heights.
// Play, save, codes, timer and stats come from js/latin-ui.js.
(function () {
  'use strict';
  var SIDES = ['from the top', 'from the right', 'from the bottom', 'from the left'];
  var clueEls = [];
  function build(boardEl, P, mini) {
    var n = P.size, cells = [], base = [];
    var tracks = 'minmax(0, .65fr) repeat(' + n + ', minmax(0, 1fr)) minmax(0, .65fr)';
    boardEl.style.gridTemplateColumns = tracks;
    boardEl.style.gridTemplateRows = tracks;
    for (var i = 0; i < n * n; i++) {
      var r = (i / n) | 0, c = i % n, el = document.createElement(mini ? 'div' : 'button');
      if (!mini) el.type = 'button';
      el.innerHTML = '<span class="v"></span>';
      el.style.gridRow = String(r + 2);
      el.style.gridColumn = String(c + 2);
      base.push(((r === 0 ? ' et' : '') + (r === n - 1 ? ' eb' : '') + (c === 0 ? ' el' : '') + (c === n - 1 ? ' er' : '')).trim());
      boardEl.appendChild(el);
      cells.push(el);
    }
    var els = [[], [], [], []], said = cells.map(function () { return []; });
    for (var side = 0; side < 4; side++) {
      for (var k = 0; k < n; k++) {
        var v = P.clues[side][k], el2 = document.createElement('span');
        el2.className = 'clue';
        el2.setAttribute('aria-hidden', 'true');
        el2.textContent = v ? String(v) : '';
        el2.style.gridRow = String(side === 0 ? 1 : side === 2 ? n + 2 : k + 2);
        el2.style.gridColumn = String(side === 3 ? 1 : side === 1 ? n + 2 : k + 2);
        boardEl.appendChild(el2);
        els[side].push(el2);
        if (v) said[Skyscrapers.lineCells(n, side, k)[0]].push(v + ' seen ' + SIDES[side]);
      }
    }
    cells.forEach(function (el, j) { if (said[j].length) el.dataset.clue = said[j].join(', '); });
    if (!mini) clueEls = els;
    return { cells: cells, base: base };
  }
  function mark(P, values, broken) {
    clueEls.forEach(function (row, side) { row.forEach(function (el, k) { el.classList.toggle('bad', !!broken[side][k]); }); });
  }
  LatinUI.start({ id: 'skyscrapers', name: 'Skyscrapers', logic: Skyscrapers, build: build, mark: mark });
})();
