// Mine Sweep play screen. Boards, solver and codes live in tiptoe.js.
// A cell is 0 hidden, 1 open, 2 flagged. Tap opens (or flags in Flag mode); hold a
// cell (or right-click) to flag; tap an open number with all its flags to open the rest.
// The first tap goes on the ringed start cell, always a 0. Saves in og.tiptoe.v1,
// reopens paused, records Stats.
(function () {
  'use strict';
  var T = window.Tiptoe, FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'og.tiptoe.v1', SET_KEY = 'og.tiptoe.settings.v1';
  var HOLD_MS = 420;
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 20.5V4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path class="tt-pennant" d="M8.5 4.5 18.5 8.5 8.5 12.5z"/></svg>';
  var HAZARD = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/></g><circle cx="12" cy="12" r="4.6" fill="currentColor"/></svg>';

  var boardEl = $('board'), levelSel = $('level'), statusEl = $('status'), noteEl = $('note');
  var overlay = $('overlay'), codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err');
  var codeEl = $('code'), dailyTag = $('daily-tag'), timerEl = $('timer'), captionEl = $('caption');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
  var mainEl = document.querySelector('main'), wrapEl = document.querySelector('.tt-wrap');

  var S = null, B = null, cells = [], cur = 0;
  var runningSince = 0, lastSaved = 0, toastTimer = 0, press = null;
  var settings = readJSON(SET_KEY) || {};

  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } }
  function fmt(ms) {
    var t = Math.floor(ms / 1000), m = Math.floor(t / 60), sec = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  function levelName(b) { return T.LEVEL_NAMES[b.level] + (b.hex ? ' Hex' : ''); }
  function statLevel() { return (B.hex ? 'h' : 's') + B.level; }
  function flags() { var k = 0; for (var i = 0; i < S.cells.length; i++) if (S.cells[i] === 2) k++; return k; }
  function started() { return S.cells.some(function (v) { return v === 1; }); }
  function timerOn() { return settings.timer !== false; }

  // ---- board ----
  // Square: a CSS grid. Hex: pointy-top hexes placed by hand, odd rows half a cell right.
  // The field fits the screen width (and most of its height): no zoom, no pan.
  function fit() {
    var w = B.w, h = B.h;
    // v1.262.0: on an iPad held sideways css/wide.css makes <main> a grid with the field in a left column
    // (.wide-board, stretched to the column); the field then fills that column and the height, with bigger cells.
    var wide = getComputedStyle(mainEl).display === 'grid';
    var availW = wide ? wrapEl.clientWidth - 8 : Math.min(520, (mainEl.clientWidth || window.innerWidth) - 8);
    var availH = wide ? (window.innerHeight || 700) - 140 : Math.max(300, (window.innerHeight || 700) - 210);
    var cell;
    if (B.hex) {
      cell = Math.min(availW / (w + 0.5), availH / ((h - 1) * 0.866 + 1.155));
    } else {
      cell = Math.min(availW / w, availH / h);
    }
    cell = Math.max(20, Math.min(wide ? 72 : 44, Math.floor(cell)));
    boardEl.style.setProperty('--cell', cell + 'px');
    if (B.hex) {
      var hh = cell * 1.1547, step = hh * 0.75;
      boardEl.style.width = Math.ceil((w + 0.5) * cell) + 'px';
      boardEl.style.height = Math.ceil((h - 1) * step + hh) + 'px';
      cells.forEach(function (el, i) {
        var r = (i / w) | 0, c = i % w;
        el.style.left = ((c + (r % 2 ? 0.5 : 0)) * cell) + 'px';
        el.style.top = (r * step) + 'px';
      });
    } else {
      boardEl.style.width = (w * cell) + 'px';
      boardEl.style.height = (h * cell) + 'px';
    }
  }
  function buildBoard() {
    boardEl.textContent = '';
    boardEl.classList.toggle('hex', B.hex);
    boardEl.classList.toggle('sq', !B.hex);
    boardEl.style.setProperty('--w', B.w);
    cells = [];
    for (var i = 0; i < B.w * B.h; i++) {
      var d = document.createElement('div');
      d.className = 'tc';
      d.dataset.i = i;
      d.setAttribute('role', 'gridcell');
      boardEl.appendChild(d);
      cells.push(d);
    }
    fit();
  }
  window.addEventListener('resize', function () { if (B) fit(); });

  // ---- state ----
  function save() {
    syncClock();
    lastSaved = Date.now();
    writeJSON(KEY, S);
  }
  function load() {
    var s = readJSON(KEY);
    var b = s && T.parseCode(s.code) && T.fromCode(s.code);
    if (!b || !Array.isArray(s.cells) || s.cells.length !== b.w * b.h) return null;
    for (var i = 0; i < s.cells.length; i++) if (!(s.cells[i] === 0 || s.cells[i] === 1 || s.cells[i] === 2)) return null;
    s.elapsed = +s.elapsed || 0;
    s.moves = +s.moves || 0;
    s.over = s.over === 'win' || s.over === 'loss' ? s.over : null;
    B = b;
    S = s;
    S.paused = !S.over && started();   // reopening mid-game starts paused
    return S;
  }
  function inProgress() { return S && !S.over && S.moves > 0; }

  function newGame(code, daily) {
    var c = T.parseCode(code);
    if (!c) return;
    stopClock();
    if ((inProgress() || (S && S.over === 'loss' && S.undo)) && window.Stats) Stats.record('tiptoe', { result: 'loss', level: statLevel() });
    hideOverlay();
    B = T.fromCode(c.code);
    S = { code: B.code, daily: daily || null, elapsed: 0, cells: new Array(B.w * B.h).fill(0), moves: 0,
      over: null, boom: null, paused: false };
    buildBoard();
    cur = B.start;
    settings.level = B.level; settings.hex = B.hex; writeJSON(SET_KEY, settings);
    save();
    render();
  }
  function curLevel() { return levelSel.value || 'E'; }
  function curHex() { return !!settings.hex; }

  // ---- timer ----
  function syncClock() {
    if (!S || !runningSince) return;
    var now = Date.now();
    S.elapsed += now - runningSince;
    runningSince = now;
  }
  function startClock() {
    if (S && !S.over && !S.paused && started() && !runningSince && document.visibilityState !== 'hidden') runningSince = Date.now();
    renderTime();
  }
  function stopClock() { syncClock(); runningSince = 0; }
  function renderTime() { if (S) { syncClock(); timerEl.textContent = fmt(S.elapsed); } }
  setInterval(function () {
    if (!runningSince) return;
    renderTime();
    if (Date.now() - lastSaved > 5000) save();
  }, 250);
  function leave() { cancelPress(); if (S && !S.over && !S.paused && started()) pause(); else if (S) save(); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') leave(); });
  window.addEventListener('pagehide', function () { if (S) save(); });
  // Skins L1: the Looks sheet (js/look-row.js 'oglooks') stops the clock while it is open.
  window.addEventListener('oglooks', function (e) { if (e.detail && e.detail.open) { stopClock(); if (S) save(); } else startClock(); });
  document.addEventListener('og:exit', leave);

  // ---- play ----
  function canPlay() { return S && !S.over && !S.paused; }
  function toggleFlag(i) {
    if (!canPlay() || S.cells[i] === 1) return;
    if (!started()) { needStart(); return; }
    S.cells[i] = S.cells[i] === 2 ? 0 : 2;
    S.moves++;
    if (FX) FX.vibrate(12);
    save(); render();
  }
  function needStart() {
    toast('Start on the ringed cell. It is always safe.');
    if (FX && cells[B.start]) FX.pulse(cells[B.start], 2);
  }
  function step(i) {
    if (!canPlay()) return;
    var v = S.cells[i];
    if (!started() && i !== B.start) { needStart(); return; }
    var res, before = S.cells.slice();
    if (v === 0) res = T.openCell(B, S.cells, i);
    else if (v === 1) res = T.chord(B, S.cells, i);
    else return;   // a flag: hold or Flag mode takes it off
    if (!res.opened.length) return;
    S.moves++;
    startClock();
    if (res.boom != null) { if (!S.assist) S.undo = before; lose(res.boom); return; }
    if (T.isWon(B, S.cells)) { win(); return; }
    save(); render();
    if (FX && res.opened.length > 8 && !FX.reduced()) FX.sweep(res.opened.slice(0, 60).map(function (q) { return cells[q]; }));
  }
  function tap(i) {
    if (!canPlay()) return;
    cur = i;
    if (settings.flag && S.cells[i] !== 1 && started()) toggleFlag(i);
    else step(i);
  }

  function bestTime() {
    if (!window.Stats) return 0;
    var b = Stats.summary('tiptoe').best[statLevel()];
    return b && b.timeMs || 0;
  }
  function win() {
    stopClock();
    S.over = 'win';
    for (var i = 0; i < S.cells.length; i++) if (B.mines[i]) S.cells[i] = 2;
    var prev = bestTime();
    // An assisted win (MS-1: one step undone) counts as a win but sets no best time.
    if (window.Stats) Stats.record('tiptoe', { result: 'win', timeMs: S.assist ? undefined : S.elapsed, level: statLevel(),
      extra: { hex: B.hex ? 1 : 0, assist: !!S.assist }, daily: !!S.daily && S.daily === T.dateKey() });
    save(); render();
    if (FX) { FX.confetti(); FX.vibrate(30); }
    var note = prev && S.elapsed < prev ? ' (new best!)' : '';
    setTimeout(function () { if (S.over === 'win') showResult(note); }, FX && FX.reduced() ? 300 : 900);
  }
  function lose(i) {
    stopClock();
    S.over = 'loss';
    S.boom = i;
    // MS-1: the first hazard on a board can be undone once, so its loss is only counted
    // when the player moves on without the undo (newGame, recordPending).
    if (!S.undo && window.Stats) Stats.record('tiptoe', { result: 'loss', level: statLevel() });
    save(); render();
    if (FX) FX.vibrate(60);
    setTimeout(function () { if (S.over === 'loss') showResult(''); }, FX && FX.reduced() ? 300 : 900);
  }
  function showResult(note) {
    var won = S.over === 'win';
    $('ov-title').textContent = won ? 'Field cleared!' : 'Oops, a hazard';
    $('ov-text').textContent = won ? 'You crossed ' + (B.level === 'E' ? 'an ' : 'a ') + levelName(B) + ' field.' :
      'You stepped on a hazard. Every board can be solved by thinking alone, so try it again.';
    $('ov-time').textContent = fmt(S.elapsed);
    $('ov-code').textContent = S.code;
    var b = bestTime();
    $('ov-best').textContent = b ? fmt(b) + ' ' + levelName(B) + (note || '') : '\u2013';
    $('ov-again').hidden = won;
    $('ov-undo').hidden = won || !S.undo;
    $('ov-new').classList.toggle('primary', won || !S.undo);
    if (won && S.assist) $('ov-text').textContent += ' One step was undone, so no best time.';
    $('ov-share').hidden = !won;
    overlay.classList.add('show');
    (won ? $('ov-new') : S.undo ? $('ov-undo') : $('ov-again')).focus();
  }
  function hideOverlay() { overlay.classList.remove('show'); }
  // MS-1: undo the step that hit the hazard (once a board). The win then counts as assisted.
  function undoStep() {
    if (!S || S.over !== 'loss' || !S.undo) return;
    S.cells = S.undo;
    S.undo = null;
    S.assist = true;
    S.over = null;
    S.boom = null;
    hideOverlay();
    save(); render();
    toast('Step undone. This board now counts as assisted.');
  }

  // ---- pause ----
  function pause() {
    if (!S || S.over || S.paused) return;
    cancelPress();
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
    pauseBtn.disabled = !!S.over;
    if (p) {
      $('pz-code').textContent = S.code;
      $('pz-level').textContent = levelName(B);
      $('pz-time').textContent = fmt(S.elapsed);
      $('pz-left').textContent = String(B.n - flags());
    }
  }

  // ---- render ----
  function render() {
    var focused = document.activeElement && document.activeElement.classList.contains('tc');
    var fresh = !started() && !S.over;
    for (var i = 0; i < cells.length; i++) {
      var v = S.cells[i], el = cells[i], cls = 'tc', html = '', label;
      var mine = !!B.mines[i], shown = S.over === 'loss';
      if (v === 1 && !mine) {
        var k = B.nums[i];
        cls += ' o n' + k;
        html = k ? String(k) : '';
        label = k ? k + (k === 1 ? ' hazard' : ' hazards') + ' near' : 'open, none near';
      } else if (shown && i === S.boom) {
        cls += ' o boom'; html = HAZARD; label = 'the hazard you stepped on';
      } else if (v === 2) {
        cls += ' f'; html = FLAG; label = 'flagged';
        if (shown && !mine) { cls += ' bad'; label = 'flagged, but safe'; }
      } else if (shown && mine) {
        cls += ' o mine'; html = HAZARD; label = 'hazard';
      } else {
        cls += ' h'; label = 'hidden';
        if (fresh && i === B.start) { cls += ' start'; label = 'start here, always safe'; }
      }
      if (i === cur && !S.over) cls += ' cur';
      if (el.className !== cls) el.className = cls;
      if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; }
      el.tabIndex = i === cur ? 0 : -1;
      var r = (i / B.w) | 0, c = i % B.w;
      el.setAttribute('aria-label', 'Row ' + (r + 1) + ', column ' + (c + 1) + ': ' + label);
    }
    codeEl.textContent = S.code;
    dailyTag.hidden = !(S.daily && S.daily === T.dateKey());
    noteEl.textContent = 'Hazards left: ' + (B.n - flags());
    captionEl.textContent = fresh ? 'Tap the ringed cell to start.' : S.over === 'win' ? 'Field cleared!' : S.over === 'loss' ? 'You stepped on a hazard.' : '';
    renderTime();
    timerEl.classList.toggle('tt-off', !timerOn());
    $('show-timer').setAttribute('aria-pressed', String(timerOn()));
    $('mode-open').setAttribute('aria-pressed', String(!settings.flag));
    $('mode-flag').setAttribute('aria-pressed', String(!!settings.flag));
    $('shape-sq').setAttribute('aria-pressed', String(!B.hex));
    $('shape-hex').setAttribute('aria-pressed', String(B.hex));
    levelSel.value = B.level;
    renderPause();
    if (focused && !S.paused) cells[cur].focus();
  }

  // ---- touch: tap opens, hold flags ----
  function cellOf(e) {
    var el = e.target && e.target.closest ? e.target.closest('.tc') : null;
    return el && el.parentNode === boardEl ? +el.dataset.i : -1;
  }
  function cancelPress() { if (press) { clearTimeout(press.t); press = null; } }
  boardEl.addEventListener('pointerdown', function (e) {
    var i = cellOf(e);
    if (i < 0 || !canPlay()) return;
    if (e.button === 2) { e.preventDefault(); cur = i; toggleFlag(i); return; }
    if (e.button > 0) return;
    cancelPress();
    press = { i: i, x: e.clientX, y: e.clientY, held: false, t: 0 };
    press.t = setTimeout(function () {
      if (!press) return;
      press.held = true;
      cur = press.i;
      if (S.cells[press.i] === 1) step(press.i); else toggleFlag(press.i);
    }, HOLD_MS);
  });
  boardEl.addEventListener('pointermove', function (e) {
    if (press && Math.abs(e.clientX - press.x) + Math.abs(e.clientY - press.y) > 12) cancelPress();
  });
  boardEl.addEventListener('pointerup', function (e) {
    if (!press) return;
    var p = press;
    cancelPress();
    if (!p.held && cellOf(e) === p.i) tap(p.i);
  });
  boardEl.addEventListener('pointercancel', cancelPress);
  boardEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ---- choices ----
  function confirmLose(what) {
    return !inProgress() || window.confirm(what + ' Your current game will be lost.');
  }
  function freshCode(level, hex) { return T.randomCode(level, hex); }
  function playCode(code, daily) {
    var c = T.parseCode(code);
    if (!c) return false;
    if (S && S.code === c.code) {
      hideOverlay();
      if (daily && !S.daily) { S.daily = daily; save(); render(); }
      if (S.over) showResult('');
      return true;
    }
    if (!confirmLose('Play board ' + c.code + '?')) return false;
    newGame(c.code, daily);
    return true;
  }
  function toast(msg) {
    statusEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { statusEl.textContent = ''; }, 4000);
  }
  function share(text) {
    var url = new URL('./?p=' + S.code, location.href).href;
    if (navigator.share) {
      navigator.share({ title: 'Mine Sweep ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ });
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

  $('mode-open').addEventListener('click', function () { settings.flag = false; writeJSON(SET_KEY, settings); render(); });
  $('mode-flag').addEventListener('click', function () { settings.flag = true; writeJSON(SET_KEY, settings); render(); });
  $('show-timer').addEventListener('click', function () { settings.timer = !timerOn(); writeJSON(SET_KEY, settings); render(); });
  function setShape(hex) {
    if (B.hex === hex) return;
    if (!confirmLose('Start a new ' + (hex ? 'Hex' : 'Square') + ' field?')) return;
    settings.hex = hex;
    newGame(freshCode(B.level, hex));
  }
  $('shape-sq').addEventListener('click', function () { setShape(false); });
  $('shape-hex').addEventListener('click', function () { setShape(true); });
  levelSel.addEventListener('change', function () {
    var lv = levelSel.value;
    if (!confirmLose('Start a new ' + T.LEVEL_NAMES[lv] + ' field?')) { levelSel.value = B.level; return; }
    newGame(freshCode(lv, B.hex));
  });
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  $('new').addEventListener('click', function () { if (confirmLose('Start a new board?')) newGame(freshCode(curLevel(), B.hex)); });
  $('ov-new').addEventListener('click', function () { newGame(freshCode(B.level, B.hex)); });
  $('ov-again').addEventListener('click', function () { newGame(S.code, S.daily); });
  $('ov-close').addEventListener('click', hideOverlay);
  $('ov-undo').addEventListener('click', undoStep);
  $('ov-share').addEventListener('click', function () {
    share('I cleared Mine Sweep ' + S.code + ' (' + levelName(B) + ') in ' + fmt(S.elapsed) + '. Can you beat it?');
  });
  $('share').addEventListener('click', function () { share('Play Mine Sweep board ' + S.code + ' with me.'); });
  $('daily').addEventListener('click', function () {
    var now = new Date();
    playCode(T.dailyCode(curLevel(), curHex(), now), T.dateKey(now));
  });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = T.parseCode(codeInput.value);
    if (!c) {
      codeErr.textContent = 'That is not a board code. Use W, a level (E, M or H), 6 for hex, and a number, like WE-01234.';
      codeInput.setAttribute('aria-invalid', 'true');
      codeInput.focus();
      return;
    }
    closeCodeDialog();
    playCode(c.code, null);
  });
  boardEl.addEventListener('focusin', function (e) {
    var t = e.target.closest('.tc');
    if (t && +t.dataset.i !== cur) { cur = +t.dataset.i; render(); }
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
    var onBoard = e.target === document.body || (e.target.classList && e.target.classList.contains('tc'));
    var w = B.w, h = B.h, r = (cur / w) | 0, c = cur % w;
    var move = function (i) { cur = i; render(); cells[cur].focus(); };
    if (k === 'ArrowUp') move(((r + h - 1) % h) * w + c);
    else if (k === 'ArrowDown') move(((r + 1) % h) * w + c);
    else if (k === 'ArrowLeft') move(r * w + (c + w - 1) % w);
    else if (k === 'ArrowRight') move(r * w + (c + 1) % w);
    else if ((k === ' ' || k === 'Enter') && onBoard) step(cur);
    else if ((k === 'f' || k === 'F') && plain) toggleFlag(cur);
    else if (pKey) pause();
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- how to play: a small solved field ----
  var ex = $('howto-board');
  if (ex) {
    var E = T.EXAMPLE, enb = T.allNeighbours(E.w, E.h, false), en = T.counts(E.mines, enb);
    ex.classList.add('sq');
    ex.style.setProperty('--w', E.w);
    ex.style.setProperty('--cell', '24px');
    ex.style.width = (E.w * 24) + 'px';
    ex.style.height = (E.h * 24) + 'px';
    for (var q = 0; q < E.w * E.h; q++) {
      var d = document.createElement('div');
      d.className = E.mines[q] ? 'tc f' : 'tc o n' + en[q];
      d.innerHTML = E.mines[q] ? FLAG : en[q] ? String(en[q]) : '';
      ex.appendChild(d);
    }
  }

  // ---- start ----
  // ./?p=WE-01234 opens that board (works offline: the service worker ignores the query).
  levelSel.value = settings.level && T.LEVEL_NAMES[settings.level] ? settings.level : 'E';
  S = load();
  var linked = T.parseCode(new URLSearchParams(location.search).get('p'));
  if (S) {
    buildBoard();
    cur = B.start;
    if (S.paused) save();
    render();
  }
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked.code, null) && !S) newGame(freshCode(curLevel(), curHex()));
  } else if (!S) {
    newGame(freshCode(curLevel(), curHex()));
  }
})();
