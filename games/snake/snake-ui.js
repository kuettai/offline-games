// Snake UI: canvas drawing, a fixed-step requestAnimationFrame loop, swipe and
// keys, pause (button, P, Esc, and on its own when the page is hidden),
// settings (speed, walls or wrap, speeds up), best score per speed via Stats.
// Each start and resume counts 3-2-1 first; new players start on Slow.
(function () {
  'use strict';
  var KEY = 'og.snake.v1';
  var SET_KEY = 'og.snake.settings';
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('board'), ctx = canvas.getContext('2d'), wrapEl = $('wrap');
  var scoreEl = $('score'), bestEl = $('best'), pauseBtn = $('pause'), live = $('live');
  var panel = $('panel'), pnTitle = $('pn-title'), pnText = $('pn-text'), goBtn = $('go'), goLabel = $('go-label');
  var speedSel = $('speed'), edgesSel = $('edges'), growBtn = $('grow');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';

  var set = { speed: 'slow', wrap: false, grow: false };  // new players start gentle
  var st = null;            // Snake state
  var mode = 'ready';       // ready | count | running | paused | over
  var countEl = $('count'), countEnd = 0, countShown = 0;
  var acc = 0, last = 0;
  var colors = {};

  // ---- settings and saving ----
  try {
    var s0 = JSON.parse(localStorage.getItem(SET_KEY));
    if (s0 && Snake.SPEEDS[s0.speed]) set.speed = s0.speed;
    if (s0) { set.wrap = !!s0.wrap; set.grow = !!s0.grow; }
  } catch (e) { /* defaults */ }
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }
  // A paused game is saved, so closing the app and coming back carries on.
  function saveGame() {
    try {
      if (st && mode === 'paused') localStorage.setItem(KEY, JSON.stringify({ st: st, set: set }));
      else localStorage.removeItem(KEY);
    } catch (e) { /* ignore */ }
  }
  function loadGame() {
    try {
      var g = JSON.parse(localStorage.getItem(KEY));
      if (g && g.st && Array.isArray(g.st.snake) && g.st.snake.length && !g.st.over &&
        g.set && g.set.speed === set.speed && !!g.set.wrap === set.wrap && !!g.set.grow === set.grow) return g.st;
    } catch (e) { /* corrupt: start fresh */ }
    return null;
  }

  function best() {
    var b = Stats.summary('snake').best[set.speed];
    return b && b.score > 0 ? b.score : 0;
  }

  // ---- game flow ----
  function newGame() {
    if (st && st.steps > 0 && !st.over) recordGame();  // a game left mid-way still counts
    st = Snake.create({ wrap: set.wrap });
    bestAtStart = best(); bestFlashed = false;
    canvas.dataset.steps = '0';
    setMode('ready');
  }
  // Effects only (after the step, outside the game state): flecks where the apple was,
  // and Best flashes once when this game passes the best it started with.
  var bestAtStart = 0, bestFlashed = false;
  function ate() {
    var FX = window.FX;
    if (!FX) return;
    var r = canvas.getBoundingClientRect(), c = (r.width - 6) / st.size, h = st.snake[0];
    FX.burst({ x: r.left + 3 + (h[0] + .5) * c, y: r.top + 3 + (h[1] + .5) * c }, 10, 0.7);
    if (!bestFlashed && bestAtStart > 0 && st.apples > bestAtStart) { bestFlashed = true; FX.flash(bestEl.parentNode); FX.vibrate(20); }
  }
  function recordGame() {
    Stats.record('snake', { result: 'end', score: st.apples, level: set.speed, extra: { apples: st.apples } });
  }

  function setMode(m) {
    mode = m;
    var paused = m === 'paused';
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = m === 'ready' || m === 'over';
    panel.hidden = m === 'running' || m === 'count';
    countEl.hidden = m !== 'count';
    if (m === 'count') { countEnd = 0; countShown = 0; showCount(Snake.COUNT); canvas.focus({ preventScroll: true }); }
    if (m === 'ready') { pnTitle.textContent = 'Snake'; pnText.textContent = 'Eat the red apples. Do not hit ' + (set.wrap ? 'yourself.' : 'the walls or yourself.'); goLabel.textContent = 'Start'; }
    if (m === 'paused') { pnTitle.textContent = 'Paused'; pnText.textContent = 'Score ' + st.apples + '.'; goLabel.textContent = 'Resume'; }
    if (m === 'over') {
      var b = best();
      pnTitle.textContent = 'Game over';
      pnText.textContent = 'Score ' + st.apples + '. Best ' + b + ' (' + speedSel.options[speedSel.selectedIndex].text + ').';
      goLabel.textContent = 'Play again';
    }
    if (m !== 'running' && m !== 'count' && document.activeElement !== speedSel && document.activeElement !== edgesSel) goBtn.focus({ preventScroll: true });
    if (m === 'running') { last = 0; acc = 0; canvas.focus({ preventScroll: true }); }
    live.textContent = m === 'running' || m === 'count' ? '' : pnTitle.textContent + '. ' + pnText.textContent;
    saveGame();
    renderScore();
    draw();
  }

  function start() { if (mode === 'ready' || mode === 'paused') setMode('count'); else if (mode === 'over') { newGame(); setMode('count'); } }
  function pause() { if (mode === 'running' || mode === 'count') setMode('paused'); }
  function showCount(n) {
    if (n === countShown) return;
    countShown = n;
    countEl.textContent = String(n);
    countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop');
  }

  function tick(t) {
    requestAnimationFrame(tick);
    if (mode === 'count') {
      // 3-2-1 on the frame clock, then the snake moves.
      if (!countEnd) countEnd = t + Snake.COUNT * Snake.COUNT_MS;
      var left = countEnd - t;
      if (left <= 0) setMode('running');
      else showCount(Math.ceil(left / Snake.COUNT_MS));
      return;
    }
    if (mode !== 'running') return;
    if (!last) { last = t; return; }
    // Fixed step: the snake moves every stepMs, whatever the frame rate.
    acc += Math.min(250, t - last);
    last = t;
    var ms = Snake.pace(set.speed, set.grow, st.apples), moved = false;
    while (acc >= ms && mode === 'running') {
      acc -= ms;
      var ev = Snake.step(st);
      moved = true;
      canvas.dataset.steps = String(st.steps);
      if (ev === 'eat') { renderScore(); ate(); }
      if (ev === 'die' || ev === 'full') { recordGame(); setMode('over'); }
      ms = Snake.pace(set.speed, set.grow, st.apples);
    }
    if (moved) draw();
  }

  // ---- drawing ----
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    ['--fg', '--card', '--line', '--spot', '--bg'].forEach(function (k) { colors[k] = cs.getPropertyValue(k).trim(); });
  }
  function resize() {
    var r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    var w = Math.max(1, Math.round((r.width - 6) * dpr));
    canvas.width = w; canvas.height = w;
    draw();
  }
  function draw() {
    if (!st) return;
    var w = canvas.width, n = st.size, c = w / n;
    ctx.fillStyle = colors['--card'];
    ctx.fillRect(0, 0, w, w);
    // Faint dots mark the grid, like squared paper.
    ctx.fillStyle = colors['--line'];
    for (var x = 1; x < n; x++) for (var y = 1; y < n; y++) ctx.fillRect(x * c - 1, y * c - 1, 2, 2);
    if (st.food) {
      ctx.fillStyle = colors['--spot'];
      ctx.beginPath();
      ctx.arc((st.food[0] + .5) * c, (st.food[1] + .5) * c, c * .36, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = colors['--fg'];
    var g = Math.max(1, c * .08);
    st.snake.forEach(function (p) { ctx.fillRect(p[0] * c + g, p[1] * c + g, c - 2 * g, c - 2 * g); });
    // Eyes on the head show which way it is going.
    var h = st.snake[0], d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[st.dir];
    ctx.fillStyle = colors['--card'];
    var cx = (h[0] + .5) * c, cy = (h[1] + .5) * c, e = c * .1;
    [-1, 1].forEach(function (s) {
      ctx.beginPath();
      ctx.arc(cx + d[0] * c * .18 + d[1] * s * c * .2, cy + d[1] * c * .18 - d[0] * s * c * .2, e, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  function renderScore() {
    scoreEl.textContent = st ? st.apples : 0;
    bestEl.textContent = best();
  }

  // ---- input ----
  var KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
  function steer(dir) {
    if (mode === 'paused') return;
    if (mode !== 'running' && mode !== 'count') start();
    Snake.turn(st, dir);
  }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.tagName === 'SELECT') return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'p' || k === 'Escape') { e.preventDefault(); if (mode === 'running' || mode === 'count') pause(); else if (mode === 'paused') start(); return; }
    var dir = KEYS[k];
    if (dir) { e.preventDefault(); steer(dir); }
  });
  // Swipe: turn as soon as the finger has moved 18px, then measure again from there.
  var sp = null;
  wrapEl.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button')) return;
    sp = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  wrapEl.addEventListener('pointermove', function (e) {
    if (!sp || e.pointerId !== sp.id) return;
    var dx = e.clientX - sp.x, dy = e.clientY - sp.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    sp.x = e.clientX; sp.y = e.clientY;
  });
  ['pointerup', 'pointercancel'].forEach(function (t) { wrapEl.addEventListener(t, function () { sp = null; }); });
  // The on-screen pad under the board (js/pad.js): a tap steers like a key.
  if (window.Pad) Pad.mount(document.getElementById('pad'), { onDir: steer, name: 'Steer' });
  document.addEventListener('og:pad', function () { requestAnimationFrame(resize); });

  goBtn.addEventListener('click', start);
  pauseBtn.addEventListener('click', function () { if (mode === 'running' || mode === 'count') pause(); else start(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') pause(); });
  window.addEventListener('blur', pause);
  window.addEventListener('pagehide', pause);
  document.addEventListener('og:exit', pause);

  function applySettings() {
    speedSel.value = set.speed;
    edgesSel.value = set.wrap ? 'wrap' : 'walls';
    growBtn.setAttribute('aria-pressed', set.grow ? 'true' : 'false');
  }
  function changed() {
    set.speed = speedSel.value;
    set.wrap = edgesSel.value === 'wrap';
    saveSet();
    applySettings();
    newGame();
  }
  speedSel.addEventListener('change', changed);
  edgesSel.addEventListener('change', changed);
  growBtn.addEventListener('click', function () { set.grow = !set.grow; changed(); });

  window.addEventListener('themechange', function () { readColors(); draw(); });  // js/theme.js
  window.addEventListener('resize', resize);

  // ---- start ----
  canvas.tabIndex = -1;
  readColors();
  applySettings();
  var saved = loadGame();
  if (saved) { st = saved; bestAtStart = best(); canvas.dataset.steps = String(st.steps); setMode('paused'); }
  else newGame();
  resize();
  requestAnimationFrame(tick);
})();
