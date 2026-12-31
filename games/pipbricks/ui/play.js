// Pip Bricks play screen: the canvas loop, drag / keys input, the start / pause / clear / lost panel, the two modes
// (Levels, Rising), the level grid, saves in og.pipbricks.v1 and Stats. Rules: logic/engine.js; art: ui/art.js;
// effects: ui/fx.js (off with the Effects switch and reduced motion).
// Save: { v: 1, mode, at, best: { n: stars }, top: highest level cleared, rise: best Rising score, cur: world | null }.
(function () {
  'use strict';
  var KEY = 'og.pipbricks.v1';
  var E = window.PipBricks, L = window.PipBricksLevels, A = window.PipBricksArt, F = window.PipBricksFx;
  var COUNT = L.length;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('board'), g = canvas.getContext('2d'), wrap = $('wrap');
  var panel = $('panel'), pnTitle = $('pn-title'), pnText = $('pn-text'), pnStars = $('pn-stars');
  var goBtn = $('go'), goLabel = $('go-label'), againBtn = $('again'), pauseBtn = $('pause'), live = $('live');
  var grid = $('grid'), levelsEl = $('levels');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function calm() { return mq.matches || (window.FX && !FX.on()); }

  var sv = { v: 1, mode: 'levels', at: 1, best: {}, top: 0, rise: 0, cur: null };
  var s = null, mode = 'ready';   // ready | running | paused | over | win
  var input = { x: null, dir: 0, launch: false }, keys = {}, drag = false;
  var T = 0, last = 0, riseDy = 0, panelAt = 0, scale = 1;

  // ---- saving ----
  function load() {
    var o = null;
    try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) { o = null; }
    if (!o || o.v !== 1) return;
    sv.mode = o.mode === 'rise' ? 'rise' : 'levels';
    sv.best = o.best && typeof o.best === 'object' ? o.best : {};
    sv.top = Math.max(0, Math.min(COUNT, o.top | 0));
    sv.rise = Math.max(0, o.rise | 0);
    sv.at = Math.max(1, Math.min(unlocked(), o.at | 0 || 1));
    sv.cur = o.cur ? E.load(o.cur) : null;
  }
  function save() {
    sv.cur = s && s.launched && !s.over && !s.won ? E.save(s) : null;
    try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { /* not saved */ }
  }
  function unlocked() { return Math.min(COUNT, sv.top + 1); }

  // ---- flow ----
  function newWorld(m, n) {
    var seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
    s = m === 'rise' ? E.newGame('rise', 0, seed) : E.newGame('levels', n, seed, L);
    sv.mode = m; if (m === 'levels') sv.at = n;
    F.reset(); riseDy = 0;
  }
  function name() { return s.mode === 'rise' ? 'Rising' : 'Level ' + s.level; }
  function starText(n) { var t = ''; for (var i = 1; i <= 3; i++) t += i <= n ? '\u2605' : '<span class="off">\u2605</span>'; return t; }
  function setMode(m) {
    mode = m;
    panel.hidden = m === 'running';
    if (!panel.hidden) panelAt = performance.now();
    pauseBtn.disabled = m !== 'running' && m !== 'paused';
    pauseBtn.setAttribute('aria-pressed', m === 'paused' ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', m === 'paused' ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = m === 'paused' ? PLAY_ICON : PAUSE_ICON;
    againBtn.hidden = true; pnStars.innerHTML = '';
    if (m === 'ready') {
      pnTitle.textContent = name();
      pnText.textContent = s.mode === 'rise' ? 'Rows slide down. Keep them above the red line. Drag to move, tap to launch.'
        : (s.level === 1 ? 'Break every block. Drag to move the bat. Tap to launch.' : 'Break every block. ' + E.left(s) + ' to go.');
      goLabel.textContent = 'Start';
    } else if (m === 'paused') {
      pnTitle.textContent = 'Paused'; pnText.textContent = name() + '. Score ' + s.score + '.'; goLabel.textContent = 'Resume';
    } else if (m === 'over') {
      pnTitle.textContent = s.mode === 'rise' ? 'Run over' : 'Out of lives';
      pnText.textContent = s.mode === 'rise' ? 'Score ' + s.score + (s.score >= sv.rise && s.score > 0 ? '. Best yet!' : '. Best ' + sv.rise + '.') : name() + ': ' + E.left(s) + ' blocks were left.';
      goLabel.textContent = 'Try again';
    } else if (m === 'win') {
      var st = E.stars(s), lastLv = s.level >= COUNT;
      pnStars.innerHTML = starText(st); pnStars.setAttribute('aria-label', st + (st === 1 ? ' star' : ' stars'));
      pnTitle.textContent = name() + ' clear!';
      pnText.textContent = 'Score ' + s.score + '.' + (lastLv ? ' All ' + COUNT + ' levels cleared!' : '');
      goLabel.textContent = lastLv ? 'Level 1' : 'Next level';
      againBtn.hidden = false;
    }
    canvas.dataset.mode = m;
    live.textContent = panel.hidden ? '' : pnTitle.textContent + '. ' + pnText.textContent;
    if (!panel.hidden && !levelsEl.contains(document.activeElement)) goBtn.focus({ preventScroll: true });
    hud(); save(); kick();
  }
  function start(m, n) { newWorld(m, n); setMode('ready'); buildGrid(); modeButtons(); }
  function go() {
    if (mode === 'ready' || mode === 'paused') setMode('running');
    else if (mode === 'over') { newWorld(s.mode, s.level); setMode('running'); }
    else if (mode === 'win') { newWorld('levels', s.level >= COUNT ? 1 : s.level + 1); setMode('running'); buildGrid(); }
  }
  function pause() { if (mode === 'running') { drag = false; setMode('paused'); } }

  function ended() {
    var FX = window.FX;
    if (s.won) {
      var st = E.stars(s), n = s.level;
      sv.best[n] = Math.max(sv.best[n] || 0, st);
      sv.top = Math.max(sv.top, n);
      sv.at = Math.min(COUNT, n + 1);
      if (window.Stats) Stats.record('pipbricks', { result: 'win', score: n, level: 'levels', extra: { bricks: s.broken, stars: st } });
      if (FX && st === 3) FX.confetti(40);
      if (FX) FX.vibrate(30);
      setTimeout(function () { if (s.won) setMode('win'); }, 700);
    } else {
      if (s.mode === 'rise') {
        var best = s.score > sv.rise;
        if (best) sv.rise = s.score;
        if (window.Stats) Stats.record('pipbricks', { result: 'end', score: s.score, level: 'rise', extra: { bricks: s.broken } });
      } else if (window.Stats) Stats.record('pipbricks', { result: 'loss', level: 'levels', extra: { bricks: s.broken } });
      if (FX) FX.vibrate(40);
      setTimeout(function () { if (s.over) setMode('over'); }, 700);
    }
    mode = 'end'; canvas.dataset.mode = 'end';
    save(); buildGrid(); modeButtons();
  }

  // ---- loop ----
  var raf = 0;
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0;
    var dt = last ? Math.min(1 / 30, (now - last) / 1000) : 0;
    last = now; T += dt;
    var moving = false;
    if (mode === 'running') {
      input.dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
      if (input.dir) input.x = null;
      var before = s.lives;
      E.step(s, dt, input);
      input.launch = false;
      if (s.lives < before && window.FX) FX.vibrate(25);
      if (s.won || s.over) ended();
      moving = true;
    } else if (mode === 'end') { E.step(s, dt, {}); moving = true; }
    var c = calm();
    s.fx.forEach(function (f) { if (f.type === 'rise' && !f.seen) { f.seen = 1; riseDy = c ? 0 : E.CELL_H; } });
    if (riseDy > 0) { riseDy = Math.max(0, riseDy - dt * E.CELL_H / 0.28); moving = true; }
    F.take(s, c);
    if (F.step(dt)) moving = true;
    if (s.fx.length) moving = moving || mode !== 'ready';
    render();
    hud();
    if (moving) raf = requestAnimationFrame(frame);
  }

  // ---- drawing ----
  function resize() {
    var r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    scale = canvas.width / E.W;
    render();
  }
  function render() {
    if (!s) return;
    var c = calm(), o = c ? [0, 0] : F.offset(T);
    g.setTransform(scale, 0, 0, canvas.height / E.H, o[0] * scale, o[1] * scale);
    A.draw(g, s, { T: T, scale: scale, riseDy: riseDy });
    F.draw(g, s, c);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  var hudKey = '';
  function hud() {
    if (!s) return;
    var k = s.mode + s.level + '|' + s.score + '|' + s.lives;
    if (k === hudKey) return;
    hudKey = k;
    $('lv-label').textContent = s.mode === 'rise' ? 'Mode' : 'Level';
    $('lv').textContent = s.mode === 'rise' ? 'Rising' : String(s.level);
    $('score').textContent = String(s.score);
    var n = Math.max(0, s.lives), h = $('lives');
    h.textContent = n > 3 ? '\u2665\u00d7' + n : new Array(n + 1).join('\u2665');
    h.setAttribute('aria-label', n + (n === 1 ? ' life' : ' lives'));
    canvas.dataset.score = String(s.score); canvas.dataset.left = String(E.left(s)); canvas.dataset.lives = String(n);
  }

  // ---- level grid and mode buttons ----
  function buildGrid() {
    var top = unlocked(), stars = 0;
    grid.textContent = '';
    for (var n = 1; n <= COUNT; n++) {
      var b = document.createElement('button'), st = sv.best[n] || 0;
      stars += st;
      b.type = 'button'; b.className = 'lvb' + (st ? ' done' : '') + (s && s.mode === 'levels' && s.level === n ? ' cur' : '');
      b.dataset.n = String(n); b.disabled = n > top;
      b.innerHTML = '<span>' + n + '</span><small>' + (st ? starText(st) : '&nbsp;') + '</small>';
      b.setAttribute('aria-label', 'Level ' + n + (n > top ? ', locked' : st ? ', ' + st + (st === 1 ? ' star' : ' stars') : ''));
      grid.appendChild(b);
    }
    $('levels-sum').textContent = sv.top + ' of ' + COUNT + ', ' + stars + ' \u2605';
  }
  function modeButtons() {
    $('m-levels').setAttribute('aria-pressed', s.mode === 'levels' ? 'true' : 'false');
    $('m-rise').setAttribute('aria-pressed', s.mode === 'rise' ? 'true' : 'false');
    $('rise-best').textContent = sv.rise ? 'best ' + sv.rise : '';
  }
  grid.addEventListener('click', function (e) {
    var b = e.target.closest('.lvb');
    if (!b || b.disabled) return;
    start('levels', +b.dataset.n);
    levelsEl.open = false;
    wrap.scrollIntoView({ block: 'nearest' });
  });
  $('m-levels').addEventListener('click', function () { if (s.mode !== 'levels' || mode === 'over' || mode === 'win') start('levels', sv.at); });
  $('m-rise').addEventListener('click', function () { if (s.mode !== 'rise' || mode === 'over' || mode === 'win') start('rise', 0); });

  // ---- input ----
  function boardX(e) { var r = canvas.getBoundingClientRect(); return (e.clientX - r.left) / r.width * E.W; }
  wrap.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || e.target.closest('button, a')) return;
    if (mode === 'ready') { setMode('running'); }
    if (mode !== 'running') return;
    e.preventDefault();
    drag = true; input.x = boardX(e); input.launch = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
    kick();
  });
  canvas.addEventListener('pointermove', function (e) {
    if (mode !== 'running') return;
    if (drag || e.pointerType === 'mouse') { input.x = boardX(e); keys.l = keys.r = 0; }
  });
  canvas.addEventListener('pointerup', function () { drag = false; });
  canvas.addEventListener('pointercancel', function () { drag = false; });
  var KEYS = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' };
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (k === 'p' || k === 'P' || k === 'Escape') {
      if (mode === 'running') { e.preventDefault(); pause(); } else if (mode === 'paused') { e.preventDefault(); setMode('running'); }
      return;
    }
    if (KEYS[k] && mode === 'running') { e.preventDefault(); keys[KEYS[k]] = 1; kick(); return; }
    if (k === ' ' || k === 'Spacebar') {
      var a = document.activeElement;
      if (mode !== 'running' && a && a !== document.body && a.closest && a.closest('button, a, summary, input, select')) return;
      e.preventDefault();
      if (mode === 'ready') setMode('running');
      if (mode === 'running') { input.launch = true; kick(); }
    }
  });
  document.addEventListener('keyup', function (e) { if (KEYS[e.key]) keys[KEYS[e.key]] = 0; });
  goBtn.addEventListener('click', function () {
    if ((mode === 'over' || mode === 'win') && performance.now() - panelAt < 300) return;   // a stray second tap
    go();
  });
  againBtn.addEventListener('click', function () { if (mode === 'win') { newWorld('levels', s.level); setMode('running'); buildGrid(); } });
  pauseBtn.addEventListener('click', function () { if (mode === 'running') pause(); else if (mode === 'paused') setMode('running'); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { pause(); save(); } });
  window.addEventListener('blur', pause);
  window.addEventListener('pagehide', function () { pause(); save(); });
  document.addEventListener('og:exit', function () { pause(); save(); });
  window.addEventListener('resize', resize);
  if (mq.addEventListener) mq.addEventListener('change', function () { render(); });

  // Read-only view (and a test hook) for the browser test.
  E.ui = { get mode() { return mode; }, get s() { return s; }, get sv() { return sv; },
    set: function (w) { s = w; F.reset(); setMode('running'); } };

  // ---- start ----
  load();
  if (sv.cur) { s = sv.cur; setMode('paused'); }
  else { newWorld(sv.mode, sv.mode === 'rise' ? 0 : sv.at); setMode('ready'); }
  buildGrid(); modeButtons();
  resize();
})();
