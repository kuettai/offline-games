// Pip Suds: the page. Start screen (modes + level grid) and the board: one canvas, one requestAnimationFrame loop
// that sleeps when nothing moves. Drag to aim, let go to shoot; tap the next bubble to swap. Keys: Left / Right
// (Shift: faster), Space / Up shoot, S swap, R restart. Saved after every shot (og.pipsuds.v1) and reopened there.
(function () {
  'use strict';
  var P = window.PipSuds, G = P.Grid, S = P.Shot, A = window.SudsArt, F = window.SudsFx, LV = window.SudsLevelsUI;
  var KEY = 'og.pipsuds.v1', TOP = 0.9, SPEED = 42, GHOST_UPTO = 5;
  function $(id) { return document.getElementById(id); }
  var cv = $('cv'), g = cv.getContext('2d'), overlay = $('overlay'), msgEl = $('msg');
  var vStart = $('v-start'), vPlay = $('v-play');

  var save = load(), st = null, recorded = false;
  var u = 20, dpr = 1, W = 0, H = 0, spr = null;
  var aim = 90, aiming = false, guideCache = null, fly = null, dispDrop = 0, pushOff = 0, last = 0, raf = 0;
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function calm() { return reduce.matches || !(window.FX && FX.on && FX.on()); }

  // ---- save ----
  function blank() { return { v: 1, open: 1, stars: {}, best: {}, endBest: 0, cur: null }; }
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    if (!s || s.v !== 1) s = blank();
    var b = blank();
    for (var k in b) if (!(k in s)) s[k] = b[k];
    s.open = Math.max(1, Math.min(P.levelCount(), s.open | 0));
    if (s.cur && (!s.cur.g || s.cur.over)) s.cur = null;
    return s;
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* storage full or blocked */ } }

  // ---- screens ----
  function showStart() {
    overlay.classList.remove('show');
    vPlay.hidden = true; vStart.hidden = false;
    var next = Math.min(save.open, P.levelCount());
    $('m-lv-sub').textContent = 'Level ' + next;
    $('m-end-sub').textContent = save.endBest ? 'Best ' + save.endBest.toLocaleString('en') : 'No best yet';
    var c = save.cur;
    $('m-continue').hidden = !c;
    if (c) $('m-continue').textContent = 'Continue ' + (c.mode === 'endless' ? 'Endless' : 'Level ' + c.level) + ' (' + c.score + ' points)';
    LV.render($('lv-grid'), save, next, function (n) { begin({ level: n }); });
  }
  function showPlay() {
    vStart.hidden = true; vPlay.hidden = false;
    resize();
    cv.focus({ preventScroll: true });
  }
  function begin(opts) {
    if (window.FX && FX.clear) FX.clear();
    F.clear();
    overlay.classList.remove('show');
    st = P.start({ mode: opts.mode || 'levels', level: opts.level, hand: (Math.random() * 4294967296) >>> 0 });
    recorded = false; fly = null; aim = 90; guideCache = null; dispDrop = st.g.drop; pushOff = 0;
    save.cur = st; store();
    showPlay(); hud(); kick();
    say(st.mode === 'endless' ? 'Endless. Pop bubbles before the wall reaches the line.' : 'Level ' + st.level + '.');
  }
  function resume() {
    st = save.cur; recorded = false; fly = null; guideCache = null; dispDrop = st.g.drop; pushOff = 0;
    F.clear(); showPlay(); hud(); kick();
  }

  // ---- size ----
  function resize() {
    if (vPlay.hidden) return;
    var wrap = $('wrap'), bar = document.querySelector('.bar'), stat = vPlay.querySelector('.status'), tools = vPlay.querySelector('.tools');
    var wAvail = wrap.clientWidth || 360;
    var wide = window.matchMedia && window.matchMedia('(orientation: landscape) and (min-width: 900px) and (min-height: 600px)').matches;
    var hAvail = window.innerHeight - (bar ? bar.offsetHeight : 50) - 16 - (wide ? 0 : (stat ? stat.offsetHeight : 40) + (tools ? tools.offsetHeight : 50) + 16);
    u = Math.max(9, Math.min(wAvail / G.FIELD, hAvail / (S.H + TOP)));
    W = Math.round(u * G.FIELD); H = Math.round(u * (S.H + TOP));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    spr = A.sprites(u * 0.97, dpr);
    kick();
  }

  // ---- hud ----
  function hud() {
    if (!st) return;
    $('mode-lbl').textContent = st.mode === 'endless' ? 'Endless' : 'Level';
    $('lvl').textContent = st.mode === 'endless' ? (save.endBest ? 'Best ' + save.endBest : '-') : String(st.level);
    $('score').textContent = st.score.toLocaleString('en');
    var d = '';
    for (var i = 0; i < st.k; i++) d += '<i class="' + (i < st.left ? 'on' : '') + '"></i>';
    $('drops').innerHTML = d;
    $('drops').setAttribute('aria-label', st.left + (st.left === 1 ? ' shot' : ' shots') + ' before the wall comes down');
    cv.setAttribute('data-over', st.over || '');
    cv.setAttribute('data-shots', String(st.shots));
  }
  function say(t) { msgEl.textContent = t; }

  // ---- loop ----
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function frame(T) {
    raf = 0;
    var dt = last ? Math.min(1 / 30, (T - last) / 1000) : 0;
    last = T;
    var more = step(dt);
    draw(T / 1000);
    if (more) raf = requestAnimationFrame(frame);
  }
  function follow(x, to, dt, tau) { var n = x + (to - x) * (1 - Math.exp(-dt / tau)); return Math.abs(n - to) < 0.002 ? to : n; }
  function step(dt) {
    var more = false;
    if (fly) {
      fly.d += SPEED * dt;
      if (fly.d >= fly.len) land(); else more = true;
    }
    if (st) {
      var cm = calm();
      dispDrop = cm ? st.g.drop : follow(dispDrop, st.g.drop, dt, 0.12);
      pushOff = cm ? 0 : follow(pushOff, 0, dt, 0.12);
      if (dispDrop !== st.g.drop || pushOff) more = true;
    }
    if (F.step(dt)) more = true;
    return more;
  }
  function pathLen(p) { var L = 0; for (var i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
  function along(p, d) {
    for (var i = 1; i < p.length; i++) {
      var s = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      if (d <= s) { var k = s ? d / s : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; }
      d -= s;
    }
    return p[p.length - 1];
  }

  // ---- draw ----
  function bx(x) { return x * u; }
  function by(y) { return (y + TOP) * u; }
  function drawGrid(gr, drop, off, skip) {
    for (var r = 0; r < gr.rows.length; r++) {
      var y = by(1 + G.R3 * (r + drop - off));
      for (var c = 0; c < gr.rows[r].length; c++) {
        var v = gr.rows[r][c];
        if (v < 0 || (skip && skip[r + ',' + c])) continue;
        A.blit(g, spr, v, bx(G.cx(gr, r, c)), y, 1);
      }
    }
  }
  function draw(T) {
    if (vPlay.hidden || !spr) return;
    var sh = calm() ? [0, 0] : F.offset();
    g.setTransform(dpr, 0, 0, dpr, sh[0] * dpr, sh[1] * dpr);
    A.wall(g, W, H, u);
    A.line(g, W, by(S.LINE));
    if (!st) return;
    var gr = fly ? fly.before : st.g, drop = fly ? fly.before.drop : dispDrop;
    drawGrid(gr, drop, fly ? 0 : pushOff, null);
    A.sponge(g, W, by(G.R3 * drop), u);
    // aim line + ghost
    if (!fly && !st.over) {
      var gd = guide();
      g.save(); g.strokeStyle = '#2f7fc1'; g.lineWidth = 2.4; g.setLineDash([2, 7]); g.lineCap = 'round';
      g.beginPath();
      gd.pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](bx(p[0]), by(p[1])); });
      g.stroke(); g.restore();
      if (st.mode === 'levels' && st.level <= GHOST_UPTO) {
        var t = gd.shot;
        g.save(); g.strokeStyle = A.COLS[st.cur]; g.lineWidth = 2; g.setLineDash([4, 3]);
        g.beginPath(); g.arc(bx(G.cx(st.g, t.r, t.c)), by(G.cy(st.g, t.r)), u * 0.88, 0, 7); g.stroke(); g.restore();
      }
    }
    A.pump(g, bx(S.SX), by(S.SY), u, H + 2);
    A.duck(g, bx(2.6), by(S.SY + 0.4), u * 0.9, 0);
    A.suds(g, bx(G.FIELD - 1), by(S.SY + 1), u, 0);
    if (fly) { var q = along(fly.path, fly.d); A.blit(g, spr, fly.col, bx(q[0]), by(q[1]), 1); }
    else if (!st.over) A.blit(g, spr, st.cur, bx(S.SX), by(S.SY), 1);
    // next bubble
    var nx = bx(S.SX + 2.9), ny = by(S.SY + 0.5);
    g.fillStyle = '#fff'; g.strokeStyle = '#9fc2cf'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(nx, ny, u * 0.92, 0, 7); g.fill(); g.stroke();
    if (!st.over) A.blit(g, spr, st.next, nx, ny, 0.66);
    g.fillStyle = '#5d7480'; g.font = '12px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('next', nx, Math.min(H - 3, ny + u * 1.5));
    F.draw(g, spr, u, W, H);
  }
  function guide() {
    var key = aim.toFixed(2) + '|' + st.shots + '|' + st.cur;
    if (!guideCache || guideCache.key !== key) guideCache = { key: key, gd: S.guide(st.g, aim, 0.4) };
    return guideCache.gd;
  }

  // ---- shoot ----
  function fire() {
    if (!st || st.over || fly || overlay.classList.contains('show')) return;
    var before = G.clone(st.g), col = st.cur;
    var ev = P.shoot(st, aim);
    if (!ev) return;
    var path = ev.shot.path;
    fly = { before: before, path: path, len: pathLen(path), d: 0, col: col, ev: ev };
    save.cur = st.over ? null : st; store();
    if (calm()) land(); else kick();
  }
  function land() {
    var f = fly, ev = f.ev, b = f.before;
    fly = null;
    var cm = calm();
    if (!cm) {
      ev.popped.forEach(function (p) { F.add('pop', { x: G.cx(b, p[0], p[1]), y: G.cy(b, p[0]) + TOP, col: p[2] }); });
      ev.dropped.forEach(function (p) { F.add('fall', { x: G.cx(b, p[0], p[1]), y: G.cy(b, p[0]) + TOP, col: p[2] }); });
      if (ev.gain) F.add('float', { x: G.cx(b, ev.r, ev.c), y: G.cy(b, ev.r) + TOP, text: '+' + ev.gain, big: ev.big });
      if (ev.big) F.add('banner', { text: 'Splash! +' + P.BIG, col: '#c77700' });
      if (ev.ceil) F.shake();
    }
    if (ev.ceil === 'row') pushOff = cm ? 0 : (st.g.rows.length - b.rows.length > 1 ? 3 : 1);
    var words = [];
    if (ev.popped.length) words.push('Popped ' + ev.popped.length + (ev.dropped.length ? ', dropped ' + ev.dropped.length : '') + '. +' + ev.gain + '.');
    else words.push('No pop.');
    if (ev.ceil === 'drop') words.push('The sponge bar came down a row.');
    if (ev.ceil === 'row') words.push('A new row came in.');
    say(words.join(' '));
    if (ev.popped.length && window.FX && FX.vibrate) FX.vibrate(12);
    hud(); kick();
    if (st.over) finish();
  }
  function swap() {
    if (!st || st.over || fly) return;
    P.swap(st); save.cur = st; store(); guideCache = null;
    if (!calm()) F.add('ring', { x: S.SX, y: S.SY + TOP });
    say('Swapped.'); kick();
  }

  // ---- end ----
  function finish() {
    if (recorded) return;
    recorded = true;
    save.cur = null;
    var won = st.over === 'win', n = st.level, stars = P.stars(st), title, text, nb = false;
    if (st.mode === 'endless') {
      nb = st.score > save.endBest;
      if (nb) save.endBest = st.score;
      title = 'Bath over';
      text = 'Score ' + st.score.toLocaleString('en') + ' in ' + st.shots + ' shots. ' + (nb ? 'Best yet!' : 'Best ' + save.endBest.toLocaleString('en') + '.');
      if (window.Stats) Stats.record('pipsuds', { result: 'end', level: 'endless', score: st.score, extra: { popped: st.pops, dropped: st.drops } });
    } else if (won) {
      save.open = Math.max(save.open, Math.min(P.levelCount(), n + 1));
      save.stars[n] = Math.max(save.stars[n] || 0, stars);
      nb = !(save.best[n] >= st.score);
      if (nb) save.best[n] = st.score;
      title = n === P.levelCount() ? 'All clean!' : 'Clean!';
      text = 'Level ' + n + ' in ' + st.shots + ' shots. Score ' + st.score.toLocaleString('en') + (st.bestDrop >= P.BIGN ? '. Biggest drop: ' + st.bestDrop : '') + '.';
      if (window.Stats) Stats.record('pipsuds', { result: 'win', level: 'level', score: n, extra: { popped: st.pops, dropped: st.drops, stars: stars } });
    } else {
      title = 'Too low!';
      text = 'A bubble went past the red line on level ' + n + '. Try again: aim for the bubbles that hold up the most.';
      if (window.Stats) Stats.record('pipsuds', { result: 'loss', level: 'level', extra: { popped: st.pops, dropped: st.drops } });
    }
    store();
    $('ov-title').textContent = title;
    $('ov-text').textContent = text;
    var s = '';
    if (st.mode === 'levels' && won) for (var i = 0; i < 3; i++) s += '<i class="' + (i < stars ? 'on' : '') + '"></i>';
    $('ov-stars').innerHTML = s;
    $('ov-stars').hidden = !s;
    $('ov-next').hidden = !(won && n < P.levelCount());
    $('ov-again').textContent = st.mode === 'endless' ? 'New bath' : won ? 'Play again' : 'Try again';
    say(title + ' ' + text);
    hud();
    setTimeout(function () {
      overlay.classList.add('show');
      ($('ov-next').hidden ? $('ov-again') : $('ov-next')).focus({ preventScroll: true });
    }, calm() ? 0 : 700);
    if (won && window.FX) { FX.confetti(60); if (nb && st.mode === 'levels') FX.badge($('score'), stars === 3 ? '3 stars!' : 'Clean!', { place: 'near' }); }
  }

  // ---- input ----
  function toBoard(e) {
    var r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) / u, (e.clientY - r.top) / u - TOP];
  }
  function setAim(p) {
    if (p[1] > S.SY - 0.3) return false;
    aim = S.angleTo(p[0], p[1]); kick();
    return true;
  }
  cv.addEventListener('pointerdown', function (e) {
    if (!st || st.over) return;
    var p = toBoard(e);
    if (Math.hypot(p[0] - (S.SX + 2.9), p[1] - (S.SY + 0.5)) < 1.2) { swap(); return; }
    aiming = true;
    try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    setAim(p);
    e.preventDefault();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!st || st.over) return;
    if (aiming || e.pointerType === 'mouse') setAim(toBoard(e));
  });
  cv.addEventListener('pointerup', function (e) {
    if (!aiming) return;
    aiming = false;
    if (setAim(toBoard(e))) fire();
  });
  cv.addEventListener('pointercancel', function () { aiming = false; });
  document.addEventListener('keydown', function (e) {
    if (vPlay.hidden || overlay.classList.contains('show') || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target, onBtn = t && (t.tagName === 'BUTTON' || t.tagName === 'A' || t.tagName === 'SUMMARY' || t.tagName === 'INPUT');
    var k = e.key, big = e.shiftKey ? 6 : 2;
    if (k === 'ArrowLeft') { aim = S.clamp(aim + big); kick(); }
    else if (k === 'ArrowRight') { aim = S.clamp(aim - big); kick(); }
    else if (k === 'ArrowUp' || (!onBtn && (k === ' ' || k === 'Enter'))) fire();
    else if (k === 's' || k === 'S') swap();
    else if (k === 'r' || k === 'R') { if (st) begin({ mode: st.mode, level: st.level }); }
    else return;
    e.preventDefault();
  });

  $('m-levels').addEventListener('click', function () { begin({ level: Math.min(save.open, P.levelCount()) }); });
  $('m-endless').addEventListener('click', function () { begin({ mode: 'endless' }); });
  $('m-continue').addEventListener('click', function () { if (save.cur) resume(); });
  $('restart').addEventListener('click', function () { if (st) begin({ mode: st.mode, level: st.level }); });
  $('to-levels').addEventListener('click', showStart);
  $('swap').addEventListener('click', swap);
  $('ov-next').addEventListener('click', function () { begin({ level: st.level + 1 }); });
  $('ov-again').addEventListener('click', function () { begin({ mode: st.mode, level: st.level }); });
  $('ov-close').addEventListener('click', showStart);
  window.addEventListener('resize', resize);
  if (reduce.addEventListener) reduce.addEventListener('change', kick);

  // Test hooks (tests/e2e-pipsuds.js).
  window.__pipsuds = {
    state: function () { return st; }, save: function () { return save; }, busy: function () { return !!fly; },
    aim: function (d) { aim = S.clamp(d); kick(); return aim; }, angle: function () { return aim; }, fire: function (d) { if (d != null) aim = S.clamp(d); fire(); },
    angleTo: function (r, c) { return S.angleTo(G.cx(st.g, r, c), G.cy(st.g, r)); }, unit: function () { return { u: u, top: TOP, w: W, h: H }; }
  };

  // ?level=N opens that level straight away when it is open (tests and links); else the saved game or the start screen.
  var q = /[?&]level=(\d+)/.exec(location.search), qn = q ? +q[1] : 0;
  if (qn >= 1 && qn <= save.open) begin({ level: qn });
  else if (save.cur) resume(); else showStart();
})();
