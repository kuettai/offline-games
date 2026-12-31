// Pip Naps: the page. An SVG grid; tap a cell for an X, again to clear; double-tap or press and hold for a cat.
// Keyboard: arrows + X / C / Space / Enter. A cat also clears on a tap. Red Xs (proven wrong) stay.
// Hearts, Hint, Clear X, New / Daily / a board code, Easy / Medium / Hard, Pause (P, and when the page is hidden).
// Saved after every tap (og.pipnaps.v1: code, marks, red Xs, mistakes, hints, time) and reopened paused.
(function () {
  'use strict';
  var C = window.PipNaps, A = window.PipNapsArt;
  var KEY = 'og.pipnaps.v1', SET_KEY = 'og.pipnaps.set.v1', BEST_KEY = 'og.pipnaps.best.v1';
  function $(id) { return document.getElementById(id); }
  var boardEl = $('board'), msgEl = $('msg'), panel = $('panel'), overlay = $('overlay');
  var pauseBtn = $('pause'), hintBtn = $('hint');
  var PAUSE_ICON = pauseBtn.innerHTML;
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAD = 0.6;

  var set = { level: 'easy' }, st = null, paused = false, recorded = false, elapsed = 0, since = 0, focus = -1;
  var cells = [], marksG = null, note = '', noteKind = '', hintAt = -1, clockT = 0;
  // Pointer input: a single tap waits TAP_DELAY so a double-tap can place a cat without an X flashing first.
  var TAP_DELAY = 320, DOUBLE_MS = 300, LONG_MS = 450, MOVE_PX = 12;
  var gesture = null, pendingTap = null, tapTimer = 0, lastTap = null;
  try { var s0 = JSON.parse(localStorage.getItem(SET_KEY)); if (s0 && C.LEVELS[s0.level]) set.level = s0.level; } catch (e) { /* defaults */ }

  // ---- build the board for st.n ----
  function build() {
    var n = st.n, V = n * 10 + 2 * PAD;
    while (boardEl.firstChild) boardEl.removeChild(boardEl.firstChild);
    boardEl.setAttribute('viewBox', '0 0 ' + V + ' ' + V);
    boardEl.setAttribute('data-n', String(n));
    cells = [];
    for (var i = 0; i < n * n; i++) {
      var x = PAD + (i % n) * 10, y = PAD + Math.floor(i / n) * 10;
      var r = A.el('rect', { x: x, y: y, width: 10, height: 10, 'class': 'cell', 'data-i': i, 'data-patch': st.region[i],
        role: 'gridcell', style: 'fill: var(--cn-' + st.region[i] + ')' });
      boardEl.appendChild(r);
      cells.push(r);
    }
    // Patch walls: a thick line wherever two side-by-side cells sit in different patches.
    var d = '';
    for (var j = 0; j < n * n; j++) {
      var cx = PAD + (j % n) * 10, cy = PAD + Math.floor(j / n) * 10;
      if (j % n < n - 1 && st.region[j] !== st.region[j + 1]) d += 'M' + (cx + 10) + ' ' + cy + 'v10';
      if (Math.floor(j / n) < n - 1 && st.region[j] !== st.region[j + n]) d += 'M' + cx + ' ' + (cy + 10) + 'h10';
    }
    boardEl.appendChild(A.el('path', { 'class': 'walls', d: d }));
    boardEl.appendChild(A.el('rect', { 'class': 'frame', x: PAD, y: PAD, width: n * 10, height: n * 10 }));
    marksG = A.el('g', { 'class': 'marks' });
    boardEl.appendChild(marksG);
  }

  // ---- clock: counts while a game is going and not paused ----
  function now() { return Date.now(); }
  function tick() { if (since) { elapsed += now() - since; since = now(); } }
  function runClock(on) {
    tick(); since = on ? now() : 0;
    clearInterval(clockT); clockT = 0;
    if (on) clockT = setInterval(function () { tick(); $('time').textContent = window.Run ? Run.mmss(elapsed) : ''; }, 1000);
  }

  // ---- save ----
  function save() {
    if (!st) return;
    tick();
    var o = C.encode(st);
    o.elapsed = elapsed; o.paused = paused; o.recorded = recorded; o.result = st.result;
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* not saved */ }
  }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY));
      var s = C.decode(o);
      if (!s) return false;
      st = s; elapsed = +o.elapsed || 0; recorded = !!o.recorded;
      paused = !st.result && st.taps > 0;  // a game in progress opens paused
      return true;
    } catch (e) { return false; }
  }
  function best() { try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch (e) { return {}; } }

  // ---- draw ----
  function render() {
    var L = C.LEVELS[st.level], over = !!st.result, n = st.n;
    $('lvl').textContent = L.name + ' \u00b7 ' + n + ' \u00d7 ' + n;
    $('code').textContent = st.code;
    $('daily-tag').hidden = !st.daily;
    ['easy', 'medium', 'hard'].forEach(function (lv) { $('lv-' + lv).setAttribute('aria-pressed', set.level === lv ? 'true' : 'false'); });
    var left = C.heartsLeft(st), h = '';
    for (var k = 0; k < C.HEARTS; k++) h += A.heart.replace('<svg ', '<svg class="' + (k < left ? 'full' : 'gone') + '" ');
    $('hearts').innerHTML = h;
    $('hearts').setAttribute('aria-label', left + (left === 1 ? ' heart' : ' hearts') + ' left');
    $('time').textContent = Run.mmss(elapsed);
    var out = C.outCells(n, st.region, st.marks.map(function (m) { return m === C.CAT ? m : 0; }));
    while (marksG.firstChild) marksG.removeChild(marksG.firstChild);
    for (var i = 0; i < n * n; i++) {
      var x = PAD + (i % n) * 10, y = PAD + Math.floor(i / n) * 10, m = st.marks[i];
      var c = 'cell' + (i === focus && !over && !paused ? ' focus' : '') + (i === hintAt ? ' hint' : '');
      if (cells[i].getAttribute('class') !== c) cells[i].setAttribute('class', c);
      cells[i].setAttribute('aria-label', 'Row ' + (Math.floor(i / n) + 1) + ', column ' + (i % n + 1) + ': ' +
        (m === C.CAT ? 'cat' : m === C.X ? (st.wrong.indexOf(i) >= 0 ? 'wrong, X' : 'X') : 'empty'));
      cells[i].setAttribute('data-mark', String(m));
      if (m === C.CAT) marksG.appendChild(A.cat(x, y));
      else if (m === C.X) { var xm = A.x(x, y); if (st.wrong.indexOf(i) >= 0) xm.setAttribute('class', 'mark-x wrong'); marksG.appendChild(xm); }
      else if (out[i] && !over) marksG.appendChild(A.dot(x, y));
    }
    boardEl.classList.toggle('won', st.result === 'win');
    var cats = C.cats(st).length;
    msgEl.className = 'msg' + (st.result ? ' ' + st.result : noteKind ? ' ' + noteKind : '');
    if (st.result === 'win') msgEl.textContent = 'Every cat has its nap spot. You win!';
    else if (st.result === 'lose') msgEl.textContent = 'Out of hearts. Try the same board again?';
    else if (note) msgEl.textContent = note;
    else if (!st.taps) msgEl.textContent = 'One cat in every row, column and patch. No two cats touch.';
    else msgEl.textContent = cats + ' of ' + n + ' cats asleep.';
    hintBtn.disabled = paused || over;
    $('clear').disabled = paused || over || !st.marks.some(function (v, j) { return v === C.X && st.wrong.indexOf(j) < 0; });
    pauseBtn.disabled = over || !st.taps;
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    panel.hidden = !paused;
    if (paused) $('pn-text').textContent = L.name + ' \u00b7 ' + st.code + ' \u00b7 ' + cats + ' of ' + n + ' cats so far.';
    boardEl.setAttribute('data-result', st.result || '');
    boardEl.setAttribute('data-cats', String(cats));
    boardEl.setAttribute('data-mistakes', String(st.mistakes));
  }

  // ---- play ----
  function start(code) {
    var s = C.create(code);
    if (!s) return false;
    if (window.FX && FX.clear) FX.clear();   // a new board starts clean: no confetti from the last win
    resetInput();
    st = s; paused = false; recorded = false; elapsed = 0; focus = -1; note = ''; noteKind = ''; hintAt = -1;
    set.level = s.level; saveSet();
    overlay.classList.remove('show');
    build();
    runClock(true);
    save(); render();
    return true;
  }
  function finish() {
    runClock(false);
    if (!recorded) {
      recorded = true;
      var won = st.result === 'win', b = best(), newBest = false;
      if (won && !(b[st.level] <= elapsed)) {
        newBest = b[st.level] == null;   // no best on this level yet: this win is the best yet
        b[st.level] = elapsed; try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) { /* ignore */ }
      }
      if (window.Stats) Stats.record('pipnaps', { result: won ? 'win' : 'loss', timeMs: won ? elapsed : 0, level: st.level, daily: st.daily,
        extra: { mistakes: st.mistakes, hints: st.hints, daily: st.daily ? 1 : 0 } });
      var L = C.LEVELS[st.level], fast = best()[st.level];
      $('ov-title').textContent = won ? 'All asleep!' : 'The nap is over';
      $('ov-text').textContent = won
        ? L.name + ' in ' + Run.mmss(elapsed) + ', ' + st.mistakes + (st.mistakes === 1 ? ' mistake' : ' mistakes') + ', ' + st.hints + (st.hints === 1 ? ' hint' : ' hints') +
          (newBest ? '. Fastest yet!' : fast != null ? '. Fastest: ' + Run.mmss(fast) + '.' : '.')
        : 'Three cats went where no cat belongs. The same board is waiting.';
      setTimeout(function () {
        overlay.classList.add('show');
        $('ov-new').focus({ preventScroll: true });
      }, window.FX && FX.on() ? 600 : 0);
      if (won && window.FX) { FX.confetti(70); FX.pop(boardEl); }
      if (won && window.FX && newBest) FX.badge($('time'), 'Fastest!', { place: 'near' });
    }
    save();
  }
  function flash(i) {
    var c = cells[i];
    if (!c) return;
    c.classList.add('flash');
    setTimeout(function () { c.classList.remove('flash'); }, 450);
  }
  function after(r, i) {
    if (!r.ok) return;
    if (!since && !st.result) runClock(true);
    hintAt = -1;
    if (r.mistake) { note = 'No cat sleeps there. That cost a heart.'; noteKind = 'oops'; }
    else { note = ''; noteKind = ''; }
    render();
    if (r.mistake) flash(i);
    if (st.result) finish(); else save();
  }
  function act(i, mark) {
    if (!st || paused || st.result || i < 0) return;
    after(mark == null ? C.tap(st, i) : C.setMark(st, i, mark), i);
  }
  function hint() {
    if (!st || paused || st.result) return;
    clearPendingTap();
    var h = C.useHint(st);
    if (!h) return;
    if (!since) runClock(true);
    hintAt = h.i; note = 'Hint: ' + h.why; noteKind = '';
    render();
    if (st.result) finish(); else save();
  }
  function clearX() {
    if (!st || paused || st.result) return;
    clearPendingTap();
    for (var i = 0; i < st.marks.length; i++) if (st.marks[i] === C.X && st.wrong.indexOf(i) < 0) st.marks[i] = C.EMPTY;
    note = ''; noteKind = ''; hintAt = -1;
    save(); render();
  }
  function setPaused(v, quiet) {
    if (!st || st.result || !st.taps) v = false;
    if (v === paused) { if (v) save(); return; }
    if (v) { clearPendingTap(); cancelGesture(); }
    paused = v;
    runClock(!v && !st.result);
    save(); render();
    if (!quiet) (paused ? $('resume') : pauseBtn).focus({ preventScroll: true });
  }
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }
  function newBoard(level) { start(C.randomCode(level || set.level)); }
  function daily(level) {
    var code = C.dailyCode(level || set.level);
    if (st && st.code === code) { overlay.classList.remove('show'); setPaused(false, true); render(); return; }  // already open
    start(code);
  }
  function setLevel(lv) {
    if (lv === set.level && st && st.level === lv) return;
    set.level = lv; saveSet();
    if (st && st.daily) daily(lv); else newBoard(lv);
  }

  // ---- input ----
  function cellAt(e) {
    var t = e.target;
    if (t && t.getAttribute && t.getAttribute('data-i') != null) return +t.getAttribute('data-i');
    var m = boardEl.getScreenCTM();
    if (!m) return -1;
    var p = boardEl.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    p = p.matrixTransform(m.inverse());
    var c = Math.floor((p.x - PAD) / 10), r = Math.floor((p.y - PAD) / 10);
    return r >= 0 && r < st.n && c >= 0 && c < st.n ? r * st.n + c : -1;
  }
  function clearPendingTap() {
    if (tapTimer) { clearTimeout(tapTimer); tapTimer = 0; }
    pendingTap = null;
  }
  function cancelGesture() {
    if (gesture && gesture.timer) clearTimeout(gesture.timer);
    gesture = null;
  }
  function resetInput() { clearPendingTap(); cancelGesture(); lastTap = null; }
  // A tap on another cell while one is waiting: play the first now rather than lose it.
  function flushPendingTap() {
    var p = pendingTap;
    if (!p) return;
    clearPendingTap();
    if (st === p.game) act(p.i);
  }
  function queueTap(i, game) {
    pendingTap = { i: i, game: game };
    lastTap = { i: i, at: Date.now() };
    tapTimer = setTimeout(function () {
      tapTimer = 0;
      var p = pendingTap;
      pendingTap = null; lastTap = null;
      if (p && st === p.game) act(p.i);
    }, TAP_DELAY);
  }
  function placeCat(g) {
    clearPendingTap();
    if (st === g.game) act(g.i, C.CAT);
  }
  boardEl.addEventListener('pointerdown', function (e) {
    if (!st || paused || st.result || e.isPrimary === false) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var i = cellAt(e);
    if (i < 0) return;
    e.preventDefault();
    var second = !!(pendingTap && pendingTap.i === i && lastTap && lastTap.i === i &&
      Date.now() - lastTap.at <= DOUBLE_MS);
    if (pendingTap) {
      if (second) clearPendingTap();   // the first tap never plays: no X flash, no extra tap count
      else flushPendingTap();
    }
    if (gesture) cancelGesture();
    var g = { id: e.pointerId, i: i, x: e.clientX, y: e.clientY, at: Date.now(),
      long: false, moved: false, double: second, game: st, timer: 0 };
    gesture = g;
    try { boardEl.setPointerCapture(e.pointerId); } catch (ignore) { /* no capture */ }
    g.timer = setTimeout(function () {
      g.timer = 0;
      if (gesture !== g || g.moved || st !== g.game) return;
      g.long = true;
      placeCat(g);
    }, LONG_MS);
  });
  boardEl.addEventListener('pointermove', function (e) {
    var g = gesture;
    if (!g || e.pointerId !== g.id || g.moved) return;
    if (Math.abs(e.clientX - g.x) > MOVE_PX || Math.abs(e.clientY - g.y) > MOVE_PX) {
      g.moved = true;
      if (g.timer) { clearTimeout(g.timer); g.timer = 0; }
    }
  });
  boardEl.addEventListener('pointerup', function (e) {
    var g = gesture;
    if (!g || e.pointerId !== g.id) return;
    e.preventDefault();
    if (g.timer) { clearTimeout(g.timer); g.timer = 0; }
    gesture = null;
    if (g.moved || st !== g.game || cellAt(e) !== g.i) return;
    if (g.double || g.long || Date.now() - g.at >= LONG_MS) { placeCat(g); return; }
    queueTap(g.i, g.game);
  });
  function cancelPointer(e) {
    if (!gesture || e.pointerId !== gesture.id) return;
    cancelGesture();
  }
  boardEl.addEventListener('pointercancel', cancelPointer);
  boardEl.addEventListener('lostpointercapture', cancelPointer);
  boardEl.addEventListener('contextmenu', function (e) { if (st && cellAt(e) >= 0) e.preventDefault(); });
  // Assistive-tech activation can send a click with no pointer events and detail 0.
  boardEl.addEventListener('click', function (e) { if (st && e.detail === 0) { clearPendingTap(); act(cellAt(e)); } });
  boardEl.setAttribute('tabindex', '0');
  boardEl.addEventListener('keydown', function (e) {
    if (!st || paused || st.result) return;
    var n = st.n, k = e.key;
    if (focus < 0) focus = 0;
    clearPendingTap();
    var r = Math.floor(focus / n), c = focus % n;
    if (k === 'ArrowLeft') c = Math.max(0, c - 1);
    else if (k === 'ArrowRight') c = Math.min(n - 1, c + 1);
    else if (k === 'ArrowUp') r = Math.max(0, r - 1);
    else if (k === 'ArrowDown') r = Math.min(n - 1, r + 1);
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); act(focus); return; }
    else if (k === 'x' || k === 'X') { e.preventDefault(); act(focus, st.marks[focus] === C.X ? C.EMPTY : C.X); return; }
    else if (k === 'c' || k === 'C') { e.preventDefault(); act(focus, st.marks[focus] === C.CAT ? C.EMPTY : C.CAT); return; }
    else if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); act(focus, C.EMPTY); return; }
    else return;
    e.preventDefault();
    focus = r * n + c;
    render();
  });
  hintBtn.addEventListener('click', hint);
  $('clear').addEventListener('click', clearX);
  $('new').addEventListener('click', function () { newBoard(); });
  $('daily').addEventListener('click', function () { daily(); });
  ['easy', 'medium', 'hard'].forEach(function (lv) { $('lv-' + lv).addEventListener('click', function () { setLevel(lv); }); });
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  $('resume').addEventListener('click', function () { setPaused(false); });
  $('ov-new').addEventListener('click', function () { newBoard(); });
  $('ov-again').addEventListener('click', function () { start(st.code); });
  $('ov-close').addEventListener('click', function () { overlay.classList.remove('show'); });
  function playCode() {
    var p = C.parseCode($('code-in').value);
    $('code-err').textContent = p ? '' : 'Codes look like E-04213 (Easy), M-04213 (Medium) or H-04213 (Hard).';
    if (p) { start(p.code); $('code-in').value = ''; }
  }
  $('play-code').addEventListener('click', playCode);
  $('code-in').addEventListener('keydown', function (e) { if (e.key === 'Enter') playCode(); });
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') overlay.classList.remove('show'); return; }
    if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && paused)) { e.preventDefault(); setPaused(!paused); }
    else if (e.key === 'h' || e.key === 'H') hint();
    else if (e.key === 'n' || e.key === 'N') newBoard();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPaused(true, true); });
  document.addEventListener('og:exit', function () { setPaused(true, true); save(); });
  window.addEventListener('pagehide', save);

  // ?daily is handled by js/app.js (it taps #daily).
  if (load()) { build(); if (!paused && !st.result) runClock(true); render(); }
  else newBoard();
})();
