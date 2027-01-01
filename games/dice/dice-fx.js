// Pip Climb fight effects (v1.68.0): ink stamp numbers, a pencil ring round a new status, the foe's
// turn one step at a time. Speed setting (og.dice.speed.v1): normal (default), fast (half), off (still).
// Reduced motion acts as off. UI only: it reads the event lists dice-ui.js already builds and never
// touches game state, so the rules, the sim and the bot do not change.
(function () {
  'use strict';
  var KEY = 'og.dice.speed.v1', STEP = 350, K = { normal: 1, fast: 0.5, off: 0 };
  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  var timers = [], busy = null, chips0 = null;
  function $(id) { return document.getElementById(id); }
  function speed() { var v = null; try { v = localStorage.getItem(KEY); } catch (e) { /* none */ } return K[v] != null ? v : 'normal'; }
  function setSpeed(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* ignore */ } apply(); }
  function fxOn() { return !window.FX || FX.on(); }
  // 1 at Normal, 0.5 at Fast, 0 with Speed Off, reduced motion or the app's Effects switch off.
  function k() { return !fxOn() || (mq && mq.matches) ? 0 : K[speed()]; }
  function apply() {
    var f = $('fight'); if (!f) return;
    f.style.setProperty('--pfk', String(k()));
    f.classList.toggle('pf-still', !k());
  }
  // A timer the skip can clear. ms is at Normal speed.
  function at(fn, ms) {
    var d = (ms || 0) * k();
    if (!d) { fn(); return; }
    timers.push(setTimeout(fn, d));
  }
  function anim(el, frames, ms, delay) {
    if (!el || !el.animate) return null;
    try { return el.animate(frames, { duration: ms, delay: delay || 0, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' }); } catch (e) { return null; }
  }
  // A number stamped on an element: slams down tilted, sits, fades. Still (k 0): sits, fades after 1.2 s.
  // cls: hurt, heal, block / guard (grey, the number struck through), small, big.
  function num(anchor, text, cls, delay) {
    if (!anchor) return;   // v1.345.0: with the app's Effects switch off the number still shows (still, as Speed Off)
    var r = anchor.getBoundingClientRect(), el = document.createElement('span'), s = k(), m = /^(\D?)(\d+)( .*)$/.exec(text);
    el.className = 'dd-float pf-stamp ' + cls;
    if (m && /block|guard/.test(cls)) { el.appendChild(document.createTextNode(m[1])); var u = document.createElement('s'); u.textContent = m[2]; el.appendChild(u); el.appendChild(document.createTextNode(m[3])); }
    else el.textContent = text;
    el.setAttribute('aria-hidden', 'true');
    // A tall anchor (the portrait): on its upper part. A small one (a chip, the health line): just above it.
    el.style.top = (r.top + (r.height > 40 ? r.height * 0.35 : -12) + window.scrollY) + 'px';
    document.body.appendChild(el);
    var half = el.offsetWidth / 2 + 4, x = Math.min(Math.max(r.left + r.width / 2, half), document.documentElement.clientWidth - half);
    el.style.left = (x + window.scrollX) + 'px';
    var rot = /heal/.test(cls) ? 4 : /block|guard/.test(cls) ? 0 : -7, T = 'translate(-50%, -50%) rotate(' + rot + 'deg)';
    var a = s ? anim(el, [{ opacity: 0, transform: T + ' scale(1.9)' }, { opacity: 1, transform: T + ' scale(1)', offset: 0.16 },
      { opacity: 1, transform: T + ' translateY(-5px)', offset: 0.8 }, { opacity: 0, transform: T + ' translateY(-6px)' }], (/big/.test(cls) ? 1100 : 900) * Math.max(s, 0.7), (delay || 0) * s)
      : anim(el, [{ opacity: 1, transform: T }, { opacity: 1, transform: T, offset: 0.75 }, { opacity: 0, transform: T }], 1200, 0);
    if (a) { a.onfinish = function () { el.remove(); }; a.oncancel = a.onfinish; } else el.remove();
  }
  // Health bar from -> to (the number too). Hurt: the bar drops, the red ghost waits, then drains.
  // Heal: a green ghost leads, the bar fills after it.
  function bar(who, from, to, max, delay) {
    var b = $(who + '-hpbar'), g = $(who + '-lag'), box = $(who + '-hpbox'), n = $(who + '-hp');
    if (!b || !g || !max) return;
    var w = function (x) { return (100 * Math.max(0, Math.min(max, x)) / max) + '%'; };
    var go = function () {
      box.classList.toggle('pf-heal', to > from);
      b.style.width = w(to); g.style.width = w(to);
      var nb = n && n.querySelector('b'); if (nb) nb.textContent = Math.max(0, to);
    };
    if (!k()) { go(); return; }
    box.classList.add('pf-snap'); box.classList.toggle('pf-heal', to > from);
    b.style.width = w(from); g.style.width = w(from); void box.offsetWidth; box.classList.remove('pf-snap');
    at(go, delay);
  }
  // The red edge round the screen when the foe hits you.
  function edge(delay) {
    if (!k()) return;
    var e = $('pf-edge');
    if (!e) { e = document.createElement('div'); e.id = 'pf-edge'; e.setAttribute('aria-hidden', 'true'); document.body.appendChild(e); }
    anim(e, [{ opacity: 0 }, { opacity: 0.6, offset: 0.12 }, { opacity: 0 }], 420 * k(), (delay || 0) * k());
  }
  // A big hit: a stamped banner across the fight.
  function banner(text, delay) {
    if (!fxOn()) return;
    var el = document.createElement('div'); el.className = 'pf-banner'; el.textContent = text; el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    var s = k(), T = 'translate(-50%, -50%) rotate(-5deg)';
    var a = s ? anim(el, [{ opacity: 0, transform: T + ' scale(2.2)' }, { opacity: 1, transform: T + ' scale(1)', offset: 0.14 }, { opacity: 1, transform: T, offset: 0.82 }, { opacity: 0, transform: T }], 1000 * s, (delay || 0) * s)
      : anim(el, [{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], 1200, 0);
    if (a) { a.onfinish = function () { el.remove(); }; a.oncancel = a.onfinish; } else el.remove();
  }
  // Foe dice: a tick or chip stamps its number on the tile (and pops it); a cleared tile shrinks, turns and fades
  // from where it was (rect, html: the tile before the page drew the strip again). Still: nothing moves.
  function fdTick(el, text, cls, delay) { if (!el) return; num(el, text, cls || 'fdtag', delay); pop(el, delay); }
  function fdGone(rect, html) {
    if (!rect || !html || !k() || !fxOn()) return;
    var g = document.createElement('div'); g.className = 'pf-ghost'; g.innerHTML = html; g.setAttribute('aria-hidden', 'true');
    g.style.left = (rect.left + window.scrollX) + 'px'; g.style.top = (rect.top + window.scrollY) + 'px';
    document.body.appendChild(g);
    var a = anim(g, [{ transform: 'none', opacity: 1 }, { transform: 'scale(.4) rotate(25deg)', opacity: 0 }], 420 * Math.max(k(), 0.6), 0);
    if (a) { a.onfinish = function () { g.remove(); }; a.oncancel = a.onfinish; } else g.remove();
  }
  function pop(el, delay) { if (el && k()) anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.28)', offset: 0.3 }, { transform: 'scale(1)' }], 300 * k(), (delay || 0) * k()); }
  // New status marks: remember the chips before a move (snap), then ring and pulse the new ones (rings).
  function chipKeys() {
    var o = {};
    document.querySelectorAll('#foe-fx .fx-chip, #me-fx > *').forEach(function (c) { o[c.parentNode.id + ' ' + c.className.replace(' pf-new', '') + ' ' + c.textContent.replace(/[\d+\u2212-]/g, '').trim()] = c; });
    return o;
  }
  function snap() { chips0 = chipKeys(); }
  function rings() {
    if (!chips0 || !fxOn()) return;
    var now = chipKeys(), was = chips0; chips0 = null;
    Object.keys(now).forEach(function (key) {
      if (was[key]) return;
      var c = now[key];
      c.classList.add('pf-new');
      if (k()) anim(c, [{ transform: 'translateY(-14px) scale(1.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.12)', offset: 0.55 },
        { transform: 'scale(1)', offset: 0.7 }, { transform: 'scale(1.1)', offset: 0.85 }, { transform: 'scale(1)' }], 620 * Math.max(k(), 0.6));
      setTimeout(function () { c.classList.remove('pf-new'); }, 1400);
    });
  }
  // The foe's turn, one step at a time. steps: functions (fn.ms: that step's length at Normal).
  // hp: { me: [from, max], foe: [from, max] } to step the bars down from; done: draws the end state.
  // Input waits while it plays; a tap, Space, Enter or Esc jumps to the end (and does nothing else).
  function seq(steps, hp, done) {
    stop();
    apply();
    if (!steps.length || !k()) { steps.forEach(function (fn) { fn(); }); if (done) done(); rings(); return; }
    busy = { done: done, hp: hp || {} };
    var f = $('fight'); if (f) f.classList.add('pf-busy');
    ['me', 'foe'].forEach(function (w) { var h = busy.hp[w]; if (h) bar(w, h[0], h[0], h[1], 0); });
    var t = 0;
    steps.forEach(function (fn) { timers.push(setTimeout(fn, t * k())); t += fn.ms || STEP; });
    timers.push(setTimeout(end, t * k()));
  }
  // Inside a foe step: the bar of `who` moves by d (minus: a hit).
  function step(who, d, delay) {
    var h = busy && busy.hp[who]; if (!h || !d) return;
    var from = h[0]; h[0] = from + d;
    bar(who, from, h[0], h[1], delay);
  }
  function stop() { timers.forEach(clearTimeout); timers = []; }
  function end(skip) {
    if (!busy) return;
    var b = busy; busy = null; stop();
    if (skip) document.getAnimations().forEach(function (a) { try { a.finish(); } catch (e) { /* infinite */ } });
    var f = $('fight'); if (f) f.classList.remove('pf-busy');
    if (b.done) b.done();
    rings();
  }
  // After a skip, the rest of that tap (up, click) is swallowed too, so it places nothing.
  var swallow = false, swKey = false;
  function guard(e) {
    var t = e.type;
    if (!busy) {
      if (t === 'keyup' && swKey) { swKey = false; e.preventDefault(); e.stopPropagation(); return; }
      if (t === 'pointerdown' || t === 'touchstart') swallow = false;
      if (!swallow || t === 'keydown' || t === 'keyup') return;
      if (t === 'click') swallow = false;
      e.preventDefault(); e.stopPropagation();
      return;
    }
    if (t === 'keyup') return;
    if (t === 'keydown') { if (!/^( |Enter|Escape|Spacebar)$/.test(e.key)) return; swKey = true; } else swallow = t !== 'click';
    e.preventDefault(); e.stopPropagation();
    end(true);
  }
  ['pointerdown', 'mousedown', 'touchstart', 'pointerup', 'mouseup', 'touchend', 'click', 'keydown', 'keyup'].forEach(function (t) { window.addEventListener(t, guard, { capture: true, passive: false }); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) end(true); });
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { apply(); if (mq.matches) end(true); });
  // The Pause screen's Fight speed buttons.
  function paint() { document.querySelectorAll('#pz-speed [data-speed]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.speed === speed())); }); }
  var g = $('pz-speed');
  if (g) { paint(); g.addEventListener('click', function (e) { var b = e.target.closest('[data-speed]'); if (b) { setSpeed(b.dataset.speed); paint(); } }); }
  window.PF = { speed: speed, setSpeed: setSpeed, k: k, apply: apply, at: at, num: num, bar: bar, edge: edge, banner: banner, pop: pop, fdTick: fdTick, fdGone: fdGone,
    snap: snap, rings: rings, seq: seq, step: step, busy: function () { return !!busy; }, skip: function () { end(true); }, BIG: 20, BANNER: 30 };
})();
