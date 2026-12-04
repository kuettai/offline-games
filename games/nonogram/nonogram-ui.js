// Nonogram play screen (v1.9.0). Logic and codes live in nonogram.js, pictures in pictures.js.
// A cell is 0 empty, 1 filled, 2 marked X. Tap or drag paints a run in one stroke
// (pointer events, so touch, pen and mouse work the same); hold a square to mark X.
// Saves in progress (og.nonogram.v1), reopens paused, records Stats, and keeps the
// pictures you solved (og.nonogram.pics.v1) for the gallery.
// v1.13.0: Normal / Hard (L codes), 20 x 20 and 25 x 25 with a Zoom that pans
// (Move mode), and Grey finished clues (on by default).
(function () {
  'use strict';
  var NG = window.Nonogram, FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'og.nonogram.v1', PICS_KEY = 'og.nonogram.pics.v1', SET_KEY = 'og.nonogram.settings.v1';
  var HOLD_MS = 450;
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  // Random patterns get one colour from their seed.
  var RANDOM_INKS = ['b', 'g', 'r', 'v', 'o', 'd', 'n', 'c'];

  var boardEl = $('board'), levelSel = $('level'), statusEl = $('status'), noteEl = $('note');
  var overlay = $('overlay'), codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err');
  var codeEl = $('code'), dailyTag = $('daily-tag'), timerEl = $('timer'), captionEl = $('caption');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
  var undoBtn = $('undo'), modeFill = $('mode-fill'), modeX = $('mode-x'), mistakesBtn = $('show-mistakes');
  var mainEl = document.querySelector('main');
  var wrapEl = document.querySelector('.ng-wrap'), zoomBtn = $('zoom'), modeMove = $('mode-move');
  var lvNormal = $('lv-normal'), lvHard = $('lv-hard'), greyBtn = $('grey-clues');
  var ZOOM_CELL = 30, SMALL_CELL = 22;   // zoomed squares; below SMALL_CELL the Zoom button shows

  var S = null, P = null, n = 0, cur = 0, hot = -1;
  var cells = [], rowClues = [], colClues = [], checked = null;
  var runningSince = 0, lastSaved = 0, toastTimer = 0, stroke = null;
  var settings = readJSON(SET_KEY) || {};

  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } }
  function fmt(ms) {
    var t = Math.floor(ms / 1000), m = Math.floor(t / 60), sec = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  function label(size) { return size + ' \u00d7 ' + size; }
  function grey() { return settings.grey !== false; }
  function hardOn() { return !!settings.hard; }
  function statLevel() { return (P && P.hard ? 'h' : 's') + S.size; }
  function collected() { var c = readJSON(PICS_KEY); return Array.isArray(c) ? c : []; }

  // ---- board ----
  function clueHTML(list) {
    return (list.length ? list : [0]).map(function (x) { return '<span>' + x + '</span>'; }).join('');
  }
  // Draws clues and cells into el. Returns { cells, rows, cols }.
  function draw(el, puz, mini) {
    var sz = puz.size, cl = puz.clues;
    el.textContent = '';
    el.style.setProperty('--n', sz);
    var corner = document.createElement('div');
    corner.className = 'ng-corner';
    el.appendChild(corner);
    var cols = [], rows = [], cs = [];
    for (var c = 0; c < sz; c++) {
      var cc = document.createElement('div');
      cc.className = 'ng-clue ng-col' + ((c + 1) % 5 === 0 && c < sz - 1 ? ' b5' : '');
      cc.innerHTML = clueHTML(cl.cols[c]);
      cc.setAttribute('aria-label', 'Column ' + (c + 1) + ': ' + (cl.cols[c].join(' ') || '0'));
      el.appendChild(cc);
      cols.push(cc);
    }
    for (var r = 0; r < sz; r++) {
      var rc = document.createElement('div');
      rc.className = 'ng-clue ng-row' + ((r + 1) % 5 === 0 && r < sz - 1 ? ' b5' : '');
      rc.innerHTML = clueHTML(cl.rows[r]);
      rc.setAttribute('aria-label', 'Row ' + (r + 1) + ': ' + (cl.rows[r].join(' ') || '0'));
      el.appendChild(rc);
      rows.push(rc);
      for (c = 0; c < sz; c++) {
        var d = document.createElement('div');
        var k = 'nc';
        if ((c + 1) % 5 === 0 && c < sz - 1) k += ' b5r';
        if ((r + 1) % 5 === 0 && r < sz - 1) k += ' b5b';
        if (c === 0) k += ' el';
        if (r === 0) k += ' et';
        if (c === sz - 1) k += ' er';
        if (r === sz - 1) k += ' eb';
        d.className = k;
        d.dataset.base = k;
        d.dataset.i = r * sz + c;
        if (!mini) d.setAttribute('role', 'gridcell');
        d.style.setProperty('--d', ((r + c) * (sz > 10 ? 18 : 30)) + 'ms');
        el.appendChild(d);
        cs.push(d);
      }
    }
    fit(el, puz, mini);
    return { cells: cs, rows: rows, cols: cols };
  }
  // Size the grid: clue tracks from the widest clue, cells share the rest.
  // shortcut: clue width is estimated from digit counts (0.62 em a digit), not measured; fine for system fonts.
  function fit(el, puz, mini) {
    var sz = puz.size, cl = puz.clues;
    var avail = mini ? 130 : Math.min(sz > 15 ? 560 : 440, (mainEl.clientWidth || window.innerWidth) - 4);
    var guess = (avail - 36) / sz;
    var font = mini ? 11 : Math.max(12, Math.min(17, Math.round(guess * 0.52)));
    var gap = Math.max(3, Math.round(font * 0.25));
    var wide = 0, tall = 0;
    cl.rows.forEach(function (r) {
      var list = r.length ? r : [0], ch = 0;
      list.forEach(function (x) { ch += String(x).length; });
      wide = Math.max(wide, ch * font * 0.62 + (list.length - 1) * gap);
    });
    cl.cols.forEach(function (c) { tall = Math.max(tall, (c.length || 1)); });
    // Measure the real clue width when the grid is on screen (the estimate is the fallback).
    el.style.setProperty('--cf', font + 'px');
    el.style.setProperty('--rw', 'max-content');
    var rowClue = el.querySelector('.ng-row'), real = rowClue ? rowClue.getBoundingClientRect().width : 0;
    if (real > 0) wide = real - 6;
    var rw = Math.ceil(wide + 6), cell = Math.floor((avail - rw - 2) / sz);
    cell = Math.max(mini ? 14 : 12, Math.min(mini ? 20 : 48, cell));
    if (!mini) {
      // Zoom (v1.13.0): when squares would be small, a Zoom button gives ZOOM_CELL squares
      // in a strip that pans (clues stay in view: they are sticky).
      var small = cell < SMALL_CELL;
      zoomBtn.hidden = !small;
      var z = small && !!settings.zoom;
      if (z) {
        font = Math.max(font, 13);
        el.style.setProperty('--cf', font + 'px');
        var real2 = rowClue ? rowClue.getBoundingClientRect().width : 0;
        if (real2 > 0) rw = Math.ceil(real2);
        cell = ZOOM_CELL;
      }
      wrapEl.classList.toggle('zoom', z);
      el.classList.toggle('zoomed', z);
      zoomBtn.setAttribute('aria-pressed', String(z));
      modeMove.hidden = !z;
      if (!z && settings.move) settings.move = false;
    }
    el.style.setProperty('--cell', cell + 'px');
    el.style.setProperty('--cf', font + 'px');
    el.style.setProperty('--rw', rw + 'px');
    el.style.setProperty('--ch', Math.ceil(tall * font * 1.18 + 8) + 'px');
  }
  function buildBoard() {
    n = P.size;
    var b = draw(boardEl, P, false);
    cells = b.cells; rowClues = b.rows; colClues = b.cols;
    boardEl.classList.remove('revealed');
    if (S.solved) paintColours(true);
  }
  window.addEventListener('resize', function () { if (P) fit(boardEl, P, false); });

  // ---- state ----
  function save() {
    syncClock();
    lastSaved = Date.now();
    writeJSON(KEY, S);
  }
  function load() {
    var s = readJSON(KEY);
    var p = s && NG.fromCode(s.code);
    if (!p || !Array.isArray(s.cells) || s.cells.length !== p.size * p.size) return null;
    for (var i = 0; i < s.cells.length; i++) if (!(s.cells[i] === 0 || s.cells[i] === 1 || s.cells[i] === 2)) return null;
    s.history = Array.isArray(s.history) ? s.history : [];
    s.elapsed = +s.elapsed || 0;
    s.checks = +s.checks || 0;
    s.paused = !s.solved;   // reopening mid-game always starts paused
    P = p;
    return s;
  }
  function inProgress() { return S && !S.solved && (S.history.length > 0 || S.elapsed >= 1000); }

  function newGame(code, daily) {
    var c = NG.parseCode(code);
    if (!c) return;
    stopClock();
    if (inProgress() && window.Stats) Stats.record('nonogram', { result: 'loss', level: statLevel() });
    hideOverlay();
    P = NG.fromCode(c.code);
    S = { code: P.code, daily: daily || null, size: P.size, elapsed: 0, cells: new Array(P.size * P.size).fill(0),
      history: [], checks: 0, solved: false, paused: false };
    checked = null;
    buildBoard();
    cur = 0; hot = -1;
    levelSel.value = String(P.size);
    save();
    render();
    startClock();
  }
  // What New and Random give: Hard (an L code) when Hard is on and the size has it.
  function hardSize(size) { return NG.HARD_SIZES.indexOf(size) >= 0 ? size : 10; }
  // The next picture of this size you have not solved, in list order; a random one once all are done.
  function nextCode(size) {
    if (hardOn()) return NG.hardCode(hardSize(size));
    var got = collected(), list = NG.listOf(size), from = S && S.size === size ? NG.parseCode(S.code) : null;
    var start = from && from.kind === 'N' ? from.num : 0;
    for (var k = 0; k < list.length; k++) {
      var num = (start + k) % list.length + 1, code = NG.formatCode('N', size, num);
      if (got.indexOf(code) < 0 && (!S || code !== S.code)) return code;
    }
    return NG.randomCode(size);
  }

  // ---- timer ----
  function syncClock() {
    if (!S || !runningSince) return;
    var now = Date.now();
    S.elapsed += now - runningSince;
    runningSince = now;
  }
  function startClock() {
    if (S && !S.solved && !S.paused && !runningSince && document.visibilityState !== 'hidden') runningSince = Date.now();
    renderTime();
  }
  function stopClock() { syncClock(); runningSince = 0; }
  function renderTime() { if (S) { syncClock(); timerEl.textContent = fmt(S.elapsed); } }
  setInterval(function () {
    if (!runningSince) return;
    renderTime();
    if (Date.now() - lastSaved > 5000) save();
  }, 250);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { endStroke(); if (S && !S.solved && !S.paused) pause(); else if (S) save(); }
  });
  window.addEventListener('pagehide', function () { if (S) save(); });
  document.addEventListener('og:exit', function () { endStroke(); if (S && !S.solved && !S.paused) pause(); else if (S) save(); });

  // ---- play ----
  function canPlay() { return S && !S.solved && !S.paused; }
  function setCells(changes) {
    // changes: [[i, value]]; one undo step.
    var step = [];
    changes.forEach(function (ch) {
      if (S.cells[ch[0]] !== ch[1]) { step.push([ch[0], S.cells[ch[0]], ch[1]]); S.cells[ch[0]] = ch[1]; }
    });
    if (!step.length) return false;
    S.history.push(step);
    if (S.history.length > 500) S.history.shift();
    return true;
  }
  function afterMove(lastI) {
    checked = null;
    startClock();
    var won = checkWin();
    save();
    render();
    if (!won && FX && lastI != null) lineEffects(lastI);
  }
  // What a tap does to a cell in the current mode.
  function tapValue(v, xMode) {
    if (xMode) return v === 2 ? 0 : 2;
    return v === 1 ? 0 : 1;
  }
  function undo() {
    if (!canPlay()) return;
    var h = S.history.pop();
    if (!h) return;
    h.forEach(function (e) { S.cells[e[0]] = e[1]; });
    cur = h[h.length - 1][0];
    checked = null;
    save();
    render();
  }
  function clearAll() {
    if (!canPlay() || S.cells.every(function (v) { return !v; })) return;
    if (!window.confirm('Empty the whole grid? You can undo it.')) return;
    setCells(S.cells.map(function (v, i) { return [i, 0]; }));
    afterMove(null);
  }
  function wrongCells() {
    var out = [];
    for (var i = 0; i < S.cells.length; i++) {
      if ((S.cells[i] === 1 && !P.grid[i]) || (S.cells[i] === 2 && P.grid[i])) out.push(i);
    }
    return out;
  }
  function check() {
    if (!canPlay()) return;
    S.checks++;
    var w = wrongCells();
    checked = w;
    save();
    render();
    toast(w.length ? w.length + (w.length === 1 ? ' square is' : ' squares are') + ' wrong, marked in red.' : 'No mistakes so far.');
  }

  // Effects only: a line that now matches its clue gets a short sweep.
  function lineEffects(i) {
    var r = (i / n) | 0, c = i % n;
    [true, false].forEach(function (isRow) {
      var idx = [];
      for (var j = 0; j < n; j++) idx.push(isRow ? r * n + j : j * n + c);
      var target = isRow ? P.clues.rows[r] : P.clues.cols[c];
      if (!target.length) return;
      var mine = NG.runs(idx.map(function (q) { return S.cells[q] === 1 ? 1 : 0; }));
      if (NG.sameRuns(mine, target)) {
        FX.sweep(idx.filter(function (q) { return S.cells[q] === 1; }).map(function (q) { return cells[q]; }));
      }
    });
  }

  function bestTime() {
    if (!window.Stats) return 0;
    var b = Stats.summary('nonogram').best[statLevel()];
    return b && b.timeMs || 0;
  }
  function checkWin() {
    for (var i = 0; i < S.cells.length; i++) if ((S.cells[i] === 1) !== (P.grid[i] === 1)) return false;
    endStroke();
    stopClock();
    S.solved = true;
    var prev = bestTime(), fresh = 0;
    if (P.kind === 'N') {
      var got = collected();
      if (got.indexOf(P.code) < 0) { got.push(P.code); writeJSON(PICS_KEY, got); fresh = 1; }
    }
    if (window.Stats) Stats.record('nonogram', { result: 'win', timeMs: S.elapsed, level: statLevel(),
      extra: { pictures: fresh, checks: S.checks, random: P.kind !== 'N', hard: P.hard ? 1 : 0 }, daily: !!S.daily && S.daily === NG.dateKey() });
    paintColours(false);
    renderGallery();
    if (FX) { FX.confetti(); FX.vibrate(30); }
    var note = prev && S.elapsed < prev ? ' (new best!)' : '';
    setTimeout(function () { if (S.solved) showResult(note); }, FX && FX.reduced() ? 400 : 1300);
    return true;
  }
  function pictureName() { return P.kind === 'N' ? P.title : (P.hard ? 'Hard pattern ' : 'Pattern ') + P.code; }
  function colourOf(i) {
    if (!P.grid[i]) return '';
    if (P.colors) return P.colors[i];
    return NG.PALETTE[RANDOM_INKS[NG.parseCode(P.code).num % RANDOM_INKS.length]];
  }
  // The picture in colour: each square fades in, top left first (no delay with reduced motion).
  function paintColours(now) {
    cells.forEach(function (el, i) { var c = colourOf(i); if (c) el.style.setProperty('--pc', c); else el.style.removeProperty('--pc'); });
    boardEl.classList.toggle('instant', !!now);
    boardEl.classList.add('revealed');
    captionEl.textContent = pictureName();
  }
  function showResult(note) {
    $('ov-title').textContent = 'Solved!';
    $('ov-text').textContent = P.kind === 'N' ? 'It\u2019s ' + article(P.title) + '.' : 'You solved a ' + (P.hard ? 'Hard ' : '') + label(S.size) + ' pattern.';
    $('ov-time').textContent = fmt(S.elapsed);
    $('ov-checks').textContent = String(S.checks);
    $('ov-code').textContent = S.code;
    var b = bestTime();
    $('ov-best').textContent = b ? fmt(b) + ' ' + label(S.size) + (note || '') : '\u2013';
    overlay.classList.add('show');
    $('ov-new').focus();
  }
  function article(t) {
    if (/s$/.test(t) && !/ss$/.test(t)) return t.toLowerCase();   // "Cherries"
    return (/^[aeiou]/i.test(t) ? 'an ' : 'a ') + t.toLowerCase();
  }
  function hideOverlay() { overlay.classList.remove('show'); }

  // ---- pause ----
  function pause() {
    if (!S || S.solved || S.paused) return;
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
    startClock();
    liveEl.textContent = 'Resumed.';
    cells[cur].focus();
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
    pauseBtn.disabled = S.solved;
    ['clear', 'check'].forEach(function (id) { $(id).disabled = p || S.solved; });
    if (p) {
      $('pz-code').textContent = S.code;
      $('pz-level').textContent = label(S.size) + (P.hard ? ' Hard' : '');
      $('pz-time').textContent = fmt(S.elapsed);
      $('pz-checks').textContent = String(S.checks);
    }
  }

  // ---- render ----
  function lineState(isRow, k) {
    var mine = [];
    for (var j = 0; j < n; j++) mine.push(S.cells[isRow ? k * n + j : j * n + k] === 1 ? 1 : 0);
    return NG.sameRuns(NG.runs(mine), isRow ? P.clues.rows[k] : P.clues.cols[k]);
  }
  function render() {
    var focused = document.activeElement && document.activeElement.classList.contains('nc');
    var wrong = {};
    (checked || (settings.mistakes ? wrongCells() : [])).forEach(function (i) { wrong[i] = true; });
    var hr = hot >= 0 ? (hot / n) | 0 : -1, hc = hot >= 0 ? hot % n : -1;
    for (var i = 0; i < n * n; i++) {
      var v = S.cells[i], el = cells[i], r = (i / n) | 0, c = i % n;
      var cls = el.dataset.base + (v === 1 ? ' f' : v === 2 ? ' x' : '');
      if (wrong[i] && !S.solved) cls += ' wrong';
      if ((r === hr || c === hc) && !S.solved) cls += ' rel';
      if (i === cur && !S.solved) cls += ' cur';
      el.className = cls;
      el.tabIndex = i === cur ? 0 : -1;
      el.setAttribute('aria-label', 'Row ' + (r + 1) + ', column ' + (c + 1) + ': ' +
        (v === 1 ? 'filled' : v === 2 ? 'marked empty' : 'blank') + (wrong[i] ? ' (wrong)' : ''));
    }
    var g = grey();
    for (var k = 0; k < n; k++) {
      rowClues[k].classList.toggle('done', g && lineState(true, k));
      colClues[k].classList.toggle('done', g && lineState(false, k));
      rowClues[k].classList.toggle('on', k === hr);
      colClues[k].classList.toggle('on', k === hc);
    }
    codeEl.textContent = S.code;
    dailyTag.hidden = !(S.daily && S.daily === NG.dateKey());
    noteEl.textContent = 'Checks: ' + S.checks;
    if (!S.solved) captionEl.textContent = '';
    renderTime();
    undoBtn.disabled = S.history.length === 0 || S.solved || S.paused;
    modeFill.setAttribute('aria-pressed', String(!settings.x && !settings.move));
    modeX.setAttribute('aria-pressed', String(!!settings.x && !settings.move));
    modeMove.setAttribute('aria-pressed', String(!!settings.move));
    wrapEl.classList.toggle('moving', !!settings.move);
    greyBtn.setAttribute('aria-pressed', String(grey()));
    lvNormal.setAttribute('aria-pressed', String(!hardOn()));
    lvHard.setAttribute('aria-pressed', String(hardOn()));
    $('lv-note').textContent = P.hard ? 'This puzzle: Hard' : 'This puzzle: Normal';
    mistakesBtn.setAttribute('aria-pressed', String(!!settings.mistakes));
    renderPause();
    if (focused && !S.paused) cells[cur].focus();
  }

  // ---- strokes: tap, drag a run, hold for X ----
  function cellAt(x, y) {
    var el = document.elementFromPoint(x, y);
    el = el && el.closest ? el.closest('.nc') : null;
    return el && el.parentNode === boardEl ? +el.dataset.i : -1;
  }
  function strokeTo(j) {
    // Cells from the start to j along the stroke's row or column take the stroke's value;
    // cells the stroke left behind go back to what they were.
    var s = stroke, a = s.start, ar = (a / n) | 0, ac = a % n, jr = (j / n) | 0, jc = j % n;
    if (j !== a && !s.axis) s.axis = jr === ar ? 'r' : jc === ac ? 'c' : (Math.abs(jc - ac) >= Math.abs(jr - ar) ? 'r' : 'c');
    var want = {};
    want[a] = true;
    if (s.axis === 'r') for (var c = Math.min(ac, jc); c <= Math.max(ac, jc); c++) want[ar * n + c] = true;
    if (s.axis === 'c') for (var r = Math.min(ar, jr); r <= Math.max(ar, jr); r++) want[r * n + ac] = true;
    Object.keys(s.old).forEach(function (q) { if (!want[q]) { S.cells[q] = s.old[q]; delete s.old[q]; } });
    Object.keys(want).forEach(function (q) {
      q = +q;
      if (s.old[q] == null && S.cells[q] === s.from) { s.old[q] = S.cells[q]; S.cells[q] = s.value; }
    });
    hot = j;
    render();
  }
  function beginStroke(i, x, y) {
    if (!canPlay()) return;
    cur = i;
    var v = S.cells[i];
    stroke = { start: i, from: v, value: tapValue(v, !!settings.x), old: {}, axis: null, moved: false, x: x, y: y, hold: 0 };
    if (!settings.x) {
      stroke.hold = setTimeout(function () {
        // Held still: this stroke marks X instead.
        if (!stroke || stroke.moved) return;
        S.cells[i] = v;
        stroke.old = {};
        stroke.value = v === 2 ? 0 : 2;
        strokeTo(i);
        if (FX) FX.vibrate(12);
      }, HOLD_MS);
    }
    startClock();
    strokeTo(i);
  }
  function endStroke() {
    if (!stroke) return;
    var s = stroke;
    clearTimeout(s.hold);
    stroke = null;
    var step = Object.keys(s.old).map(function (q) { return [+q, s.old[q], S.cells[q]]; })
      .filter(function (e) { return e[1] !== e[2]; });
    if (step.length) {
      step.sort(function (a, b) { return a[0] - b[0]; });
      S.history.push(step);
      if (S.history.length > 500) S.history.shift();
      afterMove(s.start);
    } else render();
  }
  boardEl.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || settings.move) return;   // Move mode: the finger pans the zoomed grid
    var i = cellAt(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault();
    try { boardEl.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
    beginStroke(i, e.clientX, e.clientY);
  });
  boardEl.addEventListener('pointermove', function (e) {
    var i = cellAt(e.clientX, e.clientY);
    if (!stroke) {
      if (e.pointerType === 'mouse' && i !== hot && S && !S.paused) { hot = i; render(); }
      return;
    }
    if (Math.abs(e.clientX - stroke.x) + Math.abs(e.clientY - stroke.y) > 8) stroke.moved = true;
    if (i >= 0 && i !== hot) { stroke.moved = true; strokeTo(i); }
  });
  boardEl.addEventListener('pointerup', endStroke);
  boardEl.addEventListener('pointercancel', endStroke);
  boardEl.addEventListener('pointerleave', function (e) { if (!stroke && e.pointerType === 'mouse' && hot >= 0) { hot = -1; render(); } });
  boardEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ---- keyboard ----
  function keyPaint(value) {
    if (!canPlay()) return;
    if (setCells([[cur, value]])) afterMove(cur);
  }

  function setMode(x) { settings.x = !!x; settings.move = false; writeJSON(SET_KEY, settings); render(); }
  function confirmNew(size) {
    if (!inProgress() || window.confirm('Start a new ' + label(size) + ' puzzle? Your current game will be lost.')) { newGame(nextCode(+size)); return true; }
    return false;
  }
  function playCode(code, daily) {
    var c = NG.parseCode(code);
    if (!c) return false;
    if (S && S.code === c.code) {
      hideOverlay();
      if (daily && !S.daily) { S.daily = daily; save(); render(); }
      if (S.solved) showResult('');
      return true;
    }
    if (inProgress() && !window.confirm('Play puzzle ' + c.code + '? Your current game will be lost.')) return false;
    newGame(c.code, daily);
    return true;
  }
  function toast(msg) {
    statusEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { statusEl.textContent = ''; }, 5000);
  }
  function share(text) {
    var url = new URL('./?p=' + S.code, location.href).href;
    if (navigator.share) {
      navigator.share({ title: 'Nonogram ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ });
      return;
    }
    var all = text + ' ' + url;
    var shown = function () { toast('Code ' + S.code + ' \u00b7 ' + url); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(function () { toast('Copied: ' + all); }, shown);
    else shown();
  }
  function openCodeDialog() {
    codeInput.value = ''; codeErr.textContent = ''; codeInput.removeAttribute('aria-invalid');
    codeOv.classList.add('show'); codeInput.focus();
  }
  function closeCodeDialog() { codeOv.classList.remove('show'); }

  // ---- gallery: the list pictures you solved ----
  function thumb(p) {
    var sz = p.size, out = '<svg viewBox="0 0 ' + sz + ' ' + sz + '" aria-hidden="true" shape-rendering="crispEdges">';
    for (var i = 0; i < sz * sz; i++) {
      if (p.grid[i]) out += '<rect x="' + (i % sz) + '" y="' + ((i / sz) | 0) + '" width="1.02" height="1.02" fill="' + p.colors[i] + '"/>';
    }
    return out + '</svg>';
  }
  function renderGallery() {
    var got = collected(), body = $('gallery-body'), total = 0, have = 0, html = '';
    NG.SIZES.forEach(function (sz) {
      var list = NG.listOf(sz), items = '';
      list.forEach(function (p, k) {
        var code = NG.formatCode('N', sz, k + 1), on = got.indexOf(code) >= 0;
        total++; if (on) have++;
        items += '<button type="button" class="ng-thumb' + (on ? ' got' : '') + '" data-code="' + code + '" aria-label="' +
          (on ? p.title + ', ' + code : 'Not solved yet, ' + code) + '">' + (on ? thumb(p) : '<span aria-hidden="true">' + (k + 1) + '</span>') +
          '<small>' + (on ? p.title : '\u2003') + '</small></button>';
      });
      html += '<h3>' + label(sz) + ' <span class="muted">' + list.filter(function (p, k) { return got.indexOf(NG.formatCode('N', sz, k + 1)) >= 0; }).length +
        ' of ' + list.length + '</span></h3><div class="ng-thumbs">' + items + '</div>';
    });
    body.innerHTML = html;
    $('gallery-count').textContent = have + ' of ' + total;
  }
  $('gallery-body').addEventListener('click', function (e) {
    var t = e.target.closest('[data-code]');
    if (t && playCode(t.dataset.code, null)) window.scrollTo({ top: 0, behavior: FX && FX.reduced() ? 'auto' : 'smooth' });
  });

  // ---- events ----
  boardEl.addEventListener('focusin', function (e) {
    var t = e.target.closest('.nc');
    if (t && +t.dataset.i !== cur) { cur = +t.dataset.i; render(); }
  });
  modeFill.addEventListener('click', function () { setMode(false); });
  modeX.addEventListener('click', function () { setMode(true); });
  modeMove.addEventListener('click', function () { settings.move = !settings.move; writeJSON(SET_KEY, settings); render(); });
  zoomBtn.addEventListener('click', function () {
    settings.zoom = !settings.zoom;
    if (!settings.zoom) settings.move = false;
    writeJSON(SET_KEY, settings);
    fit(boardEl, P, false);
    render();
  });
  greyBtn.addEventListener('click', function () { settings.grey = !grey(); writeJSON(SET_KEY, settings); render(); });
  function setLevel(hard) {
    if (hardOn() === hard) return;
    settings.hard = hard; writeJSON(SET_KEY, settings); render();
    toast('New, Random and Daily now give ' + (hard ? 'Hard puzzles (10 \u00d7 10 and up).' : 'Normal puzzles.'));
  }
  lvNormal.addEventListener('click', function () { setLevel(false); });
  lvHard.addEventListener('click', function () { setLevel(true); });
  mistakesBtn.addEventListener('click', function () { settings.mistakes = !settings.mistakes; writeJSON(SET_KEY, settings); render(); });
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  undoBtn.addEventListener('click', undo);
  $('clear').addEventListener('click', clearAll);
  $('check').addEventListener('click', check);
  $('new').addEventListener('click', function () { confirmNew(levelSel.value); });
  $('random').addEventListener('click', function () {
    var size = +levelSel.value;
    var hard = hardOn(), sz = hard ? hardSize(size) : size;
    if (!inProgress() || window.confirm('Start a random ' + (hard ? 'Hard ' : '') + label(sz) + ' pattern? Your current game will be lost.')) newGame(hard ? NG.hardCode(sz) : NG.randomCode(sz));
  });
  levelSel.addEventListener('change', function () { if (!confirmNew(levelSel.value)) levelSel.value = String(S.size); });
  $('ov-new').addEventListener('click', function () { newGame(nextCode(S.size)); });
  $('ov-close').addEventListener('click', hideOverlay);
  $('ov-share').addEventListener('click', function () {
    share('I solved Nonogram ' + S.code + ' (' + label(S.size) + ') in ' + fmt(S.elapsed) + '. Can you beat it?');
  });
  $('share').addEventListener('click', function () { share('Play Nonogram puzzle ' + S.code + ' with me.'); });
  $('daily').addEventListener('click', function () {
    var now = new Date();
    var size = +levelSel.value;
    playCode(hardOn() ? NG.dailyHardCode(hardSize(size), now) : NG.dailyCode(size, now), NG.dateKey(now));
  });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = NG.parseCode(codeInput.value);
    if (!c) {
      codeErr.textContent = 'That is not a puzzle code. Use N (a picture), R (random) or L (Hard), a size 5 to 25 and a number, like N10-0007.';
      codeInput.setAttribute('aria-invalid', 'true');
      codeInput.focus();
      return;
    }
    closeCodeDialog();
    playCode(c.code, null);
  });

  document.addEventListener('keydown', function (e) {
    if (!S) return;
    if (codeOv.classList.contains('show')) { if (e.key === 'Escape') closeCodeDialog(); return; }
    var tag = e.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'SUMMARY') return;
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') hideOverlay(); return; }
    var k = e.key, handled = true, plain = !e.ctrlKey && !e.metaKey && !e.altKey;
    var pKey = (k === 'p' || k === 'P') && plain;
    if (S.paused) {
      if (pKey || k === 'Escape') { resume(); e.preventDefault(); }
      return;
    }
    var onBoard = e.target === document.body || (e.target.classList && e.target.classList.contains('nc'));
    var r = (cur / n) | 0, c = cur % n;
    var move = function (i) { cur = i; hot = i; render(); cells[cur].focus(); };
    if (k === 'ArrowUp') move(((r + n - 1) % n) * n + c);
    else if (k === 'ArrowDown') move(((r + 1) % n) * n + c);
    else if (k === 'ArrowLeft') move(r * n + (c + n - 1) % n);
    else if (k === 'ArrowRight') move(r * n + (c + 1) % n);
    else if ((k === ' ' || k === 'Enter') && onBoard) keyPaint(S.cells[cur] === 1 ? 0 : 1);
    else if ((k === 'x' || k === 'X') && plain) keyPaint(S.cells[cur] === 2 ? 0 : 2);
    else if ((k === 'Backspace' || k === 'Delete') && onBoard) keyPaint(0);
    else if ((k === 'c' || k === 'C') && plain) check();
    else if (pKey) pause();
    else if (((k === 'u' || k === 'U') && plain) || ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z'))) undo();
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- how to play: the tiny heart, solved ----
  var ex = $('howto-board');
  if (ex) {
    ex.style.setProperty('--cell', '18px');
    var eg = NG.EXAMPLE.join('').split('').map(function (ch) { return ch === '.' ? 0 : 1; });
    var b = draw(ex, { size: 5, clues: NG.clues(eg, 5) }, true);
    b.cells.forEach(function (el, i) { if (eg[i]) el.classList.add('f'); else el.classList.add('x'); });
  }

  // ---- start ----
  // ./?p=N10-0007 opens that puzzle (works offline: the service worker ignores the query).
  renderGallery();
  S = load();
  var linked = NG.parseCode(new URLSearchParams(location.search).get('p'));
  if (S) {
    buildBoard();
    levelSel.value = String(S.size);
    if (S.paused) save();
    render();
  }
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked.code, null) && !S) newGame(nextCode(5));
  } else if (!S) {
    newGame(nextCode(5));
  }
})();
