// Bug Path UI: the house map on Home (v1.169.0, design offline-apps-design/bug-path-2/house-map). The 6 worlds are
// rooms of one house, top to bottom: the Roof, the Attic, the Desk (a study), the Kitchen, the Garage, the Garden (the
// yard). Each room's 5 stages are spots on a dashed path; stairs in the side walls join the rooms into one walk.
// A kid stands on a spot and walks the path to the spot you tap (faster the further it goes, 1.5 s at most), facing
// the way it moves. The rooms keep DOM order 1-6 (the order you play them); CSS order stacks them as the house.
// Drawing: each room's scene and the walls are built once a render and size (house.js room(), from ui/bg.js BugPathBG.kit); only the kid moves,
// and its loop stops when it stands. Reduced motion: the kid jumps. No DOM in the state: { s, s0, s1, t, dur, face }.
// Loaded after ui/bg.js and before ui/home.js (Home calls BugPathHouse.mount after each render).
(function (root) {
  'use strict';
  var VIS = [6, 4, 1, 3, 5, 2];   // top to bottom
  // the side a room's path comes in by and leaves by (the stairs alternate sides); FIRST: the side stage 1 sits on
  var SIDE = { 6: [null, 'R'], 4: ['R', 'L'], 1: ['L', 'R'], 3: ['R', 'L'], 5: ['L', 'R'], 2: ['R', null] };
  var FIRST = { 1: 'L', 2: 'R', 3: 'L', 4: 'L', 5: 'L', 6: 'R' };
  var SX = [0.11, 0.305, 0.5, 0.695, 0.89], SY = [0.66, 0.33, 0.66, 0.33, 0.66], DOOR_Y = 0.5, LIFT = 21, SHAFT = 18;
  var SPEED = 300, MIN_T = 0.28, MAX_T = 1.5;   // px a second; a walk takes 0.28-1.5 s
  function slot(wid, i) { return FIRST[wid] === 'L' ? i : 4 - i; }
  // a stage's spot in its scene, as fractions: [x, y]
  function spotAt(wid, i) { var j = slot(wid, i); return [SX[j], SY[j]]; }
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
  var H = { el: null, pts: [], at: {}, rooms: {}, s: 0, s0: 0, s1: 0, t: 0, dur: 0, face: 1, m: 0, to: 0, raf: 0, last: 0, opts: null, frames: 0 };
  function reduced() { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function off(e, top) { var x = 0, y = 0; while (e && e !== top) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [x, y]; }

  // ---- the chain: one path through every room, top to bottom; at[m] = its length up to stage m's spot
  function layout() {
    var el = H.el, W = el.clientWidth, pts = [], at = {}, rooms = {};
    VIS.forEach(function (wid) {
      var sec = el.querySelector('.world[data-w="' + wid + '"]'), sc = sec && sec.querySelector('.scene'); if (!sc) return;
      var o = off(sc, el), w = sc.clientWidth, h = sc.clientHeight, sd = SIDE[wid], dy = o[1] + h * DOOR_Y;
      var R = { x: o[0], y: o[1], w: w, h: h, pts: [], spots: {}, door: [] };
      var sx = function (side) { return side === 'L' ? SHAFT / 2 : W - SHAFT / 2; };
      if (sd[0]) { pts.push([sx(sd[0]), dy]); R.pts.push([sx(sd[0]) - o[0], h * DOOR_Y]); R.door.push(sd[0]); }
      var ltr = sd[0] ? sd[0] === 'L' : sd[1] === 'R', js = ltr ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0], stg = (H.opts.stages[wid] || []);
      js.forEach(function (j) {
        var i = FIRST[wid] === 'L' ? j : 4 - j, p = [o[0] + SX[j] * w, o[1] + SY[j] * h - LIFT];
        pts.push(p); R.pts.push([SX[j] * w, SY[j] * h]);
        if (stg[i] != null) { pts[pts.length - 1].m = stg[i]; R.spots[stg[i]] = [SX[j] * w, SY[j] * h]; }
      });
      if (sd[1]) { pts.push([sx(sd[1]), dy]); R.pts.push([sx(sd[1]) - o[0], h * DOOR_Y]); R.door.push(sd[1]); }
      R.boss = stg[4] != null ? R.spots[stg[4]] : null;
      rooms[wid] = R;
    });
    var len = 0;
    pts.forEach(function (p, i) { if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); p.s = len; if (p.m != null) at[p.m] = len; });
    H.pts = pts; H.at = at; H.rooms = rooms; H.W = W; H.Ht = el.clientHeight;
  }
  function posAt(s) {
    var P = H.pts; if (!P.length) return [0, 0, 0];
    for (var i = 1; i < P.length; i++) if (P[i].s >= s) { var a = P[i - 1], b = P[i], k = b.s > a.s ? (s - a.s) / (b.s - a.s) : 1; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[0] - a[0]]; }
    var z = P[P.length - 1]; return [z[0], z[1], 0];
  }

  // ---- the walls: stair shafts on both sides, the house walls down to the garage, the yard outside
  function walls() {
    var W = H.W, Ht = H.Ht, s = '', k;
    VIS.forEach(function (wid, n) {
      var R = H.rooms[wid]; if (!R) return;
      var sec = H.el.querySelector('.world[data-w="' + wid + '"]'), top = off(sec, H.el)[1], bot = top + sec.offsetHeight, c = wid === 2 ? '#cfe2b8' : wid === 6 ? '#dfe9ef' : '#d9cfbf';
      s += '<rect x="0" y="' + top + '" width="' + SHAFT + '" height="' + (bot - top) + '" fill="' + c + '"/><rect x="' + (W - SHAFT) + '" y="' + top + '" width="' + SHAFT + '" height="' + (bot - top) + '" fill="' + c + '"/>';
      if (wid !== 2) s += '<path d="M1 ' + top + 'V' + bot + 'M' + (W - 1) + ' ' + top + 'V' + bot + '" stroke="#1b1b1b" stroke-width="2"/>';
      var nx = VIS[n + 1], N = nx && H.rooms[nx];
      if (N) {   // the stairs from this room's door down to the next one's, in that side's shaft
        var side = SIDE[wid][1], y1 = R.y + R.h * DOOR_Y, y2 = N.y + N.h * DOOR_Y, x0 = side === 'L' ? 2 : W - SHAFT + 2, d = '';
        for (k = y1; k < y2; k += 9) d += 'M' + x0 + ' ' + Math.round(k) + 'h' + (SHAFT - 4);
        s += '<rect x="' + (x0 - 1) + '" y="' + Math.round(y1 - 14) + '" width="' + (SHAFT - 2) + '" height="' + Math.round(y2 - y1 + 28) + '" rx="3" fill="#b88a5c" opacity=".35"/>' +
          '<path d="' + d + '" stroke="#6b5536" stroke-width="1.6" opacity=".65"/>';
      }
    });
    var g = H.el.querySelector('.hwalls');
    if (g) g.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + Ht + '" viewBox="0 0 ' + W + ' ' + Ht + '" aria-hidden="true">' + s + '</svg>';
  }
  // one room's scene, built once a render and size, from ui/bg.js's palette and props (BugPathBG.kit). W x H px;
  // pts = the walk path [[x, y]...] (a dashed pencil line); boss = [x, y] of stage 5's spot (its boss touch).
  function room(wid, W, H, pts, boss) {
    var BG = root.BugPathBG, K = BG.kit, P = K.P, G = K.G, T = K.T, rect = K.rect, path = K.path, f = K.f, r = K.r;
    var k = BG.PAL[wid] || BG.PAL[1], s = '', i, x;
    var pt = K.pat(wid, k).replace('id="bpp"', 'id="bph' + wid + '"'), fl = Math.round(H * 0.4);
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
      for (i = 0; i < 9; i++) s += P.tuft(W * (0.05 + i * 0.11), H - 4 - r(i) * 30, 0.7, k);
      s += P.daisy(W * 0.06, H * 0.55) + P.daisy(W * 0.95, H * 0.85);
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
      s += [0, function () { return P.note(bx + 28, by - 6, k, true); }, function () { return P.mound(bx - 26, by + 4, 12) + P.mound(bx + 26, by + 6, 9); },
        function () { return P.pot(bx, by + 18, k); }, function () { return P.web(bx, by - 40, 1, 1, 34, k, 0.4) + P.web(bx, by - 40, -1, 1, 34, k, 0.4); },
        function () { return G(1, P.hazard(by + 16, 60), T(bx - 30, 0)); }, function () { return P.cloud(bx, by - 52, 0.8, 0.55, '#56656f'); }][wid]();
    }
    if (pts && pts.length > 1) s += path('M' + pts.map(function (p) { return f(p[0]) + ' ' + f(p[1]); }).join('L'), k[1], 2).replace('stroke=', 'stroke-dasharray="2 7" stroke-opacity=".55" stroke-linejoin="round" stroke=');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + s + '</svg>';
  }
  function paintScenes() {
    var BG = root.BugPathBG; if (!BG || !BG.kit) return;
    VIS.forEach(function (wid) {
      var R = H.rooms[wid], sec = H.el.querySelector('.world[data-w="' + wid + '"]'), art = sec && sec.querySelector('.sart'); if (!R || !art) return;
      art.innerHTML = room(wid, Math.round(R.w), Math.round(R.h), R.pts.map(function (p) { return [p[0], p[1]]; }), R.boss);
    });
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
    k.style.transform = 'translate(' + Math.round(p[0] - 15) + 'px,' + Math.round(p[1] - 37 + bob) + 'px)';
    var g = k.querySelector('.kid'); g.setAttribute('transform', H.face < 0 ? 'translate(30 0) scale(-1 1)' : '');
    k.querySelector('.lg1').setAttribute('d', 'M13 26l' + (sw * 0.6) + ' 8'); k.querySelector('.lg2').setAttribute('d', 'M17 26l' + (-sw * 0.6) + ' 8');
    k.querySelector('.ar1').setAttribute('d', 'M15 18l' + (4 - sw * 0.5) + ' 6'); k.querySelector('.ar2').setAttribute('d', 'M15 18l' + (-4 + sw * 0.5) + ' 6');
    k.classList.toggle('walking', walking);
  }
  function ease(x) { return x <= 0 ? 0 : x >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x); }
  function tick(now) {
    var dt = H.last ? Math.min(1 / 30, (now - H.last) / 1000) : 0; H.last = now; H.frames++;
    H.t += dt;
    var e = ease(H.t / H.dur); H.s = H.s0 + (H.s1 - H.s0) * e;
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
    if (H.at[m] == null) return false;
    H.to = m; H.then = then || null;
    if (now || reduced()) { if (H.raf) cancelAnimationFrame(H.raf); H.raf = 0; H.s = H.at[m]; draw(0); arrive(); return true; }
    H.s0 = H.s; H.s1 = H.at[m]; H.t = 0;
    H.dur = Math.max(MIN_T, Math.min(MAX_T, Math.abs(H.s1 - H.s0) / SPEED));
    if (Math.abs(H.s1 - H.s0) < 0.5) { H.s = H.s1; draw(0); arrive(); return true; }
    if (!H.raf) { H.last = 0; H.raf = requestAnimationFrame(tick); }
    return true;
  }
  function finish() { if (!H.raf) return; cancelAnimationFrame(H.raf); H.raf = 0; H.s = H.s1; draw(0); arrive(); }

  // opts: { stages: { wid: [map ids] }, spot: map, onArrive(m) }
  function mount(el, opts) {
    if (H.raf) cancelAnimationFrame(H.raf);
    H.el = el; H.opts = opts; H.raf = 0; H.then = null;
    layout(); paintScenes(); walls();
    var m = H.at[opts.spot] != null ? opts.spot : +Object.keys(H.at)[0];
    H.m = H.to = m; H.s = H.at[m] || 0; draw(0); mark();
  }
  function relayout() {
    if (!H.el || !document.contains(H.el)) return;
    if (H.raf) { cancelAnimationFrame(H.raf); H.raf = 0; H.m = H.to; H.then = null; }
    layout(); paintScenes(); walls(); H.s = H.at[H.m] || 0; draw(0); mark();
  }
  root.BugPathHouse = {
    VIS: VIS, spotAt: spotAt, mount: mount, relayout: relayout, go: go, finish: finish, KID: KID,
    get here() { return H.m; }, get target() { return H.to; }, get walking() { return !!H.raf; }, get face() { return H.face; },
    get frames() { return H.frames; }, test: function () { var p = posAt(H.s); return { x: p[0], y: p[1], s: H.s, at: H.at, m: H.m, to: H.to, face: H.face, walking: !!H.raf, dur: H.dur }; }
  };
})(this);
