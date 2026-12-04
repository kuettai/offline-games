// Letter Sums UI: worksheet, letter keys, digit pad, undo, hints, reveal, check,
// the No-solution twist, codes (enter, share, ?p= links), daily, timer, pause, save, stats.
(function () {
  'use strict';
  var KEY = 'og.letters.v1';
  var SET_KEY = 'og.letters.settings';
  var FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var sheetEl = $('sheet'), keysEl = $('keys'), padEl = $('pad'), levelSel = $('level');
  var statusEl = $('status'), countsEl = $('counts'), hintEl = $('hint-text'), timerEl = $('timer');
  var overlay = $('overlay'), codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
  var undoBtn = $('undo'), clearBtn = $('clear'), hintBtn = $('hint'), revealBtn = $('reveal');
  var checkBtn = $('check'), nosolBtn = $('nosol'), twistBtn = $('twist');
  var mainEl = document.querySelector('.letters');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var INTRO = 'Each letter is a different digit. Tap a letter, then a digit.';

  var S = null;   // saved state
  var G = null;   // the puzzle for S.code (Letters.fromCode), never saved
  var LTR = [];   // the puzzle's letters, A-Z order
  var sel = null; // selected letter
  var glyphs = {}, colGlyphs = [], keyBtns = {}, padBtns = [];
  var runningSince = 0, lastSaved = 0, toastTimer = 0;
  var twist = false;
  try { twist = !!JSON.parse(localStorage.getItem(SET_KEY)).twist; } catch (e) { /* off */ }

  for (var n = 0; n < 10; n++) {
    var d = (n + 1) % 10;   // 1 2 3 4 5 / 6 7 8 9 0
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn'; b.dataset.d = d;
    padEl.appendChild(b);
    padBtns[d] = b;
  }

  // ---- state ----
  function save() {
    syncClock();
    lastSaved = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      var g = s && Letters.fromCode(s.code);
      if (!g || !s.map || typeof s.map !== 'object') return null;
      var ok = Letters.letters(g.puzzle).every(function (l) { return s.map[l] === null || (s.map[l] >= 0 && s.map[l] <= 9); });
      if (!ok) return null;
      s.history = s.history || []; s.revealed = s.revealed || {};
      s.elapsed = +s.elapsed || 0; s.hints = +s.hints || 0; s.mistakes = +s.mistakes || 0;
      s.paused = !s.solved;   // reopening mid-game always starts paused
      G = g;
      return s;
    } catch (e) { return null; }
  }
  function started() {
    return S && !S.solved && (S.history.length > 0 || S.hints > 0 || S.elapsed >= 1000);
  }

  function newGame(code, daily) {
    var g = Letters.fromCode(code);
    if (!g) return;
    stopClock();
    if (started() && window.Stats) Stats.record('letters', { result: 'loss', level: 'l' + S.level });
    hideOverlay();
    G = g;
    var map = {};
    Letters.letters(g.puzzle).forEach(function (l) { map[l] = null; });
    S = { code: g.code, daily: daily || null, level: g.level, twist: g.twist, map: map, revealed: {},
      history: [], hints: 0, mistakes: 0, hintText: '', elapsed: 0, paused: false, solved: false, won: null };
    build();
    sel = LTR[0];
    levelSel.value = String(g.level);
    save();
    render();
    startClock();
  }
  function newRandom(level) { newGame(Letters.randomCode(+level, twist)); }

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

  // ---- worksheet ----
  function cell(cls, letter) {
    var el = document.createElement('span');
    el.className = 'g' + (cls ? ' ' + cls : '');
    if (letter) {
      el.dataset.l = letter;
      el.innerHTML = '<span class="l"></span><span class="d"></span>';
      el.firstChild.textContent = letter;
    }
    return el;
  }
  function build() {
    var p = G.puzzle, w = p.result.length, cols = w + 1;
    LTR = Letters.letters(p);
    glyphs = {}; colGlyphs = [];
    for (var i = 0; i < w; i++) colGlyphs.push([]);
    sheetEl.textContent = '';
    sheetEl.style.setProperty('--cols', cols);
    function row(word, op) {
      for (var c = 0; c < cols; c++) {
        var at = c - (cols - word.length);
        var el;
        if (at >= 0) {
          el = cell('', word[at]);
          (glyphs[word[at]] = glyphs[word[at]] || []).push(el);
          colGlyphs[word.length - 1 - at].push(el);
        } else if (c === 0 && op) {
          el = cell('op'); el.innerHTML = '<span class="l">' + op + '</span><span class="d"></span>';
          el.lastChild.style.borderBottom = '0';
        } else {
          el = cell('blank'); el.innerHTML = '<span class="l">0</span><span class="d"></span>';
        }
        sheetEl.appendChild(el);
      }
    }
    p.terms.forEach(function (t, i) { row(t, i === p.terms.length - 1 ? '+' : ''); });
    var rule = document.createElement('div');
    rule.className = 'rule';
    rule.style.gridColumn = '1 / -1';
    sheetEl.appendChild(rule);
    row(p.result, '');
    sheetEl.setAttribute('aria-label', p.terms.join(' plus ') + ' equals ' + p.result);
    keysEl.textContent = ''; keyBtns = {};
    LTR.forEach(function (l) {
      var k = document.createElement('button');
      k.type = 'button'; k.className = 'btn key'; k.dataset.l = l;
      k.innerHTML = '<span class="kl"></span><span class="kd"></span>';
      k.firstChild.textContent = l;
      keysEl.appendChild(k);
      keyBtns[l] = k;
    });
    keysEl.style.gridTemplateColumns = 'repeat(' + Math.min(5, Math.ceil(LTR.length / Math.ceil(LTR.length / 5))) + ', 1fr)';
  }

  function holder(d) {
    for (var i = 0; i < LTR.length; i++) if (S.map[LTR[i]] === d) return LTR[i];
    return null;
  }
  function allFilled() { return LTR.every(function (l) { return S.map[l] != null; }); }
  function filledCols() {
    return colGlyphs.map(function (els) { return els.every(function (el) { return S.map[el.dataset.l] != null; }); });
  }

  function render() {
    LTR.forEach(function (l) {
      var v = S.map[l], given = !!S.revealed[l];
      (glyphs[l] || []).forEach(function (el) {
        el.classList.toggle('on', l === sel && !S.solved);
        var dEl = el.lastChild;
        dEl.textContent = v == null ? '' : String(v);
        dEl.className = 'd' + (v == null ? '' : ' set') + (given ? ' given' : '');
      });
      var k = keyBtns[l];
      k.lastChild.textContent = v == null ? '' : String(v);
      k.classList.toggle('given', given);
      k.setAttribute('aria-pressed', String(l === sel));
      k.setAttribute('aria-label', l + ': ' + (v == null ? 'empty' : v + (given ? ' (revealed)' : '')));
      k.disabled = S.solved;
    });
    for (var d = 0; d <= 9; d++) {
      var h = holder(d), btn = padBtns[d];
      btn.className = 'btn' + (h && h !== sel ? ' taken' : '') + (h && h === sel ? ' mine' : '');
      btn.innerHTML = '';
      btn.appendChild(document.createTextNode(String(d)));
      if (h) { var by = document.createElement('span'); by.className = 'by'; by.textContent = h; btn.appendChild(by); }
      btn.setAttribute('aria-label', d + (h ? ', taken by ' + h : ''));
      btn.disabled = S.solved;
    }
    countsEl.textContent = 'Hints: ' + S.hints + ' · Mistakes: ' + S.mistakes;
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === Letters.dateKey());
    $('twist-tag').hidden = !S.twist;
    nosolBtn.hidden = !S.twist;
    checkBtn.parentNode.classList.toggle('both', !!S.twist);
    hintEl.textContent = S.hintText || INTRO;
    hintEl.classList.toggle('on', !!S.hintText);
    twistBtn.setAttribute('aria-pressed', String(twist));
    var off = S.solved || S.paused;
    undoBtn.disabled = off || !S.history.length;
    [clearBtn, hintBtn, revealBtn, checkBtn, nosolBtn].forEach(function (x) { x.disabled = off; });
    renderTime();
    renderPause();
  }

  function renderPause() {
    var p = !!S.paused;
    pauseOv.hidden = !p;
    mainEl.classList.toggle('paused', p);
    sheetEl.inert = p; keysEl.inert = p; padEl.inert = p;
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
  function select(l) {
    if (!S || S.solved || S.paused || LTR.indexOf(l) < 0) return;
    sel = l;
    render();
  }
  function nextEmpty(from) {
    var i = LTR.indexOf(from);
    for (var k = 1; k <= LTR.length; k++) {
      var l = LTR[(i + k) % LTR.length];
      if (S.map[l] == null) return l;
    }
    return from;
  }

  function setDigit(d) {
    if (!S || S.solved || S.paused || !sel) return;
    startClock();
    var l = sel;
    if (S.revealed[l]) { toast(l + ' was revealed. It stays.'); return; }
    if (S.map[l] === d) return;
    var h = d == null ? null : holder(d);
    if (h && S.revealed[h]) { toast(d + ' belongs to ' + h + ' (revealed).'); return; }
    var before = filledCols();
    var step = [[l, S.map[l]]];
    if (h) step.push([h, d]);
    S.history.push(step);
    if (S.history.length > 300) S.history.shift();
    if (h) S.map[h] = null;
    S.map[l] = d;
    if (d != null) sel = nextEmpty(l);
    var done = d != null && allFilled() ? autoCheck() : false;
    save();
    render();
    if (!done && FX) {
      // A column just got all its digits: a small pop. Says nothing about right or wrong.
      filledCols().forEach(function (f, i) { if (f && !before[i]) colGlyphs[i].forEach(function (el) { FX.pop(el.lastChild, 0.25); }); });
    }
  }

  function undo() {
    if (!S || S.solved || S.paused) return;
    var step = S.history.pop();
    if (!step) return;
    for (var i = step.length - 1; i >= 0; i--) S.map[step[i][0]] = step[i][1];
    sel = step[0][0];
    save();
    render();
  }

  function wrongCount() {
    return LTR.filter(function (l) { return S.map[l] != null && S.map[l] !== G.solution[l]; }).length;
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  // All letters filled: win if it adds up; otherwise say so (free, no mistake).
  function autoCheck() {
    if (Letters.checks(G.puzzle, S.map)) { win('solve'); return true; }
    toast(checkText());
    return false;
  }
  function checkText() {
    if (S.twist) {
      var bad = Letters.badColumns(G.puzzle, S.map);
      return bad ? 'Not yet: ' + plural(bad, 'column does', 'columns do') + ' not add up.' : 'A number cannot start with 0.';
    }
    var w = wrongCount();
    return 'Not yet: ' + plural(w, 'letter is', 'letters are') + ' wrong.';
  }

  // Check: in a normal puzzle, how many of the filled letters are wrong (not which).
  // With the twist the answer may not exist, so it counts columns that do not add
  // up instead, and only once every letter is filled. A wrong check is a mistake.
  function check() {
    if (!S || S.solved || S.paused) return;
    var full = allFilled();
    if (full && Letters.checks(G.puzzle, S.map)) { win('solve'); save(); render(); return; }
    if (S.twist) {
      if (!full) { toast('Fill every letter, then check.'); return; }
      S.mistakes++;
      toast(checkText());
    } else {
      var filled = LTR.filter(function (l) { return S.map[l] != null; }).length, w = wrongCount();
      if (!filled) { toast('Set some letters first.'); return; }
      if (!w) toast(filled === LTR.length ? 'A number cannot start with 0.' : 'So far so good: all ' + filled + ' are right.');
      else { S.mistakes++; toast(plural(w, 'letter is', 'letters are') + ' wrong.'); }
    }
    save();
    render();
  }

  function noSolution() {
    if (!S || S.solved || S.paused || !S.twist) return;
    if (G.noSolution) { win('nosol'); save(); render(); return; }
    S.mistakes++;
    toast('It does have an answer. Keep going.');
    save();
    render();
  }

  function hint() {
    if (!S || S.solved || S.paused) return;
    var h = Letters.hint(G.puzzle, S.map, G.solution);
    if (!h) return;
    if (h.text !== S.hintText) { S.hints++; S.hintText = h.text; }
    if (h.letter) sel = h.letter;
    save();
    render();
  }

  // Show one letter's digit. It is locked, and Undo cannot go back past it.
  function reveal() {
    if (!S || S.solved || S.paused) return;
    if (!G.solution) {
      if (S.hintText.indexOf('no answer') < 0) S.hints++;
      S.hintText = 'No letter can be shown: this puzzle has no answer.';
      save(); render();
      return;
    }
    var todo = LTR.filter(function (l) { return S.map[l] !== G.solution[l]; });
    if (!todo.length) return;
    var l = todo.indexOf(sel) >= 0 ? sel : (todo.filter(function (x) { return S.map[x] == null; })[0] || todo[0]);
    var d = G.solution[l], h = holder(d);
    if (h) S.map[h] = null;
    S.map[l] = d;
    S.revealed[l] = true;
    S.hints++;
    S.history = [];
    S.hintText = l + ' is ' + d + '.';
    sel = nextEmpty(l);
    if (allFilled()) autoCheck();
    save();
    render();
  }

  function win(how) {
    stopClock();
    S.solved = true;
    S.won = how;
    if (how === 'solve') S.hintText = '';
    var prev = bestTime();
    if (window.Stats) Stats.record('letters', { result: 'win', timeMs: S.elapsed, level: 'l' + S.level, extra: { hints: S.hints, mistakes: S.mistakes },
      daily: !!S.daily && S.daily === Letters.dateKey() });
    showResult(prev && S.elapsed < prev ? ' (new best!)' : '');
    if (FX) { FX.confetti(); FX.vibrate(30); }
  }

  function bestTime() {
    if (!window.Stats) return 0;
    var b = Stats.summary('letters').best['l' + S.level];
    return b && b.timeMs || 0;
  }
  function showResult(note) {
    $('ov-title').textContent = S.won === 'nosol' ? 'No solution!' : 'Solved!';
    $('ov-text').textContent = S.won === 'nosol' ? 'Right: no digits make this sum work.'
      : 'You cracked ' + (S.daily ? "today's " : 'a ') + 'Level ' + S.level + ' sum.';
    $('ov-time').textContent = fmt(S.elapsed);
    $('ov-hints').textContent = String(S.hints);
    $('ov-mistakes').textContent = String(S.mistakes);
    $('ov-code').textContent = S.code;
    var b = bestTime();
    $('ov-best').textContent = b ? fmt(b) + ' Level ' + S.level + (note || '') : '–';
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
    if (sel && keyBtns[sel]) keyBtns[sel].focus();
  }

  // ---- codes, share ----
  function playCode(code, daily) {
    var c = Letters.parseCode(code);
    if (!c) return false;
    if (S && S.code === c.code) { hideOverlay(); if (S.solved) showResult(''); return true; }
    if (started() && !window.confirm('Play puzzle ' + c.code + '? Your current game will be lost.')) return false;
    newGame(c.code, daily);
    return true;
  }
  function confirmNew(level) {
    if (!started() || window.confirm('Start a new Level ' + level + ' sum? Your current game will be lost.')) { newRandom(level); return true; }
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
      navigator.share({ title: 'Letter Sums ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ });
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
  keysEl.addEventListener('click', function (e) { var t = e.target.closest('[data-l]'); if (t) select(t.dataset.l); });
  padEl.addEventListener('click', function (e) { var t = e.target.closest('[data-d]'); if (t) setDigit(+t.dataset.d); });
  clearBtn.addEventListener('click', function () { setDigit(null); });
  undoBtn.addEventListener('click', undo);
  hintBtn.addEventListener('click', hint);
  revealBtn.addEventListener('click', reveal);
  checkBtn.addEventListener('click', check);
  nosolBtn.addEventListener('click', noSolution);
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  twistBtn.addEventListener('click', function () {
    twist = !twist;
    try { localStorage.setItem(SET_KEY, JSON.stringify({ twist: twist })); } catch (e) { /* ignore */ }
    toast(twist ? 'Twist on: about 1 in 6 new puzzles has no answer. Press No solution when you are sure.' : 'Twist off: every new puzzle has one answer.');
    render();
  });
  $('new').addEventListener('click', function () { confirmNew(levelSel.value); });
  levelSel.addEventListener('change', function () { if (!confirmNew(levelSel.value)) levelSel.value = String(S.level); });
  $('ov-new').addEventListener('click', function () { newRandom(levelSel.value); });
  $('ov-close').addEventListener('click', hideOverlay);
  $('ov-share').addEventListener('click', function () {
    share('I cracked Letter Sums ' + S.code + ' in ' + fmt(S.elapsed) + ' with ' + plural(S.hints, 'hint', 'hints') + '. Can you?');
  });
  $('share').addEventListener('click', function () { share('Play Letter Sums puzzle ' + S.code + ' with me.'); });
  $('daily').addEventListener('click', function () {
    var now = new Date();
    playCode(Letters.dailyCode(+levelSel.value, now), Letters.dateKey(now));
  });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = Letters.parseCode(codeInput.value);
    if (!c) {
      codeErr.textContent = 'That is not a puzzle code. Use S, a level 1-4 and a number, like S2-01234.';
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
    if (/^[a-jA-J]$/.test(k)) select(k.toUpperCase());
    else if (/^[0-9]$/.test(k)) setDigit(+k);
    else if (k === 'Backspace' || k === 'Delete') setDigit(null);
    else if (k === 'Enter' && tag !== 'BUTTON') check();
    else if (k === 'p' || k === 'P') pause();
    else if (k === 'u' || k === 'U') undo();
    else if (k === 'ArrowRight' || k === 'ArrowLeft') {
      var i = LTR.indexOf(sel), dir = k === 'ArrowRight' ? 1 : -1;
      select(LTR[(i + dir + LTR.length) % LTR.length]);
    } else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  // ./?p=S2-01234 opens that puzzle (works offline: the service worker ignores the query).
  S = load();
  var linked = Letters.parseCode(new URLSearchParams(location.search).get('p'));
  if (S) {
    build();
    sel = S.solved ? LTR[0] : nextEmpty(LTR[LTR.length - 1]);
    levelSel.value = String(S.level);
    if (S.paused) save();
    render();
  }
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked.code, null) && !S) newRandom(1);
  } else if (!S) {
    newRandom(1);
  }
})();
