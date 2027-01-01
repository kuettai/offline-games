// Klondike UI: the board (cards placed in piles), tap to move, drag, the stock, undo, hint, restart,
// Draw 1 / Draw 3, codes (enter, share, ?p= links), daily, timer, pause, save, stats.
(function () {
  'use strict';
  var KL = window.Klondike;
  var KEY = 'og.klondike.v1', DRAW_KEY = 'og.klondike.draw';
  var FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('board'), colsEl = $('cols'), statusEl = $('status'), countsEl = $('counts'), hintEl = $('hint-text');
  var timerEl = $('timer'), overlay = $('overlay'), codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
  var undoBtn = $('undo'), restartBtn = $('restart'), hintBtn = $('hint'), drawBtn = $('draw');
  var mainEl = document.querySelector('.klondike');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var INTRO = 'Tap a card to move it, or drag it. Tap the stock to turn cards.';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STOCK = KL.STOCK, WASTE = KL.WASTE, HOME = KL.HOME;

  var S = null;   // saved state: { code, tries, draw, daily, moves, elapsed, paused, won }
  var D = null;   // the deal for S.code (Klondike.fromCode), never saved
  var R = null;   // the board now (Klondike.replay)
  var cardEls = [], pileEls = [], wasUp = {};
  var runningSince = 0, lastSaved = 0, toastTimer = 0, litTimer = 0;

  // ---- the 52 cards and the 13 piles, made once ----
  for (var i = 0; i < 7; i++) {
    var col = document.createElement('div');
    col.className = 'col'; col.dataset.pile = i;
    col.setAttribute('aria-label', 'Column ' + (i + 1));
    colsEl.appendChild(col);
    pileEls[i] = col;
  }
  boardEl.querySelectorAll('.slot').forEach(function (s) { pileEls[+s.dataset.pile] = s; });
  for (var c = 0; c < 52; c++) {
    var el = document.createElement('div'), r = KL.rank(c), su = KL.suit(c);
    el.className = 'pc' + (KL.red(c) ? ' red' : '') + (r > 10 ? ' face' : '');
    el.dataset.c = c;
    el.setAttribute('role', 'button');
    el.innerHTML = '<span class="rk">' + KL.RANKS[r] + '</span><svg class="su" aria-hidden="true"><use href="#su' + su + '"/></svg>' +
      '<svg class="big" aria-hidden="true"><use href="#su' + su + '"/></svg>';
    cardEls.push(el);
  }

  // ---- state ----
  function prefDraw() { try { return localStorage.getItem(DRAW_KEY) === '3' ? 3 : 1; } catch (e) { return 1; } }
  function setPrefDraw(n) { try { localStorage.setItem(DRAW_KEY, String(n)); } catch (e) { /* blocked */ } }
  function save() {
    syncClock();
    lastSaved = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      var d = s && KL.fromCode(s.code, s.tries);
      if (!d || !Array.isArray(s.moves)) return null;
      s.draw = s.draw === 3 ? 3 : 1;
      var r = KL.replay(d, s.moves, s.draw);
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
  function level() { return S.draw === 3 ? 'd3' : 'd1'; }

  function newGame(code, daily) {
    var d = KL.fromCode(code);
    if (!d) return;
    stopClock();
    if (started() && window.Stats) Stats.record('klondike', { result: 'loss', level: level() });
    hideOverlay();
    D = d;
    S = { code: d.code, tries: d.tries, draw: prefDraw(), daily: daily || null, moves: [], elapsed: 0, paused: false, won: false };
    refresh();
    save();
    render({ deal: true });
    hintEl.textContent = INTRO;
    startClock();
  }
  function newRandom() { newGame(KL.randomCode()); }
  function refresh() { R = KL.replay(D, S.moves, S.draw); }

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
  // Skins L1: the Looks sheet (js/look-row.js 'oglooks') stops the clock while it is open.
  window.addEventListener('oglooks', function (e) { if (e.detail && e.detail.open) { stopClock(); if (S) save(); } else startClock(); });
  document.addEventListener('og:exit', function () { stopClock(); if (S) save(); });

  // ---- drawing ----
  // Card size from the column width; each column squeezes its cards so long ones still fit.
  function sizes() {
    var cw = pileEls[0].getBoundingClientRect().width || 48;
    boardEl.style.setProperty('--cw', cw.toFixed(1) + 'px');
    var ch = cw * 1.4, off = Math.max(16, cw * 0.46), offDown = Math.max(6, cw * 0.16);
    var room = Math.max(ch * 4, (window.innerHeight || 700) * 0.5) - ch;
    return { cw: cw, ch: ch, off: off, offDown: offDown, room: room };
  }
  function clearLit() {
    clearTimeout(litTimer);
    boardEl.querySelectorAll('.lit').forEach(function (e) { e.classList.remove('lit'); });
  }
  // anim: { deal } for a new deal, { mv, auto } for a move; null for none.
  function render(anim) {
    clearLit();
    var before = null;
    if (anim && !REDUCED) {
      before = {};
      cardEls.forEach(function (e, c) { if (e.parentNode) before[c] = e.getBoundingClientRect(); });
    }
    var b = R.board, z = sizes(), lock = S.won || S.paused;
    var fill = function (pile, list) {
      var e = pileEls[pile], kids = e.querySelectorAll('.pc'), same = kids.length === list.length;
      for (var q = 0; same && q < list.length; q++) same = kids[q] === cardEls[list[q]];
      if (!same) list.forEach(function (x) { e.appendChild(cardEls[x]); });
    };
    var flips = [];
    var place = function (x, pile, k, top, left, up, isTop) {
      var e = cardEls[x];
      e.dataset.p = pile; e.dataset.k = k;
      e.style.top = top + 'px';
      e.style.left = left ? left + 'px' : '';
      e.style.zIndex = k + 1;
      e.classList.toggle('back', !up);
      if (up && wasUp[x] === false) flips.push(e);
      wasUp[x] = up;
      e.tabIndex = up && isTop && !lock ? 0 : -1;
      e.setAttribute('aria-label', up ? KL.name(x) : 'Face-down card');
      e.setAttribute('aria-disabled', String(!up || lock));
    };
    var homes = [0, 1, 2, 3].map(function (s) { var l = []; for (var q = 1; q <= b.home[s]; q++) l.push(s * 13 + q - 1); return l; });
    for (var f = 0; f < 7; f++) fill(f, b.cols[f]);
    fill(STOCK, b.stock);
    fill(WASTE, b.waste);
    for (f = 0; f < 4; f++) fill(HOME + f, homes[f]);
    for (var i = 0; i < 7; i++) {
      var col = b.cols[i], n = col.length, dn = b.down[i];
      // Face-down cards sit close; face-up ones show their corner. Squeeze both when the column is long.
      var need = dn * z.offDown + Math.max(0, n - dn - 1) * z.off, sq = need > z.room ? z.room / need : 1;
      var y = 0;
      for (var k = 0; k < n; k++) {
        place(col[k], i, k, y, 0, k >= dn, k === n - 1 || k >= dn);
        y += (k < dn ? z.offDown : Math.max(9, z.off * sq));
      }
      var h = n ? y - (n > dn ? Math.max(9, z.off * sq) : z.offDown) + z.ch : z.ch;
      pileEls[i].style.height = h + 'px';
      pileEls[i].setAttribute('aria-label', 'Column ' + (i + 1) + (n ? ', top card ' + KL.name(col[n - 1]) + (dn ? ', ' + dn + ' face down' : '') : ', empty'));
    }
    b.stock.forEach(function (x, k) { place(x, STOCK, k, 0, 0, false, false); });
    var wn = b.waste.length, fan = b.draw === 3 ? Math.min(3, wn) : 1, step = z.cw * 0.42;
    b.waste.forEach(function (x, k) {
      var at = k - (wn - fan);
      place(x, WASTE, k, 0, at > 0 ? at * step : 0, true, k === wn - 1);
    });
    for (var s = 0; s < 4; s++) {
      homes[s].forEach(function (hc, x) { place(hc, HOME + s, x, 0, 0, true, x === homes[s].length - 1); });
      pileEls[HOME + s].setAttribute('aria-label', 'Home for ' + KL.SUITS[s] + ', ' + (b.home[s] ? 'up to ' + KL.RANKS[b.home[s]] : 'empty'));
    }
    var stockEl = pileEls[STOCK];
    stockEl.setAttribute('aria-label', b.stock.length ? 'Stock, ' + b.stock.length + ' cards: tap to turn ' + (b.draw === 3 ? '3' : '1')
      : b.waste.length ? 'Stock empty: tap to turn the waste back over' : 'Stock empty');
    stockEl.tabIndex = lock ? -1 : 0;
    stockEl.classList.toggle('empty', !b.stock.length);
    pileEls[WASTE].setAttribute('aria-label', wn ? 'Waste, top card ' + KL.name(b.waste[wn - 1]) : 'Waste, empty');
    countsEl.textContent = 'Moves ' + S.moves.length + ' \u00b7 Score ' + b.score;
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === KL.dateKey());
    undoBtn.disabled = lock || !S.moves.length;
    restartBtn.disabled = lock || !S.moves.length;
    hintBtn.disabled = lock;
    renderDraw();
    renderTime();
    renderPause();
    if (!REDUCED) flips.forEach(function (e) { e.classList.remove('flip'); void e.offsetWidth; e.classList.add('flip'); });
    if (flips.length && anim && anim.mv && anim.mv[0] !== STOCK && window.SFX) SFX.play('flip', { delay: 150 });   // a card turned face up
    if (before) {
      if (anim.deal) dealFly();
      else flip(before, anim);
    }
  }
  // A new deal: the cards fly from the stock to their places, one after another.
  function dealFly() {
    var from = pileEls[STOCK].getBoundingClientRect(), order = [];
    var b = R.board;
    for (var i = 0; i < 7; i++) for (var j = i; j < 7; j++) order.push(b.cols[j][i]);
    order.forEach(function (x, n) {
      var e = cardEls[x];
      if (!e.animate) return;
      var now = e.getBoundingClientRect();
      e.animate([{ transform: 'translate(' + (from.left - now.left) + 'px,' + (from.top - now.top) + 'px)' }, { transform: 'none' }],
        { duration: 220, delay: n * 22, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
    });
  }
  // Slide moved cards from where they were. Cards that the auto-finish sends home follow one by one.
  function flip(before, anim) {
    var order = {};
    if (anim.auto && anim.auto.length) {
      var t = KL.replay(D, S.moves.slice(0, -1), S.draw).board, mv = S.moves[S.moves.length - 1], n = 0;
      KL.apply(t, mv[0], mv[1], mv[2]);
      anim.auto.forEach(function (m) {
        if (m[0] !== STOCK) { var src = KL.cardsAt(t, m[0]); order[src[src.length - 1]] = n++; }
        KL.apply(t, m[0], m[1], m[2], true);
      });
    }
    cardEls.forEach(function (e, x) {
      var a = before[x];
      if (!a || !e.animate) return;
      var now = e.getBoundingClientRect(), dx = a.left - now.left, dy = a.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      var at = order[x], auto = at != null;
      e.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }],
        { duration: auto ? 200 : 150, delay: auto ? 120 + at * 45 : 0, easing: 'ease-out', fill: 'backwards' });
    });
  }
  function renderDraw() {
    var p = prefDraw();
    drawBtn.textContent = 'Draw ' + p;
    drawBtn.setAttribute('aria-pressed', String(p === 3));
    drawBtn.setAttribute('aria-label', 'Draw ' + p + (S.draw !== p ? ' from the next deal' : '') + '. Tap for Draw ' + (p === 3 ? 1 : 3));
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
    if (window.SFX) SFX.play(m[0] === STOCK ? 'flip' : 'place');   // v1.253.0 js/sfx.js
    if (R.won) win();
    save();
    render({ mv: m, auto: auto });
    if (!S.won) {
      if (auto.length) hintEl.textContent = INTRO;
      else if (KL.stuck(R.board)) hintEl.textContent = 'No moves left. Undo, or start a new deal.';
      else hintEl.textContent = INTRO;
    }
  }
  function nudge(e) {
    if (!e) return;
    e.classList.remove('nudge');
    void e.offsetWidth;
    e.classList.add('nudge');
  }
  function drawStock() {
    if (!canPlay()) return;
    startClock();
    if (!KL.canDraw(R.board)) { toast('The stock and the waste are empty.'); return; }
    doMove(KL.DRAW.slice());
  }
  function tapCard(x) {
    if (!canPlay()) return;
    var e = cardEls[x], p = +e.dataset.p, k = +e.dataset.k;
    if (p === STOCK) { drawStock(); return; }
    if (e.classList.contains('back')) { toast('That card is face down. Move the cards on it first.'); nudge(e); return; }
    startClock();
    var m = KL.bestMove(R.board, p, k);
    if (!m) { toast('No place for the ' + KL.name(p === WASTE || p >= HOME ? KL.cardsAt(R.board, p).slice(-1)[0] : x) + ' yet.'); nudge(e); return; }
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
    render({ deal: true });
    hintEl.textContent = INTRO;
    toast('Back to the start of ' + S.code + '.');
  }
  // Light one good move: the card and where it goes (or the stock).
  function showHint() {
    if (!canPlay()) return;
    startClock();
    var m = KL.hint(R.board);
    clearLit();
    if (!m) { hintEl.textContent = 'No moves left. Undo, or start a new deal.'; return; }
    var text;
    if (m[0] === STOCK) {
      pileEls[STOCK].classList.add('lit');
      text = R.board.stock.length ? 'Turn the stock.' : 'Turn the waste back over.';
    } else {
      var src = KL.cardsAt(R.board, m[0]), x = src[src.length - (m[2] || 1)];
      cardEls[x].classList.add('lit');
      var dst = KL.cardsAt(R.board, m[1]);
      (dst.length && m[1] < STOCK ? cardEls[dst[dst.length - 1]] : pileEls[m[1]]).classList.add('lit');
      text = 'Move the ' + KL.name(x) + (m[1] >= HOME ? ' home.' : R.board.cols[m[1]].length ? ' onto the ' + KL.name(R.board.cols[m[1]].slice(-1)[0]) + '.' : ' to the empty column.');
    }
    hintEl.textContent = text;
    litTimer = setTimeout(clearLit, 2500);
  }

  function win() {
    stopClock();
    S.won = true;
    var prev = bestTime();
    if (window.Stats) Stats.record('klondike', { result: 'win', timeMs: S.elapsed, score: R.board.score, level: level(),
      daily: !!S.daily && S.daily === KL.dateKey(), extra: { moves: S.moves.length } });
    hintEl.textContent = 'All four suits are home!';
    var late = REDUCED ? 0 : 900 + 52 * 30;
    setTimeout(cascade, REDUCED ? 0 : 700);
    setTimeout(function () { showResult(prev && S.elapsed < prev ? ' (new best!)' : ''); }, late);
    if (FX) { setTimeout(function () { FX.confetti(); FX.vibrate(30); }, REDUCED ? 0 : 900); }
    if (window.SFX) SFX.play('win', { delay: REDUCED ? 0 : 700 });
  }
  // The win: home cards leap off their piles one by one and fall, then land back home.
  function cascade() {
    if (REDUCED) return;
    var H = window.innerHeight || 700;
    for (var r = 13; r >= 1; r--) for (var s = 0; s < 4; s++) {
      var e = cardEls[s * 13 + r - 1];
      if (!e.animate) continue;
      var n = (13 - r) * 4 + s, box = e.getBoundingClientRect(), dx = (s < 2 ? -1 : 1) * (40 + (n * 37) % 120), drop = H - box.top - box.height;
      e.animate([
        { transform: 'none' },
        { transform: 'translate(' + dx * 0.4 + 'px,' + (-20) + 'px)', offset: 0.2 },
        { transform: 'translate(' + dx + 'px,' + drop + 'px) rotate(' + (dx > 0 ? 12 : -12) + 'deg)', opacity: 0.9, offset: 0.7 },
        { transform: 'none', opacity: 1 }
      ], { duration: 1100, delay: n * 30, easing: 'ease-in-out' });
    }
  }
  function bestTime() {
    if (!window.Stats) return 0;
    var b = Stats.summary('klondike').best[level()];
    return b && b.timeMs || 0;
  }
  function showResult(note) {
    $('ov-text').textContent = 'You won ' + (S.daily && S.daily === KL.dateKey() ? "today's deal" : 'deal ' + S.code) + ' (Draw ' + S.draw + ').';
    $('ov-time').textContent = fmt(S.elapsed);
    $('ov-moves').textContent = String(S.moves.length);
    $('ov-score').textContent = String(R.board.score);
    $('ov-code').textContent = S.code;
    var b = bestTime();
    $('ov-best').textContent = b ? fmt(b) + (note || '') : '\u2013';
    overlay.classList.add('show');
    $('ov-new').focus();
  }
  function hideOverlay() { overlay.classList.remove('show'); }

  // ---- drag ----
  // Press a face-up card: a drag starts once the finger moves 6 px; let go over a pile to move there.
  // No drag: it was a tap. The cards on the pressed one move with it.
  var drag = null;
  boardEl.addEventListener('pointerdown', function (e) {
    if (!canPlay() || e.button > 0) return;
    var el = e.target.closest('.pc');
    if (!el) {
      if (e.target.closest('.slot.stock')) drag = { stock: true, id: e.pointerId };
      return;
    }
    var p = +el.dataset.p, k = +el.dataset.k;
    if (p === STOCK) { drag = { stock: true, id: e.pointerId }; return; }
    var src = KL.cardsAt(R.board, p);
    if (p === WASTE || p >= HOME) k = src.length - 1;
    var top = cardEls[src[k]];
    drag = { c: +top.dataset.c, p: p, k: k, x: e.clientX, y: e.clientY, on: false, id: e.pointerId,
      els: src.slice(k).map(function (x) { return cardEls[x]; }), ok: !el.classList.contains('back'), over: null };
    try { el.setPointerCapture(e.pointerId); } catch (er) { /* old browsers */ }
  });
  boardEl.addEventListener('pointermove', function (e) {
    if (!drag || drag.stock || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (dx * dx + dy * dy < 36 || !drag.ok) return;
      drag.on = true;
      startClock();
      clearLit();
      drag.els.forEach(function (x) { x.classList.add('drag'); });
    }
    drag.els.forEach(function (x) { x.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; });
    var t = pileAt(e.clientX, e.clientY);
    if (t !== drag.over) {
      if (drag.over != null) pileEls[drag.over].classList.remove('drop-ok');
      drag.over = t != null && !KL.check(R.board, drag.p, t, drag.els.length) ? t : null;
      if (drag.over != null) pileEls[drag.over].classList.add('drop-ok');
    }
    e.preventDefault();
  });
  function pileAt(x, y) {
    var hit = document.elementFromPoint(x, y), pile = hit && hit.closest('[data-pile]');
    if (pile && boardEl.contains(pile)) return +pile.dataset.pile;
    // Below a short column still counts as that column.
    for (var i = 0; i < 7; i++) {
      var r = pileEls[i].getBoundingClientRect();
      if (x >= r.left - 2 && x <= r.right + 2 && y >= r.top) return i;   // the gap counts too
    }
    return null;
  }
  function endDrag(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (d.stock) { if (!cancel) drawStock(); return; }
    if (d.over != null) pileEls[d.over].classList.remove('drop-ok');
    if (!d.on) { if (!cancel) tapCard(d.c); return; }
    var t = cancel ? null : pileAt(e.clientX, e.clientY);
    var before = {};
    d.els.forEach(function (x) { before[+x.dataset.c] = x.getBoundingClientRect(); x.classList.remove('drag'); x.style.transform = ''; });
    var why = t == null ? 'pick' : KL.check(R.board, d.p, t, d.els.length);
    if (t != null && !why) { doMove([d.p, t, d.els.length]); return; }
    if (t != null && t !== d.p) {
      toast(why === 'fit' ? 'A card goes on one a rank higher, of the other colour.'
        : why === 'king' ? 'Only a K can go in an empty column.'
        : why === 'home' ? 'Home takes one suit, in order from A.'
        : why === 'one' ? 'Cards go home one at a time.' : 'That card cannot go there.');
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
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var el = e.target.closest && e.target.closest('.pc');
    if (el) { e.preventDefault(); tapCard(+el.dataset.c); focusAfter(); return; }
    if (e.target === pileEls[STOCK]) { e.preventDefault(); drawStock(); }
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

  // ---- Draw 1 / Draw 3 ----
  // Not started yet: this deal switches now. Started: from the next deal (a game stays one mode).
  function toggleDraw() {
    var n = prefDraw() === 3 ? 1 : 3;
    setPrefDraw(n);
    if (S && !S.won && !S.moves.length) {
      S.draw = n;
      refresh(); save(); render(null);
      toast('Draw ' + n + ': the stock turns ' + n + (n === 1 ? ' card' : ' cards') + ' at a time.');
    } else {
      renderDraw();
      toast('Draw ' + n + ' starts with your next deal.');
    }
  }

  // ---- codes, share ----
  function playCode(code, daily) {
    var c = KL.parseCode(code);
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
      navigator.share({ title: 'Klondike ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ });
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
  hintBtn.addEventListener('click', showHint);
  drawBtn.addEventListener('click', toggleDraw);
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  $('new').addEventListener('click', confirmNew);
  $('ov-new').addEventListener('click', newRandom);
  $('ov-close').addEventListener('click', hideOverlay);
  $('ov-share').addEventListener('click', function () {
    share('I won Klondike deal ' + S.code + ' (Draw ' + S.draw + ') in ' + S.moves.length + ' moves, ' + fmt(S.elapsed) + ', score ' + R.board.score + '. Can you?');
  });
  $('share').addEventListener('click', function () { share('Play Klondike deal ' + S.code + ' with me.'); });
  $('daily').addEventListener('click', function () {
    var now = new Date();
    playCode(KL.dailyCode(now), KL.dateKey(now));
  });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = KL.parseCode(codeInput.value);
    if (!c) {
      codeErr.textContent = 'That is not a deal code. Use a number, like K-01234 or 1234.';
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
    else if (k === 'h' || k === 'H') showHint();
    else if (k === 'd' || k === 'D') drawStock();
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  // ./?p=K-01234 opens that deal (works offline: the service worker ignores the query).
  S = load();
  var linked = KL.parseCode(new URLSearchParams(location.search).get('p'));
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
