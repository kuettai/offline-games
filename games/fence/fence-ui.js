// Hem In: the page. An SVG hex board; tap (or arrows + Enter) to fence a hex, then the runner steps.
// One Undo a game, New / Daily / a board code, Easy / Hard, Pause (P, and when the page is hidden).
// Saved after every turn (og.fence.v1: code, start fences, your fences) and reopened paused.
(function () {
  'use strict';
  var F = window.Fence;
  var KEY = 'og.fence.v1', SET_KEY = 'og.fence.set.v1', BEST_KEY = 'og.fence.best.v1';
  function $(id) { return document.getElementById(id); }
  var boardEl = $('board'), msgEl = $('msg'), panel = $('panel'), overlay = $('overlay');
  var pauseBtn = $('pause'), undoBtn = $('undo');
  var PAUSE_ICON = pauseBtn.innerHTML;
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var NS = 'http://www.w3.org/2000/svg';

  // Geometry: pointy-top hexes, odd rows half a hex to the right.
  var S = 10, W = Math.sqrt(3) * S, RH = 1.5 * S, PAD = 2;
  var VW = F.N * W + W / 2 + 2 * PAD, VH = (F.N - 1) * RH + 2 * S + 2 * PAD;
  function cx(i) { var r = Math.floor(i / F.N), c = i % F.N; return PAD + W / 2 + c * W + (r % 2 ? W / 2 : 0); }
  function cy(i) { return PAD + S + Math.floor(i / F.N) * RH; }
  function hexPts(x, y, s) {
    var p = [];
    for (var k = 0; k < 6; k++) { var a = Math.PI / 180 * (60 * k - 30); p.push((x + s * Math.cos(a)).toFixed(2) + ',' + (y + s * Math.sin(a)).toFixed(2)); }
    return p.join(' ');
  }
  function el(name, attrs) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  var set = { level: 'easy' }, st = null, paused = false, recorded = false, elapsed = 0, since = 0, focus = -1, hexes = [], posts = [];
  var runnerG;
  try { var s0 = JSON.parse(localStorage.getItem(SET_KEY)); if (s0 && F.LEVELS[s0.level]) set.level = s0.level; } catch (e) { /* defaults */ }

  // ---- build the board once ----
  function build() {
    boardEl.setAttribute('viewBox', '0 0 ' + VW.toFixed(2) + ' ' + VH.toFixed(2));
    for (var i = 0; i < F.SIZE; i++) {
      var x = cx(i), y = cy(i);
      var p = el('polygon', { points: hexPts(x, y, S - 0.6), 'class': 'hx' + (F.isEdge(i) ? ' edge' : ''), 'data-i': i });
      boardEl.appendChild(p);
      hexes.push(p);
      if (F.isEdge(i)) boardEl.appendChild(el('polygon', { points: hexPts(x, y, S - 2.6), 'class': 'hx edge-ring' }));
      // Fence posts: two short uprights and a rail, drawn only on fenced hexes.
      var g = el('path', { d: 'M' + (x - 3) + ' ' + (y + 3.5) + 'v-7M' + (x + 3) + ' ' + (y + 3.5) + 'v-7M' + (x - 4.5) + ' ' + (y - 1) + 'h9', 'class': 'post' });
      g.style.display = 'none';
      boardEl.appendChild(g);
      posts.push(g);
    }
    runnerG = el('g', { 'class': 'runner' });
    runnerG.appendChild(el('ellipse', { 'class': 'ear', cx: -2.4, cy: -6.2, rx: 1.5, ry: 3.6, transform: 'rotate(-14 -2.4 -6.2)' }));
    runnerG.appendChild(el('ellipse', { 'class': 'ear', cx: 2.4, cy: -6.2, rx: 1.5, ry: 3.6, transform: 'rotate(14 2.4 -6.2)' }));
    runnerG.appendChild(el('circle', { 'class': 'body', cx: 0, cy: 0.8, r: 5.2 }));
    runnerG.appendChild(el('circle', { 'class': 'eye', cx: -1.8, cy: 0, r: 0.8 }));
    runnerG.appendChild(el('circle', { 'class': 'eye', cx: 1.8, cy: 0, r: 0.8 }));
    boardEl.appendChild(runnerG);
  }

  // ---- clock: counts while a game is going and not paused ----
  function now() { return Date.now(); }
  function tick() { if (since) { elapsed += now() - since; since = now(); } }
  function runClock(on) { tick(); since = on ? now() : 0; }

  // ---- save ----
  function save() {
    if (!st) return;
    tick();
    var o = F.encode(st);
    o.elapsed = elapsed; o.paused = paused; o.recorded = recorded; o.result = st.result;
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* not saved */ }
  }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY));
      var s = F.decode(o);
      if (!s) return false;
      st = s; elapsed = +o.elapsed || 0; recorded = !!o.recorded;
      paused = !st.result && st.moves.length > 0;  // a game in progress opens paused
      return true;
    } catch (e) { return false; }
  }
  function best() { try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch (e) { return {}; } }

  // ---- draw ----
  function render() {
    var L = F.LEVELS[st.level], over = !!st.result;
    $('lvl').textContent = L.name;
    $('code').textContent = st.code;
    $('daily-tag').hidden = !st.daily;
    $('count').textContent = String(st.moves.length);
    var out = F.stepsOut(st);
    $('out').textContent = st.result === 'lose' ? '0' : out === Infinity ? '\u2013' : String(out);
    $('lv-easy').setAttribute('aria-pressed', set.level === 'easy' ? 'true' : 'false');
    $('lv-hard').setAttribute('aria-pressed', set.level === 'hard' ? 'true' : 'false');
    var last = st.moves.length ? st.moves[st.moves.length - 1] : -1;
    for (var i = 0; i < F.SIZE; i++) {
      var f = st.fence[i], c = 'hx' + (F.isEdge(i) ? ' edge' : '') + (f ? ' fence' : '') + (f === 2 ? ' start' : '') +
        (i === last ? ' last' : '') + (i === focus && !over && !paused ? ' focus' : '');
      if (hexes[i].getAttribute('class') !== c) hexes[i].setAttribute('class', c);
      posts[i].style.display = f ? '' : 'none';
    }
    var at = st.runner;
    runnerG.style.transform = 'translate(' + cx(at).toFixed(2) + 'px,' + cy(at).toFixed(2) + 'px)';
    runnerG.setAttribute('class', 'runner' + (st.result === 'win' ? ' caught' : st.result === 'lose' ? ' out' : ''));
    msgEl.className = 'msg' + (st.result ? ' ' + st.result : '');
    if (st.result === 'win') msgEl.textContent = 'Hemmed in with ' + st.moves.length + ' fences. You win!';
    else if (st.result === 'lose') msgEl.textContent = 'It got to the edge. Try the same board again?';
    else if (!st.moves.length) msgEl.textContent = 'Tap a hex to put a fence. Then the runner steps to the edge.';
    else if (out === Infinity) msgEl.textContent = 'It cannot get out. Fence it in until it cannot step.';
    else msgEl.textContent = 'It needs ' + out + (out === 1 ? ' step' : ' steps') + ' to get out.';
    undoBtn.disabled = paused || !F.canUndo(st);
    $('undo-n').textContent = st.undoUsed ? '0' : '1';
    pauseBtn.disabled = over || !st.moves.length;
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    panel.hidden = !paused;
    if (paused) $('pn-text').textContent = L.name + ' \u00b7 ' + st.code + ' \u00b7 ' + st.moves.length + ' fences so far.';
    boardEl.setAttribute('data-moves', String(st.moves.length));
    boardEl.setAttribute('data-runner', String(st.runner));
    boardEl.setAttribute('data-result', st.result || '');
  }

  // ---- play ----
  function start(code) {
    var s = F.create(code);
    if (!s) return false;
    st = s; paused = false; recorded = false; elapsed = 0; focus = -1;
    set.level = s.level; saveSet();
    overlay.classList.remove('show');
    runClock(true);
    save(); render();
    return true;
  }
  function finish() {
    runClock(false);
    if (!recorded) {
      recorded = true;
      var won = st.result === 'win', b = best(), n = st.moves.length, newBest = false;
      if (won && !(b[st.level] <= n)) { newBest = b[st.level] != null; b[st.level] = n; try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) { /* ignore */ } }
      if (window.Stats) Stats.record('fence', { result: won ? 'win' : 'loss', timeMs: won ? elapsed : 0, level: st.level, daily: st.daily,
        extra: { fences: n, daily: st.daily ? 1 : 0 } });
      var fewest = best()[st.level];
      $('ov-title').textContent = won ? 'Hemmed in!' : 'It got away';
      $('ov-text').textContent = won ? n + ' fences on ' + F.LEVELS[st.level].name + (newBest ? '. Fewest yet!' : fewest != null ? '. Fewest: ' + fewest + '.' : '.')
        : 'It reached the edge after ' + n + ' fences.';
      setTimeout(function () {
        overlay.classList.add('show');
        $('ov-new').focus({ preventScroll: true });
      }, window.FX && FX.on() ? 500 : 0);
      if (won && window.FX) { FX.confetti(70); FX.pop(boardEl); }
      if (won && window.FX && newBest) FX.badge($('count'), 'Fewest!', { place: 'near' });
    }
    save();
  }
  function place(i) {
    if (!st || paused || st.result) return;
    var r = F.place(st, i);
    if (!r.ok) return;
    if (!since) runClock(true);
    focus = -1;
    render();
    if (st.result) finish(); else save();
  }
  function undo() {
    if (paused || !F.undo(st)) return;
    save(); render();
  }
  function setPaused(v, quiet) {
    if (!st || st.result || !st.moves.length) v = false;
    if (v === paused) { if (v) save(); return; }
    paused = v;
    runClock(!v && !st.result);
    save(); render();
    if (!quiet) (paused ? $('resume') : pauseBtn).focus({ preventScroll: true });
  }
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }
  function newBoard(level) { start(F.randomCode(level || set.level)); }
  function daily(level) {
    var code = F.dailyCode(level || set.level);
    if (st && st.code === code) { overlay.classList.remove('show'); setPaused(false, true); render(); return; }  // already open
    start(code);
  }
  function setLevel(lv) {
    if (lv === set.level && st && st.level === lv) return;
    set.level = lv; saveSet();
    if (st && st.daily) daily(lv); else newBoard(lv);
  }

  // ---- input ----
  function svgPoint(e) {
    var m = boardEl.getScreenCTM();
    if (!m) return null;
    var p = boardEl.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(m.inverse());
  }
  // The nearest open hex whose centre is within 0.8 hex of the tap (a tap on a fence does nothing).
  function hexAt(e) {
    var p = svgPoint(e);
    if (!p) return -1;
    var best = -1, bd = 0.64 * W * W;
    for (var i = 0; i < F.SIZE; i++) {
      if (!F.canPlace(st, i)) continue;
      var dx = cx(i) - p.x, dy = cy(i) - p.y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  boardEl.addEventListener('click', function (e) { if (st) place(hexAt(e)); });
  boardEl.setAttribute('tabindex', '0');
  boardEl.addEventListener('keydown', function (e) {
    if (!st || paused || st.result) return;
    var r, c, k = e.key;
    if (focus < 0) focus = st.runner;
    r = Math.floor(focus / F.N); c = focus % F.N;
    if (k === 'ArrowLeft') c = Math.max(0, c - 1);
    else if (k === 'ArrowRight') c = Math.min(F.N - 1, c + 1);
    else if (k === 'ArrowUp') r = Math.max(0, r - 1);
    else if (k === 'ArrowDown') r = Math.min(F.N - 1, r + 1);
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); place(focus); return; }
    else return;
    e.preventDefault();
    focus = r * F.N + c;
    render();
  });
  undoBtn.addEventListener('click', undo);
  $('new').addEventListener('click', function () { newBoard(); });
  $('daily').addEventListener('click', function () { daily(); });
  $('lv-easy').addEventListener('click', function () { setLevel('easy'); });
  $('lv-hard').addEventListener('click', function () { setLevel('hard'); });
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  $('resume').addEventListener('click', function () { setPaused(false); });
  $('ov-new').addEventListener('click', function () { newBoard(); });
  $('ov-again').addEventListener('click', function () { start(st.code); });
  $('ov-close').addEventListener('click', function () { overlay.classList.remove('show'); });
  function playCode() {
    var p = F.parseCode($('code-in').value);
    $('code-err').textContent = p ? '' : 'Codes look like E-04213 (Easy) or H-04213 (Hard).';
    if (p) { start(p.code); $('code-in').value = ''; }
  }
  $('play-code').addEventListener('click', playCode);
  $('code-in').addEventListener('keydown', function (e) { if (e.key === 'Enter') playCode(); });
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') overlay.classList.remove('show'); return; }
    if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && paused)) { e.preventDefault(); setPaused(!paused); }
    else if (e.key === 'u' || e.key === 'U') undo();
    else if (e.key === 'n' || e.key === 'N') newBoard();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPaused(true, true); });
  document.addEventListener('og:exit', function () { setPaused(true, true); save(); });
  window.addEventListener('pagehide', save);

  build();
  if (load()) { if (!paused && !st.result) runClock(true); render(); }
  else newBoard();
})();
