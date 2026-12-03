// Skyscrapers board: clue tags (circle + arrow into the line) around a framed grid
// of tower heights. Each height shows its digit and a stack of floors ("Tower view").
// Tap a clue to light its line and count what it sees so far.
// Play, save, codes, timer and stats come from js/latin-ui.js.
(function () {
  'use strict';
  var SIDES = ['from the top', 'from the right', 'from the bottom', 'from the left'];
  // Chevron pointing into the grid, per side (0 top: down, 1 right: left, 2 bottom: up, 3 left: right).
  var ARROW = ['M3 5l5 5 5-5', 'M11 3 6 8l5 5', 'M3 11l5-5 5 5', 'M5 3l5 5-5 5'];
  var CHECK = '<svg class="ck" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m3 8.5 3.2 3L13 4.5"/></svg>';
  var CROSS = '<svg class="ck" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="m4 4 8 8M12 4l-8 8"/></svg>';
  var TOWER_KEY = 'og.skyscrapers.tower.v1';
  var clueEls = [], cellEls = [], active = null, lastValues = null, curP = null;
  var readEl = document.getElementById('clue-read');

  function arrow(side) {
    return '<svg class="arr" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="' + ARROW[side] + '"/></svg>';
  }
  // Floors for height v: v stacked bars, empty for 0.
  function floors(v) { var h = ''; for (var i = 0; i < v; i++) h += '<i></i>'; return h; }
  function setBars(el, v) {
    var b = el.querySelector('.bars');
    if (b && +b.dataset.v !== v) { b.dataset.v = v; b.innerHTML = floors(v); }
  }
  function lineName(side, k) { return (side === 0 || side === 2 ? 'Column ' : 'Row ') + (k + 1) + ' ' + SIDES[side]; }

  function build(boardEl, P, mini) {
    var n = P.size, cells = [], base = [];
    var tracks = 'minmax(0, .65fr) repeat(' + n + ', minmax(0, 1fr)) minmax(0, .65fr)';
    boardEl.style.gridTemplateColumns = tracks;
    boardEl.style.gridTemplateRows = tracks;
    boardEl.classList.toggle('dense', n >= 6);
    for (var i = 0; i < n * n; i++) {
      var r = (i / n) | 0, c = i % n, el = document.createElement(mini ? 'div' : 'button');
      if (!mini) el.type = 'button';
      el.innerHTML = '<span class="v"></span><span class="bars" aria-hidden="true" data-v="0"></span>';
      el.style.gridRow = String(r + 2);
      el.style.gridColumn = String(c + 2);
      base.push(((r === 0 ? ' et' : '') + (r === n - 1 ? ' eb' : '') + (c === 0 ? ' el' : '') + (c === n - 1 ? ' er' : '')).trim());
      boardEl.appendChild(el);
      cells.push(el);
    }
    var els = [[], [], [], []], said = cells.map(function () { return []; });
    for (var side = 0; side < 4; side++) {
      for (var k = 0; k < n; k++) {
        var v = P.clues[side][k], el2 = document.createElement(v && !mini ? 'button' : 'span');
        el2.className = 'clue s' + side;
        if (v) {
          el2.innerHTML = '<span class="tagc"><span class="cn">' + v + '</span></span>' + arrow(side);
          if (mini) el2.setAttribute('aria-hidden', 'true');
          else {
            el2.type = 'button';
            el2.dataset.side = side; el2.dataset.k = k;
            el2.setAttribute('aria-pressed', 'false');
            el2.setAttribute('aria-label', 'Clue ' + v + ', ' + lineName(side, k).toLowerCase() + '. Show what it sees');
          }
          said[Skyscrapers.lineCells(n, side, k)[0]].push(v + ' seen ' + SIDES[side]);
        } else el2.setAttribute('aria-hidden', 'true');
        el2.style.gridRow = String(side === 0 ? 1 : side === 2 ? n + 2 : k + 2);
        el2.style.gridColumn = String(side === 3 ? 1 : side === 1 ? n + 2 : k + 2);
        boardEl.appendChild(el2);
        els[side].push(el2);
      }
    }
    cells.forEach(function (el, j) { if (said[j].length) el.dataset.clue = said[j].join(', '); });
    if (!mini) { clueEls = els; cellEls = cells; active = null; curP = P; }
    return { cells: cells, base: base };
  }

  function showActive() {
    clueEls.forEach(function (row) { row.forEach(function (el) {
      if (el.dataset.side == null) return;
      var on = !!active && +el.dataset.side === active[0] && +el.dataset.k === active[1];
      el.classList.toggle('on', on);
      el.classList.remove('ok');
      el.setAttribute('aria-pressed', String(on));
    }); });
    var line = {};
    if (active) Skyscrapers.lineCells(curP.size, active[0], active[1]).forEach(function (i) { line[i] = true; });
    cellEls.forEach(function (el, i) { el.classList.toggle('line', !!line[i]); });
    if (!readEl) return;
    if (!active) { readEl.innerHTML = ''; readEl.className = 'clue-read'; return; }
    var c = Skyscrapers.clueCount(curP, lastValues, active[0], active[1]);
    var txt = lineName(active[0], active[1]) + ': sees ' + c.seen + ' of ' + c.clue;
    readEl.className = 'clue-read ' + c.state;
    if (c.state === 'open') readEl.innerHTML = txt + ' <span class="muted">(incomplete)</span>';
    else readEl.innerHTML = (c.state === 'ok' ? CHECK : CROSS) + ' <span class="t">' + txt + '</span>';
    if (c.state === 'ok') clueEls[active[0]][active[1]].classList.add('ok');
  }

  function mark(P, values, broken) {
    lastValues = values;
    clueEls.forEach(function (row, side) { row.forEach(function (el, k) { el.classList.toggle('bad', !!broken[side][k]); }); });
    cellEls.forEach(function (el, i) { setBars(el, values[i]); });
    showActive();
  }

  var boardEl = document.getElementById('board');
  boardEl.addEventListener('click', function (e) {
    var t = e.target.closest('.clue[data-side]');
    if (!t) return;
    var side = +t.dataset.side, k = +t.dataset.k;
    active = active && active[0] === side && active[1] === k ? null : [side, k];
    showActive();
  });

  // Tower view: digit + floors (default) or digit only. Saved for next time.
  var towerBtn = document.getElementById('tower-view'), mainEl = document.querySelector('main');
  function setTower(on) {
    mainEl.classList.toggle('towers-off', !on);
    if (towerBtn) towerBtn.setAttribute('aria-pressed', String(on));
  }
  var stored = null;
  try { stored = localStorage.getItem(TOWER_KEY); } catch (e) { /* blocked */ }
  setTower(stored !== '0');
  if (towerBtn) towerBtn.addEventListener('click', function () {
    var on = towerBtn.getAttribute('aria-pressed') !== 'true';
    setTower(on);
    try { localStorage.setItem(TOWER_KEY, on ? '1' : '0'); } catch (e) { /* blocked */ }
  });

  // How to play: one row 2 4 1 3 with a clue at each end; look from either side.
  var EX = [2, 4, 1, 3], exEl = document.getElementById('sky-ex'), sayEl = document.getElementById('sky-ex-say');
  if (exEl) {
    var html = '<span class="clue s3"><span class="tagc"><span class="cn">2</span></span>' + arrow(3) + '</span>';
    EX.forEach(function (v, j) {
      html += '<div class="cell' + (j === 0 ? ' el' : '') + (j === 3 ? ' er' : '') + ' et eb"><span class="v">' + v +
        '</span><span class="bars" aria-hidden="true">' + floors(v) + '</span></div>';
    });
    exEl.innerHTML = html + '<span class="clue s1"><span class="tagc"><span class="cn">2</span></span>' + arrow(1) + '</span>';
    var exCells = exEl.querySelectorAll('.cell'), exClues = exEl.querySelectorAll('.clue');
    var SAY = {
      3: 'From the left you see 2, then 4. The 1 and the 3 hide behind the 4. You see 2 towers, so the clue is 2.',
      1: 'From the right you see 3, then 4. The 1 hides behind the 3, and the 2 behind the 4. You see 2 towers, so the clue is 2.'
    };
    var look = function (side) {
      var order = side === 3 ? [0, 1, 2, 3] : [3, 2, 1, 0], top = 0;
      order.forEach(function (j) {
        var seen = EX[j] > top;
        if (seen) top = EX[j];
        exCells[j].classList.toggle('seen', seen);
        exCells[j].classList.toggle('hid', !seen);
      });
      exClues[0].classList.toggle('on', side === 3);
      exClues[1].classList.toggle('on', side === 1);
      document.querySelectorAll('.sky-steps [data-look]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.look === side)); });
      sayEl.textContent = SAY[side];
    };
    document.querySelectorAll('.sky-steps [data-look]').forEach(function (b) {
      b.addEventListener('click', function () { look(+b.dataset.look); });
    });
    look(3);
  }

  LatinUI.start({ id: 'skyscrapers', name: 'Skyscrapers', logic: Skyscrapers, build: build, mark: mark });
})();
