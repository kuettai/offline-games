// Bug Path UI: canvas drawing, a fixed-step requestAnimationFrame loop (1x or 2x), taps to build,
// upgrade and sell, pause (button, P, Esc, and on its own when the page is hidden or you Exit),
// maps that open in order, the best result per map, and the save between waves (og.bugpath.v1).
(function () {
  'use strict';
  var BP = window.BugPath, KEY = 'og.bugpath.v2', OLD_KEY = 'og.bugpath.v1', SET_KEY = 'og.bugpath.settings', DT = 0.05;
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('board'), ctx = cv.getContext('2d'), wrap = $('wrap');
  var panel = $('panel'), pnTitle = $('pn-title'), pnText = $('pn-text'), mapsEl = $('maps'), goBtn = $('go'), againBtn = $('again');
  var pauseBtn = $('pause'), startBtn = $('start'), startL = $('start-l'), speedBtn = $('speed'), sheetEl = $('sheet'), nextEl = $('next');
  var live = $('live'), toastEl = $('toast');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var LOCK_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

  var save = BP.blankSave(), s = null, sel = null, cursor = null;
  var mode = 'pick';        // pick | play | paused | over
  var speed = 1, tile = 44, acc = 0, last = 0, C = {}, compact = false, dpr = 1;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mq && mq.matches); }

  var TIPS = {
    mite: 'Mites are fast.', beetle: 'Beetles have shells: Pins do nothing to them.', moth: 'Moths fly: only Pins and Lamps hit them.',
    shade: 'Shades hide: only a Lamp, or a level 3 Pin, sees them.', roach: 'Roaches split into 2 Ants.',
    grub: 'Grubs split into a Roach.', nurse: 'Nurse Ants heal bugs near them.', snail: 'Snails are tough, and a Beetle crawls out.',
    queen: 'Boss: the Queen Ant. She drops 6 Ants.', stag: 'Boss: the Stag Beetle. A shell, so no Pins.',
    mother: 'Boss: the Moth Mother. She flies: Pins and Lamps.', hive: 'Final boss: the Hive Queen. She heals.',
    hopper: 'Hoppers jump 2 squares on every 5 s, out of any glue.', leaf: 'Leafcutters carry a leaf: their first 2 hits do nothing.',
    mole: 'Boss: the Mole Cricket. It digs under (nothing hits it), then pops up 3 squares on.',
    silver: 'Silverfish are small and fast: they take the short cut, and feel half the glue.', weevil: 'Weevils dig under for 2 s every 6 s: nothing can hit them then.',
    king: 'Boss: the Roach King. He splits into 4 Silverfish.',
    spider: 'Spiders web the nearest tower: it stops for 3 s.', wasp: 'Wasps fly fast and bite 2 lives.',
    smother: 'Boss: the Spider Mother. She webs 2 towers at a time.'
  };
  var UP_HINT = { pin: ['faster', 'hit 2, sees hidden'], ink: ['bigger blot', 'hit 6'], glue: ['3 bugs, 65%', 'acid hurts'],
    lamp: ['more range', 'hit 2, jumps to 5'], stamp: ['hit 14', 'hits all near'], sprinkler: ['range 2.1, 4 bugs', 'push 0.8, faster'],
    tack: ['hit 2', 'faster, range 1.4'], pepper: ['2 a second', 'bigger cloud, faster'],
    mirror: ['catches further, range 2.5', '+2 jumps a bounce'], trap: ['snaps for 50', 'resets in 2.5 s'] };

  // ---- save and settings
  // og.bugpath.v2; the first time, og.bugpath.v1 (v1.90.0-v1.96.0) is read and written on as v2. The v1 key is
  // left as it was, so going back a version still finds it.
  var migrated = false;
  function readSaved() {
    try {
      var v2 = localStorage.getItem(KEY);
      if (v2 != null) return BP.readSave(v2);
      var v1 = localStorage.getItem(OLD_KEY); migrated = v1 != null;
      return BP.readSave(v1);
    } catch (e) { return BP.blankSave(); }
  }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* storage full or blocked */ } }
  // Between waves only: a run in a wave keeps the save from before it.
  function saveRun() { if (s && !s.running && !s.over) { save.run = BP.snap(s); write(); } }
  try { speed = JSON.parse(localStorage.getItem(SET_KEY)).speed === 2 ? 2 : 1; } catch (e) { speed = 1; }
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify({ speed: speed })); } catch (e) { /* ignore */ } }

  function record(won) {
    if (!window.Stats || !s) return;
    Stats.record('bugpath', { result: won ? 'win' : 'loss', score: won ? s.lives : undefined, level: 'map' + s.map,
      extra: { waves: won ? s.waves : Math.max(0, s.wave - 1), kills: s.kills } });
  }

  // ---- layout: the tile size fits the board in the screen (at least 40 px a square on 7 x 11, 33 on the
  // Garden's 9 x 13, the design's option A)
  function NC() { return s ? s.cols : BP.COLS; }
  function NR() { return s ? s.rows : BP.ROWS; }
  function fit() {
    compact = window.matchMedia('(max-height: 760px)').matches;
    var vw = document.documentElement.clientWidth - 16, top = wrap.getBoundingClientRect().top + window.scrollY;
    var below = compact ? $('ctl').offsetHeight + 10 : $('ctl').offsetHeight + 118 + 30;
    var t = Math.floor(Math.min(vw / NC() - 0.6, (window.innerHeight - top - below - 4) / NR(), 60));
    tile = Math.max(NC() > 7 ? 33 : 40, t);
    dpr = Math.min(2, window.devicePixelRatio || 1);   // 3x costs 2.25x the pixels for no visible gain
    var w = tile * NC(), h = tile * NR();
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = (w + 4) + 'px'; cv.style.height = (h + 4) + 'px';   // border-box: 2 px frame each side
    wrap.style.width = (w + 4) + 'px'; wrap.style.height = (h + 4) + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ['ctl', 'sheet', 'next', 'howto'].forEach(function (id) { if (!compact) $(id).style.width = (w + 4) + 'px'; else $(id).style.width = ''; });
    draw();
  }
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    ['bg', 'fg', 'muted', 'card', 'card-2', 'line', 'pencil', 'spot', 'accent-soft', 'ok'].forEach(function (k) { C[k] = cs.getPropertyValue('--' + k).trim(); });
    C.font = getComputedStyle(document.body).fontFamily;
  }

  // ---- drawing
  function P(x) { return x * tile; }
  function drawTower(g, k, x, y, z, lvl) {
    g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = Math.max(1.5, z * 0.07); g.strokeStyle = C.fg;
    if (k === 'pin') {           // a push pin: round head, short needle
      g.beginPath(); g.moveTo(0, z * 0.05); g.lineTo(0, z * 0.4); g.stroke();
      g.fillStyle = C.pencil; g.beginPath(); g.arc(0, -z * 0.12, z * 0.2, 0, 7); g.fill();
      g.fillStyle = C.fg; g.fillRect(-z * 0.22, z * 0.02, z * 0.44, z * 0.08);
    } else if (k === 'ink') {    // an ink pot with a drop
      g.fillStyle = C.fg; g.beginPath(); g.moveTo(-z * 0.28, -z * 0.05); g.lineTo(z * 0.28, -z * 0.05); g.lineTo(z * 0.32, z * 0.36);
      g.lineTo(-z * 0.32, z * 0.36); g.closePath(); g.fill();
      g.fillRect(-z * 0.14, -z * 0.2, z * 0.28, z * 0.15);
      g.fillStyle = C.card; g.beginPath(); g.arc(0, z * 0.16, z * 0.08, 0, 7); g.fill();
      g.fillStyle = C.fg; g.beginPath(); g.moveTo(z * 0.3, -z * 0.42); g.quadraticCurveTo(z * 0.42, -z * 0.26, z * 0.3, -z * 0.22);
      g.quadraticCurveTo(z * 0.18, -z * 0.26, z * 0.3, -z * 0.42); g.fill();
    } else if (k === 'glue') {   // a squeeze bottle with a drip
      g.fillStyle = C['accent-soft'];
      g.beginPath(); g.rect(-z * 0.2, -z * 0.12, z * 0.4, z * 0.48); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-z * 0.08, -z * 0.12); g.lineTo(0, -z * 0.36); g.lineTo(z * 0.08, -z * 0.12); g.stroke();
      g.fillStyle = C.pencil; g.beginPath(); g.arc(z * 0.3, z * 0.06, z * 0.07, 0, 7); g.fill();
      g.beginPath(); g.moveTo(z * 0.3, -z * 0.06); g.lineTo(z * 0.25, z * 0.04); g.lineTo(z * 0.35, z * 0.04); g.fill();
    } else if (k === 'lamp') {   // a desk lamp: foot, arm, shade, a pencil-blue bulb
      g.fillStyle = C.fg; g.fillRect(-z * 0.26, z * 0.3, z * 0.36, z * 0.08);
      g.beginPath(); g.moveTo(-z * 0.08, z * 0.3); g.lineTo(-z * 0.16, -z * 0.02); g.lineTo(z * 0.1, -z * 0.26); g.stroke();
      g.beginPath(); g.moveTo(z * 0.02, -z * 0.36); g.lineTo(z * 0.34, -z * 0.1); g.lineTo(z * 0.16, z * 0.06); g.closePath(); g.fill();
      g.fillStyle = C.pencil; g.beginPath(); g.arc(z * 0.28, z * 0.06, z * 0.09, 0, 7); g.fill();
    } else if (k === 'mirror') {      // a hand mirror: a silver oval in a dark rim, a short handle, a glint
      g.fillStyle = C.fg; g.beginPath(); g.ellipse(0, -z * 0.08, z * 0.26, z * 0.3, 0, 0, 7); g.fill();
      g.fillStyle = '#dfe6ee'; g.beginPath(); g.ellipse(0, -z * 0.08, z * 0.19, z * 0.23, 0, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(-z * 0.08, -z * 0.2); g.lineTo(z * 0.02, -z * 0.28); g.stroke();
      g.strokeStyle = C.fg; g.lineWidth = Math.max(2, z * 0.1); g.beginPath(); g.moveTo(0, z * 0.22); g.lineTo(0, z * 0.4); g.stroke();
    } else if (k === 'trap') {        // a snap trap: a board, a spring bar (lifted when set, flat when it has snapped)
      g.fillStyle = '#b0874f'; g.fillRect(-z * 0.36, -z * 0.18, z * 0.72, z * 0.4); g.strokeRect(-z * 0.36, -z * 0.18, z * 0.72, z * 0.4);
      g.lineWidth = Math.max(1.5, z * 0.06);
      if (lvl === -1) { g.beginPath(); g.moveTo(-z * 0.3, -z * 0.12); g.lineTo(z * 0.3, -z * 0.12); g.stroke(); }
      else { g.beginPath(); g.moveTo(-z * 0.3, z * 0.16); g.lineTo(-z * 0.3, -z * 0.36); g.lineTo(z * 0.3, -z * 0.36); g.lineTo(z * 0.3, z * 0.16); g.stroke(); }
      g.fillStyle = C.spot; g.beginPath(); g.arc(0, z * 0.05, z * 0.06, 0, 7); g.fill();
    } else if (k === 'tack') {        // a drawing tack: a flat round head, a short point
      g.fillStyle = C.pencil; g.beginPath(); g.ellipse(0, -z * 0.05, z * 0.3, z * 0.14, 0, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(0, z * 0.08); g.lineTo(0, z * 0.38); g.stroke();
    } else if (k === 'pepper') {      // a pepper shaker: a jar, a cap with holes, a few flecks
      g.fillStyle = C.card; g.beginPath(); g.rect(-z * 0.2, -z * 0.12, z * 0.4, z * 0.5); g.fill(); g.stroke();
      g.fillStyle = C.fg; g.beginPath(); g.moveTo(-z * 0.2, -z * 0.12); g.quadraticCurveTo(0, -z * 0.42, z * 0.2, -z * 0.12); g.fill();
      g.fillStyle = C.card; [-0.08, 0, 0.08].forEach(function (x) { g.beginPath(); g.arc(x * z, -z * 0.22, z * 0.025, 0, 7); g.fill(); });
      g.fillStyle = C.spot; [[-0.3, -0.38], [0.28, -0.42], [0.36, -0.3]].forEach(function (q) { g.fillRect(q[0] * z, q[1] * z, z * 0.06, z * 0.06); });
    } else if (k === 'sprinkler') {   // a sprinkler: a stake, a round head, three blue jets
      g.beginPath(); g.moveTo(0, z * 0.38); g.lineTo(0, z * 0.02); g.stroke();
      g.fillStyle = C.fg; g.beginPath(); g.arc(0, -z * 0.02, z * 0.13, 0, 7); g.fill();
      g.strokeStyle = C.pencil; g.lineWidth = Math.max(1.2, z * 0.05);
      [-1, 0, 1].forEach(function (sd) { g.beginPath(); g.moveTo(sd * z * 0.06, -z * 0.12); g.quadraticCurveTo(sd * z * 0.22, -z * 0.42, sd * z * 0.36, -z * 0.2); g.stroke(); });
      g.fillStyle = C.fg; g.fillRect(-z * 0.2, z * 0.34, z * 0.4, z * 0.06);
    } else if (k === 'stamp') {  // a rubber stamp: knob, neck, red pad
      g.fillStyle = C.fg; g.beginPath(); g.arc(0, -z * 0.28, z * 0.13, 0, 7); g.fill();
      g.fillRect(-z * 0.06, -z * 0.18, z * 0.12, z * 0.2);
      g.fillRect(-z * 0.3, z * 0.02, z * 0.6, z * 0.14);
      g.fillStyle = C.spot; g.fillRect(-z * 0.34, z * 0.18, z * 0.68, z * 0.12);
    }
    g.restore();
    if (lvl > 0) { g.fillStyle = C.pencil; for (var i = 0; i < lvl; i++) { g.beginPath(); g.arc(x - z * 0.3 + i * z * 0.16, y + z * 0.46, z * 0.055, 0, 7); g.fill(); } }
  }
  // ---- effects: smooth style, adapted from the canvas-game-fx skill (recipes.js). The engine's s.fx
  // events are read once each (harvest) and start a UI effect with its own life, so the engine and the
  // bot sims never change. Lasting looks (glue, frost, acid burn, cracks, shadows, hidden fade) come from
  // the bug's own state. Under reduced motion each effect shows one still frame and nothing shakes.
  // Caps for old phones: MAX_FX effects, MAX_COINS flying coins, MAX_BOOM booms, MAX_BURN bugs with flames.
  var TAU = Math.PI * 2, MAX_FX = 48, MAX_COINS = 6, MAX_BOOM = 4, MAX_BURN = 8;
  var FIRE = ['#ffffff', '#fff3a6', '#ffe26b', '#ffc23d', '#ff8a2a', '#f2561d', '#c9281f', '#8a1f17'];
  var ICE = ['#ffffff', '#dcfbff', '#a6ecff', '#62c8f4', '#3a8bd8', '#2c58aa'];
  var SMOKE = '#8a8a84', SCORCH = '#3a3a36', CHAR = '#4a2c1c', COIN = '#a8742c';
  var darkDraws = 0;
  var ufx = [], seenFx = typeof WeakSet === 'function' ? new WeakSet() : null, T = 0, coins = 0, shakes = 0, bgDraws = 0;
  var fxFor = null, towersSeen = {}, bugsSeen = {}, slowSeen = {}, stomp = { left: 0, beat: -1 };
  var shk = { amp: 0, left: 0, dur: 1, x: 0, y: 0 };
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function eo(p) { return 1 - (1 - p) * (1 - p); }
  function ei(p) { return p * p; }
  function back(p) { var c = 2.2; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); }
  function rnd(i) { var x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); }
  // Adapted from anatomy by Ryan (MIT License): see living-ui/LICENSE-anatomy.md. A rise, then a fade.
  function burst(age, rise, fall) {
    if (!(age > 0)) return 0;
    var q = Math.min(1, age / rise), lv = q * q * (3 - 2 * q) * Math.exp(Math.min(0, rise - age) / fall);
    return age > rise && lv < 1e-3 ? 0 : lv;
  }
  var STILL = {}, DRAW = {};
  function def(type, still, fn) { STILL[type] = still; DRAW[type] = fn; }
  function addFx(type, life, o) {
    o = o || {}; o.type = type; o.t = o.life = life; o.wait = o.wait || 0;
    if (type === 'boom' && ufx.filter(function (f) { return f.type === 'boom'; }).length >= MAX_BOOM) return null;
    ufx.push(o); if (ufx.length > MAX_FX) ufx.shift();
    return o;
  }
  function ageFx(dt) {
    for (var i = ufx.length - 1; i >= 0; i--) {
      var f = ufx[i];
      if (f.wait > 0) { f.wait -= dt; continue; }
      f.t -= dt; if (f.t <= 0) ufx.splice(i, 1);
    }
  }
  function prog(f) { return reduced() ? (STILL[f.type] != null ? STILL[f.type] : 0.5) : clamp(1 - f.t / f.life); }
  function shake(amp, dur) {
    if (reduced()) return;
    shakes++;
    shk.amp = Math.min(3, Math.max(shk.left > 0 ? shk.amp : 0, amp)); shk.left = shk.dur = dur || 0.12;
  }
  function shakeStep(dt) {
    if (shk.left > 0 && !reduced()) {
      shk.left -= dt;
      var k = Math.max(0, shk.left / shk.dur);
      shk.x = Math.sin(T * 95) * shk.amp * k; shk.y = Math.cos(T * 80) * shk.amp * 0.75 * k; return;
    }
    shk.left = 0; shk.x = shk.y = 0;
  }
  // Offscreen sprites: a gradient is painted once and drawn as an image after that.
  var sprites = {};
  function sprite(key, r, paint) {
    var c = sprites[key]; if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = Math.ceil(r * 4);
    var g = c.getContext('2d'); g.scale(2, 2); paint(g, r);
    return (sprites[key] = c);
  }
  function blit(img, x, y, r, a) { ctx.globalAlpha = a; ctx.drawImage(img, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; }
  function glow(rgb, r, a0) {
    r = Math.round(r);
    return sprite('glow' + rgb + r, r, function (g) {
      var gr = g.createRadialGradient(r, r, 0, r, r, r);
      gr.addColorStop(0, 'rgba(' + rgb + ',' + a0 + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = gr; g.beginPath(); g.arc(r, r, r, 0, TAU); g.fill();
    });
  }
  function fireball(key, stops) {
    return sprite(key, 32, function (g, r) {
      var gr = g.createRadialGradient(r, r, 0, r, r, r);
      stops.forEach(function (st) { gr.addColorStop(st[0], st[1]); });
      g.fillStyle = gr; g.beginPath(); g.arc(r, r, r, 0, TAU); g.fill();
    });
  }
  function star(x, y, r, col, a, n) {
    n = n || 4; ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var an = i * TAU / n + 0.4;
      ctx.moveTo(x + Math.cos(an) * r * 0.35, y + Math.sin(an) * r * 0.35); ctx.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r);
    }
    ctx.stroke(); ctx.globalAlpha = 1;
  }
  function floatText(t, x, y, p, col, size) {
    if (p <= 0 || p >= 1) return;
    ctx.globalAlpha = 1 - p; ctx.fillStyle = col; ctx.font = '700 ' + (size || 11) + 'px ' + C.font;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y - p * 14); ctx.globalAlpha = 1;
  }
  function puffs(x, y, p, n, r, col) {
    if (p <= 0 || p >= 1) return;
    ctx.globalAlpha = (1 - p) * 0.7; ctx.fillStyle = col;
    for (var i = 0; i < n; i++) {
      var an = i * TAU / n + 0.3;
      ctx.beginPath(); ctx.arc(x + Math.cos(an) * r * eo(p), y + Math.sin(an) * r * eo(p) * 0.6, 2.4 * (1 - p * 0.5), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function blot(g, x, y, R, seed) {
    g.beginPath();
    for (var i = 0; i <= 16; i++) {
      var an = i * TAU / 16, rr = R * (0.85 + 0.25 * rnd(seed + (i % 16)));
      g[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * rr, y + Math.sin(an) * rr * 0.8);
    }
    g.closePath(); g.fill();
  }
  function bolt(a, b, seed) {
    var pts = [a], n = 5, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    for (var i = 1; i < n; i++) { var o = (rnd(seed + i) - 0.5) * 10; pts.push([a[0] + dx * i / n + nx * o, a[1] + dy * i / n + ny * o]); }
    pts.push(b);
    [[4, C['accent-soft']], [1.6, C.pencil]].forEach(function (st) {
      ctx.strokeStyle = st[1]; ctx.lineWidth = st[0]; ctx.beginPath();
      pts.forEach(function (q, j) { ctx[j ? 'lineTo' : 'moveTo'](q[0], q[1]); }); ctx.stroke();
    });
  }

  // Pin: a needle flies, then a 4-ray star and the damage floats up.
  def('hit', 0.3, function (f, p) { star(f.x, f.y, 4 + 6 * eo(p), f.col || C.pencil, 1 - p, f.n); if (f.text) floatText(f.text, f.x, f.y - 12, p, f.col || C.pencil); });
  def('shot', 0.7, function (f, p) {
    var q = seg(p, 0, 0.45);
    if (q < 1) {
      var x = lerp(f.fx, f.x, q), y = lerp(f.fy, f.y, q), dx = f.x - f.fx, dy = f.y - f.fy, L = Math.hypot(dx, dy) || 1;
      ctx.strokeStyle = C.pencil; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - dx / L * 8, y - dy / L * 8); ctx.lineTo(x, y); ctx.stroke();
      return;
    }
    DRAW.hit(f, seg(p, 0.45, 1));
  });
  // Ink Pot: a drop lobs in, splats into a blot with droplets, then fades as a stain.
  def('splash', 0.4, function (f, p) {
    var R = f.r;
    if (p < 0.3) {
      var q = p / 0.3, x = lerp(f.fx, f.x, q), y = lerp(f.fy, f.y, q) - tile * 1.2 * 4 * q * (1 - q);
      ctx.fillStyle = f.col || C.fg; ctx.beginPath(); ctx.ellipse(x, y, 3.5, 4.5, 0, 0, TAU); ctx.fill(); return;
    }
    var sc = eo(seg(p, 0.3, 0.42)), fade = 1 - seg(p, 0.45, 1);
    ctx.globalAlpha = 0.35 * fade; ctx.fillStyle = f.col || C.fg; blot(ctx, f.x, f.y, R * sc, f.seed);
    for (var i = 0; i < 6; i++) { var an = i * 1.05 + 0.2 + f.seed, r = R * 1.35 * sc; ctx.beginPath(); ctx.arc(f.x + Math.cos(an) * r, f.y + Math.sin(an) * r * 0.7, 2.2, 0, TAU); ctx.fill(); }
  });
  // Glue: a soft blob lands on the bug.
  def('glueHit', 0.5, function (f, p) {
    ctx.globalAlpha = 1 - p; ctx.fillStyle = C['accent-soft']; ctx.strokeStyle = C.pencil; ctx.lineWidth = 1.2;
    blot(ctx, f.x, f.y, tile * (0.18 + 0.16 * eo(p)), f.seed); ctx.stroke();
  });
  // Lamp: the spark jumps bug to bug, each jump a little after the last; the zigzag re-rolls.
  def('chain', 0.35, function (f, p) {
    var fr = reduced() ? 0 : Math.floor(T * 24);
    for (var k = 0; k < f.pts.length - 1; k++) {
      var a = k * 0.12, fade = 1 - seg(p, a + 0.25, 1);
      if (p < a || fade <= 0) continue;
      ctx.globalAlpha = fade; bolt(f.pts[k], f.pts[k + 1], fr * 7 + k * 13);
    }
  });
  // Stamp: a flat ring on the ground and a red mark (the shake starts when it is first seen).
  def('thump', 0.25, function (f, p) {
    var R = f.r, r = seg(p, 0, 0.5), q = tile * 0.3;
    ctx.globalAlpha = 0.28 * (1 - p); ctx.fillStyle = C.spot; ctx.fillRect(f.x - q, f.y - q * 0.5, q * 2, q);
    if (r < 1) {
      ctx.strokeStyle = C.fg; ctx.lineWidth = 1.5; ctx.globalAlpha = 1 - r;
      ctx.beginPath(); ctx.ellipse(f.x, f.y, 10 + R * r, (10 + R * r) * 0.45, 0, 0, TAU); ctx.stroke();
    }
  });
  // A kill: dots burst out with a ring (a coin flies to Gold from harvest).
  def('pop', 0.4, function (f, p) {
    var k = f.boss ? 2 : 1, e = eo(p);
    ctx.globalAlpha = 1 - p; ctx.fillStyle = ctx.strokeStyle = f.boss ? C.spot : C.fg;
    for (var i = 0; i < 7; i++) { var an = i * TAU / 7; ctx.beginPath(); ctx.arc(f.x + Math.cos(an) * 16 * k * e, f.y + Math.sin(an) * 12 * k * e, 2.2, 0, TAU); ctx.fill(); }
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(f.x, f.y, (5 + 6 * p) * k, 0, TAU); ctx.stroke();
  });
  // A shell bug dies: its two halves tip away.
  def('shellBreak', 0.3, function (f, p) {
    var z = f.z;
    ctx.globalAlpha = 1 - p; ctx.fillStyle = C.fg;
    [-1, 1].forEach(function (sd) {
      ctx.save(); ctx.translate(f.x + sd * z * 0.5 * eo(p), f.y - z * 0.4 * Math.sin(p * Math.PI)); ctx.rotate(sd * p * 1.2);
      ctx.beginPath(); ctx.ellipse(0, 0, z * 0.62, z * 0.42, 0, sd < 0 ? Math.PI / 2 : -Math.PI / 2, sd < 0 ? Math.PI * 1.5 : Math.PI / 2); ctx.fill();
      ctx.restore();
    });
  });
  // Build: dust puffs and the cost in red. Upgrade: a ring, rising plus signs, 'Level 2'.
  def('build', 0.5, function (f, p) {
    puffs(f.x, f.y + tile * 0.3, seg(p, 0.2, 0.9), 6, tile * 0.42, C.line);
    if (f.cost) floatText('-' + f.cost, f.x + tile * 0.45, f.y - tile * 0.3, p, C.spot);
  });
  // A Spider webs a tower: a thread flies from the spider to the tower and a net spreads.
  def('webShot', 0.6, function (f, p) {
    var q = seg(p, 0, 0.4), x = lerp(f.fx, f.x, eo(q)), y = lerp(f.fy, f.y, eo(q));
    ctx.strokeStyle = 'rgba(250,250,245,.95)'; ctx.lineWidth = 1.2; ctx.globalAlpha = 1 - seg(p, 0.6, 1);
    ctx.beginPath(); ctx.moveTo(f.fx, f.fy); ctx.lineTo(x, y); ctx.stroke();
    if (q >= 1) { var rr = tile * 0.45 * eo(seg(p, 0.4, 0.8)); for (var i = 0; i < 6; i++) { var an = i * TAU / 6; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + Math.cos(an) * rr, f.y + Math.sin(an) * rr); ctx.stroke(); } }
  });
  def('kingSplit', 0.3, function (f, p) {
    ctx.strokeStyle = '#6d7784'; ctx.lineWidth = 2.5; ctx.globalAlpha = 1 - p;
    for (var i = 0; i < 4; i++) { var an = i * TAU / 4 + 0.6, r0 = tile * 0.3 * eo(p), r1 = tile * (0.3 + 0.9 * eo(p)); ctx.beginPath(); ctx.moveTo(f.x + Math.cos(an) * r0, f.y + Math.sin(an) * r0); ctx.lineTo(f.x + Math.cos(an) * r1, f.y + Math.sin(an) * r1); ctx.stroke(); }
    star(f.x, f.y, tile * 0.3 + tile * 0.3 * eo(p), C.spot, 1 - p, 6);
  });
  def('hopArc', 0.5, function () { /* drawn by drawBug: the Hopper rides the arc */ });
  // Leafcutter: a torn bit of leaf flutters off; the hit did nothing.
  def('leafHit', 0.3, function (f, p) {
    ctx.save(); ctx.translate(f.x + tile * 0.4 * eo(p) * (f.seed % 2 ? 1 : -1), f.y - tile * 0.5 * p + tile * 0.3 * p * p); ctx.rotate(p * 5 + f.seed);
    ctx.globalAlpha = 1 - p; ctx.fillStyle = LEAF; ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.6, 0, 0, TAU); ctx.fill(); ctx.restore();
    star(f.x, f.y - tile * 0.2, 4 + 4 * eo(p), LEAF, 1 - p, 5);
  });
  // Sprinkler: a blue jet arcs to each pushed bug, drops fall, a mist ring.
  def('spray', 0.35, function (f, p) {
    ctx.strokeStyle = '#3f7aa3'; ctx.fillStyle = '#9fcae6'; ctx.lineWidth = 2; ctx.globalAlpha = 1 - p;
    f.pts.forEach(function (q, i) {
      var mx = (f.x + q[0]) / 2, my = Math.min(f.y, q[1]) - tile * 0.6, e = eo(Math.min(1, p * 2));
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.quadraticCurveTo(mx, my, lerp(f.x, q[0], e), lerp(f.y, q[1], e)); ctx.stroke();
      for (var d = 0; d < 3; d++) { ctx.beginPath(); ctx.arc(q[0] + (d - 1) * 4, q[1] - 4 + p * 10 + d * 2, 1.8, 0, TAU); ctx.fill(); }
    });
    ctx.globalAlpha = 0.5 * (1 - p); ctx.beginPath(); ctx.arc(f.x, f.y, tile * (0.3 + 0.4 * eo(p)), 0, TAU); ctx.stroke();
  });
  // Mole Cricket: soil clods fly when it digs in and when it pops up.
  def('clods', 0.3, function (f, p) {
    ctx.fillStyle = SOIL; ctx.globalAlpha = 1 - p;
    for (var i = 0; i < 8; i++) {
      var an = i * TAU / 8 + rnd(i), sp = tile * (0.3 + rnd(i + 3) * 0.4) * eo(p) * (f.up ? 1.3 : 1) * (f.small ? 0.6 : 1);
      ctx.beginPath(); ctx.arc(f.x + Math.cos(an) * sp, f.y + Math.sin(an) * sp * 0.6 - tile * 0.4 * Math.sin(p * Math.PI), 2.4, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 0.3 * (1 - p); ctx.beginPath(); ctx.ellipse(f.x, f.y + 3, tile * 0.45, tile * 0.2, 0, 0, TAU); ctx.fill();
  });
  def('upgrade', 0.4, function (f, p) {
    ctx.strokeStyle = C.pencil; ctx.lineWidth = 2; ctx.globalAlpha = 1 - p;
    ctx.beginPath(); ctx.arc(f.x, f.y, tile * 0.25 + tile * 0.4 * eo(p), 0, TAU); ctx.stroke();
    ctx.beginPath();
    for (var i = 0; i < 5; i++) {
      var px = f.x - tile * 0.36 + i * tile * 0.18, py = f.y + tile * 0.2 - p * (tile * 0.5 + rnd(i) * 10);
      ctx.moveTo(px - 2.5, py); ctx.lineTo(px + 2.5, py); ctx.moveTo(px, py - 2.5); ctx.lineTo(px, py + 2.5);
    }
    ctx.stroke(); ctx.globalAlpha = 1;
    floatText(f.label, f.x, f.y - tile * 0.55, p, C.pencil);
  });
  // A boss comes: a banner slides in under the boss band, holds, slides out.
  def('banner', 0.4, function (f, p) {
    var w = P(NC()), bw = w - 16, y = tile * 0.72, rm = reduced();
    var bx = rm ? 8 : p < 0.1 ? lerp(-w, 8, back(p / 0.1)) : p < 0.85 ? 8 : lerp(8, w + 10, ei(seg(p, 0.85, 1)));
    ctx.fillStyle = C.card; ctx.strokeStyle = C.fg; ctx.lineWidth = 1.5; ctx.fillRect(bx, y, bw, 40); ctx.strokeRect(bx, y, bw, 40);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = C.spot; ctx.font = '700 9px ' + C.font; ctx.fillText(f.sub, bx + bw / 2, y + 10);
    ctx.fillStyle = C.fg; ctx.font = '700 15px Georgia, serif'; ctx.fillText(f.title, bx + bw / 2, y + 26);
    var ul = rm ? 1 : seg(p, 0.1, 0.25); ctx.strokeStyle = C.spot; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx + bw / 2 - 34, y + 35); ctx.lineTo(bx + bw / 2 - 34 + 68 * ul, y + 35); ctx.stroke();
  });
  // A bug got in: a red edge round the board.
  def('bite', 0.2, function (f, p) {
    ctx.globalAlpha = 0.55 * (1 - p); ctx.strokeStyle = C.spot; ctx.lineWidth = 10; ctx.strokeRect(0, 0, P(NC()), P(NR()));
  });
  // Smooth boom (Heavy Ink, Quake): flash, a fireball that cools (two cached sprites), a heat ring,
  // 8 bits, smoke and a scorch.
  def('boom', 0.15, function (f, p) {
    var U = f.r / 6, a = p * 1.8, x = f.x, y = f.y;
    if (p > 0.1) { ctx.fillStyle = SCORCH; ctx.globalAlpha = 0.3 * (1 - seg(p, 0.3, 1)); ctx.beginPath(); ctx.ellipse(x, y + U, 4.7 * U, 2.3 * U, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = SMOKE;
    for (var i = 0; i < 4; i++) {
      var sa = seg(a, 0.25 + i * 0.05, 1.5); if (sa <= 0 || sa >= 1) continue;
      ctx.globalAlpha = 0.35 * (1 - sa); ctx.beginPath();
      ctx.arc(x + (-5 + i * 3) * U + Math.sin(sa * 4 + i) * 1.3 * U, y - (3 + sa * 10 + i) * U, (2 + sa * 3) * U, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    var fl = reduced() ? 0.5 : burst(p * f.life, 0.04, 0.07);
    if (fl > 0) { ctx.fillStyle = '#fff'; ctx.strokeStyle = FIRE[4]; ctx.lineWidth = 1; ctx.globalAlpha = fl; ctx.beginPath(); ctx.arc(x, y, 6 * U, 0, TAU); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
    if (a < 0.55) {
      var R = (3 + 7 * eo(seg(a, 0.03, 0.35))) * U, k = seg(a, 0.2, 0.55), by = y - a * 4 * U, mix = seg(k, 0.3, 0.7);
      blit(fireball('boomHot', [[0, FIRE[1]], [0.45, FIRE[3]], [0.8, FIRE[5]], [1, 'rgba(201,40,31,0)']]), x, by, R, (1 - k) * (1 - mix));
      blit(fireball('boomCool', [[0, FIRE[4]], [0.45, FIRE[3]], [0.8, FIRE[5]], [1, 'rgba(201,40,31,0)']]), x, by, R, (1 - k) * mix);
    }
    if (a < 0.35) {
      var rr = (4 + 16 * a / 0.35) * U / 3 * 2; ctx.strokeStyle = FIRE[4]; ctx.lineWidth = 2 * (1 - a / 0.35) + 0.5;
      ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.7, 0, 0, TAU); ctx.stroke();
    }
    for (var b = 0; b < 8 && a < 0.9; b++) {
      var vx = (rnd(b) - 0.5) * 50 * U / 3, vy = (-18 - rnd(b + 9) * 26) * U / 3, bx = x + vx * a, yy = y + vy * a + 15 * U * a * a;
      if (yy < y + 3 * U) { ctx.save(); ctx.translate(bx, yy); ctx.rotate(a * 12 + b); ctx.fillStyle = b % 2 ? '#3a2a20' : FIRE[4]; ctx.fillRect(-2, -1.2, 4, 2.4); ctx.restore(); }
    }
  });
  // Glue lets go: ice shards fly out.
  def('shatter', 0.3, function (f, p) {
    var u = f.z / 12;
    for (var i = 0; i < 8; i++) {
      var an = i * TAU / 8 + rnd(i), sp = (12 + rnd(i + 4) * 12) * u * p;
      ctx.save(); ctx.translate(f.x + Math.cos(an) * sp, f.y + Math.sin(an) * sp * 0.7 + 8 * u * p * p); ctx.rotate(p * 3.4 + i);
      ctx.globalAlpha = 1 - p; ctx.fillStyle = ICE[1 + (i % 3)]; ctx.strokeStyle = ICE[3]; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(2.4, 1.6); ctx.lineTo(-2.4, 1.6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  });
  function drawUfx() {
    for (var i = 0; i < ufx.length; i++) {
      var f = ufx[i], d = DRAW[f.type];
      if (d && !(f.wait > 0)) { ctx.save(); d(f, prog(f)); ctx.restore(); }
    }
  }

  // Lasting looks, drawn from the bug's state.
  function glueStrings(x, y, z, pull) {     // strings stretch behind a stuck bug (local, bug-facing coords)
    ctx.strokeStyle = C.pencil; ctx.lineWidth = 1; ctx.beginPath();
    [[-0.65, -0.5], [-0.15, 0.6], [0.5, -0.6]].forEach(function (d) {
      ctx.moveTo(x + d[0] * z, y + d[1] * z * 0.4); ctx.lineTo(x + d[0] * z - z * (0.33 + 0.4 * pull), y + d[1] * z);
    });
    ctx.stroke();
  }
  function frostShell(z, k) {                // a thin ice shell round a slowed bug (local coords)
    var rm = reduced(), s = (z / 22) * (rm ? 1 : back(clamp(k)));
    ctx.save(); ctx.scale(s, s); ctx.globalAlpha = 0.85 * clamp(k);
    ctx.fillStyle = 'rgba(166,236,255,.45)'; ctx.strokeStyle = ICE[3]; ctx.lineWidth = 1.2 / s;
    ctx.beginPath(); ctx.moveTo(-17, -4); ctx.lineTo(-11, -11); ctx.lineTo(9, -12); ctx.lineTo(17, -3); ctx.lineTo(13, 10); ctx.lineTo(-12, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5 / s; ctx.beginPath(); ctx.moveTo(-9, -8); ctx.lineTo(5, -9); ctx.moveTo(-12, -2); ctx.lineTo(-8, -6); ctx.stroke();
    ctx.restore();
  }
  function burnTick(t, period) { return reduced() ? 0 : burst(((t % period) + period) % period, 0.04, 0.08); }
  function burn(x, y, z, t, tick) {          // acid: small flame tips sway, embers rise, a flare on each tick
    if (reduced()) t = 0.3;
    var u = z / 12;
    ctx.fillStyle = SMOKE;
    for (var s2 = 0; s2 < 3; s2++) { var sl = (t * 0.9 + s2 / 3) % 1; ctx.globalAlpha = 0.22 * (1 - sl); ctx.beginPath(); ctx.arc(x - (4 + sl * 16) * u, y - (10 + sl * 18) * u, (2 + sl * 4) * u, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (tick > 0) blit(glow('255,138,42', 20, 0.6), x, y, 20 * u, tick);
    var layers = [[1, FIRE[4]], [0.7, FIRE[2]], [0.38, FIRE[1]]];
    for (var i = 0; i < 3; i++) {
      var bx = x + (-8 + i * 7) * u, by = y - 2 * u, sw = (Math.sin(t * 11 + i) * 2 - 2) * u;
      var fh = (8 + 7 * (0.5 + 0.5 * Math.sin(t * 17 + i * 2.1))) * (i === 1 ? 1.25 : 1) * (1 + tick * 0.4) * u;
      for (var l = 0; l < 3; l++) {
        var L = layers[l], h = fh * L[0], fw = 3.5 * u * (0.45 + 0.55 * L[0]);
        ctx.fillStyle = L[1]; ctx.beginPath(); ctx.moveTo(bx - fw, by);
        ctx.quadraticCurveTo(bx - fw, by - h * 0.55, bx + sw * L[0], by - h); ctx.quadraticCurveTo(bx + fw, by - h * 0.55, bx + fw, by); ctx.closePath(); ctx.fill();
      }
    }
    for (var e = 0; e < 3; e++) {
      var lf = (t * 0.8 + e / 3) % 1; if (lf > 0.9) continue;
      ctx.fillStyle = lf < 0.5 ? FIRE[3] : FIRE[6]; ctx.globalAlpha = 1 - lf;
      ctx.beginPath(); ctx.arc(x + (-6 + e * 6 + Math.sin(lf * 6 + e) * 3) * u, y - (10 + lf * 22) * u, 1.3, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function shellCracks(z, n) {               // local coords, on the shell
    if (n < 1) return;
    ctx.strokeStyle = C.card; ctx.lineWidth = 1.2; ctx.beginPath();
    ctx.moveTo(z * 0.1, 0); ctx.lineTo(z * 0.22, -z * 0.18); ctx.lineTo(z * 0.12, -z * 0.3);
    if (n >= 2) { ctx.moveTo(-z * 0.15, 0); ctx.lineTo(-z * 0.28, z * 0.2); ctx.lineTo(-z * 0.18, z * 0.32); ctx.moveTo(z * 0.25, 0); ctx.lineTo(z * 0.38, z * 0.18); }
    ctx.stroke();
  }
  function flap() { return reduced() ? 1 : 0.35 + 0.65 * Math.abs(Math.sin(T * 16)); }
  function lamps() { return s.towers.filter(function (t) { return t.k === 'lamp'; }); }
  // How much a hidden bug shows: dim far from a Lamp, clear inside its light.
  function hiddenAlpha(b) {
    var d = Infinity, rr = 2;
    lamps().forEach(function (t) { var dd = BP.dist(b.pos, [t.c + 0.5, t.r + 0.5]) - BP.stats(t).range; if (dd < d) { d = dd; rr = BP.stats(t).range; } });
    var vis = 1 - seg(d, -0.3, 0.6), flick = reduced() ? 0 : 0.05 * Math.sin(T * 7 + b.id);
    return { a: 0.14 + flick + 0.76 * vis, vis: vis, rr: rr };
  }

  // Engine events -> UI effects. Each engine event is read once (seenFx); nothing is written back.
  var seedN = 0;
  function fromEngine(f) {
    var x = P(f.x), y = P(f.y), fc = Math.floor(f.fx), fr = Math.floor(f.fy);
    var tw = f.fx != null ? BP.towerAt(s, fc, fr, s.split[fc + ',' + fr] ? (f.fx - fc >= 0.5 ? 1 : 0) + (f.fy - fr >= 0.5 ? 2 : 0) : null) : null;
    if (f.k === 'point') addFx('shot', 0.28, { x: x, y: y, fx: P(f.fx), fy: P(f.fy), text: tw ? '-' + BP.stats(tw).dmg : '' });
    else if (f.k === 'clink') addFx('hit', 0.3, { x: x, y: y - tile * 0.2, col: C.muted, n: 5 });
    else if (f.k === 'blast') {
      addFx('splash', 1.2, { x: x, y: y, r: P(f.r) * 0.45, fx: P(f.fx), fy: P(f.fy), seed: seedN++ % 13 });
      if (tw && tw.lvl >= 2 && tw.fork !== 'b') addFx('boom', 0.6, { x: x, y: y, r: P(f.r) * 0.3, wait: 0.36 });   // Heavy Ink
    } else if (f.k === 'crush') {
      addFx('thump', 0.5, { x: x, y: y, r: f.r ? P(f.r) : tile * 0.8 });
      if (f.r) { addFx('boom', 0.6, { x: x, y: y, r: P(f.r) * 0.45 }); shake(2.5, 0.16); } else shake(2, 0.12);   // Quake / Stamp
    } else if (f.k === 'spark') addFx('chain', 0.4, { pts: f.pts.map(function (q) { return [P(q[0]), P(q[1])]; }) });
    else if (f.k === 'glue') addFx('glueHit', 0.4, { x: x, y: y, seed: seedN++ % 11 });
    else if (f.k === 'pop') { addFx('pop', 0.4, { x: x, y: y, boss: f.boss }); coinFly(x, y); }
    else if (f.k === 'bite') { addFx('bite', 0.5); nudge($('lives-box')); }
    else if (f.k === 'hop') {
      addFx('hopArc', 0.4, { x: x, y: y, tx: P(f.tx), ty: P(f.ty), id: nearestId(f.tx, f.ty) });
      addFx('build', 0.5, { x: P(f.tx), y: P(f.ty) - tile * 0.3, cost: 0, dust: 1, wait: 0.38 });
    } else if (f.k === 'leaf') addFx('leafHit', 0.5, { x: x, y: y, left: f.left, seed: seedN++ % 9 });
    else if (f.k === 'spray') addFx('spray', 0.5, { x: x, y: y, pts: f.pts.map(function (q) { return [P(q[0]), P(q[1])]; }) });
    else if (f.k === 'dig' || f.k === 'popup') { addFx('clods', 0.5, { x: x, y: y, up: f.k === 'popup', small: !f.boss }); if (f.k === 'popup' && f.boss) shake(1.5, 0.1); }
    else if (f.k === 'web') addFx('webShot', 0.5, { x: x, y: y, fx: P(f.fx), fy: P(f.fy) });
    else if (f.k === 'snap') { addFx('thump', 0.4, { x: x, y: y, r: tile * 0.5 }); addFx('hit', 0.3, { x: x, y: y - tile * 0.2, col: C.spot, n: 6, text: 'SNAP' }); }
    else if (f.k === 'mirror') addFx('hit', 0.3, { x: x, y: y, col: '#e0a92a', n: 8 });
    else if (f.k === 'cloud') addFx('splash', 0.6, { x: x, y: y, r: P(f.r) * 0.4, fx: P(f.fx), fy: P(f.fy), seed: seedN++ % 13, col: '#8a6a4a' });
  }
  function nearestId(px, py) {               // the bug that just landed there (a hop event carries no id)
    var best = null, bd = 1e9;
    s.bugs.forEach(function (b) { if (!BP.BUGS[b.t].hop) return; var d = Math.abs(b.pos[0] - px) + Math.abs(b.pos[1] - py); if (d < bd) { bd = d; best = b; } });
    return best ? best.id : 0;
  }
  // A coin flies from a kill to the Gold box (a DOM dot; 6 at most; none under reduced motion).
  function coinFly(x, y) {
    var to = $('gold-box');
    if (reduced() || !to || !document.body.animate || coins >= MAX_COINS) return;
    var a = cv.getBoundingClientRect(), b = to.getBoundingClientRect();
    var sx = a.left + 2 + x, sy = a.top + 2 + y, ex = b.left + b.width / 2, ey = b.top + b.height / 2;
    var mx = (sx + ex) / 2 + 20, my = Math.min(sy, ey) - 30;
    function tr(px, py) { return { transform: 'translate(' + (px - 4.5) + 'px,' + (py - 4.5) + 'px)' }; }
    var c = document.createElement('div');
    c.className = 'bp-coin'; c.setAttribute('aria-hidden', 'true'); c.style.background = COIN;
    document.body.appendChild(c); coins++;
    var mid = tr(mx, my); mid.offset = 0.45;
    var an = c.animate([tr(sx, sy), mid, tr(ex, ey)], { duration: 500, easing: 'ease-in-out', fill: 'forwards' });
    an.onfinish = an.oncancel = function () {
      c.remove(); coins--;
      if (!reduced()) to.animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'ease-out' });
    };
  }
  function nudge(el) {
    if (reduced() || !el || !el.animate) return;
    el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' },
      { transform: 'translateX(-2px)' }, { transform: 'translateX(0)' }], { duration: 300 });
  }
  function bossCame(b) {
    addFx('banner', 2.2, { title: BP.BUGS[b.t].name, sub: 'BOSS · WAVE ' + s.wave });
    stomp.left = 2.2; stomp.beat = -1;
  }
  // Read what changed since the last look: new engine events, towers built or upgraded, bugs that came,
  // died or came out of the glue. A new game or a restored run starts quiet (nothing replays).
  function harvest() {
    if (!s) return;
    if (fxFor !== s) {
      fxFor = s; ufx = []; towersSeen = {}; bugsSeen = {}; slowSeen = {}; stomp.left = 0;
      s.towers.forEach(function (t) { towersSeen[t.id] = { lvl: t.lvl, born: -9 }; });
      s.bugs.forEach(function (b) { bugsSeen[b.id] = b; });
      if (seenFx) s.fx.forEach(function (f) { seenFx.add(f); });
      return;
    }
    if (seenFx) s.fx.forEach(function (f) { if (!seenFx.has(f)) { seenFx.add(f); fromEngine(f); } });
    var now = {}, id;
    s.towers.forEach(function (t) {
      var o = towersSeen[t.id], x = P(t.c + 0.5), y = P(t.r + 0.5);
      if (!o) { towersSeen[t.id] = { lvl: t.lvl, born: T }; addFx('build', 0.6, { x: x, y: y, cost: BP.TOWERS[t.k].cost }); }
      else if (o.lvl !== t.lvl) { o.lvl = t.lvl; addFx('upgrade', 0.6, { x: x, y: y, label: 'Level ' + (t.lvl + 1) }); }
      now[t.id] = 1;
    });
    for (id in towersSeen) if (!now[id]) delete towersSeen[id];
    now = {};
    s.bugs.forEach(function (b) {
      now[b.id] = 1;
      if (!bugsSeen[b.id]) { bugsSeen[b.id] = b; if (BP.BUGS[b.t].boss) bossCame(b); }
      if (slowSeen[b.id] > 0 && b.slowT <= 0) addFx('shatter', 0.4, { x: P(b.pos[0]), y: P(b.pos[1]), z: tile * (SIZE[b.t] || 0.32) });
      slowSeen[b.id] = b.slowT;
    });
    for (id in bugsSeen) if (!now[id]) {
      var g = bugsSeen[id];
      if (g.hp <= 0 && g.t === 'king') addFx('kingSplit', 0.5, { x: P(g.pos[0]), y: P(g.pos[1]) });
      if (g.hp <= 0 && BP.BUGS[g.t].shell) addFx('shellBreak', 0.4, { x: P(g.pos[0]), y: P(g.pos[1]), z: tile * (SIZE[g.t] || 0.36) });
      delete bugsSeen[id]; delete slowSeen[id];
    }
  }
  // Each frame of play: effects age, the boss's heavy steps shake the board 4 times, the shake decays.
  function fxTick(dt) {
    T += dt; ageFx(dt);
    if (stomp.left > 0) {
      stomp.left -= dt;
      var bt = Math.floor((2.2 - stomp.left) / 0.45);
      if (bt !== stomp.beat && bt >= 0 && bt < 4) { stomp.beat = bt; shake(1.5, 0.1); }
    }
    shakeStep(dt);
  }

  // ---- the Desk background (World 1), from offline-apps-design/bug-path-2/maps: wood, a paper sheet
  // turned a little, pencil scribbles, an eraser and a pencil, the pencil-hatched road with a dark edge
  // (border 6.4:1 against the paper), a 10% grid, IN and the store. Painted once per map and size into an
  // offscreen canvas; each frame draws that one image.
  var DESK = { wood: '#c9a676', grain: '#7d5a33', paper: '#fbfaf3', fill: '#d6cfbd', edge: '#4e4a40', dash: '#6e685a' };
  var bgc = null, bgKey = '';
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
  function ends(p) { var st = p.seg[0].a, en = p.seg[p.seg.length - 1].b; return [P(clampIn(st[0], NC())), P(clampIn(st[1], NR())), P(clampIn(en[0], NC())), P(clampIn(en[1], NR()))]; }
  var GARDEN = { fill: '#b8976f', edge: '#5b4128', dash: '#f1e6d2' };
  var KITCHEN = { fill: '#c6cdd7', edge: '#3e4c60', dash: '#6c7a8e' };
  var ATTIC = { fill: '#efe6cf', edge: '#2e2216', dash: '#7a6448' };   // edge darker than the mock's #4a3824: 3:1 against the darkest planks
  function cobweb(g, x, y, sx, sy, sz) {
    g.save(); g.translate(x, y); g.scale(sx, sy); g.strokeStyle = 'rgba(250,250,245,.75)'; g.lineWidth = 1;
    var n = 5, i, an;
    for (i = 0; i <= n; i++) { an = Math.PI / 2 * i / n; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(an) * sz, Math.sin(an) * sz); g.stroke(); }
    for (var rr = sz * 0.25; rr < sz; rr += sz * 0.22) { g.beginPath(); for (i = 0; i <= n; i++) { an = Math.PI / 2 * i / n; var r2 = rr * (i % 2 ? 0.92 : 1); g.lineTo(Math.cos(an) * r2, Math.sin(an) * r2); } g.stroke(); }
    g.restore();
  }
  function atticBase(g, W, H, R, z) {                                     // dusty planks, joints off the grid, cobwebs in 3 corners
    var pw = z * 0.62, x = 0, k = 0;
    while (x < W) {
      g.fillStyle = ['#c9b292', '#c3ab89', '#ccb796'][k++ % 3]; g.fillRect(x, 0, pw, H);
      g.fillStyle = 'rgba(90,66,40,.35)'; g.fillRect(x, 0, 1, H);
      var j = R() * H; g.fillRect(x, j, pw, 1);
      g.fillStyle = 'rgba(80,60,40,.4)'; g.beginPath(); g.arc(x + pw / 2, j + 4, 1.2, 0, 7); g.arc(x + pw / 2, j - 4, 1.2, 0, 7); g.fill(); x += pw;
    }
    g.strokeStyle = '#7a5c3a'; g.lineWidth = 1;
    for (var y = 3; y < H; y += 9 + R() * 10) { g.globalAlpha = 0.08; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + R() * 4); g.stroke(); }
    g.globalAlpha = 1;
    for (var d = 0; d < NC() * NR() * 1.2; d++) { g.fillStyle = 'rgba(255,255,255,' + (0.15 + R() * 0.2) + ')'; g.fillRect(R() * W, R() * H, 1.3, 1.3); }
    cobweb(g, 0, 0, 1, 1, z * 1.1); cobweb(g, W, 0, -1, 1, z * 0.9); cobweb(g, W, H, -1, -1, z * 1.2);
  }
  function kitchenBase(g, W, H, R, z) {
    for (var c = 0; c < NC(); c++) for (var r = 0; r < NR(); r++) { g.fillStyle = (c + r) % 2 ? '#f3efe6' : '#f8f6f0'; g.fillRect(c * z, r * z, z, z); }
    for (var i = 0; i < 26; i++) { var x = R() * W, y = R() * H; g.fillStyle = R() < 0.5 ? 'rgba(176,132,70,.5)' : 'rgba(150,110,60,.4)'; g.beginPath(); g.ellipse(x, y, 1 + R() * 1.6, 0.8 + R() * 1.1, R() * 3, 0, 7); g.fill(); }
  }
  function chev(g, x, y, sz, dx, dy) {
    g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx) - Math.PI / 2);
    g.strokeStyle = KITCHEN.edge; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-sz, -sz * 0.5); g.lineTo(0, sz * 0.5); g.lineTo(sz, -sz * 0.5); g.stroke(); g.restore();
  }
  function kitchenSplits(g, z) {
    Object.keys(s.split).forEach(function (key) {                        // split squares: a pale green glaze and a thin cross
      var a = key.split(','), x = +a[0] * z, y = +a[1] * z;
      g.fillStyle = 'rgba(150,190,120,.22)'; g.fillRect(x, y, z, z);
      g.strokeStyle = 'rgba(120,110,92,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + z / 2, y + 2); g.lineTo(x + z / 2, y + z - 2); g.moveTo(x + 2, y + z / 2); g.lineTo(x + z - 2, y + z / 2); g.stroke();
    });
    Object.keys(s.laneQ).forEach(function (key) {                       // the short cut: light lane quarters, dashed edges, chevrons
      var a = key.split(','), c = +a[0], r = +a[1], q = +a[2], qx = c + (q & 1 ? 0.5 : 0), qy = r + (q & 2 ? 0.5 : 0);
      g.fillStyle = '#e3e8ee'; g.fillRect(qx * z, qy * z, z / 2, z / 2);
      g.strokeStyle = KITCHEN.edge; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.beginPath();
      [[0, -1, qx, qy, qx + 0.5, qy], [0, 1, qx, qy + 0.5, qx + 0.5, qy + 0.5], [-1, 0, qx, qy, qx, qy + 0.5], [1, 0, qx + 0.5, qy, qx + 0.5, qy + 0.5]].forEach(function (e) {
        var nx = qx + 0.25 + e[0] * 0.5, ny = qy + 0.25 + e[1] * 0.5, nc = Math.floor(nx), nr = Math.floor(ny), nq = (nx - nc >= 0.5 ? 1 : 0) + (ny - nr >= 0.5 ? 2 : 0);
        if (s.laneQ[nc + ',' + nr + ',' + nq] || s.pathTiles[nc + ',' + nr]) return;
        g.moveTo(e[2] * z, e[3] * z); g.lineTo(e[4] * z, e[5] * z);
      });
      g.stroke(); g.setLineDash([]);
    });
    s.lanes.forEach(function (li) {
      var L = s.paths[li];
      L.seg.forEach(function (sg) {
        for (var d = 0.5; d < sg.l; d += 1) {
          var px = sg.a[0] + (sg.b[0] - sg.a[0]) * d / sg.l, py = sg.a[1] + (sg.b[1] - sg.a[1]) * d / sg.l;
          if (s.split[Math.floor(px) + ',' + Math.floor(py)]) chev(g, px * z, py * z, z * 0.12, sg.b[0] - sg.a[0], sg.b[1] - sg.a[1]);
        }
      });
    });
  }
  function gardenBase(g, W, H, R) {
    var gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#d3e5b3'); gr.addColorStop(1, '#c7dca6'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#6f9a4a'; g.lineWidth = 1; g.lineCap = 'round';            // short grass blades, few and pale
    for (var i = 0; i < NC() * NR() * 3; i++) { var x = R() * W, y = R() * H; g.globalAlpha = 0.18 + R() * 0.12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y - 3 - R() * 3); g.stroke(); }
    g.globalAlpha = 1;
    for (var q = 0; q < NC() * NR() * 0.35; q++) {                               // pebbles
      var px = R() * W, py = R() * H, r2 = 1.5 + R() * 2.2;
      g.fillStyle = 'rgba(120,118,108,.35)'; g.beginPath(); g.ellipse(px, py, r2 * 1.3, r2, R() * 3, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(px - r2 * 0.4, py - r2 * 0.3, r2 * 0.35, 0, 7); g.fill();
    }
  }
  function puddles(g, z) {
    Object.keys(s.water).forEach(function (key) {
      var a = key.split(','), cx = (+a[0] + 0.5) * z, cy = (+a[1] + 0.5) * z;
      g.fillStyle = '#9fcae6'; g.beginPath();
      for (var i = 0; i <= 12; i++) { var an = i / 12 * Math.PI * 2, rr = z * (0.44 + 0.04 * Math.sin(i * 2.3 + +a[0])); g.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * 0.92); }
      g.closePath(); g.fill(); g.strokeStyle = '#3f7aa3'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx - z * 0.1, cy - z * 0.08, z * 0.16, 3.6, 4.6); g.stroke();
      g.beginPath(); g.arc(cx + z * 0.12, cy + z * 0.12, z * 0.1, 0.2, 1.2); g.stroke();
    });
  }
  // part: undefined = the whole board; 'base' / 'top' = the Attic's planks / its road and grid (the dark goes between).
  function deskArt(g, W, H, part) {
    var R = rng(131 * s.map + 977), z = tile, t = s.pathTiles, k, a, x, y, wid = BP.worldOf(s.map).id, gard = wid === 2, kit = wid === 3, att = wid === 4;
    var RD = gard ? GARDEN : kit ? KITCHEN : att ? ATTIC : DESK;
    if (part === 'base') { atticBase(g, W, H, R, z); return; }
    if (part === 'top') { /* the road and grid only */ } else
    if (gard) gardenBase(g, W, H, R); else if (kit) kitchenBase(g, W, H, R, z); else {
    g.fillStyle = DESK.wood; g.fillRect(0, 0, W, H);
    g.strokeStyle = DESK.grain; g.lineWidth = 1;
    var free = [];
    for (y = 4; y < H; y += 5 + R() * 6) {
      g.globalAlpha = 0.10 + R() * 0.12; g.beginPath(); var ph = R() * 6, amp = 1 + R() * 2.5;
      for (x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x / 40 + ph) * amp);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.save(); g.translate(W / 2, H / 2); g.rotate([-0.018, 0.014, -0.012][s.map - 1] || -0.018);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(-W / 2 + z * 0.3 + 3, -H / 2 + z * 0.28 + 4, W - z * 0.6, H - z * 0.5);
    g.fillStyle = DESK.paper; g.fillRect(-W / 2 + z * 0.3, -H / 2 + z * 0.28, W - z * 0.6, H - z * 0.5);
    g.strokeStyle = 'rgba(179,32,30,.22)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-W / 2 + z * 0.85, -H / 2 + z * 0.28); g.lineTo(-W / 2 + z * 0.85, H / 2 - z * 0.22); g.stroke();
    g.restore();
    // pencil marks on free paper: 3 scribbles, an x and a doodle ring, on squares off the road
    for (var c = 1; c < NC() - 1; c++) for (var r = 1; r < NR() - 1; r++) if (!t[c + ',' + r]) free.push([c, r]);
    g.strokeStyle = 'rgba(60,60,60,.22)'; g.lineWidth = 1.2; g.lineCap = 'round';
    for (var m = 0; m < 5 && free.length; m++) {
      var q = free.splice(Math.floor(R() * free.length), 1)[0]; x = (q[0] + 0.2) * z; y = (q[1] + 0.5) * z;
      g.beginPath();
      if (m < 3) for (var i = 0; i < 7; i++) g.lineTo(x + i * z * 0.09, y + (i % 2 ? -1 : 1) * z * 0.07);
      else if (m === 3) { g.moveTo(x + z * 0.1, y - z * 0.2); g.lineTo(x + z * 0.5, y + z * 0.2); g.moveTo(x + z * 0.5, y - z * 0.2); g.lineTo(x + z * 0.1, y + z * 0.2); }
      else g.arc(x + z * 0.3, y, z * 0.16, 0.3, 5.6);
      g.stroke();
    }
    // an eraser on the wood corner, a pencil along the bottom edge
    g.save(); g.translate(W - z * 0.32, H - z * 0.2); g.rotate(-0.5);
    g.fillStyle = '#e7a7a0'; g.fillRect(-z * 0.45, -z * 0.13, z * 0.6, z * 0.26); g.fillStyle = '#5a7fb0'; g.fillRect(z * 0.15, -z * 0.13, z * 0.3, z * 0.26); g.restore();
    g.save(); g.translate(z * 0.4, H - z * 0.1); g.rotate(-0.04);
    g.fillStyle = '#e8c34a'; g.fillRect(0, -z * 0.07, z * 2.2, z * 0.14); g.fillStyle = '#e9d2a8'; g.beginPath(); g.moveTo(z * 2.2, -z * 0.07); g.lineTo(z * 2.45, 0); g.lineTo(z * 2.2, z * 0.07); g.fill();
    g.fillStyle = '#333'; g.beginPath(); g.moveTo(z * 2.38, -z * 0.02); g.lineTo(z * 2.45, 0); g.lineTo(z * 2.38, z * 0.02); g.fill(); g.restore();
    }
    // the road: fill, a light pencil hatch (Desk) or soil specks (Garden), a dark edge where road meets ground, the dashed centre line
    g.fillStyle = RD.fill;
    for (k in t) { a = k.split(','); g.fillRect(+a[0] * z, +a[1] * z, z, z); }
    if (gard) for (k in t) { a = k.split(','); for (var sp2 = 0; sp2 < 5; sp2++) { g.fillStyle = 'rgba(80,56,30,.25)'; g.fillRect(+a[0] * z + R() * z, +a[1] * z + R() * z, 2, 2); } }
    else if (kit) { g.strokeStyle = 'rgba(62,76,96,.25)'; g.lineWidth = 1; for (k in t) { a = k.split(','); g.strokeRect(+a[0] * z + z * 0.12, +a[1] * z + z * 0.12, z * 0.76, z * 0.76); } }
    else {
      g.strokeStyle = 'rgba(70,70,70,.14)'; g.lineWidth = 1;
      for (k in t) {
        a = k.split(','); x = +a[0] * z; y = +a[1] * z;
        g.save(); g.beginPath(); g.rect(x, y, z, z); g.clip();
        for (var h = -z; h < z; h += 5) { g.beginPath(); g.moveTo(x + h, y + z); g.lineTo(x + h + z, y); g.stroke(); }
        g.restore();
      }
    }
    g.strokeStyle = RD.edge; g.lineWidth = 2; g.lineCap = 'square'; g.beginPath();
    for (k in t) {
      a = k.split(','); var cc = +a[0], rr = +a[1], X = cc * z, Y = rr * z;
      if (!t[cc + ',' + (rr - 1)] && rr > 0) { g.moveTo(X, Y); g.lineTo(X + z, Y); }
      if (!t[cc + ',' + (rr + 1)] && rr < NR() - 1) { g.moveTo(X, Y + z); g.lineTo(X + z, Y + z); }
      if (!t[(cc - 1) + ',' + rr] && cc > 0) { g.moveTo(X, Y); g.lineTo(X, Y + z); }
      if (!t[(cc + 1) + ',' + rr] && cc < NC() - 1) { g.moveTo(X + z, Y); g.lineTo(X + z, Y + z); }
    }
    g.stroke(); g.lineCap = 'round';
    if (gard) puddles(g, z);
    if (kit || att) kitchenSplits(g, z);
    g.strokeStyle = RD.dash; g.lineWidth = 1.5; g.setLineDash([4, 6]);
    s.paths.forEach(function (p) { g.beginPath(); p.seg.forEach(function (sg, i) { if (!i) g.moveTo(P(sg.a[0]), P(sg.a[1])); g.lineTo(P(sg.b[0]), P(sg.b[1])); }); g.stroke(); });
    g.setLineDash([]);
    g.strokeStyle = kit ? 'rgba(150,140,120,.55)' : att ? 'rgba(40,28,14,.16)' : 'rgba(0,0,0,.10)'; g.lineWidth = kit ? 1.5 : 1; g.beginPath();   // the Kitchen: grout lines are the grid
    for (c = 1; c < NC(); c++) { g.moveTo(c * z + 0.5, 0); g.lineTo(c * z + 0.5, H); }
    for (r = 1; r < NR(); r++) { g.moveTo(0, r * z + 0.5); g.lineTo(W, r * z + 0.5); }
    g.stroke();
    // IN in a little box; the store, a red house
    s.paths.forEach(function (p) {
      var e = ends(p), qq = z * 0.3;
      g.fillStyle = C.card; g.fillRect(e[0] - z * 0.28, e[1] - z * 0.2, z * 0.56, z * 0.4); g.strokeStyle = C.fg; g.lineWidth = 1.5; g.strokeRect(e[0] - z * 0.28, e[1] - z * 0.2, z * 0.56, z * 0.4);
      g.fillStyle = C.fg; g.font = '700 ' + Math.round(z * 0.26) + 'px ' + C.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('IN', e[0], e[1] + 1);
      g.fillStyle = C.spot; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath();
      g.moveTo(e[2] - qq, e[3] + qq * 0.85); g.lineTo(e[2] - qq, e[3] - qq * 0.15); g.lineTo(e[2], e[3] - qq); g.lineTo(e[2] + qq, e[3] - qq * 0.15); g.lineTo(e[2] + qq, e[3] + qq * 0.85); g.closePath();
      g.stroke(); g.fill();
    });
  }
  var topc = null, darkc = null, darkKey = '';
  function layer(c, W, H) { c = c || document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); var g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return [c, g]; }
  function background(W, H) {
    var key = s.map + ':' + tile + ':' + dpr + ':' + NC();
    if (key !== bgKey) {
      var L = layer(bgc, W, H); bgc = L[0];
      if (s.dark) { deskArt(L[1], W, H, 'base'); var T2 = layer(topc, W, H); topc = T2[0]; deskArt(T2[1], W, H, 'top'); }
      else deskArt(L[1], W, H);
      bgKey = key; bgDraws++; darkKey = '';
    }
    return bgc;
  }
  // The Attic's dark: one layer at 36%, holes cut round each Lamp's light, a warm pool on top. Painted again
  // only when the Lamps change (built, sold, upgraded) or the board size does; each frame draws the image.
  function darkLayer(W, H) {
    var ls = s.towers.filter(function (t) { return t.k === 'lamp' || (t.k === 'mirror' && s.mods.mirLit); });
    var key = bgKey + '|' + ls.map(function (t) { var p = BP.towerPos(t); return p[0] + ',' + p[1] + ',' + (t.k === 'lamp' ? BP.stats(t).range : s.mods.mirLit); }).join(';');
    if (key === darkKey) return darkc;
    var L = layer(darkc, W, H), g = L[1]; darkc = L[0];
    g.fillStyle = 'rgba(38,26,14,.36)'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    ls.forEach(function (t) {
      var p = BP.towerPos(t), r0 = P(t.k === 'lamp' ? BP.stats(t).range : s.mods.mirLit), cx = P(p[0]), cy = P(p[1]);
      var rg = g.createRadialGradient(cx, cy, r0 * 0.15, cx, cy, r0);
      rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.85, 'rgba(0,0,0,.9)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(cx - r0, cy - r0, r0 * 2, r0 * 2);
    });
    g.globalCompositeOperation = 'source-over';
    ls.forEach(function (t) {
      var p = BP.towerPos(t), r0 = P(t.k === 'lamp' ? BP.stats(t).range : s.mods.mirLit), cx = P(p[0]), cy = P(p[1]);
      var rg = g.createRadialGradient(cx, cy, r0 * 0.1, cx, cy, r0);
      rg.addColorStop(0, 'rgba(255,204,120,.34)'); rg.addColorStop(1, 'rgba(255,204,120,0)');
      g.fillStyle = rg; g.fillRect(cx - r0, cy - r0, r0 * 2, r0 * 2);
    });
    darkKey = key; darkDraws++;
    return darkc;
  }
  // Legs step as the bug walks: the phase comes from the distance walked (b.d), so a glued bug steps slowly.
  function legs(z, n, ph) {
    for (var i = -1; i <= 1; i++) {
      var sw = ph == null ? 0 : Math.sin(ph + (i ? 0 : Math.PI)) * z * 0.14, lx = i * z * 0.35;
      ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx + z * 0.04 + sw, -z * n); ctx.moveTo(lx, 0); ctx.lineTo(lx + z * 0.04 - sw, z * n); ctx.stroke();
    }
  }
  function antBody(z) {
    ctx.beginPath(); ctx.arc(-z * 0.42, 0, z * 0.24, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, z * 0.18, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(z * 0.36, 0, z * 0.2, 0, 7); ctx.fill();
  }
  function wings(z) {
    var f = 0.5 + 0.5 * flap(), body = ctx.fillStyle;
    ctx.save(); ctx.fillStyle = C['accent-soft']; ctx.strokeStyle = C.fg;
    [-1, 1].forEach(function (sd) {
      ctx.beginPath(); ctx.ellipse(-z * 0.05, sd * z * 0.42 * f, z * 0.38, z * 0.3 * f + 0.5, sd * 0.4, 0, 7); ctx.fill(); ctx.stroke();
    });
    ctx.restore();
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, 0, z * 0.5, z * 0.14, 0, 0, 7); ctx.fill();
  }
  function hexPath(x, y, r) {
    ctx.beginPath();
    for (var i = 0; i < 6; i++) { var a = Math.PI / 3 * i + Math.PI / 6; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.closePath();
  }
  var SIZE = { mite: 0.24, beetle: 0.36, moth: 0.34, shade: 0.32, roach: 0.36, grub: 0.36, nurse: 0.34, snail: 0.4,
    queen: 0.6, stag: 0.62, mother: 0.62, hive: 0.7, hopper: 0.36, leaf: 0.34, mole: 0.66, silver: 0.26, weevil: 0.36, king: 0.66, spider: 0.34, wasp: 0.32, smother: 0.64 };
  var LEAF = '#4f8a2e', SOIL = '#7a5636';
  function hopArc(b) {                       // a Hopper in the air: its place on the jump arc, or null
    for (var i = 0; i < ufx.length; i++) {
      var f = ufx[i]; if (f.type !== 'hopArc' || f.id !== b.id) continue;
      var p = prog(f); if (reduced() || p >= 1) return null;
      return [lerp(f.x, f.tx, eo(p)), lerp(f.y, f.ty, eo(p)) - tile * 0.9 * Math.sin(p * Math.PI)];
    }
    return null;
  }
  function drawBug(b, budget) {
    var B = BP.BUGS[b.t], x = P(b.pos[0]), y = P(b.pos[1]), p = s.paths[b.path], rm = reduced();
    var ahead = BP.posAt(p, Math.min(p.len, b.d + 0.05)), ang = Math.atan2(ahead[1] - b.pos[1], ahead[0] - b.pos[0]);
    var z = tile * (SIZE[b.t] || 0.32), k = b.t, ph = rm ? null : b.d * 14, hid = B.hide ? hiddenAlpha(b) : null;
    if (b.under > 0) {                            // a digger under the floor or lawn: a mound moves along
      var mp = rm ? 0 : Math.sin(T * 9) * 0.06;
      ctx.fillStyle = SOIL; ctx.beginPath(); ctx.ellipse(x, y + z * 0.1, z * (0.7 + mp), z * 0.38, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#5b3f26'; for (var cl = 0; cl < 4; cl++) { ctx.beginPath(); ctx.arc(x - z * 0.5 + cl * z * 0.33, y + z * 0.12, z * 0.08, 0, TAU); ctx.fill(); }
      return;
    }
    var ha = B.hop ? hopArc(b) : null;
    if (ha) { x = ha[0]; y = ha[1]; }
    var slowed = b.slowT > 0, acid = b.acidT > 0, flames = acid && budget.burn > 0, pose = null;
    if (flames) budget.burn--;
    if (B.fly) {                                  // flyers: a shadow on the ground, the bug bobs above it
      var lift = rm ? 0.5 : 0.5 + 0.5 * Math.sin(T * 3 + b.id);
      ctx.fillStyle = C.fg; ctx.globalAlpha = 0.1 + 0.12 * (1 - lift);
      ctx.beginPath(); ctx.ellipse(x - 2, y + z * 0.5, z * (0.85 - 0.3 * lift), z * (0.3 - 0.07 * lift) + 0.5, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1; y -= z * (0.2 + 0.25 * lift);
    }
    if (B.boss && !rm && !B.fly) {                // heavy steps: a puff of dust behind each step
      var st = (b.d * 3) % 1, bx = x - Math.cos(ang) * z * 0.8, by = y - Math.sin(ang) * z * 0.8;
      puffs(bx, by + z * 0.3, st, 4, z * 0.5, C.line);
    }
    if (slowed && !rm) { var w = Math.sin(T * 26 + b.id); pose = [w * 0.14, 1 + w * 0.05, 1 - w * 0.05]; }
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang + (pose ? pose[0] : 0)); if (pose) ctx.scale(pose[1], pose[2]);
    if (slowed) glueStrings(0, 0, z, clamp((2 - b.slowT) / 2));
    ctx.strokeStyle = C.fg; ctx.fillStyle = acid ? CHAR : C.fg; ctx.lineWidth = Math.max(1, z * 0.08); ctx.lineCap = 'round';
    if (hid) ctx.globalAlpha = hid.a;
    if (k === 'beetle' || k === 'stag') {       // shell: one oval with a seam, cracks as it loses health
      legs(z, 0.5, ph);
      ctx.beginPath(); ctx.ellipse(0, 0, z * 0.62, z * 0.42, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = C.card; ctx.beginPath(); ctx.moveTo(-z * 0.45, 0); ctx.lineTo(z * 0.4, 0); ctx.stroke();
      shellCracks(z, b.hp < b.max / 3 ? 2 : b.hp < b.max * 2 / 3 ? 1 : 0);
      if (k === 'stag') {                          // mandibles
        ctx.strokeStyle = C.fg; ctx.lineWidth = Math.max(1.5, z * 0.1);
        [-1, 1].forEach(function (sd) { ctx.beginPath(); ctx.moveTo(z * 0.55, sd * z * 0.12); ctx.quadraticCurveTo(z * 0.95, sd * z * 0.4, z * 0.98, -sd * z * 0.02); ctx.stroke(); });
      }
    } else if (k === 'moth' || k === 'mother') {
      wings(z);
    } else if (k === 'hopper') {                  // a grasshopper: a long green body, big folded back legs
      ctx.fillStyle = acid ? CHAR : '#3d6b24'; ctx.strokeStyle = C.fg;
      ctx.beginPath(); ctx.ellipse(0, 0, z * 0.62, z * 0.22, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(z * 0.62, 0, z * 0.16, 0, 7); ctx.fill();
      var kn = ha ? -0.2 : (ph == null ? 0 : Math.sin(ph * 0.5) * 0.05);
      [-1, 1].forEach(function (sd) { ctx.beginPath(); ctx.moveTo(-z * 0.05, sd * z * 0.12); ctx.lineTo(z * 0.2, sd * z * (0.55 + kn)); ctx.lineTo(-z * 0.75, sd * z * 0.3); ctx.stroke(); });
      ctx.beginPath(); ctx.moveTo(z * 0.7, -z * 0.05); ctx.lineTo(z * 1.05, -z * 0.35); ctx.moveTo(z * 0.7, z * 0.05); ctx.lineTo(z * 1.05, z * 0.35); ctx.stroke();
    } else if (k === 'spider' || k === 'smother') {   // a spider: 8 legs stepping, a round body, (the Mother) a red mark
      var lg = ph == null ? 0 : Math.sin(ph) * 0.12;
      ctx.lineWidth = Math.max(1, z * 0.07);
      for (var si = 0; si < 4; si++) [-1, 1].forEach(function (sd) {
        var off = (si - 1.5) * 0.28, sw2 = (si % 2 ? lg : -lg);
        ctx.beginPath(); ctx.moveTo(off * z * 0.6, 0); ctx.lineTo((off + sw2) * z, sd * z * 0.55); ctx.lineTo((off * 1.4 + sw2) * z, sd * z * 0.85); ctx.stroke();
      });
      ctx.beginPath(); ctx.ellipse(-z * 0.12, 0, z * 0.38, z * 0.32, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(z * 0.3, 0, z * 0.18, 0, 7); ctx.fill();
      if (k === 'smother') { ctx.fillStyle = C.spot; ctx.beginPath(); ctx.moveTo(-z * 0.12, -z * 0.14); ctx.lineTo(-z * 0.02, 0); ctx.lineTo(-z * 0.12, z * 0.14); ctx.lineTo(-z * 0.22, 0); ctx.closePath(); ctx.fill(); }
    } else if (k === 'wasp') {                    // a wasp: striped yellow body, fast wings
      var fw = 0.5 + 0.5 * flap();
      ctx.save(); ctx.fillStyle = 'rgba(214,221,230,.85)'; ctx.strokeStyle = C.fg; ctx.lineWidth = 1;
      [-1, 1].forEach(function (sd) { ctx.beginPath(); ctx.ellipse(-z * 0.05, sd * z * 0.32 * fw, z * 0.34, z * 0.18 * fw + 0.5, sd * 0.5, 0, 7); ctx.fill(); ctx.stroke(); });
      ctx.restore();
      ctx.fillStyle = acid ? CHAR : '#e0a92a'; ctx.beginPath(); ctx.ellipse(0, 0, z * 0.55, z * 0.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = C.fg; [-0.3, -0.05, 0.2].forEach(function (x0) { ctx.fillRect(x0 * z, -z * 0.2, z * 0.1, z * 0.4); });
      ctx.beginPath(); ctx.arc(z * 0.55, 0, z * 0.14, 0, 7); ctx.fill();
    } else if (k === 'silver') {                  // a silverfish: a grey teardrop, 3 tail bristles, a quick wiggle
      var wg = ph == null ? 0 : Math.sin(ph * 1.6) * 0.12;
      ctx.rotate(wg); ctx.fillStyle = acid ? CHAR : '#6d7784';
      ctx.beginPath(); ctx.moveTo(z * 0.7, 0); ctx.quadraticCurveTo(z * 0.3, -z * 0.38, -z * 0.6, 0); ctx.quadraticCurveTo(z * 0.3, z * 0.38, z * 0.7, 0); ctx.fill();
      ctx.lineWidth = 1; ctx.beginPath(); [-0.3, 0, 0.3].forEach(function (a) { ctx.moveTo(-z * 0.55, 0); ctx.lineTo(-z * 1.0, a * z); }); ctx.moveTo(z * 0.65, -z * 0.05); ctx.lineTo(z * 0.95, -z * 0.3); ctx.moveTo(z * 0.65, z * 0.05); ctx.lineTo(z * 0.95, z * 0.3); ctx.stroke();
    } else if (k === 'weevil') {                  // a weevil: a round dark body, a long snout
      legs(z, 0.48, ph);
      ctx.fillStyle = acid ? CHAR : '#3b2e24';
      ctx.beginPath(); ctx.ellipse(-z * 0.1, 0, z * 0.5, z * 0.38, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(z * 0.42, 0, z * 0.16, 0, 7); ctx.fill();
      ctx.lineWidth = Math.max(1.5, z * 0.1); ctx.beginPath(); ctx.moveTo(z * 0.55, 0); ctx.lineTo(z * 0.95, z * 0.06); ctx.stroke();
    } else if (k === 'king') {                    // the Roach King: a big roach with a red crown
      legs(z, 0.48, ph);
      ctx.beginPath(); ctx.ellipse(0, 0, z * 0.66, z * 0.32, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(z * 0.6, -z * 0.08); ctx.lineTo(z * 1.0, -z * 0.4); ctx.moveTo(z * 0.6, z * 0.08); ctx.lineTo(z * 1.0, z * 0.4); ctx.stroke();
      ctx.fillStyle = C.spot; ctx.beginPath(); ctx.moveTo(-z * 0.2, -z * 0.12); ctx.lineTo(-z * 0.15, z * 0.12); ctx.lineTo(z * 0.25, z * 0.12); ctx.lineTo(z * 0.3, -z * 0.12); ctx.lineTo(z * 0.15, 0); ctx.lineTo(z * 0.05, -z * 0.14); ctx.lineTo(-z * 0.05, 0); ctx.closePath(); ctx.fill();
    } else if (k === 'mole') {                    // a mole cricket: a brown body, a hood, big digging claws
      ctx.fillStyle = acid ? CHAR : SOIL;
      legs(z, 0.45, ph);
      ctx.beginPath(); ctx.ellipse(-z * 0.15, 0, z * 0.62, z * 0.34, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#5b3f26'; ctx.beginPath(); ctx.ellipse(z * 0.42, 0, z * 0.3, z * 0.3, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#5b3f26'; ctx.lineWidth = Math.max(2, z * 0.12);
      [-1, 1].forEach(function (sd) { ctx.beginPath(); ctx.moveTo(z * 0.55, sd * z * 0.2); ctx.lineTo(z * 0.85, sd * z * 0.45); ctx.lineTo(z * 0.95, sd * z * 0.3); ctx.stroke(); });
    } else if (k === 'roach') {                    // long oval, two feelers
      legs(z, 0.48, ph);
      ctx.beginPath(); ctx.ellipse(0, 0, z * 0.66, z * 0.3, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(z * 0.6, -z * 0.08); ctx.lineTo(z * 1.0, -z * 0.4); ctx.moveTo(z * 0.6, z * 0.08); ctx.lineTo(z * 1.0, z * 0.4); ctx.stroke();
    } else if (k === 'grub') {                     // pale and segmented; the segments ripple as it crawls
      ctx.fillStyle = C.card; ctx.lineWidth = Math.max(1, z * 0.07);
      for (var i = 3; i >= 0; i--) { var gy = ph == null ? 0 : Math.sin(ph * 0.6 + i) * z * 0.05; ctx.beginPath(); ctx.arc(-z * 0.5 + i * z * 0.34, gy, z * (0.2 + i * 0.03), 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = acid ? CHAR : C.fg; ctx.beginPath(); ctx.arc(z * 0.62, 0, z * 0.09, 0, 7); ctx.fill();
    } else if (k === 'snail') {                    // a spiral shell on a foot that stretches
      var ft = ph == null ? 1 : 1 + 0.06 * Math.sin(ph * 0.5);
      ctx.beginPath(); ctx.ellipse(z * 0.1, z * 0.18, z * 0.75 * ft, z * 0.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = C.card; ctx.beginPath(); ctx.arc(-z * 0.08, -z * 0.08, z * 0.46, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      for (var a = 0; a < 12; a += 0.3) { var rr = z * 0.4 * (1 - a / 13); ctx[a ? 'lineTo' : 'moveTo'](-z * 0.08 + Math.cos(a) * rr, -z * 0.08 + Math.sin(a) * rr); }
      ctx.stroke();
    } else if (k === 'hive') {                     // a big comb
      ctx.fillStyle = C['card-2']; ctx.lineWidth = Math.max(1.5, z * 0.06);
      hexPath(0, 0, z * 0.78); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 1;
      [[0, 0], [z * 0.36, 0], [-z * 0.36, 0], [z * 0.18, z * 0.32], [-z * 0.18, z * 0.32], [z * 0.18, -z * 0.32], [-z * 0.18, -z * 0.32]].forEach(function (q) { hexPath(q[0], q[1], z * 0.17); ctx.stroke(); });
    } else {                                       // ant-like: three body parts
      legs(z, 0.5, ph);
      antBody(z);
      if (k === 'leaf' && b.leaf > 0) {           // Leafcutter: an ant under a green leaf (the leaf blocks its first hits)
        ctx.fillStyle = LEAF; ctx.strokeStyle = '#2f5a1a'; ctx.lineWidth = 1;
        var lw = rm ? 0 : Math.sin(T * 6 + b.id) * 0.12;
        ctx.save(); ctx.rotate(-0.6 + lw); ctx.beginPath(); ctx.ellipse(-z * 0.1, -z * 0.35, z * 0.55, z * 0.28, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-z * 0.6, -z * 0.35); ctx.lineTo(z * 0.4, -z * 0.35); ctx.stroke(); ctx.restore();
        if (b.leaf === 1) { ctx.strokeStyle = C.card; ctx.beginPath(); ctx.moveTo(-z * 0.2, -z * 0.6); ctx.lineTo(z * 0.05, -z * 0.15); ctx.stroke(); }
      }
      if (k === 'nurse') { ctx.fillStyle = C.spot; ctx.fillRect(-z * 0.1, -z * 0.04, z * 0.2, z * 0.08); ctx.fillRect(-z * 0.04, -z * 0.1, z * 0.08, z * 0.2); }
    }
    ctx.globalAlpha = 1;
    if (slowed) frostShell(z, clamp((2 - b.slowT) / 0.25));   // glue: an ice-blue shell while slowed
    ctx.restore();
    if (flames) burn(x, y, z * 0.6, T + b.id * 0.37, burnTick(T + b.id * 0.37, 0.5));   // Acid Glue: burns
    if (hid && hid.vis > 0.6 && BP.seen(s, b, false)) {
      ctx.strokeStyle = C.pencil; ctx.setLineDash([2, 2]); ctx.lineWidth = 1.2; ctx.globalAlpha = hid.vis;
      ctx.beginPath(); ctx.arc(x, y, z * 0.9, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    if (B.boss) { ctx.fillStyle = C.spot; for (var c = -1; c <= 1; c++) { ctx.beginPath(); ctx.arc(x + c * z * 0.25, y - z * 0.78, z * 0.08, 0, 7); ctx.fill(); } }
    if (B.heal) { ctx.strokeStyle = C.ok; ctx.globalAlpha = 0.35; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, P(1.2), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    if (b.hp < b.max && !B.boss) {
      var bw = Math.max(tile * 0.5, z * 1.2), f = Math.max(0, b.hp / b.max);
      ctx.fillStyle = C.line; ctx.fillRect(x - bw / 2, y - z * 0.85 - 4, bw, 3);
      ctx.fillStyle = C.spot; ctx.fillRect(x - bw / 2, y - z * 0.85 - 4, bw * f, 3);
    }
  }
  function ring(c, r, range) {
    ctx.strokeStyle = C.pencil; ctx.lineWidth = 1.5; ctx.fillStyle = C.pencil; ctx.globalAlpha = 0.08;
    ctx.beginPath(); ctx.arc(P(c + 0.5), P(r + 0.5), P(range), 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
  }
  function clampIn(v, n) { return Math.max(0.5, Math.min(n - 0.5, v)); }
  function draw() {
    if (!s) return;
    harvest();
    var W = P(NC()), H = P(NR()), rm = reduced();
    // The shake is an offset in this frame's transform only; the wood is painted past the edges so it leaves no smear.
    ctx.setTransform(dpr, 0, 0, dpr, shk.x * dpr, shk.y * dpr);
    ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = ['', DESK.wood, '#cde0ac', '#f3efe6', '#b9a382'][BP.worldOf(s.map).id] || DESK.wood; ctx.fillRect(-4, -4, W + 8, H + 8);
    ctx.drawImage(background(W, H), 0, 0, W, H);
    if (s.dark) { ctx.drawImage(darkLayer(W, H), 0, 0, W, H); ctx.drawImage(topc, 0, 0, W, H); }   // planks, dark, then the road over it
    if (s.fx.some(function (f) { return f.k === 'bite'; })) s.paths.forEach(function (p) {
      var e = ends(p); ctx.strokeStyle = C.spot; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e[2], e[3], tile * 0.55, 0, 7); ctx.stroke();
    });
    if (sel && (sel.tile || sel.split)) {
      ctx.strokeStyle = C.pencil; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
      if (sel.q != null) { var qx = BP.quarterXY(sel.c, sel.r, sel.q); ctx.strokeRect(P(qx[0] - 0.25) + 1.5, P(qx[1] - 0.25) + 1.5, tile / 2 - 3, tile / 2 - 3); }
      else ctx.strokeRect(P(sel.c) + 2, P(sel.r) + 2, tile - 4, tile - 4);
      ctx.setLineDash([]);
    }
    if (cursor && document.activeElement === cv && !(sel && sel.c === cursor.c && sel.r === cursor.r)) {
      ctx.strokeStyle = C.fg; ctx.lineWidth = 2;
      if (cursor.q != null) { var cq = BP.quarterXY(cursor.c, cursor.r, cursor.q); ctx.strokeRect(P(cq[0] - 0.25) + 1, P(cq[1] - 0.25) + 1, tile / 2 - 2, tile / 2 - 2); }
      else ctx.strokeRect(P(cursor.c) + 1, P(cursor.r) + 1, tile - 2, tile - 2);
    }
    // A Shade on the board: each Lamp's light shows as a pool, two flat discs (a big image here cost
    // 150 ms spikes in headless Chromium).
    if (s.bugs.some(function (b) { return BP.BUGS[b.t].hide; })) lamps().forEach(function (t) {
      var rr = P(BP.stats(t).range), lx = P(t.c + 0.5), ly = P(t.r + 0.5);
      ctx.fillStyle = C['accent-soft']; ctx.globalAlpha = 0.3;
      ctx.beginPath(); ctx.arc(lx, ly, rr, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(lx, ly, rr * 0.7, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    });
    s.towers.forEach(function (t) {
      var on = sel && sel.tower === t, o = towersSeen[t.id], age = o ? T - o.born : 9;
      var tp = BP.towerPos(t), half = t.q != null, cx = P(tp[0]), cy = P(tp[1]), bz = half ? tile / 2 : tile;
      var sc = rm || age >= 0.4 ? 1 : back(clamp(age / 0.4));
      ctx.save();
      if (sc !== 1) { ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy); }
      ctx.fillStyle = C.card; ctx.strokeStyle = C.fg; ctx.lineWidth = on ? 3 : 1;
      var bx = cx - bz / 2, by = cy - bz / 2, pad = half ? 1.5 : 3;
      ctx.fillRect(bx + pad, by + pad, bz - pad * 2, bz - pad * 2); ctx.strokeRect(bx + pad + 0.5, by + pad + 0.5, bz - pad * 2 - 1, bz - pad * 2 - 1);
      var dy = t.fire > 0 && t.k === 'stamp' && !rm ? tile * 0.05 : 0;
      drawTower(ctx, t.k, cx, cy - bz * 0.04 + dy, bz * 0.8, t.k === 'trap' && t.cd > 0 ? -1 : t.lvl);
      if (t.k === 'trap' && t.lvl) { ctx.fillStyle = C.pencil; for (var lv = 0; lv < t.lvl; lv++) { ctx.beginPath(); ctx.arc(cx - bz * 0.24 + lv * bz * 0.13, cy + bz * 0.37, bz * 0.045, 0, 7); ctx.fill(); } }
      if (s.dark && !BP.lit(s, t)) { ctx.fillStyle = 'rgba(38,26,14,.28)'; ctx.fillRect(bx + pad, by + pad, bz - pad * 2, bz - pad * 2); }   // in the dark
      if (t.webT > 0) {                          // webbed: threads over the box, a ring that empties as the web lets go
        ctx.strokeStyle = 'rgba(250,250,245,.95)'; ctx.lineWidth = 1;
        for (var wi = 0; wi < 4; wi++) { var wa = wi * Math.PI / 4; ctx.beginPath(); ctx.moveTo(cx - Math.cos(wa) * bz * 0.45, cy - Math.sin(wa) * bz * 0.45); ctx.lineTo(cx + Math.cos(wa) * bz * 0.45, cy + Math.sin(wa) * bz * 0.45); ctx.stroke(); }
        ctx.beginPath(); ctx.arc(cx, cy, bz * 0.22, 0, TAU); ctx.stroke();
        ctx.strokeStyle = C.fg; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, bz * 0.47, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, t.webT / BP.WEB_T)); ctx.stroke();
      }
      ctx.restore();
    });
    if (sel && sel.tower) { var rp = BP.towerPos(sel.tower); ring(rp[0] - 0.5, rp[1] - 0.5, BP.runStats(s, sel.tower).range); }
    if (s.clouds) s.clouds.forEach(function (c2) {     // Pepper clouds: soft brown puffs and red flecks
      if (c2.ink) {                                     // an Ink Pool: a flat navy puddle that fades
        ctx.globalAlpha = Math.min(1, c2.t / 0.6) * 0.28; ctx.fillStyle = '#1f2d5a';
        ctx.beginPath(); ctx.ellipse(P(c2.x), P(c2.y), P(c2.r) * 0.8, P(c2.r) * 0.6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; return;
      }
      var a = Math.min(1, c2.t / 0.6) * 0.32, R0 = P(c2.r), cx2 = P(c2.x), cy2 = P(c2.y), dr = rm ? 0 : (c2.life - c2.t) * 0.2;
      ctx.fillStyle = '#a0866a';
      for (var pi = 0; pi < 5; pi++) { var an = pi * 1.26 + dr; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(cx2 + Math.cos(an) * R0 * 0.45, cy2 + Math.sin(an) * R0 * 0.35, R0 * 0.55, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = Math.min(1, c2.t / 0.6) * 0.8; ctx.fillStyle = C.spot;
      for (var fi = 0; fi < 7; fi++) { var fa = fi * 0.9 + dr * 3; ctx.fillRect(cx2 + Math.cos(fa) * R0 * 0.6 * rnd(fi), cy2 + Math.sin(fa) * R0 * 0.5 * rnd(fi + 3) - (rm ? 0 : (T * 6 + fi) % 4), 2, 2); }
      ctx.globalAlpha = 1;
    });
    var budget = { burn: MAX_BURN };
    s.bugs.forEach(function (b) { drawBug(b, budget); });
    // A boss on the board: its name and health in a band at the top.
    var boss = s.bugs.filter(function (b) { return BP.BUGS[b.t].boss; })[0];
    if (boss) {
      var bw = W - 16, f = Math.max(0, boss.hp / boss.max);
      ctx.fillStyle = C.card; ctx.globalAlpha = 0.9; ctx.fillRect(0, 0, W, tile * 0.62); ctx.globalAlpha = 1;
      ctx.fillStyle = C.fg; ctx.font = '700 ' + Math.round(tile * 0.27) + 'px ' + C.font; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(BP.BUGS[boss.t].name, 8, tile * 0.2);
      ctx.fillStyle = C.line; ctx.fillRect(8, tile * 0.38, bw, 6);
      ctx.fillStyle = C.spot; ctx.fillRect(8, tile * 0.38, bw * f, 6);
    }
    drawUfx();
  }

  // ---- v1.102.0 Library hook (bugpath-lib.js): the game's own drawing on another canvas. scene() swaps
  // ctx, tile, the state (st: { paths, towers }) and the clock for the call only, then puts them back.
  window.BugPathArt = {
    tips: TIPS, still: STILL, reduced: reduced, colors: function () { return C; },
    forkSay: function (k, side) { return forkSay({ k: k, mods: {} }, side); },   // the tower sheet's own fork words (no tree)
    icon: function (g, k, x, y, z, lvl) { drawTower(g, k, x, y, z, lvl); },
    scene: function (g, z, clock, st, fn) {
      var c0 = ctx, t0 = tile, s0 = s, T0 = T; ctx = g; tile = z; s = st; T = clock;
      try { fn({ bug: function (b) { drawBug(b, { burn: 1 }); }, fx: function (type, f, p) { ctx.save(); DRAW[type](f, p); ctx.restore(); } }); }
      finally { ctx = c0; tile = t0; s = s0; T = T0; }
    }
  };

  // ---- the sheet under the board: what you tapped
  function statLine(st) {
    var a = ['Range ' + st.range];
    if (st.kind === 'push' && st.flood) a.push('soaks ' + st.multi + ' ground bugs: ' + pc(st.flood) + ' slower for 2 s', 'every ' + st.rate + ' s', 'no damage', 'no push');
    else if (st.kind === 'push') a.push('pushes ' + st.multi + ' bugs back ' + st.push, 'every ' + st.rate + ' s', 'no damage', 'ground only', BP.PUSH_MAX + ' pushes a bug');
    else if (st.kind === 'mirror') a.push('bounces Lamp sparks that end within ' + st.reach, st.focus ? 'a bounced spark hits 1 bug for ' + st.focus + 'x' : 'a fresh chain at full power', 'no shot of its own');
    else if (st.kind === 'trap') a.push('snaps the first ground bug on its square for ' + st.dmg, st.hold ? 'holds it ' + st.hold + ' s' : '', 'resets in ' + st.rate + ' s', 'on the road');
    else if (st.kind === 'cloud') a.push('a cloud ' + st.cloud + ' wide for ' + st.last + ' s', st.dps + ' a second', 'every ' + st.rate + ' s', 'stops healing', 'ground only');
    else if (st.kind === 'glue') a.push('slows ' + pc(st.slow), st.multi + ' bugs', st.freeze ? 'stops a bug ' + st.freeze + ' s' : '', st.acid ? 'acid ' + st.acid + '/s' : 'no damage');
    else a.push('hit ' + st.dmg + (st.shots ? ' to ' + st.shots + ' bugs' : st.splash ? ' to all near' : st.chain ? ', jumps to ' + st.chain : ''), 'every ' + st.rate + ' s');
    if (st.pool) a.push('the blot stays ' + st.poolT + ' s: ' + pc(st.pool) + ' slower');
    if (st.airX) a.push('x' + st.airX + ' on flyers');
    if (st.lure) a.push('flyers in its light ' + pc(st.lure) + ' slower');
    if (st.bossX) a.push('+' + pc(st.bossX) + ' on bosses');
    if (st.dark) a.push('in the dark: -30% range, no sight of hidden bugs');
    if (st.kind === 'push' || st.kind === 'cloud' || st.kind === 'mirror' || st.kind === 'trap') return a.filter(Boolean).join(' · ');
    if (st.small) a.push('small: fits a quarter');
    if (st.air) a.push('hits flyers'); else a.push('not flyers');
    if (st.see) a.push('sees hidden');
    if (st.kind === 'point') a.push(st.pierce ? 'goes through shells' : 'shells block it');
    return a.filter(Boolean).join(' · ');
  }
  function pc(f) { return Math.round(f * 100) + '%'; }
  // A fork side in a few words, read from its numbers in this run (a tower as it would be with that side).
  function forkSay(t, side) {
    var st = BP.stats({ k: t.k, lvl: 2, fork: side, mods: t.mods }), k = t.k, a = side === 'a';
    if (k === 'pin') return a ? 'Hit ' + st.dmg + ' every ' + st.rate + ' s, x' + st.airX + ' on flyers. Range ' + st.range + ', sees hidden. Shells block it.'
      : st.shots + ' needles at ' + st.shots + ' bugs, hit ' + st.dmg + ' each, every ' + st.rate + ' s. Range ' + st.range + ', sees hidden.';
    if (k === 'ink') return a ? 'Hit ' + st.dmg + ' to all near, every ' + st.rate + ' s.' : 'Hit ' + st.dmg + '. The blot stays ' + st.poolT + ' s as a pool: ground bugs in it ' + pc(st.pool) + ' slower.';
    if (k === 'glue') return a ? 'Stuck bugs take ' + st.acid + ' a second.' : 'Each blob stops the bug ' + st.freeze + ' s' + (t.mods && t.mods.glueBoss ? '' : ', bosses half') + '. Sticks ' + st.slowT + ' s.';
    if (k === 'lamp') return a ? 'Flyers in its light fly ' + pc(st.lure) + ' slower. Sparks hit flyers first. Hit ' + st.dmg + '.' : 'Hit ' + st.dmg + '. Each spark jumps to ' + st.chain + ' bugs.';
    if (k === 'stamp') return a ? 'Hits all within ' + st.splash + ', every ' + st.rate + ' s.' : 'Hit ' + st.dmg + ' every ' + st.rate + ' s, +' + pc(st.bossX) + ' on bosses.';
    if (k === 'sprinkler') return a ? 'Pushes ' + st.push + ' back, every ' + st.rate + ' s.' : 'No push. Soaks up to ' + st.multi + ' ground bugs: ' + pc(st.flood) + ' slower for 2 s.';
    if (k === 'tack') return a ? 'Every ' + st.rate + ' s, range ' + st.range + '.' : 'Hit ' + st.dmg + ' every ' + st.rate + ' s, range ' + st.range + '. Goes through shells.';
    if (k === 'pepper') return a ? 'A cloud ' + st.cloud + ' wide, every ' + st.rate + ' s.' : 'A small cloud ' + st.cloud + ' wide, ' + st.dps + ' a second.';
    if (k === 'mirror') return a ? 'A bounced spark jumps ' + st.bonus + ' more.' : 'A bounced spark hits 1 bug for ' + st.focus + 'x.';
    return a ? 'Resets in ' + st.rate + ' s.' : 'Hit ' + st.dmg + ', holds the bug ' + st.hold + ' s, resets in ' + st.rate + ' s.';
  }
  function say(t) { sheetEl.innerHTML = t ? '<p class="say">' + t + '</p>' : ''; }
  function sheet() {
    sheetEl.classList.toggle('top', !!(compact && sel && sel.r != null && sel.r >= 5));
    if (mode !== 'play') { say(''); return; }
    if (!sel) { say(chipTip || (compact ? '' : 'Tap an empty square to build. Tap a tower to upgrade or sell it.')); return; }
    if (sel.path && sel.road) {
      var rk = s.kit.filter(function (k) { return BP.TOWERS[k].road; });
      sheetEl.innerHTML = '<p class="say">A road square: only a Snap Trap goes here.</p><div class="picks" style="--n:' + rk.length + '">' + rk.map(function (k) {
        var T = BP.TOWERS[k], c = BP.costOf(s, k);
        return '<button class="btn pick" type="button" data-k="' + k + '"' + (s.gold < c ? ' disabled' : '') + ' aria-label="Build ' + T.name + ', ' + c + ' gold"><canvas width="60" height="60" data-icon="' + k + '"></canvas><span class="nm">' + T.name + '</span><span class="cost">' + c + '</span></button>';
      }).join('') + '</div>';
      sheetEl.querySelectorAll('canvas[data-icon]').forEach(function (c) { var g = c.getContext('2d'); g.scale(2, 2); drawTower(g, c.dataset.icon, 15, 15, 28, 0); });
      sheetEl.querySelectorAll('.pick').forEach(function (b) { b.onclick = function () { buyRoad(b.dataset.k); }; });
      return;
    }
    if (sel.path) { say(sel.wet ? 'A puddle on the path: bugs walk 30% slower here.' : 'Bugs walk here. Build on the ' + (BP.worldOf(s.map).id === 2 ? 'grass.' : BP.worldOf(s.map).id === 3 ? 'floor tiles.' : 'white squares.')); return; }
    if (sel.pond) { say('A puddle: no building on water.'); return; }
    if (sel.split) {
      var qs = [0, 1, 2, 3].map(function (q) {
        var lane = !!s.laneQ[sel.c + ',' + sel.r + ',' + q], t = BP.towerAt(s, sel.c, sel.r, q);
        return '<button class="btn quarter' + (lane ? ' lane' : t ? ' has' : '') + '" type="button" data-q="' + q + '"' + (lane ? ' disabled' : '') +
          ' aria-label="Quarter ' + (q + 1) + ': ' + quarterSay(sel.c, sel.r, q) + '">' + (lane ? 'path<small>no build</small>' : t ? BP.TOWERS[t.k].name : 'free') + '</button>';
      }).join('');
      sheetEl.innerHTML = '<div class="qsheet"><div class="quarters" role="group" aria-label="The 4 quarters of this square">' + qs + '</div>' +
        '<p class="say"><b>Split square:</b> tap a free quarter, then a small tower (' + s.kit.filter(function (k) { return BP.TOWERS[k].small; }).map(function (k) { return BP.TOWERS[k].name; }).join(', ') + '). Big towers need a whole square.</p></div>';
      sheetEl.querySelectorAll('.quarter').forEach(function (b) { b.onclick = function () { pickQuarter(sel.c, sel.r, +b.dataset.q); }; });
      return;
    }
    if (sel.tile) {
      var kit = sel.q != null ? s.kit.filter(function (k) { return BP.TOWERS[k].small; }) : s.kit;
      if (!kit.length) { say('Only small towers fit a quarter, and none is in your loadout.'); return; }
      sheetEl.innerHTML = '<div class="picks" style="--n:' + (kit.length > 5 ? 3 : kit.length) + '">' + kit.map(function (k) {
        var T = BP.TOWERS[k], c = BP.costOf(s, k);
        return '<button class="btn pick" type="button" data-k="' + k + '"' + (s.gold < c ? ' disabled' : '') +
          ' aria-label="Build ' + T.name + ', ' + c + ' gold"><canvas width="60" height="60" data-icon="' + k + '"></canvas><span class="nm">' + T.name + '</span><span class="cost">' + c + '</span></button>';
      }).join('') + '</div>';
      sheetEl.querySelectorAll('canvas[data-icon]').forEach(function (c) { var g = c.getContext('2d'); g.scale(2, 2); drawTower(g, c.dataset.icon, 15, 15, 28, 0); });
      sheetEl.querySelectorAll('.pick').forEach(function (b) { b.onclick = function () { buy(b.dataset.k); }; });
      return;
    }
    var t = sel.tower, T = BP.TOWERS[t.k], sv = BP.sellValue(t);
    if (t.lvl === 1) {   // the last upgrade: pick a side, A or B (kept: selling is the undo)
      sheetEl.innerHTML = '<div class="tinfo fork"><h3>' + T.name + ' · ' + T.ups[0].name + ' <small>level 2 of 3</small>' + LIB_BTN(t.k) + '</h3>' +
        '<p class="fh">Final upgrade: pick one</p>' + ['a', 'b'].map(function (sd) {
          var F = BP.FORKS[t.k][sd], c = BP.upCost(t, s, sd), txt = forkSay(t, sd);
          return '<button class="btn fcard" type="button" id="fork-' + sd + '" data-side="' + sd + '"' + (s.gold < c ? ' disabled' : '') +
            ' aria-label="' + sd.toUpperCase() + ': ' + F.name + ', ' + c + ' gold. ' + txt + ' Good vs ' + F.vs + '."><b><i>' + sd.toUpperCase() + '</i>' + F.name + '</b>' +
            '<small>' + txt + '</small><span class="vs">vs ' + F.vs + '</span><span class="fc">' + c + ' gold</span></button>';
        }).join('') +
        '<button class="btn" id="sell" type="button" aria-label="Sell for ' + sv + ' gold">Sell<small>+' + sv + ' gold' + (t.fresh ? ', all back' : '') + '</small></button>' +
        '<p class="fnote">You keep your pick. Sell the tower to choose again.</p></div>';
      sheetEl.querySelectorAll('.fcard').forEach(function (b) {
        b.onclick = function () { var sd = b.dataset.side; if (BP.upgrade(s, t, sd)) { tell(BP.FORKS[t.k][sd].name + '. You keep it; sell the tower to choose again.'); saveRun(); refresh(); } };
      });
      $('sell').onclick = function () { var v = BP.sell(s, t); sel = null; tell('Sold for ' + v + ' gold.'); saveRun(); refresh(); };
      libHook(t.k);
      if (!compact && sheetEl.scrollIntoView) sheetEl.scrollIntoView({ block: 'nearest' });   // the 2 cards: keep them on screen
      return;
    }
    var up = t.lvl < 2 ? T.ups[t.lvl] : null, uc = BP.upCost(t, s), F = t.lvl === 2 && BP.FORKS[t.k] ? BP.FORKS[t.k][t.fork] : null;
    sheetEl.innerHTML = '<div class="tinfo"><h3><span>' + T.name + (F ? ' · <i class="fk">' + t.fork.toUpperCase() + '</i>' + F.name : t.lvl ? ' · ' + T.ups[t.lvl - 1].name : '') + '</span> <small>level ' + (t.lvl + 1) + ' of 3</small>' + LIB_BTN(t.k) + '</h3>' +
      '<p class="stat">' + statLine(BP.runStats(s, t)) + '</p>' +
      (up ? '<button class="btn primary" id="up" type="button"' + (s.gold < uc ? ' disabled' : '') + ' aria-label="Upgrade to ' + up.name + ', ' + uc + ' gold: ' + UP_HINT[t.k][t.lvl] + '">' + up.name + '<small>' + uc + ' gold · ' + UP_HINT[t.k][t.lvl] + '</small></button>'
          : '<button class="btn" type="button" disabled>Fully upgraded<small>' + (F ? 'sell to choose again' : '&nbsp;') + '</small></button>') +
      '<button class="btn" id="sell" type="button" aria-label="Sell for ' + sv + ' gold">Sell<small>+' + sv + ' gold' + (t.fresh ? ', all back' : '') + '</small></button></div>';
    if ($('up')) $('up').onclick = function () { if (BP.upgrade(s, t)) { tell(T.ups[t.lvl - 1].name + '. Next: the final upgrade, pick A or B.'); saveRun(); refresh(); } };
    $('sell').onclick = function () { var v = BP.sell(s, t); sel = null; tell('Sold for ' + v + ' gold.'); saveRun(); refresh(); };
    libHook(t.k);
  }
  // v1.102.0: the Library button on the tower sheet opens that tower's card (the run pauses first).
  function LIB_BTN(k) { return window.BugPathLib ? '<button class="btn libt" id="libt" type="button" aria-label="' + BP.TOWERS[k].name + ' in the Library">Library</button>' : ''; }
  function libHook(k) { if ($('libt')) $('libt').onclick = function () { pause(); BugPathLib.open({ tower: k }); }; }
  function buy(k) {
    if (!sel || !sel.tile || mode !== 'play') return;
    var t = BP.build(s, k, sel.c, sel.r, sel.q);
    if (t) { sel = { tower: t, r: t.r }; tell(BP.TOWERS[k].name + ' built.'); saveRun(); }
    refresh();
  }
  function buyRoad(k) {
    if (!sel || !sel.path || mode !== 'play') return;
    var t = BP.build(s, k, sel.c, sel.r);
    if (t) { sel = { tower: t, r: t.r }; tell(BP.TOWERS[k].name + ' built on the road.'); saveRun(); }
    refresh();
  }
  function nextNote() {
    if (!s || s.running || s.over || mode !== 'play') return '';
    var w = s.wave + 1, ks = BP.newKinds(s.map, w), boss = BP.bossOf(s.map, w);
    var parts = BP.MAPS[s.map].waves[w - 1].map(function (g) { return g[1] + ' ' + BP.BUGS[g[0]].name + (g[1] > 1 && !BP.BUGS[g[0]].boss ? 's' : ''); });
    var tips = ks.map(function (k) { return TIPS[k]; }).filter(Boolean);
    if (boss && ks.indexOf(boss) < 0) tips.push(TIPS[boss]);
    return '<b>Wave ' + w + ':</b> ' + parts.join(', ') + '.' + (tips.length ? ' ' + tips.join(' ') : '');
  }

  // ---- HUD and flow
  var shownGold = -1;
  function hud() {
    $('lives').textContent = s ? s.lives : BP.LIVES;
    $('gold').textContent = s ? s.gold : BP.GOLD;
    $('wave').textContent = s ? s.wave + '/' + s.waves : '0/20';
    $('lives-box').classList.toggle('low', !!s && s.lives <= 5);
  }
  function refresh() {
    hud();
    var can = mode === 'play' && s && !s.running && !s.over;
    startBtn.disabled = !can;
    startL.textContent = s && s.over ? (s.won ? 'Stage held' : 'Stage lost') : s && s.running ? 'Wave ' + s.wave + ' coming' : (compact || NC() > 7 ? 'Wave ' : 'Start wave ') + (s ? Math.min(s.wave + 1, s.waves) : 1);
    speedBtn.setAttribute('aria-pressed', speed === 2 ? 'true' : 'false');
    nextEl.innerHTML = nextNote();
    chips();
    nextEl.hidden = compact;
    shownGold = s ? s.gold : -1;
    sheet();
    draw();
  }
  function tell(t) { live.textContent = t; }
  function toast(t) {
    toastEl.textContent = t; clearTimeout(toast.h);
    toast.h = setTimeout(function () { toastEl.textContent = ''; }, 2200);
  }

  // ---- the world select (bug-path-2/bp2-world mock): a card a world, its stages as chips with stars,
  // locked worlds 'Coming soon', and the Tower tree button with your Crumbs.
  var STAR = '\u2605';
  function starRow(n) { return '<span class="stars" aria-hidden="true">' + [0, 1, 2].map(function (i) { return '<i' + (i < n ? ' class="on"' : '') + '>' + STAR + '</i>'; }).join('') + '</span>'; }
  function stageNote(m) {
    var b = save.best[m], w = BP.worldOf(m), i = w.stages.indexOf(m), n = BP.starsOf(b), W = BP.MAPS[m].waves.length;
    if (!BP.unlocked(save, m)) return 'Win ' + BP.MAPS[w.stages[i - 1]].name + ' to open';
    return b && b.won ? 'Won · ' + n + (n === 1 ? ' star' : ' stars') + ' · best ' + b.lives + ' lives' : b ? 'Best: ' + b.wave + ' of ' + W + ' waves' : BP.MAPS[m].about;
  }
  function worldList() {
    mapsEl.className = 'maps worlds';
    mapsEl.innerHTML = '<div class="wtop2"><button class="btn primary treeb" id="treeb" type="button">Tower tree<small>' + save.crumbs + ' crumbs</small></button>' +
      '<button class="btn libb" id="libb" type="button">Library<small>towers, bugs</small></button></div>' + BP.WORLDS.map(function (w) {
      var open = BP.worldOpen(save, w.id), have = BP.worldStars(save, w);
      var right = open ? '<span class="wst">' + STAR + ' ' + have + '/' + w.stages.length * 3 + '</span>'
        : '<span class="wst off">' + (w.stages.length ? 'Locked' : 'Coming soon') + '<small>' + BP.STARS_TO_OPEN + ' stars to open</small></span>';
      var chips = open ? '<div class="stages">' + w.stages.map(function (m, i) {
        var b = save.best[m], ok = BP.unlocked(save, m), M = BP.MAPS[m];
        return '<button class="btn mapb stg' + (b && b.won ? ' won' : '') + '" type="button" data-map="' + m + '"' + (ok ? '' : ' disabled') +
          ' title="' + M.name + '" aria-label="Stage ' + (i + 1) + ', ' + M.name + '. ' + stageNote(m) + '"><span class="n">' + (ok ? i + 1 : LOCK_ICON) + '</span>' +
          starRow(BP.starsOf(b)) + '<small class="sr-only">' + (b && b.won ? 'Won' : '') + '</small></button>';
      }).join('') + '</div><p class="snames">' + w.stages.map(function (m, i) { return (i + 1) + ' ' + BP.MAPS[m].name; }).join(' · ') + '</p>' : '';
      return '<section class="world wc-' + w.id + (open ? '' : ' locked') + '" aria-label="World ' + w.id + ', ' + w.name + (open ? ', ' + have + ' stars' : ', locked: ' + BP.STARS_TO_OPEN + ' stars to open') + '">' +
        '<div class="wstrip" aria-hidden="true"></div><div class="wtop"><span class="wn">' + w.id + '</span><div class="wt"><b>' + w.name + '</b><small>' + w.about + '</small></div>' + right + '</div>' +
        chips + '<div class="tags">' + w.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div></section>';
    }).join('');
    mapsEl.querySelectorAll('.mapb').forEach(function (b) { b.onclick = function () { begin(+b.dataset.map); }; });
    $('treeb').onclick = function () { setMode('tree'); };
    $('libb').onclick = function () { if (window.BugPathLib) BugPathLib.open({}); };
  }

  // ---- the tower tree: a tab a branch, rows of pick-pairs. Tap a side of an open row to buy it with that
  // side; tap the other side of a bought row to swap (free). Respec: 70% back, after a second tap.
  var treeBr = 'common', respecArm = false;
  function treeView() {
    mapsEl.className = 'maps tree';
    var B = BP.TREE[treeBr], spent = BP.treeSpent(save.tree);
    var tabs = '<div class="ttabs" role="group" aria-label="Branches">' + BP.BRANCHES.map(function (br) {
      var n = BP.TREE[br].rows.filter(function (r, i) { return save.tree[BP.treeKey(br, i)]; }).length;
      var shut = br !== 'common' && BP.owned(save).indexOf(br) < 0;
      return '<button class="btn ttab" type="button" data-br="' + br + '" aria-pressed="' + (br === treeBr) + '"' + (shut ? ' disabled title="Opens with ' + BP.WORLDS[(BP.TOWER_WORLD[br] || 1) - 1].name + '"' : '') + '>' + BP.TREE[br].name + '<small>' + (shut ? BP.WORLDS[(BP.TOWER_WORLD[br] || 1) - 1].name.replace('The ', '') : n + '/' + BP.TREE[br].rows.length) + '</small></button>';
    }).join('') + '</div>';
    var rows = B.rows.map(function (row, i) {
      var key = BP.treeKey(treeBr, i), got = save.tree[key], prev = i === 0 || !!save.tree[BP.treeKey(treeBr, i - 1)];
      var can = BP.canBuyRow(save, treeBr, i), cost = BP.ROW_COST[i];
      var state = got ? 'bought' : !prev ? 'opens after row ' + i : can ? cost + ' crumbs: tap a side' : cost + ' crumbs';
      return '<div class="trow' + (got ? ' got' : '') + '"><p class="th">Row ' + (i + 1) + ' <small>' + state + '</small></p><div class="pair">' +
        row.map(function (box, j) {
          var side = j ? 'b' : 'a', on = got === side, dis = got ? false : !can;
          return '<button class="btn side" type="button" data-row="' + i + '" data-side="' + side + '" aria-pressed="' + on + '"' + (dis ? ' disabled' : '') +
            ' aria-label="' + box.name + ': ' + box.text + (box.fork ? ', helps ' + box.fork.toUpperCase() + ' ' + BP.FORKS[treeBr][box.fork].name : '') + (on ? ', picked' : got ? ', tap to swap' : can ? ', buy for ' + cost + ' crumbs' : '') + '"><b>' + box.name + (box.fork ? ' <i class="fk" title="Helps the ' + BP.FORKS[treeBr][box.fork].name + ' side">' + box.fork.toUpperCase() + '</i>' : '') + '</b><small>' + box.text + '</small></button>';
        }).join('') + '</div></div>';
    }).join('');
    mapsEl.innerHTML = tabs + rows + '<button class="btn" id="respec" type="button"' + (spent ? '' : ' disabled') + '>' +
      (respecArm ? 'Tap again: ' + Math.floor(spent * BP.RESPEC) + ' crumbs back' : 'Respec · 70% back') + '</button>';
    pnText.textContent = save.crumbs + ' crumbs. Each box helps one tower. Swap sides free between runs; a run keeps the tree it began with.';
    mapsEl.querySelectorAll('.ttab').forEach(function (b) { b.onclick = function () { treeBr = b.dataset.br; respecArm = false; treeView(); }; });
    mapsEl.querySelectorAll('.side').forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.row, sd = b.dataset.side, box = BP.TREE[treeBr].rows[i][sd === 'a' ? 0 : 1];
        if (save.tree[BP.treeKey(treeBr, i)]) { BP.pickSide(save, treeBr, i, sd); tell(box.name + ' picked.'); }
        else if (BP.buyRow(save, treeBr, i, sd)) tell(box.name + ' bought. ' + save.crumbs + ' crumbs left.');
        respecArm = false; write(); treeView();
        var f = mapsEl.querySelector('.side[data-row="' + i + '"][data-side="' + sd + '"]'); if (f) f.focus({ preventScroll: true });
      };
    });
    $('respec').onclick = function () {
      if (!respecArm) { respecArm = true; treeView(); $('respec').focus({ preventScroll: true }); return; }
      var back = BP.respec(save); respecArm = false; write(); tell('Tree cleared: ' + back + ' crumbs back.'); treeView();
    };
  }

  // ---- the loadout: with more than 6 towers you take 6 into a stage. The world's required towers
  // (BP.REQUIRED) sit first with a pin and cannot be taken off; you pick the rest.
  var kitFor = 0, kitPick = [];
  function kitView() {
    mapsEl.className = 'maps kit';
    var own = BP.owned(save), req = BP.required(BP.worldOf(kitFor).id, own), free = BP.KIT - req.length;
    var btn = function (k) {
      var r = req.indexOf(k) >= 0;
      return '<button class="btn kitb' + (r ? ' req' : '') + '" type="button" data-k="' + k + '" aria-pressed="' + (r || kitPick.indexOf(k) >= 0) + '"' +
        (r ? ' aria-disabled="true" aria-label="' + BP.TOWERS[k].name + ': must come"' : '') + '>' + BP.TOWERS[k].name + (r ? '<span class="pinr" aria-hidden="true"></span>' : '') + '</button>';
    };
    var picked = kitPick.filter(function (k) { return req.indexOf(k) < 0; }).length;
    mapsEl.innerHTML = (req.length ? '<p class="kith">Must take <small>this world\u2019s towers</small></p><div class="kitg" role="group" aria-label="Towers that must come">' + req.map(btn).join('') + '</div>' +
      '<p class="kith">Pick ' + free + ' <small>' + picked + ' of ' + free + ' picked</small></p>' : '') +
      '<div class="kitg" role="group" aria-label="Towers to take">' + own.filter(function (k) { return req.indexOf(k) < 0; }).map(btn).join('') + '</div>';
    pnText.textContent = 'Take ' + BP.KIT + ' towers into ' + BP.MAPS[kitFor].name + (req.length ? ', ' + req.length + ' must come: ' + picked + ' of ' + free : ': ' + kitPick.length + ' of ' + BP.KIT) + ' picked.';
    goBtn.disabled = !kitPick.length || kitPick.length > BP.KIT;
    mapsEl.querySelectorAll('.kitb').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.k, i = kitPick.indexOf(k);
        if (req.indexOf(k) >= 0) { tell(BP.TOWERS[k].name + ' must come to ' + BP.worldOf(kitFor).name + '.'); return; }
        if (i >= 0) kitPick.splice(i, 1); else if (kitPick.length < BP.KIT) kitPick.push(k);
        kitView();
      };
    });
  }

  function setMode(m, opts) {
    opts = opts || {};
    mode = m;
    var paused = m === 'paused', menu = m === 'pick' || m === 'tree' || m === 'kit';
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = menu || m === 'over';
    panel.hidden = m === 'play';
    panel.classList.toggle('long', menu);
    goBtn.hidden = !(paused || m === 'kit'); againBtn.hidden = !(paused || m === 'over' || m === 'tree' || m === 'kit');
    $('libp').hidden = !paused;   // v1.102.0: the Library from the pause menu
    goBtn.disabled = false;
    mapsEl.innerHTML = ''; mapsEl.className = 'maps';
    if (m === 'pick') {
      pnTitle.textContent = 'Bug Path';
      pnText.textContent = 'Pick a stage.';
      worldList();
      if (hasRun()) { goBtn.hidden = false; goBtn.textContent = 'Back to ' + BP.MAPS[s.map].name; }
    } else if (m === 'tree') {
      pnTitle.textContent = 'Tower tree';
      againBtn.textContent = 'Worlds';
      treeView();
    } else if (m === 'kit') {
      pnTitle.textContent = 'Pick your towers';
      goBtn.textContent = 'Start'; againBtn.textContent = 'Worlds';
      kitView();
    } else if (paused) {
      pnTitle.textContent = 'Paused';
      pnText.textContent = BP.MAPS[s.map].name + ' · wave ' + s.wave + ' of ' + s.waves + ' · ' + s.lives + ' lives · ' + s.gold + ' gold';
      goBtn.textContent = 'Resume'; againBtn.textContent = 'Worlds';
    } else if (m === 'over') {
      pnTitle.textContent = s.won ? 'Stage held' : 'The bugs got in';
      var nx = nextStage(s.map), n = BP.starsOf({ won: s.won, lives: s.lives }), cr = opts.crumbs ? ' +' + opts.crumbs + ' crumbs.' : '';
      pnText.textContent = s.won ? 'All ' + s.waves + ' waves held with ' + s.lives + ' lives left: ' + n + (n === 1 ? ' star.' : ' stars.') + cr + (opts.opened && nx ? ' ' + BP.MAPS[nx].name + ' is open.' : '')
        : 'You held ' + Math.max(0, s.wave - 1) + ' of ' + s.waves + ' waves on ' + BP.MAPS[s.map].name + '.' + cr;
      againBtn.textContent = 'Worlds';
      goBtn.hidden = false;
      goBtn.textContent = s.won ? (nx ? 'Play ' + BP.MAPS[nx].name : 'Play again') : 'Try again';
    }
    if (m !== 'play') { sel = null; live.textContent = pnTitle.textContent + '. ' + pnText.textContent; }
    refresh();
    if (m === 'pick') { var f = mapsEl.querySelector('.mapb:not([disabled])'); if (f && !opts.noFocus) f.focus({ preventScroll: true }); }
    else if (m === 'tree' || m === 'kit') { var t = mapsEl.querySelector('button:not([disabled])'); if (t && !opts.noFocus) t.focus({ preventScroll: true }); }
    else if (m !== 'play' && !opts.noFocus) goBtn.focus({ preventScroll: true });
  }
  // The next stage of the same world, or 0.
  function nextStage(m) { var w = BP.worldOf(m), i = w.stages.indexOf(m); return w.stages[i + 1] || 0; }
  function hasRun() { return !!(s && !s.over && save.run); }
  // Leaving a run that was under way: its best still counts, Stats gets a loss, and its Crumbs are paid.
  function abandon() {
    if (s && !s.over && s.wave > 0) { BP.noteBest(save, s); record(false); BP.payCrumbs(save, s); }
    save.run = null; write();
  }
  function begin(m, kit) {
    if (!BP.unlocked(save, m)) return;
    var own = BP.owned(save);
    if (!kit && own.length > BP.KIT) {
      kitFor = m; kitPick = BP.kitOf(own, save.kit, BP.worldOf(m).id); setMode('kit'); return;
    }
    abandon();
    var k = BP.kitOf(own, kit || save.kit, BP.worldOf(m).id);
    if (kit) save.kit = k.slice();
    var grid = s ? s.cols : 0;
    s = BP.newGame(m, { tree: save.tree, kit: k }); sel = null; cursor = null; acc = 0; chipTip = '';
    if (s.cols !== grid) fit();   // a 9 x 13 Garden map after a 7 x 11 Desk map, or back
    saveRun();
    setMode('play');
    toast(BP.MAPS[m].name + '. Tap a square by the path to build.');
  }
  function start() {
    if (mode !== 'play' || !BP.startWave(s)) return;
    sel = sel && sel.tower ? sel : null; chipTip = '';
    var boss = BP.bossOf(s.map, s.wave);
    tell('Wave ' + s.wave + ' started.' + (boss ? ' ' + BP.BUGS[boss].name + ' is coming.' : ''));
    if (boss) toast(BP.BUGS[boss].name + ' is coming!');
    refresh();
  }
  function pause() { if (mode === 'play') { setMode('paused'); saveRun(); } }
  function resume() { if (mode === 'paused') { last = 0; setMode('play'); } }
  function waveDone(w) {
    if (s.won) {
      var nx = nextStage(s.map), had = nx && BP.unlocked(save, nx);
      BP.noteBest(save, s); record(true);
      var cr = BP.payCrumbs(save, s);
      save.run = null; write();
      setMode('over', { opened: nx && !had && BP.unlocked(save, nx), crumbs: cr });
      if (window.FX) FX.confetti(70);
    } else if (s.over) {
      BP.noteBest(save, s); record(false);
      var cl = BP.payCrumbs(save, s);
      save.run = null; write();
      setMode('over', { crumbs: cl });
    } else {
      saveRun();
      toast('Wave ' + w + ' held: +' + BP.waveGold(s, w) + ' gold');
      if (window.FX) FX.confetti(24);   // a short shower; js/fx.js has its own off switch and reduced motion
      tell('Wave ' + w + ' held. ' + s.lives + ' lives, ' + s.gold + ' gold.');
      refresh();
    }
  }

  // ---- the next wave, as chips beside Start (before each wave): bug count, flyers, hidden, shells,
  // healers, fast, the boss. A tap shows a one-line tip in the sheet. Every tip is read from the rules in
  // bugpath.js: only towers with air (Pin, Lamp) hit flyers and Glue's pick skips them; a hidden bug is hit
  // only by a tower that sees (Lamp, level 3 Pin) or inside a Lamp's range; a Pin hit on a shell does 0;
  // healers mend bugs within 1.2 squares; bosses feel half the glue.
  var chipTip = '', chipKey = '';
  var ICONS = {
    count: '<path d="M5 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M11 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0" fill="currentColor"/>',
    fly: '<path d="M12 12c-3-5-8-6-9-3s4 5 9 3zm0 0c3-5 8-6 9-3s-4 5-9 3zM12 9v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    hide: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>',
    shell: '<ellipse cx="12" cy="12" rx="8" ry="6" fill="currentColor"/><path d="M5 12h14" stroke="#fff" stroke-width="1.5"/>',
    heal: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
    fast: '<path d="M4 6l6 6-6 6M12 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
    boss: '<path d="M3 18h18l-2-10-5 4-2-7-2 7-5-4z" fill="currentColor"/>',
    hop: '<path d="M3 19c4-12 14-12 18 0" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2"/><ellipse cx="12" cy="9" rx="4" ry="2" fill="currentColor"/>',
    leaf: '<path d="M4 20C4 9 11 4 20 4c0 9-5 16-16 16z" fill="currentColor"/><path d="M5 19L15 9" stroke="#fff" stroke-width="1.5"/>',
    lane: '<path d="M8 3v18M16 3v18" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2"/><path d="M9 10l3 3 3-3" fill="none" stroke="currentColor" stroke-width="2"/>',
    web: '<path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.3"/>',
    dark: '<path d="M20 15A8 8 0 1 1 9 4a7 7 0 0 0 11 11z" fill="currentColor"/>',
    dig: '<path d="M3 18c3-6 15-6 18 0z" fill="currentColor"/><path d="M12 4v7M9 8l3 3 3-3" fill="none" stroke="currentColor" stroke-width="2"/>'
  };
  function plural(k, n) { var nm = BP.BUGS[k].name; return n === 1 ? nm : nm.slice(-1) === 's' ? nm : nm + 's'; }
  function listOf(ks) { var a = ks.map(function (k) { return plural(k, 2); }); return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function bossTrick(k) {
    var B = BP.BUGS[k], t = [], d = {};
    if (B.shell) t.push('a shell, so Pins do nothing to it');
    if (B.fly) t.push('it flies, so only Pins and Lamps hit it');
    if (B.heal) t.push('it heals bugs near it, ' + B.heal + ' a second');
    if (B.web) t.push('it webs the ' + B.webs + ' nearest towers within ' + B.webR + ' squares every ' + B.web + ' s (they stop for ' + BP.WEB_T + ' s)');
    if (B.dig) t.push('every ' + B.dig + ' s it digs under for ' + BP.DIG_T + ' s (nothing can hit it), then pops up ' + BP.DIG_D + ' squares on');
    (B.split || []).forEach(function (x) { d[x] = (d[x] || 0) + 1; });
    var drops = Object.keys(d).map(function (x) { return d[x] + ' ' + plural(x, d[x]); });
    if (drops.length) t.push('it drops ' + drops.join(' and ') + ' when it dies');
    if (!(s && s.mods && s.mods.glueBoss)) t.push('it feels half the glue');
    return B.name + ': ' + t.join('; ') + '. It bites ' + B.bite + ' lives if it gets in.';
  }
  // The chips for wave w of a map, from its wave list (the bugs that come, not what they split into).
  function waveChips(map, w) {
    var gs = BP.MAPS[map].waves[w - 1] || [], n = 0, kinds = [];
    gs.forEach(function (g) { n += g[1]; if (kinds.indexOf(g[0]) < 0) kinds.push(g[0]); });
    var plain = kinds.filter(function (k) { return !BP.BUGS[k].boss; });
    var of = function (f) { return plain.filter(function (k) { return f(BP.BUGS[k]); }); };
    var split = of(function (B) { return B.split; }), out = [], M = (s && s.mods) || {};
    out.push({ id: 'count', n: n, tip: n + ' bugs come.' + (split.length ? ' ' + listOf(split) + ' split into more when they die.' : '') });
    var fl = of(function (B) { return B.fly; }); if (fl.length) out.push({ id: 'fly', tip: listOf(fl) + ' fly: only Pins and Lamps hit them, and Glue can\u2019t hold them.' + (M.inkAir ? ' Your tree: every ' + M.inkAir + 'th blot hits them too.' : '') });
    var hd = of(function (B) { return B.hide; }); if (hd.length) out.push({ id: 'hide', tip: listOf(hd) + ' hide: a tower hits them only inside a Lamp\u2019s light. Lamps and level 3 Pins (Big Needle, Triple Shot) see them anywhere in range.' + (M.pinSee ? ' Your tree: Quick Pins see them too.' : '') });
    var sh = of(function (B) { return B.shell; }); if (sh.length) out.push({ id: 'shell', tip: listOf(sh) + ' have shells: Pins do nothing to them. Ink, Lamps, Stamps and Steel Point Tacks hurt them.' + (M.pinShell ? ' Your tree: Triple Shot needles hit them for 1.' : '') });
    var he = of(function (B) { return B.heal; }); if (he.length) out.push({ id: 'heal', tip: listOf(he) + ' heal bugs within 1.2 squares, ' + BP.BUGS[he[0]].heal + ' health a second. Hit them first.' });
    var hp = of(function (B) { return B.hop; }); if (hp.length) out.push({ id: 'hop', tip: listOf(hp) + ' jump ' + BP.HOP_D + ' squares on every ' + BP.BUGS[hp[0]].hop + ' s, and a jump takes them out of the glue.' });
    var lf = of(function (B) { return B.leaf; }); if (lf.length) out.push({ id: 'leaf', tip: listOf(lf) + ' carry a leaf: their first ' + BP.BUGS[lf[0]].leaf + ' hits do nothing (Acid Glue still burns).' });
    var wb = of(function (B) { return B.web; }); if (wb.length) out.push({ id: 'web', tip: listOf(wb) + ' web the nearest tower within ' + BP.BUGS[wb[0]].webR + ' squares every ' + BP.BUGS[wb[0]].web + ' s: it stops for ' + BP.WEB_T + ' s.' });
    if (BP.MAPS[map].dark) out.push({ id: 'dark', tip: 'The Attic is dark: a tower outside a Lamp\u2019s light has 30% less range and can\u2019t see hidden bugs.' });
    var lanes = BP.MAPS[map].lanes, sm = lanes ? kinds.filter(function (k) { return BP.BUGS[k].small; }) : [];
    if (sm.length) out.push({ id: 'lane', tip: listOf(sm) + ' are small: they take the short cut (the half lane); big bugs keep to the road.' });
    var dg = of(function (B) { return B.dig; }); if (dg.length) out.push({ id: 'dig', tip: listOf(dg) + ' dig under for ' + BP.BUGS[dg[0]].digFor + ' s every ' + BP.BUGS[dg[0]].dig + ' s: nothing can hit them then. They come up where they are.' });
    var fa = of(function (B) { return B.sp >= 1.5; }); if (fa.length) out.push({ id: 'fast', tip: listOf(fa) + ' are fast: ' + BP.BUGS[fa[0]].sp + 'x an Ant\u2019s speed.' + (fa.some(function (k) { return BP.BUGS[k].halfGlue; }) ? ' Silverfish feel half the glue.' : '') + (fa.indexOf('wasp') >= 0 ? ' Wasps fly and bite ' + BP.BUGS.wasp.bite + ' lives.' : '') });
    kinds.filter(function (k) { return BP.BUGS[k].boss; }).forEach(function (k) { out.push({ id: 'boss', k: k, tip: 'Boss: ' + bossTrick(k) }); });
    return out;
  }
  function chips() {
    var el = $('wchips'), on = mode === 'play' && s && !s.running && !s.over && s.wave < s.waves;
    var key = on ? s.map + ':' + (s.wave + 1) : '';
    if (key === chipKey) return;
    chipKey = key;
    if (!on) { el.innerHTML = ''; el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = waveChips(s.map, s.wave + 1).map(function (c) {
      return '<button class="btn wc wc-' + c.id + '" type="button" data-id="' + c.id + '"' + (c.k ? ' data-k="' + c.k + '"' : '') + ' aria-label="' + c.tip + '" title="' + c.tip + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[c.id] + '</svg>' + (c.n ? '<span>' + c.n + '</span>' : '') + '</button>';
    }).join('');
    el.querySelectorAll('.wc').forEach(function (b) { b.onclick = function () { sel = null; chipTip = b.getAttribute('aria-label'); tell(chipTip); refresh(); }; });
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    if (mode !== 'play' || !s) return;
    var wasRun = s.running, w = s.wave, lives = s.lives;
    acc += dt * speed;
    var n = 0;
    fxTick(dt);
    while (acc >= DT && n < 8) { BP.step(s, DT); harvest(); acc -= DT; n++; }
    if (n === 8) acc = 0;
    if (s.lives < lives && window.FX) FX.flash($('lives-box'), C.spot);
    if (wasRun && !s.running) { waveDone(w); return; }
    if (s.gold !== shownGold) {         // gold came in: only the numbers and the buy buttons change
      shownGold = s.gold; hud();
      sheetEl.querySelectorAll('.pick').forEach(function (b) { b.disabled = s.gold < BP.costOf(s, b.dataset.k); });
      var up = $('up'); if (up && sel && sel.tower) { var uc = BP.upCost(sel.tower, s); up.disabled = uc == null || s.gold < uc; }
      if (sel && sel.tower) sheetEl.querySelectorAll('.fcard').forEach(function (b) { var fc = BP.upCost(sel.tower, s, b.dataset.side); b.disabled = fc == null || s.gold < fc; });
    } else if (s.running) hud();
    draw();
  }

  // ---- input
  function pick(c, r) {
    if (mode !== 'play' || c < 0 || r < 0 || c >= NC() || r >= NR()) return;
    chipTip = '';
    var key = c + ',' + r;
    if (s.split && s.split[key]) { sel = sel && sel.split && sel.c === c && sel.r === r ? null : { split: 1, c: c, r: r }; refresh(); return; }
    var t = BP.towerAt(s, c, r);
    if (t) sel = sel && sel.tower === t ? null : { tower: t, r: r };
    else if (s.pathTiles[c + ',' + r]) {
      var road = s.kit.some(function (k) { return BP.TOWERS[k].road && BP.canBuild(s, c, r, null, k); });
      sel = sel && sel.path && sel.c === c && sel.r === r ? null : { path: 1, c: c, r: r, wet: !!s.water[c + ',' + r], road: road };
    }
    else if (s.water[c + ',' + r]) sel = sel && sel.pond ? null : { pond: 1, r: r };
    else sel = sel && sel.tile && sel.c === c && sel.r === r ? null : { tile: 1, c: c, r: r };
    refresh();
  }
  cv.addEventListener('click', function (e) {
    var b = cv.getBoundingClientRect();
    cursor = null;
    pick(Math.floor((e.clientX - b.left - 2) / tile), Math.floor((e.clientY - b.top - 2) / tile));
  });
  cv.addEventListener('keydown', function (e) {
    var d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (d && mode === 'play') {
      e.preventDefault();
      cursor = cursor || { c: 3, r: 5 };
      cursor = { c: Math.max(0, Math.min(NC() - 1, cursor.c + d[0])), r: Math.max(0, Math.min(NR() - 1, cursor.r + d[1])) };   // no quarter
      draw();
    } else if ((e.key === 'q' || e.key === 'Q') && cursor && s && s.split[cursor.c + ',' + cursor.r] && mode === 'play') {
      e.preventDefault();                       // Q: the next quarter of a split square
      cursor = { c: cursor.c, r: cursor.r, q: cursor.q == null ? 0 : (cursor.q + 1) % 4 };
      tell('Quarter ' + (cursor.q + 1) + ' of 4: ' + quarterSay(cursor.c, cursor.r, cursor.q) + '.'); draw();
    } else if (e.key === 'Enter' && cursor) {
      e.preventDefault();
      if (cursor.q != null && s.split[cursor.c + ',' + cursor.r]) pickQuarter(cursor.c, cursor.r, cursor.q); else pick(cursor.c, cursor.r);
    }
  });
  cv.addEventListener('blur', draw);
  function quarterSay(c, r, q) {
    var t = BP.towerAt(s, c, r, q);
    return s.laneQ[c + ',' + r + ',' + q] ? 'short cut path, no build' : t ? BP.TOWERS[t.k].name : 'free, small towers';
  }
  // A quarter of a split square: its tower, or (free) the small-tower cards; a short cut quarter says so.
  function pickQuarter(c, r, q) {
    if (mode !== 'play') return;
    chipTip = '';
    var t = BP.towerAt(s, c, r, q);
    if (s.laneQ[c + ',' + r + ',' + q]) { sel = { split: 1, c: c, r: r, lane: q }; }
    else if (t) sel = { tower: t, r: r };
    else sel = { tile: 1, c: c, r: r, q: q };
    refresh();
  }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (k === 'p' || k === 'P' || k === 'Escape') {
      if (mode === 'play') { e.preventDefault(); pause(); } else if (mode === 'paused') { e.preventDefault(); resume(); }
      return;
    }
    if (k === '2') { toggleSpeed(); return; }
    if (e.target.closest && e.target.closest('button, a, summary, input, select')) return;
    if (k === ' ' && mode === 'play') { e.preventDefault(); start(); }
  });
  function toggleSpeed() { speed = speed === 1 ? 2 : 1; saveSet(); refresh(); tell(speed === 2 ? 'Double speed.' : 'Normal speed.'); }
  startBtn.addEventListener('click', start);
  speedBtn.addEventListener('click', toggleSpeed);
  pauseBtn.addEventListener('click', function () { if (mode === 'play') pause(); else resume(); });
  goBtn.addEventListener('click', function () {
    if (mode === 'kit') { if (kitPick.length) begin(kitFor, kitPick.slice()); return; }
    if (mode === 'paused' || (mode === 'pick' && hasRun())) { last = 0; setMode('play'); }
    else if (mode === 'over') begin(s.won && nextStage(s.map) ? nextStage(s.map) : s.map);
  });
  // Worlds shows the list; the run you were in stays until you pick a stage.
  againBtn.addEventListener('click', function () { setMode('pick'); });
  $('libp').addEventListener('click', function () { if (window.BugPathLib) BugPathLib.open({}); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') pause(); });
  window.addEventListener('pagehide', pause);
  document.addEventListener('og:exit', pause);
  window.addEventListener('resize', fit);

  // ---- start
  readColors();
  save = readSaved();
  if (migrated) write();
  if (save.run) { s = BP.restore(save.run); setMode('paused', { noFocus: true }); }
  else { s = BP.newGame(1); setMode('pick', { noFocus: true }); }
  fit();
  requestAnimationFrame(frame);
  // For tests: the state, the save and a few actions.
  window.BugPath.ui = {
    get s() { return s; }, get mode() { return mode; }, get sel() { return sel; }, get speed() { return speed; }, get tile() { return tile; },
    get save() { return save; }, begin: begin, pick: pick, start: start, draw: draw, setMode: setMode, waveChips: waveChips,
    get fx() { return { live: ufx.length, coins: coins, shakes: shakes, bgDraws: bgDraws, darkDraws: darkDraws, shake: [shk.x, shk.y] }; },
    tick: function (dt) { fxTick(dt); draw(); },
    step: function (n) { for (var i = 0; i < n && s && mode === 'play'; i++) { var was = s.running, w = s.wave; BP.step(s, DT); harvest(); fxTick(DT); if (was && !s.running) { waveDone(w); break; } } refresh(); }
  };
})();
