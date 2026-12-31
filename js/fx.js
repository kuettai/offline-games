// Small celebration effects shared by every game. No libraries, images or audio.
// One setting for the whole app (og.fx.v1): { on: true, haptic: false }.
// Effects never block input (pointer-events: none) and never touch game state or timers.
// Reduced motion: no movement, no confetti; a short colour/opacity cue instead.
(function () {
  'use strict';
  var KEY = 'og.fx.v1';
  var EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function read() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') return s; } catch (e) { /* default */ }
    return {};
  }
  function on() { return read().on !== false; }
  function haptic() { return on() && read().haptic === true; }
  function set(k, v) {
    var s = read(); s[k] = v;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
    bind();
  }
  function reduced() { return !!(mq && mq.matches); }
  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  function anim(el, frames, opts) {
    if (!el || !el.animate) return null;
    opts.easing = opts.easing || EASE;
    try { return el.animate(frames, opts); } catch (e) { return null; }
  }

  // ---- element effects (Web Animations: no extra nodes) ----
  // pop: a quick scale. Reduced motion: a short dip in opacity.
  function pop(el, size) {
    if (!on() || !el) return;
    if (reduced()) { anim(el, [{ opacity: 1 }, { opacity: 0.55 }, { opacity: 1 }], { duration: 220 }); return; }
    var s = 1 + (size || 0.12);
    anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(' + s + ')', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 220 });
  }
  // glow: a soft inset ring in a colour (default pencil). Colour only, so reduced motion keeps it.
  function glow(el, color, ms) {
    if (!on() || !el) return;
    var c = color || css('--pencil');
    anim(el, [{ boxShadow: 'inset 0 0 0 0 transparent' }, { boxShadow: 'inset 0 0 0 3px ' + c, offset: 0.25 },
      { boxShadow: 'inset 0 0 0 0 transparent' }], { duration: ms || 520, easing: 'ease-out' });
  }
  // flash: a brief tint over an element's background (new best score).
  function flash(el, color) {
    if (!on() || !el) return;
    var c = color || css('--accent-soft');
    anim(el, [{ backgroundColor: c }, { backgroundColor: c, offset: 0.3 }, {}], { duration: 700, easing: 'ease-out' });
    if (!reduced()) pop(el, 0.06);
  }
  // sweep: a tint that runs across a line of elements, one after another.
  function sweep(els, color) {
    if (!on() || !els || !els.length) return;
    var c = color || css('--accent-soft'), r = reduced();
    els.forEach(function (el, i) {
      anim(el, [{ boxShadow: 'inset 0 0 0 100px transparent' }, { boxShadow: 'inset 0 0 0 100px ' + c, offset: 0.4 },
        { boxShadow: 'inset 0 0 0 100px transparent' }], { duration: 420, delay: r ? 0 : i * 28, easing: 'ease-out' });
    });
  }
  // flip: a tile turns over (rotateX). Reduced motion: fades in.
  function flip(el, delay) {
    if (!on() || !el) return;
    if (reduced()) { anim(el, [{ opacity: 0.4 }, { opacity: 1 }], { duration: 200, delay: delay || 0, fill: 'backwards' }); return; }
    anim(el, [{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0)' }], { duration: 260, delay: delay || 0, fill: 'backwards' });
  }
  // bounce: a row of elements hops once, left to right.
  function bounce(els) {
    if (!on() || !els) return;
    var r = reduced();
    Array.prototype.forEach.call(els, function (el, i) {
      if (r) anim(el, [{ opacity: 1 }, { opacity: 0.6 }, { opacity: 1 }], { duration: 260 });
      else anim(el, [{ transform: 'translateY(0)' }, { transform: 'translateY(-12%)', offset: 0.4 }, { transform: 'translateY(0)' }],
        { duration: 340, delay: i * 70, easing: 'ease-out' });
    });
  }
  // pulse: a few soft beats (the checked general).
  function pulse(el, times) {
    if (!on() || !el) return;
    if (reduced()) { anim(el, [{ opacity: 1 }, { opacity: 0.5 }, { opacity: 1 }], { duration: 400, iterations: times || 2 }); return; }
    anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }],
      { duration: 380, iterations: times || 3, easing: 'ease-in-out' });
  }

  // ---- particles: one shared canvas, made on demand, removed when idle ----
  var cv = null, ctx = null, parts = [], raf = 0, last = 0;
  var POOL_MAX = 160;

  function colors() { return [css('--fg'), css('--pencil'), css('--spot'), css('--muted')]; }
  function canvas() {
    if (cv) return;
    cv = document.createElement('canvas');
    cv.className = 'fx-canvas';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    ctx = cv.getContext('2d');
    size();
  }
  function size() {
    if (!cv) return;
    var d = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  window.addEventListener('resize', size);
  function add(p) {
    if (parts.length >= POOL_MAX) parts.shift();
    parts.push(p);
  }
  function frame(t) {
    var dt = Math.min(48, t - (last || t)); last = t;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.age += dt;
      if (p.age >= p.life) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      ctx.globalAlpha = 1 - Math.pow(p.age / p.life, 3);
      ctx.fillStyle = p.c;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (parts.length) { raf = requestAnimationFrame(frame); return; }
    // Idle: remove the canvas so nothing is left in the page.
    raf = 0; last = 0;
    cv.remove(); cv = null; ctx = null;
  }
  function run() {
    canvas();
    if (!raf) raf = requestAnimationFrame(frame);
  }
  // clear: drop the particles at once (a new game after a win leaves no confetti over it).
  function clear() {
    parts.length = 0;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    last = 0;
    if (cv) { cv.remove(); cv = null; ctx = null; }
  }
  function center(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  // burst: short flecks of ink and pencil from an element (or {x, y}). n = how many.
  // vars: CSS colour variables to use instead (e.g. paper flecks on 2048's ink board).
  function burst(at, n, spread, vars) {
    if (!on() || reduced() || !at) return;
    var p = at.getBoundingClientRect ? center(at) : at, cs = vars ? vars.map(css) : colors();
    n = Math.min(n || 14, 40);
    var sp = spread || 1;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = (0.12 + Math.random() * 0.22) * sp;
      add({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.0004, rot: a, vr: (Math.random() - 0.5) * 0.02,
        w: 2 + Math.random() * 3, h: 2, c: cs[i % Math.min(3, cs.length)], age: 0, life: 420 + Math.random() * 260 });
    }
    run();
  }
  // confetti: paper slips falling from the top of the screen. Win only.
  function confetti(n) {
    if (!on() || reduced()) return;
    var cs = colors(), w = innerWidth;
    n = Math.min(n || 90, 120);
    for (var i = 0; i < n; i++) {
      add({ x: Math.random() * w, y: -10 - Math.random() * 80, vx: (Math.random() - 0.5) * 0.08, vy: 0.12 + Math.random() * 0.16,
        g: 0.00012, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.012, w: 5 + Math.random() * 4, h: 3 + Math.random() * 3,
        c: cs[i % 4], age: 0, life: 1500 + Math.random() * 700 });
    }
    run();
  }

  // ---- badge: one small label per anchor, reused, removed after it fades ----
  // place: 'near' (under the anchor), 'left' (to its left, e.g. "Combo x3" by the timer)
  // or 'over' (centred over it, a banner).
  function badge(anchor, text, opts) {
    if (!on() || !anchor) return null;
    opts = opts || {};
    var el = anchor._fxBadge;
    if (!el || !el.isConnected) {
      el = document.createElement('span');
      el.className = 'fx-badge' + (opts.place === 'over' ? ' fx-over' : '') + (opts.cls ? ' ' + opts.cls : '');
      el.setAttribute('aria-hidden', 'true');  // the game's own live region says it
      document.body.appendChild(el);
      anchor._fxBadge = el;
    }
    el.textContent = text;
    // Where the badge sits, and the transform that anchors it there.
    var r = anchor.getBoundingClientRect(), pl = opts.place || 'near';
    var x = pl === 'left' ? r.left - 8 : r.left + r.width / 2, y = pl === 'near' ? r.bottom + 4 : r.top + r.height / 2;
    var tx = pl === 'left' ? '-100%' : '-50%', ty = pl === 'near' ? '0px' : '-50%';
    el.style.transformOrigin = pl === 'left' ? '100% 50%' : '50% 50%';  // grows away from the anchor
    el.style.left = (x + scrollX) + 'px';
    el.style.top = (y + scrollY) + 'px';
    clearTimeout(el._t);
    if (el._a) el._a.cancel();
    var big = 1 + Math.min(opts.level || 0, 6) * 0.04, base = 'translate(' + tx + ', ' + ty + ')';
    el.style.transform = base;
    el._a = reduced()
      ? anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: 'forwards' })
      : anim(el, [{ opacity: 0, transform: base + ' translateY(6px) scale(.9)' },
        { opacity: 1, transform: base + ' scale(' + big + ')' }], { duration: 240, fill: 'forwards' });
    var ms = opts.ms || 1300;
    el._t = setTimeout(function () {
      var out = anim(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
      var gone = function () { el.remove(); if (anchor._fxBadge === el) anchor._fxBadge = null; };
      if (out) out.onfinish = gone; else gone();
    }, ms);
    return el;
  }

  // Remove an anchor's badge now (e.g. the combo badge when the win dialog opens).
  function dismiss(anchor) {
    var el = anchor && anchor._fxBadge;
    if (!el) return;
    clearTimeout(el._t);
    el.remove();
    anchor._fxBadge = null;
  }

  function vibrate(ms) {
    if (haptic() && navigator.vibrate) { try { navigator.vibrate(ms || 12); } catch (e) { /* ignore */ } }
  }

  // ---- toggles: <button data-fx-toggle> and <button data-fx-haptic> anywhere ----
  function bind() {
    var s = read();
    Array.prototype.forEach.call(document.querySelectorAll('[data-fx-toggle]'), function (b) {
      b.setAttribute('aria-pressed', String(s.on !== false));
      if (!b._fx) { b._fx = 1; b.addEventListener('click', function () { set('on', !on()); }); }
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-fx-haptic]'), function (b) {
      b.hidden = !navigator.vibrate;
      b.disabled = s.on === false;
      b.setAttribute('aria-pressed', String(s.haptic === true));
      if (!b._fx) { b._fx = 1; b.addEventListener('click', function () { set('haptic', read().haptic !== true); if (haptic()) vibrate(20); }); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();

  window.FX = { on: on, reduced: reduced, pop: pop, glow: glow, flash: flash, sweep: sweep, flip: flip, bounce: bounce,
    pulse: pulse, burst: burst, confetti: confetti, clear: clear, badge: badge, dismiss: dismiss, vibrate: vibrate, bind: bind };
})();
