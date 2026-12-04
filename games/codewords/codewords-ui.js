// Codewords UI: grid, number key, letter keys, undo, check, hints, codes
// (enter, share, ?p= links), daily, timer, pause, save, effects, stats,
// clues (v1.13.0: Off / On tap / All clues), pattern helper, letter guide.
(function () {
  'use strict';
  var KEY = 'og.codewords.v1', PREFS = 'og.codewords.prefs';
  var FX = window.FX || null, K = window.WGKit;
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('board'), keyEl = $('keyrow'), abcEl = $('abc'), lineEl = $('line'), levelSel = $('level');
  var mainEl = document.querySelector('.cw'), overlay = $('overlay');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  // English letters, most used first (the usual ETAOIN SHRDLU order).
  var FREQ = 'ETAOINSHRDLCUMWFGYPBVKJXQZ';
  var helperEl = $('helper'), helperBtn = $('helper-toggle'), guideEl = $('guide'), panEl = $('pan');
  var clueEl = $('clue'), clueList = $('clue-list'), CLUES = window.CodewordsClues || {};
  // The level picker shows tiers 4-7; Easy and Medium play the clued lists (v1.13.0).
  var TIER_CODE = { 4: 8, 5: 9, 6: 6, 7: 7 };
  function codeLevel(t) { return TIER_CODE[t] || +t; }
  var INTRO = 'Each number is one letter. Pick a number, then its letter.';

  var S = null, P = null, cur = -1, dir = 'a';   // cur: the selected square; dir: its word, across or down
  var sqs = [], kns = {}, abcBtns = {}, lineTimer = 0;
  var picked = false;   // the player chose a square (not the automatic first square): clues show only then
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
      s.history = s.history || []; s.locked = s.locked || {}; s.bad = s.bad || {}; s.seen = s.seen || {};
      s.elapsed = +s.elapsed || 0; s.hints = +s.hints || 0; s.mistakes = +s.mistakes || 0;
      s.paused = !s.solved && (s.history.length > 0 || s.hints > 0 || s.mistakes > 0 || s.elapsed >= 1000);
      P = p;
      return s;
    } catch (e) { return null; }
  }
  // Pattern helper (the v1.11.0 word helper): off until the player turns it on (kept per level).
  // Clue mode (v1.13.0): 'off', 'tap' (the default) or 'all', for every level.
  function prefs() { try { return JSON.parse(localStorage.getItem(PREFS)) || {}; } catch (e) { return {}; } }
  function setPref(k, v) {
    var p = prefs(); p[k] = v;
    try { localStorage.setItem(PREFS, JSON.stringify(p)); } catch (e) { /* ignore */ }
  }
  function tier() { return Codewords.LEVELS[S.level].tier; }
  function helperOn() { var h = prefs().pattern || {}; return !!h[tier()]; }
  function setHelper(on) { var h = prefs().pattern || {}; h[tier()] = !!on; setPref('pattern', h); }
  function clueMode() { var m = prefs().clue; return m === 'off' || m === 'all' ? m : 'tap'; }
  function slotWord(sl) { return sl.cells.map(function (i) { return P.grid[i]; }).join(''); }
  function slotKey(sl) { return sl.dir + sl.cells[0]; }
  function clueOf(sl) { return CLUES[slotWord(sl)] || ''; }
  function started() { return S && !S.solved && (S.history.length > 0 || S.hints > 0 || S.elapsed >= 3000); }

  function newGame(code, daily) {
    var p = Codewords.fromCode(code);
    if (!p) return;
    clock.stop();
    if (started() && window.Stats) Stats.record('codewords', { result: 'loss', level: Codewords.LEVELS[S.level].stat });
    overlay.classList.remove('show');
    P = p; dir = 'a'; picked = false;
    var key = {}, locked = {};
    for (var n in p.given) { key[n] = p.given[n]; locked[n] = true; }
    S = { code: p.code, level: p.level, daily: daily || null, key: key, locked: locked, bad: {}, history: [], seen: {},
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
    levelSel.value = String(Codewords.LEVELS[P.level].tier);
    fitBoard();
    guideEl.textContent = '';
    FREQ.split('').forEach(function (ch) { var b = document.createElement('b'); b.textContent = ch; b.dataset.g = ch; guideEl.appendChild(b); });
  }
  // The selected word: the slot through `cur` in `dir`, else the other way.
  function curSlot() {
    if (cur < 0) return null;
    var a = null, d = null;
    P.slots.forEach(function (s) { if (s.cells.indexOf(cur) >= 0) { if (s.dir === 'a') a = s; else d = s; } });
    return dir === 'd' ? d || a : a || d;
  }
  // Small squares get the 'tight' layout (letter bottom right, clear of the number).
  function fitBoard() { if (sqs[0]) boardEl.classList.toggle('tight', sqs[0].getBoundingClientRect().width < 34); }
  window.addEventListener('resize', fitBoard);
  function selNum() { return cur >= 0 ? P.nums[cur] : 0; }
  function holder(ch) { for (var n in S.key) if (S.key[n] === ch) return +n; return 0; }
  function render() {
    var sn = selNum(), help = helperOn() && !S.solved, mode = clueMode();
    var slot = (help || mode !== 'off') && !S.solved ? curSlot() : null;
    sqs.forEach(function (b, i) {
      var n = P.nums[i];
      if (!n) return;
      var ch = S.key[n] || '';
      b.lastChild.textContent = ch;
      b.className = 'sq' + (ch ? '' : ' empty') + (S.locked[n] ? ' given' : '') + (S.bad[n] && ch ? ' bad' : '') +
        (slot && slot.cells.indexOf(i) >= 0 ? ' word' : '') +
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
      b.className = 'btn' + (h ? ' used' : '') + (h && S.bad[h] ? ' bad' : '');
      b.innerHTML = '';
      b.appendChild(document.createTextNode(ch));
      if (h) { var by = document.createElement('span'); by.className = 'by'; by.textContent = h; b.appendChild(by); }
      b.setAttribute('aria-label', ch + (h ? ', now number ' + h + (S.bad[h] ? ', wrong' : '') : ''));
      b.disabled = S.solved;
    });
    guideEl.querySelectorAll('b').forEach(function (g) { g.className = holder(g.dataset.g) ? 'used' : ''; });
    renderHelper(help, slot);
    renderClues(mode, slot);
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === Codewords.dateKey());
    $('counts').textContent = 'Mistakes ' + S.mistakes + ' · Hints ' + S.hints;
    var off = S.solved || S.paused;
    $('undo').disabled = off || !S.history.length;
    ['clear', 'hint', 'check'].forEach(function (id) { $(id).disabled = off; });
    renderTime();
    renderPause();
  }
  // Clues: the selected word's clue (On tap), or the whole list (All clues).
  // A word's clue counts one hint the first time it is shown (On tap); All clues
  // counts one hint per puzzle, once.
  function pattern(sl) { return sl.cells.map(function (i) { return S.key[P.nums[i]] || '\u00b7'; }).join(''); }
  function countHint() { S.hints++; save(); $('counts').textContent = 'Mistakes ' + S.mistakes + ' \u00b7 Hints ' + S.hints; }
  function renderClues(mode, slot) {
    ['off', 'tap', 'all'].forEach(function (m) { $('clue-' + m).setAttribute('aria-pressed', String(mode === m)); });
    clueEl.hidden = mode !== 'tap' || S.solved;
    clueList.hidden = mode !== 'all';
    if (mode === 'tap' && !S.solved) {
      clueEl.textContent = '';
      if (!slot || !picked) { clueEl.textContent = 'Tap a word to see its clue.'; }
      else {
        var c = clueOf(slot), k = slotKey(slot);
        if (c && !S.seen[k] && !S.paused) { S.seen[k] = 1; countHint(); }
        var b = document.createElement('b');
        b.textContent = (slot.dir === 'a' ? 'Across' : 'Down') + ' (' + slot.cells.length + ')';
        clueEl.appendChild(b);
        clueEl.appendChild(document.createTextNode(' ' + (c || 'No clue for this word. Try the pattern helper.')));
      }
    }
    if (mode === 'all') {
      if (!S.allClues && !S.solved && !S.paused) { S.allClues = true; countHint(); }
      var html = '';
      ['a', 'd'].forEach(function (d) {
        html += '<h3>' + (d === 'a' ? 'Across' : 'Down') + '</h3><ol>';
        P.slots.forEach(function (sl, si) {
          if (sl.dir !== d) return;
          var on = slot === sl;
          html += '<li><button type="button" class="cl' + (on ? ' on' : '') + '" data-slot="' + si + '"' + (on ? ' aria-current="true"' : '') + '>' +
            '<span class="pt">' + pattern(sl) + '</span> <span class="tx">' + quote(clueOf(sl) || 'No clue') + '</span></button></li>';
        });
        html += '</ol>';
      });
      clueList.innerHTML = html;
    }
  }
  function quote(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // The helper line: the word's pattern, then up to 8 common words that fit it.
  function renderHelper(help, slot) {
    helperBtn.setAttribute('aria-pressed', String(helperOn()));
    helperEl.hidden = !help;
    if (!help) return;
    helperEl.textContent = '';
    if (!slot) { helperEl.textContent = 'Tap a word to see words that fit.'; return; }
    var nums = slot.cells.map(function (i) { return P.nums[i]; });
    var pat = document.createElement('span');
    pat.className = 'pat';
    pat.textContent = nums.map(function (n) { return S.key[n] || '_'; }).join('');
    pat.setAttribute('aria-label', (slot.dir === 'a' ? 'Across' : 'Down') + ' word, ' + nums.length + ' letters');
    helperEl.appendChild(pat);
    var f = Codewords.fits(nums, S.key, 8);
    if (!f.total) { helperEl.appendChild(document.createTextNode(' No common word fits. A letter may be wrong.')); return; }
    if (f.total === 1 && f.words[0] === pat.textContent) { helperEl.appendChild(document.createTextNode(' is a word.')); return; }
    helperEl.appendChild(document.createTextNode(' could be '));
    f.words.forEach(function (w) { var s = document.createElement('span'); s.className = 'fit'; s.textContent = w; helperEl.appendChild(s); });
    if (f.total > f.words.length) helperEl.appendChild(document.createTextNode(' and ' + (f.total - f.words.length) + ' more'));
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
  // Tapping the selected square again turns its word the other way (across / down).
  function selectSquare(i) {
    if (!canPlay() || !P.nums[i]) return;
    if (i === cur) {
      var s = curSlot();
      dir = s && s.dir === 'a' ? 'd' : 'a';
      if (curSlot() === s) dir = s ? s.dir : 'a';
    }
    cur = i; picked = true; render(); keepInView();
  }
  // A panned grid scrolls so the selected square stays on screen.
  function keepInView() {
    var b = sqs[cur];
    if (!b || panEl.scrollWidth <= panEl.clientWidth) return;
    var l = b.offsetLeft, r = l + b.offsetWidth;
    if (l < panEl.scrollLeft) panEl.scrollLeft = l - 8;
    else if (r > panEl.scrollLeft + panEl.clientWidth) panEl.scrollLeft = r - panEl.clientWidth + 8;
  }
  function selectNumber(n) {
    if (!canPlay()) return;
    var i = P.nums.indexOf(n);
    if (i >= 0) { cur = i; picked = false; render(); keepInView(); }   // a number pick shows no clue (no hint)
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
    if (ch) { cur = firstOpen(cur); picked = false; setTimeout(keepInView, 0); }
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
      say(w.length + (w.length === 1 ? ' letter is' : ' letters are') + ' wrong: ' + w.map(function (n) { return S.key[n]; }).join(', ') + ' (red). Mistakes +' + w.length + '.', 'bad');
      if (FX) sqs.forEach(function (b, k) { if (w.indexOf(P.nums[k]) >= 0) FX.pop(b.lastChild, 0.2); });
    }
    save(); render();
  }
  function hint() {
    if (!canPlay()) return;
    var n = Codewords.hint(P, S.key);
    if (!n) return;
    var ch = P.key[n], h = holder(ch);
    var cells = P.nums.filter(function (m) { return m === n; }).length;
    var words = P.slots.filter(function (s) { return s.cells.some(function (i) { return P.nums[i] === n; }); }).length;
    if (h && h !== n) { delete S.key[h]; delete S.bad[h]; }
    S.key[n] = ch; S.locked[n] = true; delete S.bad[n];
    S.hints++;
    S.history = [];
    var i = P.nums.indexOf(n);
    say(n + ' is ' + ch + ': ' + cells + (cells === 1 ? ' square' : ' squares') + ' in ' + words + (words === 1 ? ' word.' : ' words.'), 'on');
    if (Codewords.solved(P, S.key)) win(); else cur = firstOpen(i);
    save(); render();
    if (FX) sqs.forEach(function (b, k) { if (P.nums[k] === n) FX.pop(b.lastChild, 0.25); });
  }

  function bestTime() {
    if (!window.Stats) return 0;
    var b = Stats.summary('codewords').best[Codewords.LEVELS[S.level].stat];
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
    if (window.Stats) Stats.record('codewords', { result: 'win', timeMs: S.elapsed, level: Codewords.LEVELS[S.level].stat,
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
    var lv = Codewords.LEVELS[S.level];
    $('ov-text').textContent = 'You cracked ' + (S.daily ? "today's " : 'a ') + lv.label + ' ' + lv.note + ' Codewords.';
    $('ov-time').textContent = K.fmt(S.elapsed);
    $('ov-mis').textContent = String(S.mistakes);
    $('ov-hints').textContent = String(S.hints);
    $('ov-code').textContent = S.code;
    var b = bestTime();
    $('ov-best').textContent = b ? K.fmt(b) + ' ' + lv.label + (note || '') : '–';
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
    error: 'That is not a puzzle code. Use Q, a level 1-9 and a number, like Q8-0123.' });
  function confirmNew(t) {
    var level = codeLevel(t), lv = Codewords.LEVELS[level];
    if (!started() || window.confirm('Start a new ' + lv.label + ' ' + lv.note + ' puzzle? Your current game will be lost.')) { newGame(Codewords.randomCode(level)); return true; }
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
  levelSel.addEventListener('change', function () { if (!confirmNew(levelSel.value)) levelSel.value = String(tier()); });
  helperBtn.addEventListener('click', function () { if (S) { setHelper(!helperOn()); render(); } });
  ['off', 'tap', 'all'].forEach(function (m) {
    $('clue-' + m).addEventListener('click', function () { setPref('clue', m); if (S) render(); });
  });
  clueList.addEventListener('click', function (e) {
    var t = e.target.closest('[data-slot]');
    if (!t || !canPlay()) return;
    var sl = P.slots[+t.dataset.slot];
    cur = sl.cells.filter(function (i) { return !S.key[P.nums[i]]; })[0];
    if (cur == null) cur = sl.cells[0];
    dir = sl.dir; picked = true; render(); keepInView();
  });
  $('ov-new').addEventListener('click', function () { newGame(Codewords.randomCode(codeLevel(+levelSel.value))); });
  $('ov-close').addEventListener('click', function () { overlay.classList.remove('show'); });
  $('ov-share').addEventListener('click', function () {
    K.share('Codewords ' + S.code, 'I cracked Codewords ' + S.code + ' in ' + K.fmt(S.elapsed) + ' with ' + S.mistakes + ' mistakes and ' + S.hints + ' hints. Can you?', S.code);
  });
  $('share').addEventListener('click', function () { K.share('Codewords ' + S.code, 'Play Codewords ' + S.code + ' with me.', S.code); });
  $('daily').addEventListener('click', function () { var now = new Date(); playCode(Codewords.dailyCode(codeLevel(+levelSel.value), now), Codewords.dateKey(now)); });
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
        if (P.nums[rr * n + cc]) { cur = rr * n + cc; picked = true; if (dr) dir = 'd'; else dir = 'a'; render(); sqs[cur].focus(); keepInView(); break; }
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
    if (!playCode(linked.code, null) && !S) newGame(Codewords.randomCode(8));
  } else if (!S) {
    newGame(Codewords.randomCode(8));   // a new player starts on Easy (with clues)
  }
})();
