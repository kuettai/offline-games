// Tack Wheel UI: canvas drawing, a requestAnimationFrame loop (the wheel's own
// clock only runs while you play, so the same level always turns the same way),
// one tap anywhere fires, pause (button, P, Esc, and on its own when the page is
// hidden), 100 levels + Daily, stars, saves in og.tackwheel.v1 (TackWheel.readSave).
// Reduced motion: the wheel turns at 60% speed and nothing shakes.
(function () {
  'use strict';
  var KEY = 'og.tackwheel.v1';
  var T = TackWheel, G = T.GEO;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('board'), ctx = canvas.getContext('2d'), wrap = $('wrap'), main = $('tw');
  var lvEl = $('lv'), leftEl = $('left'), triesEl = $('tries'), pauseBtn = $('pause'), msgEl = $('msg');
  var panel = $('panel'), pnTitle = $('pn-title'), pnText = $('pn-text'), pnStars = $('pn-stars');
  var goBtn = $('go'), goLabel = $('go-label'), againBtn = $('again'), live = $('live');
  var grid = $('grid'), levelsEl = $('levels');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';

  if (window.Stats && !Stats.get(T.STATS.id)) Stats.register(T.STATS);

  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function speed() { return mq.matches ? 0.6 : 1; }

  var sv = T.blankSave(), lv = null, st = null, fails = 0;
  var mode = 'ready';      // ready | running | paused | fail | win
  var fly = null, queued = false, lastFrame = 0, shot = null, colors = {}, panelAt = 0;

  // ---- saving ----
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    sv = T.readSave(raw);
    var at = 0;
    try { at = +(JSON.parse(raw) || {}).at || 0; } catch (e) { at = 0; }
    sv.at = at >= 1 && at <= T.unlocked(sv) ? at : T.unlocked(sv);
  }
  function save() {
    if (st && lv && mode !== 'win') {
      sv.cur = { lv: lv.day ? 'daily' : lv.num, day: lv.day, fails: fails, t: Math.round(st.t * 1000) / 1000,
        pins: mode === 'fail' ? [] : st.pins.filter(function (p) { return !p.pre; }).map(function (p) { return p.a; }) };
      if (mode === 'fail') sv.cur.t = 0;
    }
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, best: sv.best, days: sv.days, cur: sv.cur, at: sv.at, paused: mode === 'paused' })); } catch (e) { /* not saved */ }
  }

  // ---- levels ----
  function today() { return T.dayKey(new Date()); }
  function begin(level, keepFails) {
    lv = level; st = T.create(lv); fails = keepFails || 0; fly = null; queued = false; shot = null;
    if (!lv.day) sv.at = lv.num;
    setMode('ready');
  }
  function playLevel(n) { begin(T.level(n)); }
  function playDaily() {
    var k = today();
    if (sv.cur && sv.cur.lv === 'daily' && sv.cur.day === k && !(lv && lv.day === k)) { restore(sv.cur); return; }
    if (lv && lv.day === k && (mode === 'ready' || mode === 'paused' || mode === 'fail')) { if (mode === 'paused') setMode('running'); return; }
    begin(T.daily(k));
  }
  function restore(cur) {
    var r = T.resume(cur);
    lv = r.lv; st = r.st; fails = cur.fails; fly = null; queued = false; shot = null;
    setMode(st.placed > 0 || st.t > 0 ? 'paused' : 'ready');
  }
  function name() { return lv.day ? 'Daily' : 'Level ' + lv.num; }
  function starText(n) { var s = ''; for (var i = 1; i <= 3; i++) s += i <= n ? '\u2605' : '<span class="off">\u2605</span>'; return s; }

  // ---- flow ----
  function setMode(m) {
    mode = m;
    var showPanel = m !== 'running';
    panel.hidden = !showPanel;
    panel.classList.toggle('see', m === 'fail' || m === 'win');  // the wheel shows through: see the miss
    if (showPanel) panelAt = performance.now();
    pauseBtn.disabled = m !== 'running' && m !== 'paused';
    pauseBtn.setAttribute('aria-pressed', m === 'paused' ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', m === 'paused' ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = m === 'paused' ? PLAY_ICON : PAUSE_ICON;
    againBtn.hidden = true;
    pnStars.innerHTML = '';
    if (m === 'ready') {
      pnTitle.textContent = name();
      pnText.textContent = 'Place ' + lv.n + ' tacks. Do not touch the others.' + (lv.pre.length ? ' ' + lv.pre.length + ' are in already.' : '');
      goLabel.textContent = 'Start';
    }
    if (m === 'paused') { pnTitle.textContent = 'Paused'; pnText.textContent = name() + '. ' + st.left + ' tacks left.'; goLabel.textContent = 'Resume'; }
    if (m === 'fail') { pnTitle.textContent = 'Missed'; pnText.textContent = 'Your tack touched another one.'; goLabel.textContent = 'Try again'; }
    if (m === 'running') { lastFrame = 0; msgEl.textContent = 'Tap anywhere to fire.'; }
    else msgEl.textContent = '';
    if (showPanel && m !== 'win' && !levelsEl.contains(document.activeElement)) goBtn.focus({ preventScroll: true });
    live.textContent = showPanel && m !== 'win' ? pnTitle.textContent + '. ' + pnText.textContent : '';
    canvas.dataset.mode = m;
    save();
    render();
  }
  function go() {
    if (mode === 'ready' || mode === 'paused') setMode('running');
    else if (mode === 'fail') { st = T.create(lv); fly = null; queued = false; shot = null; setMode('running'); }
    else if (mode === 'win') {
      if (lv.day || lv.num >= T.COUNT) begin(T.level(Math.min(T.COUNT, T.unlocked(sv))));
      else playLevel(lv.num + 1);
      setMode('running');
    }
  }
  function pause() { if (mode === 'running') { fly = null; queued = false; setMode('paused'); } }
  function fire() {
    if (mode === 'ready') { setMode('running'); return; }
    if (mode !== 'running') return;
    if (fly) { queued = true; return; }
    fly = { t0: st.t };
  }
  function land() {
    var at = fly.t0 + T.FLIGHT, turn = T.angleAt(lv, at);
    fly = null;
    var r = T.stick(st, turn);
    shot = r;
    canvas.dataset.placed = String(st.placed);
    if (!r.ok) { queued = false; missed(); return; }
    if (r.over === 'win') { queued = false; won(); return; }
    save();
    if (queued) { queued = false; fly = { t0: st.t }; }
  }
  function missed() {
    fails++;
    var FX = window.FX;
    if (!mq.matches) { wrap.classList.remove('shake'); void wrap.offsetWidth; wrap.classList.add('shake'); }
    if (FX) FX.vibrate(25);
    mode = 'fail';
    canvas.dataset.mode = 'fail';
    save();
    render();
    setTimeout(function () { if (mode === 'fail') setMode('fail'); }, 550);
  }
  function won() {
    var s = T.clear(sv, lv, fails);
    if (!lv.day) sv.at = Math.min(T.COUNT, lv.num + 1);
    sv.cur = null;
    Stats.record('tackwheel', { result: 'win', score: lv.day ? undefined : lv.num, level: 'all', daily: !!lv.day,
      extra: { tries: fails + 1, tacks: lv.n, daily: lv.day ? 1 : 0, stars: s } });
    var FX = window.FX;
    if (FX) {
      var r = canvas.getBoundingClientRect(), k = r.width / G.w;
      FX.burst({ x: r.left + G.cx * k, y: r.top + G.cy * k }, 12, 0.8);
      if (s === 3) FX.confetti(50);
      FX.vibrate(30);
    }
    mode = 'win';
    canvas.dataset.mode = 'win';
    save();
    render();
    buildGrid();
    setTimeout(function () {
      if (mode !== 'win') return;
      setMode('win');
      pnTitle.textContent = lv.day ? 'Daily cleared' : 'Level ' + lv.num + ' cleared';
      pnStars.innerHTML = starText(s);
      pnStars.setAttribute('aria-label', s + (s === 1 ? ' star' : ' stars'));
      pnText.textContent = fails === 0 ? 'First try!' : (fails + 1) + ' tries.';
      var last = !lv.day && lv.num >= T.COUNT;
      goLabel.textContent = lv.day ? 'Level ' + T.unlocked(sv) : last ? 'Level ' + T.COUNT : 'Next level';
      if (last) pnText.textContent += ' All ' + T.COUNT + ' levels cleared!';
      againBtn.hidden = false;
      live.textContent = pnTitle.textContent + '. ' + s + ' stars. ' + pnText.textContent;
      goBtn.focus({ preventScroll: true });
    }, 450);
  }

  // ---- loop ----
  function tick(now) {
    requestAnimationFrame(tick);
    if (mode !== 'running') return;
    if (!lastFrame) { lastFrame = now; render(); return; }
    var dt = Math.min(0.1, (now - lastFrame) / 1000) * speed();
    lastFrame = now;
    st.t += dt;
    if (fly && st.t >= fly.t0 + T.FLIGHT) land();
    render();
  }

  // ---- drawing ----
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    ['--fg', '--card', '--line', '--spot', '--muted', '--pencil'].forEach(function (k) { colors[k] = cs.getPropertyValue(k).trim(); });
  }
  function resize() {
    var r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round((r.width - 6) * dpr));
    canvas.height = Math.max(1, Math.round((r.height - 6) * dpr));
    render();
  }
  function tack(world, color, headFill) {
    var c = Math.cos(world), s = Math.sin(world);
    ctx.strokeStyle = color; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(G.cx + c * (G.core - 2), G.cy + s * (G.core - 2));
    ctx.lineTo(G.cx + c * G.reach, G.cy + s * G.reach);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(G.cx + c * G.reach, G.cy + s * G.reach, G.head, 0, T.TAU);
    ctx.fillStyle = headFill || color; ctx.fill();
    ctx.lineWidth = 1.6; ctx.stroke();
  }
  function flying(headY, color) {
    var tip = headY - (G.reach - G.core + 2);
    ctx.strokeStyle = color; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(G.cx, tip); ctx.lineTo(G.cx, headY); ctx.stroke();
    ctx.beginPath(); ctx.arc(G.cx, headY, G.head, 0, T.TAU); ctx.fillStyle = color; ctx.fill();
  }
  function render() {
    if (!st) return;
    var w = canvas.width, h = canvas.height, k = w / G.w;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = colors['--card'];
    ctx.fillRect(0, 0, w, h);
    ctx.setTransform(k, 0, 0, h / G.h, 0, 0);
    var turn = T.angleAt(lv, st.t);
    // Faint ring where the heads sit.
    ctx.strokeStyle = colors['--line']; ctx.lineWidth = 1;
    ctx.setLineDash([2, 5]);
    ctx.beginPath(); ctx.arc(G.cx, G.cy, G.reach, 0, T.TAU); ctx.stroke();
    ctx.setLineDash([]);
    var hit = mode === 'fail' ? st.hit : -1;
    st.pins.forEach(function (p, i) {
      tack(p.a + turn, i === hit ? colors['--spot'] : colors['--fg'], p.pre && i !== hit ? colors['--card'] : null);
    });
    // The missed tack, stuck across the other one.
    if (mode === 'fail' && shot && !shot.ok) tack(shot.a + turn, colors['--spot']);
    // The wheel, its mark (so you can see it turn), and the number left.
    ctx.beginPath(); ctx.arc(G.cx, G.cy, G.core, 0, T.TAU);
    ctx.fillStyle = colors['--fg']; ctx.fill();
    ctx.strokeStyle = colors['--card']; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(G.cx, G.cy, G.core - 7, turn - 0.5, turn + 0.5); ctx.stroke();
    ctx.fillStyle = colors['--card'];
    ctx.font = '700 30px ' + getComputedStyle(document.body).getPropertyValue('--serif');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.max(0, st.left)), G.cx, G.cy + 1);
    // The tack in flight, or the next one waiting at the bottom.
    var top = G.cy + G.reach;
    if (fly) flying(G.startY - (G.startY - top) * Math.min(1, (st.t - fly.t0) / T.FLIGHT), colors['--fg']);
    else if (st.left > 0 && mode !== 'fail' && mode !== 'win') flying(G.startY, colors['--fg']);
    // How many wait after this one: small dots under it.
    var after = Math.max(0, st.left - 1);
    ctx.fillStyle = colors['--muted'];
    for (var i = 0; i < Math.min(after, 12); i++) {
      ctx.beginPath(); ctx.arc(G.cx - 11 * 5.5 / 2 + (i % 6) * 11 + 3, G.startY + 12 + Math.floor(i / 6) * 9, 2.4, 0, T.TAU); ctx.fill();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    lvEl.textContent = lv.day ? 'D' : String(lv.num);
    $('daily-tag').hidden = !lv.day;
    leftEl.textContent = String(Math.max(0, st.left));
    triesEl.textContent = String(fails + (mode === 'fail' ? 0 : 1));
    canvas.dataset.left = String(st.left);
  }

  // ---- level grid and daily ----
  function buildGrid() {
    var top = T.unlocked(sv);
    grid.textContent = '';
    for (var n = 1; n <= T.COUNT; n++) {
      var b = document.createElement('button'), s = sv.best[n] || 0;
      b.type = 'button'; b.className = 'lvb' + (s ? ' done' : '') + (lv && !lv.day && lv.num === n ? ' cur' : '');
      b.dataset.n = String(n);
      b.disabled = n > top;
      b.innerHTML = '<span>' + n + '</span><small>' + (s ? starText(s) : '&nbsp;') + '</small>';
      b.setAttribute('aria-label', 'Level ' + n + (n > top ? ', locked' : s ? ', ' + s + (s === 1 ? ' star' : ' stars') : ''));
      grid.appendChild(b);
    }
    var stars = 0;
    for (var kk in sv.best) stars += sv.best[kk];
    $('levels-sum').textContent = T.cleared(sv) + ' of ' + T.COUNT + ', ' + stars + ' \u2605';
    var d = sv.days[today()];
    $('daily-day').textContent = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    $('daily-done').innerHTML = d ? starText(d) : '';
  }
  grid.addEventListener('click', function (e) {
    var b = e.target.closest('.lvb');
    if (!b || b.disabled) return;
    playLevel(+b.dataset.n);
    buildGrid();
    levelsEl.open = false;
    wrap.scrollIntoView({ block: 'nearest' });
    goBtn.focus({ preventScroll: true });
  });

  // ---- input ----
  // One tap anywhere fires, except on buttons, links and the open lists.
  document.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    var t = e.target;
    if (t.closest && t.closest('button, a, input, select, summary, details, header, .update-banner')) return;
    if (mode === 'running' || mode === 'ready') { e.preventDefault(); fire(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (k === 'p' || k === 'P' || k === 'Escape') {
      e.preventDefault();
      if (mode === 'running') pause(); else if (mode === 'paused') setMode('running');
      return;
    }
    if (k === ' ' || k === 'Spacebar') {
      var a = document.activeElement;
      if (a && a !== document.body && a.closest && a.closest('button, a, summary, input, select') && mode !== 'running') return;
      e.preventDefault();
      fire();
    }
  });
  goBtn.addEventListener('click', function () {
    // Right after a miss or a clear, a stray second tap does not skip the box.
    if ((mode === 'fail' || mode === 'win') && performance.now() - panelAt < 250) return;
    go(); buildGrid();
  });
  againBtn.addEventListener('click', function () { if (mode === 'win') { begin(lv); setMode('running'); buildGrid(); } });
  pauseBtn.addEventListener('click', function () { if (mode === 'running') pause(); else if (mode === 'paused') setMode('running'); });
  $('daily').addEventListener('click', function () { playDaily(); buildGrid(); goBtn.focus({ preventScroll: true }); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') pause(); });
  window.addEventListener('blur', pause);
  window.addEventListener('pagehide', pause);
  document.addEventListener('og:exit', function () { pause(); save(); });
  window.addEventListener('themechange', function () { readColors(); render(); });
  window.addEventListener('resize', resize);
  if (mq.addEventListener) mq.addEventListener('change', function () { render(); });

  // Read-only view for the browser test.
  T.ui = { get mode() { return mode; }, get st() { return st; }, get lv() { return lv; }, get fly() { return fly; }, get fails() { return fails; } };

  // ---- start ----
  readColors();
  load();
  if (sv.cur) restore(sv.cur); else playLevel(sv.at);
  buildGrid();
  resize();
  requestAnimationFrame(tick);
})();
