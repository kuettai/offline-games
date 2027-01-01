// Sudoku UI: board, number pad, notes, undo, mistakes, keyboard, saving,
// puzzle codes (enter, share, ?p= links), daily puzzle, timer, pause and best times.
(function () {
  'use strict';
  var KEY = 'og.sudoku.v1';
  var BEST_KEY = 'og.sudoku.best';
  var SET_KEY = 'og.sudoku.settings';
  var FX = window.FX || null, Sim = window.Simulate || null;   // v1.263.0 Simulate (js/simulate.js)
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('board'), padEl = $('pad'), notesBtn = $('notes'), undoBtn = $('undo');
  var eraseBtn = $('erase'), newBtn = $('new'), diffSel = $('difficulty');
  var statusEl = $('status'), mistakesEl = $('mistakes');
  var overlay = $('overlay'), codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err');
  var codeEl = $('code'), dailyTag = $('daily-tag'), timerEl = $('timer');
  // v1.233.0 Linked games Phase 7: Cross (games/sudoku/sudoku-cross.js), a gated mode: both long diagonals hold 1-9 too.
  // C- codes; no daily, no Challenge. Opened by 5 wins at Expert or harder (js/mode-gate.js), or in the Passport.
  var X = window.SudokuCross || null;
  function parse(code) { return (X && X.parseCode(code)) || Sudoku.parseCode(code); }
  function build(code) { return X && X.parseCode(code) ? X.fromCode(code) : Sudoku.fromCode(code); }
  // v1.251.3 the gate is a late meta file (tools/defer-meta.js): until it has run, Cross waits a moment (pending).
  function crossGate() {
    if (window.OGModeGate && X) return OGModeGate.state(X.ID);
    if (X && document.querySelector('script[src$="js/mode-gate.js"]')) return { open: false, pending: true, line: 'One moment, then try again.' };
    return { open: !!X, line: '' };
  }
  function isCross() { return !!S && S.difficulty === 'cross' && !!X; }
  function crossLocked() {
    var gt = crossGate(), msg = 'Cross is locked on this phone. ' + gt.line;
    if (gt.open) return false;
    toast(msg, 6000); setTimeout(function () { toast(msg, 6000); }, 60);   // after a "Generating" line clears
    return true;
  }
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
  var mainEl = document.querySelector('.sudoku');
  var assistBtn = $('assist'), assistTag = $('assist-tag');
  var chOv = $('ch-ov'), chTag = $('ch-tag');   // v1.226.0 Sudoku Challenge
  var G = window.SudokuGame = {};   // v1.244.0 hooks for Learn and the Next trick hint (filled in below)

  // Row, column and box neighbours of each cell.
  var PEERS = [];
  for (var i = 0; i < 81; i++) {
    var set = [];
    for (var j = 0; j < 81; j++) {
      if (j === i) continue;
      if ((j / 9 | 0) === (i / 9 | 0) || j % 9 === i % 9 || Sudoku.BOX[j] === Sudoku.BOX[i]) set.push(j);
    }
    PEERS.push(set);
  }

  var S = null;      // saved game state
  var sel = 0;       // selected cell
  var notesMode = false;
  var cells = [];
  var padBtns = [];
  var runningSince = 0;  // Date.now() when the clock last started; 0 = paused
  var lastSaved = 0;
  var toastTimer = 0;
  var combo = null;      // Sudoku.comboStep state; not saved
  var pick = 0;          // last digit tapped or typed: Assist shades for it when the selected cell is empty
  var assist = false;    // Assist setting (saved in SET_KEY)
  try { assist = !!JSON.parse(localStorage.getItem(SET_KEY)).assist; } catch (e) { /* off */ }

  // ---- build DOM ----
  for (var k = 0; k < 81; k++) {
    var r = k / 9 | 0, c = k % 9;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'cell' + (c % 3 === 2 && c < 8 ? ' br' : '') + (r % 3 === 2 && r < 8 ? ' bb' : '');
    b.dataset.i = k;
    b.tabIndex = -1;
    b.setAttribute('role', 'gridcell');
    boardEl.appendChild(b);
    cells.push(b);
  }
  for (var n = 1; n <= 9; n++) {
    var pb = document.createElement('button');
    pb.type = 'button';
    pb.className = 'btn';
    pb.textContent = n;
    pb.dataset.n = n;
    pb.setAttribute('aria-label', 'Enter ' + n);
    padEl.appendChild(pb);
    padBtns.push(pb);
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
      if (s && s.values && s.values.length === 81 && s.solution && s.solution.length === 81 &&
          s.puzzle && s.puzzle.length === 81 && s.notes && s.notes.length === 81) {
        s.history = s.history || [];
        s.elapsed = +s.elapsed || 0;
        s.code = parse(s.code) ? s.code : null;  // saves from before codes have none
        // Cells that already gave their combo (v1.20.0); older saves: every right digit on the board.
        if (!Array.isArray(s.counted) || s.counted.length !== 81) s.counted = Sudoku.countedFrom(s.values, s.puzzle, s.solution);
        // Opening the app mid-game always starts paused, so the clock waits for the player.
        s.paused = !s.solved && !s.lost;
        // v1.347.0 Assist shading no longer marks a game: only Next trick and Pip hints do (older saves: from their counts).
        if (typeof s.helped !== 'boolean') s.helped = !!(s.tricks || s.phints);
        delete s.assist;
        if (Sim) Sim.check(s, ['values', 'notes'], function (r) {
          return r.values.length === 81 && r.notes.length === 81 && r.values.every(function (v, j) { return v >= 0 && v <= 9 && (!s.puzzle[j] || v === s.puzzle[j]); });
        });
        return s;
      }
    } catch (e) { /* corrupt save: start fresh */ }
    return null;
  }

  function firstEmpty() {
    for (var i = 0; i < 81; i++) if (!S.values[i]) return i;
    return 0;
  }

  // Start the puzzle for a code. daily: 'YYYYMMDD' when it is today's puzzle.
  function newGame(code, daily) {
    var c = parse(code);
    if (!c || c.missing) return;
    stopClock();
    // A game left unsolved counts as played, not won.
    if (inProgress() && window.Stats) Stats.record('sudoku', { result: 'loss', level: S.difficulty });
    statusEl.textContent = 'Generating…';
    hideOverlay();
    setTimeout(function () {
      var g = build(c.code);
      S = {
        code: c.code,
        daily: daily || null,
        elapsed: 0,
        difficulty: c.difficulty,
        puzzle: g.puzzle,
        solution: g.solution,
        values: g.puzzle.slice(),
        notes: new Array(81).fill(0),
        counted: new Array(81).fill(0),  // a cell's right digit counts for a combo once (Sudoku.countEntry)
        history: [],
        mistakes: 0,
        solved: false,
        paused: false,
        helped: false   // v1.347.0 a Next trick or Pip hint was used (own best, Stats extra). Assist shading does not count.
      };
      combo = null;
      if (G.onMove) G.onMove();
      sel = firstEmpty();
      diffSel.value = c.difficulty;
      statusEl.textContent = '';
      save();
      render();
      startClock();
    }, 10);
  }

  function newRandom(diff) {
    if (diff === 'cross' && crossLocked()) { if (S) diffSel.value = S.difficulty; return false; }
    newGame(diff === 'cross' ? X.randomCode() : Sudoku.randomCode(diff));
    return true;
  }

  // v1.226.0 Sudoku Challenge (Sudoku.challengeDeal): a fresh shuffle of a Master or Extreme puzzle, Assist off, at most
  // Sudoku.CHALLENGE.mistakes mistakes. One more ends the try; leaving it for a new game counts as a lost try too.
  function newChallenge() {
    stopClock();
    if (inProgress() && window.Stats) Stats.record('sudoku', { result: 'loss', level: S.difficulty, extra: S.challenge ? { challenge: false } : undefined });
    hideOverlay(); chOv.classList.remove('show');
    var g = Sudoku.challengeDeal();
    if (!g) return;
    S = { code: null, daily: null, challenge: 1, elapsed: 0, difficulty: g.difficulty, puzzle: g.puzzle, solution: g.solution, values: g.puzzle.slice(),
      notes: new Array(81).fill(0), counted: new Array(81).fill(0), history: [], mistakes: 0, solved: false, lost: false, paused: false, helped: false };
    combo = null; if (G.onMove) G.onMove(); sel = firstEmpty(); diffSel.value = g.difficulty;
    save(); render(); startClock();
    toast('Challenge: ' + label(g.difficulty) + ', shuffled. Assist is off. ' + Sudoku.CHALLENGE.mistakes + ' mistakes at most.', 6000);
  }
  function challengeLost() {
    stopClock();
    S.lost = true;
    if (window.Stats) Stats.record('sudoku', { result: 'loss', level: S.difficulty, extra: { challenge: false } });
    save(); render();
    $('ch-title').textContent = 'Challenge over';
    $('ch-text').textContent = (Sudoku.CHALLENGE.mistakes + 1) + ' mistakes end a Challenge. The next try deals a new shuffled puzzle.';
    chOv.classList.add('show');
    $('ch-new').focus();
  }

  function label(diff) { return Sudoku.LABELS[diff] || (diff === 'cross' ? 'Cross' : diff); }

  // ---- timer ----
  function syncClock() {
    if (!S || !runningSince) return;
    var now = Date.now();
    S.elapsed += now - runningSince;
    runningSince = now;
  }
  function startClock() {
    if (S && !S.solved && !S.paused && !G.held && !runningSince && document.visibilityState !== 'hidden') runningSince = Date.now();
    renderTime();
  }
  function stopClock() {
    syncClock();
    runningSince = 0;
  }
  function fmt(ms) {
    var t = Math.floor(ms / 1000), m = Math.floor(t / 60), sec = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  function renderTime() {
    if (!S) return;
    syncClock();
    timerEl.textContent = fmt(S.elapsed);
  }
  setInterval(function () {
    if (!runningSince) return;
    renderTime();
    if (Date.now() - lastSaved > 5000) save();
  }, 250);
  // Pause when the page is hidden: tab switch, app in background, screen off.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { stopClock(); if (S) save(); }
    else startClock();
  });
  window.addEventListener('pagehide', function () { if (S) save(); });
  // Skins L1: the Looks sheet (js/look-row.js 'oglooks') stops the clock while it is open.
  window.addEventListener('oglooks', function (e) { if (e.detail && e.detail.open) { stopClock(); if (S) save(); } else startClock(); });
  document.addEventListener('og:exit', function () { stopClock(); if (S) save(); });

  function loadBest() {
    try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch (e) { return {}; }
  }

  function inProgress() {
    return S && !S.solved && !S.lost && (Sim ? Sim.history(S) : S.history).length > 0;
  }
  function sim() { return !!(Sim && Sim.on(S)); }
  // v1.226.0 Assist as it works now: always off in a Challenge (the setting stays as it is for other games).
  function aOn() { return assist && !(S && S.challenge); }

  function record(idxs) {
    if (G.onMove) G.onMove();   // v1.244.0 a move clears the Next trick hint's taps and marks
    S.history.push(idxs.map(function (j) { return [j, S.values[j], S.notes[j]]; }));
    if (S.history.length > 300) S.history.shift();
  }

  // Why a digit or erase did nothing, in a short line. Never says whether a digit is right,
  // except in Assist, where right digits are locked.
  var BLOCKED = {
    filled: 'Erase first: tap Erase, or press and hold the square.',
    locked: 'Assist: this digit is right, so it stays.'
  };
  function input(v) {
    if (!S || S.solved || S.lost || S.paused || S.puzzle[sel]) return;
    startClock();
    var i = sel, entered = 0, fresh = false;
    if (v) pick = v;
    if (notesMode && v) {
      if (S.values[i]) return;
      record([i]);
      S.notes[i] ^= (1 << v);
    } else {
      // v1.20.0: a digit never replaces another one (erase first); Assist locks right digits.
      var why = sim() ? '' : Sudoku.blockEntry(S.values, S.puzzle, S.solution, i, v, aOn());   // Simulate: any digit, anywhere
      if (why) { toast(BLOCKED[why], 2500); if (window.SFX) SFX.play('error'); render(); return; }
      if (!v && !S.values[i] && !S.notes[i]) return;
      var bit = 1 << v;
      var changed = [i];
      if (v) PEERS[i].forEach(function (p) { if (S.notes[p] & bit) changed.push(p); });
      record(changed);
      S.values[i] = v;
      S.notes[i] = 0;
      if (v) {
        PEERS[i].forEach(function (p) { S.notes[p] &= ~bit; });
        if (sim()) { save(); render(); return; }   // Simulate: nothing judged, no effects, no win
        if (v !== S.solution[i]) S.mistakes++;
        if (S.challenge && Sudoku.challengeState(S) === 'lost') { save(); render(); challengeLost(); return; }
        entered = v;
        fresh = Sudoku.countEntry(S.counted, i, v === S.solution[i]);
      }
    }
    var won = checkWin();
    save();
    render();
    if (entered) celebrate(i, entered === S.solution[i], won, fresh);
  }

  // Effects only: reads the state after the move, changes nothing.
  // fresh: the first right digit in this cell. A cell counts once: a right digit put back
  // (after an erase or undo) neither adds to the combo nor resets it, and shows no effects.
  function celebrate(i, correct, won, fresh) {
    if (!correct || fresh) combo = Sudoku.comboStep(combo, Date.now(), correct);
    if (window.SFX) SFX.play(won ? 'win' : correct ? 'place' : 'error');   // v1.253.0 js/sfx.js
    if (!FX || !correct) return;
    var el = cells[i];
    if (won) { FX.dismiss(timerEl); FX.confetti(); FX.vibrate(30); return; }
    if (!fresh) return;
    FX.pop(el); FX.glow(el);
    (isCross() ? X : Sudoku).completedUnits(S.values, S.solution, i).forEach(function (u) {
      // Sweep outward from the cell just filled.
      var order = u.cells.slice().sort(function (a, b) { return Math.abs(a - i) - Math.abs(b - i); });
      FX.sweep(order.map(function (j) { return cells[j]; }));
    });
    if (combo.n) {
      var extra = combo.n - Sudoku.COMBO_MIN;
      FX.burst(el, 12 + extra * 5, 1 + extra * 0.15);
      FX.badge(timerEl, 'Combo x' + combo.n, { level: extra, place: 'left' });
      FX.vibrate(15);
    }
  }

  function undo() {
    if (!S || S.solved || S.lost || S.paused) return;
    var h = S.history.pop();
    if (!h) return;
    h.forEach(function (e) { S.values[e[0]] = e[1]; S.notes[e[0]] = e[2]; });
    sel = h[0][0];
    save();
    render();
  }

  function checkWin() {
    for (var i = 0; i < 81; i++) if (S.values[i] !== S.solution[i]) return false;
    stopClock();
    S.solved = true;
    // Helped games (Next trick, Pip hint) keep their own best (level '<level>-assist'), so they never beat a plain best.
    // v1.347.0 Assist shading is a plain win.
    var bk = Sudoku.bestKey(S.difficulty, S.helped);
    var best = loadBest(), prev = best[bk], isBest = !prev || S.elapsed < prev;
    if (isBest) {
      best[bk] = S.elapsed;
      try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch (e) { /* ignore */ }
    }
    // v1.226.0 a clean Challenge says so (extra.challenge: Linked games opens Marked Deck in Pip Climb on the first one).
    var ex = S.helped ? { mistakes: S.mistakes, assist: true } : { mistakes: S.mistakes };   // extra.assist: helped (Stats, js/link.js)
    if (S.challenge && Sudoku.challengeState(S) === 'won') ex.challenge = true;
    if (/^(expert|master|extreme)$/.test(S.difficulty)) ex.top = true;   // v1.233.0 a win at Expert or harder (opens Cross: 5 of them)
    if (S.phints) ex.hints = S.phints;
    if (S.tricks) ex.tricks = S.tricks;   // v1.244.0 Next trick hint taps; v1.227.0 Pip hints used (either marks the game helped)
    if (window.OGLinkLate && OGLinkLate.is(late, S.code)) ex.late = late.day;   // v1.228.0 a missed daily, played late
    var rec = window.Stats ? Stats.record('sudoku', { result: 'win', timeMs: S.elapsed, level: bk, extra: ex, daily: !!S.daily && S.daily === Sudoku.dateKey() }) : null;
    showResult(isBest && prev ? ' (new best!)' : '');
    if (S.challenge) {
      var op = rec && rec.link && rec.link.open && rec.link.open.indexOf('marked') >= 0;
      $('ov-title').textContent = 'Challenge won!';
      $('ov-text').textContent = 'You beat a shuffled ' + label(S.difficulty) + ' puzzle with ' + S.mistakes + (S.mistakes === 1 ? ' mistake.' : ' mistakes.') +
        (op ? ' Marked Deck is open for the Magician in Pip Climb.' : '');
    }
    return true;
  }

  function showResult(bestNote) {
    var best = loadBest()[Sudoku.bestKey(S.difficulty, S.helped)];
    var lv = label(S.difficulty) + (S.helped ? ' helped' : '');
    $('ov-title').textContent = 'Solved!';
    $('ov-text').textContent = 'You solved ' + (S.daily && S.daily === Sudoku.dateKey() ? "today's " : S.daily ? 'a past daily ' : 'a ') + label(S.difficulty) + ' puzzle' + (S.helped ? ' with hints.' : '.');
    $('ov-time').textContent = fmt(S.elapsed);
    $('ov-mistakes').textContent = String(S.mistakes);
    $('ov-code').textContent = S.code || '–';
    $('ov-best').textContent = best ? fmt(best) + ' ' + lv + (bestNote || '') : '–';
    overlay.classList.add('show');
    $('ov-new').focus();
  }

  function hideOverlay() { overlay.classList.remove('show'); }

  // ---- pause ----
  // The user's pause is saved with the game (S.paused). Hiding the page only
  // stops the clock; it does not set S.paused, so coming back resumes it.
  function pause() {
    if (!S || S.solved || S.paused) return;
    stopClock();
    S.paused = true;
    save();
    render();
    liveEl.textContent = 'Paused at ' + fmt(S.elapsed) + '.';
    resumeBtn.focus();
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false;
    save();
    render();
    startClock();
    liveEl.textContent = 'Resumed.';
    cells[sel].focus();
  }
  function renderPause() {
    var p = !!S.paused;
    pauseOv.hidden = !p;
    mainEl.classList.toggle('paused', p);
    // No peeking or tapping: board and pad are hidden from touch, keys and screen readers.
    boardEl.inert = p; padEl.inert = p;
    if (p) boardEl.setAttribute('aria-hidden', 'true'); else boardEl.removeAttribute('aria-hidden');
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = p ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = S.solved;
    eraseBtn.disabled = p;
    notesBtn.disabled = p;
    if (p) {
      $('pz-code').textContent = S.code || '–';
      $('pz-level').textContent = label(S.difficulty);
      $('pz-time').textContent = fmt(S.elapsed);
      $('pz-mistakes').textContent = String(S.mistakes);
    }
  }

  // ---- render ----
  function crossUI() {   // v1.233.0 the Cross pick's name (locked or not), the rule line, the board's tint class
    var o = diffSel.querySelector('option[value="cross"]');
    var gt = crossGate();
    if (o) o.textContent = gt.open || gt.pending ? 'Cross' : 'Cross (locked)';
    $('cross-line').hidden = !isCross();
    boardEl.classList.toggle('cross', isCross());
  }
  function render() {
    crossUI();
    if (hintUI) hintUI.refresh();
    if (G.onRender) G.onRender();
    var sv = S.values[sel], sm = sim(), real = sm ? S.sim.real.values : null;
    var ad = aOn() ? (sv || pick) : 0;
    var sh = aOn() && !sm ? (isCross() ? X : Sudoku).assistShade(S.values, S.solution, ad) : null, cx = isCross(), sd = cx && X.onDiag(sel);
    var placed = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    var focused = document.activeElement && document.activeElement.classList.contains('cell');
    for (var i = 0; i < 81; i++) {
      var v = S.values[i];
      if (v && v === S.solution[i] && !sm) placed[v]++;
      var cls = 'cell';
      if (i % 9 % 3 === 2 && i % 9 < 8) cls += ' br';
      if ((i / 9 | 0) % 3 === 2 && i < 72) cls += ' bb';
      if (cx && X.onDiag(i)) cls += ' dg';
      if (S.puzzle[i]) cls += ' given';
      if (v && v !== S.solution[i] && !sm) cls += ' wrong';
      if (sm && v && v !== real[i]) cls += ' sim-new';
      if (i === sel) cls += ' sel';
      else if (sv && v === sv) cls += ' same';
      else if (PEERS[sel].indexOf(i) >= 0 || (sd && ((X.D1.indexOf(sel) >= 0 && X.D1.indexOf(i) >= 0) || (X.D2.indexOf(sel) >= 0 && X.D2.indexOf(i) >= 0)))) cls += ' rel';
      if (sh) { if (sh.done[i]) cls += ' a-done'; else if (sh.zone[i]) cls += ' a-zone'; }
      if (G.marks && G.marks[i]) cls += ' ' + G.marks[i];   // v1.244.0 Next trick hint (sudoku-trick-ui.js)
      var locked = aOn() && !sm && v && !S.puzzle[i] && v === S.solution[i];
      if (locked) cls += ' locked';
      var el = cells[i];
      el.className = cls;
      el.tabIndex = i === sel ? 0 : -1;
      var label = 'Row ' + ((i / 9 | 0) + 1) + ', column ' + (i % 9 + 1) + ': ';
      if (v) {
        el.textContent = v;
        label += v + (S.puzzle[i] ? ' (given)' : '') + (v !== S.solution[i] && !sm ? ' (wrong)' : '') + (locked ? ' (locked)' : '');
      } else if (S.notes[i]) {
        var html = '<span class="notes" aria-hidden="true">', list = [];
        for (var d = 1; d <= 9; d++) {
          var on = S.notes[i] & (1 << d);
          html += '<span>' + (on ? d : '') + '</span>';
          if (on) list.push(d);
        }
        el.innerHTML = html + '</span>';
        label += 'notes ' + list.join(' ');
      } else {
        el.textContent = '';
        label += 'empty';
      }
      el.setAttribute('aria-label', label);
    }
    padBtns.forEach(function (b, idx) {
      b.classList.toggle('done', placed[idx + 1] === 9);
      b.classList.toggle('pick', idx + 1 === ad);
    });
    assistBtn.setAttribute('aria-pressed', String(aOn()));
    assistBtn.disabled = !!S.challenge;   // v1.226.0 a Challenge plays with Assist off
    assistTag.hidden = !aOn();
    mistakesEl.textContent = 'Mistakes: ' + S.mistakes + (S.challenge ? ' of ' + Sudoku.CHALLENGE.mistakes : '');
    codeEl.textContent = S.challenge ? 'Challenge' : S.code || '–';
    chTag.hidden = !S.challenge;
    $('share').disabled = !S.code;
    dailyTag.hidden = !(S.daily && S.daily === Sudoku.dateKey());
    renderTime();
    undoBtn.disabled = S.history.length === 0 || S.solved || S.lost || S.paused;
    notesBtn.setAttribute('aria-pressed', String(notesMode));
    renderPause();
    if (simUI) simUI.refresh();
    if (focused && !S.paused) cells[sel].focus();
  }

  function select(i) {
    sel = Math.max(0, Math.min(80, i));
    render();
  }

  function toggleNotes() {
    if (S.paused) return;
    notesMode = !notesMode;
    render();
  }

  function confirmNew(diff) {
    if (!inProgress() || window.confirm('Start a new ' + label(diff) + ' game? Your current game will be lost.')) {
      return newRandom(diff);
    }
    return false;
  }

  // Play a code (from the dialog, a link or Daily). Returns false if cancelled.
  function playCode(code, daily) {
    var c = parse(code);
    if (!c) return false;
    if (c.difficulty === 'cross' && !(S && S.code === c.code) && crossLocked()) return false;
    if (c.missing) {
      toast('Puzzle ' + c.code + ' is not in this version of the app. Update the app, then try again.');
      return false;
    }
    daily = daily || c.date || null;  // a shared D- code is that day's daily
    if (S && S.code === c.code) {  // already playing it: keep progress
      hideOverlay();
      if (S.solved) showResult('');
      return true;
    }
    if (inProgress() && !window.confirm('Play puzzle ' + c.code + '? Your current game will be lost.')) return false;
    newGame(c.code, daily);
    return true;
  }

  function toast(msg, ms) {
    statusEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { statusEl.textContent = ''; }, ms || 5000);
  }

  // navigator.share when there is one (phones), else copy to the clipboard.
  function share(text) {
    if (!S || !S.code) return;
    var url = new URL('./?p=' + S.code, location.href).href;
    if (navigator.share) {
      navigator.share({ title: 'Sudoku ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ });
      return;
    }
    var all = text + ' ' + url;
    var shown = function () { toast('Code ' + S.code + ' · ' + url); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(all).then(function () { toast('Copied: ' + all); }, shown);
    } else {
      shown();
    }
  }

  function openCodeDialog() {
    codeInput.value = '';
    codeErr.textContent = '';
    codeInput.removeAttribute('aria-invalid');
    codeOv.classList.add('show');
    codeInput.focus();
  }
  function closeCodeDialog() { codeOv.classList.remove('show'); }

  // ---- events ----
  boardEl.addEventListener('click', function (e) {
    var t = e.target.closest('.cell');
    if (t) { select(+t.dataset.i); t.focus(); }
  });
  // Press and hold a square (550 ms) to clear it, like Erase (Assist still keeps right digits).
  var hold = 0, holdAt = null;
  function endHold() { clearTimeout(hold); hold = 0; holdAt = null; }
  boardEl.addEventListener('pointerdown', function (e) {
    var t = e.target.closest('.cell');
    if (!t || !S || S.paused || S.solved) return;
    endHold();
    holdAt = [e.clientX, e.clientY];
    hold = setTimeout(function () {
      hold = 0;
      var i = +t.dataset.i;
      if (S.puzzle[i] || (!S.values[i] && !S.notes[i])) return;
      sel = i;
      input(0);
      if (FX) FX.vibrate(15);
    }, 550);
  });
  boardEl.addEventListener('pointermove', function (e) {
    if (holdAt && Math.abs(e.clientX - holdAt[0]) + Math.abs(e.clientY - holdAt[1]) > 12) endHold();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { boardEl.addEventListener(ev, endHold); });
  boardEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  padEl.addEventListener('click', function (e) {
    var t = e.target.closest('[data-n]');
    if (t) input(+t.dataset.n);
  });
  eraseBtn.addEventListener('click', function () { input(0); });
  assistBtn.addEventListener('click', function () {
    assist = !assist;
    try { localStorage.setItem(SET_KEY, JSON.stringify({ assist: assist })); } catch (e) { /* ignore */ }
    if (S) render();
  });
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  undoBtn.addEventListener('click', undo);
  notesBtn.addEventListener('click', toggleNotes);
  newBtn.addEventListener('click', function () { confirmNew(diffSel.value); });
  diffSel.addEventListener('change', function () {
    if (!confirmNew(diffSel.value)) diffSel.value = S.difficulty;
  });
  $('ov-new').addEventListener('click', function () { if (S && S.challenge) newChallenge(); else newRandom(diffSel.value); });
  // v1.226.0 Challenge: a new try (leaving a game in progress loses it, as New does).
  $('challenge').addEventListener('click', function () {
    if (inProgress() && !window.confirm(S.challenge ? 'Start a new Challenge? This try is lost.' : 'Start a Challenge? Your current game will be lost.')) return;
    newChallenge();
  });
  $('ch-new').addEventListener('click', newChallenge);
  $('ch-close').addEventListener('click', function () { chOv.classList.remove('show'); });
  $('ov-close').addEventListener('click', hideOverlay);
  $('ov-share').addEventListener('click', function () {
    share('I solved Sudoku ' + S.code + ' in ' + fmt(S.elapsed) + ' with ' + S.mistakes +
      (S.mistakes === 1 ? ' mistake' : ' mistakes') + '. Can you beat it?');
  });
  $('share').addEventListener('click', function () { share('Play Sudoku puzzle ' + S.code + ' with me.'); });
  $('daily').addEventListener('click', function () {
    if (diffSel.value === 'cross') { toast('Cross has no daily. Pick another level for the daily.'); return; }
    var now = new Date();
    playCode(Sudoku.dailyCode(diffSel.value, now), Sudoku.dateKey(now));
  });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = parse(codeInput.value);
    if (!c || c.missing) {
      codeErr.textContent = c ? 'Puzzle ' + c.code + ' is not in this version of the app. Update the app, then try again.'
        : 'That is not a puzzle code. Use a level letter and a number, like X-0412 or M-48213.';
      codeInput.setAttribute('aria-invalid', 'true');
      codeInput.focus();
      return;
    }
    closeCodeDialog();
    playCode(c.code, null);
  });

  document.addEventListener('keydown', function (e) {
    if (!S || G.held) return;   // v1.244.0 Learn is open: its own keys
    if (codeOv.classList.contains('show')) {
      if (e.key === 'Escape') closeCodeDialog();
      return;
    }
    var tag = e.target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT') return;
    if (overlay.classList.contains('show')) {
      if (e.key === 'Escape') hideOverlay();
      return;
    }
    if (chOv.classList.contains('show')) {
      if (e.key === 'Escape') chOv.classList.remove('show');
      return;
    }
    var k = e.key, handled = true;
    var pKey = (k === 'p' || k === 'P') && !e.ctrlKey && !e.metaKey;  // not Ctrl+P (print)
    if (S.paused) {  // only P and Esc work while paused
      if (pKey || k === 'Escape') { resume(); e.preventDefault(); }
      return;
    }
    var r = sel / 9 | 0, c = sel % 9;
    if (k === 'ArrowUp') select(((r + 8) % 9) * 9 + c);
    else if (k === 'ArrowDown') select(((r + 1) % 9) * 9 + c);
    else if (k === 'ArrowLeft') select(r * 9 + (c + 8) % 9);
    else if (k === 'ArrowRight') select(r * 9 + (c + 1) % 9);
    else if (/^[1-9]$/.test(k)) input(+k);
    else if (k === 'Backspace' || k === 'Delete' || k === '0') input(0);
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (pKey) pause();
    else if (k === 'u' || k === 'U' || ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z'))) undo();
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- v1.244.0 the game for Learn (sudoku-learn-*.js) and the Next trick hint (sudoku-trick-ui.js). ----
  // place(i): the right digit, as a hint (Assist). clear([[cell, mask]]): notes off. hold(on): Learn covers the game.
  G.state = function () { return S; };
  G.isCross = isCross;
  G.can = function () { return !!S && !S.daily && !S.challenge && !S.solved && !S.lost && !S.paused && !isCross() && !sim(); };
  G.select = function (i) { sel = i; render(); };
  G.toast = toast;
  G.render = function () { if (S) render(); };
  G.place = function (i) {
    var v = S.solution[i], bit = 1 << v, changed = [i];
    PEERS[i].forEach(function (p) { if (S.notes[p] & bit) changed.push(p); });
    record(changed);
    S.values[i] = v; S.notes[i] = 0;
    PEERS[i].forEach(function (p) { S.notes[p] &= ~bit; });
    Sudoku.countEntry(S.counted, i, true);
    sel = i;
    checkWin(); save(); render();
  };
  G.clear = function (list) {
    var hit = list.filter(function (e) { return !S.values[e[0]] && (S.notes[e[0]] & e[1]); });
    if (hit.length) { record(hit.map(function (e) { return e[0]; })); hit.forEach(function (e) { S.notes[e[0]] &= ~e[1]; }); }
    save(); render();
  };
  G.helped = function () { startClock(); S.helped = true; S.tricks = (S.tricks || 0) + 1; save(); };
  G.hold = function (on) { G.held = !!on; if (on) { stopClock(); if (S) save(); } else startClock(); };
  G.playCode = function (code) { return playCode(code, null); };
  G.newRandom = function (diff) { return inProgress() ? confirmNew(diff) : newRandom(diff); };
  G.cells = cells;

  // ---- v1.227.0 Pip hint (Linked games, js/link-hint.js): a token fills one right digit. Not in a daily or a Challenge.
  // A hinted game counts as helped (its own best, Stats counts it), so bests stay honest.
  function pipHint() {
    var i = OGLinkHint.target(sel, S.values, S.solution, S.puzzle, function (j) { return PEERS[j]; });
    if (i < 0) return null;
    startClock();
    var v = S.solution[i], bit = 1 << v, changed = [i];
    PEERS[i].forEach(function (p) { if (S.notes[p] & bit) changed.push(p); });
    record(changed);
    S.values[i] = v; S.notes[i] = 0;
    PEERS[i].forEach(function (p) { S.notes[p] &= ~bit; });
    S.helped = true; S.phints = (S.phints || 0) + 1;
    Sudoku.countEntry(S.counted, i, true);
    sel = i;
    checkWin(); save(); render();
    return cells[i];
  }
  var hintUI = null;
  function mountHint() {
    hintUI = window.OGLinkHint ? OGLinkHint.mount({ game: 'sudoku', fill: pipHint, say: function (t) { toast(t, 4000); },
      can: function () { return !!S && !S.daily && !S.challenge && !S.solved && !S.lost && !S.paused && !sim(); } }) : null;
  }

  // ---- v1.263.0 Simulate: play on a clone; Submit puts its changes on the board as if typed now (one Undo step) ----
  function simSubmit() {
    var ch = Sim.submit(S), after = {}, idx = [], bad = 0, kept = 0;
    ch.forEach(function (c) { if (!after[c.at]) { after[c.at] = {}; idx.push(c.at); } after[c.at][c.key] = c.to; });
    // Assist keeps a right digit (it is locked), as it does when you type over one.
    idx = idx.filter(function (j) {
      var lock = aOn() && S.values[j] && !S.puzzle[j] && S.values[j] === S.solution[j] && 'values' in after[j] && after[j].values !== S.values[j];
      if (lock) kept++;
      return !lock;
    });
    if (!idx.length) { save(); render(); return kept ? 'Assist kept your right digits. Nothing else changed.' : 'Nothing changed. Back to your board.'; }
    record(idx);
    idx.forEach(function (j) {
      var a = after[j];
      if ('notes' in a) S.notes[j] = a.notes;
      if (!('values' in a)) return;
      S.values[j] = a.values;
      if (!a.values) return;
      if (a.values !== S.solution[j]) { S.mistakes++; bad++; }
      Sudoku.countEntry(S.counted, j, a.values === S.solution[j]);
    });
    startClock();
    var msg = 'Submitted ' + idx.length + (idx.length === 1 ? ' square' : ' squares') + (bad ? ': ' + bad + (bad === 1 ? ' mistake.' : ' mistakes.') : '.') +
      (kept ? ' Assist kept ' + kept + ' right ' + (kept === 1 ? 'digit.' : 'digits.') : '');
    if (S.challenge && Sudoku.challengeState(S) === 'lost') { save(); render(); challengeLost(); return msg; }
    var won = checkWin();
    save(); render();
    if (window.SFX) SFX.play(won ? 'win' : bad ? 'error' : 'place');
    if (won && FX) { FX.dismiss(timerEl); FX.confetti(); }
    toast(msg, 4000);
    return msg;
  }
  // Fill notes (Simulate only): every empty square gets the digits its row, column and box do not have yet. One Undo step.
  function simFill() {
    if (!sim()) return '';
    var nn = Sim.fillNotes(S.values, S.notes, 9, [3, 3]), ch = [];
    for (var j = 0; j < nn.length; j++) if (nn[j] !== S.notes[j]) ch.push(j);
    var msg = ch.length ? 'Notes filled in ' + ch.length + (ch.length === 1 ? ' square.' : ' squares.') : 'The notes are already full.';
    if (ch.length) { record(ch); ch.forEach(function (j) { S.notes[j] = nn[j]; }); save(); render(); }
    toast(msg, 3000);
    return msg;
  }
  var simUI = Sim && window.SimulateUI ? SimulateUI.mount({ main: mainEl, info: mainEl.querySelector('.info'), timer: timerEl,
    can: function () { return !!S && !S.solved && !S.lost && !S.paused && !G.held; }, active: sim,
    enter: function () { Sim.enter(S, ['values', 'notes']); if (G.onMove) G.onMove(); save(); render(); },
    reset: function () { Sim.reset(S); save(); render(); toast('Clone reset. Your board is as it was.', 3000); },
    submit: simSubmit, fill: simFill, fillBox: true }) : null;
  // v1.269.0 Zoom: squares under 44 px get a Zoom by the timer; the board pans in its place (review SUD-01).
  var zoom = window.GridZoom ? GridZoom.mount({ id: 'sudoku', content: boardEl, sel: '.cell.sel', cell: '.cell' }) : null;
  if (zoom) zoom.update();

  // v1.251.3 game first: the Passport files load after the game (tools/defer-meta.js). They have run by DOMContentLoaded.
  if (window.OGLinkHint) mountHint();
  else document.addEventListener('DOMContentLoaded', function () { mountHint(); crossUI(); if (hintUI) hintUI.refresh(); });

  // ---- start ----
  // A link like ./?p=M-48213 opens that puzzle. The service worker ignores the
  // query string, so this works offline too.
  // v1.228.0 a missed daily from the Passport (?late=, js/link-late.js): that day's daily at the picked level.
  var late = null;
  function start() {
    late = window.OGLinkLate ? OGLinkLate.ticket('sudoku') : null;
    S = load();
    var linked = parse(new URLSearchParams(location.search).get('p'));
    if (S) {
      diffSel.value = S.difficulty;
      sel = firstEmpty();
      if (S.paused) save();  // load() opens a game in progress paused; keep that
      render();
    }
    if (late) {
      var lc = Sudoku.parseCode(Sudoku.dailyCode(diffSel.value === 'cross' ? 'medium' : diffSel.value, late.date));
      late.code = lc ? lc.code : '';
      if (!playCode(late.code, Sudoku.dateKey(late.date)) && !S) newRandom('easy');
      else setTimeout(function () { toast('Missed daily: ' + late.name + '. A win puts a late stick in your Passport.', 6000); }, 700);   // after Generating
    } else if (linked) {
      // Drop ?p= so a reload does not ask again.
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
      if (!playCode(linked.code, null) && !S) newRandom('easy');
    } else if (!S) {
      newRandom('easy');
    }
  }
  // v1.251.3 game first (tools/defer-meta.js): a missed daily (?late=) and a puzzle link (?p=, maybe a gated Cross code)
  // need the deferred Passport files, so they start once those have run (DOMContentLoaded). Any other visit starts now.
  if (!window.OGLinkLate && /[?&](late|p)=/.test(location.search)) document.addEventListener('DOMContentLoaded', start);
  else start();
})();
