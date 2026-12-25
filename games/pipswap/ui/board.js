// Pip Swap screens, part 3 of 5: the board. Its size, the role="grid" of squares over the canvas (touch, mouse,
// keys, screen readers), and a move with the words it says.
(function (root) {
  'use strict';
  var ui = root.PipSwapUI;
  var E = ui.E, N = ui.N, TU = ui.TU, vMap = ui.vMap, vPlay = ui.vPlay, cv = ui.cv, gridEl = ui.gridEl, boardEl = ui.boardEl, KIND = ui.KIND, IT = ui.IT;
  function save() { return ui.save.apply(this, arguments); }
  function deco() { return ui.deco.apply(this, arguments); }
  function toMap() { return ui.toMap.apply(this, arguments); }
  function goalWords() { return ui.goalWords.apply(this, arguments); }
  function leftWords() { return ui.leftWords.apply(this, arguments); }
  function say() { return ui.say.apply(this, arguments); }
  function buildMap() { return ui.buildMap.apply(this, arguments); }
  function play() { return ui.play.apply(this, arguments); }
  function land() { return ui.land.apply(this, arguments); }
  function done() { return ui.done.apply(this, arguments); }
  function key() { return ui.key.apply(this, arguments); }
  function draw() { return ui.draw.apply(this, arguments); }
  function poke() { return ui.poke.apply(this, arguments); }
  function armHint() { return ui.armHint.apply(this, arguments); }
  function stopHint() { return ui.stopHint.apply(this, arguments); }
  function sayHint() { return ui.sayHint.apply(this, arguments); }
  function recordEnd() { return ui.recordEnd.apply(this, arguments); }
  // ---- layout ----
  function layout() {
    if (vPlay.hidden) return;
    var land = innerWidth > innerHeight && innerHeight <= 500, avW, avH;
    var top = boardEl.getBoundingClientRect().top + window.scrollY;
    if (land) { avW = innerWidth - 300 - 40; avH = innerHeight - top - 12; }
    else { avW = Math.min(innerWidth, 560) - 20; avH = innerHeight - top - (innerHeight < 640 ? 50 : 72); }
    var pad = TU.pad(ui.S);   // a level with threads: a frame of half a square round the board for the pins and forms
    ui.cell = Math.max(28, Math.min(56, Math.floor(Math.min((avW - 8) / (N + 2 * pad), (avH - 14) / (N + 2 * pad)))));
    ui.ox = ui.oy = 4 + Math.round(pad * ui.cell); ui.W = ui.cell * N + 2 * ui.ox; ui.H = ui.cell * N + 2 * ui.oy + 8;
    ui.dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = ui.W * ui.dpr; cv.height = ui.H * ui.dpr; cv.style.width = ui.W + 'px'; cv.style.height = ui.H + 'px';
    boardEl.style.width = ui.W + 'px'; boardEl.style.height = ui.H + 'px';
    gridEl.style.width = ui.W + 'px'; gridEl.style.height = ui.H + 'px';
    Array.prototype.forEach.call(gridEl.querySelectorAll('.cell'), function (el) {
      var i = +el.dataset.i, r = Math.floor(i / N), c = i % N;
      el.style.left = (ui.ox + c * ui.cell) + 'px'; el.style.top = (ui.oy + r * ui.cell) + 'px'; el.style.width = ui.cell + 'px'; el.style.height = ui.cell + 'px';
    });
    ui.clipPath = new Path2D();
    for (var i = 0; i < N * N; i++) if (ui.S.mask[i]) ui.clipPath.rect(ui.ox + (i % N) * ui.cell - 0.5, ui.oy + Math.floor(i / N) * ui.cell - 0.5, ui.cell + 1, ui.cell + 1);
    draw();
  }
  ui.rt = 0;
  window.addEventListener('resize', function () { clearTimeout(ui.rt); ui.rt = setTimeout(function () { deco(); if (!vPlay.hidden) layout(); else if (!vMap.hidden) buildMap(); }, 80); });

  // ---- the grid over the canvas (touch, mouse, keys, screen readers) ----
  function buildGrid() {
    gridEl.innerHTML = '';
    for (var r = 0; r < N; r++) {
      var row = document.createElement('div'); row.setAttribute('role', 'row');
      for (var c = 0; c < N; c++) {
        var i = r * N + c, el = document.createElement('div');
        el.className = 'cell'; el.dataset.i = i; el.setAttribute('role', 'gridcell'); el.tabIndex = -1;
        row.appendChild(el);
      }
      gridEl.appendChild(row);
    }
    labelAll();
  }
  function cellText(i) {
    var r = Math.floor(i / N) + 1, c = i % N + 1, head = 'Row ' + r + ', column ' + c + ': ';
    if (!ui.S.mask[i]) return head + 'no square';
    var v = ui.S.p[i], bits = [];
    if (ui.S.lint[i] && ui.S.mold[i]) bits.push('mildew');
    else if (ui.S.lint[i]) bits.push((ui.S.lint[i] > 1 ? '2-layer ' : '') + 'lint');
    else if (v >= 0) bits.push(E.pieceName(v));
    else bits.push('empty');
    if (ui.S.felt[i]) bits.push('on ' + (ui.S.felt[i] > 1 ? '2-layer ' : '') + 'felt');
    if (E.exits(ui.S).indexOf(i) >= 0 && ui.S.goals.some(function (q) { return q.t === 'thimble'; })) bits.push('exit below');
    ui.S.eyes.forEach(function (e, k) { if (e[0] === i) bits.push('needle eye ' + (k + 1) + ' below'); if (e[1] === i) bits.push('needle eye ' + (k + 1) + ' above'); });
    TU.cell(ui.S, i, bits); window.PSBossUI.cell(ui.S, i, bits);
    return head + bits.join(', ');
  }
  function labelAll() {
    Array.prototype.forEach.call(gridEl.querySelectorAll('.cell'), function (el) {
      var i = +el.dataset.i;
      el.setAttribute('aria-label', cellText(i));
      el.setAttribute('aria-selected', String(i === ui.sel));
      if (!ui.S.mask[i]) el.setAttribute('aria-disabled', 'true'); else el.removeAttribute('aria-disabled');
    });
  }
  function setFocus(i, move) {
    var els = gridEl.querySelectorAll('.cell');
    Array.prototype.forEach.call(els, function (el) { el.tabIndex = +el.dataset.i === i ? 0 : -1; });
    ui.focusI = i;
    if (move) els[i].focus({ preventScroll: true });
  }
  function stepDir(i, key) {
    var r = Math.floor(i / N), c = i % N, dr = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0, dc = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
    r += dr; c += dc;
    return r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1;
  }
  gridEl.addEventListener('keydown', function (e) {
    if (!ui.S || e.ctrlKey || e.metaKey || e.altKey) return;
    var i = ui.focusI, k = e.key;
    if (/^Arrow/.test(k)) {
      e.preventDefault(); poke();
      var j = stepDir(i, k); if (j < 0) return;
      if (ui.sel >= 0) { var a = ui.sel; ui.sel = -1; trySwap(a, j); return; }
      // skip holes when moving the focus
      while (j >= 0 && !ui.S.mask[j]) j = stepDir(j, k);
      if (j >= 0) setFocus(j, true);
    } else if (k === ' ' || k === 'Enter') {
      e.preventDefault(); poke();
      if (ui.busy || ui.S.over) return;
      if (ui.sel === i) { ui.sel = -1; say('Dropped.'); }
      else if (ui.S.mask[i] && ui.S.p[i] >= 0 && !E.knotted(ui.S.p[i])) { ui.sel = i; say('Picked ' + E.pieceName(ui.S.p[i]) + '. An arrow swaps it, Esc drops it.'); }
      else say(ui.S.mask[i] && E.knotted(ui.S.p[i]) ? 'A knot cannot be swapped.' : 'Nothing to pick here.');
      labelAll(); draw();
    } else if (k === 'Escape') {
      if (ui.sel >= 0) { e.preventDefault(); ui.sel = -1; say('Dropped.'); labelAll(); draw(); }
    } else if (k === 'h' || k === 'H') { e.preventDefault(); sayHint(); }
  });
  document.addEventListener('keydown', function (e) {
    if (vPlay.hidden || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); toMap(); }
    else if ((e.key === 'h' || e.key === 'H') && document.activeElement && !gridEl.contains(document.activeElement)) sayHint();
  });
  gridEl.addEventListener('focusin', function (e) { var c = e.target.closest('.cell'); if (c) { ui.focusI = +c.dataset.i; setFocus(ui.focusI, false); } });

  // pointer: a swipe from a button toward a neighbour, or tap one then the other
  ui.down = null;
  function cellAt(x, y) {
    var b = cv.getBoundingClientRect(), c = Math.floor((x - b.left - ui.ox) / ui.cell), r = Math.floor((y - b.top - ui.oy) / ui.cell);
    return r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1;
  }
  gridEl.addEventListener('pointerdown', function (e) {
    if (!ui.S || e.button) return;
    var i = cellAt(e.clientX, e.clientY); poke();
    if (i < 0 || !ui.S.mask[i]) return;
    ui.down = { i: i, x: e.clientX, y: e.clientY, id: e.pointerId, done: false };
    try { gridEl.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
  });
  gridEl.addEventListener('pointermove', function (e) {
    if (!ui.down || ui.down.done || e.pointerId !== ui.down.id) return;
    var dx = e.clientX - ui.down.x, dy = e.clientY - ui.down.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < ui.cell * 0.4) return;
    ui.down.done = true;
    var key = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : (dy > 0 ? 'ArrowDown' : 'ArrowUp');
    var j = stepDir(ui.down.i, key);
    ui.sel = -1;
    if (j >= 0) trySwap(ui.down.i, j);
  });
  gridEl.addEventListener('pointerup', function (e) {
    if (!ui.down || e.pointerId !== ui.down.id) return;
    var d = ui.down; ui.down = null;
    if (d.done || ui.busy || ui.S.over) return;
    var i = d.i;
    if (ui.sel === i) ui.sel = -1;
    else if (ui.sel >= 0 && E.adjacent(ui.sel, i)) { var a = ui.sel; ui.sel = -1; trySwap(a, i); return; }
    else if (ui.S.p[i] >= 0 && !E.knotted(ui.S.p[i])) ui.sel = i;
    else { ui.sel = -1; if (E.knotted(ui.S.p[i])) say('A knot cannot be swapped.'); }
    setFocus(i, false); labelAll(); draw();
  });
  gridEl.addEventListener('pointercancel', function () { ui.down = null; });

  // ---- a move ----
  function trySwap(a, b) {
    if (ui.busy || !ui.S || ui.S.over) return;
    stopHint();
    if (!ui.S.mask[a] || !ui.S.mask[b]) { labelAll(); draw(); return; }
    var x = ui.S.p[a], y = ui.S.p[b];
    if (x < 0 || y < 0 || E.knotted(x) || E.knotted(y)) { say(E.knotted(x) || E.knotted(y) ? 'A knot cannot be swapped.' : 'Nothing to swap there.'); labelAll(); draw(); armHint(); return; }
    var o = E.move(ui.S, a, b);
    if (!o.ok) { say(TU.why(ui.S, a, b) || 'No line there. The swap slides back; no move spent.'); play(o.steps, null); return; }
    save();
    if (ui.S.over && !IT.holdLoss()) recordEnd();   // a loss an item can undo is counted when the panel is left (items-ui.js)
    play(o.steps, summary(o.steps));
    setFocus(b, gridEl.contains(document.activeElement));   // the picked button moved there; the focus goes with it
  }
  function summary(steps) {
    var first = null, chain = 1, fired = 0, made = [], shuffled = false, words = [];
    steps.forEach(function (s) {
      if (s.type === 'clear') { if (!first) first = s; chain = Math.max(chain, s.step); fired += s.fired.length; s.made.forEach(function (m) { made.push(m.v); }); }
      if (s.type === 'shuffle') shuffled = true;
    });
    if (first && first.combo) words.push(comboWords(first));
    else if (first && first.swiped != null && !first.groups.length) words.push(first.fired.length && first.fired[0].sp === E.SNAP ? 'The Snap fired.' : 'The Zip fired.');
    else if (first && first.groups && first.groups.length) {
      var gr = first.groups[0];
      words.push('Matched ' + gr.cells.length + ' ' + KIND[gr.k].toLowerCase() + (first.groups.length > 1 ? ' and more' : '') + '.');
    }
    made.forEach(function (v) { var sp = E.spec(v); words.push(sp === 4 ? 'A Spool!' : sp === E.SNAP ? 'A Snap!' : 'A Zip!'); });
    if (chain > 1) words.push('Chain \u00d7' + chain + '.');
    words = words.concat(TU.summary(steps), window.PSBossUI.summary(steps));
    if (ui.S.over === 'won') words.push('Goal met with ' + ui.S.left + (ui.S.left === 1 ? ' move' : ' moves') + ' left: ' + ui.S.stars + (ui.S.stars === 1 ? ' star.' : ' stars.') + (ui.S.bought ? ' Stars count ' + E.starLeft(ui.S) + ' of them: added moves do not count.' : '') + (ui.S.finish ? ' ' + ui.S.finish + ' moves left became Zips.' : ''));
    else if (ui.S.over === 'lost') words.push(ui.S.why === 'bobbin' ? 'A bobbin ran out.' : 'Out of moves.');
    else {
      if (steps.some(function (s) { return s.type === 'grow'; })) words.push('The mildew grew.');
      var low = E.bobs(ui.S).filter(function (i) { return E.bobN(ui.S.p[i]) <= 3; });
      if (low.length) words.push('A bobbin has ' + Math.min.apply(null, low.map(function (i) { return E.bobN(ui.S.p[i]); })) + ' left!');
      ui.S.goals.forEach(function (q) { var l = E.goalLeft(ui.S, q); if (q.t !== 'score') words.push(l ? leftWords(q, l) + ' left.' : goalWords(q) + ': done.'); });
      words.push(ui.S.moves + (ui.S.moves === 1 ? ' move' : ' moves') + ' left.');
    }
    if (shuffled) words.push('No swaps were left: the board shuffled.');
    return words.join(' ');
  }
  function comboWords(s) {
    return { 'spool+spool': 'Spool + Spool: the whole board!', 'spool+zip': 'Spool + Zip: every ' + (KIND[s.k] || '').toLowerCase() + ' became a Zip!', 'spool+snap': 'Spool + Snap: every ' + (KIND[s.k] || '').toLowerCase() + ' became a Snap!',
      spool: 'Spool: every ' + (KIND[s.k] || '').toLowerCase() + ' button went.', 'zip+zip': 'Zip + Zip: a cross!', 'zip+snap': 'Zip + Snap: 3 rows and 3 columns!', 'snap+snap': 'Snap + Snap: the 5 \u00d7 5!' }[s.combo] || '';
  }

  // shared with the other parts
  ui.layout = layout; ui.buildGrid = buildGrid; ui.labelAll = labelAll; ui.setFocus = setFocus;
})(window);
