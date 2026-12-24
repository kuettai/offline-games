// Bug Path UI: a world's map on Home (v1.170.0, design offline-apps-design/bug-path-2/world-map; was the v1.169.0 house).
// One world at a time, the PvZ2 way: its room scene (room(), from ui/bg.js's BugPathBG.kit), its 5 stages as nodes on
// one winding road in order. Portrait: a snake down the scene, stage 1 at the top left, the boss (5) at the bottom
// middle. Landscape (a wide scene): left to right. A kid stands on a stage and walks the road to the one you tap (0.28-1 s,
// eased), facing the way it moves. The scene is built once a render and size; only the kid moves, and its loop stops
// when it stands. Reduced motion: the kid jumps. The state holds no DOM: { s, s0, s1, t, dur, face, m, to }.
// Loaded after ui/bg.js and before ui/home.js (Home calls BugPathHouse.mount on the shown world's scene).
(function (root) {
  'use strict';
  // node spots as fractions of the scene, stage 1 -> 5
  var PORT = [[0.24, 0.11], [0.76, 0.31], [0.26, 0.51], [0.74, 0.7], [0.5, 0.88]];
  var LAND = [[0.09, 0.64], [0.29, 0.33], [0.5, 0.64], [0.71, 0.33], [0.9, 0.58]];
  var SPEED = 320, MIN_T = 0.28, MAX_T = 1, STEPS = 18, LIFT = 26;   // px a second; a walk takes 0.28-1 s; the kid's feet sit 26 px over a node's centre
  var KID = '<svg viewBox="0 0 30 38" width="30" height="38"><g class="kid">' +
    '<ellipse cx="15" cy="36.5" rx="9" ry="1.8" fill="#000" opacity=".18"/>' +
    '<path class="lg1" d="M13 26v8" stroke="#33405a" stroke-width="3.4" stroke-linecap="round"/><path class="lg2" d="M17 26v8" stroke="#2a3549" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path class="ar2" d="M15 18l-4 6" stroke="#e9b48a" stroke-width="2.6" stroke-linecap="round"/>' +
    '<rect x="9.5" y="15.5" width="11" height="12" rx="4" fill="#3d7fc0" stroke="#1b1b1b" stroke-width="1.3"/>' +
    '<path class="ar1" d="M15 18l4 6" stroke="#f0c29c" stroke-width="2.6" stroke-linecap="round"/>' +
    '<g class="pn"><path d="M19 24l7-5" stroke="#e3b23c" stroke-width="2.6" stroke-linecap="round"/><path d="M26 19l1.6-1.1" stroke="#333" stroke-width="2" stroke-linecap="round"/></g>' +
    '<circle cx="15" cy="9.5" r="6.2" fill="#f3cba6" stroke="#1b1b1b" stroke-width="1.3"/>' +
    '<circle cx="17.6" cy="9.6" r="1" fill="#1b1b1b"/>' +
    '<path d="M8.6 7.8a6.4 6.4 0 0 1 12.8 0z" fill="#f2c230" stroke="#1b1b1b" stroke-width="1.2"/><path d="M20.6 7.6h4.6" stroke="#1b1b1b" stroke-width="2.2" stroke-linecap="round"/>' +
    '</g></svg>';
  var H = { el: null, pts: [], at: {}, nodes: [], land: false, s: 0, s0: 0, s1: 0, t: 0, dur: 0, face: 1, m: 0, to: 0, raf: 0, last: 0, opts: null, frames: 0, then: null };
  function reduced() { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function f1(n) { return Math.round(n * 10) / 10; }

  // one room's scene, from ui/bg.js's palette and props (BugPathBG.kit). W x H px; pts = a dashed path (or null);
  // boss = [x, y] of stage 5's node (its v1.165.0 boss touch). Also the world cards' art (ui/home.js).
  function room(wid, W, H, pts, boss) {
    var BG = root.BugPathBG, K = BG.kit, P = K.P, G = K.G, T = K.T, rect = K.rect, path = K.path, f = K.f, r = K.r;
    var k = BG.PAL[wid] || BG.PAL[1], s = '', i, x;
    var pt = K.pat(wid, k).replace('id="bpp"', 'id="bph' + wid + '"'), fl = Math.round(Math.min(H * 0.4, 150));
    s += '<defs>' + pt + '</defs>';
    if (wid === 1) {   // a study: a wall, a window, a long desk top
      s += rect(0, 0, W, fl, '#efe4d2') + rect(W * 0.42, 8, W * 0.16, fl - 18, '#dcebf3', ' stroke="' + k[1] + '" stroke-opacity=".4" stroke-width="2"') + path('M' + f(W * 0.5) + ' 8v' + (fl - 18), k[1], 1.2).replace('stroke=', 'stroke-opacity=".4" stroke=');
      s += rect(0, fl, W, H - fl, '#c9a070') + rect(0, fl, W, 4, '#8d6a43', ' opacity=".5"');
      for (i = 0; i < 4; i++) s += rect(W * r(i + 1), fl + 14 + r(i + 7) * (H - fl - 24), 16 + r(i) * 20, 1.2, '#7a5631', ' opacity=".35"');
      s += P.ruler(W * 0.03, fl + 10, H - fl - 20, k) + P.note(W * 0.9, fl + 32, k);
    } else if (wid === 2) {   // the yard: sky, a fence, grass
      s += rect(0, 0, W, fl, '#e4f0f6') + P.cloud(W * 0.25, 18, 0.7, 0.9, '#fff') + P.cloud(W * 0.78, 26, 0.5, 0.9, '#fff');
      for (x = 6; x < W; x += 22) s += rect(x, fl - 26, 8, 28, '#f6f1e4', ' stroke="' + k[1] + '" stroke-opacity=".35"');
      s += rect(0, fl - 18, W, 3, k[1], ' opacity=".25"') + rect(0, fl, W, H - fl, '#cfe2b8');
      for (i = 0; i < 9; i++) s += P.tuft(W * (0.05 + i * 0.11), fl + 20 + r(i) * (H - fl - 26), 0.7, k);
      s += P.daisy(W * 0.06, fl + (H - fl) * 0.3) + P.daisy(W * 0.95, fl + (H - fl) * 0.8);
    } else if (wid === 3) {   // the kitchen: tiles, a counter
      s += rect(0, 0, W, fl, '#f3f6f8') + (pt ? rect(0, 0, W, fl, 'url(#bph3)') : '') + rect(0, fl - 6, W, 6, '#c98a5a', ' opacity=".6"');
      s += rect(0, fl, W, H - fl, '#e7e3da') + P.jar(W * 0.06, fl - 6, k) + P.pot(W * 0.94, fl - 6, k);
      for (x = 0; x < W; x += 36) s += rect(x, fl, 1, H - fl, k[1], ' opacity=".12"');
    } else if (wid === 4) {   // the attic: a sloped ceiling, beams, boxes
      s += rect(0, 0, W, H, '#e8dcc6') + (pt ? rect(0, 0, W, H, 'url(#bph4)') : '');
      s += path('M0 ' + fl + 'L' + f(W * 0.18) + ' 0M' + W + ' ' + fl + 'L' + f(W * 0.82) + ' 0', k[1], 3).replace('stroke=', 'stroke-opacity=".3" stroke=');
      s += rect(0, H - 10, W, 10, '#b89b72', ' opacity=".5"') + P.box(W * 0.07, H - 10, 34, 24, k) + P.box(W * 0.93, H - 10, 30, 30, k) + P.web(W, 0, -1, 1, 34, k);
    } else if (wid === 5) {   // the garage: concrete, a pegboard, a tyre
      s += rect(0, 0, W, H, '#dcdbd5') + (pt ? rect(0, 0, W, H, 'url(#bph5)') : '');
      s += rect(W * 0.3, 6, W * 0.4, fl - 14, '#cdbb98', ' opacity=".55"') + P.tyre(W * 0.06, H - 8, k) + rect(0, H - 6, W, 6, k[1], ' opacity=".18"');
    } else {   // the roof: sky, slates, a chimney
      s += '<defs><linearGradient id="bphs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe2ee"/><stop offset="1" stop-color="' + k[0] + '"/></linearGradient></defs>' + rect(0, 0, W, H, 'url(#bphs)');
      s += P.cloud(W * 0.2, 20, 0.7, 0.9, '#fff') + P.cloud(W * 0.7, 14, 0.5, 0.8, '#fff') + P.tiles(0, fl - 12, W, k) + P.chimney(W * 0.5, fl + 2, k);
    }
    if (boss) {   // stage 5's boss touch (as on its board page, v1.165.0)
      var bx = boss[0], by = boss[1] + 24;
      s += [0, function () { return P.note(bx + 40, by - 6, k, true); }, function () { return P.mound(bx - 40, by + 4, 12) + P.mound(bx + 40, by + 6, 9); },
        function () { return P.pot(bx + 52, by + 10, k); }, function () { return P.web(bx, by - 40, 1, 1, 44, k, 0.4) + P.web(bx, by - 40, -1, 1, 44, k, 0.4); },
        function () { return G(1, P.hazard(by + 22, 90), T(bx - 45, 0)); }, function () { return P.cloud(bx, by - 62, 0.8, 0.55, '#56656f'); }][wid]();
    }
    if (pts && pts.length > 1) s += path('M' + pts.map(function (p) { return f(p[0]) + ' ' + f(p[1]); }).join('L'), k[1], 2).replace('stroke=', 'stroke-dasharray="2 7" stroke-opacity=".55" stroke-linejoin="round" stroke=');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + s + '</svg>';
  }

  // ---- the road: node spots, then each leg an elbow curve (a quadratic, control = [next x, this y]), sampled
  function sceneSize(el) {
    var W = el.clientWidth, vw = root.innerWidth || W, vh = root.innerHeight || 800, land = W >= 520 && vw > vh;
    return { W: W, H: land ? Math.round(Math.max(230, Math.min(300, vh * 0.62))) : Math.round(Math.max(430, Math.min(620, W * 1.32))), land: land };
  }
  function layout() {
    var el = H.el, z = sceneSize(el), W = z.W, Ht = z.H, F = z.land ? LAND : PORT, n = H.opts.stages.length;
    el.style.height = Ht + 'px';
    var nodes = F.slice(0, n).map(function (p) { return [p[0] * W, p[1] * Ht]; }), pts = [], at = {};
    nodes.forEach(function (b, i) {
      if (!i) { pts.push([b[0], b[1]]); } else {
        var a = nodes[i - 1], c = [b[0], a[1]];
        for (var k = 1; k <= STEPS; k++) { var t = k / STEPS, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
      }
      pts[pts.length - 1].m = H.opts.stages[i];
    });
    var len = 0;
    pts.forEach(function (p, i) { if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); p.s = len; if (p.m != null) at[p.m] = len; });
    H.pts = pts; H.at = at; H.nodes = nodes; H.land = z.land; H.W = W; H.Ht = Ht;
    el.querySelectorAll('.stg[data-map]').forEach(function (b) {
      var i = H.opts.stages.indexOf(+b.dataset.map); if (i < 0) return;
      b.style.left = f1(nodes[i][0]) + 'px'; b.style.top = f1(nodes[i][1]) + 'px';
    });
  }
  function roadD(a, b) { return 'M' + H.pts.slice(a, b).map(function (p) { return f1(p[0]) + ' ' + f1(p[1]); }).join('L'); }
  function paint() {
    var BG = root.BugPathBG, art = H.el.querySelector('.sart'); if (!BG || !BG.kit || !art) return;
    var wid = H.opts.wid, k = BG.PAL[wid] || BG.PAL[1], n = H.nodes.length, done = H.opts.done || 0;   // done: stages won in a row from stage 1
    var svg = room(wid, Math.round(H.W), H.Ht, null, n === 5 ? H.nodes[4] : null);
    var cut = done > 1 ? H.pts.indexOf(H.pts.filter(function (p) { return p.m === H.opts.stages[Math.min(done, n) - 1]; })[0]) + 1 : 0;   // inked up to the last stage won in a row
    var road = '<path d="' + roadD(0) + '" fill="none" stroke="#fff" stroke-opacity=".72" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + roadD(0) + '" fill="none" stroke="' + k[1] + '" stroke-opacity=".6" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round" stroke-linejoin="round"/>' +
      (cut > 1 ? '<path class="done" d="' + roadD(0, cut) + '" fill="none" stroke="' + k[1] + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' : '');
    art.innerHTML = svg.replace('</svg>', road + '</svg>');
  }
  function posAt(s) {
    var P = H.pts; if (!P.length) return [0, 0];
    for (var i = 1; i < P.length; i++) if (P[i].s >= s) { var a = P[i - 1], b = P[i], k = b.s > a.s ? (s - a.s) / (b.s - a.s) : 1; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
    var z = P[P.length - 1]; return [z[0], z[1]];
  }

  // ---- the kid
  function draw(dist) {
    var k = H.el.querySelector('.walker'); if (!k) return;
    var p = posAt(H.s);
    if (H.raf) {   // walking: face where the next px of the walk goes (standing keeps its last way)
      var dx = posAt(H.s + (H.s1 >= H.s0 ? 1 : -1))[0] - p[0];
      if (dx > 0.2) H.face = 1; else if (dx < -0.2) H.face = -1;
    }
    var walking = !!H.raf, ph = dist / 7, sw = walking ? Math.sin(ph) * 5 : 0, bob = walking ? Math.abs(Math.sin(ph)) * -1.6 : 0;
    H.x = p[0]; H.y = p[1];
    k.style.transform = 'translate(' + Math.round(p[0] - 15) + 'px,' + Math.round(p[1] - LIFT - 37 + bob) + 'px)';
    var g = k.querySelector('.kid'); g.setAttribute('transform', H.face < 0 ? 'translate(30 0) scale(-1 1)' : '');
    k.querySelector('.lg1').setAttribute('d', 'M13 26l' + (sw * 0.6) + ' 8'); k.querySelector('.lg2').setAttribute('d', 'M17 26l' + (-sw * 0.6) + ' 8');
    k.querySelector('.ar1').setAttribute('d', 'M15 18l' + (4 - sw * 0.5) + ' 6'); k.querySelector('.ar2').setAttribute('d', 'M15 18l' + (-4 + sw * 0.5) + ' 6');
    k.classList.toggle('walking', walking);
  }
  function ease(x) { return x <= 0 ? 0 : x >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x); }
  function tick(now) {
    var dt = H.last ? Math.min(1 / 30, (now - H.last) / 1000) : 0; H.last = now; H.frames++;
    H.t += dt;
    H.s = H.s0 + (H.s1 - H.s0) * ease(H.t / H.dur);
    if (H.t >= H.dur) { H.s = H.s1; H.raf = 0; draw(0); arrive(); return; }
    draw(Math.abs(H.s - H.s0)); H.raf = requestAnimationFrame(tick);
  }
  function mark() {
    H.el.querySelectorAll('.stg.here').forEach(function (b) { b.classList.remove('here'); b.removeAttribute('aria-current'); });
    var b = H.el.querySelector('.stg[data-map="' + H.m + '"]'); if (b) { b.classList.add('here'); b.setAttribute('aria-current', 'location'); }
  }
  function arrive() {
    var m = H.to; H.m = m; mark();
    var cb = H.then; H.then = null;
    if (H.opts.onArrive) H.opts.onArrive(m);
    if (cb) cb(m);
  }
  // walk to stage m (then = called on arrival); calm or now: jump
  function go(m, then, now) {
    if (!H.el || H.at[m] == null) return false;
    H.to = m; H.then = then || null;
    if (now || reduced()) { if (H.raf) cancelAnimationFrame(H.raf); H.raf = 0; H.s = H.at[m]; draw(0); arrive(); return true; }
    H.s0 = H.s; H.s1 = H.at[m]; H.t = 0;
    H.dur = Math.max(MIN_T, Math.min(MAX_T, Math.abs(H.s1 - H.s0) / SPEED));
    if (Math.abs(H.s1 - H.s0) < 0.5) { H.s = H.s1; draw(0); arrive(); return true; }
    if (!H.raf) { H.last = 0; H.raf = requestAnimationFrame(tick); }
    return true;
  }
  function finish() { if (!H.raf) return; cancelAnimationFrame(H.raf); H.raf = 0; H.s = H.s1; draw(0); arrive(); }

  // el = the world's .scene (with .sart, its .stg buttons and a .walker); opts: { wid, stages: [map ids], spot, done, onArrive(m) }
  function mount(el, opts) {
    if (H.raf) cancelAnimationFrame(H.raf);
    H.el = el; H.opts = opts; H.raf = 0; H.then = null;
    layout(); paint();
    var m = H.at[opts.spot] != null ? opts.spot : opts.stages[0];
    H.m = H.to = m; H.s = H.at[m] || 0; draw(0); mark();
  }
  function relayout() {
    if (!H.el || !document.contains(H.el) || !H.el.clientWidth) return;
    if (H.raf) { cancelAnimationFrame(H.raf); H.raf = 0; H.m = H.to; H.then = null; }
    layout(); paint(); H.s = H.at[H.m] || 0; draw(0); mark();
  }
  function unmount() { if (H.raf) cancelAnimationFrame(H.raf); H.raf = 0; H.el = null; }
  root.BugPathHouse = {
    PORT: PORT, LAND: LAND, room: room, mount: mount, relayout: relayout, unmount: unmount, go: go, finish: finish, KID: KID,
    get here() { return H.m; }, get target() { return H.to; }, get walking() { return !!H.raf; }, get face() { return H.face; }, get land() { return H.land; },
    get frames() { return H.frames; }, test: function () { var p = posAt(H.s); return { x: p[0], y: p[1], s: H.s, at: H.at, m: H.m, to: H.to, face: H.face, walking: !!H.raf, dur: H.dur, land: H.land }; }
  };
})(this);
