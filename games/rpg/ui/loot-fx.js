// RPG UI: the loot screen's moments on one canvas over the screen (rpg-loot-variety DESIGN.md sec 1). Only news that
// changes the team moves: a boss chest (lid opens, rays, a ring), the best gear (common: a ring on the icon and the
// icon pops; rare: a broken orbit round its row), a level up (a gate frame on the card's edges, the hero hops).
// One at a time, each centred on its target element. Calm (reduced motion or Effects off): each moment's still frame,
// drawn once. Colours come from the screen's CSS variables; the mark shape from the scenario art (ui.art.lootMark).
// ui.lootFx.start(wrap, list) / cue(kind, key) / still(wrap, list) / stop(). Reads no rules it could change.
(function (root) {
  'use strict';
  var ui = root.RPGUI, doc = root.document, TAU = Math.PI * 2;
  var cur = null;   // { wrap, cv, g, list, q: [queued moments], on: playing moment, t0, raf, K }
  function seg(p, a, b) { return Math.max(0, Math.min(1, (p - a) / (b - a))); }
  function eo(p) { return 1 - Math.pow(1 - p, 3); }
  function back(p) { var c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); }
  function fs(g, K, fill, w) { g.fillStyle = fill; g.fill(); if (w > 0) { g.strokeStyle = K.ink; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); } }
  function mark(g, K, x, y, r, fill, rot) {
    if (r <= 0) return;
    g.beginPath();
    if (K.shape !== 'petal') {
      for (var i = 0; i < 10; i++) { var a = (rot || -Math.PI / 2) + i * Math.PI / 5, q = i % 2 ? r * 0.46 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
      g.closePath(); fs(g, K, fill, 1.8); return;
    }
    for (var j = 0; j < 4; j++) {
      var b = (rot || 0) + j * Math.PI / 2;
      g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(b - 0.6) * r * 1.2, y + Math.sin(b - 0.6) * r * 1.2, x + Math.cos(b) * r, y + Math.sin(b) * r);
      g.quadraticCurveTo(x + Math.cos(b + 0.6) * r * 1.2, y + Math.sin(b + 0.6) * r * 1.2, x, y);
    }
    fs(g, K, fill, 1.5); g.beginPath(); g.arc(x, y, r * 0.22, 0, TAU); fs(g, K, K.white, 1.2);
  }
  function rail(g, K, pts, col, w) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineCap = 'round'; g.strokeStyle = K.ink; g.lineWidth = w + 3; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
  function fade(g, p) { g.globalAlpha *= 1 - seg(p, 0.9, 1); }

  var M = ui.lootMoments = {
    boss: { len: 1000, still: 0.62, open: 0.3, draw: function (g, K, p, b) {
      if (p < 0.3) return;
      fade(g, p);
      var cx = b.cx, cy = b.cy, w = b.w, pop = back(seg(p, 0.3, 0.55)), rl = w * (0.5 + 0.35 * eo(seg(p, 0.3, 0.7)));
      for (var i = 0; i <= 8; i++) { var a = Math.PI + i * Math.PI / 8; rail(g, K, [[cx + Math.cos(a) * w * 0.42, cy + Math.sin(a) * w * 0.3], [cx + Math.cos(a) * rl, cy + Math.sin(a) * rl * 0.5]], i % 2 ? K.a : K.b, 3); }
      g.beginPath(); g.ellipse(cx, b.y + b.h * 0.92, w * 0.56 * pop, w * 0.12 * pop, 0, 0, TAU); g.strokeStyle = K.ink; g.lineWidth = 6; g.stroke(); g.strokeStyle = K.c; g.lineWidth = 3; g.stroke();
      var sr = w * (0.4 + 0.3 * eo(seg(p, 0.32, 0.7)));
      for (var j = 0; j < 6; j++) { var an = -Math.PI / 2 + j * TAU / 6; mark(g, K, cx + Math.cos(an) * sr, cy + Math.sin(an) * sr * 0.5, (j % 2 ? 8 : 10) * Math.min(1, pop), j % 2 ? K.a : K.pale); }
    } },
    // Rare gear: the row's own border lights up, marks pop on its corners and beside its sides. Nothing crosses a word.
    rare: { len: 900, still: 0.6, draw: function (g, K, p, b) {
      fade(g, p);
      var q = eo(seg(p, 0.05, 0.42)), pop = back(seg(p, 0.1, 0.45));
      g.save(); g.globalAlpha *= q; frameRect(g, K, b, K.a); g.restore();
      corners(g, K, b, 4.5 * pop, K.pale);
      sides(g, K, b, 6 * pop, K.b);
    } },
    // Common gear: a frame hugging the gear icon with sparks on its corners, and the icon pops. A game with no gear
    // icons lights the row's own border instead. Nothing crosses a word.
    gear: { len: 520, still: 0.55, draw: function (g, K, p, b) {
      fade(g, p);
      var pop = back(seg(p, 0.05, 0.4));
      if (b.row) { g.save(); g.globalAlpha *= eo(seg(p, 0.05, 0.4)); frameRect(g, K, b, K.c, 0); g.restore(); corners(g, K, b, 4 * pop, K.a); return; }
      var o = { x: b.x - 3, y: b.y - 3, w: b.w + 6, h: b.h + 6 };
      frameRect(g, K, o, K.c, 8); corners(g, K, { x: o.x - 3, y: o.y, w: o.w + 6, h: o.h }, 3.5 * pop, K.a);
    }, dom: function (p, el) { if (el.classList.contains('gi-w')) el.style.transform = p >= 1 ? '' : 'scale(' + (1 + 0.28 * Math.sin(Math.PI * seg(p, 0, 0.45))).toFixed(3) + ')'; } },
    // Level up: rails grow up and down the card's two side edges from its middle (inside its padding), marks pop on its
    // corners and beside its sides. Nothing crosses a word or the next card; the hero hops once.
    up: { len: 1100, still: 0.82, draw: function (g, K, p, b) {
      fade(g, p);
      var q = eo(seg(p, 0.04, 0.5)), pop = back(seg(p, 0.35, 0.7)), half = (b.h / 2 - 5) * q;
      [b.x + 4, b.x + b.w - 4].forEach(function (x) { rail(g, K, [[x, b.cy - half], [x, b.cy + half]], K.b, 4.5); });
      corners(g, K, b, 4.5 * pop, K.a);
      sides(g, K, b, 6 * back(seg(p, 0.04, 0.38)), K.a);
    }, dom: function (p, el, m) { if (m.hop) m.hop.style.transform = p >= 1 ? '' : 'translateY(' + (-12 * Math.sin(Math.PI * seg(p, 0.08, 0.5))).toFixed(1) + 'px)'; } }
  };
  // The card or row border as a lit frame (stroke centred on the border, so it stays in the padding and the gap).
  function frameRect(g, K, b, col, rad) {
    var r = rad == null ? 11 : rad || 11, x = b.x + 1, y = b.y + 1, w = b.w - 2, h = b.h - 2;
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    g.strokeStyle = K.ink; g.lineWidth = 6; g.stroke(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
  }
  // Small marks on the four corners (r <= 4.5, so two cards' marks never meet in a 10 px gap).
  function corners(g, K, b, r, col) { [[b.x + 4, b.y], [b.x + b.w - 4, b.y], [b.x + 4, b.y + b.h], [b.x + b.w - 4, b.y + b.h]].forEach(function (c) { mark(g, K, c[0], c[1], r, col); }); }
  // Two marks just outside the left and right edges, at the middle (the screen's side margin).
  // On a narrow side margin (under r + 3 px; r is at most 6.5) they sit on the card's edge instead, mirrored, so they are never cut.
  function sides(g, K, b, r, col) { r = Math.min(r, 6.5); var o = b.x < r + 3 ? 2 : -1; mark(g, K, b.x + o, b.cy, r, col); mark(g, K, b.x + b.w - o, b.cy, r, col); }

  function look(wrap) {
    var cs = root.getComputedStyle(wrap), v = function (n, d) { return (cs.getPropertyValue(n) || '').trim() || d; };
    return { ink: v('--n', '#1f1c4d'), a: v('--lemon', '#ffe36e'), b: v('--pink', '#ff5fa8'), c: v('--mint', '#34e2c4'),
      pale: v('--cream', '#fff4d8'), white: v('--paper', '#ffffff'), shape: (ui.art && ui.art.lootMark) || 'star' };
  }
  function box(wrap, el) {
    var r = el.getBoundingClientRect(), c = wrap.getBoundingClientRect();
    return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height, cx: r.left - c.left + r.width / 2, cy: r.top - c.top + r.height / 2 };
  }
  // The target of a moment: the chest's svg, the rare row, the gear icon, the hero's EXP card (DOM, set by ui/loot.js).
  function target(wrap, m) {
    if (m.kind === 'boss') return wrap.querySelector('[data-lt="chest"] svg');
    if (m.kind === 'rare') return wrap.querySelector('[data-lt-item="' + m.id + '"]');
    if (m.kind === 'gear') return wrap.querySelector('[data-lt-item="' + m.id + '"] .gi-w') || wrap.querySelector('[data-lt-item="' + m.id + '"]');   // the icon, else its row
    return wrap.querySelector('[data-xp="' + m.hero + '"]');
  }
  var PAD = 16;   // the canvas reaches past the wrap's bottom so the last card's marks are whole
  function canvas(wrap, c) {
    var cv = (c && c.cv) || wrap.querySelector('canvas.lt-fx');
    if (!cv) { cv = doc.createElement('canvas'); cv.className = 'lt-fx'; cv.setAttribute('aria-hidden', 'true'); wrap.appendChild(cv); }
    var dpr = Math.min(2, root.devicePixelRatio || 1), W = wrap.offsetWidth, H = wrap.offsetHeight + PAD;
    if (!c || c.W !== W || c.H !== H) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    return { cv: cv, g: g, W: W, H: H };
  }
  // Bring a moment's target on screen before it plays (a short phone: the levelling card may be below the fold).
  function show(el, calm) {
    var r = el.getBoundingClientRect(), vh = root.innerHeight || doc.documentElement.clientHeight;
    if (r.top < 0 || r.bottom > vh) el.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }
  function openChest(wrap) { var c = wrap.querySelector('[data-lt="chest"]'); if (c && c.getAttribute('data-open') !== '1' && ui.lootOpenChest) { c.innerHTML = ui.lootOpenChest(); c.setAttribute('data-open', '1'); } }
  function draw1(s, m, p) {
    var el = target(s.wrap, m); if (!el) return;
    if (m.kind === 'boss' && p >= M.boss.open) { openChest(s.wrap); el = target(s.wrap, m); }
    if (M[m.kind].dom) M[m.kind].dom(p, m.kind === 'gear' ? el : null, m);
    if (p >= 1) return;
    var bx = box(s.wrap, el); bx.row = el.hasAttribute('data-lt-item');
    s.g.save(); M[m.kind].draw(s.g, s.K, p, bx); s.g.restore();
  }
  function frame(ts) {
    var s = cur; if (!s) return;
    s.raf = 0;
    if (!s.on && s.q.length) { s.on = s.q.shift(); s.t0 = ts; var te = target(s.wrap, s.on); if (te) show(te, false); }
    var c = canvas(s.wrap, s); s.W = c.W; s.H = c.H;   // the wrap grows when a Level up! block opens: refit (clears too)
    if (s.on) {
      var p = Math.min(1, (ts - s.t0) / M[s.on.kind].len);
      draw1(s, s.on, p);
      if (p >= 1) { s.on.done = true; s.on = null; }
    }
    if (s.on || s.q.length) s.raf = root.requestAnimationFrame(frame);
  }
  function kick() { if (cur && !cur.raf) cur.raf = root.requestAnimationFrame(frame); }
  ui.lootFx = {
    // list: the moments (RPG.lootMoments) with their DOM: up moments wait for cue('up', hero); the others play in order.
    start: function (wrap, list) {
      ui.lootFx.stop();
      var c = canvas(wrap);
      cur = { wrap: wrap, cv: c.cv, g: c.g, W: c.W, H: c.H, list: list, q: [], on: null, raf: 0, K: look(wrap) };
      list.forEach(function (m) { m.done = false; m.hop = m.kind === 'up' ? wrap.querySelector('[data-lt-hero="' + m.hero + '"]') : null; if (m.kind !== 'up') cur.q.push(m); });
      kick();
    },
    cue: function (kind, key) {
      if (!cur) return;
      cur.list.forEach(function (m) { if (m.kind === kind && m.hero === key && !m.done && cur.q.indexOf(m) < 0 && m !== cur.on) cur.q.push(m); });
      kick();
    },
    // Calm: one still frame of every moment, drawn once; the loop never starts.
    still: function (wrap, list) {
      ui.lootFx.stop();
      if (!list.length) return;
      var c = canvas(wrap), s = { wrap: wrap, g: c.g, K: look(wrap) };
      list.forEach(function (m) { m.hop = null; openChest(wrap); var el = target(wrap, m); if (el) { var bx = box(wrap, el); bx.row = el.hasAttribute('data-lt-item'); c.g.save(); M[m.kind].draw(c.g, s.K, M[m.kind].still, bx); c.g.restore(); } });
    },
    // The end (a tap, the end of the play, leaving the screen): nothing left moving or drawn; the boss chest is open.
    stop: function () {
      var s = cur; cur = null;
      if (!s) return;
      if (s.raf) root.cancelAnimationFrame(s.raf);
      s.g.clearRect(0, 0, s.W, s.H);
      s.list.forEach(function (m) { if (m.kind === 'boss') openChest(s.wrap); if (m.hop) m.hop.style.transform = ''; });
      Array.prototype.forEach.call(s.wrap.querySelectorAll('.gi-w, [data-lt-item]'), function (x) { x.style.transform = ''; });
    },
    busy: function () { return !!(cur && (cur.on || cur.q.length)); },
    // The moment playing now, its progress and its target box in the screen (tests check each effect is centred).
    now: function () {
      var s = cur; if (!s || !s.on) return null;
      var el = target(s.wrap, s.on);
      return { kind: s.on.kind, p: (root.performance.now() - s.t0) / M[s.on.kind].len, box: el ? box(s.wrap, el) : null };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
