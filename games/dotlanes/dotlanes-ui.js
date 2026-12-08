// Dot Lanes play screen. Boards, solver, levels and lane rules live in dotlanes.js.
// Drag from a dot to draw its lane; drag back to shorten it; tap a dot to start again.
// Lanes never share a cell. Win: every pair joined and every cell used.
// Saves in og.dotlanes.v1 (reopens paused), solved levels in og.dotlanes.done.v1, records Stats.
(function () {
  'use strict';
  var D = window.DotLanes, FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'og.dotlanes.v1', SET_KEY = 'og.dotlanes.settings.v1', DONE_KEY = 'og.dotlanes.done.v1';
  var NS = 'http://www.w3.org/2000/svg', UNDO_MAX = 60;
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  // Pair colours (13 at most). The number on each dot tells them apart too.
  var COLOURS = ['#c62828', '#1565c0', '#2e7d32', '#f9a825', '#6a1b9a', '#ef6c00', '#00838f', '#ad1457',
    '#6d4c41', '#9e9d24', '#283593', '#757575', '#7cb342'];
  var COLOUR_NAMES = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'teal', 'pink', 'brown', 'olive', 'indigo', 'grey', 'lime'];
  var DARK_TEXT = { 3: 1, 9: 1, 12: 1 };   // light colours get a dark number
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  var boardEl = $('board'), sizeSel = $('size'), statusEl = $('status'), noteEl = $('note');
  var overlay = $('overlay'), codeEl = $('code'), dailyTag = $('daily-tag'), timerEl = $('timer');
  var captionEl = $('caption'), lvlEl = $('lvl');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
  var mainEl = document.querySelector('main');

  var S = null, B = null, cur = 0, pen = -1, before = null, pointer = null;
  var runningSince = 0, lastSaved = 0, toastTimer = 0;
  var BANDS = D.bands();
  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } }
  // Saves from before v1.58 (30 levels a size) move to the new numbers once.
  var mig = D.migrate(readJSON(SET_KEY), readJSON(DONE_KEY), readJSON(KEY));
  var settings = mig.set, done = mig.done;
  if (mig.changed) {
    writeJSON(SET_KEY, settings);
    writeJSON(DONE_KEY, done);
    if (mig.game) writeJSON(KEY, mig.game);
    else if (mig.gone) { try { localStorage.removeItem(KEY); } catch (e) { /* blocked */ } }
  }
  function fmt(ms) {
    var t = Math.floor(ms / 1000), m = Math.floor(t / 60), sec = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  function clone(l) { return l.map(function (x) { return x.slice(); }); }
  function timerOn() { return settings.timer !== false; }
  function bandOf(b) { return BANDS[b.n] || []; }
  function numInBand(b) { return bandOf(b).indexOf(b.level) + 1; }
  function label(b) {
    if (b.daily) return 'Daily ' + (+b.daily.slice(6)) + ' ' + MONTHS[+b.daily.slice(4, 6) - 1];
    return b.n + '\u00d7' + b.n + ' #' + numInBand(b);
  }
  function statLevel() { return B.daily ? 'daily' : 's' + B.n; }
  function prog() { return D.progress(B, S.lanes); }
  function started() { return S.lanes.some(function (l) { return l.length > 1; }); }
  function inProgress() { return S && !S.over && S.moves > 0; }

  // ---- board ----
  function fit() {
    var availW = Math.min(440, (mainEl.clientWidth || window.innerWidth) - 12);
    var availH = Math.max(260, (window.innerHeight || 700) - 300);
    var cell = Math.max(28, Math.floor(Math.min(availW, availH) / B.n));
    boardEl.setAttribute('width', B.n * cell);
    boardEl.setAttribute('height', B.n * cell);
  }
  window.addEventListener('resize', function () { if (B) fit(); });
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function xy(i, n) { return [(i % n) + 0.5, ((i / n) | 0) + 0.5]; }
  // Draws board b with lanes into an svg. live: the play board (cursor, pen ring, labels).
  function draw(svg, b, lanes, live) {
    var n = b.n, i, p;
    svg.textContent = '';
    svg.setAttribute('viewBox', '0 0 ' + n + ' ' + n);
    var g = el('g', {}, svg);
    for (p = 0; p < b.k; p++) {
      for (i = 0; i < lanes[p].length; i++) {
        var c = lanes[p][i];
        el('rect', { 'class': 'tint', x: c % n, y: (c / n) | 0, width: 1, height: 1, fill: COLOURS[p] }, g);
      }
    }
    for (i = 1; i < n; i++) {
      el('line', { 'class': 'gl', x1: i, y1: 0, x2: i, y2: n }, g);
      el('line', { 'class': 'gl', x1: 0, y1: i, x2: n, y2: i }, g);
    }
    for (p = 0; p < b.k; p++) {
      if (lanes[p].length < 2) continue;
      var pts = lanes[p].map(function (q) { return xy(q, n).join(','); }).join(' ');
      el('polyline', { 'class': 'lane' + (live && p === pen ? ' on' : ''), points: pts, stroke: COLOURS[p] }, svg);
    }
    for (p = 0; p < b.k; p++) {
      for (var e = 0; e < 2; e++) {
        var d = b.dots[p][e], at = xy(d, n);
        el('circle', { 'class': 'dot', cx: at[0], cy: at[1], r: 0.38, fill: COLOURS[p], 'data-p': p }, svg);
        var t = el('text', { 'class': 'num' + (DARK_TEXT[p] ? ' dk' : ''), x: at[0], y: at[1] + 0.01 }, svg);
        t.textContent = String(p + 1);
      }
    }
    if (live && pen >= 0) {
      var L = lanes[pen], h = xy(L[L.length - 1], n);
      el('circle', { 'class': 'ring', cx: h[0], cy: h[1], r: 0.45 }, svg);
    }
    if (live && document.activeElement === svg && !S.over) {
      el('rect', { 'class': 'cur', x: cur % n + 0.06, y: ((cur / n) | 0) + 0.06, width: 0.88, height: 0.88 }, svg);
    }
  }

  // ---- state ----
  function save() {
    syncClock();
    lastSaved = Date.now();
    writeJSON(KEY, S);
  }
  function load() {
    var s = readJSON(KEY);
    var b = s && D.board(s.id);
    if (!b || !D.valid(b, s.lanes)) return null;
    s.elapsed = +s.elapsed || 0;
    s.moves = +s.moves || 0;
    s.hints = +s.hints || 0;
    s.over = s.over === 'win' ? 'win' : null;
    s.undo = Array.isArray(s.undo) ? s.undo.filter(function (u) { return D.valid(b, u); }).slice(-UNDO_MAX) : [];
    s.label = label(b);
    B = b;
    S = s;
    S.paused = !S.over && started();   // reopening mid-game starts paused
    return S;
  }
  function newGame(id) {
    var b = D.board(id);
    if (!b) return;
    stopClock();
    if (inProgress() && window.Stats) Stats.record('dotlanes', { result: 'loss', level: statLevel() });
    hideOverlay();
    B = b;
    pen = -1;
    S = { id: b.id, label: label(b), daily: b.daily, lanes: D.emptyLanes(b), undo: [], elapsed: 0, moves: 0, hints: 0,
      over: null, paused: false };
    if (!b.daily) {
      settings.size = b.n;
      settings.last = settings.last || {};
      settings.last[b.n] = b.level;
      writeJSON(SET_KEY, settings);
    }
    cur = b.dots[0][0];
    fit();
    save();
    render();
  }
  // The level to open for a size: the last one played there, else the first not solved.
  function levelFor(n) {
    var band = BANDS[n] || [];
    var last = settings.last && settings.last[n];
    if (band.indexOf(last) >= 0) return last;
    for (var i = 0; i < band.length; i++) if (!done['L' + band[i]]) return band[i];
    return band[0];
  }

  // ---- timer ----
  function syncClock() {
    if (!S || !runningSince) return;
    var now = Date.now();
    S.elapsed += now - runningSince;
    runningSince = now;
  }
  function startClock() {
    if (S && !S.over && !S.paused && !runningSince && document.visibilityState !== 'hidden') runningSince = Date.now();
    renderTime();
  }
  function stopClock() { syncClock(); runningSince = 0; }
  function renderTime() { if (S) { syncClock(); timerEl.textContent = fmt(S.elapsed); } }
  setInterval(function () {
    if (!runningSince) return;
    renderTime();
    if (Date.now() - lastSaved > 5000) save();
  }, 250);
  function leave() { endStroke(); if (S && !S.over && !S.paused && S.moves > 0) pause(); else if (S) save(); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') leave(); });
  window.addEventListener('pagehide', function () { if (S) save(); });
  document.addEventListener('og:exit', leave);

  // ---- play ----
  function canPlay() { return S && !S.over && !S.paused; }
  function joinedSet() { var o = {}; for (var p = 0; p < B.k; p++) if (D.joined(B, S.lanes[p], p)) o[p] = 1; return o; }
  function startStroke(x) {
    if (!canPlay()) return false;
    var snap = clone(S.lanes), was = joinedSet();
    var p = D.grab(B, S.lanes, x);
    if (p < 0) { toast('Start on a dot, or on a lane you drew.'); return false; }
    before = { lanes: snap, joined: was };
    pen = p;
    startClock();
    render();
    return true;
  }
  function moveStroke(x) {
    if (pen < 0 || !canPlay()) return;
    if (D.drag(B, S.lanes, pen, x)) render();
  }
  function endStroke() {
    if (pen < 0) return;
    var p = pen;
    pen = -1;
    var changed = before && JSON.stringify(before.lanes) !== JSON.stringify(S.lanes);
    if (changed) {
      pushUndo(before.lanes);
      S.moves++;
      if (D.joined(B, S.lanes[p], p) && !before.joined[p] && FX) FX.vibrate(12);
    }
    before = null;
    afterMove();
  }
  function pushUndo(l) {
    S.undo.push(l);
    if (S.undo.length > UNDO_MAX) S.undo.shift();
  }
  function afterMove() {
    if (prog().won) { win(); return; }
    save(); render();
  }
  function undo() {
    if (!canPlay() || !S.undo.length) return;
    endStroke();
    S.lanes = S.undo.pop();
    S.moves++;
    save(); render();
  }
  function reset() {
    if (!canPlay() || !S.lanes.some(function (l) { return l.length; })) return;
    endStroke();
    pushUndo(clone(S.lanes));
    S.lanes = D.emptyLanes(B);
    S.moves++;
    save(); render();
    toast('Board cleared. Undo brings the lines back.');
  }
  function hint() {
    if (!canPlay()) return;
    endStroke();
    var snap = clone(S.lanes);
    var p = D.hint(B, S.lanes, S.hints);
    if (p < 0) { toast('Every lane you drew is right.'); return; }
    pushUndo(snap);
    S.hints++;
    S.moves++;
    startClock();
    toast('Hint: lane ' + (p + 1) + ' (' + COLOUR_NAMES[p] + ').');
    afterMove();
  }

  function best() {
    if (!window.Stats) return 0;
    var b = Stats.summary('dotlanes').best[statLevel()];
    return b && b.timeMs || 0;
  }
  function win() {
    stopClock();
    pen = -1;
    S.over = 'win';
    var prev = best();
    if (!B.daily) { done['L' + B.level] = 1; writeJSON(DONE_KEY, done); }
    if (window.Stats) Stats.record('dotlanes', { result: 'win', timeMs: S.elapsed, level: statLevel(),
      extra: { hints: S.hints }, daily: !!B.daily && B.daily === D.dateKey() });
    save(); render();
    if (FX) { FX.confetti(); FX.vibrate(30); }
    var note = prev && S.elapsed < prev ? ' (new best!)' : '';
    setTimeout(function () { if (S.over === 'win') showResult(note); }, FX && FX.reduced() ? 300 : 900);
  }
  function nextId() {
    if (B.daily) return 'L' + levelFor(settings.size || 5);
    var band = bandOf(B), i = band.indexOf(B.level);
    if (i < band.length - 1) return 'L' + band[i + 1];
    var bigger = BANDS[B.n + 1];
    return bigger ? 'L' + levelFor(B.n + 1) : null;
  }
  function showResult(note) {
    $('ov-title').textContent = 'All joined!';
    $('ov-text').textContent = 'Every pair joined and every cell used' + (B.daily ? ' on the Daily.' : ' on ' + label(B) + '.');
    $('ov-time').textContent = fmt(S.elapsed);
    $('ov-code').textContent = label(B);
    $('ov-hints').textContent = String(S.hints);
    var b = best();
    $('ov-best').textContent = b ? fmt(b) + (note || '') : '\u2013';
    var nx = nextId();
    $('ov-next').hidden = !nx;
    overlay.classList.add('show');
    (nx ? $('ov-next') : $('ov-close')).focus();
  }
  function hideOverlay() { overlay.classList.remove('show'); }

  // ---- pause ----
  function pause() {
    if (!S || S.over || S.paused) return;
    endStroke();
    stopClock();
    S.paused = true;
    save(); render();
    liveEl.textContent = 'Paused at ' + fmt(S.elapsed) + '.';
    if (document.visibilityState !== 'hidden') resumeBtn.focus();
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false;
    save(); render();
    if (S.moves > 0) startClock();
    liveEl.textContent = 'Resumed.';
    boardEl.focus();
  }
  function renderPause() {
    var p = !!S.paused;
    pauseOv.hidden = !p;
    mainEl.classList.toggle('paused', p);
    boardEl.inert = p;
    if (p) boardEl.setAttribute('aria-hidden', 'true'); else boardEl.removeAttribute('aria-hidden');
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = p ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = !!S.over;
    if (p) {
      $('pz-code').textContent = label(B);
      $('pz-time').textContent = fmt(S.elapsed);
      $('pz-pairs').textContent = prog().joined + ' of ' + B.k;
    }
  }

  // ---- render ----
  function render() {
    draw(boardEl, B, S.lanes, true);
    var pr = prog();
    codeEl.textContent = label(B);
    dailyTag.hidden = !B.daily;
    noteEl.textContent = 'Pairs ' + pr.joined + ' of ' + B.k + ' \u00b7 Cells ' + Math.floor(pr.filled * 100 / pr.total) + '%';
    var cap = '';
    if (S.over) cap = 'All joined!';
    else if (pr.joined === B.k) cap = 'Every pair is joined. Now use every cell too.';
    else if (!started()) cap = 'Drag from a dot to its twin.';
    captionEl.textContent = cap;
    if (B.daily) {
      lvlEl.textContent = 'Daily, ' + B.n + ' \u00d7 ' + B.n;
    } else {
      lvlEl.textContent = 'Level ' + numInBand(B) + ' of ' + bandOf(B).length;
      if (done['L' + B.level]) {
        var tick = document.createElement('span');
        tick.className = 'dl-tick';
        tick.textContent = '\u2713';
        tick.setAttribute('aria-label', 'solved');
        lvlEl.appendChild(tick);
      }
    }
    var band = bandOf(B), at = band.indexOf(B.level);
    $('prev').disabled = !!B.daily ? false : at <= 0;
    $('next').disabled = !!B.daily ? false : at >= band.length - 1;
    $('undo').disabled = !S.undo.length || !!S.over;
    $('hint').disabled = !!S.over;
    $('reset').disabled = !!S.over;
    renderTime();
    timerEl.classList.toggle('dl-off', !timerOn());
    $('show-timer').setAttribute('aria-pressed', String(timerOn()));
    sizeSel.value = String(B.daily ? settings.size || 5 : B.n);
    var msg = [];
    for (var p = 0; p < B.k; p++) msg.push((p + 1) + ' ' + COLOUR_NAMES[p] + (D.joined(B, S.lanes[p], p) ? ' joined' : ''));
    boardEl.setAttribute('aria-label', 'Board ' + B.n + ' by ' + B.n + '. Pairs: ' + msg.join(', ') + '.');
    renderPause();
  }

  // ---- touch and mouse ----
  function cellAt(e) {
    var r = boardEl.getBoundingClientRect();
    var x = Math.floor((e.clientX - r.left - 2) / ((r.width - 4) / B.n));
    var y = Math.floor((e.clientY - r.top - 2) / ((r.height - 4) / B.n));
    if (x < 0 || y < 0 || x >= B.n || y >= B.n) return -1;
    return y * B.n + x;
  }
  boardEl.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || !canPlay()) return;
    var i = cellAt(e);
    if (i < 0) return;
    e.preventDefault();
    endStroke();
    cur = i;
    if (startStroke(i)) {
      pointer = e.pointerId;
      try { boardEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
  });
  boardEl.addEventListener('pointermove', function (e) {
    if (pointer !== e.pointerId) return;
    var i = cellAt(e);
    if (i >= 0) { cur = i; moveStroke(i); }
  });
  function up(e) {
    if (pointer !== e.pointerId) return;
    pointer = null;
    endStroke();
  }
  boardEl.addEventListener('pointerup', up);
  boardEl.addEventListener('pointercancel', up);
  boardEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  boardEl.addEventListener('focus', function () { if (S) render(); });
  boardEl.addEventListener('blur', function () { if (S && pen < 0) render(); });

  // ---- choices ----
  function confirmLose(what) {
    return !inProgress() || window.confirm(what + ' Your lines on this board will be lost.');
  }
  function play(id) {
    if (S && S.id === id) { hideOverlay(); if (S.over) showResult(''); return; }
    if (!confirmLose('Open ' + label(D.board(id)) + '?')) { render(); return; }
    newGame(id);
  }
  function toast(msg) {
    statusEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { statusEl.textContent = ''; }, 4000);
  }
  function stepLevel(d) {
    if (B.daily) { play('L' + levelFor(settings.size || 5)); return; }
    var band = bandOf(B), i = band.indexOf(B.level) + d;
    if (i >= 0 && i < band.length) play('L' + band[i]);
  }

  $('show-timer').addEventListener('click', function () { settings.timer = !timerOn(); writeJSON(SET_KEY, settings); render(); });
  sizeSel.addEventListener('change', function () {
    var n = +sizeSel.value;
    if (!BANDS[n]) return;
    var id = 'L' + levelFor(n);
    if (!confirmLose('Open a ' + n + ' \u00d7 ' + n + ' board?')) { render(); return; }
    settings.size = n; writeJSON(SET_KEY, settings);
    newGame(id);
  });
  $('prev').addEventListener('click', function () { stepLevel(-1); });
  $('next').addEventListener('click', function () { stepLevel(1); });
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  $('undo').addEventListener('click', undo);
  $('reset').addEventListener('click', reset);
  $('hint').addEventListener('click', hint);
  $('daily').addEventListener('click', function () { play(D.dailyId(new Date())); });
  $('ov-next').addEventListener('click', function () { var nx = nextId(); if (nx) newGame(nx); });
  $('ov-close').addEventListener('click', hideOverlay);

  document.addEventListener('keydown', function (e) {
    if (!S) return;
    var tag = e.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'SUMMARY') return;
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') hideOverlay(); return; }
    var k = e.key, handled = true, plain = !e.ctrlKey && !e.metaKey && !e.altKey;
    var key = function (c) { return plain && (k === c || k === c.toUpperCase()); };
    if (S.paused) {
      if (key('p') || k === 'Escape') { resume(); e.preventDefault(); }
      return;
    }
    var onBoard = e.target === boardEl || e.target === document.body;
    var n = B.n, r = (cur / n) | 0, c = cur % n, to = -1;
    if (k === 'ArrowUp' && r > 0) to = cur - n;
    else if (k === 'ArrowDown' && r < n - 1) to = cur + n;
    else if (k === 'ArrowLeft' && c > 0) to = cur - 1;
    else if (k === 'ArrowRight' && c < n - 1) to = cur + 1;
    if (/^Arrow/.test(k)) {
      if (to >= 0 && onBoard) {
        if (pen >= 0) {
          moveStroke(to);
          var L = S.lanes[pen];
          cur = L[L.length - 1];
          if (D.joined(B, L, pen)) endStroke();
          else render();
        } else { cur = to; render(); }
      }
    } else if ((k === ' ' || k === 'Enter') && onBoard) {
      if (pen >= 0) endStroke(); else startStroke(cur);
    } else if (k === 'Escape' && pen >= 0) endStroke();
    else if (key('u')) undo();
    else if (key('h')) hint();
    else if (key('p')) pause();
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- how to play: a small solved board ----
  var ex = $('howto-board');
  if (ex) {
    var E = D.decode(D.EXAMPLE, true);
    E.k = E.dots.length;
    draw(ex, E, E.dots.map(function (d, p) { return D.answerLane(E, p); }), false);
  }

  // ---- start ----
  S = load();
  if (S) {
    cur = B.dots[0][0];
    fit();
    if (S.paused) save();
    render();
  } else {
    var n0 = BANDS[settings.size] ? settings.size : 5;
    newGame('L' + levelFor(n0));
    if (mig.gone) toast('Now 10 levels a size. Your old level is gone, so here is ' + label(B) + '.');
  }
})();
