// Suit Sort UI: the board (cards placed in piles), tap to move, drag, undo, restart,
// codes (enter, share, ?p= links), daily, timer, pause, save, stats.
(function () {
  'use strict';
  var SS = window.SuitSort;
  var KEY = 'og.suitsort.v1';
  var FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('board'), colsEl = $('cols'), statusEl = $('status'), countsEl = $('counts'), hintEl = $('hint-text');
  var timerEl = $('timer'), overlay = $('overlay'), codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
  var undoBtn = $('undo'), restartBtn = $('restart');
  var mainEl = document.querySelector('.suitsort');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var INTRO = 'Tap a card to move it, or drag it.';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var S = null;   // saved state: { code, tries, daily, moves, elapsed, paused, won }
  var D = null;   // the deal for S.code (SuitSort.fromCode), never saved
  var R = null;   // the board now (SuitSort.replay)
  var cardEls = [], pileEls = [];
  var runningSince = 0, lastSaved = 0, toastTimer = 0;

  // ---- the 52 cards and the 16 piles, made once ----
  for (var i = 0; i < 8; i++) {
    var col = document.createElement('div');
    col.className = 'col'; col.dataset.pile = i;
    col.setAttribute('aria-label', 'Column ' + (i + 1));
    colsEl.appendChild(col);
    pileEls[i] = col;
  }
  boardEl.querySelectorAll('.slot').forEach(function (s) { pileEls[+s.dataset.pile] = s; });
  for (var c = 0; c < 52; c++) {
    var el = document.createElement('div'), r = SS.rank(c), su = SS.suit(c);
    el.className = 'pc' + (SS.red(c) ? ' red' : '') + (r > 10 ? ' face' : '');
    el.dataset.c = c;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', SS.name(c));
    el.innerHTML = '<span class="rk">' + SS.RANKS[r] + '</span><svg class="su" aria-hidden="true"><use href="#su' + su + '"/></svg>' +
      '<svg class="big" aria-hidden="true"><use href="#su' + su + '"/></svg>';
    cardEls.push(el);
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
      var d = s && SS.fromCode(s.code, s.tries);
      if (!d || !Array.isArray(s.moves)) return null;
      var r = SS.replay(d, s.moves);
      s.moves = s.moves.slice(0, r.ok);   // drop anything that does not replay
      s.tries = d.tries;
      s.elapsed = +s.elapsed || 0;
      s.won = !!s.won && r.won;
      s.paused = !s.won;   // reopening mid-game always starts paused
      D = d;
      return s;
    } catch (e) { return null; }
  }
  function started() { return S && !S.won && (S.moves.length > 0 || S.elapsed >= 1000); }

  function newGame(code, daily) {
    var d = SS.fromCode(code);
    if (!d) return;
    stopClock();
    if (started() && window.Stats) Stats.record('suitsort', { result: 'loss' });
    hideOverlay();
    D = d;
    S = { code: d.code, tries: d.tries, daily: daily || null, moves: [], elapsed: 0, paused: false, won: false };
    refresh();
    save();
    render(null);
    startClock();
  }
  function newRandom() { newGame(SS.randomCode()); }
  function refresh() { R = SS.replay(D, S.moves); }

  // ---- timer ----
  function syncClock() {
    if (!S || !runningSince) return;
    var now = Date.now();
    S.elapsed += now - runningSince;
    runningSince = now;
  }
  function startClock() {
    if (S && !S.won && !S.paused && !runningSince && document.visibilityState !== 'hidden') runningSince = Date.now();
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
  function homeCount() { var h = R.board.home; return h[0] + h[1] + h[2] + h[3]; }
  // Card size from the column width; each column squeezes its cards so long ones still fit.
  function sizes() {
    var cw = pileEls[0].getBoundingClientRect().width || 40;
    boardEl.style.setProperty('--cw', cw.toFixed(1) + 'px');
    var ch = cw * 1.4, off = Math.max(15, cw * 0.48);
    var room = Math.max(ch * 4, (window.innerHeight || 700) * 0.56) - ch;
    return { ch: ch, off: off, room: room };
  }
  // anim: the move just made ([from, to, n]) and the cards that went home after it; null for none.
  function render(anim) {
    var before = null;
    if (anim && !REDUCED) {
      before = {};
      cardEls.forEach(function (e, c) { if (e.parentNode) before[c] = e.getBoundingClientRect(); });
    }
    var b = R.board, z = sizes(), lock = S.won || S.paused;
    // Put each pile's cards in it, in order (bottom first), only where something changed.
    var fill = function (pile, list) {
      var el = pileEls[pile], kids = el.querySelectorAll('.pc'), same = kids.length === list.length;
      for (var q = 0; same && q < list.length; q++) same = kids[q] === cardEls[list[q]];
      if (!same) list.forEach(function (c) { el.appendChild(cardEls[c]); });
    };
    var place = function (c, pile, k, top, isTop, movable) {
      var e = cardEls[c];
      e.dataset.p = pile; e.dataset.k = k;
      e.style.top = top + 'px';
      e.style.zIndex = k + 1;
      e.tabIndex = isTop && !lock ? 0 : -1;
      e.setAttribute('aria-disabled', String(!movable || lock));
    };
    var homes = [0, 1, 2, 3].map(function (s) { var l = []; for (var r = 1; r <= b.home[s]; r++) l.push(s * 13 + r - 1); return l; });
    for (var f = 0; f < 8; f++) fill(f, b.cols[f]);
    for (f = 0; f < 4; f++) fill(SS.CELL + f, b.cells[f] == null ? [] : [b.cells[f]]);
    for (f = 0; f < 4; f++) fill(SS.HOME + f, homes[f]);
    for (var i = 0; i < 8; i++) {
      var col = b.cols[i], n = col.length, run = SS.runLen(col);
      var off = n > 1 ? Math.min(z.off, Math.max(9, z.room / (n - 1))) : z.off;
      for (var k = 0; k < n; k++) place(col[k], i, k, k * off, k === n - 1, k >= n - run);
      pileEls[i].style.height = (n ? (n - 1) * off + z.ch : z.ch) + 'px';
      pileEls[i].setAttribute('aria-label', 'Column ' + (i + 1) + (n ? ', top card ' + SS.name(col[n - 1]) : ', empty'));
    }
    for (var j = 0; j < 4; j++) {
      var cc = b.cells[j];
      if (cc != null) place(cc, SS.CELL + j, 0, 0, true, true);
      pileEls[SS.CELL + j].setAttribute('aria-label', 'Spare cell ' + (j + 1) + (cc != null ? ', ' + SS.name(cc) : ', empty'));
    }
    for (var s = 0; s < 4; s++) {
      homes[s].forEach(function (hc, x) { place(hc, SS.HOME + s, x, 0, false, false); });
      pileEls[SS.HOME + s].setAttribute('aria-label', 'Home for ' + SS.SUITS[s] + ', ' + (b.home[s] ? 'up to ' + SS.RANKS[b.home[s]] : 'empty'));
    }
    countsEl.textContent = 'Moves ' + S.moves.length + ' \u00b7 Home ' + homeCount();
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === SS.dateKey());
    undoBtn.disabled = lock || !S.moves.length;
    restartBtn.disabled = lock || !S.moves.length;
    renderTime();
    renderPause();
    if (before) flip(before, anim);
  }
  // Slide moved cards from where they were. Cards that went home by themselves follow one by one.
  function flip(before, anim) {
    var autoCards = [];
    // The cards that went home, in order: replay them on a copy of the board before the auto moves.
    if (anim.auto && anim.auto.length) {
      var b = SS.replay(D, S.moves.slice(0, -1)).board, mv = S.moves[S.moves.length - 1];
      SS.apply(b, mv[0], mv[1], mv[2] || 1);
      anim.auto.forEach(function (m) {
        var src = SS.cardsAt(b, m[0]);
        autoCards.push(src[src.length - 1]);
        SS.apply(b, m[0], m[1], 1);
      });
    }
    cardEls.forEach(function (e, c) {
      var a = before[c];
      if (!a || !e.animate) return;
      var now = e.getBoundingClientRect(), dx = a.left - now.left, dy = a.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      var at = autoCards.indexOf(c), delay = at >= 0 ? 120 + at * 70 : 0;
      e.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }],
        { duration: at >= 0 ? 180 : 140, delay: delay, easing: 'ease-out', fill: 'backwards' });
    });
  }

  function renderPause() {
    var p = !!S.paused;
    pauseOv.hidden = !p;
    mainEl.classList.toggle('paused', p);
    boardEl.inert = p;
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = p ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = S.won;
    if (p) {
      $('pz-code').textContent = S.code;
      $('pz-time').textContent = fmt(S.elapsed);
    }
  }

  // ---- play ----
  function canPlay() { return S && !S.won && !S.paused; }
  function doMove(m) {
    S.moves.push(m);
    refresh();
    var auto = R.auto[R.auto.length - 1] || [];
    if (R.won) win();
    save();
    render({ mv: m, auto: auto });
    if (!S.won) {
      if (SS.stuck(R.board)) hintEl.textContent = 'No moves left. Undo, or Restart this deal.';
      else hintEl.textContent = INTRO;
    }
  }
  function nudge(e) {
    if (!e) return;
    e.classList.remove('nudge');
    void e.offsetWidth;
    e.classList.add('nudge');
  }
  // Why a tapped card cannot move, in plain words.
  function noMoveText(p, k) {
    var b = R.board, src = SS.cardsAt(b, p), n = src.length - k, c = src[k];
    if (p < SS.CELL && n > SS.runLen(src)) return 'Only the cards on top can move: ' + SS.name(c) + ' is under cards out of order.';
    if (n > 1) {
      for (var t = 0; t < 8; t++) {
        if (t !== p && SS.check(b, p, t, n) === 'many') return 'You can move ' + SS.maxRun(b, t) + ' cards at once now. Free a cell or a column to move ' + n + '.';
      }
    }
    return 'No place for the ' + SS.name(c) + ' yet.';
  }
  function tapCard(c) {
    if (!canPlay()) return;
    var e = cardEls[c], p = +e.dataset.p, k = +e.dataset.k;
    if (p >= SS.HOME) return;
    startClock();
    var m = SS.bestMove(R.board, p, k);
    if (!m) { toast(noMoveText(p, k)); nudge(e); return; }
    doMove(m);
  }
  function undo() {
    if (!canPlay() || !S.moves.length) return;
    S.moves.pop();
    refresh();
    save();
    render({ auto: [] });
    hintEl.textContent = INTRO;
  }
  function restart() {
    if (!canPlay() || !S.moves.length) return;
    if (!window.confirm('Start this deal again from the first card?')) return;
    S.moves = [];
    refresh();
    save();
    render({ auto: [] });
    hintEl.textContent = INTRO;
    toast('Back to the start of ' + S.code + '.');
  }

  function win() {
    stopClock();
    S.won = true;
    var prev = bestTime();
    if (window.Stats) Stats.record('suitsort', { result: 'win', timeMs: S.elapsed, daily: !!S.daily && S.daily === SS.dateKey(),
      extra: { moves: S.moves.length } });
    hintEl.textContent = 'All four suits are home!';
    setTimeout(function () { showResult(prev && S.elapsed < prev ? ' (new best!)' : ''); }, REDUCED ? 0 : 900);
    if (FX) { setTimeout(function () { FX.confetti(); FX.vibrate(30); }, REDUCED ? 0 : 700); }
  }
  function bestTime() {
    if (!window.Stats) return 0;
    var b = Stats.summary('suitsort').best.all;
    return b && b.timeMs || 0;
  }
  function showResult(note) {
    $('ov-text').textContent = 'You sorted ' + (S.daily && S.daily === SS.dateKey() ? "today's deal" : 'deal ' + S.code) + '.';
    $('ov-time').textContent = fmt(S.elapsed);
    $('ov-moves').textContent = String(S.moves.length);
    $('ov-code').textContent = S.code;
    var b = bestTime();
    $('ov-best').textContent = b ? fmt(b) + (note || '') : '\u2013';
    overlay.classList.add('show');
    $('ov-new').focus();
  }
  function hideOverlay() { overlay.classList.remove('show'); }

  // ---- drag ----
  // Press a card: a drag starts once the finger moves 6 px; let go over a pile to move there.
  // No drag: it was a tap. The run from the pressed card up moves with it.
  var drag = null;
  boardEl.addEventListener('pointerdown', function (e) {
    var el = e.target.closest('.pc');
    if (!el || !canPlay() || e.button > 0) return;
    var p = +el.dataset.p, k = +el.dataset.k;
    if (p >= SS.HOME) return;
    var src = SS.cardsAt(R.board, p);
    drag = { c: +el.dataset.c, p: p, k: k, x: e.clientX, y: e.clientY, on: false, id: e.pointerId,
      els: src.slice(k).map(function (x) { return cardEls[x]; }), ok: p >= SS.CELL || src.length - k <= SS.runLen(src), over: null };
    try { el.setPointerCapture(e.pointerId); } catch (er) { /* old browsers */ }
  });
  boardEl.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (dx * dx + dy * dy < 36 || !drag.ok) return;
      drag.on = true;
      startClock();
      drag.els.forEach(function (x) { x.classList.add('drag'); });
    }
    drag.els.forEach(function (x) { x.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; });
    var t = pileAt(e.clientX, e.clientY);
    if (t !== drag.over) {
      if (drag.over != null) pileEls[drag.over].classList.remove('drop-ok');
      drag.over = t != null && !SS.check(R.board, drag.p, t, drag.els.length) ? t : null;
      if (drag.over != null) pileEls[drag.over].classList.add('drop-ok');
    }
    e.preventDefault();
  });
  function pileAt(x, y) {
    var hit = document.elementFromPoint(x, y), pile = hit && hit.closest('[data-pile]');
    if (pile && boardEl.contains(pile)) return +pile.dataset.pile;
    // Below a short column still counts as that column.
    for (var i = 0; i < 8; i++) {
      var r = pileEls[i].getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top) return i;
    }
    return null;
  }
  function endDrag(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (d.over != null) pileEls[d.over].classList.remove('drop-ok');
    if (!d.on) { if (!cancel) tapCard(d.c); return; }
    var t = cancel ? null : pileAt(e.clientX, e.clientY);
    var before = {};
    d.els.forEach(function (x) { before[+x.dataset.c] = x.getBoundingClientRect(); x.classList.remove('drag'); x.style.transform = ''; });
    var why = t == null ? 'pick' : SS.check(R.board, d.p, t, d.els.length);
    if (t != null && !why) { doMove([d.p, t, d.els.length]); return; }
    if (t != null && t !== d.p) {
      toast(why === 'many' ? 'You can move ' + SS.maxRun(R.board, t) + ' cards at once now. Free a cell or a column for more.'
        : why === 'fit' ? 'A card goes on one a rank higher, of the other colour.'
        : why === 'home' ? 'Home takes one suit, in order from A.'
        : why === 'full' ? 'That cell is full.' : why === 'one' ? 'A cell holds one card.' : 'That card cannot go there.');
    }
    // Slide back.
    if (!REDUCED) d.els.forEach(function (x) {
      var a = before[+x.dataset.c], now = x.getBoundingClientRect();
      if (a && x.animate) x.animate([{ transform: 'translate(' + (a.left - now.left) + 'px,' + (a.top - now.top) + 'px)' }, { transform: 'none' }], { duration: 140, easing: 'ease-out' });
    });
  }
  boardEl.addEventListener('pointerup', function (e) { endDrag(e, false); });
  boardEl.addEventListener('pointercancel', function (e) { endDrag(e, true); });
  boardEl.addEventListener('keydown', function (e) {
    var el = e.target.closest && e.target.closest('.pc');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tapCard(+el.dataset.c); focusAfter(); }
  });
  // After a key move, keep focus on the board: the first card that can be tabbed to.
  function focusAfter() {
    if (document.activeElement && document.activeElement.tabIndex === 0) return;
    var t = boardEl.querySelector('.pc[tabindex="0"]');
    if (t) t.focus();
  }

  // ---- pause ----
  function pause() {
    if (!S || S.won || S.paused) return;
    stopClock();
    S.paused = true;
    save(); render(null);
    liveEl.textContent = 'Paused at ' + fmt(S.elapsed) + '.';
    resumeBtn.focus();
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false;
    save(); render(null);
    startClock();
    liveEl.textContent = 'Resumed.';
  }

  // ---- codes, share ----
  function playCode(code, daily) {
    var c = SS.parseCode(code);
    if (!c) return false;
    if (S && S.code === c.code) {
      hideOverlay();
      if (daily) { S.daily = daily; save(); render(null); }
      if (S.won) showResult('');
      return true;
    }
    if (started() && !window.confirm('Play deal ' + c.code + '? Your current game will be lost.')) return false;
    newGame(c.code, daily);
    return true;
  }
  function confirmNew() {
    if (!started() || window.confirm('Start a new deal? Your current game will be lost.')) { newRandom(); return true; }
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
      navigator.share({ title: 'Suit Sort ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ });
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
  undoBtn.addEventListener('click', undo);
  restartBtn.addEventListener('click', restart);
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  $('new').addEventListener('click', confirmNew);
  $('ov-new').addEventListener('click', newRandom);
  $('ov-close').addEventListener('click', hideOverlay);
  $('ov-share').addEventListener('click', function () {
    share('I sorted Suit Sort deal ' + S.code + ' in ' + S.moves.length + ' moves, ' + fmt(S.elapsed) + '. Can you?');
  });
  $('share').addEventListener('click', function () { share('Play Suit Sort deal ' + S.code + ' with me.'); });
  $('daily').addEventListener('click', function () {
    var now = new Date();
    playCode(SS.dailyCode(now), SS.dateKey(now));
  });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = SS.parseCode(codeInput.value);
    if (!c) {
      codeErr.textContent = 'That is not a deal code. Use a number, like S-01234 or 1234.';
      codeInput.setAttribute('aria-invalid', 'true');
      codeInput.focus();
      return;
    }
    closeCodeDialog();
    playCode(c.code, null);
  });
  var resizeTimer = 0;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { if (S) render(null); }, 100); });

  document.addEventListener('keydown', function (e) {
    if (!S) return;
    if (codeOv.classList.contains('show')) { if (e.key === 'Escape') closeCodeDialog(); return; }
    if (e.target.tagName === 'INPUT') return;
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') hideOverlay(); return; }
    if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) { undo(); e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, handled = true;
    if (S.paused) {
      if (k === 'p' || k === 'P' || k === 'Escape') { resume(); e.preventDefault(); }
      return;
    }
    if (k === 'p' || k === 'P') pause();
    else if (k === 'u' || k === 'U') undo();
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  // ./?p=S-01234 opens that deal (works offline: the service worker ignores the query).
  S = load();
  var linked = SS.parseCode(new URLSearchParams(location.search).get('p'));
  if (S) {
    refresh();
    if (S.paused) save();
    render(null);
    if (S.won) hintEl.textContent = 'All four suits are home!';
  }
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked.code, null) && !S) newRandom();
  } else if (!S) {
    newRandom();
  }
})();
