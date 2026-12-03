// Codewords UI: grid, number key, letter keys, undo, check, hints, codes
// (enter, share, ?p= links), daily, timer, pause, save, effects, stats.
(function () {
  'use strict';
  var KEY = 'og.codewords.v1';
  var FX = window.FX || null, K = window.WGKit;
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('board'), keyEl = $('keyrow'), abcEl = $('abc'), lineEl = $('line'), levelSel = $('level');
  var mainEl = document.querySelector('.cw'), overlay = $('overlay');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  var INTRO = 'Each number is one letter. Pick a number, then its letter.';

  var S = null, P = null, cur = -1;   // cur: the selected square
  var sqs = [], kns = {}, abcBtns = {}, lineTimer = 0;
  var clock = K.clock({
    state: function () { return S; },
    running: function (s) { return !s.paused && !s.solved; },
    tick: renderTime,
    save: function () { if (S) save(); },
    hidden: function () { if (S && !S.solved && !S.paused && started()) { S.paused = true; renderPause(); } }
  });

  function save() {
    clock.sync();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      var p = s && Codewords.fromCode(s.code);
      if (!p || !s.key || typeof s.key !== 'object') return null;
      for (var k in s.key) if (!(k >= 1 && k <= p.count) || (s.key[k] && !/^[A-Z]$/.test(s.key[k]))) return null;
      s.history = s.history || []; s.locked = s.locked || {}; s.bad = s.bad || {};
      s.elapsed = +s.elapsed || 0; s.hints = +s.hints || 0; s.mistakes = +s.mistakes || 0;
      s.paused = !s.solved && (s.history.length > 0 || s.hints > 0 || s.mistakes > 0 || s.elapsed >= 1000);
      P = p;
      return s;
    } catch (e) { return null; }
  }
  function started() { return S && !S.solved && (S.history.length > 0 || S.hints > 0 || S.elapsed >= 3000); }

  function newGame(code, daily) {
    var p = Codewords.fromCode(code);
    if (!p) return;
    clock.stop();
    if (started() && window.Stats) Stats.record('codewords', { result: 'loss', level: 'l' + S.level });
    overlay.classList.remove('show');
    P = p;
    var key = {}, locked = {};
    for (var n in p.given) { key[n] = p.given[n]; locked[n] = true; }
    S = { code: p.code, level: p.level, daily: daily || null, key: key, locked: locked, bad: {}, history: [],
      mistakes: 0, hints: 0, elapsed: 0, paused: false, solved: false };
    build();
    cur = firstOpen();
    save();
    render();
    clock.start();
  }

  // ---- drawing ----
  function build() {
    boardEl.textContent = '';
    boardEl.style.setProperty('--n', P.size);
    sqs = P.nums.map(function (n, i) {
      var b = document.createElement(n ? 'button' : 'span');
      if (n) { b.type = 'button'; b.dataset.i = i; b.innerHTML = '<span class="no"></span><span class="ch"></span>'; b.firstChild.textContent = n; b.setAttribute('role', 'gridcell'); }
      else { b.setAttribute('aria-hidden', 'true'); }
      b.className = 'sq' + (n ? '' : ' blk');
      boardEl.appendChild(b);
      return b;
    });
    keyEl.textContent = ''; kns = {};
    keyEl.style.gridTemplateColumns = 'repeat(' + (P.count <= 13 ? P.count : Math.ceil(P.count / 2)) + ', 1fr)';
    for (var n = 1; n <= P.count; n++) {
      var k = document.createElement('button');
      k.type = 'button'; k.className = 'kn'; k.dataset.n = n;
      k.innerHTML = '<span class="n"></span><span class="l"></span>';
      k.firstChild.textContent = n;
      keyEl.appendChild(k);
      kns[n] = k;
    }
    abcEl.textContent = ''; abcBtns = {};
    ROWS.forEach(function (row, ri) {
      var r = document.createElement('div');
      r.className = 'r';
      row.split('').forEach(function (ch) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'btn'; b.dataset.ch = ch; b.textContent = ch;
        r.appendChild(b);
        abcBtns[ch] = b;
      });
      if (ri === 2) {
        var del = document.createElement('button');
        del.type = 'button'; del.className = 'btn wide'; del.dataset.ch = ''; del.textContent = 'Clear';
        del.setAttribute('aria-label', 'Clear this number');
        r.appendChild(del);
      }
      abcEl.appendChild(r);
    });
    levelSel.value = String(P.level);
  }
  function selNum() { return cur >= 0 ? P.nums[cur] : 0; }
  function holder(ch) { for (var n in S.key) if (S.key[n] === ch) return +n; return 0; }
  function render() {
    var sn = selNum();
    sqs.forEach(function (b, i) {
      var n = P.nums[i];
      if (!n) return;
      var ch = S.key[n] || '';
      b.lastChild.textContent = ch;
      b.className = 'sq' + (ch ? '' : ' empty') + (S.locked[n] ? ' given' : '') + (S.bad[n] && ch ? ' bad' : '') +
        (i === cur && !S.solved ? ' cur' : n === sn && !S.solved ? ' same' : '');
      b.setAttribute('aria-label', 'Number ' + n + ': ' + (ch || 'empty'));
      b.tabIndex = i === cur ? 0 : -1;
    });
    for (var n = 1; n <= P.count; n++) {
      var k = kns[n], ch = S.key[n] || '';
      k.lastChild.textContent = ch;
      k.className = 'kn' + (S.locked[n] ? ' given' : '') + (S.bad[n] && ch ? ' bad' : '');
      k.setAttribute('aria-pressed', String(n === sn && !S.solved));
      k.setAttribute('aria-label', n + ': ' + (ch || 'empty') + (S.locked[n] ? ' (given)' : ''));
      k.disabled = S.solved;
    }
    Object.keys(abcBtns).forEach(function (ch) {
      var b = abcBtns[ch], h = holder(ch);
      b.className = 'btn' + (h ? ' used' : '');
      b.innerHTML = '';
      b.appendChild(document.createTextNode(ch));
      if (h) { var by = document.createElement('span'); by.className = 'by'; by.textContent = h; b.appendChild(by); }
      b.setAttribute('aria-label', ch + (h ? ', now number ' + h : ''));
      b.disabled = S.solved;
    });
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === Codewords.dateKey());
    $('counts').textContent = 'Mistakes ' + S.mistakes + ' · Hints ' + S.hints;
    var off = S.solved || S.paused;
    $('undo').disabled = off || !S.history.length;
    ['clear', 'hint', 'check'].forEach(function (id) { $(id).disabled = off; });
    renderTime();
    renderPause();
  }
  function renderTime() { if (S) { clock.sync(); $('timer').textContent = K.fmt(S.elapsed); } }
  function renderPause() {
    var p = !!S.paused;
    pauseOv.hidden = !p;
    mainEl.classList.toggle('paused', p);
    boardEl.inert = p; keyEl.inert = p; abcEl.inert = p;
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = p ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = S.solved;
    if (p) {
      $('pz-code').textContent = S.code;
      $('pz-time').textContent = K.fmt(S.elapsed);
      $('pz-mis').textContent = String(S.mistakes);
    }
  }
  function say(text, cls) {
    lineEl.textContent = text;
    lineEl.className = 'line' + (cls ? ' ' + cls : '');
    clearTimeout(lineTimer);
    lineTimer = setTimeout(function () { lineEl.textContent = INTRO; lineEl.className = 'line'; }, 3000);
  }

  // ---- play ----
  function canPlay() { return S && !S.paused && !S.solved; }
  function firstOpen(after) {
    var start = after >= 0 ? after : -1;
    for (var k = 1; k <= P.nums.length; k++) {
      var i = (start + k) % P.nums.length;
      if (P.nums[i] && !S.key[P.nums[i]]) return i;
    }
    return after >= 0 ? after : P.nums.findIndex(function (n) { return n; });
  }
  function selectSquare(i) { if (!canPlay() || !P.nums[i]) return; cur = i; render(); }
  function selectNumber(n) {
    if (!canPlay()) return;
    var i = P.nums.indexOf(n);
    if (i >= 0) { cur = i; render(); }
  }
  // Words (cell lists) that just got every square filled: a small pop, right or wrong.
  function fullSlots() { return P.slots.map(function (s) { return s.cells.every(function (i) { return !!S.key[P.nums[i]]; }); }); }

  function setLetter(ch) {
    if (!canPlay() || cur < 0) return;
    clock.start();
    var n = selNum();
    if (S.locked[n]) { K.toast(n + ' is ' + S.key[n] + '. It stays.'); return; }
    if ((S.key[n] || '') === (ch || '')) return;
    var h = ch ? holder(ch) : 0;
    if (h && S.locked[h]) { K.toast(ch + ' is number ' + h + ' (given).'); return; }
    var before = fullSlots();
    var step = [[n, S.key[n] || '']];
    if (h) step.push([h, ch]);
    S.history.push(step);
    if (S.history.length > 300) S.history.shift();
    if (h) { delete S.key[h]; delete S.bad[h]; }
    if (ch) S.key[n] = ch; else delete S.key[n];
    delete S.bad[n];
    if (ch) cur = firstOpen(cur);
    var done = Codewords.solved(P, S.key);
    if (done) win();
    else if (ch && allFilled()) say('Every number has a letter, but some are wrong. Check shows which.', 'bad');
    save();
    render();
    if (!done && FX) {
      fullSlots().forEach(function (f, si) {
        if (f && !before[si]) P.slots[si].cells.forEach(function (i) { FX.pop(sqs[i].lastChild, 0.2); });
      });
    }
  }
  function allFilled() { for (var n = 1; n <= P.count; n++) if (!S.key[n]) return false; return true; }

  function undo() {
    if (!canPlay()) return;
    var step = S.history.pop();
    if (!step) return;
    for (var i = step.length - 1; i >= 0; i--) {
      if (step[i][1]) S.key[step[i][0]] = step[i][1]; else delete S.key[step[i][0]];
      delete S.bad[step[i][0]];
    }
    var j = P.nums.indexOf(step[0][0]);
    if (j >= 0) cur = j;
    save(); render();
  }

  // Check: wrong letters turn red; each one counts as a mistake.
  function check() {
    if (!canPlay()) return;
    var w = Codewords.wrong(P, S.key).filter(function (n) { return !S.bad[n]; });
    var filled = Object.keys(S.key).length;
    if (!filled) { K.toast('Set some letters first.'); return; }
    if (!w.length && !Object.keys(S.bad).length) say('So far so good: all ' + filled + ' letters are right.', 'on');
    else if (w.length) {
      w.forEach(function (n) { S.bad[n] = true; });
      S.mistakes += w.length;
      say(w.length + (w.length === 1 ? ' letter is' : ' letters are') + ' wrong (in red).', 'bad');
    }
    save(); render();
  }
  function hint() {
    if (!canPlay()) return;
    var n = Codewords.hint(P, S.key);
    if (!n) return;
    var ch = P.key[n], h = holder(ch);
    if (h && h !== n) { delete S.key[h]; delete S.bad[h]; }
    S.key[n] = ch; S.locked[n] = true; delete S.bad[n];
    S.hints++;
    S.history = [];
    var i = P.nums.indexOf(n);
    say(n + ' is ' + ch + '.', 'on');
    if (Codewords.solved(P, S.key)) win(); else cur = firstOpen(i);
    save(); render();
    if (FX) sqs.forEach(function (b, k) { if (P.nums[k] === n) FX.pop(b.lastChild, 0.25); });
  }

  function bestTime() {
    if (!window.Stats) return 0;
    var b = Stats.summary('codewords').best['l' + S.level];
    return b && b.timeMs || 0;
  }
  function win() {
    clock.stop();
    S.solved = true;
    S.bad = {};
    clearTimeout(lineTimer);
    lineEl.textContent = 'Solved: every word is right.';
    lineEl.className = 'line on';
    var prev = bestTime();
    if (window.Stats) Stats.record('codewords', { result: 'win', timeMs: S.elapsed, level: 'l' + S.level,
      extra: { hints: S.hints, mistakes: S.mistakes }, daily: !!S.daily && S.daily === Codewords.dateKey() });
    setTimeout(function () { showResult(prev && S.elapsed < prev ? ' (new best!)' : ''); }, FX && FX.on() ? 500 : 0);
    if (FX) {
      var cells = sqs.filter(function (b, i) { return P.nums[i]; });
      FX.sweep(cells);
      FX.confetti(); FX.vibrate(30);
    }
  }
  function showResult(note) {
    $('ov-title').textContent = 'Solved!';
    $('ov-text').textContent = 'You cracked ' + (S.daily ? "today's " : 'a ') + Codewords.LEVELS[S.level].note + ' Codewords.';
    $('ov-time').textContent = K.fmt(S.elapsed);
    $('ov-mis').textContent = String(S.mistakes);
    $('ov-hints').textContent = String(S.hints);
    $('ov-code').textContent = S.code;
    var b = bestTime();
    $('ov-best').textContent = b ? K.fmt(b) + ' ' + Codewords.LEVELS[S.level].note + (note || '') : '–';
    overlay.classList.add('show');
    $('ov-new').focus();
  }

  // ---- pause ----
  function pause() {
    if (!S || S.paused || S.solved) return;
    clock.stop();
    S.paused = true;
    save(); render();
    $('pause-live').textContent = 'Paused at ' + K.fmt(S.elapsed) + '.';
    resumeBtn.focus();
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false;
    save(); render();
    clock.start();
    $('pause-live').textContent = 'Resumed.';
    if (sqs[cur]) sqs[cur].focus();
  }

  // ---- codes ----
  function playCode(code, daily) {
    var c = Codewords.parseCode(code);
    if (!c) return false;
    if (!c.known) { K.toast(c.code + ' is not in this version. Update the app to play it.'); return false; }
    if (S && S.code === c.code) { overlay.classList.remove('show'); if (S.solved) showResult(''); return true; }
    if (started() && !window.confirm('Play puzzle ' + c.code + '? Your current game will be lost.')) return false;
    newGame(c.code, daily);
    return true;
  }
  var dlg = K.codeDialog({ parse: Codewords.parseCode, play: function (code) { playCode(code, null); },
    error: 'That is not a puzzle code. Use Q, a level 1-3 and a number, like Q2-0123.' });
  function confirmNew(level) {
    if (!started() || window.confirm('Start a new ' + Codewords.LEVELS[level].note + ' puzzle? Your current game will be lost.')) { newGame(Codewords.randomCode(+level)); return true; }
    return false;
  }

  // ---- events ----
  boardEl.addEventListener('click', function (e) { var t = e.target.closest('[data-i]'); if (t) selectSquare(+t.dataset.i); });
  keyEl.addEventListener('click', function (e) { var t = e.target.closest('[data-n]'); if (t) selectNumber(+t.dataset.n); });
  abcEl.addEventListener('click', function (e) { var t = e.target.closest('[data-ch]'); if (t) setLetter(t.dataset.ch || null); });
  $('undo').addEventListener('click', undo);
  $('clear').addEventListener('click', function () { setLetter(null); });
  $('hint').addEventListener('click', hint);
  $('check').addEventListener('click', check);
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  $('new').addEventListener('click', function () { confirmNew(levelSel.value); });
  levelSel.addEventListener('change', function () { if (!confirmNew(levelSel.value)) levelSel.value = String(S.level); });
  $('ov-new').addEventListener('click', function () { newGame(Codewords.randomCode(+levelSel.value)); });
  $('ov-close').addEventListener('click', function () { overlay.classList.remove('show'); });
  $('ov-share').addEventListener('click', function () {
    K.share('Codewords ' + S.code, 'I cracked Codewords ' + S.code + ' in ' + K.fmt(S.elapsed) + ' with ' + S.mistakes + ' mistakes and ' + S.hints + ' hints. Can you?', S.code);
  });
  $('share').addEventListener('click', function () { K.share('Codewords ' + S.code, 'Play Codewords ' + S.code + ' with me.', S.code); });
  $('daily').addEventListener('click', function () { var now = new Date(); playCode(Codewords.dailyCode(+levelSel.value, now), Codewords.dateKey(now)); });
  $('enter-code').addEventListener('click', dlg.open);

  document.addEventListener('keydown', function (e) {
    if (!S) return;
    if (dlg.shown()) { if (e.key === 'Escape') dlg.close(); return; }
    var tag = e.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT') return;
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') overlay.classList.remove('show'); return; }
    if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) { undo(); e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, handled = true;
    if (S.paused) { if (k === 'Escape') { resume(); e.preventDefault(); } return; }
    if (k === 'Escape') pause();
    else if (/^[a-zA-Z]$/.test(k)) setLetter(k.toUpperCase());
    else if (k === 'Backspace' || k === 'Delete') setLetter(null);
    else if (k === 'Enter' && (tag !== 'BUTTON' || e.target.classList.contains('sq'))) check();
    else if (/^Arrow/.test(k) && canPlay()) {
      var n = P.size, r = Math.floor(cur / n), c = cur % n, dr = k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0, dc = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0;
      for (var step = 1; step < n; step++) {
        var rr = r + dr * step, cc = c + dc * step;
        if (rr < 0 || cc < 0 || rr >= n || cc >= n) break;
        if (P.nums[rr * n + cc]) { cur = rr * n + cc; render(); sqs[cur].focus(); break; }
      }
    } else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  S = load();
  var linked = Codewords.parseCode(new URLSearchParams(location.search).get('p'));
  if (S) { build(); cur = S.solved ? -1 : firstOpen(); if (S.paused) save(); render(); clock.start(); }
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked.code, null) && !S) newGame(Codewords.randomCode(1));
  } else if (!S) {
    newGame(Codewords.randomCode(1));
  }
})();
