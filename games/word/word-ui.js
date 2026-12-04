// Word UI: grid, on-screen and physical keyboard, hard mode, codes (?p= links),
// daily word, share, saving after every key (so leaving never loses a game).
(function () {
  'use strict';
  var KEY = 'og.word.v1';
  var SET_KEY = 'og.word.settings';
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('board'), keysEl = $('keys'), codeEl = $('code'), triesEl = $('tries');
  var dailyTag = $('daily-tag'), hardBtn = $('hard'), statusEl = $('status'), live = $('live');
  var overlay = $('overlay');
  var codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err');
  var NAMES = { c: 'right place', p: 'in the word, wrong place', a: 'not in the word' };
  var DEL_IC = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9l-7 7 7 7h12z"/><path d="m18 9-6 6M12 9l6 6"/></svg>';

  var S = null;          // { code, index, daily, hard, rows: [{ word, score }], cur, done, won, recorded }
  var tiles = [], keyBtns = {}, toastTimer = 0;

  // ---- build DOM ----
  for (var r = 0; r < Word.TRIES; r++) {
    var row = document.createElement('div');
    row.className = 'row';
    row.setAttribute('role', 'row');
    var rt = [];
    for (var c = 0; c < 5; c++) {
      var t = document.createElement('div');
      t.className = 'tile';
      t.setAttribute('role', 'gridcell');
      row.appendChild(t);
      rt.push(t);
    }
    boardEl.appendChild(row);
    tiles.push(rt);
  }
  ['qwertyuiop', 'asdfghjkl', '>zxcvbnm<'].forEach(function (line) {
    var kr = document.createElement('div');
    kr.className = 'krow';
    line.split('').forEach(function (ch) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn key';
      if (ch === '>') { b.className += ' wide'; b.dataset.k = 'Enter'; b.innerHTML = 'Enter'; b.setAttribute('aria-label', 'Enter guess'); }
      else if (ch === '<') { b.className += ' wide'; b.dataset.k = 'Backspace'; b.innerHTML = DEL_IC; b.setAttribute('aria-label', 'Delete letter'); }
      else { b.dataset.k = ch; b.textContent = ch; keyBtns[ch] = b; }
      kr.appendChild(b);
    });
    keysEl.appendChild(kr);
  });

  // ---- storage ----
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      var c = s && Word.parseCode(s.code);
      if (c && !c.missing && Array.isArray(s.rows) && s.rows.length <= Word.TRIES) {
        s.index = c.index;
        s.cur = /^[a-z]{0,5}$/.test(s.cur || '') ? (s.cur || '') : '';
        // Recompute scores from the words: never trust saved colours.
        s.rows = s.rows.filter(function (x) { return x && /^[a-z]{5}$/.test(x.word); })
          .map(function (x) { return { word: x.word, score: Word.score(x.word, Word.answer(c.index)) }; });
        return s;
      }
    } catch (e) { /* corrupt save: start fresh */ }
    return null;
  }
  function hardSetting() { try { return !!JSON.parse(localStorage.getItem(SET_KEY)).hard; } catch (e) { return false; } }
  function saveHard(v) { try { localStorage.setItem(SET_KEY, JSON.stringify({ hard: v })); } catch (e) { /* ignore */ } }

  // ---- game flow ----
  function inProgress() { return S && !S.done && S.rows.length > 0; }

  function newGame(index, daily) {
    // A word left unfinished counts as a loss, so a streak cannot be kept by skipping.
    if (inProgress() && !S.recorded) { S.recorded = true; Stats.record('word', { result: 'loss', level: S.hard ? 'hard' : 'normal' }); }
    S = { code: Word.code(index), index: index, daily: daily || null, hard: hardSetting(), rows: [], cur: '', done: false, won: false, recorded: false };
    hideOverlay();
    save();
    render();
  }

  function playCode(code, daily) {
    var c = Word.parseCode(code);
    if (!c) return false;
    if (c.missing) { toast('Word ' + c.code + ' is not in this version of the app. Update the app, then try again.'); return false; }
    if (S && S.code === c.code) {  // already playing it: keep progress
      if (daily && !S.daily) { S.daily = daily; save(); render(); }
      if (S.done) showResult();
      return true;
    }
    if (inProgress() && !window.confirm('Play word ' + c.code + '? Your current word will count as lost.')) return false;
    newGame(c.index, daily);
    return true;
  }

  function type(k) {
    if (!S || S.done || overlay.classList.contains('show') || codeOv.classList.contains('show')) return;
    if (k === 'Enter') return submit();
    if (k === 'Backspace') { S.cur = S.cur.slice(0, -1); }
    else if (/^[a-z]$/.test(k) && S.cur.length < 5) { S.cur += k; }
    else return;
    boardEl.children[S.rows.length].classList.remove('bad');
    save();
    render();
  }

  function submit() {
    var w = S.cur, rowEl = boardEl.children[S.rows.length];
    if (w.length < 5) { bad(rowEl, 'Not enough letters'); return; }
    if (!Word.isValid(w)) { bad(rowEl, 'Not in the word list'); return; }
    if (S.hard) {
      var err = Word.hardError(w, S.rows);
      if (err) { bad(rowEl, err); return; }
    }
    var sc = Word.score(w, Word.answer(S.index));
    S.rows.push({ word: w, score: sc });
    S.cur = '';
    live.textContent = w.toUpperCase() + ': ' + sc.split('').map(function (x, i) { return w[i].toUpperCase() + ' ' + NAMES[x]; }).join(', ');
    if (sc === 'ccccc') { S.done = true; S.won = true; }
    else if (S.rows.length === Word.TRIES) { S.done = true; }
    if (S.done && !S.recorded) {
      S.recorded = true;
      Stats.record('word', S.won ? { result: 'win', level: S.hard ? 'hard' : 'normal', extra: { guesses: S.rows.length },
          daily: !!S.daily && S.daily === Word.dateKey(new Date()) }
        : { result: 'loss', level: S.hard ? 'hard' : 'normal' });
    }
    save();
    render();
    // Effects only: tiles turn over one by one; a win makes the row hop. The result waits for it.
    var FX = window.FX, fx = FX && FX.on(), row = tiles[S.rows.length - 1];
    if (fx) row.forEach(function (t, c) { FX.flip(t, c * 90); });
    if (fx && S.won) setTimeout(function () { FX.bounce(row); FX.vibrate(20); }, 5 * 90 + 200);
    if (S.done) setTimeout(showResult, fx ? (S.won ? 1150 : 750) : 250);
  }

  function bad(rowEl, msg) {
    rowEl.classList.add('bad');
    toast(msg);
  }

  // ---- rendering ----
  function render() {
    codeEl.textContent = S.code;
    dailyTag.hidden = !S.daily;
    triesEl.textContent = S.rows.length + '/' + Word.TRIES;
    // Mid-game the button shows this game's mode; otherwise the saved choice for the next one.
    hardBtn.setAttribute('aria-pressed', (S.rows.length && !S.done ? S.hard : hardSetting()) ? 'true' : 'false');
    var best = {};
    for (var r = 0; r < Word.TRIES; r++) {
      var row = S.rows[r], word = row ? row.word : (r === S.rows.length ? S.cur : '');
      for (var c = 0; c < 5; c++) {
        var t = tiles[r][c], ch = word[c] || '', st = row ? row.score[c] : '';
        t.textContent = ch;
        t.className = 'tile' + (ch ? ' filled' : '') + (st ? ' ' + st : '');
        t.setAttribute('aria-label', ch ? ch.toUpperCase() + (st ? ', ' + NAMES[st] : '') : 'empty');
        // Best hint per key: right place beats in the word beats not in it.
        if (st) {
          var rank = { c: 3, p: 2, a: 1 }[st];
          if (!best[ch] || rank > best[ch].r) best[ch] = { r: rank, s: st };
        }
      }
    }
    for (var k in keyBtns) {
      var b = best[k];
      keyBtns[k].className = 'btn key' + (b ? ' ' + b.s : '');
      keyBtns[k].setAttribute('aria-label', k.toUpperCase() + (b ? ', ' + NAMES[b.s] : ''));
    }
  }

  function showResult() {
    $('ov-title').textContent = S.won ? 'Solved' : 'Not this time';
    $('ov-text').textContent = S.won
      ? 'In ' + S.rows.length + ' of ' + Word.TRIES + (S.rows.length === 1 ? ' try.' : ' tries.')
      : 'The word was ' + Word.answer(S.index).toUpperCase() + '.';
    var streak = S.won && window.Stats ? Stats.summary('word').streak : 0, stEl = $('ov-streak');
    stEl.hidden = !streak;
    $('ov-streak-n').textContent = streak === 1 ? 'Streak started' : streak + '-day streak';
    overlay.classList.add('show');
    if (streak && window.FX) FX.pulse(stEl.querySelector('.flame'), 2);
    $('ov-share').focus();
  }
  function hideOverlay() { overlay.classList.remove('show'); }

  function toast(msg) {
    statusEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { statusEl.textContent = ''; }, 3000);
  }

  // navigator.share when there is one (phones), else copy to the clipboard.
  // Finished: the emoji grid, never the letters. Not finished: just the code.
  function share() {
    if (!S) return;
    var url = new URL('./?p=' + S.code, location.href).href;
    var text = S.done ? Word.shareText(S) : 'Play Word ' + S.code + ' with me.';
    if (navigator.share) {
      navigator.share({ title: 'Word ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ });
      return;
    }
    var all = text + '\n' + url;
    var shown = function () { toast('Code ' + S.code + ' \u00b7 ' + url); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(all).then(function () { toast('Copied to share'); }, shown);
    } else {
      shown();
    }
  }

  // Enter word #: same pattern as Sudoku's Enter puzzle #. Works offline (no network).
  function openCodeDialog() {
    codeInput.value = '';
    codeErr.textContent = '';
    codeInput.removeAttribute('aria-invalid');
    codeOv.classList.add('show');
    codeInput.focus();
  }
  function closeCodeDialog() { codeOv.classList.remove('show'); $('enter').focus(); }

  // ---- events ----
  keysEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]');
    if (b) type(b.dataset.k);
  });
  document.addEventListener('keydown', function (e) {
    if (codeOv.classList.contains('show')) {
      if (e.key === 'Escape') { closeCodeDialog(); e.preventDefault(); }
      return;  // typing goes to the code box, not the board
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (overlay.classList.contains('show')) {
      if (e.key === 'Escape') { hideOverlay(); e.preventDefault(); }
      return;
    }
    var tag = e.target.tagName;
    // Enter on a focused button is that button's click, not a guess.
    if (e.key === 'Enter' && tag === 'BUTTON' && !e.target.dataset.k) return;
    var k = e.key === 'Enter' || e.key === 'Backspace' ? e.key : e.key.length === 1 ? e.key.toLowerCase() : '';
    if (k === 'Enter' || k === 'Backspace' || /^[a-z]$/.test(k)) {
      e.preventDefault();
      // Typing moves focus off any button, so the next Enter is a guess, not a click.
      if (tag === 'BUTTON') e.target.blur();
      type(k);
    }
  });
  hardBtn.addEventListener('click', function () {
    if (S.rows.length && !S.done) { toast('Hard mode can change before the first guess.'); return; }
    var v = !hardSetting();
    saveHard(v);
    if (!S.rows.length) { S.hard = v; save(); }
    render();
    toast(v ? 'Hard mode on: every hint must be used.' : 'Hard mode off.');
  });
  $('new').addEventListener('click', function () {
    if (inProgress() && !window.confirm('Start a new word? This one will count as lost.')) return;
    newGame(Word.randomIndex());
  });
  $('daily').addEventListener('click', function () {
    var d = Word.daily(new Date());
    playCode(d.code, d.date);
  });
  $('share').addEventListener('click', share);
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = Word.parseCode(codeInput.value);
    if (!c || c.missing) {
      codeErr.textContent = c ? 'Word ' + c.code + ' is not in this version of the app. Update the app, then try again.'
        : 'That is not a word code. Type a number from 0 to ' + (Word.COUNT - 1) + ', like W-123 or 123.';
      codeInput.setAttribute('aria-invalid', 'true');
      codeInput.focus();
      return;
    }
    codeOv.classList.remove('show');
    playCode(c.code, null);
  });
  $('ov-share').addEventListener('click', share);
  $('ov-new').addEventListener('click', function () { newGame(Word.randomIndex()); });
  $('ov-close').addEventListener('click', hideOverlay);
  // Leaving mid-row (tab switch, screen off): the typed letters are already saved.
  window.addEventListener('pagehide', function () { if (S) save(); });
  document.addEventListener('og:exit', function () { if (S) save(); });

  // ---- start ----
  // ./?p=W-123 opens that word (the service worker ignores the query, so it works offline).
  S = load();
  if (S) render();
  var linked = new URLSearchParams(location.search).get('p');
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked, null) && !S) newGame(Word.randomIndex());
  } else if (!S) {
    var d = Word.daily(new Date());
    newGame(d.index, d.date);  // first visit: today's word
  }
  if (S.done) showResult();
})();
