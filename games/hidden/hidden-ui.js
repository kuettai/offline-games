// Hidden Sums UI: Division and Multiplication tabs, worksheet of boxes, digit
// pad, undo, step hints, reveal, check, codes (enter, share, ?p= links), daily,
// timer, pause, save (one game per tab), stats (one entry per tab).
(function () {
  'use strict';
  var SET_KEY = 'og.hidden.settings';
  var saveKey = function (mode) { return 'og.hidden.' + mode + '.v1'; };
  var FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var sheetEl = $('sheet'), wrapEl = $('sheet-wrap'), padEl = $('pad'), levelSel = $('level');
  var statusEl = $('status'), countsEl = $('counts'), hintEl = $('hint-text'), timerEl = $('timer');
  var overlay = $('overlay'), codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
  var undoBtn = $('undo'), clearBtn = $('clear'), hintBtn = $('hint'), revealBtn = $('reveal'), checkBtn = $('check');
  var mainEl = document.querySelector('.hidden-sums');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var INTRO = {
    D: 'Fill in the long division. Each box is one digit; digits can repeat.',
    M: 'Fill in the long multiplication. Each box is one digit; digits can repeat.'
  };
  var NAMES = { D: 'Division', M: 'Multiplication' };
  var GROUP = {
    q: function () { return 'Quotient'; }, d: function () { return 'Divisor'; }, n: function () { return 'Dividend'; },
    p: function (c) { return 'Step ' + (c.i + 1) + ' product'; }, P: function (c) { return 'Step ' + c.i + ' result, next digit down'; },
    r: function () { return 'Remainder'; },
    a: function () { return 'Top number'; }, b: function () { return 'Bottom number'; },
    pp: function (c) { return 'Row ' + (c.i + 1); }, s: function () { return 'Answer'; }
  };

  var mode = 'D';
  try { var st0 = JSON.parse(localStorage.getItem(SET_KEY)); if (st0 && (st0.mode === 'D' || st0.mode === 'M')) mode = st0.mode; } catch (e) { /* default */ }
  var S = null;    // saved state for this tab's game
  var G = null;    // the puzzle for S.code (Hidden.fromCode), never saved
  var BOX = [];    // the puzzle's boxes (cells that are not clues), row then column
  var sel = null;  // selected box key
  var boxEls = {}, groups = {}, padBtns = [];
  var runningSince = 0, lastSaved = 0, toastTimer = 0;

  sheetEl.setAttribute('role', 'group');
  for (var n = 0; n < 10; n++) {
    var dd = (n + 1) % 10;   // 1 2 3 4 5 / 6 7 8 9 0
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn'; b.dataset.d = dd; b.textContent = String(dd);
    padEl.appendChild(b);
    padBtns[dd] = b;
  }

  // ---- state ----
  function save() {
    if (!S) return;
    syncClock();
    lastSaved = Date.now();
    try { localStorage.setItem(saveKey(S.mode), JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  function load(m) {
    try {
      var s = JSON.parse(localStorage.getItem(saveKey(m)));
      var c = s && Hidden.parseCode(s.code);
      if (!c || c.mode !== m || !s.grid || typeof s.grid !== 'object') return null;
      var g = Hidden.fromCode(c.code);
      if (!g) return null;
      var keys = {};
      Hidden.boxes(g).forEach(function (x) { keys[x.key] = 1; });
      for (var k in s.grid) if (!keys[k] || !(s.grid[k] >= 0 && s.grid[k] <= 9)) return null;
      s.mode = m; s.history = s.history || []; s.revealed = s.revealed || {};
      s.elapsed = +s.elapsed || 0; s.hints = +s.hints || 0; s.mistakes = +s.mistakes || 0;
      s.paused = !s.solved;   // reopening mid-game always starts paused
      return { s: s, g: g };
    } catch (e) { return null; }
  }
  function started() {
    return S && !S.solved && (S.history.length > 0 || S.hints > 0 || S.elapsed >= 1000);
  }
  function statsRecord(r) {
    if (!window.Stats) return;
    if (S.mode === 'M') Stats.record('hidden-mul', r);
    else Stats.record('hidden-div', r);
  }

  function newGame(code, daily) {
    var g = Hidden.fromCode(code);
    if (!g) return;
    stopClock();
    if (started()) statsRecord({ result: 'loss', level: 'l' + S.level });
    hideOverlay();
    G = g;
    S = { mode: g.mode, code: g.code, daily: daily || null, level: g.level, grid: {}, revealed: {},
      history: [], hints: 0, mistakes: 0, hintText: '', hintKey: null, elapsed: 0, paused: false, solved: false };
    mode = g.mode;
    build();
    sel = BOX.length ? BOX[0].key : null;
    save();
    render();
    startClock();
  }
  function newRandom(level) { newGame(Hidden.randomCode(mode, +level)); }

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
  // Hidden (another app, screen off): the clock stops and the game pauses.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { if (S && !S.solved && !S.paused) pause(true); else { stopClock(); save(); } }
    else startClock();
  });
  window.addEventListener('pagehide', function () { save(); });
  document.addEventListener('og:exit', function () { if (S && !S.solved && !S.paused) pause(true); else { stopClock(); save(); } });

  // ---- worksheet ----
  function place(el, r, c, c1) {
    el.style.gridRow = String(r + 1);
    el.style.gridColumn = (c + 1) + ' / ' + (c1 == null ? c + 2 : c1 + 2);
    sheetEl.appendChild(el);
    return el;
  }
  function fit() {
    if (!G) return;
    // The division bracket column is narrower (a 7-digit dividend must fit 320 px);
    // the x / + column stays full width so the sign never touches a box.
    var L = G.layout, narrow = G.mode === 'D' ? 0.45 : 0;
    var units = L.cols - narrow;
    var avail = wrapEl.clientWidth - 18;
    var cw = Math.max(26, Math.min(44, Math.floor(avail / units)));
    sheetEl.style.setProperty('--cw', cw + 'px');
    var cols = [];
    var thin = G.mode === 'D' ? G.layout.work.k : -1;
    for (var c = 0; c < L.cols; c++) cols.push(c === thin ? 'calc(var(--cw) * ' + (1 - narrow).toFixed(2) + ')' : 'var(--cw)');
    sheetEl.style.gridTemplateColumns = cols.join(' ');
    sheetEl.style.gridTemplateRows = 'repeat(' + L.rows + ', var(--cw))';
  }
  window.addEventListener('resize', fit);

  function build() {
    var L = G.layout;
    sheetEl.textContent = '';
    boxEls = {}; groups = {};
    BOX = Hidden.boxes(G).slice().sort(function (x, y) { return x.r - y.r || x.c - y.c; });
    L.rules.forEach(function (ru) { place(document.createElement('div'), ru.r, ru.c0, ru.c1).className = 'rule'; });
    L.marks.forEach(function (mk) {
      var el = document.createElement('span');
      el.className = 'mark';
      el.setAttribute('aria-hidden', 'true');
      if (mk.t === ')') {
        el.innerHTML = '<svg viewBox="0 0 10 40" preserveAspectRatio="none"><path d="M3 1 Q 11 20 3 39"/></svg>';
        var bar = document.createElement('div');
        bar.className = 'vbar';
        place(bar, mk.r, mk.c, L.cols - 1);
      } else el.textContent = mk.t === 'x' ? '\u00d7' : '+';
      place(el, mk.r, mk.c);
    });
    L.cells.forEach(function (c) {
      var clue = G.clues[c.key];
      var gk = c.r + c.g + c.i;
      if (clue != null) {
        var g = document.createElement('span');
        g.className = 'giv';
        g.textContent = String(clue);
        g.setAttribute('aria-hidden', 'true');
        place(g, c.r, c.c);
        return;
      }
      var bx = document.createElement('button');
      bx.type = 'button'; bx.className = 'box'; bx.dataset.key = c.key; bx.tabIndex = -1;
      place(bx, c.r, c.c);
      boxEls[c.key] = bx;
      (groups[gk] = groups[gk] || []).push(c.key);
      bx._label = GROUP[c.g](c);
    });
    sheetEl.setAttribute('aria-label', NAMES[G.mode] + ' worksheet, ' + BOX.length + ' boxes');
    fit();
  }

  function allFilled() { return BOX.every(function (c) { return S.grid[c.key] != null; }); }
  function filledGroups() {
    var out = {};
    Object.keys(groups).forEach(function (gk) { out[gk] = groups[gk].every(function (k) { return S.grid[k] != null; }); });
    return out;
  }

  function render() {
    BOX.forEach(function (c) {
      var el = boxEls[c.key], v = S.grid[c.key], given = !!S.revealed[c.key];
      el.textContent = v == null ? '' : String(v);
      el.className = 'box' + (v == null ? '' : ' set') + (given ? ' given' : '') +
        (c.key === sel && !S.solved ? ' on' : '') + (c.key === S.hintKey && !S.solved && c.key !== sel ? ' hinted' : '');
      el.tabIndex = c.key === sel ? 0 : -1;
      el.setAttribute('aria-label', el._label + ': ' + (v == null ? 'empty' : v + (given ? ' (revealed)' : '')));
      el.setAttribute('aria-pressed', String(c.key === sel));
      el.disabled = S.solved;
    });
    padBtns.forEach(function (bt) { bt.disabled = S.solved || S.paused; });
    countsEl.textContent = 'Hints: ' + S.hints + ' · Mistakes: ' + S.mistakes;
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === Hidden.dateKey());
    hintEl.textContent = S.hintText || INTRO[S.mode];
    hintEl.classList.toggle('on', !!S.hintText);
    levelSel.value = String(S.level);
    ['D', 'M'].forEach(function (m) { $('tab-' + m).setAttribute('aria-selected', String(m === S.mode)); $('tab-' + m).tabIndex = m === S.mode ? 0 : -1; });
    var off = S.solved || S.paused;
    undoBtn.disabled = off || !S.history.length;
    [clearBtn, hintBtn, revealBtn, checkBtn].forEach(function (x) { x.disabled = off; });
    renderTime();
    renderPause();
  }

  function renderPause() {
    var p = !!S.paused;
    pauseOv.hidden = !p;
    mainEl.classList.toggle('paused', p);
    wrapEl.classList.toggle('paused-min', p);
    sheetEl.inert = p; padEl.inert = p;
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = p ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = S.solved;
    if (p) {
      $('pz-code').textContent = S.code;
      $('pz-time').textContent = fmt(S.elapsed);
      $('pz-hints').textContent = String(S.hints);
    }
  }

  // ---- play ----
  function select(key, focus) {
    if (!S || S.solved || S.paused || !boxEls[key]) return;
    sel = key;
    render();
    if (focus) boxEls[key].focus();
  }
  function cellOf(key) { for (var i = 0; i < BOX.length; i++) if (BOX[i].key === key) return BOX[i]; return null; }
  // Arrow keys: left/right along the row, up/down to the nearest box in the next row that has one.
  function move(dir) {
    var c = cellOf(sel);
    if (!c) return;
    var best = null, bs = Infinity;
    BOX.forEach(function (o) {
      var s;
      if (dir === 'L' || dir === 'R') {
        if (o.r !== c.r || (dir === 'R' ? o.c <= c.c : o.c >= c.c)) return;
        s = Math.abs(o.c - c.c);
      } else {
        var dr = dir === 'D' ? o.r - c.r : c.r - o.r;
        if (dr <= 0) return;
        s = dr * 100 + Math.abs(o.c - c.c) * 2 + (o.c < c.c ? 1 : 0);
      }
      if (s < bs) { bs = s; best = o; }
    });
    if (best) select(best.key, true);
  }
  function nextInRow(key) {
    var c = cellOf(key), nx = null;
    BOX.forEach(function (o) { if (o.r === c.r && o.c === c.c + 1) nx = o; });
    return nx ? nx.key : key;
  }

  function setDigit(d) {
    if (!S || S.solved || S.paused || !sel) return;
    startClock();
    var k = sel;
    if (S.revealed[k]) { toast('That box was revealed. It stays.'); return; }
    if (S.grid[k] === d || (d == null && S.grid[k] == null)) return;
    var before = filledGroups();
    S.history.push([k, S.grid[k] == null ? null : S.grid[k]]);
    if (S.history.length > 400) S.history.shift();
    if (d == null) delete S.grid[k]; else S.grid[k] = d;
    if (d != null) sel = nextInRow(k);
    var done = d != null && allFilled() ? autoCheck() : false;
    save();
    render();
    if (!done && FX && d != null) {
      // A whole number just got all its boxes: a small pop. Says nothing about right or wrong.
      var after = filledGroups();
      Object.keys(after).forEach(function (gk) {
        if (after[gk] && !before[gk]) groups[gk].forEach(function (kk) { FX.pop(boxEls[kk], 0.18); });
      });
    }
  }

  function undo() {
    if (!S || S.solved || S.paused) return;
    var step = S.history.pop();
    if (!step) return;
    if (step[1] == null) delete S.grid[step[0]]; else S.grid[step[0]] = step[1];
    sel = step[0];
    save();
    render();
  }

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function solvedNow() { return allFilled() && Hidden.wrongBoxes(G, S.grid) === 0; }
  // All boxes filled: win if every one is right; otherwise say how many are wrong (free, no mistake).
  function autoCheck() {
    if (solvedNow()) { win(); return true; }
    toast('Not yet: ' + plural(Hidden.wrongBoxes(G, S.grid), 'box is', 'boxes are') + ' wrong.');
    return false;
  }
  // Check: how many filled boxes are wrong, never which. A wrong check is a mistake.
  function check() {
    if (!S || S.solved || S.paused) return;
    if (solvedNow()) { win(); save(); render(); return; }
    var filled = BOX.filter(function (c) { return S.grid[c.key] != null; }).length, w = Hidden.wrongBoxes(G, S.grid);
    if (!filled) { toast('Fill some boxes first.'); return; }
    if (!w) toast('So far so good: all ' + filled + ' filled boxes are right.');
    else { S.mistakes++; toast(plural(w, 'box is', 'boxes are') + ' wrong.'); }
    save();
    render();
  }

  // Hint 1: one step of the working for the first box still empty or wrong.
  function hint() {
    if (!S || S.solved || S.paused) return;
    var h = Hidden.stepHint(G, S.grid);
    if (!h) return;
    if (h.text !== S.hintText) { S.hints++; S.hintText = h.text; }
    S.hintKey = h.key;
    sel = h.key;
    save();
    render();
  }
  // Hint 2: show one box (the selected one if it is not right yet). It is locked.
  function reveal() {
    if (!S || S.solved || S.paused) return;
    var todo = BOX.filter(function (c) { return S.grid[c.key] !== c.v; });
    if (!todo.length) return;
    var c = cellOf(sel);
    if (!c || S.grid[c.key] === c.v) {
      var hk = S.hintKey && cellOf(S.hintKey);
      c = hk && S.grid[hk.key] !== hk.v ? hk : (todo.filter(function (x) { return S.grid[x.key] == null; })[0] || todo[0]);
    }
    S.grid[c.key] = c.v;
    S.revealed[c.key] = true;
    S.hints++;
    S.history = [];
    S.hintText = 'Shown: ' + c.v + ', in the ' + boxEls[c.key]._label.replace(/^[A-Z]/, function (x) { return x.toLowerCase(); }) + '.';
    S.hintKey = null;
    sel = c.key;
    if (allFilled()) autoCheck();
    save();
    render();
  }

  function bestTime() {
    if (!window.Stats) return 0;
    var b = Stats.summary(S.mode === 'M' ? 'hidden-mul' : 'hidden-div').best['l' + S.level];
    return b && b.timeMs || 0;
  }
  function win() {
    stopClock();
    S.solved = true;
    S.hintText = '';
    S.hintKey = null;
    var prev = bestTime();
    statsRecord({ result: 'win', timeMs: S.elapsed, level: 'l' + S.level, extra: { hints: S.hints, mistakes: S.mistakes },
      daily: !!S.daily && S.daily === Hidden.dateKey() });
    showResult(prev && S.elapsed < prev ? ' (new best!)' : '');
    if (FX) { FX.confetti(); FX.vibrate(30); }
  }
  function showResult(note) {
    $('ov-title').textContent = 'Solved!';
    $('ov-text').textContent = 'You filled in ' + (S.daily ? "today's " : 'a ') + 'Level ' + S.level + ' ' + NAMES[S.mode].toLowerCase() + '.';
    $('ov-time').textContent = fmt(S.elapsed);
    $('ov-hints').textContent = String(S.hints);
    $('ov-mistakes').textContent = String(S.mistakes);
    $('ov-code').textContent = S.code;
    var b = bestTime();
    $('ov-best').textContent = b ? fmt(b) + ' Level ' + S.level + (note || '') : '\u2013';
    overlay.classList.add('show');
    $('ov-new').focus();
  }
  function hideOverlay() { overlay.classList.remove('show'); }

  // ---- pause ----
  function pause(quiet) {
    if (!S || S.solved || S.paused) return;
    stopClock();
    S.paused = true;
    save(); render();
    if (quiet === true) return;
    liveEl.textContent = 'Paused at ' + fmt(S.elapsed) + '.';
    resumeBtn.focus();
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false;
    save(); render();
    startClock();
    liveEl.textContent = 'Resumed.';
    if (sel && boxEls[sel]) boxEls[sel].focus();
  }

  // ---- tabs ----
  // Each tab keeps its own game. Switching pauses this one and opens the other
  // where it was (paused if it was under way), or a new Level 1 puzzle.
  function showMode(m) {
    if (S && S.mode === m) return;
    if (S) { if (!S.solved && !S.paused && started()) pause(true); else { stopClock(); save(); } }
    hideOverlay();
    mode = m;
    try { localStorage.setItem(SET_KEY, JSON.stringify({ mode: m })); } catch (e) { /* ignore */ }
    var got = load(m);
    if (got) open(got);
    else newGame(Hidden.randomCode(m, 1));
  }
  function open(got) {
    S = got.s; G = got.g; mode = S.mode;
    if (!started()) S.paused = false;
    build();
    sel = S.solved ? null : (S.hintKey && boxEls[S.hintKey] ? S.hintKey : ((BOX.filter(function (c) { return S.grid[c.key] == null; })[0] || BOX[0] || {}).key || null));
    save();
    render();
    startClock();
  }

  // ---- codes, share ----
  function playCode(code, daily) {
    var c = Hidden.parseCode(code);
    if (!c) return false;
    if (c.mode !== mode) showMode(c.mode);
    if (S && S.code === c.code) { hideOverlay(); if (S.solved) showResult(''); return true; }
    if (started() && !window.confirm('Play puzzle ' + c.code + '? Your current game will be lost.')) return false;
    newGame(c.code, daily);
    return true;
  }
  function confirmNew(level) {
    if (!started() || window.confirm('Start a new Level ' + level + ' ' + NAMES[mode].toLowerCase() + '? Your current game will be lost.')) { newRandom(level); return true; }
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
      navigator.share({ title: 'Hidden Sums ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ });
      return;
    }
    var all = text + ' ' + url;
    var shown = function () { toast('Code ' + S.code + ' · ' + url); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(function () { toast('Copied: ' + all); }, shown);
    else shown();
  }
  function openCodeDialog() {
    codeInput.value = ''; codeErr.textContent = ''; codeInput.removeAttribute('aria-invalid');
    codeOv.classList.add('show'); codeInput.focus();
  }
  function closeCodeDialog() { codeOv.classList.remove('show'); }

  // ---- events ----
  sheetEl.addEventListener('click', function (e) { var t = e.target.closest('.box'); if (t) select(t.dataset.key, true); });
  padEl.addEventListener('click', function (e) { var t = e.target.closest('[data-d]'); if (t) setDigit(+t.dataset.d); });
  clearBtn.addEventListener('click', function () { setDigit(null); });
  undoBtn.addEventListener('click', undo);
  hintBtn.addEventListener('click', hint);
  revealBtn.addEventListener('click', reveal);
  checkBtn.addEventListener('click', check);
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  document.querySelector('.tabs').addEventListener('click', function (e) { var t = e.target.closest('[data-mode]'); if (t) showMode(t.dataset.mode); });
  document.querySelector('.tabs').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var m = mode === 'D' ? 'M' : 'D';
    showMode(m); $('tab-' + m).focus();
    e.preventDefault(); e.stopPropagation();
  });
  $('new').addEventListener('click', function () { confirmNew(levelSel.value); });
  levelSel.addEventListener('change', function () { if (!confirmNew(levelSel.value)) levelSel.value = String(S.level); });
  $('ov-new').addEventListener('click', function () { newRandom(levelSel.value); });
  $('ov-close').addEventListener('click', hideOverlay);
  $('ov-share').addEventListener('click', function () {
    share('I solved Hidden Sums ' + S.code + ' (' + NAMES[S.mode] + ', Level ' + S.level + ') in ' + fmt(S.elapsed) + ' with ' + plural(S.hints, 'hint', 'hints') + '. Can you?');
  });
  $('share').addEventListener('click', function () { share('Play Hidden Sums puzzle ' + S.code + ' with me.'); });
  $('daily').addEventListener('click', function () {
    var now = new Date();
    playCode(Hidden.dailyCode(mode, +levelSel.value, now), Hidden.dateKey(now));
  });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = Hidden.parseCode(codeInput.value);
    if (!c) {
      codeErr.textContent = 'That is not a puzzle code. Use D or M, a level 1-4 and a number, like D2-01234.';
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
    if (/^[0-9]$/.test(k)) setDigit(+k);
    else if (k === 'Backspace' || k === 'Delete') setDigit(null);
    else if (k === 'Enter' && tag !== 'BUTTON') check();
    else if (k === 'p' || k === 'P') pause();
    else if (k === 'u' || k === 'U') undo();
    else if (k === 'ArrowLeft') move('L');
    else if (k === 'ArrowRight') move('R');
    else if (k === 'ArrowUp') move('U');
    else if (k === 'ArrowDown') move('D');
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  // ./?p=D2-01234 opens that puzzle (works offline: the service worker ignores
  // the query); ./?mode=M opens the Multiplication tab (the Stats page uses it).
  var qs = new URLSearchParams(location.search);
  var linked = Hidden.parseCode(qs.get('p'));
  var qm = (qs.get('mode') || '').toUpperCase();
  if (qm === 'D' || qm === 'M') mode = qm;
  if (linked) mode = linked.mode;
  var got = load(mode);
  if (got) open(got);
  if (linked || qm) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ } }
  if (linked) {
    if (!playCode(linked.code, null) && !S) newRandom(1);
  } else if (!S) {
    newGame(Hidden.randomCode(mode, 1));
  }
})();
