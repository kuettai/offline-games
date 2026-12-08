// Car Park: the page. An SVG car park; drag a car along its line, or tap a car and then a square.
// Undo, Reset, Hint (the solver's next move), 200 levels in 4 bands + a Daily, par and stars,
// Pause (P, and when the page is hidden). Saved after every move (og.carpark.v1) and reopened paused.
(function () {
  'use strict';
  var P = window.CarPark;
  var KEY = 'og.carpark.v1', SET_KEY = 'og.carpark.set.v1', BEST_KEY = 'og.carpark.best.v1';
  function $(id) { return document.getElementById(id); }
  var boardEl = $('board'), msgEl = $('msg'), panel = $('panel'), overlay = $('overlay'), picker = $('picker');
  var pauseBtn = $('pause');
  var PAUSE_ICON = pauseBtn.innerHTML;
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var NS = 'http://www.w3.org/2000/svg';
  var N = P.N, S = 10, PAD = 2, EXIT = 7;
  var VW = PAD + N * S + EXIT, VH = 2 * PAD + N * S;

  var set = { n: 0 }, st = null, paused = false, recorded = false, elapsed = 0, since = 0;
  var sel = -1, hint = null, drag = null, carEls = [], ghost = null;
  try { var s0 = JSON.parse(localStorage.getItem(SET_KEY)); if (s0 && P.level(+s0.n)) set.n = +s0.n; } catch (e) { /* defaults */ }

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function best() { try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch (e) { return {}; } }
  function starText(s) { return '\u2605\u2605\u2605'.slice(0, s) + '\u2606\u2606\u2606'.slice(0, 3 - s); }
  function label(lv) { return lv.daily ? lv.id : 'Level ' + (lv.n + 1); }
  function bandName(lv) { return lv.daily ? 'Daily' : P.bandOf(lv.n).name; }

  // ---- the lot: drawn once; the cars are drawn per game ----
  var carsG;
  function buildLot() {
    boardEl.setAttribute('viewBox', '0 0 ' + VW + ' ' + VH);
    el('rect', { x: PAD, y: PAD, width: N * S, height: N * S, 'class': 'ground' }, boardEl);
    var lines = '';
    for (var k = 1; k < N; k++) lines += 'M' + (PAD + k * S) + ' ' + PAD + 'v' + (N * S) + 'M' + PAD + ' ' + (PAD + k * S) + 'h' + (N * S);
    el('path', { d: lines, 'class': 'bays' }, boardEl);
    var top = PAD, bot = PAD + N * S, left = PAD, right = PAD + N * S, g0 = PAD + P.EXIT_ROW * S, g1 = g0 + S;
    el('path', { d: 'M' + right + ' ' + g0 + 'V' + top + 'H' + left + 'V' + bot + 'H' + right + 'V' + g1, 'class': 'wall' }, boardEl);
    el('path', { d: 'M' + (right + 1.5) + ' ' + (g0 + S / 2) + 'h4m-2 -2l2 2l-2 2', 'class': 'exit-arrow' }, boardEl);
    ghost = el('rect', { 'class': 'ghost', rx: 2 }, boardEl);
    ghost.style.display = 'none';
    carsG = el('g', {}, boardEl);
  }
  function drawCars() {
    carsG.textContent = '';
    carEls = st.cars.map(function (c, i) {
      var w = c.h ? c.len * S : S, h = c.h ? S : c.len * S;
      var g = el('g', { 'class': 'car c' + (i === 0 ? 'red' : (i - 1) % 8) + (c.len === 3 ? ' truck' : ''), 'data-i': i }, carsG);
      el('rect', { x: 0.9, y: 0.9, width: w - 1.8, height: h - 1.8, rx: 2.4, 'class': 'body' }, g);
      // Windows: a front and a back pane (a truck: one cab pane and a box line).
      if (c.h) {
        el('rect', { x: w - 4.2, y: 2.4, width: 1.6, height: S - 4.8, rx: 0.6, 'class': 'win' }, g);
        if (c.len === 3) el('path', { d: 'M' + (w - 6) + ' 1.6v' + (S - 3.2), 'class': 'seam' }, g);
        else el('rect', { x: 2.6, y: 2.4, width: 1.4, height: S - 4.8, rx: 0.6, 'class': 'win' }, g);
      } else {
        el('rect', { x: 2.4, y: 2.6, width: S - 4.8, height: 1.6, rx: 0.6, 'class': 'win' }, g);
        if (c.len === 3) el('path', { d: 'M1.6 6h' + (S - 3.2), 'class': 'seam' }, g);
        else el('rect', { x: 2.4, y: h - 4.2, width: S - 4.8, height: 1.4, rx: 0.6, 'class': 'win' }, g);
      }
      if (i === 0) el('path', { d: 'M5 5h6m-2.2 -2.2l2.2 2.2l-2.2 2.2', 'class': 'mark' }, g);  // the red car's arrow: never colour alone
      return g;
    });
  }
  function placeCar(i, p) {
    var c = st.cars[i], x = PAD + (c.h ? p : c.c) * S, y = PAD + (c.h ? c.r : p) * S;
    carEls[i].style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }

  // ---- clock ----
  function now() { return Date.now(); }
  function tick() { if (since) { elapsed += now() - since; since = now(); } }
  function runClock(on) { tick(); since = on ? now() : 0; }

  // ---- save ----
  function save() {
    if (!st) return;
    tick();
    var o = P.encode(st);
    o.elapsed = elapsed; o.paused = paused; o.recorded = recorded; o.won = st.won;
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* not saved */ }
  }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY)), s = P.decode(o);
      if (!s) return false;
      st = s; elapsed = +o.elapsed || 0; recorded = !!o.recorded;
      paused = !st.won && st.hist.length > 0;  // a game in progress opens paused
      return true;
    } catch (e) { return false; }
  }
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }

  // ---- draw ----
  function render() {
    var lv = st.lv, m = P.moves(st);
    $('band').textContent = bandName(lv);
    $('code').textContent = label(lv);
    $('daily-tag').hidden = !lv.daily;
    $('moves').textContent = String(m);
    $('par').textContent = String(lv.par);
    for (var i = 0; i < st.cars.length; i++) {
      if (!drag || drag.i !== i) placeCar(i, st.won && i === 0 ? N : st.pos[i]);
      var cls = carEls[i].getAttribute('class').replace(/ (sel|hint|gone)\b/g, '');
      if (i === sel && !st.won) cls += ' sel';
      if (hint && hint.car === i) cls += ' hint';
      if (st.won && i === 0) cls += ' gone';
      carEls[i].setAttribute('class', cls);
    }
    if (hint) {
      var c = st.cars[hint.car];
      ghost.setAttribute('x', PAD + (c.h ? hint.to : c.c) * S + 0.9);
      ghost.setAttribute('y', PAD + (c.h ? c.r : hint.to) * S + 0.9);
      ghost.setAttribute('width', (c.h ? c.len * S : S) - 1.8);
      ghost.setAttribute('height', (c.h ? S : c.len * S) - 1.8);
      ghost.style.display = '';
    } else ghost.style.display = 'none';
    msgEl.className = 'msg' + (st.won ? ' win' : '');
    if (st.won) msgEl.textContent = 'Out in ' + m + (m === 1 ? ' move' : ' moves') + '! ' + starText(P.stars(m, lv.par, st.hints));
    else if (hint) msgEl.textContent = 'Hint: slide the marked car to the dashed spot. ' + hint.left + ' moves to go.';
    else if (sel >= 0) msgEl.textContent = 'Now tap where it should go. Tap it again to let go.';
    else if (!m) msgEl.textContent = 'Slide the red car out on the right. Par ' + lv.par + ' moves for 3 stars.';
    else msgEl.textContent = m + (m === 1 ? ' move' : ' moves') + '. 3 stars: ' + lv.par + ', 2 stars: up to ' + P.twoStar(lv.par) + '.';
    $('undo').disabled = paused || st.won || !m;
    $('reset').disabled = paused || st.won || !m;
    $('hint').disabled = paused || st.won;
    $('prev').disabled = lv.daily || lv.n <= 0;
    $('next').disabled = lv.daily || lv.n >= P.LEVELS.length - 1;
    pauseBtn.disabled = st.won || !m;
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    panel.hidden = !paused;
    if (paused) $('pn-text').textContent = bandName(lv) + ' \u00b7 ' + label(lv) + ' \u00b7 ' + m + (m === 1 ? ' move' : ' moves') + ' so far.';
    boardEl.setAttribute('data-moves', String(m));
    boardEl.setAttribute('data-pos', st.pos.join(','));
    boardEl.setAttribute('data-won', st.won ? '1' : '');
  }

  // ---- play ----
  function start(id) {
    var s = P.create(id);
    if (!s) return false;
    st = s; paused = false; recorded = false; elapsed = 0; sel = -1; hint = null;
    if (!s.lv.daily) { set.n = s.lv.n; saveSet(); }
    overlay.classList.remove('show');
    drawCars();
    runClock(true);
    save(); render();
    return true;
  }
  function finish() {
    runClock(false);
    if (!recorded) {
      recorded = true;
      var lv = st.lv, m = P.moves(st), stars = P.stars(m, lv.par, st.hints), b = best(), old = b[lv.id], newBest = false;
      if (!old || m < old.m || stars > old.s) {
        newBest = !!old;
        b[lv.id] = { m: old ? Math.min(old.m, m) : m, s: old ? Math.max(old.s, stars) : stars };
        try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) { /* ignore */ }
      }
      if (window.Stats) Stats.record('carpark', { result: 'win', timeMs: elapsed, level: lv.daily ? 'daily' : lv.band, daily: !!lv.daily,
        extra: { moves: m, stars: stars, hints: st.hints, daily: lv.daily ? 1 : 0 } });
      $('ov-title').textContent = m <= lv.par ? 'Out, on par!' : 'Out!';
      $('ov-stars').textContent = starText(stars);
      $('ov-stars').setAttribute('aria-label', stars + ' of 3 stars');
      var rec = best()[lv.id];
      $('ov-text').textContent = m + (m === 1 ? ' move' : ' moves') + '. Par ' + lv.par + '.' + (st.hints ? ' Hints: ' + st.hints + '.' : '') +
        (newBest ? ' Your best yet!' : rec && rec.m < m ? ' Best: ' + rec.m + '.' : '');
      $('ov-next').textContent = lv.daily ? 'Your levels' : 'Next level';
      $('ov-next').hidden = !lv.daily && lv.n >= P.LEVELS.length - 1;
      setTimeout(function () {
        overlay.classList.add('show');
        $('ov-next').focus({ preventScroll: true });
      }, window.FX && FX.on() ? 600 : 0);
      if (window.FX) { if (stars === 3) FX.confetti(60); FX.pop(boardEl); }
    }
    save();
  }
  function doMove(i, to) {
    if (!st || paused || st.won) return false;
    if (!P.move(st, i, to)) return false;
    if (!since) runClock(true);
    hint = null;
    if (st.won) sel = -1;
    render();
    if (st.won) finish(); else save();
    return true;
  }
  function undo() { if (paused || !P.undo(st)) return; hint = null; save(); render(); }
  function reset() { if (paused || !P.reset(st)) return; hint = null; sel = -1; save(); render(); }
  function showHint() {
    if (!st || paused || st.won) return;
    var h = P.hint(st);
    if (!h) return;
    hint = h; sel = h.car; st.hints++;
    save(); render();
  }
  function setPaused(v, quiet) {
    if (!st || st.won || !st.hist.length) v = false;
    if (v === paused) { if (v) save(); return; }
    paused = v; drag = null;
    runClock(!v && !st.won);
    save(); render();
    if (!quiet) (paused ? $('resume') : pauseBtn).focus({ preventScroll: true });
  }
  function first() {
    var b = best();
    for (var n = 0; n < P.LEVELS.length; n++) if (!b['L' + (n + 1)]) return n;
    return 0;
  }
  function go(n) { if (P.level(n)) start(n); }
  function daily() {
    var code = P.dailyCode();
    if (st && st.lv.id === code) { overlay.classList.remove('show'); setPaused(false, true); render(); return; }
    start(code);
  }

  // ---- input: drag along the line, or tap a car and then a square ----
  function svgPoint(e) {
    var m = boardEl.getScreenCTM();
    if (!m) return null;
    var p = boardEl.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(m.inverse());
  }
  function cellAt(p) {
    var c = Math.floor((p.x - PAD) / S), r = Math.floor((p.y - PAD) / S);
    if (r < 0 || r >= N || c < 0) return null;
    return { r: r, c: Math.min(c, N) };  // c = N: the exit gap
  }
  boardEl.addEventListener('pointerdown', function (e) {
    if (!st || paused || st.won) return;
    var p = svgPoint(e), at = p && cellAt(p);
    if (!at) return;
    var i = at.c < N ? P.grid(st.cars, st.pos)[at.r * N + at.c] : -1;
    if (i >= 0) {
      e.preventDefault();
      drag = { i: i, x: p.x, y: p.y, from: st.pos[i], cur: st.pos[i], range: P.range(st.cars, st.pos, i), moved: false, id: e.pointerId };
      carEls[i].classList.add('drag');
      try { boardEl.setPointerCapture(e.pointerId); } catch (err) { /* old browser */ }
      return;
    }
    if (sel < 0) return;
    // Tap a square on the chosen car's line: it slides there (or as far as it can).
    var c = st.cars[sel], t = c.h ? at.c : at.r, line = c.h ? at.r === c.r : at.c === c.c && at.c < N;
    if (!line) { sel = -1; hint = null; render(); return; }
    var from = st.pos[sel], to = t < from ? t : t >= from + c.len ? t - c.len + 1 : from;
    var rg = P.range(st.cars, st.pos, sel);
    to = Math.max(rg[0], Math.min(rg[1], to));
    if (to === from) { msgEl.textContent = 'That way is blocked.'; return; }
    doMove(sel, to);
  });
  boardEl.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var p = svgPoint(e);
    if (!p) return;
    var c = st.cars[drag.i], d = ((c.h ? p.x - drag.x : p.y - drag.y) / S);
    if (Math.abs(d) > 0.2) drag.moved = true;
    drag.cur = Math.max(drag.range[0], Math.min(drag.range[1], drag.from + d));
    placeCar(drag.i, drag.cur);
  });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var d = drag;
    drag = null;
    carEls[d.i].classList.remove('drag');
    if (!d.moved) { sel = sel === d.i ? -1 : d.i; if (hint && hint.car !== sel) hint = null; render(); return; }
    var to = Math.round(d.cur);
    if (to === d.from || !doMove(d.i, to)) render();
  }
  boardEl.addEventListener('pointerup', endDrag);
  boardEl.addEventListener('pointercancel', function () { if (drag) { carEls[drag.i].classList.remove('drag'); drag = null; render(); } });
  // Keys on the board: Space / Enter picks the next car, arrows slide it one square, Esc lets go.
  boardEl.setAttribute('tabindex', '0');
  boardEl.addEventListener('keydown', function (e) {
    if (!st || paused || st.won) return;
    var k = e.key;
    if (k === ' ' || k === 'Enter') { e.preventDefault(); sel = (sel + 1) % st.cars.length; render(); return; }
    if (k === 'Escape' && sel >= 0) { e.preventDefault(); sel = -1; render(); return; }
    var dir = { ArrowLeft: [-1, true], ArrowRight: [1, true], ArrowUp: [-1, false], ArrowDown: [1, false] }[k];
    if (!dir) return;
    e.preventDefault();
    if (sel < 0) sel = 0;
    if (st.cars[sel].h !== dir[1]) { msgEl.textContent = 'This one slides ' + (st.cars[sel].h ? 'left and right.' : 'up and down.'); return; }
    if (!doMove(sel, st.pos[sel] + dir[0])) msgEl.textContent = 'That way is blocked.';
  });

  // ---- level picker ----
  var pkBand = 0;
  function openPicker() {
    pkBand = st && !st.lv.daily ? Math.floor(st.lv.n / P.PER_BAND) : Math.floor(set.n / P.PER_BAND);
    drawPicker();
    picker.classList.add('show');
    var cur = $('pk-grid').querySelector('[aria-current]') || $('pk-grid').firstChild;
    if (cur) cur.focus({ preventScroll: true });
  }
  function drawPicker() {
    var b = best(), bands = $('pk-bands'), grid = $('pk-grid'), total = 0;
    bands.textContent = '';
    P.BANDS.forEach(function (bd, k) {
      var btn = document.createElement('button');
      btn.className = 'btn'; btn.type = 'button'; btn.textContent = bd.name;
      btn.setAttribute('aria-pressed', k === pkBand ? 'true' : 'false');
      btn.addEventListener('click', function () { pkBand = k; drawPicker(); });
      bands.appendChild(btn);
    });
    grid.textContent = '';
    for (var j = 0; j < P.PER_BAND; j++) {
      var n = pkBand * P.PER_BAND + j, rec = b['L' + (n + 1)], btn = document.createElement('button');
      btn.className = 'btn lv' + (rec ? ' done' : ''); btn.type = 'button';
      btn.innerHTML = '<b>' + (n + 1) + '</b><span class="stars">' + (rec ? starText(rec.s) : '') + '</span>';
      btn.setAttribute('aria-label', 'Level ' + (n + 1) + (rec ? ', ' + rec.s + ' of 3 stars' : ''));
      if (st && !st.lv.daily && st.lv.n === n) btn.setAttribute('aria-current', 'true');
      btn.addEventListener('click', (function (n) { return function () { picker.classList.remove('show'); go(n); }; })(n));
      grid.appendChild(btn);
      if (rec) total += rec.s;
    }
    var bd = P.BANDS[pkBand];
    $('pk-sum').textContent = bd.name + ': par ' + P.level(pkBand * P.PER_BAND).par + ' to ' + P.level(pkBand * P.PER_BAND + P.PER_BAND - 1).par +
      ' moves. Stars ' + total + ' of ' + 3 * P.PER_BAND + '.';
  }

  // ---- buttons and keys ----
  $('undo').addEventListener('click', undo);
  $('reset').addEventListener('click', reset);
  $('hint').addEventListener('click', showHint);
  $('prev').addEventListener('click', function () { if (st && !st.lv.daily) go(st.lv.n - 1); });
  $('next').addEventListener('click', function () { if (st && !st.lv.daily) go(st.lv.n + 1); });
  $('levels').addEventListener('click', openPicker);
  $('daily').addEventListener('click', daily);
  $('pk-close').addEventListener('click', function () { picker.classList.remove('show'); });
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  $('resume').addEventListener('click', function () { setPaused(false); });
  $('ov-next').addEventListener('click', function () { if (st.lv.daily) go(set.n); else go(st.lv.n + 1); });
  $('ov-again').addEventListener('click', function () { start(st.lv.id); });
  $('ov-close').addEventListener('click', function () { overlay.classList.remove('show'); });
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (picker.classList.contains('show')) { if (e.key === 'Escape') picker.classList.remove('show'); return; }
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') overlay.classList.remove('show'); return; }
    if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && paused)) { e.preventDefault(); setPaused(!paused); }
    else if (e.key === 'u' || e.key === 'U') undo();
    else if (e.key === 'r' || e.key === 'R') reset();
    else if (e.key === 'h' || e.key === 'H') showHint();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPaused(true, true); });
  document.addEventListener('og:exit', function () { setPaused(true, true); save(); });
  window.addEventListener('pagehide', save);

  buildLot();
  if (load()) { drawCars(); if (!paused && !st.won) runClock(true); render(); }
  else go(first());
})();
