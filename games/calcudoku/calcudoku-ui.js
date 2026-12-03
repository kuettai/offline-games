// CalcuDoku board: cages with thick ink edges and the target in each cage's first cell.
// Play, save, codes, timer and stats come from js/latin-ui.js.
(function () {
  'use strict';
  var WORDS = { '+': 'plus', '-': 'minus', 'x': 'times', '/': 'divided', '=': '' };
  var labels = [];
  function build(boardEl, P, mini) {
    var n = P.size, owner = new Array(n * n), cells = [], base = [];
    P.cages.forEach(function (cage, k) { cage.cells.forEach(function (i) { owner[i] = k; }); });
    var lbls = [];
    for (var i = 0; i < n * n; i++) {
      var r = (i / n) | 0, c = i % n, el = document.createElement(mini ? 'div' : 'button');
      if (!mini) el.type = 'button';
      el.innerHTML = '<span class="v"></span>';
      var cls = '';
      if (c === n - 1) cls += ' er'; else if (owner[i + 1] !== owner[i]) cls += ' cr';
      if (r === n - 1) cls += ' eb'; else if (owner[i + n] !== owner[i]) cls += ' cb';
      base.push(cls.trim());
      var cage = P.cages[owner[i]];
      el.dataset.clue = 'Cage ' + cage.target + (WORDS[cage.op] ? ' ' + WORDS[cage.op] : '') + ', ' + cage.cells.length + (cage.cells.length === 1 ? ' cell' : ' cells');
      boardEl.appendChild(el);
      cells.push(el);
    }
    P.cages.forEach(function (cage, k) {
      var s = document.createElement('span');
      s.className = 'cage-lbl';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = CalcuDoku.label(cage);
      cells[cage.cells[0]].appendChild(s);
      lbls[k] = s;
    });
    if (!mini) labels = lbls;
    return { cells: cells, base: base };
  }
  function mark(P, values, broken) {
    labels.forEach(function (el, k) { el.classList.toggle('bad', !!broken[k]); });
  }
  LatinUI.start({ id: 'calcudoku', name: 'CalcuDoku', logic: CalcuDoku, build: build, mark: mark });
})();
