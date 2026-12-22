// Bug Path UI, part 2 of 5: effects, smooth style (from the canvas-game-fx skill). The engine's s.fx events are read
// once each (harvest) and start a UI effect with its own life; lasting looks (glue, frost, acid, cracks, hidden fade)
// come from the bug's own state. Reduced motion: one still frame an effect, no shake, no coins.
(function () {
  'use strict';
  var UI = window.BugPathUI = window.BugPathUI || {};
  var C = UI.C, cv = UI.cv;
  UI.addFx = addFx; UI.prog = prog; UI.puffs = puffs; UI.drawUfx = drawUfx; UI.glueStrings = glueStrings; UI.frostShell = frostShell; UI.burnTick = burnTick; UI.burn = burn; UI.shellCracks = shellCracks; UI.flap = flap; UI.lamps = lamps; UI.hiddenAlpha = hiddenAlpha; UI.harvest = harvest; UI.fxTick = fxTick;

  var BP = window.BugPath, KEY = 'og.bugpath.v2', OLD_KEY = 'og.bugpath.v1', SET_KEY = 'og.bugpath.settings', DT = 0.05;
  var $ = function (id) { return document.getElementById(id); };
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mq && mq.matches); }

  // ---- layout: the tile size fits the board in the screen (at least 40 px a square on 7 x 11, 33 on the
  // Garden's 9 x 13, the design's option A)
  function NC() { return UI.s ? UI.s.cols : BP.COLS; }
  function NR() { return UI.s ? UI.s.rows : BP.ROWS; }

  // ---- drawing
  function P(x) { return x * UI.tile; }
  // ---- effects: smooth style, adapted from the canvas-game-fx skill (recipes.js). The engine's s.fx
  // events are read once each (harvest) and start a UI effect with its own life, so the engine and the
  // bot sims never change. Lasting looks (glue, frost, acid burn, cracks, shadows, hidden fade) come from
  // the bug's own state. Under reduced motion each effect shows one still frame and nothing shakes.
  // Caps for old phones: MAX_FX effects, MAX_COINS flying coins, MAX_BOOM booms, MAX_BURN bugs with flames.
  var TAU = Math.PI * 2, MAX_FX = 48, MAX_COINS = 6, MAX_BOOM = 4, MAX_BURN = 8;
  var FIRE = ['#ffffff', '#fff3a6', '#ffe26b', '#ffc23d', '#ff8a2a', '#f2561d', '#c9281f', '#8a1f17'];
  var ICE = ['#ffffff', '#dcfbff', '#a6ecff', '#62c8f4', '#3a8bd8', '#2c58aa'];
  var SMOKE = '#8a8a84'; var SCORCH = '#3a3a36'; var CHAR = UI.CHAR = '#4a2c1c'; var COIN = '#a8742c';
  UI.darkDraws = 0;
  UI.ufx = []; var seenFx = typeof WeakSet === 'function' ? new WeakSet() : null; UI.T = 0; UI.coins = 0; UI.shakes = 0; UI.bgDraws = 0;
  var fxFor = null; UI.towersSeen = {}; var bugsSeen = {}; var slowSeen = {}; var stomp = { left: 0, beat: -1 };
  var shk = UI.shk = { amp: 0, left: 0, dur: 1, x: 0, y: 0 };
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
  var MARK_UP = '#8a3a00', MARK_DOWN = '#3a3a3a', MARK_WET = '#1f5aa6';   // 7.9 / 11.4 / 6.8 : 1 on white
  var STILL = UI.STILL = {}; var DRAW = UI.DRAW = {};
  function def(type, still, fn) { STILL[type] = still; DRAW[type] = fn; }
  UI.markText = markText;
  function markText(v) { return typeof v === 'string' ? v : v === 0.5 ? 'x\u00bd' : v === 0.25 ? 'x\u00bc' : 'x' + (Math.round(v * 100) / 100); }
  function addFx(type, life, o) {
    o = o || {}; o.type = type; o.t = o.life = life; o.wait = o.wait || 0;
    if (type === 'boom' && UI.ufx.filter(function (f) { return f.type === 'boom'; }).length >= MAX_BOOM) return null;
    UI.ufx.push(o); if (UI.ufx.length > MAX_FX) UI.ufx.shift();
    return o;
  }
  function ageFx(dt) {
    for (var i = UI.ufx.length - 1; i >= 0; i--) {
      var f = UI.ufx[i];
      if (f.wait > 0) { f.wait -= dt; continue; }
      f.t -= dt; if (f.t <= 0) UI.ufx.splice(i, 1);
    }
  }
  function prog(f) { return reduced() ? (STILL[f.type] != null ? STILL[f.type] : 0.5) : clamp(1 - f.t / f.life); }
  function shake(amp, dur) {
    if (reduced()) return;
    UI.shakes++;
    shk.amp = Math.min(3, Math.max(shk.left > 0 ? shk.amp : 0, amp)); shk.left = shk.dur = dur || 0.12;
  }
  function shakeStep(dt) {
    if (shk.left > 0 && !reduced()) {
      shk.left -= dt;
      var k = Math.max(0, shk.left / shk.dur);
      shk.x = Math.sin(UI.T * 95) * shk.amp * k; shk.y = Math.cos(UI.T * 80) * shk.amp * 0.75 * k; return;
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
  function blit(img, x, y, r, a) { UI.ctx.globalAlpha = a; UI.ctx.drawImage(img, x - r, y - r, r * 2, r * 2); UI.ctx.globalAlpha = 1; }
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
    n = n || 4; UI.ctx.globalAlpha = a; UI.ctx.strokeStyle = col; UI.ctx.lineWidth = 1.6; UI.ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var an = i * TAU / n + 0.4;
      UI.ctx.moveTo(x + Math.cos(an) * r * 0.35, y + Math.sin(an) * r * 0.35); UI.ctx.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r);
    }
    UI.ctx.stroke(); UI.ctx.globalAlpha = 1;
  }
  function floatText(t, x, y, p, col, size) {
    if (p <= 0 || p >= 1) return;
    UI.ctx.globalAlpha = 1 - p; UI.ctx.fillStyle = col; UI.ctx.font = '700 ' + (size || 11) + 'px ' + C.font;
    UI.ctx.textAlign = 'center'; UI.ctx.textBaseline = 'middle'; UI.ctx.fillText(t, x, y - p * 14); UI.ctx.globalAlpha = 1;
  }
  function puffs(x, y, p, n, r, col) {
    if (p <= 0 || p >= 1) return;
    UI.ctx.globalAlpha = (1 - p) * 0.7; UI.ctx.fillStyle = col;
    for (var i = 0; i < n; i++) {
      var an = i * TAU / n + 0.3;
      UI.ctx.beginPath(); UI.ctx.arc(x + Math.cos(an) * r * eo(p), y + Math.sin(an) * r * eo(p) * 0.6, 2.4 * (1 - p * 0.5), 0, TAU); UI.ctx.fill();
    }
    UI.ctx.globalAlpha = 1;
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
      UI.ctx.strokeStyle = st[1]; UI.ctx.lineWidth = st[0]; UI.ctx.beginPath();
      pts.forEach(function (q, j) { UI.ctx[j ? 'lineTo' : 'moveTo'](q[0], q[1]); }); UI.ctx.stroke();
    });
  }

  // Pin: a needle flies, then a 4-ray star and the damage floats up.
  // a hit mark (v1.104.0): dark orange when it helps, grey when it halves; a white edge so it reads on any ground.
  // Reduced motion: no rise (the still), shown for its life.
  // v1.158.1 (rain-marks) a spark or bolt on a Wet bug: blue, and it pops (x1.35 to x1 in its first fifth; none
  // under reduced motion, where it stays still like every mark). Never announced.
  def('mult', 0, function (f, p) {
    var t = markText(f.v), up = typeof f.v === 'string' || f.v > 1, y = f.y - (reduced() ? 0 : p * 12);
    var fs = Math.max(11, Math.round(UI.tile * 0.32)) * (f.wet && !reduced() && p < 0.2 ? 1 + 0.35 * (1 - p / 0.2) : 1);
    UI.ctx.globalAlpha = reduced() ? 1 : Math.min(1, 2.2 * (1 - p)); UI.ctx.font = '800 ' + Math.round(fs) + 'px ' + C.font;
    UI.ctx.textAlign = 'center'; UI.ctx.textBaseline = 'middle'; UI.ctx.lineWidth = 3; UI.ctx.strokeStyle = '#fff'; UI.ctx.lineJoin = 'round';
    UI.ctx.strokeText(t, f.x, y); UI.ctx.fillStyle = f.wet ? MARK_WET : up ? MARK_UP : MARK_DOWN; UI.ctx.fillText(t, f.x, y); UI.ctx.globalAlpha = 1;
  });
  def('hit', 0.3, function (f, p) { star(f.x, f.y, 4 + 6 * eo(p), f.col || C.pencil, 1 - p, f.n); if (f.text) floatText(f.text, f.x, f.y - 12, p, f.col || C.pencil); });
  def('shot', 0.7, function (f, p) {
    var q = seg(p, 0, 0.45);
    if (q < 1) {
      var x = lerp(f.fx, f.x, q), y = lerp(f.fy, f.y, q), dx = f.x - f.fx, dy = f.y - f.fy, L = Math.hypot(dx, dy) || 1;
      UI.ctx.strokeStyle = C.pencil; UI.ctx.lineWidth = 2; UI.ctx.beginPath(); UI.ctx.moveTo(x - dx / L * 8, y - dy / L * 8); UI.ctx.lineTo(x, y); UI.ctx.stroke();
      return;
    }
    DRAW.hit(f, seg(p, 0.45, 1));
  });
  // v1.123.0 Slingshot: a grey pebble arcs up to the bug, then a small grey star. Pebble Burst: a ring of pebbles
  // spreads to the burst's edge. Net Shot: a criss-cross net drops over the flyer.
  // v1.124.0 Sniper: a bright red trail from the tube to the bug (Pierce: on through the line), a star on each hit.
  // v1.127.0 the turning wind: white streaks with arrow heads sweep the board (left = back, right = on); a word at the top
  def('gust', 0.5, function (f, p) {
    var W = UI.tile * (UI.s ? UI.s.cols : 7), H = UI.tile * (UI.s ? UI.s.rows : 11), dir = f.dir > 0 ? -1 : 1, a = Math.sin(Math.PI * p);
    UI.ctx.globalAlpha = 0.85 * a; UI.ctx.strokeStyle = '#fff'; UI.ctx.lineWidth = 2;
    for (var i = 0; i < 7; i++) {
      var y = H * (0.12 + 0.13 * i), x = (dir > 0 ? -0.3 : 1.3) * W + dir * W * 1.6 * ((p + i * 0.07) % 1), L = W * 0.18;
      UI.ctx.beginPath(); UI.ctx.moveTo(x - dir * L, y); UI.ctx.lineTo(x, y); UI.ctx.lineTo(x - dir * 8, y - 5); UI.ctx.moveTo(x, y); UI.ctx.lineTo(x - dir * 8, y + 5); UI.ctx.stroke();
    }
    UI.ctx.globalAlpha = a; UI.ctx.font = '800 ' + Math.max(12, Math.round(UI.tile * 0.34)) + 'px ' + C.font; UI.ctx.textAlign = 'center'; UI.ctx.lineWidth = 3; UI.ctx.strokeStyle = '#1b2a33';
    var txt = f.dir > 0 ? 'Wind: back' : 'Wind: on'; UI.ctx.strokeText(txt, W / 2, UI.tile * 0.9); UI.ctx.fillStyle = '#fff'; UI.ctx.fillText(txt, W / 2, UI.tile * 0.9); UI.ctx.globalAlpha = 1;
  });
  def('snipeShot', 0.3, function (f, p) {
    var end = f.pts.length > 1 ? f.pts.reduce(function (a, q) { return Math.hypot(q[0] - f.fx, q[1] - f.fy) > Math.hypot(a[0] - f.fx, a[1] - f.fy) ? q : a; }, [f.x, f.y]) : [f.x, f.y];
    UI.ctx.globalAlpha = 1 - p; UI.ctx.strokeStyle = '#c0261f'; UI.ctx.lineWidth = f.line ? 3 : 2;
    UI.ctx.beginPath(); UI.ctx.moveTo(f.fx, f.fy); UI.ctx.lineTo(end[0], end[1]); UI.ctx.stroke(); UI.ctx.globalAlpha = 1;
    f.pts.forEach(function (q) { star(q[0], q[1], 4 + 6 * eo(p), '#c0261f', 1 - p, 5); });
  });
  def('pebble', 0.6, function (f, p) {
    var q = seg(p, 0, 0.5);
    if (q < 1) {
      var x = lerp(f.fx, f.x, q), y = lerp(f.fy, f.y, q) - UI.tile * 0.6 * 4 * q * (1 - q);
      UI.ctx.fillStyle = '#8d8d86'; UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = 1; UI.ctx.beginPath(); UI.ctx.arc(x, y, 3, 0, TAU); UI.ctx.fill(); UI.ctx.stroke(); return;
    }
    DRAW.hit({ x: f.x, y: f.y, col: '#6b6b64', n: 5 }, seg(p, 0.5, 1));
  });
  // v1.145.1 a thrown shot on its way (Ink Pot drop, Pin or Tack needle, pebble, pepper): it follows its bug and
  // lands when the engine hits. Each look matches the start of that tower's old shot.
  def('fly', 0.5, function (f, p) {
    var b = UI.s && UI.s.bugs.filter(function (q) { return q.id === f.id; })[0];
    if (b) { f.x = P(b.pos[0]); f.y = P(b.pos[1]); }
    var x = lerp(f.fx, f.x, p), y = lerp(f.fy, f.y, p);
    if (f.kind === 'pin' || f.kind === 'tack') {
      var dx = f.x - f.fx, dy = f.y - f.fy, L = Math.hypot(dx, dy) || 1;
      UI.ctx.strokeStyle = C.pencil; UI.ctx.lineWidth = 2; UI.ctx.beginPath(); UI.ctx.moveTo(x - dx / L * 8, y - dy / L * 8); UI.ctx.lineTo(x, y); UI.ctx.stroke(); return;
    }
    if (f.kind === 'sling') { y -= UI.tile * 0.6 * 4 * p * (1 - p); UI.ctx.fillStyle = '#8d8d86'; UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = 1; UI.ctx.beginPath(); UI.ctx.arc(x, y, 3, 0, TAU); UI.ctx.fill(); UI.ctx.stroke(); return; }
    y -= UI.tile * 1.2 * 4 * p * (1 - p);
    UI.ctx.fillStyle = f.kind === 'pepper' ? '#8a6a4a' : C.fg; UI.ctx.beginPath(); UI.ctx.ellipse(x, y, 3.5, 4.5, 0, 0, TAU); UI.ctx.fill();
  });
  def('burst', 0.5, function (f, p) {
    var R = f.r * eo(p);
    UI.ctx.globalAlpha = 1 - p; UI.ctx.fillStyle = '#8d8d86';
    for (var i = 0; i < 8; i++) { var an = i * TAU / 8; UI.ctx.beginPath(); UI.ctx.arc(f.x + Math.cos(an) * R, f.y + Math.sin(an) * R, 2.4, 0, TAU); UI.ctx.fill(); }
    UI.ctx.strokeStyle = '#6b6b64'; UI.ctx.lineWidth = 1; UI.ctx.beginPath(); UI.ctx.arc(f.x, f.y, R, 0, TAU); UI.ctx.stroke();
  });
  def('net', 0.6, function (f, p) {
    var s = UI.tile * 0.34 * (reduced() ? 1 : 1.6 - 0.6 * eo(p));
    UI.ctx.globalAlpha = reduced() ? 0.9 : 1 - seg(p, 0.7, 1); UI.ctx.strokeStyle = '#5a3d1a'; UI.ctx.lineWidth = 1.3;
    UI.ctx.beginPath();
    for (var i = -2; i <= 2; i++) { UI.ctx.moveTo(f.x - s, f.y + i * s / 2.5); UI.ctx.lineTo(f.x + s, f.y + i * s / 2.5); UI.ctx.moveTo(f.x + i * s / 2.5, f.y - s); UI.ctx.lineTo(f.x + i * s / 2.5, f.y + s); }
    UI.ctx.stroke();
  });
  // Ink Pot: a drop lobs in, splats into a blot with droplets, then fades as a stain.
  def('splash', 0.4, function (f, p) {
    var R = f.r;
    if (p < 0.3) {
      var q = p / 0.3, x = lerp(f.fx, f.x, q), y = lerp(f.fy, f.y, q) - UI.tile * 1.2 * 4 * q * (1 - q);
      UI.ctx.fillStyle = f.col || C.fg; UI.ctx.beginPath(); UI.ctx.ellipse(x, y, 3.5, 4.5, 0, 0, TAU); UI.ctx.fill(); return;
    }
    var sc = eo(seg(p, 0.3, 0.42)), fade = 1 - seg(p, 0.45, 1);
    UI.ctx.globalAlpha = 0.35 * fade; UI.ctx.fillStyle = f.col || C.fg; blot(UI.ctx, f.x, f.y, R * sc, f.seed);
    for (var i = 0; i < 6; i++) { var an = i * 1.05 + 0.2 + f.seed, r = R * 1.35 * sc; UI.ctx.beginPath(); UI.ctx.arc(f.x + Math.cos(an) * r, f.y + Math.sin(an) * r * 0.7, 2.2, 0, TAU); UI.ctx.fill(); }
  });
  // Glue: a soft blob lands on the bug.
  def('glueHit', 0.5, function (f, p) {
    UI.ctx.globalAlpha = 1 - p; UI.ctx.fillStyle = C['accent-soft']; UI.ctx.strokeStyle = C.pencil; UI.ctx.lineWidth = 1.2;
    blot(UI.ctx, f.x, f.y, UI.tile * (0.18 + 0.16 * eo(p)), f.seed); UI.ctx.stroke();
  });
  // Lamp: the spark jumps bug to bug, each jump a little after the last; the zigzag re-rolls.
  def('chain', 0.35, function (f, p) {
    var fr = reduced() ? 0 : Math.floor(UI.T * 24);
    for (var k = 0; k < f.pts.length - 1; k++) {
      var a = k * 0.12, fade = 1 - seg(p, a + 0.25, 1);
      if (p < a || fade <= 0) continue;
      UI.ctx.globalAlpha = fade; bolt(f.pts[k], f.pts[k + 1], fr * 7 + k * 13);
    }
  });
  // Stamp: a flat ring on the ground and a red mark (the shake starts when it is first seen).
  def('thump', 0.25, function (f, p) {
    var R = f.r, r = seg(p, 0, 0.5), q = UI.tile * 0.3;
    UI.ctx.globalAlpha = 0.28 * (1 - p); UI.ctx.fillStyle = C.spot; UI.ctx.fillRect(f.x - q, f.y - q * 0.5, q * 2, q);
    if (r < 1) {
      UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = 1.5; UI.ctx.globalAlpha = 1 - r;
      UI.ctx.beginPath(); UI.ctx.ellipse(f.x, f.y, 10 + R * r, (10 + R * r) * 0.45, 0, 0, TAU); UI.ctx.stroke();
    }
  });
  // A kill: dots burst out with a ring (a coin flies to Gold from harvest).
  def('pop', 0.4, function (f, p) {
    var k = f.boss ? 2 : 1, e = eo(p);
    UI.ctx.globalAlpha = 1 - p; UI.ctx.fillStyle = UI.ctx.strokeStyle = f.boss ? C.spot : C.fg;
    for (var i = 0; i < 7; i++) { var an = i * TAU / 7; UI.ctx.beginPath(); UI.ctx.arc(f.x + Math.cos(an) * 16 * k * e, f.y + Math.sin(an) * 12 * k * e, 2.2, 0, TAU); UI.ctx.fill(); }
    UI.ctx.lineWidth = 1.5; UI.ctx.beginPath(); UI.ctx.arc(f.x, f.y, (5 + 6 * p) * k, 0, TAU); UI.ctx.stroke();
  });
  // A shell bug dies: its two halves tip away.
  def('shellBreak', 0.3, function (f, p) {
    var z = f.z;
    UI.ctx.globalAlpha = 1 - p; UI.ctx.fillStyle = C.fg;
    [-1, 1].forEach(function (sd) {
      UI.ctx.save(); UI.ctx.translate(f.x + sd * z * 0.5 * eo(p), f.y - z * 0.4 * Math.sin(p * Math.PI)); UI.ctx.rotate(sd * p * 1.2);
      UI.ctx.beginPath(); UI.ctx.ellipse(0, 0, z * 0.62, z * 0.42, 0, sd < 0 ? Math.PI / 2 : -Math.PI / 2, sd < 0 ? Math.PI * 1.5 : Math.PI / 2); UI.ctx.fill();
      UI.ctx.restore();
    });
  });
  // Build: dust puffs and the cost in red. Upgrade: a ring, rising plus signs, 'Level 2'.
  def('build', 0.5, function (f, p) {
    puffs(f.x, f.y + UI.tile * 0.3, seg(p, 0.2, 0.9), 6, UI.tile * 0.42, C.line);
    if (f.cost) floatText('-' + f.cost, f.x + UI.tile * 0.45, f.y - UI.tile * 0.3, p, C.spot);
  });
  // A Spider webs a tower: a thread flies from the spider to the tower and a net spreads.
  def('webShot', 0.6, function (f, p) {
    var q = seg(p, 0, 0.4), x = lerp(f.fx, f.x, eo(q)), y = lerp(f.fy, f.y, eo(q));
    UI.ctx.strokeStyle = 'rgba(250,250,245,.95)'; UI.ctx.lineWidth = 1.2; UI.ctx.globalAlpha = 1 - seg(p, 0.6, 1);
    UI.ctx.beginPath(); UI.ctx.moveTo(f.fx, f.fy); UI.ctx.lineTo(x, y); UI.ctx.stroke();
    if (q >= 1) { var rr = UI.tile * 0.45 * eo(seg(p, 0.4, 0.8)); for (var i = 0; i < 6; i++) { var an = i * TAU / 6; UI.ctx.beginPath(); UI.ctx.moveTo(f.x, f.y); UI.ctx.lineTo(f.x + Math.cos(an) * rr, f.y + Math.sin(an) * rr); UI.ctx.stroke(); } }
  });
  // v1.149.0 trouble bugs. A Stink Bug's puff: grey-green rings swell out to the cloud's edge.
  def('stinkPuff', 0.6, function (f, p) {
    UI.ctx.globalAlpha = 0.55 * (1 - p); UI.ctx.fillStyle = '#7e8a45';
    for (var i = 0; i < 5; i++) { var an = i * TAU / 5 + 0.4, rr = f.r * eo(p) * 0.7; UI.ctx.beginPath(); UI.ctx.arc(f.x + Math.cos(an) * rr, f.y + Math.sin(an) * rr, f.r * 0.25 * (0.5 + p), 0, TAU); UI.ctx.fill(); }
    UI.ctx.globalAlpha = 1;
  });
  // A Click Beetle's click: a yellow jolt from the bug to the tower it jammed.
  def('clickJolt', 0.4, function (f, p) {
    UI.ctx.strokeStyle = '#d9a514'; UI.ctx.lineWidth = 2; UI.ctx.globalAlpha = 1 - p; UI.ctx.beginPath(); UI.ctx.moveTo(f.fx, f.fy);
    for (var i = 1; i <= 4; i++) { var q = i / 4, o = i % 2 ? 4 : -4; UI.ctx.lineTo(lerp(f.fx, f.x, q) + o, lerp(f.fy, f.y, q) - o); }
    UI.ctx.stroke(); UI.ctx.globalAlpha = 1;
  });
  // A Bombardier's spray: an orange burst where it died, hot drops flying to each tower it stopped.
  def('bombSpray', 0.5, function (f, p) {
    star(f.x, f.y, f.r * eo(p), '#e06e1c', 1 - p, 10);
    UI.ctx.fillStyle = '#e06e1c'; UI.ctx.globalAlpha = 1 - seg(p, 0.6, 1);
    f.pts.forEach(function (q) { UI.ctx.beginPath(); UI.ctx.arc(lerp(f.x, q[0], eo(seg(p, 0, 0.6))), lerp(f.y, q[1], eo(seg(p, 0, 0.6))), UI.tile * 0.07, 0, TAU); UI.ctx.fill(); });
    UI.ctx.globalAlpha = 1;
  });
  def('kingSplit', 0.3, function (f, p) {
    UI.ctx.strokeStyle = '#6d7784'; UI.ctx.lineWidth = 2.5; UI.ctx.globalAlpha = 1 - p;
    for (var i = 0; i < 4; i++) { var an = i * TAU / 4 + 0.6, r0 = UI.tile * 0.3 * eo(p), r1 = UI.tile * (0.3 + 0.9 * eo(p)); UI.ctx.beginPath(); UI.ctx.moveTo(f.x + Math.cos(an) * r0, f.y + Math.sin(an) * r0); UI.ctx.lineTo(f.x + Math.cos(an) * r1, f.y + Math.sin(an) * r1); UI.ctx.stroke(); }
    star(f.x, f.y, UI.tile * 0.3 + UI.tile * 0.3 * eo(p), C.spot, 1 - p, 6);
  });
  def('hopArc', 0.5, function () { /* drawn by drawBug: the Hopper rides the arc */ });
  // Leafcutter: a torn bit of leaf flutters off; the hit did nothing.
  def('leafHit', 0.3, function (f, p) {
    UI.ctx.save(); UI.ctx.translate(f.x + UI.tile * 0.4 * eo(p) * (f.seed % 2 ? 1 : -1), f.y - UI.tile * 0.5 * p + UI.tile * 0.3 * p * p); UI.ctx.rotate(p * 5 + f.seed);
    UI.ctx.globalAlpha = 1 - p; UI.ctx.fillStyle = UI.LEAF; UI.ctx.beginPath(); UI.ctx.ellipse(0, 0, 5, 2.6, 0, 0, TAU); UI.ctx.fill(); UI.ctx.restore();
    star(f.x, f.y - UI.tile * 0.2, 4 + 4 * eo(p), UI.LEAF, 1 - p, 5);
  });
  // Sprinkler: a blue jet arcs to each pushed bug, drops fall, a mist ring.
  // v1.105.0 the Garage: a Torch flame (a cone, yellow to red), Fan wind (3 curls on each pushed flyer), a Horsefly
  // dash (a streak), a Pill Bug curling (a grey ring), a Rhino charge (dust puffs). Reduced motion: their stills.
  // v1.106.0 the Roof: a Storm Rod bolt (a jagged gold line in 2 frames), a Rain Barrel splash (a ring + drops),
  // the Hornet Queen calling (a small ring).
  def('bolt', 0.3, function (f, p) {
    var fr = reduced() ? 0 : Math.floor(p * 4) % 2;
    [['rgba(224,168,0,.45)', 6], ['#fff6c4', 2.4], ['#c99700', 1.3]].forEach(function (st) {
      UI.ctx.strokeStyle = st[0]; UI.ctx.lineWidth = st[1]; UI.ctx.globalAlpha = 1 - p * 0.7; UI.ctx.beginPath();
      f.pts.forEach(function (q, i) { if (!i) { UI.ctx.moveTo(q[0], q[1]); return; } var o = f.pts[i - 1], j = (fr ? -1 : 1) * UI.tile * 0.12; UI.ctx.lineTo((o[0] + q[0]) / 2 + j, (o[1] + q[1]) / 2 - j); UI.ctx.lineTo(q[0], q[1]); });
      UI.ctx.stroke();
    });
  });
  def('soak', 0.4, function (f, p) {
    var r = UI.tile * (f.r || 0.9) * (0.4 + 0.6 * eo(p));
    UI.ctx.globalAlpha = 1 - p; UI.ctx.fillStyle = 'rgba(59,110,165,.2)'; UI.ctx.strokeStyle = 'rgba(59,110,165,.85)'; UI.ctx.lineWidth = 2;
    UI.ctx.beginPath(); UI.ctx.arc(f.x, f.y, r, 0, TAU); UI.ctx.fill(); UI.ctx.stroke();
    UI.ctx.fillStyle = '#3b6ea5'; for (var i = 0; i < 7; i++) { var a = i / 7 * TAU; UI.ctx.beginPath(); UI.ctx.arc(f.x + Math.cos(a) * r * 0.8, f.y + Math.sin(a) * r * 0.8, 2, 0, TAU); UI.ctx.fill(); }
  });
  def('call', 0.4, function (f, p) { UI.ctx.strokeStyle = '#c77a1a'; UI.ctx.lineWidth = 2; UI.ctx.globalAlpha = 1 - p; UI.ctx.beginPath(); UI.ctx.arc(f.x, f.y, UI.tile * (0.3 + 0.4 * eo(p)), 0, TAU); UI.ctx.stroke(); });
  def('flame', 0.5, function (f, p) {
    var a = Math.atan2(f.y - f.fy, f.x - f.fx), d = Math.hypot(f.x - f.fx, f.y - f.fy), w = UI.tile * (0.3 + (f.r || 0) * 0.5);
    UI.ctx.save(); UI.ctx.translate(f.fx, f.fy); UI.ctx.rotate(a); UI.ctx.globalAlpha = 1 - p * 0.8;
    var gr = UI.ctx.createLinearGradient(0, 0, d, 0); gr.addColorStop(0, 'rgba(255,212,59,.95)'); gr.addColorStop(0.6, 'rgba(232,89,12,.8)'); gr.addColorStop(1, 'rgba(192,38,31,.2)');
    UI.ctx.fillStyle = gr; UI.ctx.beginPath(); UI.ctx.moveTo(UI.tile * 0.25, -UI.tile * 0.05); UI.ctx.quadraticCurveTo(d * 0.7, -w, d + UI.tile * 0.2, 0); UI.ctx.quadraticCurveTo(d * 0.7, w, UI.tile * 0.25, UI.tile * 0.05); UI.ctx.fill();
    UI.ctx.restore();
  });
  def('wind', 0.5, function (f, p) {
    UI.ctx.strokeStyle = '#2b5f8a'; UI.ctx.lineWidth = 2; UI.ctx.lineCap = 'round'; UI.ctx.globalAlpha = 1 - p;
    f.pts.forEach(function (q) { for (var k = 0; k < 3; k++) { var o = (k - 1) * UI.tile * 0.14, x0 = q[0] + UI.tile * (0.3 - p * 0.2); UI.ctx.beginPath(); UI.ctx.moveTo(x0, q[1] + o); UI.ctx.quadraticCurveTo(x0 + UI.tile * 0.18, q[1] + o - UI.tile * 0.1, x0 + UI.tile * 0.36, q[1] + o); UI.ctx.stroke(); } });
  });
  def('dash', 0.4, function (f, p) {
    UI.ctx.strokeStyle = C.fg; UI.ctx.globalAlpha = 0.5 * (1 - p); UI.ctx.lineWidth = 1.5;
    [-1, 0, 1].forEach(function (o) { UI.ctx.beginPath(); UI.ctx.moveTo(f.x - UI.tile * 0.3, f.y + o * 4); UI.ctx.lineTo(f.x + UI.tile * 0.3, f.y + o * 4); UI.ctx.stroke(); });
  });
  def('curl', 0.5, function (f, p) {
    UI.ctx.strokeStyle = '#5f6872'; UI.ctx.lineWidth = 2; UI.ctx.globalAlpha = 1 - p;
    UI.ctx.beginPath(); UI.ctx.arc(f.x, f.y, UI.tile * (0.2 + 0.25 * eo(p)), 0, TAU); UI.ctx.stroke();
  });
  def('charge', 0.4, function (f, p) { puffs(f.x, f.y + UI.tile * 0.2, p, 5, UI.tile * 0.7, C.line); });
  def('spray', 0.35, function (f, p) {
    UI.ctx.strokeStyle = '#3f7aa3'; UI.ctx.fillStyle = '#9fcae6'; UI.ctx.lineWidth = 2; UI.ctx.globalAlpha = 1 - p;
    f.pts.forEach(function (q, i) {
      var mx = (f.x + q[0]) / 2, my = Math.min(f.y, q[1]) - UI.tile * 0.6, e = eo(Math.min(1, p * 2));
      UI.ctx.beginPath(); UI.ctx.moveTo(f.x, f.y); UI.ctx.quadraticCurveTo(mx, my, lerp(f.x, q[0], e), lerp(f.y, q[1], e)); UI.ctx.stroke();
      for (var d = 0; d < 3; d++) { UI.ctx.beginPath(); UI.ctx.arc(q[0] + (d - 1) * 4, q[1] - 4 + p * 10 + d * 2, 1.8, 0, TAU); UI.ctx.fill(); }
    });
    UI.ctx.globalAlpha = 0.5 * (1 - p); UI.ctx.beginPath(); UI.ctx.arc(f.x, f.y, UI.tile * (0.3 + 0.4 * eo(p)), 0, TAU); UI.ctx.stroke();
  });
  // Mole Cricket: soil clods fly when it digs in and when it pops up.
  def('clods', 0.3, function (f, p) {
    UI.ctx.fillStyle = UI.SOIL; UI.ctx.globalAlpha = 1 - p;
    for (var i = 0; i < 8; i++) {
      var an = i * TAU / 8 + rnd(i), sp = UI.tile * (0.3 + rnd(i + 3) * 0.4) * eo(p) * (f.up ? 1.3 : 1) * (f.small ? 0.6 : 1);
      UI.ctx.beginPath(); UI.ctx.arc(f.x + Math.cos(an) * sp, f.y + Math.sin(an) * sp * 0.6 - UI.tile * 0.4 * Math.sin(p * Math.PI), 2.4, 0, TAU); UI.ctx.fill();
    }
    UI.ctx.globalAlpha = 0.3 * (1 - p); UI.ctx.beginPath(); UI.ctx.ellipse(f.x, f.y + 3, UI.tile * 0.45, UI.tile * 0.2, 0, 0, TAU); UI.ctx.fill();
  });
  def('upgrade', 0.4, function (f, p) {
    UI.ctx.strokeStyle = C.pencil; UI.ctx.lineWidth = 2; UI.ctx.globalAlpha = 1 - p;
    UI.ctx.beginPath(); UI.ctx.arc(f.x, f.y, UI.tile * 0.25 + UI.tile * 0.4 * eo(p), 0, TAU); UI.ctx.stroke();
    UI.ctx.beginPath();
    for (var i = 0; i < 5; i++) {
      var px = f.x - UI.tile * 0.36 + i * UI.tile * 0.18, py = f.y + UI.tile * 0.2 - p * (UI.tile * 0.5 + rnd(i) * 10);
      UI.ctx.moveTo(px - 2.5, py); UI.ctx.lineTo(px + 2.5, py); UI.ctx.moveTo(px, py - 2.5); UI.ctx.lineTo(px, py + 2.5);
    }
    UI.ctx.stroke(); UI.ctx.globalAlpha = 1;
    floatText(f.label, f.x, f.y - UI.tile * 0.55, p, C.pencil);
  });
  // A boss comes: a banner slides in under the boss band, holds, slides out.
  def('banner', 0.4, function (f, p) {
    var w = P(NC()), bw = w - 16, y = UI.tile * 0.72, rm = reduced();
    var bx = rm ? 8 : p < 0.1 ? lerp(-w, 8, back(p / 0.1)) : p < 0.85 ? 8 : lerp(8, w + 10, ei(seg(p, 0.85, 1)));
    UI.ctx.fillStyle = C.card; UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = 1.5; UI.ctx.fillRect(bx, y, bw, 40); UI.ctx.strokeRect(bx, y, bw, 40);
    UI.ctx.textAlign = 'center'; UI.ctx.textBaseline = 'middle';
    UI.ctx.fillStyle = C.spot; UI.ctx.font = '700 9px ' + C.font; UI.ctx.fillText(f.sub, bx + bw / 2, y + 10);
    UI.ctx.fillStyle = C.fg; UI.ctx.font = '700 15px Georgia, serif'; UI.ctx.fillText(f.title, bx + bw / 2, y + 26);
    var ul = rm ? 1 : seg(p, 0.1, 0.25); UI.ctx.strokeStyle = C.spot; UI.ctx.lineWidth = 2;
    UI.ctx.beginPath(); UI.ctx.moveTo(bx + bw / 2 - 34, y + 35); UI.ctx.lineTo(bx + bw / 2 - 34 + 68 * ul, y + 35); UI.ctx.stroke();
  });
  // A bug got in: a red edge round the board.
  def('bite', 0.2, function (f, p) {
    UI.ctx.globalAlpha = 0.55 * (1 - p); UI.ctx.strokeStyle = C.spot; UI.ctx.lineWidth = 10; UI.ctx.strokeRect(0, 0, P(NC()), P(NR()));
  });
  // Smooth boom (Heavy Ink, Quake): flash, a fireball that cools (two cached sprites), a heat ring,
  // 8 bits, smoke and a scorch.
  def('boom', 0.15, function (f, p) {
    var U = f.r / 6, a = p * 1.8, x = f.x, y = f.y;
    if (p > 0.1) { UI.ctx.fillStyle = SCORCH; UI.ctx.globalAlpha = 0.3 * (1 - seg(p, 0.3, 1)); UI.ctx.beginPath(); UI.ctx.ellipse(x, y + U, 4.7 * U, 2.3 * U, 0, 0, TAU); UI.ctx.fill(); }
    UI.ctx.fillStyle = SMOKE;
    for (var i = 0; i < 4; i++) {
      var sa = seg(a, 0.25 + i * 0.05, 1.5); if (sa <= 0 || sa >= 1) continue;
      UI.ctx.globalAlpha = 0.35 * (1 - sa); UI.ctx.beginPath();
      UI.ctx.arc(x + (-5 + i * 3) * U + Math.sin(sa * 4 + i) * 1.3 * U, y - (3 + sa * 10 + i) * U, (2 + sa * 3) * U, 0, TAU); UI.ctx.fill();
    }
    UI.ctx.globalAlpha = 1;
    var fl = reduced() ? 0.5 : burst(p * f.life, 0.04, 0.07);
    if (fl > 0) { UI.ctx.fillStyle = '#fff'; UI.ctx.strokeStyle = FIRE[4]; UI.ctx.lineWidth = 1; UI.ctx.globalAlpha = fl; UI.ctx.beginPath(); UI.ctx.arc(x, y, 6 * U, 0, TAU); UI.ctx.fill(); UI.ctx.stroke(); UI.ctx.globalAlpha = 1; }
    if (a < 0.55) {
      var R = (3 + 7 * eo(seg(a, 0.03, 0.35))) * U, k = seg(a, 0.2, 0.55), by = y - a * 4 * U, mix = seg(k, 0.3, 0.7);
      blit(fireball('boomHot', [[0, FIRE[1]], [0.45, FIRE[3]], [0.8, FIRE[5]], [1, 'rgba(201,40,31,0)']]), x, by, R, (1 - k) * (1 - mix));
      blit(fireball('boomCool', [[0, FIRE[4]], [0.45, FIRE[3]], [0.8, FIRE[5]], [1, 'rgba(201,40,31,0)']]), x, by, R, (1 - k) * mix);
    }
    if (a < 0.35) {
      var rr = (4 + 16 * a / 0.35) * U / 3 * 2; UI.ctx.strokeStyle = FIRE[4]; UI.ctx.lineWidth = 2 * (1 - a / 0.35) + 0.5;
      UI.ctx.beginPath(); UI.ctx.ellipse(x, y, rr, rr * 0.7, 0, 0, TAU); UI.ctx.stroke();
    }
    for (var b = 0; b < 8 && a < 0.9; b++) {
      var vx = (rnd(b) - 0.5) * 50 * U / 3, vy = (-18 - rnd(b + 9) * 26) * U / 3, bx = x + vx * a, yy = y + vy * a + 15 * U * a * a;
      if (yy < y + 3 * U) { UI.ctx.save(); UI.ctx.translate(bx, yy); UI.ctx.rotate(a * 12 + b); UI.ctx.fillStyle = b % 2 ? '#3a2a20' : FIRE[4]; UI.ctx.fillRect(-2, -1.2, 4, 2.4); UI.ctx.restore(); }
    }
  });
  // Glue lets go: ice shards fly out.
  def('shatter', 0.3, function (f, p) {
    var u = f.z / 12;
    for (var i = 0; i < 8; i++) {
      var an = i * TAU / 8 + rnd(i), sp = (12 + rnd(i + 4) * 12) * u * p;
      UI.ctx.save(); UI.ctx.translate(f.x + Math.cos(an) * sp, f.y + Math.sin(an) * sp * 0.7 + 8 * u * p * p); UI.ctx.rotate(p * 3.4 + i);
      UI.ctx.globalAlpha = 1 - p; UI.ctx.fillStyle = ICE[1 + (i % 3)]; UI.ctx.strokeStyle = ICE[3]; UI.ctx.lineWidth = 0.8;
      UI.ctx.beginPath(); UI.ctx.moveTo(0, -3); UI.ctx.lineTo(2.4, 1.6); UI.ctx.lineTo(-2.4, 1.6); UI.ctx.closePath(); UI.ctx.fill(); UI.ctx.stroke(); UI.ctx.restore();
    }
  });
  function drawUfx() {
    for (var i = 0; i < UI.ufx.length; i++) {
      var f = UI.ufx[i], d = DRAW[f.type];
      if (d && !(f.wait > 0)) { UI.ctx.save(); d(f, prog(f)); UI.ctx.restore(); }
    }
  }

  // Lasting looks, drawn from the bug's state.
  function glueStrings(x, y, z, pull) {     // strings stretch behind a stuck bug (local, bug-facing coords)
    UI.ctx.strokeStyle = C.pencil; UI.ctx.lineWidth = 1; UI.ctx.beginPath();
    [[-0.65, -0.5], [-0.15, 0.6], [0.5, -0.6]].forEach(function (d) {
      UI.ctx.moveTo(x + d[0] * z, y + d[1] * z * 0.4); UI.ctx.lineTo(x + d[0] * z - z * (0.33 + 0.4 * pull), y + d[1] * z);
    });
    UI.ctx.stroke();
  }
  function frostShell(z, k) {                // a thin ice shell round a slowed bug (local coords)
    var rm = reduced(), s = (z / 22) * (rm ? 1 : back(clamp(k)));
    UI.ctx.save(); UI.ctx.scale(s, s); UI.ctx.globalAlpha = 0.85 * clamp(k);
    UI.ctx.fillStyle = 'rgba(166,236,255,.45)'; UI.ctx.strokeStyle = ICE[3]; UI.ctx.lineWidth = 1.2 / s;
    UI.ctx.beginPath(); UI.ctx.moveTo(-17, -4); UI.ctx.lineTo(-11, -11); UI.ctx.lineTo(9, -12); UI.ctx.lineTo(17, -3); UI.ctx.lineTo(13, 10); UI.ctx.lineTo(-12, 11); UI.ctx.closePath(); UI.ctx.fill(); UI.ctx.stroke();
    UI.ctx.strokeStyle = '#fff'; UI.ctx.lineWidth = 1.5 / s; UI.ctx.beginPath(); UI.ctx.moveTo(-9, -8); UI.ctx.lineTo(5, -9); UI.ctx.moveTo(-12, -2); UI.ctx.lineTo(-8, -6); UI.ctx.stroke();
    UI.ctx.restore();
  }
  function burnTick(t, period) { return reduced() ? 0 : burst(((t % period) + period) % period, 0.04, 0.08); }
  function burn(x, y, z, t, tick) {          // acid: small flame tips sway, embers rise, a flare on each tick
    if (reduced()) t = 0.3;
    var u = z / 12;
    UI.ctx.fillStyle = SMOKE;
    for (var s2 = 0; s2 < 3; s2++) { var sl = (t * 0.9 + s2 / 3) % 1; UI.ctx.globalAlpha = 0.22 * (1 - sl); UI.ctx.beginPath(); UI.ctx.arc(x - (4 + sl * 16) * u, y - (10 + sl * 18) * u, (2 + sl * 4) * u, 0, TAU); UI.ctx.fill(); }
    UI.ctx.globalAlpha = 1;
    if (tick > 0) blit(glow('255,138,42', 20, 0.6), x, y, 20 * u, tick);
    var layers = [[1, FIRE[4]], [0.7, FIRE[2]], [0.38, FIRE[1]]];
    for (var i = 0; i < 3; i++) {
      var bx = x + (-8 + i * 7) * u, by = y - 2 * u, sw = (Math.sin(t * 11 + i) * 2 - 2) * u;
      var fh = (8 + 7 * (0.5 + 0.5 * Math.sin(t * 17 + i * 2.1))) * (i === 1 ? 1.25 : 1) * (1 + tick * 0.4) * u;
      for (var l = 0; l < 3; l++) {
        var L = layers[l], h = fh * L[0], fw = 3.5 * u * (0.45 + 0.55 * L[0]);
        UI.ctx.fillStyle = L[1]; UI.ctx.beginPath(); UI.ctx.moveTo(bx - fw, by);
        UI.ctx.quadraticCurveTo(bx - fw, by - h * 0.55, bx + sw * L[0], by - h); UI.ctx.quadraticCurveTo(bx + fw, by - h * 0.55, bx + fw, by); UI.ctx.closePath(); UI.ctx.fill();
      }
    }
    for (var e = 0; e < 3; e++) {
      var lf = (t * 0.8 + e / 3) % 1; if (lf > 0.9) continue;
      UI.ctx.fillStyle = lf < 0.5 ? FIRE[3] : FIRE[6]; UI.ctx.globalAlpha = 1 - lf;
      UI.ctx.beginPath(); UI.ctx.arc(x + (-6 + e * 6 + Math.sin(lf * 6 + e) * 3) * u, y - (10 + lf * 22) * u, 1.3, 0, TAU); UI.ctx.fill();
    }
    UI.ctx.globalAlpha = 1;
  }
  function shellCracks(z, n) {               // local coords, on the shell
    if (n < 1) return;
    UI.ctx.strokeStyle = C.card; UI.ctx.lineWidth = 1.2; UI.ctx.beginPath();
    UI.ctx.moveTo(z * 0.1, 0); UI.ctx.lineTo(z * 0.22, -z * 0.18); UI.ctx.lineTo(z * 0.12, -z * 0.3);
    if (n >= 2) { UI.ctx.moveTo(-z * 0.15, 0); UI.ctx.lineTo(-z * 0.28, z * 0.2); UI.ctx.lineTo(-z * 0.18, z * 0.32); UI.ctx.moveTo(z * 0.25, 0); UI.ctx.lineTo(z * 0.38, z * 0.18); }
    UI.ctx.stroke();
  }
  function flap() { return reduced() ? 1 : 0.35 + 0.65 * Math.abs(Math.sin(UI.T * 16)); }
  function lamps() { return UI.s.towers.filter(function (t) { return t.k === 'lamp'; }); }
  // How much a hidden bug shows: dim far from a Lamp, clear inside its light.
  function hiddenAlpha(b) {
    var d = Infinity, rr = 2;
    lamps().forEach(function (t) { var dd = BP.dist(b.pos, [t.c + 0.5, t.r + 0.5]) - BP.stats(t).range; if (dd < d) { d = dd; rr = BP.stats(t).range; } });
    var sn = BP.seen(UI.s, b, 0), vis = sn ? Math.max(0.7, 1 - seg(d, -0.3, 0.6)) : 0, flick = reduced() ? 0 : 0.05 * Math.sin(UI.T * 7 + b.id);   // v1.126.0 seen by any way
    return { a: 0.22 + flick + 0.7 * vis, vis: vis, rr: rr, seen: sn };
  }

  // Engine events -> UI effects. Each engine event is read once (seenFx); nothing is written back.
  var seedN = 0;
  function fromEngine(f) {
    var x = P(f.x), y = P(f.y), fc = Math.floor(f.fx), fr = Math.floor(f.fy);
    var tw = f.fx != null ? BP.towerAt(UI.s, fc, fr, UI.s.split[fc + ',' + fr] ? (f.fx - fc >= 0.5 ? 1 : 0) + (f.fy - fr >= 0.5 ? 2 : 0) : null) : null;
    if (f.k === 'fly') { addFx('fly', f.t, { x: x, y: y, fx: P(f.fx), fy: P(f.fy), id: f.id, kind: f.kind }); return; }   // v1.145.1 a thrown shot on its way
    if (f.land) return landFx(f, x, y, tw);
    if (f.k === 'point') addFx('shot', 0.28, { x: x, y: y, fx: P(f.fx), fy: P(f.fy), text: tw ? '-' + BP.stats(tw).dmg : '' });
    else if (f.k === 'clink') addFx('hit', 0.3, { x: x, y: y - UI.tile * 0.2, col: C.muted, n: 5 });
    else if (f.k === 'bolt') addFx('bolt', 0.22, { x: x, y: y, pts: f.pts.map(function (q) { return [P(q[0]), P(q[1])]; }) });
    else if (f.k === 'soak') addFx('soak', 0.4, { x: x, y: y, r: f.r });
    else if (f.k === 'call') addFx('call', 0.4, { x: x, y: y });
    else if (f.k === 'flame') addFx('flame', 0.25, { x: x, y: y, fx: P(f.fx), fy: P(f.fy), r: f.r });
    else if (f.k === 'wind') addFx('wind', 0.4, { x: x, y: y, pts: f.pts.map(function (q) { return [P(q[0]), P(q[1])]; }) });
    else if (f.k === 'dash') addFx('dash', 0.25, { x: x, y: y });
    else if (f.k === 'curl') addFx('curl', 0.3, { x: x, y: y });
    else if (f.k === 'charge') { addFx('charge', 0.4, { x: x, y: y }); shake(1.2, 0.1); }
    else if (f.k === 'mult') { addFx('mult', 0.6, { x: x, y: y - UI.tile * 0.45, v: f.v, wet: f.wet }); if (f.wet) UI.wetMarks = (UI.wetMarks || 0) + 1; }
    else if (f.k === 'shield') addFx('hit', 0.35, { x: x, y: y - UI.tile * 0.2, col: '#24548a', n: 6, text: 'blocked' });   // v1.130.0 Shield Wall
    else if (f.k === 'coinPlus') { if (!reduced()) addFx('hit', 0.6, { x: x, y: y - UI.tile * 0.35, col: '#b8860b', n: 5, text: '+' + f.v }); UI.coinPlus = (UI.coinPlus || 0) + 1; }   // v1.132.2 a Coin Dish kill: a gold +1 (none in reduced motion)
    else if (f.k === 'feast') addFx('hit', 0.5, { x: x, y: y - UI.tile * 0.3, col: '#7a1414', n: 6, text: '+' });          // Feast
    else if (f.k === 'silk') addFx('webShot', 0.3, { x: P(f.tx), y: P(f.ty), fx: x, fy: y });                                   // Silk Link
    else if (f.k === 'combo' && UI.comboNew) UI.comboNew(f.id);                                                                // a new combo: the first-time banner   // v1.104.0 a hit mark: x2 / x1.5 / x\u00bd / +1
    else if (f.k === 'blast') {
      addFx('splash', 1.2, { x: x, y: y, r: P(f.r) * 0.45, fx: P(f.fx), fy: P(f.fy), seed: seedN++ % 13 });
      if (tw && tw.lvl >= 2 && tw.fork !== 'b') addFx('boom', 0.6, { x: x, y: y, r: P(f.r) * 0.3, wait: 0.36 });   // Heavy Ink
    } else if (f.k === 'crush') {
      addFx('thump', 0.5, { x: x, y: y, r: f.r ? P(f.r) : UI.tile * 0.8 });
      if (f.r) { addFx('boom', 0.6, { x: x, y: y, r: P(f.r) * 0.45 }); shake(2.5, 0.16); } else shake(2, 0.12);   // Quake / Stamp
    } else if (f.k === 'spark') addFx('chain', 0.4, { pts: f.pts.map(function (q) { return [P(q[0]), P(q[1])]; }) });
    else if (f.k === 'glue') addFx('glueHit', 0.4, { x: x, y: y, seed: seedN++ % 11 });
    else if (f.k === 'pop') { addFx('pop', 0.4, { x: x, y: y, boss: f.boss }); coinFly(x, y); }
    else if (f.k === 'bite') { addFx('bite', 0.5); nudge($('lives-box')); }
    else if (f.k === 'hop') {
      addFx('hopArc', 0.4, { x: x, y: y, tx: P(f.tx), ty: P(f.ty), id: nearestId(f.tx, f.ty) });
      addFx('build', 0.5, { x: P(f.tx), y: P(f.ty) - UI.tile * 0.3, cost: 0, dust: 1, wait: 0.38 });
    } else if (f.k === 'leaf') addFx('leafHit', 0.5, { x: x, y: y, left: f.left, seed: seedN++ % 9 });
    else if (f.k === 'spray') addFx('spray', 0.5, { x: x, y: y, pts: f.pts.map(function (q) { return [P(q[0]), P(q[1])]; }) });
    else if (f.k === 'dig' || f.k === 'popup') { addFx('clods', 0.5, { x: x, y: y, up: f.k === 'popup', small: !f.boss }); if (f.k === 'popup' && f.boss) shake(1.5, 0.1); }
    else if (f.k === 'web') { addFx('webShot', 0.5, { x: x, y: y, fx: P(f.fx), fy: P(f.fy) }); if (f.tn && UI.tell) UI.tell(f.tn + ' webbed, ' + UI.num(f.st) + ' s.'); }   // v1.149.0 the live line
    else if (f.k === 'stink') { UI.puffsSeen = (UI.puffsSeen || 0) + 1; addFx('stinkPuff', 0.6, { x: x, y: y, r: P(f.r) }); }   // v1.149.0 trouble bugs
    else if (f.k === 'click') { UI.clicksSeen = (UI.clicksSeen || 0) + 1; addFx('clickJolt', 0.4, { x: P(f.tx), y: P(f.ty), fx: x, fy: y }); addFx('hit', 0.4, { x: P(f.tx), y: P(f.ty) - UI.tile * 0.3, col: '#d9a514', n: 6, text: 'click' }); if (f.tn && UI.tell) UI.tell(f.tn + ' jammed by a click, ' + UI.num(f.st) + ' s.'); }
    else if (f.k === 'gnaw') { UI.gnawsSeen = (UI.gnawsSeen || 0) + 1; addFx('hit', 0.45, { x: x - UI.tile * 0.3, y: y - UI.tile * 0.3, col: '#c7782a', n: 7, text: f.lost ? '-1 level' : 'gnaw' }); if (f.lost && f.tn && UI.tell) UI.tell(f.tn + ' gnawed: a level lower for ' + UI.num(f.st) + ' s.'); }
    else if (f.k === 'bspray') { UI.spraysSeen = (UI.spraysSeen || 0) + 1; addFx('bombSpray', 0.5, { x: x, y: y, r: P(f.r), pts: f.pts.map(function (q) { return [P(q[0]), P(q[1])]; }) }); shake(1.2, 0.1); if (f.tn && UI.tell) UI.tell(f.tn + ' sprayed, ' + UI.num(f.st) + ' s.'); }
    else if (f.k === 'fizzle') addFx('hit', 0.4, { x: x, y: y - UI.tile * 0.2, col: '#2463b0', n: 5, text: 'fizz' });
    else if (f.k === 'snap') { addFx('thump', 0.4, { x: x, y: y, r: UI.tile * 0.5 }); addFx('hit', 0.3, { x: x, y: y - UI.tile * 0.2, col: C.spot, n: 6, text: 'SNAP' }); }
    else if (f.k === 'mirror') addFx('hit', 0.3, { x: x, y: y, col: '#e0a92a', n: 8 });
    else if (f.k === 'gust') { UI.gustsSeen = (UI.gustsSeen || 0) + 1; addFx('gust', 0.9, { dir: f.dir }); UI.tell && UI.tell(f.dir > 0 ? 'Wind: flyers blown back.' : 'Wind: flyers blown on.'); }   // v1.127.0 the Roof's turning wind
    else if (f.k === 'chomp') { UI.eats = (UI.eats || 0) + 1; addFx('hit', 0.35, { x: x, y: y, col: '#3f7a2c', n: 7, text: f.bite ? 'BITE' : 'GULP' }); }   // v1.128.0 a Flytrap
    else if (f.k === 'crumble') addFx('hit', 0.5, { x: x, y: y, col: '#c9c9bc', n: 9 });   // a Sugar Cube eaten
    else if (f.k === 'honeyOut') { UI.honeyOut = (UI.honeyOut || 0) + 1; UI.honeyNote = 1; }   // v1.159.0 once a level (the engine's t.outAt): the wave-held toast says it (ui/main.js)
    else if (f.k === 'honey') { addFx('hit', 0.8, { x: x, y: y - UI.tile * 0.2, col: '#b8780c', n: 6, text: '+' + f.v }); UI.honeyPaid = (UI.honeyPaid || 0) + f.v; }   // the Honey Pot pays
    else if (f.k === 'catch') addFx('hit', 0.3, { x: x, y: y, col: '#d6341b', n: 5 });
    else if (f.k === 'snipe') addFx('snipeShot', 0.35, { x: x, y: y, fx: P(f.fx), fy: P(f.fy), pts: f.pts.map(function (q) { return [P(q[0]), P(q[1])]; }), line: f.line });
    else if (f.k === 'land') addFx('hit', 0.4, { x: x, y: y, col: '#2463b0', n: 6 });
    // v1.146.0 the Factory: a jab, a soldier falls (dust), a charge tramples, a spill, a pressed mini cube
    else if (f.k === 'jab') addFx('hit', 0.2, { x: x, y: y, col: '#2a5ea8', n: 3 });
    else if (f.k === 'fall' || f.k === 'tramp') addFx('charge', 0.4, { x: x, y: y });
    else if (f.k === 'spill') addFx('soak', 0.4, { x: x, y: y, r: 0.6 });
    else if (f.k === 'press') addFx('hit', 0.3, { x: x, y: y, col: '#d98a1c', n: 5 });   // v1.124.0 a Wet flyer drops
    else if (f.k === 'pebble') addFx('pebble', 0.32, { x: x, y: y, fx: P(f.fx), fy: P(f.fy) });
    else if (f.k === 'burst') addFx('burst', 0.3, { x: x, y: y, r: P(f.r) });
    else if (f.k === 'net') addFx('net', 0.4, { x: x, y: y });
    else if (f.k === 'cloud') addFx('splash', 0.6, { x: x, y: y, r: P(f.r) * 0.4, fx: P(f.fx), fy: P(f.fy), seed: seedN++ % 13, col: '#8a6a4a' });
  }
  // v1.145.1 a shot that just landed (the engine hits now): its impact only, from where its throw part ends.
  function landFx(f, x, y, tw) {
    var o = null;
    if (f.k === 'point') o = from(addFx('shot', 0.28, { x: x, y: y, fx: x, fy: y, text: tw ? '-' + BP.stats(tw).dmg : '' }), 0.45);
    else if (f.k === 'pebble') o = from(addFx('pebble', 0.32, { x: x, y: y, fx: x, fy: y }), 0.5);
    else if (f.k === 'blast') {
      from(addFx('splash', 1.2, { x: x, y: y, r: P(f.r) * 0.45, fx: x, fy: y, seed: seedN++ % 13 }), 0.3);
      if (tw && tw.lvl >= 2 && tw.fork !== 'b') addFx('boom', 0.6, { x: x, y: y, r: P(f.r) * 0.3 });   // Heavy Ink
    } else if (f.k === 'cloud') from(addFx('splash', 0.6, { x: x, y: y, r: P(f.r) * 0.4, fx: x, fy: y, seed: seedN++ % 13, col: '#8a6a4a' }), 0.3);
    else fromEngine(Object.assign({}, f, { land: 0 }));   // (anything else a landing makes: a net, a burst, a mark)
    return o;
  }
  function from(o, p0) { if (o) o.t = o.life * (1 - p0); return o; }
  function nearestId(px, py) {               // the bug that just landed there (a hop event carries no id)
    var best = null, bd = 1e9;
    UI.s.bugs.forEach(function (b) { if (!BP.BUGS[b.t].hop) return; var d = Math.abs(b.pos[0] - px) + Math.abs(b.pos[1] - py); if (d < bd) { bd = d; best = b; } });
    return best ? best.id : 0;
  }
  // A coin flies from a kill to the Gold box (a DOM dot; 6 at most; none under reduced motion).
  function coinFly(x, y) {
    var to = $('gold-box');
    if (reduced() || !to || !document.body.animate || UI.coins >= MAX_COINS) return;
    var a = cv.getBoundingClientRect(), b = to.getBoundingClientRect();
    var sx = a.left + 2 + x, sy = a.top + 2 + y, ex = b.left + b.width / 2, ey = b.top + b.height / 2;
    var mx = (sx + ex) / 2 + 20, my = Math.min(sy, ey) - 30;
    function tr(px, py) { return { transform: 'translate(' + (px - 4.5) + 'px,' + (py - 4.5) + 'px)' }; }
    var c = document.createElement('div');
    c.className = 'bp-coin'; c.setAttribute('aria-hidden', 'true'); c.style.background = COIN;
    document.body.appendChild(c); UI.coins++;
    var mid = tr(mx, my); mid.offset = 0.45;
    var an = c.animate([tr(sx, sy), mid, tr(ex, ey)], { duration: 500, easing: 'ease-in-out', fill: 'forwards' });
    an.onfinish = an.oncancel = function () {
      c.remove(); UI.coins--;
      if (!reduced()) to.animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'ease-out' });
    };
  }
  // v1.120.0: a buy from a tower menu: 3 coins leave the Gold box and land on the tower (board px x, y). None
  // under reduced motion.
  UI.spendCoins = 0;
  UI.spendFly = function (x, y) {
    var from = $('gold-box');
    if (reduced() || !from || !document.body.animate) return;
    var a = cv.getBoundingClientRect(), b = from.getBoundingClientRect();
    var sx = b.left + b.width / 2, sy = b.top + b.height / 2, ex = a.left + 2 + x, ey = a.top + 2 + y;
    function tr(px, py) { return { transform: 'translate(' + (px - 4.5) + 'px,' + (py - 4.5) + 'px)' }; }
    for (var i = 0; i < 3; i++) {
      if (UI.spendCoins >= MAX_COINS) return;   // its own cap, so kill coins never stop it
      var c = document.createElement('div');
      c.className = 'bp-coin'; c.setAttribute('aria-hidden', 'true'); c.style.background = COIN;
      document.body.appendChild(c); UI.spendCoins++;
      var mid = tr((sx + ex) / 2 + 24 - i * 18, Math.min(sy, ey) - 10); mid.offset = 0.45;
      var an = c.animate([tr(sx, sy), mid, tr(ex, ey)], { duration: 480, delay: i * 80, easing: 'ease-in-out', fill: 'both' });
      an.onfinish = an.oncancel = (function (el) { return function () { el.remove(); UI.spendCoins--; }; })(c);
    }
  };
  function nudge(el) {
    if (reduced() || !el || !el.animate) return;
    el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' },
      { transform: 'translateX(-2px)' }, { transform: 'translateX(0)' }], { duration: 300 });
  }
  function bossCame(b) {
    addFx('banner', 2.2, { title: (b.elder ? 'Elder ' : '') + BP.BUGS[b.t].name, sub: 'BOSS · WAVE ' + UI.s.wave + (BP.auraKind(b) ? ' · ' + BP.AURAS[BP.auraKind(b)].name.toUpperCase() : '') });
    stomp.left = 2.2; stomp.beat = -1;
  }
  // Read what changed since the last look: new engine events, towers built or upgraded, bugs that came,
  // died or came out of the glue. A new game or a restored run starts quiet (nothing replays).
  function harvest() {
    if (!UI.s) return;
    if (fxFor !== UI.s) {
      fxFor = UI.s; UI.ufx = []; UI.towersSeen = {}; bugsSeen = {}; slowSeen = {}; stomp.left = 0;
      UI.s.towers.forEach(function (t) { UI.towersSeen[t.id] = { lvl: t.lvl, born: -9 }; });
      UI.s.bugs.forEach(function (b) { bugsSeen[b.id] = b; });
      if (seenFx) UI.s.fx.forEach(function (f) { seenFx.add(f); });
      return;
    }
    if (seenFx) UI.s.fx.forEach(function (f) { if (!seenFx.has(f)) { seenFx.add(f); fromEngine(f); } });
    var now = {}, id;
    UI.s.towers.forEach(function (t) {
      var o = UI.towersSeen[t.id], x = P(t.c + 0.5), y = P(t.r + 0.5);
      if (!o) { UI.towersSeen[t.id] = { lvl: t.lvl, born: UI.T }; if (!t.mini) addFx('build', 0.6, { x: x, y: y, cost: BP.TOWERS[t.k].cost }); }
      else if (o.lvl !== t.lvl) { o.lvl = t.lvl; addFx('upgrade', 0.6, { x: x, y: y, label: 'Level ' + (t.lvl + 1) }); }
      now[t.id] = 1;
    });
    for (id in UI.towersSeen) if (!now[id]) delete UI.towersSeen[id];
    now = {};
    UI.s.bugs.forEach(function (b) {
      now[b.id] = 1;
      if (!bugsSeen[b.id]) { bugsSeen[b.id] = b; if (BP.BUGS[b.t].boss) bossCame(b); }
      if (slowSeen[b.id] > 0 && b.slowT <= 0) addFx('shatter', 0.4, { x: P(b.pos[0]), y: P(b.pos[1]), z: UI.tile * (UI.SIZE[b.t] || 0.32) });
      slowSeen[b.id] = b.slowT;
    });
    for (id in bugsSeen) if (!now[id]) {
      var g = bugsSeen[id];
      if (g.hp <= 0 && g.t === 'king') addFx('kingSplit', 0.5, { x: P(g.pos[0]), y: P(g.pos[1]) });
      if (g.hp <= 0 && BP.BUGS[g.t].shell) addFx('shellBreak', 0.4, { x: P(g.pos[0]), y: P(g.pos[1]), z: UI.tile * (UI.SIZE[g.t] || 0.36) });
      delete bugsSeen[id]; delete slowSeen[id];
    }
  }
  // Each frame of play: effects age, the boss's heavy steps shake the board 4 times, the shake decays.
  function fxTick(dt) {
    UI.T += dt; ageFx(dt);
    if (stomp.left > 0) {
      stomp.left -= dt;
      var bt = Math.floor((2.2 - stomp.left) / 0.45);
      if (bt !== stomp.beat && bt >= 0 && bt < 4) { stomp.beat = bt; shake(1.5, 0.1); }
    }
    shakeStep(dt);
  }
})();
