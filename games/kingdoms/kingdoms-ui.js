// Map Rivals screen. Rules live in kingdoms.js; drawings in art.js.
// Screens:
//   new    - map size, turn limit, map code, Start
//   play   - the map (canvas, pan / pinch / +- zoom, mini-map), the info panel and the action bar
//   cover  - opaque, full screen, no map in the page; the next player holds the button to see theirs
//   over   - the winner, the whole map, scores and the record
// Saved after every change (og.kingdoms.v1) and always reopened on a cover.
// The cover also comes up on Pause (button, P), Exit and whenever the page is hidden.
(function () {
  'use strict';
  var K = window.Kingdoms, ART = window.KArt;
  var KEY = 'og.kingdoms.v1', SET_KEY = 'og.kingdoms.settings';
  var HOLD_MS = 650;
  var $ = function (id) { return document.getElementById(id); };
  var stage = $('stage'), band = $('band'), bandText = $('band-text'), pauseBtn = $('pause');
  var cover = $('cover'), revealBtn = $('reveal'), rvLabel = $('rv-label');

  var st = null, screen = '', viewer = 0, rec = false, shown = false, cv = null;
  var sel = null, aim = -1, cur = -1, undoSnap = null, note = '', noteCls = '';
  var vis = null;                      // what the viewer sees now (array of 0/1)

  // ---------- storage ----------
  function readSet() {
    try { var s = JSON.parse(localStorage.getItem(SET_KEY)); if (s && typeof s === 'object') return K.config(s); } catch (e) { /* default */ }
    return K.config();
  }
  function saveSet(c) { try { localStorage.setItem(SET_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ } }
  function save() { if (!st) return; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage full or blocked */ } }
  function load() {
    try { var g = K.restore(JSON.parse(localStorage.getItem(KEY))); if (g) { st = g; rec = !!g.recorded; return true; } } catch (e) { /* none */ }
    return false;
  }

  // ---------- small helpers ----------
  function P(p) { return 'Player ' + (p + 1); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mk(p, cls) {
    return '<svg class="mk p' + p + (cls ? ' ' + cls : '') + '" viewBox="0 0 20 20" aria-hidden="true">' +
      (p === 0 ? '<circle cx="10" cy="10" r="7.5"/>' : '<path d="M10 2.2 18.4 17.3H1.6Z"/>') + '</svg>';
  }
  var STAR = '<svg class="ic star" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>';  // a coin (v1.19.1)
  var IC = {
    techs: '<path d="M12 3v4M12 17v4M5 12H3M21 12h-2M7 7 5.5 5.5M18.5 18.5 17 17M7 17l-1.5 1.5M18.5 5.5 17 7"/><circle cx="12" cy="12" r="4"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    next: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>',
    end: '<path d="M5 12h12M13 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>', tick: '<path d="M4 12.5l5 5L20 6.5"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
  };
  function ic(name, sw) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="' + (sw || 2) + '" stroke-linecap="round" stroke-linejoin="round">' + IC[name] + '</svg>'; }
  function nm(i) { return K.cellName(i, st.n); }
  function stars(k) { return k + (k === 1 ? ' coin' : ' coins'); }  // shown money word (v1.19.1); state keeps .stars
  function fxOn() { return window.FX && FX.on(); }
  function moving() { return fxOn() && !FX.reduced(); }

  // ---------- colours from the theme ----------
  var COL = null;
  function parse(c) {
    c = c.trim();
    var m = /^#([0-9a-f]{3,8})$/i.exec(c);
    if (m) {
      var h = m[1];
      if (h.length === 3) h = h.replace(/./g, '$&$&');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    m = /rgba?\(([^)]+)\)/.exec(c);
    if (m) return m[1].split(/[ ,/]+/).slice(0, 3).map(Number);
    return [128, 128, 128];
  }
  function mix(a, b, t) { var x = parse(a), y = parse(b); return 'rgb(' + [0, 1, 2].map(function (k) { return Math.round(x[k] * t + y[k] * (1 - t)); }).join(',') + ')'; }
  function alpha(a, t) { var x = parse(a); return 'rgba(' + x.join(',') + ',' + t + ')'; }
  function colors() {
    var cs = getComputedStyle(document.documentElement), g = function (n) { return cs.getPropertyValue(n).trim() || '#888'; };
    var c = { bg: g('--bg'), card: g('--card'), card2: g('--card-2'), fg: g('--fg'), muted: g('--muted'), line: g('--line'),
      pencil: g('--pencil'), spot: g('--spot'), soft: g('--accent-soft'), spotFg: g('--spot-fg') };
    var dark = document.documentElement.getAttribute('data-theme') === 'dark' ||
      (!document.documentElement.getAttribute('data-theme') && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    c.dark = dark;
    c.ter = { f: c.card, w: mix(c.fg, c.card, dark ? 0.08 : 0.07), m: mix(c.fg, c.card, dark ? 0.15 : 0.13),
      s: mix(c.pencil, c.card, dark ? 0.2 : 0.16), o: mix(c.pencil, c.card, dark ? 0.34 : 0.3) };
    c.mini = { f: mix(c.fg, c.card, 0.1), w: mix(c.fg, c.card, 0.3), m: mix(c.fg, c.card, 0.5), s: mix(c.pencil, c.card, 0.35), o: mix(c.pencil, c.card, 0.62) };
    c.hatch = mix(c.fg, c.card, 0.5);
    c.unseen = mix(c.muted, c.card, 0.45);
    c.phatch = mix(c.pencil, c.card, 0.6);
    c.pl = [c.pencil, c.spot];
    c.key = [c.bg, c.card, c.fg, c.pencil, c.spot].join('|');
    return c;
  }
  function themeChanged() {
    var c = colors();
    if (COL && c.key === COL.key) return;
    COL = c; sprites = {}; layer = null;
    if (screen === 'play' || screen === 'over') { redraw(); drawMini(); }
  }
  new MutationObserver(themeChanged).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (window.matchMedia) { var mqd = matchMedia('(prefers-color-scheme: dark)'); if (mqd.addEventListener) mqd.addEventListener('change', themeChanged); }

  // ---------- sprites: art.js drawings painted once per size, theme and player ----------
  var sprites = {};
  var ROLE = { o: ['fg', 1.5], i: ['fg', 1.1], h: ['hatch', 0.8], m: ['muted', 1], p: ['pencil', 1.2], P: ['phatch', 0.8], S: ['fg', 0], c: ['pc', 2.4], C: ['pc', 0], k: ['card', 0] };
  function sprite(key, px, p) {
    var id = key + '|' + px + '|' + (p == null ? '' : p);
    if (sprites[id]) return sprites[id];
    var c = document.createElement('canvas');
    c.width = c.height = px;
    var g = c.getContext('2d'), list = ART ? ART.get(key) : [], k = px / 100, dprNow = window.devicePixelRatio || 1;
    var T = px / dprNow, grow = Math.max(0.8, Math.min(1.35, T / 44));
    g.scale(k, k);
    g.lineCap = 'round'; g.lineJoin = 'round';
    list.forEach(function (s) {
      var r = ROLE[s.role] || ROLE.o, col = r[0] === 'pc' ? COL.pl[p || 0] : COL[r[0]];
      var path = new Path2D(s.d);
      if (s.fill || r[1] === 0) { g.fillStyle = col; g.fill(path); }
      else { g.strokeStyle = col; g.lineWidth = r[1] * grow * dprNow / k; g.stroke(path); }
    });
    sprites[id] = c;
    return c;
  }
  // Fog: never seen = card-2 with a fine cross-hatch.
  function fogSprite(px) {
    var id = 'fog|' + px;
    if (sprites[id]) return sprites[id];
    var c = document.createElement('canvas'); c.width = c.height = px;
    var g = c.getContext('2d'), d = window.devicePixelRatio || 1;
    g.fillStyle = COL.card2; g.fillRect(0, 0, px, px);
    g.strokeStyle = alpha(COL.muted, COL.dark ? 0.28 : 0.22); g.lineWidth = d;
    var step = Math.max(5, Math.round(px / 6));
    g.beginPath();
    for (var x = -px; x < px; x += step) { g.moveTo(x, px); g.lineTo(x + px, 0); g.moveTo(x, 0); g.lineTo(x + px, px); }
    g.stroke();
    sprites[id] = c;
    return c;
  }
  // Seen before but not in view now: paper wash and sparse diagonal lines.
  function dimSprite(px) {
    var id = 'dim|' + px;
    if (sprites[id]) return sprites[id];
    var c = document.createElement('canvas'); c.width = c.height = px;
    var g = c.getContext('2d'), d = window.devicePixelRatio || 1;
    g.fillStyle = alpha(COL.bg, COL.dark ? 0.55 : 0.5); g.fillRect(0, 0, px, px);
    g.strokeStyle = alpha(COL.muted, 0.35); g.lineWidth = d;
    var step = Math.max(7, Math.round(px / 4));
    g.beginPath();
    for (var x = -px; x < px; x += step) { g.moveTo(x, px); g.lineTo(x + px, 0); }
    g.stroke();
    sprites[id] = c;
    return c;
  }

  // ---------- the map view ----------
  var box = null, canvas = null, ctx = null, mini = null, mctx = null, fxSpot = null;
  var W = 0, H = 0, dpr = 1, base = 32;
  var view = { z: 1, ox: 0, oy: 0 };
  var anim = null, raf = 0, frozenPx = 0;
  function T() { return base * view.z; }
  function zMin() { return Math.min(1, Math.min(W, H) / (st.n * base)); }
  function clampView() {
    var t = T(), M = st.n * t, pad = t * 1.5;   // room to pull an edge square out from under the mini-map or the zoom buttons
    view.ox = M <= W ? (M - W) / 2 : Math.max(-pad, Math.min(M - W + pad, view.ox));
    view.oy = M <= H ? (M - H) / 2 : Math.max(-pad, Math.min(M - H + pad, view.oy));
  }
  function size() {
    if (!box) return;
    var r = box.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    dpr = Math.min(3, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    base = Math.max(32, Math.min(W, H) / 10);
    view.z = Math.max(zMin(), Math.min(2.2, view.z));
    clampView();
    draw(); drawMini();    // now: resizing a canvas clears it
  }
  function centerOn(i, smooth) {
    var t = T(), p = K.rc(i, st.n);
    var tx = p[1] * t + t / 2 - W / 2, ty = p[0] * t + t / 2 - H / 2;
    if (smooth && moving()) {
      var fx = view.ox, fy = view.oy, t0 = performance.now();
      var step = function (now) {
        var k = Math.min(1, (now - t0) / 220), e = 1 - Math.pow(1 - k, 3);
        view.ox = fx + (tx - fx) * e; view.oy = fy + (ty - fy) * e; clampView(); draw(); drawMini();
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      return;
    }
    view.ox = tx; view.oy = ty; clampView(); redraw(); drawMini();
  }
  function zoomBy(f, cx, cy) {
    var t0 = T(), z = Math.max(zMin(), Math.min(2.2, view.z * f));
    if (cx == null) { cx = W / 2; cy = H / 2; }
    var mx = (view.ox + cx) / t0, my = (view.oy + cy) / t0;
    view.z = z;
    var t1 = T();
    view.ox = mx * t1 - cx; view.oy = my * t1 - cy;
    clampView(); redraw(); drawMini(); zoomButtons();
  }
  function zoomButtons() {
    if (!$('zin')) return;
    $('zin').disabled = view.z >= 2.19;
    $('zout').disabled = view.z <= zMin() + 0.01;
  }
  function redraw() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; draw(); }); }
  function cellAt(x, y) {
    var t = T(), c = Math.floor((x + view.ox) / t), r = Math.floor((y + view.oy) / t);
    return r >= 0 && c >= 0 && r < st.n && c < st.n ? r * st.n + c : -1;
  }
  // Where a square is on the screen (centre, page coordinates) - for effects and the tests.
  function point(i) {
    var rr = box.getBoundingClientRect(), t = T(), p = K.rc(i, st.n);
    return { x: rr.left + p[1] * t - view.ox + t / 2, y: rr.top + p[0] * t - view.oy + t / 2 };
  }
  function anchorAt(i) {
    if (!fxSpot) return null;
    var t = T(), p = K.rc(i, st.n);
    fxSpot.style.left = (p[1] * t - view.ox) + 'px'; fxSpot.style.top = (p[0] * t - view.oy) + 'px';
    fxSpot.style.width = fxSpot.style.height = t + 'px';
    return fxSpot;
  }

  // What the viewer knows of a square: truth when in view, memory when seen before, null when never seen.
  function know(i) {
    if (viewer < 0) { var c0 = K.cityAt(st, i); return { r: st.res[i], c: c0 ? { o: c0.owner, l: c0.level, cap: c0.cap, w: c0.wall } : null, o: K.ownerOf(st, i), live: true }; }
    var pl = st.players[viewer];
    if (!pl.seen[i]) return null;
    if (vis[i]) { var c = K.cityAt(st, i); return { r: st.res[i], c: c ? { o: c.owner, l: c.level, cap: c.cap, w: c.wall } : null, o: K.ownerOf(st, i), live: true }; }
    var m = pl.mem[i] || {};
    return { r: m.r || '', c: m.c || null, o: m.o == null ? -1 : m.o, live: false };
  }
  function variant(i) { return ((i * 2654435761) >>> 0) % 3; }

  // The still part of the map (terrain, resources, places, fog, borders) is painted once into a
  // layer the size of the whole map and only copied while panning; it is painted again when the
  // game, the zoom or the theme changes (ver). A map too big for one layer is painted square by square.
  var layer = null, miniLayer = null, ver = 0;
  function draw() {
    if (!ctx || !st) return;
    var t = T(), n = st.n, px = frozenPx || Math.max(8, Math.round(t * dpr / 2) * 2);
    var c0 = Math.max(0, Math.floor(view.ox / t)), c1 = Math.min(n - 1, Math.floor((view.ox + W) / t));
    var r0 = Math.max(0, Math.floor(view.oy / t)), r1 = Math.min(n - 1, Math.floor((view.oy + H) / t));
    var i, x, y, info = [];
    for (var rr = r0; rr <= r1; rr++) for (var cc = c0; cc <= c1; cc++) info[rr * n + cc] = know(rr * n + cc);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
    var full = Math.ceil(n * t * dpr);
    if (full <= 4096) {
      var key = ver + '|' + px + '|' + full + '|' + viewer + '|' + COL.key;
      if (!layer || layer.key !== key) {
        var lc = layer && layer.c.width === full ? layer.c : document.createElement('canvas');
        lc.width = lc.height = full;
        var g = lc.getContext('2d'), all = [];
        for (var k = 0; k < n * n; k++) all[k] = know(k);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, n * t, n * t);
        var keep = ctx; ctx = g;           // drawPlace paints on ctx
        paintStill(g, t, px, 0, 0, 0, n - 1, 0, n - 1, all);
        ctx = keep;
        layer = { key: key, c: lc };
      }
      ctx.drawImage(layer.c, -view.ox, -view.oy, full / dpr, full / dpr);
    } else paintStill(ctx, t, px, view.ox, view.oy, r0, r1, c0, c1, info);
    drawMoving(t, px, n, r0, r1, c0, c1, info);
  }
  function paintStill(ctx, t, px, ox, oy, r0, r1, c0, c1, info) {
    var n = st.n, r, c, i, x, y, kn, Wl = (c1 + 1) * t - ox, Hl = (r1 + 1) * t - oy;
    // terrain, land tint, resources, places, fog
    for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) {
      i = r * n + c; x = c * t - ox; y = r * t - oy;
      kn = info[i];
      if (!kn) { ctx.drawImage(fogSprite(px), x, y, t + 0.5, t + 0.5); continue; }
      var ter = st.t[i];
      ctx.fillStyle = COL.ter[ter]; ctx.fillRect(x, y, t + 0.5, t + 0.5);
      if (kn.o >= 0) { ctx.fillStyle = alpha(COL.pl[kn.o], COL.dark ? 0.1 : 0.08); ctx.fillRect(x, y, t + 0.5, t + 0.5); }
      ctx.drawImage(sprite(ter + '.' + variant(i), px), x, y, t, t);
      if (kn.r) ctx.drawImage(sprite(kn.r, px), x, y, t, t);
      if (kn.c) drawPlace(kn.c, x, y, t, px, false);
      if (!kn.live) ctx.drawImage(dimSprite(px), x, y, t + 0.5, t + 0.5);
    }
    // hairlines between squares
    ctx.strokeStyle = alpha(COL.line, 0.7); ctx.lineWidth = 1;
    ctx.beginPath();
    for (c = c0; c <= c1 + 1; c++) { x = Math.round(c * t - ox) + 0.5; ctx.moveTo(x, Math.max(0, r0 * t - oy)); ctx.lineTo(x, Math.min(Hl, (r1 + 1) * t - oy)); }
    for (r = r0; r <= r1 + 1; r++) { y = Math.round(r * t - oy) + 0.5; ctx.moveTo(Math.max(0, c0 * t - ox), y); ctx.lineTo(Math.min(Wl, (c1 + 1) * t - ox), y); }
    ctx.stroke();
    // borders of each kingdom's land: a dashed line in its colour
    ctx.lineWidth = Math.max(1.5, t / 22); ctx.setLineDash([t / 7, t / 10]);
    [0, 1].forEach(function (p) {
      ctx.strokeStyle = COL.pl[p]; ctx.beginPath();
      for (var rr = r0; rr <= r1; rr++) for (var cc = c0; cc <= c1; cc++) {
        var k = rr * n + cc, a = info[k];
        if (!a || a.o !== p) continue;
        var X = cc * t - ox, Y = rr * t - oy, in2 = 2;
        var nb = function (dr, dc) { var r2 = rr + dr, c2 = cc + dc; if (r2 < 0 || c2 < 0 || r2 >= n || c2 >= n) return -2; var b = info[r2 * n + c2] || know(r2 * n + c2); return b ? b.o : -2; };
        if (nb(-1, 0) !== p) { ctx.moveTo(X + in2, Y + in2); ctx.lineTo(X + t - in2, Y + in2); }
        if (nb(1, 0) !== p) { ctx.moveTo(X + in2, Y + t - in2); ctx.lineTo(X + t - in2, Y + t - in2); }
        if (nb(0, -1) !== p) { ctx.moveTo(X + in2, Y + in2); ctx.lineTo(X + in2, Y + t - in2); }
        if (nb(0, 1) !== p) { ctx.moveTo(X + t - in2, Y + in2); ctx.lineTo(X + t - in2, Y + t - in2); }
      }
      ctx.stroke();
    });
    ctx.setLineDash([]);
  }
  function drawMoving(t, px, n, r0, r1, c0, c1, info) {
    var i, x, y, r, c;
    // where the selected unit can go (dots) and what it can attack (dashed rings)
    var u = selUnit(), rch = {}, tg = [];
    if (u && u.p === viewer && st.turn === viewer && screen === 'play') { rch = K.reach(st, u); tg = K.targets(st, u); }
    for (var key in rch) {
      i = +key; var q = K.rc(i, n); x = q[1] * t - view.ox + t / 2; y = q[0] * t - view.oy + t / 2;
      ctx.fillStyle = COL.card; ctx.beginPath(); ctx.arc(x, y, Math.max(5, t * 0.15), 0, 7); ctx.fill();
      ctx.fillStyle = COL.pencil; ctx.beginPath(); ctx.arc(x, y, Math.max(3.5, t * 0.1), 0, 7); ctx.fill();
    }
    // the selected square
    var sAt = sel ? (sel.kind === 'unit' ? (u ? u.at : -1) : sel.at) : -1;
    if (sAt >= 0) ring(sAt, COL.pencil, 3, false);
    if (cur >= 0 && cur !== sAt) ring(cur, COL.fg, 2, true);
    // units in view
    st.units.forEach(function (v) {
      if (viewer >= 0 && !vis[v.at]) return;
      var at = v.at, q2 = K.rc(at, n), X = q2[1] * t - view.ox, Y = q2[0] * t - view.oy;
      if (anim && anim.id === v.id) {
        var k = Math.min(1, (performance.now() - anim.t0) / anim.dur), e = 1 - Math.pow(1 - k, 3), f = K.rc(anim.from, n);
        X = (f[1] + (q2[1] - f[1]) * e) * t - view.ox; Y = (f[0] + (q2[0] - f[0]) * e) * t - view.oy;
      }
      if (X < -t || Y < -t || X > W || Y > H) return;
      drawUnit(v, X, Y, t, px);
    });
    // city marks over any unit standing there
    for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) {
      i = r * n + c;
      if (info[i] && info[i].c && info[i].c.o >= 0) drawPlace(info[i].c, c * t - view.ox, r * t - view.oy, t, px, true);
    }
    tg.forEach(function (at) { ring(at, aim === at ? COL.spot : COL.fg, aim === at ? 3 : 2, aim !== at, true); });
    if (aim >= 0 && u) previewTag(u, aim);
    if (anim) { if (performance.now() - anim.t0 < anim.dur) redraw(); else anim = null; }
    placeMini(sAt);
  }
  // The mini-map sits bottom left. It never covers the selected square or the current player's
  // capital: it takes the first free corner of bottom left, top left, top right (the zoom buttons
  // hold the bottom right). Called after every draw, so it follows turn starts and camera moves.
  function placeMini(at) {
    if (!mini || mini.hidden) return;
    var keep = [], t = T(), m = mini.offsetWidth, g = 6, slack = 4;
    if (at >= 0) keep.push(at);
    if (viewer >= 0) st.cities.forEach(function (c) { if (c.cap && c.owner === viewer) keep.push(c.at); });
    var spots = [{ k: '', x: g, y: H - g - m }, { k: 'top', x: g, y: g }, { k: 'top right', x: W - g - m, y: g }];
    var clear = function (sp) {
      return keep.every(function (i) {
        var q = K.rc(i, st.n), x = q[1] * t - view.ox, y = q[0] * t - view.oy;
        return x + t <= sp.x - slack || x >= sp.x + m + slack || y + t <= sp.y - slack || y >= sp.y + m + slack;
      });
    };
    var pick = spots.filter(clear)[0] || spots[0];
    mini.classList.toggle('top', pick.k.indexOf('top') >= 0);
    mini.classList.toggle('right', pick.k.indexOf('right') >= 0);
  }
  function ring(i, col, w, dashed, round) {
    var t = T(), q = K.rc(i, st.n), x = q[1] * t - view.ox, y = q[0] * t - view.oy;
    ctx.strokeStyle = col; ctx.lineWidth = w;
    if (dashed) ctx.setLineDash([Math.max(3, t / 9), Math.max(2.5, t / 12)]);
    ctx.beginPath();
    if (round) ctx.arc(x + t / 2, y + t * 0.46, t * 0.42, 0, 7);
    else ctx.rect(x + w / 2 + 1, y + w / 2 + 1, t - w - 2, t - w - 2);
    ctx.stroke(); ctx.setLineDash([]);
  }
  // marks = false: the houses (under units); true: flag, crown and level pips (over units).
  function drawPlace(c, x, y, t, px, marks) {
    if (c.o < 0) { if (!marks) ctx.drawImage(sprite('village', px), x, y, t, t); return; }
    if (!marks) {
      ctx.drawImage(sprite(c.l >= 3 ? 'city3' : c.l === 2 ? 'city2' : 'city1', px), x, y, t, t);
      if (c.w) ctx.drawImage(sprite('wall', px), x, y, t, t);
      return;
    }
    // the flag: a disc for Player 1, a pennant (triangle) for Player 2, on an ink pole
    var fx = x + t * 0.84, top = y + t * 0.1, col = COL.pl[c.o];
    ctx.strokeStyle = COL.fg; ctx.lineWidth = Math.max(1.2, t / 36);
    ctx.beginPath(); ctx.moveTo(fx, top); ctx.lineTo(fx, y + t * 0.5); ctx.stroke();
    ctx.fillStyle = col; ctx.strokeStyle = COL.fg; ctx.lineWidth = 1;
    ctx.beginPath();
    if (c.o === 0) ctx.arc(fx - t * 0.12, top + t * 0.1, t * 0.1, 0, 7);
    else { ctx.moveTo(fx, top); ctx.lineTo(fx - t * 0.25, top + t * 0.1); ctx.lineTo(fx, top + t * 0.2); ctx.closePath(); }
    ctx.fill(); ctx.stroke();
    // capital: a small ink crown at top left
    if (c.cap) {
      var cx = x + t * 0.06, cy = y + t * 0.7, s = t * 0.2;
      ctx.fillStyle = COL.fg; ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.8); ctx.lineTo(cx, cy + s * 0.15); ctx.lineTo(cx + s * 0.28, cy + s * 0.45); ctx.lineTo(cx + s * 0.5, cy);
      ctx.lineTo(cx + s * 0.72, cy + s * 0.45); ctx.lineTo(cx + s, cy + s * 0.15); ctx.lineTo(cx + s, cy + s * 0.8); ctx.closePath(); ctx.fill();
    }
    // level pips under the houses: filled squares, a number past 5
    var lv = c.l, pw = Math.max(4, t * 0.1), gap = Math.max(1.5, t * 0.03);
    if (lv <= 5) {
      var wAll = lv * pw + (lv - 1) * gap, sx = x + (t - wAll) / 2, sy = y + t - pw - Math.max(2, t * 0.05);
      for (var k = 0; k < lv; k++) { ctx.fillStyle = COL.fg; ctx.fillRect(sx + k * (pw + gap), sy, pw, pw); }
    } else {
      ctx.font = '700 ' + Math.max(11, t * 0.26) + 'px ' + getComputedStyle(document.body).getPropertyValue('--serif');
      ctx.fillStyle = COL.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(String(lv), x + t / 2, y + t - 1);
    }
  }
  function drawUnit(v, x, y, t, px) {
    var water = K.isWater(st.t[v.at]), done = v.p === st.turn && v.p === viewer && v.moved && v.acted && screen === 'play';
    ctx.globalAlpha = done ? 0.55 : 1;
    ctx.drawImage(sprite('token', px, v.p), x, y, t, t);
    ctx.drawImage(sprite('u.' + (water ? 'boat' : v.type), px, v.p), x, y, t, t);
    // the player's marker, top left of the token: a circle (Player 1) or a triangle (Player 2)
    var mx = x + t * 0.2, my = y + t * 0.16, ms = Math.max(5, t * 0.13);
    ctx.fillStyle = COL.pl[v.p]; ctx.strokeStyle = COL.card; ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (v.p === 0) ctx.arc(mx, my, ms * 0.85, 0, 7);
    else { ctx.moveTo(mx, my - ms); ctx.lineTo(mx + ms, my + ms * 0.75); ctx.lineTo(mx - ms, my + ms * 0.75); ctx.closePath(); }
    ctx.fill(); ctx.stroke();
    // health: a small paper tag, bottom right
    var max = K.UNITS[v.type].hp;
    var fs = Math.max(11, Math.round(t * 0.24)), tw = fs * (v.hp >= 10 ? 1.25 : 0.8) + 4, th = fs + 2;
    var hx = x + t - tw - 1, hy = y + t - th - 1;
    ctx.fillStyle = COL.card; ctx.strokeStyle = v.hp < max ? COL.spot : COL.fg; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.rect(hx + 0.5, hy + 0.5, tw, th); ctx.fill(); ctx.stroke();
    ctx.fillStyle = v.hp < max ? COL.spot : COL.fg;
    ctx.font = '700 ' + fs + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(v.hp), hx + tw / 2 + 0.5, hy + th / 2 + 1);
    ctx.globalAlpha = 1;
  }
  // The damage preview over the aimed enemy: "-4" (what it takes) and "-2" back.
  function previewTag(u, at) {
    var d = K.unitAt(st, at); if (!d) return;
    var f = K.forecast(st, u, d), t = T(), q = K.rc(at, st.n);
    var x = q[1] * t - view.ox + t / 2, y = q[0] * t - view.oy - 4;
    var txt = '\u2212' + f.hit + (f.kills ? ' \u2715' : '') + (f.back ? '  back \u2212' + f.back : '');
    var fs = Math.max(12, Math.min(15, t * 0.3));
    ctx.font = '700 ' + fs + 'px system-ui, sans-serif';
    var w = ctx.measureText(txt).width + 12, h = fs + 8;
    x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x)); y = Math.max(h + 2, y);
    ctx.fillStyle = COL.card; ctx.strokeStyle = COL.spot; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(x - w / 2, y - h, w, h); ctx.fill(); ctx.stroke();
    ctx.fillStyle = COL.spot; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, x, y - h / 2 + 1);
  }

  // ---------- mini-map ----------
  function drawMini() {
    if (!mctx || !st) return;
    var n = st.n, s = 4, w = n * s, d = dpr;
    if (mini.width !== w * d) { mini.width = mini.height = w * d; mini.style.width = mini.style.height = w + 'px'; }
    var mk2 = ver + "|" + viewer + "|" + COL.key + "|" + d;
    if (!miniLayer || miniLayer.key !== mk2) {
      var mc = document.createElement("canvas"); mc.width = mc.height = w * d;
      var g = mc.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0);
      for (var i = 0; i < n * n; i++) {
        var q = K.rc(i, n), kn = know(i);
        g.fillStyle = kn ? COL.mini[st.t[i]] : COL.unseen;
        g.fillRect(q[1] * s, q[0] * s, s, s);
        if (kn && kn.c) {
          g.fillStyle = kn.c.o >= 0 ? COL.pl[kn.c.o] : COL.fg;
          if (kn.c.o === 1) { g.beginPath(); g.moveTo(q[1] * s + s / 2, q[0] * s); g.lineTo(q[1] * s + s, q[0] * s + s); g.lineTo(q[1] * s, q[0] * s + s); g.fill(); }
          else if (kn.c.o === 0) { g.beginPath(); g.arc(q[1] * s + s / 2, q[0] * s + s / 2, s / 2, 0, 7); g.fill(); }
          else g.fillRect(q[1] * s + s / 4, q[0] * s + s / 4, s / 2, s / 2);
        }
      }
      miniLayer = { key: mk2, c: mc };
    }
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.drawImage(miniLayer.c, 0, 0);
    mctx.setTransform(d, 0, 0, d, 0, 0);
    // the part of the map on screen
    var t = T(), k = s / t;
    mctx.strokeStyle = COL.fg; mctx.lineWidth = 1.5;
    mctx.strokeRect(Math.max(0.75, view.ox * k), Math.max(0.75, view.oy * k), Math.min(w - 1.5, W * k), Math.min(w - 1.5, H * k));
  }

  // ---------- input on the map: tap, drag to pan, pinch / wheel to zoom, double tap to centre ----------
  var ptrs = {}, drag = null, pinch = null, lastTap = { t: 0, i: -1 };
  function bindMap() {
    canvas.addEventListener('pointerdown', function (e) {
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: view.z, moved: true };
        frozenPx = Math.max(8, Math.round(T() * dpr / 2) * 2);
        drag = null;
      } else if (ids.length === 1) drag = { x: e.clientX, y: e.clientY, ox: view.ox, oy: view.oy, moved: false };
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!ptrs[e.pointerId]) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (pinch && ids.length >= 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]], r = box.getBoundingClientRect();
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        zoomBy((pinch.z * d / pinch.d) / view.z, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        return;
      }
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 8) drag.moved = true;
      if (drag.moved) { view.ox = drag.ox - dx; view.oy = drag.oy - dy; clampView(); redraw(); drawMini(); }
    });
    var up = function (e) {
      if (!ptrs[e.pointerId]) return;
      delete ptrs[e.pointerId];
      if (pinch) { if (!Object.keys(ptrs).length) { pinch = null; frozenPx = 0; redraw(); } drag = null; return; }
      if (drag && !drag.moved && e.type === 'pointerup') {
        var r = box.getBoundingClientRect(), i = cellAt(e.clientX - r.left, e.clientY - r.top);
        if (i >= 0) {
          var now = Date.now();
          if (now - lastTap.t < 320 && lastTap.i === i) { lastTap.t = 0; centerOn(i, true); }
          else { lastTap = { t: now, i: i }; cur = -1; tap(i); }
        }
      }
      drag = null;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = box.getBoundingClientRect();
      zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    canvas.addEventListener('keydown', function (e) {
      var n = st.n, map = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 };
      if (map[e.key] != null) {
        e.preventDefault();
        if (cur < 0) cur = sel ? (selUnit() ? selUnit().at : sel.at) : K.citiesOf(st, viewer).length ? K.citiesOf(st, viewer)[0].at : 0;
        else {
          var q = K.rc(cur, n), d = map[e.key];
          if ((d === -1 && q[1] === 0) || (d === 1 && q[1] === n - 1) || cur + d < 0 || cur + d >= n * n) return;
          cur += d;
        }
        keepInView(cur); redraw(); say(describe(cur));
      } else if ((e.key === 'Enter' || e.key === ' ') && cur >= 0) { e.preventDefault(); tap(cur); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomBy(1.25); }
      else if (e.key === '-') { e.preventDefault(); zoomBy(0.8); }
    });
    mini.addEventListener('click', function (e) {
      var r = mini.getBoundingClientRect(), s = r.width / st.n;
      var c = Math.floor((e.clientX - r.left) / s), rr = Math.floor((e.clientY - r.top) / s);
      if (c >= 0 && rr >= 0 && c < st.n && rr < st.n) centerOn(rr * st.n + c, true);
    });
    $('zin').addEventListener('click', function () { zoomBy(1.25); });
    $('zout').addEventListener('click', function () { zoomBy(0.8); });
  }
  function keepInView(i) {
    var t = T(), q = K.rc(i, st.n), x = q[1] * t - view.ox, y = q[0] * t - view.oy;
    if (x < 0 || y < 0 || x + t > W || y + t > H) centerOn(i, false);
  }

  // ---------- selection and taps ----------
  function selUnit() { return sel && sel.kind === 'unit' ? K.unitById(st, sel.id) : null; }
  function mine() { return screen === 'play' && st.turn === viewer && st.phase === 'play'; }
  function tap(i) {
    if (screen !== 'play') return;
    note = '';
    var kn = know(i);
    if (!kn) { sel = { kind: 'tile', at: i }; aim = -1; after(); return; }
    var u = selUnit();
    if (mine() && !st.pending.length && u && u.p === viewer) {
      if (K.reach(st, u)[i]) { doMove(u, i); return; }
      if (K.targets(st, u).indexOf(i) >= 0) {
        if (aim === i) { doAttack(u, i); return; }
        aim = i; after(); return;
      }
    }
    aim = -1;
    var here = vis[i] ? K.unitAt(st, i) : null;
    if (here && !(u && u.id === here.id)) sel = { kind: 'unit', id: here.id };
    else if (here && u && u.id === here.id && (kn.c || kn.r)) sel = { kind: 'tile', at: i };     // a second tap shows the city or resource under it
    else if (sel && sel.kind === 'tile' && sel.at === i && !kn.c && !kn.r) sel = null;
    else sel = { kind: 'tile', at: i };
    after();
  }
  function after() { ver++; redraw(); renderPanel(); renderHud(); drawMini(); }

  // ---------- actions ----------
  function doMove(u, to) {
    var snap = JSON.stringify(st), from = u.at;
    var r = K.move(st, u.id, to);
    if (!r.ok) return;
    undoSnap = r.revealed ? null : { s: snap, id: u.id };
    if (moving()) anim = { id: u.id, from: from, to: to, t0: performance.now(), dur: 180 };
    refreshVis();
    aim = -1;
    if (!K.targets(st, u).length && !K.canCapture(st, u)) note = '';
    save(); after();
  }
  function doAttack(u, at) {
    var d = K.unitAt(st, at), name = d ? K.stats(st, d).name : '', r = K.attack(st, u.id, at);
    if (!r.ok) return;
    undoSnap = null; aim = -1;
    note = r.killed ? 'Defeated ' + P(1 - viewer) + '\u2019s ' + name + ' at ' + nm(at) + '.'
      : 'Hit ' + name + ' at ' + nm(at) + ': \u2212' + r.hit + (r.back ? '. It struck back: \u2212' + r.back : '') + '.' + (r.died ? ' Your unit was lost.' : '');
    noteCls = 'hit';
    if (r.died) sel = null;
    refreshVis(); save(); after();
    if (fxOn()) {
      var pt = point(at);
      FX.burst(pt, r.killed ? 16 : 10, r.killed ? 1 : 0.7);
      FX.badge(anchorAt(at), '\u2212' + r.hit, { place: 'over', ms: 900 });
      FX.vibrate(r.killed ? 25 : 12);
    }
  }
  function doCapture() {
    var u = selUnit(); if (!u) return;
    var at = u.at, r = K.capture(st, u.id);
    if (!r.ok) return;
    undoSnap = null;
    note = r.village ? r.city.name + ' is your city now.' : 'You took ' + r.city.name + (r.city.cap ? ', ' + P(r.from) + '\u2019s capital!' : '.');
    noteCls = 'good';
    sel = { kind: 'tile', at: at };
    refreshVis(); save();
    if (st.phase === 'over') { finish(); showOver(true); return; }
    after();
    if (fxOn()) { FX.burst(point(at), 18, 1); FX.badge(anchorAt(at), r.village ? 'New city' : 'Captured', { place: 'over', ms: 1100 }); FX.vibrate(20); }
  }
  function doHarvest(i) {
    var name = K.RES[st.res[i]].name, r = K.harvest(st, i);
    if (!r.ok) return;
    undoSnap = null;
    note = name + ' gathered: ' + r.city.name + ' grows.'; noteCls = 'good';
    refreshVis(); save(); after();
    if (fxOn()) {
      FX.burst(point(i), 8, 0.5);
      if (r.levelUp) { FX.badge(anchorAt(r.city.at), 'Level ' + r.city.level, { place: 'over', ms: 1200 }); FX.vibrate(15); }
    }
    if (r.levelUp && fxOn()) FX.pop($('panel'), 0.03);
  }
  function doReward(id) {
    var r = K.reward(st, id);
    if (!r.ok) return;
    note = r.city.name + ': ' + (id === 'stars' ? '+1 coin a turn.' : id === 'wall' ? 'a city wall.' : 'a free Spear.'); noteCls = 'good';
    refreshVis(); save(); after();
  }
  function doTrain(type) {
    var at = sel && sel.kind === 'tile' ? sel.at : -1, r = K.train(st, at, type);
    if (!r.ok) return;
    undoSnap = null;
    note = K.UNITS[type].name + ' trained in ' + K.cityAt(st, at).name + '. It can move next turn.'; noteCls = 'good';
    refreshVis(); save(); after();
    if (fxOn()) FX.burst(point(at), 8, 0.5);
  }
  function doResearch(id) {
    var r = K.research(st, id);
    if (!r.ok) return;
    undoSnap = null;
    save(); renderTechs(); renderHud();
    var card = stage.querySelector('[data-tech="' + id + '"]');
    if (card && fxOn()) { FX.pop(card, 0.06); FX.glow(card); FX.badge(card, 'Learned', { place: 'over', ms: 900 }); }
    say(K.tech(id).name + ' learned.');
  }
  function doUndo() {
    if (!undoSnap) return;
    var g = K.restore(JSON.parse(undoSnap.s));
    if (!g) return;
    st = g; sel = { kind: 'unit', id: undoSnap.id }; undoSnap = null; aim = -1; anim = null;
    note = 'Move taken back.'; noteCls = '';
    refreshVis(); save(); after();
  }
  function nextUnit() {
    var list = K.unitsOf(st, viewer).filter(function (v) { return !v.moved && !v.acted; });
    if (!list.length) { note = 'Every unit has moved.'; noteCls = ''; renderPanel(); return; }
    var u = selUnit(), k = u ? list.map(function (v) { return v.id; }).indexOf(u.id) : -1, nx = list[(k + 1) % list.length];
    sel = { kind: 'unit', id: nx.id }; aim = -1;
    keepInView(nx.at); after();
  }
  function endTurn() {
    if (st.pending.length) { note = 'Pick a reward for ' + K.cityAt(st, st.pending[0]).name + ' first.'; noteCls = 'bad'; renderPanel(); return; }
    var p = viewer, round = st.round, r = K.endTurn(st);
    if (!r.ok) return;
    undoSnap = null; sel = null; aim = -1; cur = -1;
    if (r.over) { finish(); save(); showOver(true); return; }
    save();
    showCover(st.turn, 'pass', P(p) + ' ended turn ' + round + '.');
  }
  function refreshVis() { ver++; vis = viewer >= 0 ? K.visible(st, viewer) : null; }

  // ---------- the panel under the map ----------
  function say(t) { var l = $('live'); if (l) l.textContent = t; }
  function describe(i) {
    var kn = know(i), t = nm(i) + ': ';
    if (!kn) return t + 'not explored.';
    t += K.TERRAIN[st.t[i]];
    if (kn.c) t += ', ' + (kn.c.o < 0 ? 'a village' : P(kn.c.o) + '\u2019s city, level ' + kn.c.l);
    if (kn.r) t += ', ' + K.RES[kn.r].name.toLowerCase();
    var u = vis && vis[i] ? K.unitAt(st, i) : viewer < 0 ? K.unitAt(st, i) : null;
    if (u) t += ', ' + P(u.p) + '\u2019s ' + K.stats(st, u).name + ' (' + u.hp + ' health)';
    return t + (kn.live ? '.' : ' (last seen).');
  }
  function btn(act, label, opts) {
    opts = opts || {};
    return '<button class="btn' + (opts.primary ? ' primary' : '') + (opts.cls ? ' ' + opts.cls : '') + '" type="button" data-act="' + act + '"' +
      (opts.v != null ? ' data-v="' + opts.v + '"' : '') + (opts.off ? ' disabled' : '') + (opts.title ? ' title="' + esc(opts.title) + '"' : '') + '>' + label + '</button>';
  }
  function statLine(s) { return 'Attack ' + s.atk + ' \u00b7 Defence ' + s.def + ' \u00b7 Move ' + s.move + ' \u00b7 Range ' + s.range; }
  function renderPanel() {
    var el = $('panel'); if (!el) return;
    var h = '', i, u = selUnit(), my = mine();
    if (my && st.pending.length) {
      var c = K.cityAt(st, st.pending[0]), rw = K.rewards(st);
      var lab = { stars: ['+1 coin a turn', 'Income ' + (c.level + 1 + c.bonus + (c.cap ? 1 : 0)) + ' \u2192 ' + (c.level + 2 + c.bonus + (c.cap ? 1 : 0))],
        unit: ['Free Spear', 'It does not count against the city\u2019s units.'], wall: ['City wall', 'Defence \u00d72.5 here instead of \u00d71.5.'] };
      h = '<div class="pn-head">' + mk(viewer) + '<b>' + esc(c.name) + ' is level ' + c.level + '</b></div><p class="pn-sub">Pick a reward.</p><div class="rewards">' +
        rw.map(function (r) { return '<button class="btn reward" type="button" data-act="reward" data-v="' + r.id + '"' + (r.ok ? '' : ' disabled') + '><b>' + lab[r.id][0] + '</b><span>' + (r.ok ? lab[r.id][1] : r.id === 'wall' ? 'Already built.' : 'No free square.') + '</span></button>'; }).join('') + '</div>';
    } else if (u) {
      var s = K.stats(st, u), own = u.p === viewer, f = aim >= 0 ? K.unitAt(st, aim) : null;
      h = '<div class="pn-head">' + mk(u.p) + '<b>' + (own ? 'Your ' : P(u.p) + '\u2019s ') + s.name + (s.boat ? ' (' + K.UNITS[u.type].name + ')' : '') + '</b>' +
        '<span class="hp">' + u.hp + ' / ' + s.hp + ' health</span></div><p class="pn-sub">' + statLine(s) + '</p>';
      if (own && my) {
        if (f) {
          var fc = K.forecast(st, u, f), fs = K.stats(st, f);
          h += '<p class="pn-fight">Attack ' + P(f.p) + '\u2019s ' + fs.name + ' at ' + nm(aim) + ': it takes <b>\u2212' + fc.hit + '</b> (' + (fc.kills ? 'defeated' : (f.hp - fc.hit) + ' left') + ')' +
            (fc.kills ? '.' : fc.back ? ', yours takes <b>\u2212' + fc.back + '</b> back (' + (fc.dies ? 'lost' : (u.hp - fc.back) + ' left') + ').' : ', no strike back.') + '</p>' +
            '<div class="pn-acts">' + btn('attack', 'Attack', { primary: true }) + btn('cancel', 'Cancel') + '</div>';
        } else {
          var rn = Object.keys(K.reach(st, u)).length, tn = K.targets(st, u).length, capOk = K.canCapture(st, u);
          var state = u.moved && u.acted ? 'Done this turn.' : u.moved ? 'Moved. ' + (tn ? 'It can still attack: tap a ring.' : 'Nothing in reach to attack.') :
            (rn ? 'Tap a dot to move.' : 'No square to move to.') + (tn ? ' Tap a ring to attack.' : '');
          h += '<p class="pn-note">' + state + '</p>';
          var acts = '';
          if (capOk) acts += btn('capture', K.cityAt(st, u.at).owner < 0 ? 'Capture village' : 'Capture city', { primary: true });
          else if (K.cityAt(st, u.at) && K.cityAt(st, u.at).owner !== viewer && !K.isWater(st.t[u.at])) h += '<p class="pn-note">Capture here on your next turn, if this unit stays.</p>';
          if (acts) h += '<div class="pn-acts">' + acts + '</div>';
        }
      }
    } else if (sel && sel.kind === 'tile') {
      i = sel.at;
      var kn = know(i);
      if (!kn) h = '<p class="pn-note">Not explored yet. Send a unit to see it.</p>';
      else {
        h = '<div class="pn-head"><b>' + esc(placeTitle(i, kn)) + '</b><span class="hp">' + nm(i) + (kn.live ? '' : ', last seen') + '</span></div>';
        var city = kn.c && kn.live ? K.cityAt(st, i) : null;
        if (city && city.owner === viewer) h += cityPanel(city, my);
        else if (kn.c && kn.c.o >= 0) h += '<p class="pn-sub">Level ' + kn.c.l + (kn.c.w ? ', walled' : '') + '. Move a unit onto it when it is empty, then Capture next turn.</p>';
        else if (kn.c) h += '<p class="pn-sub">A village. Move a unit onto it, then Capture next turn to make it your city.</p>';
        if (kn.r) h += resPanel(i, kn, my);
        else if (!kn.c) h += '<p class="pn-sub">' + terrainLine(st.t[i]) + '</p>';
      }
    } else {
      var ready = K.unitsOf(st, viewer).filter(function (v) { return !v.moved && !v.acted; }).length;
      h = '<p class="pn-note">' + (my ? 'Tap a unit, a city or a resource. ' + (ready ? ready + (ready === 1 ? ' unit is' : ' units are') + ' ready.' : 'All units have moved.') : '') + '</p>';
    }
    if (note) h = '<p class="msg ' + noteCls + '">' + esc(note) + '</p>' + h;
    el.innerHTML = h;
    var ub = $('undo'); if (ub) ub.disabled = !undoSnap || !my;
    var eb = $('end'); if (eb) eb.disabled = !my;
    var nb = $('next'); if (nb) nb.disabled = !my;
    var tb = $('techs-btn'); if (tb) tb.disabled = !my;
  }
  function placeTitle(i, kn) {
    if (kn.c) {
      var c = K.cityAt(st, i);
      if (kn.c.o < 0) return 'Village' + (c ? ' of ' + c.name : '');
      return (c ? c.name : 'City') + (kn.c.cap ? ', capital' : '') + (kn.c.o === viewer ? '' : ' (' + P(kn.c.o) + ')');
    }
    return K.TERRAIN[st.t[i]];
  }
  function terrainLine(t) {
    return { f: 'Open field: moves cost 1.', w: 'Forest: stops a move; defence \u00d71.5.', m: 'Mountain: needs Climbing; stops a move; defence \u00d71.5; sees 1 square further.',
      s: 'Shallow water: needs Sailing (units go as Rafts).', o: 'Ocean: needs Navigation, from the water.' }[t];
  }
  function cityPanel(c, my) {
    var need = K.need(c.level), units = K.homed(st, c), capN = K.cap(c), inc = c.level + 1 + c.bonus + (c.cap ? 1 : 0);
    var h = '<div class="grow" role="img" aria-label="Population ' + c.pop + ' of ' + need + '"><span class="lv">Level ' + c.level + '</span><span class="gbar">' +
      Array.apply(null, Array(need)).map(function (_, k) { return '<i' + (k < c.pop ? ' class="on"' : '') + '></i>'; }).join('') + '</span><span class="muted">' + c.pop + ' of ' + need + ' to grow</span></div>' +
      '<p class="pn-sub">' + STAR + ' +' + inc + ' a turn \u00b7 Units ' + units + ' of ' + capN + (c.wall ? ' \u00b7 Walled' : '') + '</p>';
    if (!my) return h;
    var busy = K.unitAt(st, c.at);
    h += '<div class="train">' + K.UNIT_ORDER.map(function (id) {
      var d = K.UNITS[id], ok = K.canTrain(st, c.at, id), why = '';
      if (!ok) why = !K.has(st, viewer, d.tech) ? 'Needs ' + K.tech(d.tech).name : busy ? 'City square taken' : units >= capN ? 'City is full' : 'Need ' + stars(d.cost);
      return '<button class="btn tr" type="button" data-act="train" data-v="' + id + '"' + (ok ? '' : ' disabled') + '><b>' + d.name + '</b><span>' + (ok ? STAR + ' ' + d.cost : esc(why)) + '</span></button>';
    }).join('') + '</div>';
    return h;
  }
  function resPanel(i, kn, my) {
    var r = K.RES[kn.r], own = kn.o === viewer, c = own ? st.cities[st.terr[i]] : null;
    var h = '<p class="pn-sub"><b>' + r.name + '</b>: +' + r.pop + ' population' + (c ? ' for ' + esc(c.name) : '') + ', costs ' + stars(r.cost) + (r.tech ? ', needs ' + K.tech(r.tech).name : '') + '.</p>';
    if (!my) return h;
    var why = !own ? 'Only on your own land (next to your cities).' : !kn.live ? '' : !K.has(st, viewer, r.tech) ? 'Learn ' + K.tech(r.tech).name + ' first.' : st.players[viewer].stars < r.cost ? 'Not enough coins.' : '';
    h += '<div class="pn-acts">' + btn('harvest', (kn.r === 'ore' ? 'Dig' : kn.r === 'fish' ? 'Catch' : kn.r === 'animals' ? 'Hunt' : 'Gather') + ' ' + STAR + ' ' + r.cost, { primary: !why, off: !!why, v: i }) + '</div>';
    if (why) h += '<p class="pn-note">' + why + '</p>';
    return h;
  }
  function renderHud() {
    var el = $('hud'); if (!el || !st) return;
    var pl = st.players[viewer >= 0 ? viewer : 0];
    el.innerHTML = (viewer >= 0 ? '<span class="h-stars" title="Your coins">' + STAR + '<b>' + pl.stars + '</b><span class="muted">+' + K.income(st, viewer) + '</span></span>' : '') +
      '<span class="h-turn">Turn <b>' + st.round + '</b>' + (st.limit ? ' of ' + st.limit : '') + '</span>' +
      '<span class="h-score" title="Score">' + [0, 1].map(function (p) { return '<span class="sc p' + p + '">' + mk(p) + '<b>' + K.score(st, p) + '</b></span>'; }).join('') + '</span>';
  }

  // ---------- the tech panel (over the map) ----------
  function openTechs() {
    var sh = $('techs'); if (!sh) return;
    sh.hidden = false; renderTechs();
    var c = sh.querySelector('.th-close'); if (c) c.focus({ preventScroll: true });
  }
  function closeTechs() { var sh = $('techs'); if (sh && !sh.hidden) { sh.hidden = true; $('techs-btn').focus({ preventScroll: true }); } }
  function renderTechs() {
    var sh = $('techs'); if (!sh || sh.hidden) return;
    var pl = st.players[viewer];
    sh.innerHTML = '<div class="th-head"><h2>Techs</h2><span class="h-stars">' + STAR + '<b>' + pl.stars + '</b></span>' +
      '<button class="btn th-close" type="button" data-act="close-techs" aria-label="Close techs">' + ic('close') + '</button></div>' +
      '<p class="th-sub">Cost grows with your cities (' + K.citiesOf(st, viewer).length + ' now).</p><div class="tree">' +
      K.BRANCHES.map(function (b) {
        return '<section class="branch"><h3>' + b.name + '</h3>' + K.TECHS.filter(function (t) { return t.branch === b.id; }).map(function (t) {
          var got = K.has(st, viewer, t.id), open = !t.needs || K.has(st, viewer, t.needs), cost = K.techCost(st, viewer, t.id), ok = K.canResearch(st, t.id);
          var cls = got ? 'got' : open ? (ok ? 'can' : 'poor') : 'locked';
          return '<button class="tech t' + t.tier + ' ' + cls + '" type="button" data-act="research" data-v="' + t.id + '" data-tech="' + t.id + '"' + (ok ? '' : ' aria-disabled="true"') + '>' +
            '<b>' + t.name.replace('Shieldcraft', 'Shield\u00adcraft').replace('Navigation', 'Navi\u00adgation') + '</b><span class="tg">' + t.gives + '</span><span class="tc">' +
            (got ? ic('tick', 2.5) + 'Learned' : open ? STAR + ' ' + cost : ic('lock') + 'After ' + K.tech(t.needs).name) + '</span></button>';
        }).join('') + '</section>';
      }).join('') + '</div>';
  }

  // ---------- screens ----------
  function setBand(p, text) {
    band.hidden = false;
    band.className = 'band p' + (p < 0 ? 'n' : p);
    bandText.innerHTML = (p >= 0 ? mk(p) : '') + '<span>' + esc(text) + '</span>';
    pauseBtn.hidden = screen !== 'play';
  }
  function radio(name, val, on, title, line) {
    return '<label class="opt"><input type="radio" name="' + name + '" value="' + val + '" id="' + name.charAt(0) + '-' + val + '"' +
      (on ? ' checked' : '') + '><span class="opt-t"><b>' + title + '</b><span>' + line + '</span></span></label>';
  }
  function showNew() {
    screen = 'new';
    var c = readSet();
    setBand(-1, 'New game');
    pauseBtn.hidden = true;
    stage.innerHTML = '<div class="chooser" id="chooser">' +
      '<fieldset class="opts"><legend>Map</legend>' +
        radio('size', 'small', c.size === 'small', 'Small, 11 \u00d7 11', '6 to 8 villages. About 20 minutes.') +
        radio('size', 'medium', c.size === 'medium', 'Medium, 14 \u00d7 14', '9 to 12 villages. More to explore.') +
      '</fieldset>' +
      '<fieldset class="opts"><legend>Turn limit</legend>' +
        radio('limit', '20', c.limit === 20, '20 turns', 'Then the higher score wins.') +
        radio('limit', '30', c.limit === 30, '30 turns', 'Then the higher score wins.') +
        radio('limit', '50', c.limit === 50, '50 turns', 'Then the higher score wins.') +
        radio('limit', '0', c.limit === 0, 'No limit', 'Play until a capital falls.') +
      '</fieldset>' +
      '<label class="codein"><span>Map code <span class="muted">(empty = a new random map)</span></span>' +
        '<input id="code" class="btn" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="Y11-01234"></label>' +
      '<p class="msg bad" id="code-msg" hidden></p>' +
      '<button id="start" class="btn primary ready" type="button">Start: Player 1 goes first</button></div>' + record();
    $('chooser').addEventListener('change', function () { saveSet(pick()); });
    $('start').addEventListener('click', start);
    $('code').addEventListener('keydown', function (e) { if (e.key === 'Enter') start(); });
  }
  function pick() {
    var f = $('chooser');
    return K.config({ size: f.querySelector('input[name=size]:checked').value, limit: +f.querySelector('input[name=limit]:checked').value });
  }
  function start() {
    var cfg = pick(), raw = $('code').value.trim(), seed = null;
    if (raw) {
      var pc = K.parseCode(raw);
      if (!pc) { var m = $('code-msg'); m.hidden = false; m.textContent = 'A map code looks like Y11-01234 (Small) or Y14-01234 (Medium).'; return; }
      cfg.size = pc.n === 14 ? 'medium' : 'small'; seed = pc.seed;
    }
    saveSet(cfg);
    st = K.create(cfg, seed); rec = false; sel = null; aim = -1; undoSnap = null; note = ''; view.z = 1;
    save();
    startTurn(0, true);
  }
  // The play screen for player p.
  function startTurn(p, fresh, pass) {
    screen = 'play'; viewer = p; sel = null; aim = -1; cur = -1;
    refreshVis();
    setBand(p, P(p) + '\u2019s turn');
    stage.innerHTML = '<div class="hud" id="hud"></div>' +
      '<div class="mapbox" id="mapbox"><canvas id="map" class="map" tabindex="0" role="application" aria-roledescription="map" ' +
        'aria-label="Map. Arrow keys move a cursor, Enter selects, plus and minus zoom."></canvas>' +
        '<canvas id="mini" class="mini" aria-label="Mini-map: tap to jump there" role="button"></canvas>' +
        '<div class="zoom"><button class="btn" id="zin" type="button" aria-label="Zoom in">' + ic('plus') + '</button>' +
        '<button class="btn" id="zout" type="button" aria-label="Zoom out">' + ic('minus') + '</button></div>' +
        '<span class="fx-spot" id="fx-spot" aria-hidden="true"></span>' +
        '<div class="techs" id="techs" hidden role="region" aria-label="Techs"></div></div>' +
      '<div class="actbar">' + btn('techs', ic('techs') + ' Techs', { cls: 'ab', v: null }).replace('data-act="techs"', 'data-act="techs" id="techs-btn"') +
        btn('undo', ic('undo') + ' Undo', { cls: 'ab' }).replace('data-act="undo"', 'data-act="undo" id="undo"') +
        btn('next', ic('next') + ' Next', { cls: 'ab', title: 'Next unit that can move' }).replace('data-act="next"', 'data-act="next" id="next"') +
        btn('end', 'End turn ' + ic('end'), { cls: 'ab end', primary: true }).replace('data-act="end"', 'data-act="end" id="end"') + '</div>' +
      '<div class="panel" id="panel" aria-live="polite"></div><p class="sr" id="live" aria-live="polite"></p>' +
      '<div class="lower">' + btn('resign', 'Resign', {}) + btn('new', 'New game', {}) + '<span class="code muted">Map ' + esc(st.code) + '</span></div>';
    box = $('mapbox'); canvas = $('map'); ctx = canvas.getContext('2d'); mini = $('mini'); mctx = mini.getContext('2d'); fxSpot = $('fx-spot');
    bindMap();
    // Any change to the map box size (rotation, a font load, the page growing) redraws it.
    if (window.ResizeObserver) new ResizeObserver(function () { if (box && (Math.round(box.getBoundingClientRect().width) !== W || Math.round(box.getBoundingClientRect().height) !== H)) size(); }).observe(box);
    COL = colors(); sprites = {};
    size();
    // Start where the action is: the first unit that can move, else the capital.
    var home = K.unitsOf(st, p).filter(function (v) { return !v.moved && !v.acted; })[0] ||
      K.citiesOf(st, p).filter(function (c) { return c.cap; })[0] || K.citiesOf(st, p)[0] || K.unitsOf(st, p)[0];
    if (home) centerOn(home.at, false);
    zoomButtons();
    // What happened to you while you were away, and your coins.
    var log = (st.log[p] || []).slice();
    K.clearLog(st, p);
    var inc = pass && st.round > 1 ? K.income(st, p) : 0;
    note = (fresh ? 'A new map. ' : '') + (inc ? '+' + stars(inc) + ' this turn. ' : '') + log.join(' ');
    noteCls = log.length ? 'bad' : '';
    save();
    renderHud(); renderPanel();
  }
  stage.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    var a = b.dataset.act, v = b.dataset.v;
    if (a === 'research') { if (b.getAttribute('aria-disabled') === 'true') { var t = K.tech(v); say(K.has(st, viewer, v) ? t.name + ' is learned.' : 'Not yet: ' + t.name + ' costs ' + stars(K.techCost(st, viewer, v)) + '.'); return; } doResearch(v); return; }
    if (a === 'close-techs') { closeTechs(); return; }
    if (a === 'techs') { var sh = $('techs'); if (sh.hidden) openTechs(); else closeTechs(); return; }
    if (a === 'undo') doUndo();
    else if (a === 'next') nextUnit();
    else if (a === 'end') endTurn();
    else if (a === 'attack') { var u = selUnit(); if (u && aim >= 0) doAttack(u, aim); }
    else if (a === 'cancel') { aim = -1; after(); }
    else if (a === 'capture') doCapture();
    else if (a === 'harvest') doHarvest(+v);
    else if (a === 'reward') doReward(v);
    else if (a === 'train') doTrain(v);
    else if (a === 'resign') onResign();
    else if (a === 'new' || a === 'new2') onNew();
    else if (a === 'rematch') { st = null; showNew(); }
  });
  window.addEventListener('resize', function () { if (screen === 'play' || screen === 'over') size(); });

  function onResign() {
    if (!window.confirm(P(viewer) + ': resign this game? ' + P(1 - viewer) + ' wins.')) return;
    K.resign(st, viewer); finish(); save(); showOver(true);
  }
  function onNew() {
    if (st && st.phase === 'play' && !window.confirm('Start a new game? This game will be lost.')) return;
    if (st && st.phase === 'play') { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
    st = null; showNew();
  }

  // ---------- the end ----------
  function finish() {
    if (rec || st.phase !== 'over') return;
    rec = true; st.recorded = true;
    var w = st.winner, empire = w >= 0 ? st.best[w] : Math.max(st.best[0], st.best[1]);
    var r = { result: 'end', level: st.cfg.size, score: empire,
      extra: { p1: w === 0 ? 1 : 0, p2: w === 1 ? 1 : 0, draws: w < 0 ? 1 : 0, turns: st.round, capital: st.reason === 'capital' ? 1 : 0 } };
    if (window.Stats) Stats.record('kingdoms', r);
    save();
  }
  function showOver(fresh) {
    screen = 'over'; viewer = -1; sel = null; aim = -1; vis = null;
    var w = st.winner, a = K.score(st, 0), b = K.score(st, 1);
    var why = st.reason === 'capital' ? 'Took ' + P(1 - w) + '\u2019s capital on turn ' + st.round + '.'
      : st.reason === 'cities' ? 'Took all of ' + P(1 - w) + '\u2019s cities on turn ' + st.round + '.'
      : st.reason === 'resign' ? P(1 - w) + ' resigned on turn ' + st.round + '.'
      : 'Score after ' + st.round + ' turns: ' + a + ' to ' + b + '.';
    band.hidden = false; band.className = 'band p' + (w < 0 ? 'n' : w);
    bandText.innerHTML = (w >= 0 ? mk(w) : '') + '<span>' + (w < 0 ? 'A draw' : P(w) + ' wins') + '</span>';
    pauseBtn.hidden = true;
    stage.innerHTML = '<div class="win p' + (w < 0 ? 'n' : w) + '" id="win">' + (w >= 0 ? mk(w, 'mk-big') : '') + '<h2>' + (w < 0 ? 'A draw' : P(w) + ' wins') + '</h2><p>' + esc(why) + '</p></div>' +
      '<table class="scores"><thead><tr><th></th><th>Cities</th><th>Techs</th><th>Units</th><th>Score</th></tr></thead><tbody>' +
      [0, 1].map(function (p) { return '<tr><th>' + mk(p) + P(p) + '</th><td>' + K.citiesOf(st, p).length + '</td><td>' + st.players[p].techs.length + '</td><td>' + K.unitsOf(st, p).length + '</td><td><b>' + K.score(st, p) + '</b></td></tr>'; }).join('') +
      '</tbody></table>' +
      '<p class="cap-line">The whole map, no fog:</p>' +
      '<div class="mapbox over" id="mapbox"><canvas id="map" class="map" aria-label="The whole map"></canvas><canvas id="mini" class="mini" hidden></canvas><span class="fx-spot" id="fx-spot"></span></div>' +
      '<div class="act"><button class="btn primary" type="button" data-act="rematch" id="again">New game</button><span class="code muted">Map ' + esc(st.code) + '</span></div>' + record();
    box = $('mapbox'); canvas = $('map'); ctx = canvas.getContext('2d'); mini = $('mini'); mctx = null; fxSpot = $('fx-spot');
    COL = colors(); sprites = {};
    view.z = 0.01; size();
    if (fresh && window.FX) { FX.confetti(); FX.vibrate(30); var m0 = $('win').querySelector('.mk'); if (m0) FX.pop(m0, 0.2); }
    $('again').focus({ preventScroll: true });
  }
  function record() {
    if (!window.Stats) return '';
    var s = Stats.summary('kingdoms'), sm = s.sums || {}, best = null;
    for (var k in s.best) if (s.best[k].score != null && (best == null || s.best[k].score > best)) best = s.best[k].score;
    return '<dl class="record"><div><dt>Games</dt><dd>' + s.played + '</dd></div>' +
      '<div><dt>' + mk(0) + 'Player 1 wins</dt><dd>' + (sm.p1 || 0) + '</dd></div>' +
      '<div><dt>' + mk(1) + 'Player 2 wins</dt><dd>' + (sm.p2 || 0) + '</dd></div>' +
      '<div><dt>Average turns</dt><dd>' + (s.played ? Math.round((sm.turns || 0) / s.played) : '\u2013') + '</dd></div>' +
      '<div><dt>Biggest empire, cities</dt><dd>' + (best == null ? '\u2013' : best) + '</dd></div></dl>';
  }

  // ---------- cover ----------
  function showCover(p, kind, text) {
    screen = 'cover';
    cv = { p: p, kind: kind };
    closeTechsQuiet();
    stage.innerHTML = '';                       // no map in the page while covered
    box = canvas = ctx = mini = mctx = fxSpot = null; vis = null;
    if (window.FX) document.querySelectorAll('.fx-badge').forEach(function (b) { b.remove(); });
    cover.className = 'cover p' + p;
    cover.dataset.p = String(p);
    cover.querySelector('.mk-big').outerHTML = mk(p, 'mk-big');
    $('cv-title').textContent = kind === 'pause' ? 'Paused' : 'Pass the phone to ' + P(p);
    $('cv-text').textContent = (text ? text + ' ' : '') + P(p) + '\u2019s turn ' + st.round + '. The map is hidden.';
    rvLabel.textContent = 'I\u2019m ' + P(p) + ', show my map';
    revealBtn.classList.remove('armed', 'holding');
    $('cv-hint').textContent = 'Press and hold, or tap twice.';
    document.body.classList.add('covered');
    cover.hidden = false;
    shown = true;
    save();
    revealBtn.focus({ preventScroll: true });
  }
  function closeTechsQuiet() { var sh = $('techs'); if (sh) sh.hidden = true; }
  function hideCover() { cover.hidden = true; document.body.classList.remove('covered'); shown = false; cv = null; }
  function reveal() {
    if (!cv) return;
    var p = cv.p, wasPass = cv.kind === 'pass';
    hideCover();
    if (st.phase === 'over') { showOver(false); return; }
    var keep = !wasPass && p === viewer ? { z: view.z, ox: view.ox, oy: view.oy } : null;
    startTurn(p, false, wasPass);
    if (keep) { view.z = keep.z; view.ox = keep.ox; view.oy = keep.oy; clampView(); redraw(); drawMini(); zoomButtons(); }
    window.scrollTo(0, 0);
  }
  var holdT = 0, armT = 0;
  revealBtn.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    revealBtn.classList.add('holding');
    clearTimeout(holdT);
    holdT = setTimeout(function () { revealBtn.classList.remove('holding'); reveal(); }, HOLD_MS);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) {
    revealBtn.addEventListener(t, function () { clearTimeout(holdT); revealBtn.classList.remove('holding'); });
  });
  revealBtn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  revealBtn.addEventListener('click', function () {
    if (!shown) return;
    if (revealBtn.classList.contains('armed')) { clearTimeout(armT); reveal(); return; }
    revealBtn.classList.add('armed');
    $('cv-hint').textContent = 'Tap again to show ' + P(cv.p) + '\u2019s map.';
    clearTimeout(armT);
    armT = setTimeout(function () { revealBtn.classList.remove('armed'); if (shown) $('cv-hint').textContent = 'Press and hold, or tap twice.'; }, 2500);
  });

  // ---------- pause and privacy ----------
  function pause() { if (screen === 'play') showCover(viewer, 'pause'); }
  pauseBtn.addEventListener('click', pause);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || screen !== 'play') return;
    var inField = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (inField) return;
    if (e.key === 'Escape') {
      if (document.activeElement && document.activeElement.closest('details[open]')) return;
      var sh = $('techs');
      if (sh && !sh.hidden) { e.preventDefault(); closeTechs(); return; }
      if (sel || aim >= 0) { e.preventDefault(); sel = null; aim = -1; after(); return; }
      e.preventDefault(); pause(); return;
    }
    if (e.key === 'p' || e.key === 'P') { e.preventDefault(); pause(); }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
  window.addEventListener('pagehide', function () { pause(); save(); });
  document.addEventListener('og:exit', function () { pause(); save(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) pause(); });

  // For the browser tests: where a square is on the screen (after scrolling it into view).
  window.TKView = {
    point: function (i) {
      if (!box) return null;
      keepInView(i); draw();
      var p = point(i);
      if (document.elementFromPoint(p.x, p.y) !== canvas) { centerOn(i, false); draw(); p = point(i); }
      return p;
    },
    center: function (i) { if (!box) return null; centerOn(i, false); draw(); return point(i); },
    view: function () { return { z: view.z, ox: view.ox, oy: view.oy, T: T(), W: W, H: H }; },
    // ms per frame for n frames of panning (draw + mini-map), for the performance check
    bench: function (n) {
      if (!box) return null;
      var t0 = performance.now();
      for (var k = 0; k < n; k++) { view.ox += (k % 20 < 10 ? 3 : -3); view.oy += (k % 14 < 7 ? 2 : -2); clampView(); draw(); drawMini(); }
      return (performance.now() - t0) / n;
    },
    screen: function () { return screen; }
  };

  // ---------- start ----------
  COL = colors();
  if (!load()) showNew();
  else if (st.phase === 'over') { if (!rec) finish(); showOver(false); }
  else { viewer = st.turn; showCover(st.turn, 'pause'); }
})();
