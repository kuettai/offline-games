// Shared play screen for the Latin-square puzzles (CalcuDoku, Futoshiki, Skyscrapers).
// Each game page loads its logic file, then calls LatinUI.start(config):
//   config = { id, name, logic, build(boardEl, P, mini) -> { cells, base }, mark(P, values, broken) }
// build() draws the board (cells plus the game's clues); base[i] is a cell's fixed classes.
// This file does the rest, the same way Sudoku does: tap a cell + number pad, notes,
// undo, erase, mistakes, keyboard, codes (enter, share, ?p= links), daily, timer,
// pause (saved, reopens paused), save in progress, effects and stats.
(function () {
  'use strict';
  var FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var COMBO_MS = 10000, COMBO_MIN = 3;

  function fmt(ms) {
    var t = Math.floor(ms / 1000), m = Math.floor(t / 60), sec = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  // Same rule as Sudoku: 3+ correct entries inside 10 s, no wrong one since.
  function comboStep(combo, t, correct) {
    if (!correct) return { times: [], n: 0 };
    var times = (combo && combo.times || []).filter(function (x) { return t - x < COMBO_MS; });
    times.push(t);
    return { times: times, n: times.length >= COMBO_MIN ? times.length : 0 };
  }

  function start(cfg) {
    var Logic = cfg.logic, KEY = 'og.' + cfg.id + '.v1', L = Logic.LETTER;
    var boardEl = $('board'), padEl = $('pad'), notesBtn = $('notes'), undoBtn = $('undo');
    var eraseBtn = $('erase'), levelSel = $('level'), statusEl = $('status'), mistakesEl = $('mistakes');
    var overlay = $('overlay'), codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err');
    var codeEl = $('code'), dailyTag = $('daily-tag'), timerEl = $('timer');
    var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
    var mainEl = document.querySelector('main');

    var S = null, P = null, n = 0, sel = 0, notesMode = false;
    var cells = [], base = [], padBtns = [];
    var runningSince = 0, lastSaved = 0, toastTimer = 0, combo = null;

    function label(size) { return size + ' \u00d7 ' + size; }

    // ---- board ----
    function buildBoard() {
      n = P.size;
      boardEl.textContent = '';
      boardEl.style.setProperty('--n', n);
      boardEl.classList.toggle('n4', n <= 4);
      var b = cfg.build(boardEl, P, false);
      cells = b.cells; base = b.base;
      cells.forEach(function (el, i) {
        el.dataset.i = i;
        el.tabIndex = -1;
        el.setAttribute('role', 'gridcell');
      });
      padEl.textContent = '';
      padBtns = [];
      padEl.style.gridTemplateColumns = 'repeat(' + n + ', 1fr)';
      for (var d = 1; d <= n; d++) {
        var pb = document.createElement('button');
        pb.type = 'button'; pb.className = 'btn'; pb.textContent = d; pb.dataset.n = d;
        pb.setAttribute('aria-label', 'Enter ' + d);
        padEl.appendChild(pb);
        padBtns.push(pb);
      }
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
        var p = s && Logic.fromCode(s.code);
        var N = p ? p.size * p.size : 0;
        if (!p || !s.values || s.values.length !== N || !s.notes || s.notes.length !== N) return null;
        for (var i = 0; i < N; i++) {
          if (!(s.values[i] >= 0 && s.values[i] <= p.size)) return null;
          if (p.givens[i]) s.values[i] = p.givens[i];
        }
        s.history = s.history || [];
        s.elapsed = +s.elapsed || 0;
        s.mistakes = +s.mistakes || 0;
        s.paused = !s.solved;   // reopening mid-game always starts paused
        P = p;
        return s;
      } catch (e) { return null; }
    }
    function inProgress() { return S && !S.solved && (S.history.length > 0 || S.elapsed >= 1000); }
    function firstEmpty() { for (var i = 0; i < n * n; i++) if (!S.values[i]) return i; return 0; }

    function newGame(code, daily) {
      var c = Logic.parseCode(code);
      if (!c) return;
      stopClock();
      if (inProgress() && window.Stats) Stats.record(cfg.id, { result: 'loss', level: 's' + S.size });
      hideOverlay();
      P = Logic.fromCode(c.code);
      S = { code: P.code, daily: daily || null, size: P.size, elapsed: 0, values: P.givens.slice(),
        notes: new Array(P.size * P.size).fill(0), history: [], mistakes: 0, solved: false, paused: false };
      combo = null;
      buildBoard();
      sel = firstEmpty();
      levelSel.value = String(P.size);
      save();
      render();
      startClock();
    }
    function newRandom(size) { newGame(Logic.randomCode(+size)); }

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
      if (document.visibilityState === 'hidden') { stopClock(); if (S) save(); }
      else startClock();
    });
    window.addEventListener('pagehide', function () { if (S) save(); });
    document.addEventListener('og:exit', function () { stopClock(); if (S) save(); });

    // ---- play ----
    function sameLine(a, b) { return ((a / n) | 0) === ((b / n) | 0) || a % n === b % n; }
    function record(idxs) {
      S.history.push(idxs.map(function (j) { return [j, S.values[j], S.notes[j]]; }));
      if (S.history.length > 300) S.history.shift();
    }
    function input(v) {
      if (!S || S.solved || S.paused || P.givens[sel]) return;
      startClock();
      var i = sel, entered = 0;
      if (notesMode && v) {
        if (S.values[i]) return;
        record([i]);
        S.notes[i] ^= (1 << v);
      } else {
        if (v && S.values[i] === v) return;
        if (!v && !S.values[i] && !S.notes[i]) return;
        var bit = 1 << v, changed = [i], j;
        if (v) for (j = 0; j < n * n; j++) if (j !== i && sameLine(i, j) && S.notes[j] & bit) changed.push(j);
        record(changed);
        S.values[i] = v;
        S.notes[i] = 0;
        if (v) {
          for (j = 0; j < n * n; j++) if (j !== i && sameLine(i, j)) S.notes[j] &= ~bit;
          if (v !== P.solution[i]) S.mistakes++;
          entered = v;
        }
      }
      var won = checkWin();
      save();
      render();
      if (entered) celebrate(i, entered === P.solution[i], won);
    }

    // Effects only: reads the state after the move, changes nothing.
    function celebrate(i, correct, won) {
      combo = comboStep(combo, Date.now(), correct);
      if (!FX || !correct) return;
      if (won) { FX.dismiss(timerEl); FX.confetti(); FX.vibrate(30); return; }
      var el = cells[i], r = (i / n) | 0, c = i % n;
      FX.pop(el); FX.glow(el);
      [[], []].forEach(function (line, k) {
        for (var j = 0; j < n; j++) line.push(k ? j * n + c : r * n + j);
        if (line.every(function (x) { return S.values[x] === P.solution[x]; })) {
          FX.sweep(line.slice().sort(function (a, b) { return Math.abs(a - i) - Math.abs(b - i); }).map(function (x) { return cells[x]; }));
        }
      });
      if (combo.n) {
        var extra = combo.n - COMBO_MIN;
        FX.burst(el, 12 + extra * 5, 1 + extra * 0.15);
        FX.badge(timerEl, 'Combo x' + combo.n, { level: extra, place: 'left' });
        FX.vibrate(15);
      }
    }

    function undo() {
      if (!S || S.solved || S.paused) return;
      var h = S.history.pop();
      if (!h) return;
      h.forEach(function (e) { S.values[e[0]] = e[1]; S.notes[e[0]] = e[2]; });
      sel = h[0][0];
      save();
      render();
    }

    function bestTime() {
      if (!window.Stats) return 0;
      var b = Stats.summary(cfg.id).best['s' + S.size];
      return b && b.timeMs || 0;
    }
    function checkWin() {
      for (var i = 0; i < n * n; i++) if (S.values[i] !== P.solution[i]) return false;
      stopClock();
      S.solved = true;
      var prev = bestTime();
      if (window.Stats) Stats.record(cfg.id, { result: 'win', timeMs: S.elapsed, level: 's' + S.size, extra: { mistakes: S.mistakes },
        daily: !!S.daily && S.daily === Logic.dateKey() });
      showResult(prev && S.elapsed < prev ? ' (new best!)' : '');
      return true;
    }
    function showResult(note) {
      $('ov-text').textContent = 'You solved ' + (S.daily ? "today's " : 'a ') + label(S.size) + ' ' + cfg.name + '.';
      $('ov-time').textContent = fmt(S.elapsed);
      $('ov-mistakes').textContent = String(S.mistakes);
      $('ov-code').textContent = S.code;
      var b = bestTime();
      $('ov-best').textContent = b ? fmt(b) + ' ' + label(S.size) + (note || '') : '\u2013';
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
      cells[sel].focus();
    }
    function renderPause() {
      var p = !!S.paused;
      pauseOv.hidden = !p;
      mainEl.classList.toggle('paused', p);
      boardEl.inert = p; padEl.inert = p;
      if (p) boardEl.setAttribute('aria-hidden', 'true'); else boardEl.removeAttribute('aria-hidden');
      pauseBtn.setAttribute('aria-pressed', String(p));
      pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
      pauseBtn.innerHTML = p ? PLAY_ICON : PAUSE_ICON;
      pauseBtn.disabled = S.solved;
      eraseBtn.disabled = p; notesBtn.disabled = p;
      if (p) {
        $('pz-code').textContent = S.code;
        $('pz-level').textContent = label(S.size);
        $('pz-time').textContent = fmt(S.elapsed);
        $('pz-mistakes').textContent = String(S.mistakes);
      }
    }

    // ---- render ----
    function render() {
      var sv = S.values[sel], N = n * n, placed = new Array(n + 1).fill(0), i, j;
      var focused = document.activeElement && document.activeElement.classList.contains('cell');
      // Row/column duplicates: both cells get a clash mark.
      var clash = new Array(N).fill(false);
      for (i = 0; i < N; i++) {
        if (!S.values[i]) continue;
        for (j = i + 1; j < N; j++) if (S.values[j] === S.values[i] && sameLine(i, j)) { clash[i] = clash[j] = true; }
      }
      for (i = 0; i < N; i++) {
        var v = S.values[i], el = cells[i], given = !!P.givens[i];
        if (v && v === P.solution[i]) placed[v]++;
        var cls = 'cell ' + base[i];
        if (given) cls += ' given';
        if (v && v !== P.solution[i]) cls += ' wrong';
        if (clash[i]) cls += ' clash';
        if (i === sel) cls += ' sel';
        else if (sv && v === sv) cls += ' same';
        else if (sameLine(i, sel)) cls += ' rel';
        el.className = cls;
        el.tabIndex = i === sel ? 0 : -1;
        var aria = 'Row ' + ((i / n | 0) + 1) + ', column ' + (i % n + 1) + ': ';
        var slot = el.querySelector('.v') || el;
        if (v) {
          slot.textContent = v;
          aria += v + (given ? ' (given)' : '') + (v !== P.solution[i] ? ' (wrong)' : '');
        } else if (S.notes[i]) {
          var html = '<span class="notes" aria-hidden="true">', list = [];
          for (var d = 1; d <= n; d++) {
            var on = S.notes[i] & (1 << d);
            html += '<span>' + (on ? d : '') + '</span>';
            if (on) list.push(d);
          }
          slot.innerHTML = html + '</span>';
          aria += 'notes ' + list.join(' ');
        } else {
          slot.textContent = '';
          aria += 'empty';
        }
        if (el.dataset.clue) aria += '. ' + el.dataset.clue;
        el.setAttribute('aria-label', aria);
      }
      cfg.mark(P, S.values, Logic.broken(P, S.values));
      padBtns.forEach(function (b, idx) { b.classList.toggle('done', placed[idx + 1] === n); });
      mistakesEl.textContent = 'Mistakes: ' + S.mistakes;
      codeEl.textContent = S.code;
      dailyTag.hidden = !(S.daily && S.daily === Logic.dateKey());
      renderTime();
      undoBtn.disabled = S.history.length === 0 || S.solved || S.paused;
      notesBtn.setAttribute('aria-pressed', String(notesMode));
      renderPause();
      if (focused && !S.paused) cells[sel].focus();
    }

    function select(i) { sel = Math.max(0, Math.min(n * n - 1, i)); render(); }
    function toggleNotes() { if (S.paused) return; notesMode = !notesMode; render(); }

    function confirmNew(size) {
      if (!inProgress() || window.confirm('Start a new ' + label(size) + ' puzzle? Your current game will be lost.')) { newRandom(size); return true; }
      return false;
    }
    function playCode(code, daily) {
      var c = Logic.parseCode(code);
      if (!c) return false;
      if (S && S.code === c.code) { hideOverlay(); if (S.solved) showResult(''); return true; }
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
        navigator.share({ title: cfg.name + ' ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ });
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
    boardEl.addEventListener('click', function (e) {
      var t = e.target.closest('.cell');
      if (t && t.dataset.i != null) { select(+t.dataset.i); t.focus(); }
    });
    padEl.addEventListener('click', function (e) { var t = e.target.closest('[data-n]'); if (t) input(+t.dataset.n); });
    eraseBtn.addEventListener('click', function () { input(0); });
    pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
    resumeBtn.addEventListener('click', resume);
    undoBtn.addEventListener('click', undo);
    notesBtn.addEventListener('click', toggleNotes);
    $('new').addEventListener('click', function () { confirmNew(levelSel.value); });
    levelSel.addEventListener('change', function () { if (!confirmNew(levelSel.value)) levelSel.value = String(S.size); });
    $('ov-new').addEventListener('click', function () { newRandom(levelSel.value); });
    $('ov-close').addEventListener('click', hideOverlay);
    $('ov-share').addEventListener('click', function () {
      share('I solved ' + cfg.name + ' ' + S.code + ' in ' + fmt(S.elapsed) + ' with ' + S.mistakes +
        (S.mistakes === 1 ? ' mistake' : ' mistakes') + '. Can you beat it?');
    });
    $('share').addEventListener('click', function () { share('Play ' + cfg.name + ' puzzle ' + S.code + ' with me.'); });
    $('daily').addEventListener('click', function () {
      var now = new Date();
      playCode(Logic.dailyCode(+levelSel.value, now), Logic.dateKey(now));
    });
    $('enter').addEventListener('click', openCodeDialog);
    $('code-cancel').addEventListener('click', closeCodeDialog);
    $('code-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var c = Logic.parseCode(codeInput.value);
      if (!c) {
        codeErr.textContent = 'That is not a puzzle code. Use ' + L + ', a size ' + Logic.SIZES[0] + '\u2013' +
          Logic.SIZES[Logic.SIZES.length - 1] + ' and a number, like ' + L + '5-01234.';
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
      var k = e.key, handled = true;
      var pKey = (k === 'p' || k === 'P') && !e.ctrlKey && !e.metaKey;
      if (S.paused) {
        if (pKey || k === 'Escape') { resume(); e.preventDefault(); }
        return;
      }
      var r = (sel / n) | 0, c = sel % n;
      if (k === 'ArrowUp') select(((r + n - 1) % n) * n + c);
      else if (k === 'ArrowDown') select(((r + 1) % n) * n + c);
      else if (k === 'ArrowLeft') select(r * n + (c + n - 1) % n);
      else if (k === 'ArrowRight') select(r * n + (c + 1) % n);
      else if (/^[1-9]$/.test(k) && +k <= n) input(+k);
      else if (k === 'Backspace' || k === 'Delete' || k === '0') input(0);
      else if (k === 'n' || k === 'N') toggleNotes();
      else if (pKey) pause();
      else if (k === 'u' || k === 'U' || ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z'))) undo();
      else handled = false;
      if (handled) e.preventDefault();
    });

    // ---- how to play: a tiny solved example, drawn by the same board code ----
    var ex = $('howto-board');
    if (ex && Logic.EXAMPLE) {
      ex.style.setProperty('--n', Logic.EXAMPLE.size);
      var b = cfg.build(ex, Logic.EXAMPLE, true);
      b.cells.forEach(function (el, i) {
        el.className = 'cell ' + b.base[i] + (Logic.EXAMPLE.givens[i] ? ' given' : '');
        (el.querySelector('.v') || el).textContent = Logic.EXAMPLE.solution[i];
      });
    }

    // ---- start ----
    // ./?p=C5-01234 opens that puzzle (works offline: the service worker ignores the query).
    S = load();
    var linked = Logic.parseCode(new URLSearchParams(location.search).get('p'));
    if (S) {
      buildBoard();
      levelSel.value = String(S.size);
      sel = firstEmpty();
      if (S.paused) save();
      render();
    }
    if (linked) {
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
      if (!playCode(linked.code, null) && !S) newRandom(Logic.SIZES[0]);
    } else if (!S) {
      newRandom(Logic.SIZES[0]);
    }
  }

  window.LatinUI = { start: start, comboStep: comboStep };
})();
