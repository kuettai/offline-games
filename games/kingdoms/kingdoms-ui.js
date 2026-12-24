// Map Rivals screen. Rules live in kingdoms.js; drawings in art.js.
// Screens:
//   new    - map size, turn limit, map code, Start
//   play   - the map (canvas, pan / pinch / +- zoom, mini-map), the info panel and the action bar
//   cover  - opaque, full screen, no map in the page; the next player holds the button to see theirs
//   over   - the winner, the whole map, scores and the record
// Saved after every change (og.kingdoms.v1) and always reopened on a cover.
// The cover also comes up on Pause (button, P), Exit and whenever the page is hidden.
//
// Screens part 1 of 3 (kingdoms-ui*.js, in load order): storage, helpers, theme colours, sprites, the map view, the mini-map.
(function () {
  'use strict';
  var priv = window.KingdomsUI = {};   // names shared between the screen parts (CODE-STRUCTURE.md)
  var kg = priv.st = {};   // values more than one part reads and some part changes
  function selUnit() { return priv.selUnit.apply(this, arguments); }   // in a later part
  priv.P = P; priv.T = T; priv.anchorAt = anchorAt; priv.cellAt = cellAt; priv.centerOn = centerOn;
  priv.clampView = clampView; priv.colors = colors; priv.draw = draw; priv.drawMini = drawMini; priv.esc = esc;
  priv.fxOn = fxOn; priv.ic = ic; priv.know = know; priv.load = load; priv.mk = mk; priv.moving = moving;
  priv.nm = nm; priv.point = point; priv.readSet = readSet; priv.redraw = redraw; priv.save = save;
  priv.saveSet = saveSet; priv.size = size; priv.stars = stars; priv.zoomButtons = zoomButtons; priv.zoomBy = zoomBy;
  var K = window.Kingdoms, ART = window.KArt;
  var KEY = 'og.kingdoms.v1', SET_KEY = 'og.kingdoms.settings';
  var HOLD_MS = 650;
  var $ = function (id) { return document.getElementById(id); };
  var stage = $('stage'), band = $('band'), bandText = $('band-text'), pauseBtn = $('pause');
  var cover = $('cover'), revealBtn = $('reveal'), rvLabel = $('rv-label');

  kg.st = null; kg.screen = ''; kg.viewer = 0; kg.rec = false; kg.shown = false; kg.cv = null;
  kg.sel = null; kg.aim = -1; kg.cur = -1; kg.undoSnap = null; kg.note = ''; kg.noteCls = '';
  kg.vis = null;                      // what the viewer sees now (array of 0/1)

  // ---------- storage ----------
  function readSet() {
    try { var s = JSON.parse(localStorage.getItem(SET_KEY)); if (s && typeof s === 'object') return K.config(s); } catch (e) { /* default */ }
    return K.config();
  }
  function saveSet(c) { try { localStorage.setItem(SET_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ } }
  function save() { if (!kg.st) return; try { localStorage.setItem(KEY, JSON.stringify(kg.st)); } catch (e) { /* storage full or blocked */ } }
  function load() {
    try { var g = K.restore(JSON.parse(localStorage.getItem(KEY))); if (g) { kg.st = g; kg.rec = !!g.recorded; return true; } } catch (e) { /* none */ }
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
  function nm(i) { return K.cellName(i, kg.st.n); }
  function stars(k) { return k + (k === 1 ? ' coin' : ' coins'); }  // shown money word (v1.19.1); state keeps .stars
  function fxOn() { return window.FX && FX.on(); }
  function moving() { return fxOn() && !FX.reduced(); }

  // ---------- colours from the theme ----------
  kg.COL = null;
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
    if (kg.COL && c.key === kg.COL.key) return;
    kg.COL = c; kg.sprites = {}; layer = null;
    if (kg.screen === 'play' || kg.screen === 'over') { redraw(); drawMini(); }
  }
  new MutationObserver(themeChanged).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (window.matchMedia) { var mqd = matchMedia('(prefers-color-scheme: dark)'); if (mqd.addEventListener) mqd.addEventListener('change', themeChanged); }

  // ---------- sprites: art.js drawings painted once per size, theme and player ----------
  kg.sprites = {};
  var ROLE = { o: ['fg', 1.5], i: ['fg', 1.1], h: ['hatch', 0.8], m: ['muted', 1], p: ['pencil', 1.2], P: ['phatch', 0.8], S: ['fg', 0], c: ['pc', 2.4], C: ['pc', 0], k: ['card', 0] };
  function sprite(key, px, p) {
    var id = key + '|' + px + '|' + (p == null ? '' : p);
    if (kg.sprites[id]) return kg.sprites[id];
    var c = document.createElement('canvas');
    c.width = c.height = px;
    var g = c.getContext('2d'), list = ART ? ART.get(key) : [], k = px / 100, dprNow = window.devicePixelRatio || 1;
    var T = px / dprNow, grow = Math.max(0.8, Math.min(1.35, T / 44));
    g.scale(k, k);
    g.lineCap = 'round'; g.lineJoin = 'round';
    list.forEach(function (s) {
      var r = ROLE[s.role] || ROLE.o, col = r[0] === 'pc' ? kg.COL.pl[p || 0] : kg.COL[r[0]];
      var path = new Path2D(s.d);
      if (s.fill || r[1] === 0) { g.fillStyle = col; g.fill(path); }
      else { g.strokeStyle = col; g.lineWidth = r[1] * grow * dprNow / k; g.stroke(path); }
    });
    kg.sprites[id] = c;
    return c;
  }
  // Fog: never seen = card-2 with a fine cross-hatch.
  function fogSprite(px) {
    var id = 'fog|' + px;
    if (kg.sprites[id]) return kg.sprites[id];
    var c = document.createElement('canvas'); c.width = c.height = px;
    var g = c.getContext('2d'), d = window.devicePixelRatio || 1;
    g.fillStyle = kg.COL.card2; g.fillRect(0, 0, px, px);
    g.strokeStyle = alpha(kg.COL.muted, kg.COL.dark ? 0.28 : 0.22); g.lineWidth = d;
    var step = Math.max(5, Math.round(px / 6));
    g.beginPath();
    for (var x = -px; x < px; x += step) { g.moveTo(x, px); g.lineTo(x + px, 0); g.moveTo(x, 0); g.lineTo(x + px, px); }
    g.stroke();
    kg.sprites[id] = c;
    return c;
  }
  // Seen before but not in view now: paper wash and sparse diagonal lines.
  function dimSprite(px) {
    var id = 'dim|' + px;
    if (kg.sprites[id]) return kg.sprites[id];
    var c = document.createElement('canvas'); c.width = c.height = px;
    var g = c.getContext('2d'), d = window.devicePixelRatio || 1;
    g.fillStyle = alpha(kg.COL.bg, kg.COL.dark ? 0.55 : 0.5); g.fillRect(0, 0, px, px);
    g.strokeStyle = alpha(kg.COL.muted, 0.35); g.lineWidth = d;
    var step = Math.max(7, Math.round(px / 4));
    g.beginPath();
    for (var x = -px; x < px; x += step) { g.moveTo(x, px); g.lineTo(x + px, 0); }
    g.stroke();
    kg.sprites[id] = c;
    return c;
  }

  // ---------- the map view ----------
  kg.box = null; kg.canvas = null; kg.ctx = null; kg.mini = null; kg.mctx = null; kg.fxSpot = null;
  kg.W = 0; kg.H = 0; kg.dpr = 1; var base = 32;
  var view = { z: 1, ox: 0, oy: 0 };
  kg.anim = null; var raf = 0; kg.frozenPx = 0;
  function T() { return base * view.z; }
  function zMin() { return Math.min(1, Math.min(kg.W, kg.H) / (kg.st.n * base)); }
  function clampView() {
    var t = T(), M = kg.st.n * t, pad = t * 1.5;   // room to pull an edge square out from under the mini-map or the zoom buttons
    view.ox = M <= kg.W ? (M - kg.W) / 2 : Math.max(-pad, Math.min(M - kg.W + pad, view.ox));
    view.oy = M <= kg.H ? (M - kg.H) / 2 : Math.max(-pad, Math.min(M - kg.H + pad, view.oy));
  }
  function size() {
    if (!kg.box) return;
    var r = kg.box.getBoundingClientRect();
    kg.W = Math.round(r.width); kg.H = Math.round(r.height);
    kg.dpr = Math.min(3, window.devicePixelRatio || 1);
    if (kg.canvas.width !== Math.round(kg.W * kg.dpr) || kg.canvas.height !== Math.round(kg.H * kg.dpr)) { kg.canvas.width = Math.round(kg.W * kg.dpr); kg.canvas.height = Math.round(kg.H * kg.dpr); }
    kg.canvas.style.width = kg.W + 'px'; kg.canvas.style.height = kg.H + 'px';
    base = Math.max(32, Math.min(kg.W, kg.H) / 10);
    view.z = Math.max(zMin(), Math.min(2.2, view.z));
    clampView();
    draw(); drawMini();    // now: resizing a canvas clears it
  }
  function centerOn(i, smooth) {
    var t = T(), p = K.rc(i, kg.st.n);
    var tx = p[1] * t + t / 2 - kg.W / 2, ty = p[0] * t + t / 2 - kg.H / 2;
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
    if (cx == null) { cx = kg.W / 2; cy = kg.H / 2; }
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
    return r >= 0 && c >= 0 && r < kg.st.n && c < kg.st.n ? r * kg.st.n + c : -1;
  }
  // Where a square is on the screen (centre, page coordinates) - for effects and the tests.
  function point(i) {
    var rr = kg.box.getBoundingClientRect(), t = T(), p = K.rc(i, kg.st.n);
    return { x: rr.left + p[1] * t - view.ox + t / 2, y: rr.top + p[0] * t - view.oy + t / 2 };
  }
  function anchorAt(i) {
    if (!kg.fxSpot) return null;
    var t = T(), p = K.rc(i, kg.st.n);
    kg.fxSpot.style.left = (p[1] * t - view.ox) + 'px'; kg.fxSpot.style.top = (p[0] * t - view.oy) + 'px';
    kg.fxSpot.style.width = kg.fxSpot.style.height = t + 'px';
    return kg.fxSpot;
  }

  // What the viewer knows of a square: truth when in view, memory when seen before, null when never seen.
  function know(i) {
    if (kg.viewer < 0) { var c0 = K.cityAt(kg.st, i); return { r: kg.st.res[i], c: c0 ? { o: c0.owner, l: c0.level, cap: c0.cap, w: c0.wall } : null, o: K.ownerOf(kg.st, i), live: true }; }
    var pl = kg.st.players[kg.viewer];
    if (!pl.seen[i]) return null;
    if (kg.vis[i]) { var c = K.cityAt(kg.st, i); return { r: kg.st.res[i], c: c ? { o: c.owner, l: c.level, cap: c.cap, w: c.wall } : null, o: K.ownerOf(kg.st, i), live: true }; }
    var m = pl.mem[i] || {};
    return { r: m.r || '', c: m.c || null, o: m.o == null ? -1 : m.o, live: false };
  }
  function variant(i) { return ((i * 2654435761) >>> 0) % 3; }

  // The still part of the map (terrain, resources, places, fog, borders) is painted once into a
  // layer the size of the whole map and only copied while panning; it is painted again when the
  // game, the zoom or the theme changes (ver). A map too big for one layer is painted square by square.
  var layer = null, miniLayer = null; kg.ver = 0;
  function draw() {
    if (!kg.ctx || !kg.st) return;
    var t = T(), n = kg.st.n, px = kg.frozenPx || Math.max(8, Math.round(t * kg.dpr / 2) * 2);
    var c0 = Math.max(0, Math.floor(view.ox / t)), c1 = Math.min(n - 1, Math.floor((view.ox + kg.W) / t));
    var r0 = Math.max(0, Math.floor(view.oy / t)), r1 = Math.min(n - 1, Math.floor((view.oy + kg.H) / t));
    var i, x, y, info = [];
    for (var rr = r0; rr <= r1; rr++) for (var cc = c0; cc <= c1; cc++) info[rr * n + cc] = know(rr * n + cc);
    kg.ctx.setTransform(kg.dpr, 0, 0, kg.dpr, 0, 0);
    kg.ctx.fillStyle = kg.COL.bg; kg.ctx.fillRect(0, 0, kg.W, kg.H);
    var full = Math.ceil(n * t * kg.dpr);
    if (full <= 4096) {
      var key = kg.ver + '|' + px + '|' + full + '|' + kg.viewer + '|' + kg.COL.key;
      if (!layer || layer.key !== key) {
        var lc = layer && layer.c.width === full ? layer.c : document.createElement('canvas');
        lc.width = lc.height = full;
        var g = lc.getContext('2d'), all = [];
        for (var k = 0; k < n * n; k++) all[k] = know(k);
        g.setTransform(kg.dpr, 0, 0, kg.dpr, 0, 0);
        g.clearRect(0, 0, n * t, n * t);
        var keep = kg.ctx; kg.ctx = g;           // drawPlace paints on ctx
        paintStill(g, t, px, 0, 0, 0, n - 1, 0, n - 1, all);
        kg.ctx = keep;
        layer = { key: key, c: lc };
      }
      kg.ctx.drawImage(layer.c, -view.ox, -view.oy, full / kg.dpr, full / kg.dpr);
    } else paintStill(kg.ctx, t, px, view.ox, view.oy, r0, r1, c0, c1, info);
    drawMoving(t, px, n, r0, r1, c0, c1, info);
  }
  function paintStill(ctx, t, px, ox, oy, r0, r1, c0, c1, info) {
    var n = kg.st.n, r, c, i, x, y, kn, Wl = (c1 + 1) * t - ox, Hl = (r1 + 1) * t - oy;
    // terrain, land tint, resources, places, fog
    for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) {
      i = r * n + c; x = c * t - ox; y = r * t - oy;
      kn = info[i];
      if (!kn) { ctx.drawImage(fogSprite(px), x, y, t + 0.5, t + 0.5); continue; }
      var ter = kg.st.t[i];
      ctx.fillStyle = kg.COL.ter[ter]; ctx.fillRect(x, y, t + 0.5, t + 0.5);
      if (kn.o >= 0) { ctx.fillStyle = alpha(kg.COL.pl[kn.o], kg.COL.dark ? 0.1 : 0.08); ctx.fillRect(x, y, t + 0.5, t + 0.5); }
      ctx.drawImage(sprite(ter + '.' + variant(i), px), x, y, t, t);
      if (kn.r) ctx.drawImage(sprite(kn.r, px), x, y, t, t);
      if (kn.c) drawPlace(kn.c, x, y, t, px, false);
      if (!kn.live) ctx.drawImage(dimSprite(px), x, y, t + 0.5, t + 0.5);
    }
    // hairlines between squares
    ctx.strokeStyle = alpha(kg.COL.line, 0.7); ctx.lineWidth = 1;
    ctx.beginPath();
    for (c = c0; c <= c1 + 1; c++) { x = Math.round(c * t - ox) + 0.5; ctx.moveTo(x, Math.max(0, r0 * t - oy)); ctx.lineTo(x, Math.min(Hl, (r1 + 1) * t - oy)); }
    for (r = r0; r <= r1 + 1; r++) { y = Math.round(r * t - oy) + 0.5; ctx.moveTo(Math.max(0, c0 * t - ox), y); ctx.lineTo(Math.min(Wl, (c1 + 1) * t - ox), y); }
    ctx.stroke();
    // borders of each kingdom's land: a dashed line in its colour
    ctx.lineWidth = Math.max(1.5, t / 22); ctx.setLineDash([t / 7, t / 10]);
    [0, 1].forEach(function (p) {
      ctx.strokeStyle = kg.COL.pl[p]; ctx.beginPath();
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
    if (u && u.p === kg.viewer && kg.st.turn === kg.viewer && kg.screen === 'play') { rch = K.reach(kg.st, u); tg = K.targets(kg.st, u); }
    for (var key in rch) {
      i = +key; var q = K.rc(i, n); x = q[1] * t - view.ox + t / 2; y = q[0] * t - view.oy + t / 2;
      kg.ctx.fillStyle = kg.COL.card; kg.ctx.beginPath(); kg.ctx.arc(x, y, Math.max(5, t * 0.15), 0, 7); kg.ctx.fill();
      kg.ctx.fillStyle = kg.COL.pencil; kg.ctx.beginPath(); kg.ctx.arc(x, y, Math.max(3.5, t * 0.1), 0, 7); kg.ctx.fill();
    }
    // the selected square
    var sAt = kg.sel ? (kg.sel.kind === 'unit' ? (u ? u.at : -1) : kg.sel.at) : -1;
    if (sAt >= 0) ring(sAt, kg.COL.pencil, 3, false);
    if (kg.cur >= 0 && kg.cur !== sAt) ring(kg.cur, kg.COL.fg, 2, true);
    // units in view
    kg.st.units.forEach(function (v) {
      if (kg.viewer >= 0 && !kg.vis[v.at]) return;
      var at = v.at, q2 = K.rc(at, n), X = q2[1] * t - view.ox, Y = q2[0] * t - view.oy;
      if (kg.anim && kg.anim.id === v.id) {
        var k = Math.min(1, (performance.now() - kg.anim.t0) / kg.anim.dur), e = 1 - Math.pow(1 - k, 3), f = K.rc(kg.anim.from, n);
        X = (f[1] + (q2[1] - f[1]) * e) * t - view.ox; Y = (f[0] + (q2[0] - f[0]) * e) * t - view.oy;
      }
      if (X < -t || Y < -t || X > kg.W || Y > kg.H) return;
      drawUnit(v, X, Y, t, px);
    });
    // city marks over any unit standing there
    for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) {
      i = r * n + c;
      if (info[i] && info[i].c && info[i].c.o >= 0) drawPlace(info[i].c, c * t - view.ox, r * t - view.oy, t, px, true);
    }
    tg.forEach(function (at) { ring(at, kg.aim === at ? kg.COL.spot : kg.COL.fg, kg.aim === at ? 3 : 2, kg.aim !== at, true); });
    if (kg.aim >= 0 && u) previewTag(u, kg.aim);
    if (kg.anim) { if (performance.now() - kg.anim.t0 < kg.anim.dur) redraw(); else kg.anim = null; }
    placeMini(sAt);
  }
  // The mini-map sits bottom left. It never covers the selected square or the current player's
  // capital: it takes the first free corner of bottom left, top left, top right (the zoom buttons
  // hold the bottom right). Called after every draw, so it follows turn starts and camera moves.
  function placeMini(at) {
    if (!kg.mini || kg.mini.hidden) return;
    var keep = [], t = T(), m = kg.mini.offsetWidth, g = 6, slack = 4;
    if (at >= 0) keep.push(at);
    if (kg.viewer >= 0) kg.st.cities.forEach(function (c) { if (c.cap && c.owner === kg.viewer) keep.push(c.at); });
    var spots = [{ k: '', x: g, y: kg.H - g - m }, { k: 'top', x: g, y: g }, { k: 'top right', x: kg.W - g - m, y: g }];
    var clear = function (sp) {
      return keep.every(function (i) {
        var q = K.rc(i, kg.st.n), x = q[1] * t - view.ox, y = q[0] * t - view.oy;
        return x + t <= sp.x - slack || x >= sp.x + m + slack || y + t <= sp.y - slack || y >= sp.y + m + slack;
      });
    };
    var pick = spots.filter(clear)[0] || spots[0];
    kg.mini.classList.toggle('top', pick.k.indexOf('top') >= 0);
    kg.mini.classList.toggle('right', pick.k.indexOf('right') >= 0);
  }
  function ring(i, col, w, dashed, round) {
    var t = T(), q = K.rc(i, kg.st.n), x = q[1] * t - view.ox, y = q[0] * t - view.oy;
    kg.ctx.strokeStyle = col; kg.ctx.lineWidth = w;
    if (dashed) kg.ctx.setLineDash([Math.max(3, t / 9), Math.max(2.5, t / 12)]);
    kg.ctx.beginPath();
    if (round) kg.ctx.arc(x + t / 2, y + t * 0.46, t * 0.42, 0, 7);
    else kg.ctx.rect(x + w / 2 + 1, y + w / 2 + 1, t - w - 2, t - w - 2);
    kg.ctx.stroke(); kg.ctx.setLineDash([]);
  }
  // marks = false: the houses (under units); true: flag, crown and level pips (over units).
  function drawPlace(c, x, y, t, px, marks) {
    if (c.o < 0) { if (!marks) kg.ctx.drawImage(sprite('village', px), x, y, t, t); return; }
    if (!marks) {
      kg.ctx.drawImage(sprite(c.l >= 3 ? 'city3' : c.l === 2 ? 'city2' : 'city1', px), x, y, t, t);
      if (c.w) kg.ctx.drawImage(sprite('wall', px), x, y, t, t);
      return;
    }
    // the flag: a disc for Player 1, a pennant (triangle) for Player 2, on an ink pole
    var fx = x + t * 0.84, top = y + t * 0.1, col = kg.COL.pl[c.o];
    kg.ctx.strokeStyle = kg.COL.fg; kg.ctx.lineWidth = Math.max(1.2, t / 36);
    kg.ctx.beginPath(); kg.ctx.moveTo(fx, top); kg.ctx.lineTo(fx, y + t * 0.5); kg.ctx.stroke();
    kg.ctx.fillStyle = col; kg.ctx.strokeStyle = kg.COL.fg; kg.ctx.lineWidth = 1;
    kg.ctx.beginPath();
    if (c.o === 0) kg.ctx.arc(fx - t * 0.12, top + t * 0.1, t * 0.1, 0, 7);
    else { kg.ctx.moveTo(fx, top); kg.ctx.lineTo(fx - t * 0.25, top + t * 0.1); kg.ctx.lineTo(fx, top + t * 0.2); kg.ctx.closePath(); }
    kg.ctx.fill(); kg.ctx.stroke();
    // capital: a small ink crown at top left
    if (c.cap) {
      var cx = x + t * 0.06, cy = y + t * 0.7, s = t * 0.2;
      kg.ctx.fillStyle = kg.COL.fg; kg.ctx.beginPath();
      kg.ctx.moveTo(cx, cy + s * 0.8); kg.ctx.lineTo(cx, cy + s * 0.15); kg.ctx.lineTo(cx + s * 0.28, cy + s * 0.45); kg.ctx.lineTo(cx + s * 0.5, cy);
      kg.ctx.lineTo(cx + s * 0.72, cy + s * 0.45); kg.ctx.lineTo(cx + s, cy + s * 0.15); kg.ctx.lineTo(cx + s, cy + s * 0.8); kg.ctx.closePath(); kg.ctx.fill();
    }
    // level pips under the houses: filled squares, a number past 5
    var lv = c.l, pw = Math.max(4, t * 0.1), gap = Math.max(1.5, t * 0.03);
    if (lv <= 5) {
      var wAll = lv * pw + (lv - 1) * gap, sx = x + (t - wAll) / 2, sy = y + t - pw - Math.max(2, t * 0.05);
      for (var k = 0; k < lv; k++) { kg.ctx.fillStyle = kg.COL.fg; kg.ctx.fillRect(sx + k * (pw + gap), sy, pw, pw); }
    } else {
      kg.ctx.font = '700 ' + Math.max(11, t * 0.26) + 'px ' + getComputedStyle(document.body).getPropertyValue('--serif');
      kg.ctx.fillStyle = kg.COL.fg; kg.ctx.textAlign = 'center'; kg.ctx.textBaseline = 'bottom';
      kg.ctx.fillText(String(lv), x + t / 2, y + t - 1);
    }
  }
  function drawUnit(v, x, y, t, px) {
    var water = K.isWater(kg.st.t[v.at]), done = v.p === kg.st.turn && v.p === kg.viewer && v.moved && v.acted && kg.screen === 'play';
    kg.ctx.globalAlpha = done ? 0.55 : 1;
    kg.ctx.drawImage(sprite('token', px, v.p), x, y, t, t);
    kg.ctx.drawImage(sprite('u.' + (water ? 'boat' : v.type), px, v.p), x, y, t, t);
    // the player's marker, top left of the token: a circle (Player 1) or a triangle (Player 2)
    var mx = x + t * 0.2, my = y + t * 0.16, ms = Math.max(5, t * 0.13);
    kg.ctx.fillStyle = kg.COL.pl[v.p]; kg.ctx.strokeStyle = kg.COL.card; kg.ctx.lineWidth = 1.5;
    kg.ctx.beginPath();
    if (v.p === 0) kg.ctx.arc(mx, my, ms * 0.85, 0, 7);
    else { kg.ctx.moveTo(mx, my - ms); kg.ctx.lineTo(mx + ms, my + ms * 0.75); kg.ctx.lineTo(mx - ms, my + ms * 0.75); kg.ctx.closePath(); }
    kg.ctx.fill(); kg.ctx.stroke();
    // health: a small paper tag, bottom right
    var max = K.UNITS[v.type].hp;
    var fs = Math.max(11, Math.round(t * 0.24)), tw = fs * (v.hp >= 10 ? 1.25 : 0.8) + 4, th = fs + 2;
    var hx = x + t - tw - 1, hy = y + t - th - 1;
    kg.ctx.fillStyle = kg.COL.card; kg.ctx.strokeStyle = v.hp < max ? kg.COL.spot : kg.COL.fg; kg.ctx.lineWidth = 1;
    kg.ctx.beginPath(); kg.ctx.rect(hx + 0.5, hy + 0.5, tw, th); kg.ctx.fill(); kg.ctx.stroke();
    kg.ctx.fillStyle = v.hp < max ? kg.COL.spot : kg.COL.fg;
    kg.ctx.font = '700 ' + fs + 'px system-ui, sans-serif'; kg.ctx.textAlign = 'center'; kg.ctx.textBaseline = 'middle';
    kg.ctx.fillText(String(v.hp), hx + tw / 2 + 0.5, hy + th / 2 + 1);
    kg.ctx.globalAlpha = 1;
  }
  // The damage preview over the aimed enemy: "-4" (what it takes) and "-2" back.
  function previewTag(u, at) {
    var d = K.unitAt(kg.st, at); if (!d) return;
    var f = K.forecast(kg.st, u, d), t = T(), q = K.rc(at, kg.st.n);
    var x = q[1] * t - view.ox + t / 2, y = q[0] * t - view.oy - 4;
    var txt = '\u2212' + f.hit + (f.kills ? ' \u2715' : '') + (f.back ? '  back \u2212' + f.back : '');
    var fs = Math.max(12, Math.min(15, t * 0.3));
    kg.ctx.font = '700 ' + fs + 'px system-ui, sans-serif';
    var w = kg.ctx.measureText(txt).width + 12, h = fs + 8;
    x = Math.max(w / 2 + 2, Math.min(kg.W - w / 2 - 2, x)); y = Math.max(h + 2, y);
    kg.ctx.fillStyle = kg.COL.card; kg.ctx.strokeStyle = kg.COL.spot; kg.ctx.lineWidth = 2;
    kg.ctx.beginPath(); kg.ctx.rect(x - w / 2, y - h, w, h); kg.ctx.fill(); kg.ctx.stroke();
    kg.ctx.fillStyle = kg.COL.spot; kg.ctx.textAlign = 'center'; kg.ctx.textBaseline = 'middle';
    kg.ctx.fillText(txt, x, y - h / 2 + 1);
  }

  // ---------- mini-map ----------
  function drawMini() {
    if (!kg.mctx || !kg.st) return;
    var n = kg.st.n, s = 4, w = n * s, d = kg.dpr;
    if (kg.mini.width !== w * d) { kg.mini.width = kg.mini.height = w * d; kg.mini.style.width = kg.mini.style.height = w + 'px'; }
    var mk2 = kg.ver + "|" + kg.viewer + "|" + kg.COL.key + "|" + d;
    if (!miniLayer || miniLayer.key !== mk2) {
      var mc = document.createElement("canvas"); mc.width = mc.height = w * d;
      var g = mc.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0);
      for (var i = 0; i < n * n; i++) {
        var q = K.rc(i, n), kn = know(i);
        g.fillStyle = kn ? kg.COL.mini[kg.st.t[i]] : kg.COL.unseen;
        g.fillRect(q[1] * s, q[0] * s, s, s);
        if (kn && kn.c) {
          g.fillStyle = kn.c.o >= 0 ? kg.COL.pl[kn.c.o] : kg.COL.fg;
          if (kn.c.o === 1) { g.beginPath(); g.moveTo(q[1] * s + s / 2, q[0] * s); g.lineTo(q[1] * s + s, q[0] * s + s); g.lineTo(q[1] * s, q[0] * s + s); g.fill(); }
          else if (kn.c.o === 0) { g.beginPath(); g.arc(q[1] * s + s / 2, q[0] * s + s / 2, s / 2, 0, 7); g.fill(); }
          else g.fillRect(q[1] * s + s / 4, q[0] * s + s / 4, s / 2, s / 2);
        }
      }
      miniLayer = { key: mk2, c: mc };
    }
    kg.mctx.setTransform(1, 0, 0, 1, 0, 0);
    kg.mctx.drawImage(miniLayer.c, 0, 0);
    kg.mctx.setTransform(d, 0, 0, d, 0, 0);
    // the part of the map on screen
    var t = T(), k = s / t;
    kg.mctx.strokeStyle = kg.COL.fg; kg.mctx.lineWidth = 1.5;
    kg.mctx.strokeRect(Math.max(0.75, view.ox * k), Math.max(0.75, view.oy * k), Math.min(w - 1.5, kg.W * k), Math.min(w - 1.5, kg.H * k));
  }


  priv.$ = $; priv.HOLD_MS = HOLD_MS; priv.K = K; priv.KEY = KEY; priv.STAR = STAR; priv.band = band;
  priv.bandText = bandText; priv.cover = cover; priv.pauseBtn = pauseBtn; priv.revealBtn = revealBtn;
  priv.rvLabel = rvLabel; priv.stage = stage; priv.view = view;
})();
