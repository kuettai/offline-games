// Target Sums UI: target, six tiles, signs, steps, undo, reset, show answer,
// codes (enter, share, ?p= links), daily, timer, pause, save, stats.
(function () {
  'use strict';
  var KEY = 'og.target.v1';
  var FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var tilesEl = $('tiles'), opsEl = $('ops'), linesEl = $('lines'), levelSel = $('level');
  var statusEl = $('status'), countsEl = $('counts'), hintEl = $('hint-text'), timerEl = $('timer'), goalEl = $('goal');
  var overlay = $('overlay'), codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
  var undoBtn = $('undo'), resetBtn = $('reset'), giveBtn = $('giveup');
  var mainEl = document.querySelector('.target');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var INTRO = 'Tap a number, a sign, then another number.';

  var S = null;   // saved state: { code, daily, level, steps, best, elapsed, paused, solved, gaveUp }
  var G = null;   // the puzzle for S.code (Target.fromCode), never saved
  var B = null;   // the board now (Target.board)
  var selA = null, selOp = null;
  var tileBtns = [], opBtns = {};
  var runningSince = 0, lastSaved = 0, toastTimer = 0;

  for (var n = 0; n < 6; n++) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn tile'; b.dataset.i = n;
    tilesEl.appendChild(b);
    tileBtns.push(b);
  }
  opsEl.querySelectorAll('[data-op]').forEach(function (x) { opBtns[x.dataset.op] = x; });

  // ---- state ----
  function save() {
    syncClock();
    lastSaved = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      var g = s && Target.fromCode(s.code);
      if (!g || !Array.isArray(s.steps)) return null;
      var bd = Target.board(g, s.steps);
      s.steps = s.steps.slice(0, bd.ok);   // drop anything that does not replay
      s.elapsed = +s.elapsed || 0;
      s.best = typeof s.best === 'number' ? s.best : bd.best;
      s.solved = !!s.solved; s.gaveUp = !!s.gaveUp;
      s.paused = !s.solved;   // reopening mid-game always starts paused
      G = g;
      return s;
    } catch (e) { return null; }
  }
  function started() { return S && !S.solved && (S.steps.length > 0 || S.elapsed >= 1000); }

  function newGame(code, daily) {
    var g = Target.fromCode(code);
    if (!g) return;
    stopClock();
    if (started() && window.Stats) Stats.record('target', { result: 'loss', level: 'l' + S.level });
    hideOverlay();
    G = g;
    S = { code: g.code, daily: daily || null, level: g.level, steps: [], best: null, elapsed: 0, paused: false, solved: false, gaveUp: false };
    selA = null; selOp = null;
    levelSel.value = String(g.level);
    refresh();
    save();
    render();
    startClock();
  }
  function newRandom(level) { newGame(Target.randomCode(+level)); }
  function refresh() {
    B = Target.board(G, S.steps);
    if (S.best == null || Math.abs(B.best - G.target) < Math.abs(S.best - G.target)) S.best = B.best;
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
  function fmt(ms) {
    var t = Math.floor(ms / 1000), m = Math.floor(t / 60), sec = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  function renderTime() { if (S) { syncClock(); timerEl.textContent = fmt(S.elapsed); } }
  setInterval(function () {
    if (!runningSince) return;
    renderTime();
    if (Date.now() - lastSaved > 5000) save();
  }, 250);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { stopClock(); if (S) save(); }
    else startClock();
  });
  window.addEventListener('pagehide', function () { if (S) save(); });
  document.addEventListener('og:exit', function () { stopClock(); if (S) save(); });

  // ---- drawing ----
  function off(v) { return Math.abs(v - G.target); }
  function closestText() {
    if (S.best == null) return '\u2013';
    var d = off(S.best);
    return d ? S.best + ' (' + d + ' off)' : S.best + ' (made it)';
  }
  function render() {
    goalEl.textContent = String(G.target);
    var made = {};
    S.steps.forEach(function (s) { made[s[2]] = true; });
    B.slots.forEach(function (v, i) {
      var t = tileBtns[i];
      t.textContent = v == null ? '' : String(v);
      t.className = 'btn tile' + (v == null ? ' empty' : '') + (made[i] && v != null ? ' made' : '') + (v === G.target ? ' hit' : '');
      t.setAttribute('aria-pressed', String(selA === i));
      t.setAttribute('aria-label', v == null ? 'used' : String(v));
      t.disabled = v == null || S.solved;
    });
    Target.OPS.forEach(function (op) {
      opBtns[op].setAttribute('aria-pressed', String(selOp === op));
      opBtns[op].disabled = S.solved;
    });
    linesEl.textContent = '';
    B.lines.forEach(function (l) { var li = document.createElement('li'); li.textContent = Target.lineText(l); linesEl.appendChild(li); });
    countsEl.textContent = 'Closest: ' + closestText();
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === Target.dateKey());
    if (!S.solved) {
      hintEl.textContent = selA == null ? INTRO
        : selOp == null ? B.slots[selA] + ': now a sign.' : B.slots[selA] + ' ' + Target.SIGN[selOp] + ' \u2026 now another number.';
    }
    var dis = S.solved || S.paused;
    undoBtn.disabled = dis || !S.steps.length;
    resetBtn.disabled = dis || !S.steps.length;
    giveBtn.disabled = dis;
    renderTime();
    renderPause();
  }

  function renderPause() {
    var p = !!S.paused;
    pauseOv.hidden = !p;
    mainEl.classList.toggle('paused', p);
    tilesEl.inert = p; opsEl.inert = p;
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = p ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = S.solved;
    if (p) {
      $('pz-code').textContent = S.code;
      $('pz-time').textContent = fmt(S.elapsed);
    }
  }

  // ---- play ----
  function tapTile(i) {
    if (!S || S.solved || S.paused || B.slots[i] == null) return;
    startClock();
    if (selA == null || (selOp == null && selA !== i)) { selA = i; render(); return; }
    if (selA === i) { selA = null; selOp = null; render(); return; }
    var r = Target.step(B.slots, selA, selOp, i);
    if (r.error) {
      toast(r.error === 'below' ? r.a + ' \u2212 ' + r.b + ' is not above 0. Take the smaller from the bigger.'
        : r.a + ' \u00f7 ' + r.b + ' is not a whole number.');
      return;
    }
    S.steps.push([selA, selOp, i]);
    selA = null; selOp = null;
    refresh();
    if (B.won) win();
    save();
    render();
    if (FX && !S.solved) FX.pop(tileBtns[i], 0.25);
  }
  function tapOp(op) {
    if (!S || S.solved || S.paused) return;
    if (selA == null) { toast('Tap a number first.'); return; }
    selOp = selOp === op ? null : op;
    render();
  }
  function undo() {
    if (!S || S.solved || S.paused || !S.steps.length) return;
    S.steps.pop();
    selA = null; selOp = null;
    refresh();
    save();
    render();
  }
  function reset() {
    if (!S || S.solved || S.paused || !S.steps.length) return;
    S.steps = [];
    selA = null; selOp = null;
    refresh();
    save();
    render();
    toast('Back to the six numbers.');
  }

  function win() {
    stopClock();
    S.solved = true;
    var prev = bestTime();
    if (window.Stats) Stats.record('target', { result: 'win', timeMs: S.elapsed, level: 'l' + S.level,
      daily: !!S.daily && S.daily === Target.dateKey() });
    hintEl.textContent = 'You made ' + G.target + '!';
    showResult(prev && S.elapsed < prev ? ' (new best!)' : '');
    if (FX) { FX.confetti(); FX.vibrate(30); }
  }
  // Give up: the round is lost; show the closest you got and a shortest answer.
  function giveUp() {
    if (!S || S.solved || S.paused) return;
    if (!window.confirm('Show an answer? This puzzle counts as not solved.')) return;
    stopClock();
    S.solved = true; S.gaveUp = true;
    selA = null; selOp = null;
    if (window.Stats) Stats.record('target', { result: 'loss', level: 'l' + S.level, extra: { gaveup: 1 } });
    hintEl.textContent = 'One answer is below. Try a new puzzle.';
    save();
    render();
    showResult('');
  }

  function bestTime() {
    if (!window.Stats) return 0;
    var b = Stats.summary('target').best['l' + S.level];
    return b && b.timeMs || 0;
  }
  function levelName() { return Target.LEVELS[S.level].name; }
  function showResult(note) {
    var lines = S.gaveUp ? (Target.solve(G.nums, G.target) || []) : B.lines;
    $('ov-title').textContent = S.gaveUp ? 'One answer' : 'Made it!';
    $('ov-text').textContent = S.gaveUp ? 'Your closest was ' + closestText() + '.'
      : 'You made ' + G.target + ' in ' + (S.daily ? "today's " : S.level === 1 ? 'an ' : 'a ') + levelName() + ' puzzle.';
    var ol = $('ov-lines');
    ol.textContent = '';
    lines.forEach(function (l) { var li = document.createElement('li'); li.textContent = Target.lineText(l); ol.appendChild(li); });
    $('ov-time').textContent = fmt(S.elapsed);
    $('ov-closest').textContent = closestText();
    $('ov-code').textContent = S.code;
    var b = bestTime();
    $('ov-best').textContent = b ? fmt(b) + ' ' + levelName() + (note || '') : '\u2013';
    $('ov-share').hidden = S.gaveUp;
    overlay.classList.add('show');
    $('ov-new').focus();
  }
  function hideOverlay() { overlay.classList.remove('show'); }

  // ---- pause ----
  function pause() {
    if (!S || S.solved || S.paused) return;
    stopClock();
    S.paused = true;
    save(); render();
    liveEl.textContent = 'Paused at ' + fmt(S.elapsed) + '.';
    resumeBtn.focus();
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false;
    save(); render();
    startClock();
    liveEl.textContent = 'Resumed.';
  }

  // ---- codes, share ----
  function playCode(code, daily) {
    var c = Target.parseCode(code);
    if (!c) return false;
    if (S && S.code === c.code) { hideOverlay(); if (S.solved) showResult(''); return true; }
    if (started() && !window.confirm('Play puzzle ' + c.code + '? Your current game will be lost.')) return false;
    newGame(c.code, daily);
    return true;
  }
  function confirmNew(level) {
    if (!started() || window.confirm('Start a new ' + Target.LEVELS[+level].name + ' puzzle? Your current game will be lost.')) { newRandom(level); return true; }
    return false;
  }
  function toast(msg) {
    statusEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { statusEl.textContent = ''; }, 4000);
  }
  function share(text) {
    var url = new URL('./?p=' + S.code, location.href).href;
    if (navigator.share) {
      navigator.share({ title: 'Target Sums ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ });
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

  // ---- events ----
  tilesEl.addEventListener('click', function (e) { var t = e.target.closest('[data-i]'); if (t) tapTile(+t.dataset.i); });
  opsEl.addEventListener('click', function (e) { var t = e.target.closest('[data-op]'); if (t) tapOp(t.dataset.op); });
  undoBtn.addEventListener('click', undo);
  resetBtn.addEventListener('click', reset);
  giveBtn.addEventListener('click', giveUp);
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  $('new').addEventListener('click', function () { confirmNew(levelSel.value); });
  levelSel.addEventListener('change', function () { if (!confirmNew(levelSel.value)) levelSel.value = String(S.level); });
  $('ov-new').addEventListener('click', function () { newRandom(levelSel.value); });
  $('ov-close').addEventListener('click', hideOverlay);
  $('ov-share').addEventListener('click', function () {
    share('I made ' + G.target + ' in Target Sums ' + S.code + ' in ' + fmt(S.elapsed) + '. Can you?');
  });
  $('share').addEventListener('click', function () { share('Play Target Sums puzzle ' + S.code + ' with me.'); });
  $('daily').addEventListener('click', function () {
    var now = new Date();
    playCode(Target.dailyCode(+levelSel.value, now), Target.dateKey(now));
  });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = Target.parseCode(codeInput.value);
    if (!c) {
      codeErr.textContent = 'That is not a puzzle code. Use E or H and a number, like H-01234.';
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
    if (tag === 'SELECT' || tag === 'INPUT') return;
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') hideOverlay(); return; }
    if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) { undo(); e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, handled = true;
    if (S.paused) {
      if (k === 'p' || k === 'P' || k === 'Escape') { resume(); e.preventDefault(); }
      return;
    }
    if (/^[1-6]$/.test(k)) tapTile(+k - 1);
    else if (k === '+' || k === '-' || k === '*' || k === '/') tapOp(k);
    else if (k === 'x' || k === 'X') tapOp('*');
    else if (k === 'p' || k === 'P') pause();
    else if (k === 'u' || k === 'U') undo();
    else if (k === 'r' || k === 'R') reset();
    else if (k === 'Escape') { selA = null; selOp = null; render(); }
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  // ./?p=H-01234 opens that puzzle (works offline: the service worker ignores the query).
  S = load();
  var linked = Target.parseCode(new URLSearchParams(location.search).get('p'));
  if (S) {
    refresh();
    levelSel.value = String(S.level);
    if (S.paused) save();
    render();
    if (S.gaveUp) hintEl.textContent = 'One answer is below. Try a new puzzle.';
  }
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked.code, null) && !S) newRandom(1);
  } else if (!S) {
    newRandom(1);
  }
})();
