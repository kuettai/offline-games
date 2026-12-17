// Golf UI: the board (7 columns, stock, waste), tap or drag a card to the waste, draw, undo (back to the
// last draw), hint, codes (enter, share, ?p= links), daily, 9 holes, options, save, stats.
(function () {
  'use strict';
  var G = window.Golf;
  var KEY = 'og.golf.v1';
  var FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('board'), colsEl = $('cols'), wasteEl = $('waste'), stockEl = $('stock'), statusEl = $('status'), hintEl = $('hint-text');
  var overlay = $('overlay'), codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err');
  var undoBtn = $('undo'), newBtn = $('new'), hintBtn = $('hint'), streakEl = $('streak'), wrapBtn = $('opt-wrap'), nineBtn = $('opt-nine');
  var INTRO = 'Tap a lit card: one up or one down from the waste.';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Saved: { code, tries, daily, moves, wrap, nine: null | { start, hole, scores }, over, hints, recorded,
  //          opts: { wrap, nine } (for the next deal), best: { one, nine } (lowest scores) }
  var S = null;
  var D = null;   // the deal for S.code (Golf.fromCode), never saved
  var R = null;   // the board now (Golf.replay)
  var cardEls = [], pileEls = [], toastTimer = 0;

  // ---- the 52 cards and the 7 columns, made once ----
  for (var i = 0; i < G.COLS; i++) {
    var col = document.createElement('div');
    col.className = 'col'; col.dataset.pile = i;
    colsEl.appendChild(col);
    pileEls[i] = col;
  }
  for (var c = 0; c < 52; c++) {
    var el = document.createElement('div'), r = G.rank(c), su = G.suit(c);
    el.className = 'pc' + (G.red(c) ? ' red' : '') + (r > 10 ? ' face' : '');
    el.dataset.c = c;
    el.innerHTML = '<span class="rk">' + G.RANKS[r] + '</span><svg class="su" aria-hidden="true"><use href="#su' + su + '"/></svg>' +
      '<svg class="big" aria-hidden="true"><use href="#su' + su + '"/></svg>';
    cardEls.push(el);
  }

  // ---- state ----
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      var d = s && G.fromCode(s.code, s.tries);
      if (!d || !Array.isArray(s.moves)) return null;
      s.wrap = !!s.wrap;
      var r = G.replay(d, s.moves, s.wrap);
      s.moves = s.moves.slice(0, r.ok);   // drop anything that does not replay
      s.tries = d.tries;
      s.over = r.over;
      s.hints = +s.hints || 0;
      s.opts = s.opts || { wrap: s.wrap, nine: !!s.nine };
      s.best = s.best || {};
      if (s.nine && !(s.nine.hole >= 1 && s.nine.hole <= G.HOLES && Array.isArray(s.nine.scores))) s.nine = null;
      D = d;
      return s;
    } catch (e) { return null; }
  }
  function started() { return S && !S.over && S.moves.length > 0; }
  function defaults() { return { opts: { wrap: false, nine: false }, best: {} }; }

  // Start a deal. nine: the 9-hole game it belongs to, or null.
  function startDeal(code, daily, nine) {
    var d = G.fromCode(code);
    if (!d) return;
    var keep = S || defaults();
    hideOverlay();
    D = d;
    S = { code: d.code, tries: d.tries, daily: daily || null, moves: [], wrap: !!keep.opts.wrap, nine: nine || null,
      over: false, hints: 0, recorded: false, opts: keep.opts, best: keep.best };
    refresh();
    save();
    render(null);
    hintEl.textContent = INTRO;
  }
  // A new game from a code: a 9-hole game when that option is on (not for the daily).
  function newGame(code, daily) {
    if (started() && window.Stats) Stats.record('golf', { result: 'loss' });
    var opts = (S || defaults()).opts;
    startDeal(code, daily, opts.nine && !daily ? { start: G.parseCode(code).code, hole: 1, scores: [] } : null);
  }
  function newRandom() { newGame(G.randomCode()); }
  function refresh() { R = G.replay(D, S.moves, S.wrap); }

  // ---- drawing ----
  function sizes() {
    var cw = pileEls[0].getBoundingClientRect().width || 46;
    boardEl.style.setProperty('--cw', cw.toFixed(1) + 'px');
    return { ch: cw * 1.4, off: Math.max(15, cw * 0.48) };
  }
  function moveText(m) { return m === 'd' ? 'Draw from the stock.' : 'Play the ' + G.name(R.board.cols[m][R.board.cols[m].length - 1]) + '.'; }
  // anim: { draw: true } for a draw, {} for a play or undo; null for none.
  function render(anim) {
    var before = null, stockBox = null;
    if (anim && !REDUCED) {
      before = {};
      cardEls.forEach(function (e, c) { if (e.parentNode) before[c] = e.getBoundingClientRect(); });
      stockBox = stockEl.getBoundingClientRect();
    }
    var b = R.board, z = sizes(), lock = S.over, w = G.top(b);
    var place = function (pile, list) {
      var el = pileEls[pile], kids = el.querySelectorAll('.pc'), same = kids.length === list.length;
      for (var q = 0; same && q < list.length; q++) same = kids[q] === cardEls[list[q]];
      if (!same) { kids.forEach(function (k) { if (list.indexOf(+k.dataset.c) < 0) k.remove(); }); list.forEach(function (c) { el.appendChild(cardEls[c]); }); }
    };
    var inPlay = {};
    for (var i = 0; i < G.COLS; i++) {
      var col = b.cols[i], n = col.length;
      place(i, col);
      col.forEach(function (c, k) {
        inPlay[c] = 1;
        var e = cardEls[c], bottom = k === n - 1, live = bottom && !lock && G.fits(c, w, S.wrap);
        e.style.top = (k * z.off) + 'px';
        e.style.zIndex = k + 1;
        e.className = e.className.replace(/ (live|u1|u2|hinted)/g, '') + (live ? ' live' : '');
        e.dataset.p = i; e.dataset.k = k;
        e.tabIndex = bottom && !lock ? 0 : -1;
        if (bottom) { e.setAttribute('role', 'button'); e.setAttribute('aria-disabled', String(!live)); }
        else { e.removeAttribute('role'); e.removeAttribute('aria-disabled'); }
        e.setAttribute('aria-label', G.name(c) + (bottom ? (live ? ', fits the waste' : ', does not fit') : ''));
      });
      pileEls[i].style.height = (n ? (n - 1) * z.off + z.ch : z.ch) + 'px';
      pileEls[i].setAttribute('aria-label', 'Column ' + (i + 1) + (n ? ', ' + n + (n === 1 ? ' card' : ' cards') + ', bottom card ' + G.name(col[n - 1]) : ', clear'));
    }
    // The waste: the top 3 cards, a little askew under the top one.
    var wl = b.waste.slice(-3);
    var wk = wasteEl.querySelectorAll('.pc');
    wk.forEach(function (k) { if (wl.indexOf(+k.dataset.c) < 0) k.remove(); });
    wl.forEach(function (c, k) {
      var e = cardEls[c], isTop = k === wl.length - 1;
      inPlay[c] = 1;
      wasteEl.appendChild(e);
      e.style.top = '0px'; e.style.zIndex = k + 1;
      e.className = e.className.replace(/ (live|u1|u2|hinted)/g, '') + (isTop ? '' : ' u' + (1 + (b.waste.length - wl.length + k) % 2));
      e.dataset.p = 8; e.dataset.k = k; e.tabIndex = -1;
      e.removeAttribute('role'); e.removeAttribute('aria-disabled');
      e.setAttribute('aria-label', G.name(c));
    });
    wasteEl.setAttribute('aria-label', 'Waste, top card ' + G.name(w));
    cardEls.forEach(function (e, c) { if (!inPlay[c] && e.parentNode) e.remove(); });
    var sn = b.stock.length;
    $('stock-n').textContent = String(sn);
    stockEl.classList.toggle('empty', !sn);
    stockEl.classList.remove('hinted');
    stockEl.disabled = lock || !sn;
    stockEl.setAttribute('aria-label', sn ? 'Stock, ' + sn + (sn === 1 ? ' card' : ' cards') + '. Draw one' : 'Stock, empty');
    var prev = +streakEl.textContent;
    streakEl.textContent = String(b.streak);
    if (anim && FX && b.streak > prev && b.streak >= 3) FX.pop(streakEl, 0.3);
    $('left').textContent = String(G.left(b));
    $('left-lbl').textContent = S.nine ? 'Left \u00b7 Total ' + total() : 'Cards left';
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === G.dateKey());
    $('hole-wrap').hidden = !S.nine;
    if (S.nine) $('hole').textContent = S.nine.hole + ' / ' + G.HOLES;
    undoBtn.disabled = lock || !G.canUndo(S.moves);
    hintBtn.disabled = lock;
    // After a round the box can be closed to see the board: this button then goes on (the next hole of a 9).
    newBtn.textContent = !S.over ? 'New deal' : S.nine && S.nine.scores.length < G.HOLES ? 'Next hole' : S.nine ? 'New 9 holes' : 'New deal';
    wrapBtn.setAttribute('aria-pressed', String(!!S.opts.wrap));
    nineBtn.setAttribute('aria-pressed', String(!!S.opts.nine));
    if (before) flip(before, anim, stockBox);
  }
  // Slide moved cards from where they were; a drawn card comes from the stock.
  function flip(before, anim, stockBox) {
    cardEls.forEach(function (e, c) {
      if (!e.parentNode || !e.animate) return;
      var a = before[c];
      if (!a && anim.draw && c === G.top(R.board)) a = stockBox;
      if (!a) return;
      var now = e.getBoundingClientRect(), dx = a.left - now.left, dy = a.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      e.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: getComputedStyle(e).transform === 'none' ? 'none' : getComputedStyle(e).transform }],
        { duration: 160, easing: 'ease-out', fill: 'backwards' });
    });
  }
  function total() { return S.nine ? S.nine.scores.reduce(function (a, x) { return a + x; }, 0) : 0; }

  // ---- play ----
  function canPlay() { return S && !S.over; }
  function doMove(m) {
    S.moves.push(m);
    refresh();
    if (R.over) roundOver();
    save();
    render(m === 'd' ? { draw: true } : {});
    if (!S.over) {
      var n = G.plays(R.board, S.wrap).length, w = G.RANKS[G.rank(G.top(R.board))];
      hintEl.textContent = n ? (n === 1 ? '1 card fits the ' : n + ' cards fit the ') + w + '.' : R.board.stock.length ? 'Nothing fits the ' + w + '. Draw from the stock.' : '';
    }
  }
  function nudge(e) {
    if (!e) return;
    e.classList.remove('nudge');
    void e.offsetWidth;
    e.classList.add('nudge');
  }
  function why(c) {
    var w = G.top(R.board);
    var kw = !S.wrap && ((G.rank(c) === 13 && G.rank(w) === 1) || (G.rank(c) === 1 && G.rank(w) === 13));
    return 'The ' + G.name(c) + ' is not one away from the ' + G.RANKS[G.rank(w)] + '.' + (kw ? ' K and A do not connect (see the option).' : '');
  }
  function tapCard(c) {
    if (!canPlay()) return;
    var e = cardEls[c], p = +e.dataset.p;
    if (!(p >= 0 && p < G.COLS)) return;
    var col = R.board.cols[p];
    if (col[col.length - 1] !== c) { toast('Only the bottom card of a column can move.'); nudge(e); return; }
    if (G.check(R.board, p, S.wrap)) { toast(why(c)); nudge(e); return; }
    doMove(p);
  }
  function draw() {
    if (!canPlay() || !R.board.stock.length) return;
    doMove('d');
  }
  function undo() {
    if (!canPlay() || !G.canUndo(S.moves)) {
      if (canPlay() && S.moves.length) toast('A draw stays: it showed the next card.');
      return;
    }
    S.moves.pop();
    refresh();
    save();
    render({});
    hintEl.textContent = INTRO;
  }
  function hint() {
    if (!canPlay()) return;
    var h = G.hint(D, R.board, S.wrap);
    if (h.move == null) return;
    S.hints++;
    save();
    var el = h.move === 'd' ? stockEl : cardEls[R.board.cols[h.move][R.board.cols[h.move].length - 1]];
    el.classList.add('hinted');
    setTimeout(function () { el.classList.remove('hinted'); }, 2000);
    hintEl.textContent = (h.clearable ? '' : h.sure ? 'This deal can no longer be cleared. Best try: ' : 'No clear found. Try: ') + moveText(h.move);
  }

  function roundOver() {
    S.over = true;
    var b = R.board, score = G.score(b), clear = G.cleared(b);
    var prevOne = S.best.one, newOne = !(prevOne <= score);
    if (newOne) S.best.one = score;
    var last = false, tot = 0, newNine = false;
    if (S.nine) {
      S.nine.scores.push(score);
      tot = total();
      last = S.nine.scores.length >= G.HOLES;
      if (last) { newNine = !(S.best.nine <= tot); if (newNine) S.best.nine = tot; }
    }
    if (!S.recorded && window.Stats) {
      var ex = { cleared: G.COLS * G.ROWS - G.left(b), hints: S.hints };
      if (last) ex.nine = 1;
      Stats.record('golf', { result: clear ? 'win' : 'loss', daily: !!S.daily && S.daily === G.dateKey(), extra: ex });
    }
    S.recorded = true;
    hintEl.textContent = clear ? 'Cleared! Score ' + score + '.' : 'Round over. ' + G.left(b) + ' cards left.';
    setTimeout(function () { showResult(newOne && prevOne != null, newNine); }, REDUCED ? 0 : 700);
    if (clear && FX) setTimeout(function () { FX.confetti(); FX.vibrate(30); }, REDUCED ? 0 : 400);
  }
  function showResult(newOne, newNine) {
    var b = R.board, score = G.score(b), clear = G.cleared(b);
    $('ov-title').textContent = clear ? 'Cleared!' : 'Round over';
    $('ov-text').textContent = (clear ? 'All 35 cards cleared' + (b.stock.length ? ' with ' + b.stock.length + ' left in the stock.' : '.') : G.left(b) + ' cards left in the columns.') +
      (S.nine ? ' Hole ' + S.nine.scores.length + ' of ' + G.HOLES + '.' : '');
    $('ov-score').textContent = String(score);
    $('ov-streak').textContent = String(b.best);
    $('ov-code').textContent = S.code;
    var holes = $('ov-holes'), done = S.nine && S.nine.scores.length >= G.HOLES;
    if (S.nine) {
      $('ov-best-l').textContent = done ? 'Total (best)' : 'Total so far';
      $('ov-best').textContent = done ? total() + ' (' + S.best.nine + (newNine ? ', new best!' : '') + ')' : String(total());
      holes.hidden = false;
      holes.innerHTML = '';
      for (var h = 0; h < G.HOLES; h++) {
        var li = document.createElement('li'), sc = S.nine.scores[h];
        li.innerHTML = '<small>' + (h + 1) + '</small>' + (sc == null ? '\u2013' : sc);
        if (h === S.nine.scores.length - 1) li.className = 'now';
        holes.appendChild(li);
      }
      holes.setAttribute('aria-label', 'Holes: ' + S.nine.scores.join(', '));
    } else {
      $('ov-best-l').textContent = 'Best score';
      $('ov-best').textContent = String(S.best.one) + (newOne ? ' (new best!)' : '');
      holes.hidden = true;
    }
    $('ov-new').textContent = S.nine && !done ? 'Next hole' : S.nine ? 'New 9 holes' : 'New deal';
    overlay.classList.add('show');
    $('ov-new').focus();
  }
  function hideOverlay() { overlay.classList.remove('show'); }
  function next() {
    if (S.nine && S.over && S.nine.scores.length < G.HOLES) {
      var n = { start: S.nine.start, hole: S.nine.scores.length + 1, scores: S.nine.scores.slice() };
      startDeal(G.holeCode(n.start, n.hole), null, n);
      return;
    }
    newRandom();
  }

  // ---- options: they apply to the next deal; at once when no move is made yet ----
  function setOpt(k) {
    S.opts[k] = !S.opts[k];
    if (!S.moves.length && !S.over && !S.daily) {
      var code = S.nine ? S.nine.start : S.code;
      startDeal(code, null, S.opts.nine ? { start: code, hole: 1, scores: [] } : null);
      toast(k === 'wrap' ? (S.opts.wrap ? 'K and A connect.' : 'K and A do not connect.') : (S.opts.nine ? '9 holes: this deal is hole 1.' : 'One deal at a time.'));
    } else {
      save(); render(null);
      toast((k === 'wrap' ? (S.opts.wrap ? 'K and A connect' : 'K and A stop') : (S.opts.nine ? '9 holes' : 'One deal')) + ' from the next deal.');
    }
  }

  // ---- drag ----
  // Press a live card: a drag starts once the finger moves 6 px; let go over the waste to play it. No drag: a tap.
  var drag = null;
  boardEl.addEventListener('pointerdown', function (e) {
    var el = e.target.closest('.pc');
    if (!el || !canPlay() || e.button > 0) return;
    var p = +el.dataset.p;
    if (!(p >= 0 && p < G.COLS)) return;
    drag = { c: +el.dataset.c, p: p, x: e.clientX, y: e.clientY, on: false, id: e.pointerId, el: el, over: false,
      ok: R.board.cols[p][R.board.cols[p].length - 1] === +el.dataset.c };
    try { el.setPointerCapture(e.pointerId); } catch (er) { /* old browsers */ }
  });
  boardEl.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (dx * dx + dy * dy < 36 || !drag.ok) return;
      drag.on = true;
      drag.el.classList.add('drag');
    }
    drag.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    var over = overWaste(e.clientX, e.clientY) && !G.check(R.board, drag.p, S.wrap);
    if (over !== drag.over) { drag.over = over; wasteEl.classList.toggle('drop-ok', over); }
    e.preventDefault();
  });
  function overWaste(x, y) {
    var r = wasteEl.getBoundingClientRect(), pad = 16;
    return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
  }
  function endDrag(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    wasteEl.classList.remove('drop-ok');
    if (!d.on) { if (!cancel) tapCard(d.c); return; }
    var hit = !cancel && overWaste(e.clientX, e.clientY);
    var a = d.el.getBoundingClientRect();
    d.el.classList.remove('drag'); d.el.style.transform = '';
    if (hit && !G.check(R.board, d.p, S.wrap)) { doMove(d.p); return; }
    if (hit) toast(why(d.c));
    if (!REDUCED && d.el.animate) {
      var now = d.el.getBoundingClientRect();
      d.el.animate([{ transform: 'translate(' + (a.left - now.left) + 'px,' + (a.top - now.top) + 'px)' }, { transform: 'none' }], { duration: 140, easing: 'ease-out' });
    }
  }
  boardEl.addEventListener('pointerup', function (e) { endDrag(e, false); });
  boardEl.addEventListener('pointercancel', function (e) { endDrag(e, true); });
  boardEl.addEventListener('keydown', function (e) {
    var el = e.target.closest && e.target.closest('.pc');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tapCard(+el.dataset.c); focusAfter(); }
  });
  // After a key move, keep focus on the board: a live card, else the stock.
  function focusAfter() {
    if (document.activeElement && document.activeElement.tabIndex === 0 && document.activeElement.isConnected) return;
    var t = boardEl.querySelector('.pc.live') || (!stockEl.disabled && stockEl);
    if (t) t.focus();
  }

  // ---- codes, share ----
  function playCode(code, daily, nine) {
    var c = G.parseCode(code);
    if (!c) return false;
    if (S && S.code === c.code && !nine && !S.nine) {
      hideOverlay();
      if (daily) { S.daily = daily; save(); render(null); }
      return true;
    }
    if (started() && !window.confirm('Play deal ' + c.code + '? Your current round will be lost.')) return false;
    if (started() && window.Stats) Stats.record('golf', { result: 'loss' });
    if (S) S.moves = [];
    startDeal(c.code, daily, nine ? { start: c.code, hole: 1, scores: [] } : null);
    return true;
  }
  function confirmNew() {
    if (!started() || window.confirm('Start a new deal? Your current round will be lost.')) { newRandom(); return true; }
    return false;
  }
  function toast(msg) {
    statusEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { statusEl.textContent = ''; }, 4000);
  }
  function share(text) {
    var code = S.nine ? S.nine.start : S.code;
    var url = new URL('./?p=' + code + (S.nine ? '&h=9' : ''), location.href).href;
    if (navigator.share) {
      navigator.share({ title: 'Golf ' + code, text: text, url: url }).catch(function () { /* cancelled */ });
      return;
    }
    var all = text + ' ' + url;
    var shown = function () { toast('Code ' + code + ' \u00b7 ' + url); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(function () { toast('Copied: ' + all); }, shown);
    else shown();
  }
  function openCodeDialog() {
    codeInput.value = ''; codeErr.textContent = ''; codeInput.removeAttribute('aria-invalid');
    codeOv.classList.add('show'); codeInput.focus();
  }
  function closeCodeDialog() { codeOv.classList.remove('show'); }

  // ---- events ----
  stockEl.addEventListener('click', function () { draw(); focusAfter(); });
  undoBtn.addEventListener('click', undo);
  hintBtn.addEventListener('click', hint);
  wrapBtn.addEventListener('click', function () { setOpt('wrap'); });
  nineBtn.addEventListener('click', function () { setOpt('nine'); });
  newBtn.addEventListener('click', function () { if (S && S.over) next(); else confirmNew(); });
  $('ov-new').addEventListener('click', next);
  $('ov-close').addEventListener('click', hideOverlay);
  $('ov-share').addEventListener('click', function () {
    share(S.nine ? 'I scored ' + total() + ' over ' + S.nine.scores.length + ' holes of Golf from ' + S.nine.start + '. Can you beat it?'
      : 'I scored ' + G.score(R.board) + ' on Golf deal ' + S.code + '. Can you beat it?');
  });
  $('share').addEventListener('click', function () { share('Play Golf deal ' + (S.nine ? S.nine.start + ' (9 holes)' : S.code) + ' with me.'); });
  $('daily').addEventListener('click', function () {
    var now = new Date();
    playCode(G.dailyCode(now), G.dateKey(now), false);
  });
  $('enter').addEventListener('click', openCodeDialog);
  $('code-cancel').addEventListener('click', closeCodeDialog);
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = G.parseCode(codeInput.value);
    if (!c) {
      codeErr.textContent = 'That is not a deal code. Use a number, like G-01234 or 1234.';
      codeInput.setAttribute('aria-invalid', 'true');
      codeInput.focus();
      return;
    }
    closeCodeDialog();
    playCode(c.code, null, S && S.opts.nine);
  });
  var resizeTimer = 0;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { if (S) render(null); }, 100); });
  window.addEventListener('pagehide', function () { if (S) save(); });
  document.addEventListener('og:exit', function () { if (S) save(); });

  document.addEventListener('keydown', function (e) {
    if (!S) return;
    if (codeOv.classList.contains('show')) { if (e.key === 'Escape') closeCodeDialog(); return; }
    if (e.target.tagName === 'INPUT') return;
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') hideOverlay(); return; }
    if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) { undo(); e.preventDefault(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key.toLowerCase(), handled = true;
    if (k === 'd') { draw(); focusAfter(); }
    else if (k === 'u') undo();
    else if (k === 'h') hint();
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  // ./?p=G-01234 opens that deal; &h=9 as a 9-hole game (works offline: the service worker ignores the query).
  S = load();
  var qs = new URLSearchParams(location.search);
  var linked = G.parseCode(qs.get('p'));
  if (S) {
    refresh();
    render(null);
    if (S.over) hintEl.textContent = G.cleared(R.board) ? 'Cleared! Score ' + G.score(R.board) + '.' : 'Round over. ' + G.left(R.board) + ' cards left.';
  }
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked.code, null, qs.get('h') === '9') && !S) newRandom();
  } else if (!S) {
    newRandom();
  }
})();
