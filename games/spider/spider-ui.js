// Spider UI: the board (cards placed in columns), tap to move, drag, deal, hint, undo, restart, levels,
// codes (enter, share, ?p= links), daily, score, timer, pause, save, stats. Copied from FreeCell's UI.
(function () {
  'use strict';
  var SP = window.Spider, MO = window.SpiderMode, MU = window.SpiderModeUI;   // MO: Red & Black rules (v1.238.0)
  var KEY = 'og.spider.v1', LVKEY = 'og.spider.level';
  var FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('board'), colsEl = $('cols'), homesEl = $('homes'), stockEl = $('stock'), statusEl = $('status');
  var countsEl = $('counts'), hintEl = $('hint-text');
  var timerEl = $('timer'), overlay = $('overlay'), codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume'), liveEl = $('pause-live');
  var undoBtn = $('undo'), restartBtn = $('restart'), hintBtn = $('hint');
  var mainEl = document.querySelector('.spider');
  var levelBtns = Array.prototype.slice.call(document.querySelectorAll('.levels .btn[data-ns]'));
  var modeBtn = $('mode-btn'), modeLine = $('mode-lk');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var INTRO = 'Tap a card to move it, or drag it. Tap the stock to deal.';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NC = SP.NCOL, STOCK = SP.STOCK;

  var S = null;   // saved state: { code, ns, mode ('two' for Red & Black, else absent), daily, moves, undos, hints, elapsed, paused, won }
  var D = null;   // the deal for S.code (Spider.fromCode), never saved
  var R = null;   // the board now (Spider.replay)
  // The rules in play: Red & Black (spider-mode.js) or Spider (spider.js); same API.
  function G() { return S && S.mode ? MO : SP; }
  function lvId() { return S.mode || 's' + S.ns; }
  var cardEls = [], pileEls = [], homeEls = [], dressed = 0;
  var runningSince = 0, lastSaved = 0, toastTimer = 0, hintTimer = 0;

  // ---- the 104 cards, 10 columns and 8 home slots, made once ----
  for (var i = 0; i < NC; i++) {
    var col = document.createElement('div');
    col.className = 'col'; col.dataset.pile = i;
    colsEl.appendChild(col);
    pileEls[i] = col;
  }
  for (i = 0; i < 8; i++) {
    var h = document.createElement('div');
    h.className = 'slot home'; h.dataset.home = i;
    homesEl.appendChild(h);
    homeEls[i] = h;
  }
  pileEls[STOCK] = stockEl;
  for (var c = 0; c < 104; c++) {
    var el = document.createElement('div');
    el.dataset.c = c;
    el.setAttribute('role', 'button');
    cardEls.push(el);
  }
  // Suits depend on the level: dress the cards for ns suits.
  function dress(ns) {
    if (dressed === ns) return;
    dressed = ns;
    cardEls.forEach(function (e, c) {
      var r = SP.rank(c), su = SP.suit(c, ns);
      e.className = 'pc' + (SP.red(c, ns) ? ' red' : '') + (r > 10 ? ' face' : '');
      e.dataset.name = SP.name(c, ns);
      e.innerHTML = '<span class="rk">' + SP.RANKS[r] + '</span><svg class="su" aria-hidden="true"><use href="#su' + su + '"/></svg>' +
        '<svg class="big" aria-hidden="true"><use href="#su' + su + '"/></svg>';
    });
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
      var d = s && (MO.isCode(s.code) ? MO.fromCode(s.code) : SP.fromCode(s.code));
      if (!d || !Array.isArray(s.moves)) return null;
      var r = (d.mode ? MO : SP).replay(d, s.moves);
      if (d.mode) s.mode = d.mode; else delete s.mode;
      s.moves = s.moves.slice(0, r.ok);   // drop anything that does not replay
      s.ns = d.ns;
      s.undos = +s.undos || 0; s.hints = +s.hints || 0;
      s.elapsed = +s.elapsed || 0;
      s.won = !!s.won && r.won;
      s.paused = !s.won;   // reopening mid-game always starts paused
      D = d;
      return s;
    } catch (e) { return null; }
  }
  // The level picked: 1, 2 or 4 suits, or 'two' (Red & Black; counts only while it is open).
  function level() {
    var v = 1;
    try { v = localStorage.getItem(LVKEY); } catch (e) { /* blocked */ }
    if (v === MO.LEVEL) return MU.open() ? v : 1;
    v = +v || 1;
    return SP.LEVELS.indexOf(v) >= 0 ? v : 1;
  }
  function setLevel(ns) { try { localStorage.setItem(LVKEY, String(ns)); } catch (e) { /* blocked */ } }
  // A code typed or linked: an SPR code is Red & Black (only once open); a bare number uses the level picked.
  function parse(code) {
    if (MO.isCode(code) || level() === MO.LEVEL) { var c = MO.parseCode(code); return c && MU.open() ? c : null; }
    return SP.parseCode(code, level());
  }
  function started() { return S && !S.won && (S.moves.length > 0 || S.elapsed >= 1000); }
  function isDaily() { return !!S.daily && S.daily === SP.dateKey() && S.code === SP.dailyCode(new Date(), S.ns); }

  function newGame(code, daily) {
    var d = MO.isCode(code) ? MO.fromCode(code) : SP.fromCode(code, level());
    if (!d) return;
    stopClock();
    if (started() && window.Stats) Stats.record('spider', { result: 'loss', level: lvId() });
    hideOverlay();
    D = d;
    setLevel(d.mode || d.ns);
    S = { code: d.code, ns: d.ns, daily: d.mode ? null : daily || null, moves: [], undos: 0, hints: 0, elapsed: 0, paused: false, won: false };
    if (d.mode) S.mode = d.mode;
    refresh();
    save();
    render(null);
    hintEl.textContent = INTRO;
    startClock();
  }
  function newRandom() { var lv = level(); newGame(lv === MO.LEVEL ? MO.randomCode() : SP.randomCode(lv)); }
  function refresh() { R = G().replay(D, S.moves); }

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
  function score() { return SP.points(R.board, S.moves.length, S.undos); }
  // Card size from the column width; each column squeezes its cards so long ones still fit.
  function sizes() {
    var cw = pileEls[0].getBoundingClientRect().width || 34;
    boardEl.style.setProperty('--cw', cw.toFixed(1) + 'px');
    var ch = cw * 1.4, up = Math.max(13, cw * 0.5), dn = Math.max(5, cw * 0.2);
    var room = Math.max(ch * 5, (window.innerHeight || 700) * 0.6) - ch;
    return { cw: cw, ch: ch, up: up, dn: dn, room: room };
  }
  // anim: { deal: true } or { auto } (what the move did by itself); null for none.
  // keep: a resize redraw keeps the move tray open.
  function render(anim, keep) {
    if (tray && !keep) tray.close();
    var before = null, stockBox = null;
    if (anim && !REDUCED) {
      before = {};
      cardEls.forEach(function (e, c) { if (e.parentNode) before[c] = e.getBoundingClientRect(); });
      stockBox = stockEl.getBoundingClientRect();
    }
    dress(S.ns);
    var b = R.board, z = sizes(), lock = S.won || S.paused;
    var fill = function (el, list) {
      var kids = el.querySelectorAll('.pc'), same = kids.length === list.length;
      for (var q = 0; same && q < list.length; q++) same = kids[q] === cardEls[list[q]];
      if (!same) list.forEach(function (x) { el.appendChild(cardEls[x]); });
    };
    // Cards still in the stock are off the board.
    b.stock.forEach(function (x) { var e = cardEls[x]; if (e.parentNode) e.parentNode.removeChild(e); });
    for (var f = 0; f < NC; f++) fill(pileEls[f], b.cols[f]);
    // Home: A first, K on top.
    for (f = 0; f < 8; f++) fill(homeEls[f], b.home[f] ? b.home[f].slice().reverse() : []);
    for (var i = 0; i < NC; i++) {
      var col = b.cols[i], n = col.length, dn = b.down[i], run = G().runLen(b, i);
      var up = z.up, dd = z.dn, need = dn * dd + Math.max(0, n - dn - 1) * up;
      if (need > z.room && need > 0) {
        var k2 = z.room / need;
        up = Math.max(10, up * k2); dd = Math.max(3, dd * k2);
      }
      var top = 0;
      for (var k = 0; k < n; k++) {
        var e = cardEls[col[k]], face = k >= dn, movable = face && k >= n - run;
        e.dataset.p = i; e.dataset.k = k;
        e.style.top = top + 'px';
        e.style.zIndex = k + 1;
        e.classList.toggle('back', !face);
        e.tabIndex = movable && !lock ? 0 : -1;
        e.setAttribute('aria-label', face ? e.dataset.name : 'Face-down card');
        e.setAttribute('aria-disabled', String(!movable || lock));
        if (k < n - 1) top += face ? up : dd;
      }
      pileEls[i].style.height = (n ? top + z.ch : z.ch) + 'px';
      pileEls[i].setAttribute('aria-label', 'Column ' + (i + 1) + (n ? ', ' + (n - dn) + ' face up, ' + dn + ' face down, top card ' + cardEls[col[n - 1]].dataset.name : ', empty'));
    }
    for (var s = 0; s < 8; s++) {
      var hl = b.home[s] ? b.home[s].slice().reverse() : [];
      hl.forEach(function (hc, x) {
        var he = cardEls[hc];
        he.dataset.p = 'h'; he.dataset.k = x;
        he.style.top = '0px'; he.style.zIndex = x + 1;
        he.classList.remove('back');
        he.tabIndex = -1;
        he.setAttribute('aria-disabled', 'true');
        he.setAttribute('aria-label', he.dataset.name);
      });
      homeEls[s].setAttribute('aria-label', b.home[s] ? 'Home: run of ' + SP.SUITS[SP.suit(b.home[s][0], S.ns)] : 'Home ' + (s + 1) + ', empty');
    }
    // The stock: one back for each deal left.
    var left = Math.ceil(b.stock.length / NC), backs = stockEl.firstChild;
    while (backs.children.length > left) backs.removeChild(backs.lastChild);
    while (backs.children.length < left) { var bk = document.createElement('span'); bk.className = 'bk'; backs.appendChild(bk); }
    Array.prototype.forEach.call(backs.children, function (x, q) { x.style.left = (q * z.cw * 0.35) + 'px'; x.style.zIndex = q + 1; });
    $('stock-n').textContent = String(left);
    stockEl.classList.toggle('out', !left);
    stockEl.tabIndex = left && !lock ? 0 : -1;
    stockEl.setAttribute('aria-label', left ? 'Deal 10 cards, ' + left + (left === 1 ? ' deal' : ' deals') + ' left' : 'Stock empty');
    stockEl.setAttribute('aria-disabled', String(!left || lock));
    countsEl.textContent = 'Score ' + score() + ' \u00b7 Moves ' + S.moves.length;
    $('code').textContent = S.code;
    $('daily-tag').hidden = !isDaily();
    levelBtns.forEach(function (x) { x.setAttribute('aria-pressed', String(!S.mode && +x.dataset.ns === S.ns)); });
    MU.render(modeBtn, modeLine, !!S.mode);
    mainEl.classList.toggle('rb', !!S.mode);
    $('daily').disabled = !!S.mode;
    undoBtn.disabled = lock || !S.moves.length;
    restartBtn.disabled = lock || !S.moves.length;
    hintBtn.disabled = lock;
    renderTime();
    renderPause();
    if (before) flip(before, stockBox, anim);
  }
  // Slide moved cards from where they were. Dealt cards fly from the stock; runs going home follow one by one.
  function flip(before, stockBox, anim) {
    var homeCards = [], b = R.board;
    if (anim.auto && anim.auto.home.length) {
      for (var h = b.home.length - anim.auto.home.length; h < b.home.length; h++) homeCards = homeCards.concat(b.home[h].slice().reverse());
    }
    var dealt = 0;
    cardEls.forEach(function (e, c) {
      if (!e.parentNode || !e.animate) return;
      var a = before[c], now = e.getBoundingClientRect(), delay = 0, dur = 140;
      if (!a) {
        if (!anim.deal) return;
        a = stockBox; delay = (+e.dataset.p) * 35; dur = 200; dealt++;
      }
      var dx = a.left - now.left, dy = a.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      var at = homeCards.indexOf(c);
      if (at >= 0) { delay = 140 + at * 40; dur = 220; }
      e.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }],
        { duration: dur, delay: delay, easing: 'ease-out', fill: 'backwards' });
    });
    if (anim.auto) anim.auto.flip.forEach(function (i) {
      var col = b.cols[i], e = col.length && cardEls[col[col.length - 1]];
      if (!e) return;
      e.classList.remove('turn'); void e.offsetWidth; e.classList.add('turn');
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
    clearHint();
    S.moves.push(m);
    refresh();
    var auto = R.auto[R.auto.length - 1] || { home: [], flip: [] };
    if (R.won) win();
    save();
    render({ deal: m[0] === STOCK, auto: auto });
    if (!S.won) {
      if (auto.home.length) {
        hintEl.textContent = 'A run went home! ' + R.board.home.length + ' of 8.';
        if (FX && FX.vibrate) FX.vibrate(15);
      } else if (G().stuck(R.board)) hintEl.textContent = 'No moves left. Undo, or Restart this deal.';
      else hintEl.textContent = INTRO;
    }
  }
  function nudge(e) {
    if (!e) return;
    e.classList.remove('nudge');
    void e.offsetWidth;
    e.classList.add('nudge');
  }
  function noMoveText(p, k) {
    var b = R.board, col = b.cols[p];
    if (k < b.down[p]) return 'That card is face down.';
    if (col.length - k > G().runLen(b, p)) return S.mode ? 'Only cards in order and in alternating colours move together.' : 'Only cards in order and of one suit move together.';
    return 'No place for the ' + cardEls[col[k]].dataset.name + ' yet.';
  }
  // A tap on a card. On a phone where columns are under 44 px (SP-01), it opens the move tray for that column
  // instead; a tap in the tray, a key or a drag moves straight away.
  var tray = window.MoveTray ? MoveTray.make({ pick: moveCard }) : null;
  function tapCard(c, direct) {
    if (!canPlay()) return;
    var p = cardEls[c].dataset.p;
    if (p === 'h' || p == null) return;
    if (!direct && tray && tray.on(pileEls[0].getBoundingClientRect().width)) { openTray(+p); return; }
    moveCard(c);
  }
  function openTray(p) {
    var b = R.board, col = b.cols[p], n = col.length, run = G().runLen(b, p), items = [];
    for (var k = n - run; k < n; k++) items.push({ c: col[k], el: cardEls[col[k]] });
    if (items.length) tray.open(pileEls[p], 'Column ' + (p + 1), items);
  }
  function moveCard(c) {
    if (!canPlay()) return false;
    var e = cardEls[c], p = e.dataset.p, k = +e.dataset.k;
    if (p === 'h' || p == null) return false;
    p = +p;
    startClock();
    var m = G().bestMove(R.board, p, k);
    if (!m) { toast(noMoveText(p, k)); nudge(e); return false; }
    doMove(m);
    return true;
  }
  function dealRow() {
    if (!canPlay()) return;
    var why = G().check(R.board, [STOCK]);
    if (why === 'stock') { toast('The stock is empty.'); return; }
    if (why === 'empty') { toast('Fill every empty column before you deal.'); nudge(stockEl); return; }
    startClock();
    doMove([STOCK]);
  }
  function undo() {
    if (!canPlay() || !S.moves.length) return;
    clearHint();
    S.moves.pop();
    S.undos++;
    refresh();
    save();
    render({ auto: null });
    hintEl.textContent = INTRO;
  }
  function restart() {
    if (!canPlay() || !S.moves.length) return;
    if (!window.confirm('Start this deal again from the first card?')) return;
    clearHint();
    S.moves = []; S.undos = 0;
    refresh();
    save();
    render(null);
    hintEl.textContent = INTRO;
    toast('Back to the start of ' + S.code + '.');
  }
  function clearHint() {
    clearTimeout(hintTimer);
    boardEl.querySelectorAll('.hint-src, .hint-dst').forEach(function (x) { x.classList.remove('hint-src', 'hint-dst'); });
  }
  function showHint() {
    if (!canPlay()) return;
    clearHint();
    var m = G().hint(R.board);
    S.hints++;
    save();
    if (!m) { hintEl.textContent = 'No useful moves. Undo, or Restart this deal.'; return; }
    var b = R.board;
    if (m[0] === STOCK) {
      stockEl.classList.add('hint-dst');
      hintEl.textContent = 'Deal 10 more cards from the stock.';
    } else {
      var src = b.cols[m[0]], dst = b.cols[m[1]], c0 = src[src.length - m[2]];
      src.slice(src.length - m[2]).forEach(function (x) { cardEls[x].classList.add('hint-src'); });
      pileEls[m[1]].classList.add('hint-dst');
      var what = m[2] > 1 ? 'the run from the ' + cardEls[c0].dataset.name : 'the ' + cardEls[c0].dataset.name;
      hintEl.textContent = 'Move ' + what + (dst.length ? ' onto the ' + cardEls[dst[dst.length - 1]].dataset.name : ' to the empty column ' + (m[1] + 1)) + '.';
    }
    hintTimer = setTimeout(clearHint, 2500);
  }

  function win() {
    stopClock();
    S.won = true;
    var prev = bestScore(), pts = score();
    // A Red & Black win records under its own level ('two') and does not count toward w2.
    if (window.Stats) Stats.record('spider', { result: 'win', level: lvId(), score: pts, timeMs: S.elapsed, daily: isDaily(),
      extra: { hints: S.hints, w2: !S.mode && S.ns >= 2 } });   // v1.238.0 w2: wins at 2+ suits (Two Decks' route, js/link-collect.js)
    hintEl.textContent = 'All eight runs are home!';
    setTimeout(function () { showResult(pts > prev ? ' (new best!)' : ''); }, REDUCED ? 0 : 1100);
    if (FX) { setTimeout(function () { FX.confetti(); FX.vibrate(30); }, REDUCED ? 0 : 800); }
  }
  function bestScore() {
    if (!window.Stats) return 0;
    var b = Stats.summary('spider').best[lvId()];
    return b && b.score || 0;
  }
  function showResult(note) {
    $('ov-text').textContent = 'You won ' + (isDaily() ? "today's deal" : 'deal ' + S.code) + ', ' + (S.mode ? MU.NAME + '.' : S.ns + (S.ns === 1 ? ' suit.' : ' suits.'));
    $('ov-score').textContent = String(score());
    $('ov-time').textContent = fmt(S.elapsed);
    $('ov-moves').textContent = String(S.moves.length);
    $('ov-code').textContent = S.code;
    var b = bestScore();
    $('ov-best').textContent = b ? b + (note || '') : '\u2013';
    overlay.classList.add('show');
    $('ov-new').focus();
  }
  function hideOverlay() { overlay.classList.remove('show'); }

  // ---- drag ----
  // Press a card: a drag starts once the finger moves 6 px; let go over a column to move there.
  // No drag: it was a tap. The run from the pressed card up moves with it.
  var drag = null;
  boardEl.addEventListener('pointerdown', function (e) {
    var el = e.target.closest('.pc');
    if (!el || !canPlay() || e.button > 0) return;
    var p = el.dataset.p, k = +el.dataset.k;
    if (p === 'h' || p == null) return;
    p = +p;
    var src = R.board.cols[p];
    drag = { c: +el.dataset.c, p: p, k: k, x: e.clientX, y: e.clientY, on: false, id: e.pointerId,
      els: src.slice(k).map(function (x) { return cardEls[x]; }), ok: k >= R.board.down[p] && src.length - k <= G().runLen(R.board, p), over: null };
    try { el.setPointerCapture(e.pointerId); } catch (er) { /* old browsers */ }
  });
  boardEl.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (dx * dx + dy * dy < 36 || !drag.ok) return;
      drag.on = true;
      startClock();
      clearHint();
      drag.els.forEach(function (x) { x.classList.add('drag'); });
    }
    drag.els.forEach(function (x) { x.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; });
    var t = colAt(e.clientX, e.clientY);
    if (t !== drag.over) {
      if (drag.over != null) pileEls[drag.over].classList.remove('drop-ok');
      drag.over = t != null && !G().check(R.board, [drag.p, t, drag.els.length]) ? t : null;
      if (drag.over != null) pileEls[drag.over].classList.add('drop-ok');
    }
    e.preventDefault();
  });
  function colAt(x, y) {
    var hit = document.elementFromPoint(x, y), pile = hit && hit.closest('.col');
    if (pile && boardEl.contains(pile)) return +pile.dataset.pile;
    // Below a short column still counts as that column.
    for (var i = 0; i < NC; i++) {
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
    var t = cancel ? null : colAt(e.clientX, e.clientY);
    var before = {};
    d.els.forEach(function (x) { before[+x.dataset.c] = x.getBoundingClientRect(); x.classList.remove('drag'); x.style.transform = ''; });
    var why = t == null ? 'pick' : G().check(R.board, [d.p, t, d.els.length]);
    if (t != null && !why) { doMove([d.p, t, d.els.length]); return; }
    if (t != null && t !== d.p) toast(why === 'fit' ? 'A card goes on one a rank higher.' : 'That card cannot go there.');
    // Slide back.
    if (!REDUCED) d.els.forEach(function (x) {
      var a = before[+x.dataset.c], now = x.getBoundingClientRect();
      if (a && x.animate) x.animate([{ transform: 'translate(' + (a.left - now.left) + 'px,' + (a.top - now.top) + 'px)' }, { transform: 'none' }], { duration: 140, easing: 'ease-out' });
    });
  }
  boardEl.addEventListener('pointerup', function (e) { endDrag(e, false); });
  boardEl.addEventListener('pointercancel', function (e) { endDrag(e, true); });
  stockEl.addEventListener('click', dealRow);
  boardEl.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target === stockEl) { e.preventDefault(); dealRow(); return; }
    var el = e.target.closest && e.target.closest('.pc');
    if (el) { e.preventDefault(); tapCard(+el.dataset.c, true); focusAfter(); }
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

  // ---- codes, share, levels ----
  function playCode(code, daily) {
    var c = parse(code);
    if (!c) { if (MO.isCode(code)) toast(MU.NAME + ' is locked. ' + MU.line()); return false; }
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
  levelBtns.forEach(function (x) {
    x.addEventListener('click', function () {
      var ns = +x.dataset.ns;
      if (S && !S.mode && ns === S.ns) return;
      if (started() && !window.confirm('Start a new ' + x.textContent + ' deal? Your current game will be lost.')) return;
      setLevel(ns);
      newRandom();
    });
  });
  modeBtn.addEventListener('click', function () {
    if (!MU.open()) { MU.shake(modeLine); toast(MU.NAME + ' is locked. ' + MU.line()); return; }
    if (S && S.mode) return;
    if (started() && !window.confirm('Start a new ' + MU.NAME + ' deal? Your current game will be lost.')) return;
    setLevel(MO.LEVEL);
    newRandom();
  });
  function toast(msg) {
    statusEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { statusEl.textContent = ''; }, 4000);
  }
  function share(text) {
    var url = new URL('./?p=' + S.code, location.href).href;
    if (navigator.share) {
      navigator.share({ title: 'Spider ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ });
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
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  $('new').addEventListener('click', confirmNew);
  $('ov-new').addEventListener('click', newRandom);
  $('ov-close').addEventListener('click', hideOverlay);
  $('ov-share').addEventListener('click', function () {
    share('I won Spider deal ' + S.code + ' with ' + score() + ' points in ' + fmt(S.elapsed) + '. Can you?');
  });
  $('share').addEventListener('click', function () { share('Play Spider deal ' + S.code + ' with me.'); });
  $('daily').addEventListener('click', function () {
    if (S && S.mode) { toast(MU.NAME + ' has no daily deal.'); return; }
    var now = new Date();
    playCode(SP.dailyCode(now, S ? S.ns : level()), SP.dateKey(now));
  });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = parse(codeInput.value);
    if (!c) {
      codeErr.textContent = MO.isCode(codeInput.value) ? MU.NAME + ' is locked. ' + MU.line() : 'That is not a deal code. Use a code like SP1-01234, or a number.';
      codeInput.setAttribute('aria-invalid', 'true');
      codeInput.focus();
      return;
    }
    closeCodeDialog();
    playCode(c.code, null);
  });
  var resizeTimer = 0;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { if (S) render(null, true); }, 100); });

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
    else if (k === 'd' || k === 'D') dealRow();
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  // ./?p=SP1-01234 opens that deal (works offline: the service worker ignores the query).
  S = load();
  var linkP = new URLSearchParams(location.search).get('p');
  var linked = linkP == null ? null : parse(linkP);
  if (linkP != null && !linked && MO.isCode(linkP)) toast(MU.NAME + ' is locked. ' + MU.line());
  if (S) {
    refresh();
    if (S.paused) save();
    render(null);
    if (S.won) hintEl.textContent = 'All eight runs are home!';
  }
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked.code, null) && !S) newRandom();
  } else if (!S) {
    newRandom();
  }
})();
