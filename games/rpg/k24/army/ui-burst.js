// Pip Knights24 army ui (K2): a power's comic-panel burst (rpg-cutscenes "manga burst", 3.8 s, Oak and Banner palette).
// Panel 1 slams with the first seat's face and part, panel 2 the second seat, panel 3 the foe and the effect, then the
// sound word stamps across. Played by the shared games/rpg/ui/cut-player.js (RPGCut, read-only) when the page loads it;
// without it, and under reduced motion, it shows the one still panel (all three panels + the word): tap to go on.
// Tap / Enter / Space / Escape skips. K24UI.army.burst(D, pid, foeLook, onEnd, o) -> { close }. Seen: st.cuts['power_' + pid].
(function (root) {
  'use strict';
  var UI = root.K24UI = root.K24UI || { screens: {} };
  var K = UI.army = UI.army || {};
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function art(D, cur) {
    var C = K.C, INK = C.ink;
    function wrap(vb, s) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" preserveAspectRatio="none" aria-hidden="true">' + s + '</svg>'; }
    function face(look, mood, x, y, w, h, flip) { return '<image href="' + K.face(look, mood, flip) + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>'; }
    function rays(cx, cy, n, col, seed) {
      var s = '';
      for (var i = 0; i < n; i++) { var a = i / n * 6.2832 + rnd(i + seed) * 0.2, b = a + 0.05 + rnd(i + seed + 7) * 0.05;
        s += '<path d="M' + cx + ' ' + cy + ' L' + (cx + Math.cos(a) * 600).toFixed(0) + ' ' + (cy + Math.sin(a) * 600).toFixed(0) + ' L' + (cx + Math.cos(b) * 600).toFixed(0) + ' ' + (cy + Math.sin(b) * 600).toFixed(0) + 'z" fill="' + col + '"/>'; }
      return s;
    }
    function panel(id, pts, inner) {
      var poly = 'M' + pts.join(' L') + 'z', off = pts.map(function (p) { var q = p.split(','); return (+q[0] + 6) + ',' + (+q[1] + 6); });
      return wrap('0 0 390 693', '<path d="M' + off.join(' L') + 'z" fill="' + INK + '"/><clipPath id="' + id + '"><path d="' + poly + '"/></clipPath><g clip-path="url(#' + id + ')">' + inner + '</g>' +
        '<path d="' + poly + '" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>');
    }
    function P(d, fill, w) { return '<path d="' + d + '" fill="' + (fill || 'none') + '" stroke="' + INK + '" stroke-width="' + (w || 3) + '" stroke-linejoin="round" stroke-linecap="round"/>'; }
    function star(x, y, R, r, fill) { var d = ''; for (var i = 0; i < 8; i++) { var a = i / 8 * 6.2832 - 1.5708, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } return P(d + 'z', fill || C.gold, 2.4); }
    function motif(kind, x, y, col) {
      if (kind === 'rune') return '<circle cx="' + x + '" cy="' + y + '" r="34" fill="' + col + '" opacity=".35"/>' + star(x, y, 30, 11, C.gold) + '<circle cx="' + x + '" cy="' + y + '" r="6" fill="' + C.white + '" stroke="' + INK + '" stroke-width="2"/>';
      if (kind === 'bow') return P('M' + (x - 20) + ' ' + (y - 60) + ' Q' + (x + 40) + ' ' + y + ' ' + (x - 20) + ' ' + (y + 60), 'none', 5) + P('M' + (x - 20) + ' ' + (y - 60) + ' L' + (x - 20) + ' ' + (y + 60), 'none', 2) +
        P('M' + (x - 30) + ' ' + y + ' L' + (x + 70) + ' ' + y, 'none', 4) + P('M' + (x + 82) + ' ' + y + ' l-16 -8 v16z', col);
      if (kind === 'horse') { var s = ''; for (var i = 0; i < 7; i++) s += P('M' + (x - 80 + rnd(i) * 30) + ' ' + (y - 50 + i * 16) + ' h' + (60 + rnd(i + 4) * 50), 'none', 3); return s + P('M' + (x + 10) + ' ' + (y + 50) + ' l10 -40 q8 -30 34 -34 l14 -12 l6 12 l14 14 l-10 8 l-14 -6 l-6 58z', C.pineL, 3); }
      if (kind === 'supply') return P('M' + (x - 40) + ' ' + (y - 4) + ' h80 l-8 46 h-64z', C.steel) + P('M' + (x - 46) + ' ' + (y - 8) + ' h92', 'none', 5) +
        P('M' + (x - 18) + ' ' + (y - 20) + ' q-10 -16 0 -30 q10 -14 0 -28 M' + (x + 8) + ' ' + (y - 20) + ' q-10 -16 0 -30 q10 -14 0 -28', 'none', 3);
      if (kind === 'scout') return P('M' + (x - 50) + ' ' + (y + 10) + ' l90 -34 l8 18 l-90 34z', C.gold) + '<circle cx="' + (x + 48) + '" cy="' + (y - 16) + '" r="12" fill="' + C.pineL + '" stroke="' + INK + '" stroke-width="3"/>';
      return P('M' + (x + 40) + ' ' + (y - 80) + ' L' + (x - 30) + ' ' + (y + 70), 'none', 5) + P('M' + (x + 40) + ' ' + (y - 80) + ' l-16 6 l10 12z', C.steelL) +
        P('M' + (x - 36) + ' ' + (y - 40) + ' h64 v34 q0 40 -32 56 q-32 -16 -32 -56z', col) + star(x - 4, y, 9, 4, C.gold);
    }
    function effect(type, col, pid) {
      var s = '', i;
      if (type === 'area' && pid === 'stoneRain') {
        for (i = 0; i < 9; i++) { var sx = 30 + rnd(i + 5) * 320, sy = 470 + rnd(i + 1) * 170, r = 14 + rnd(i + 3) * 16;
          s += P('M' + (sx - r) + ' ' + sy + ' l' + r * 0.6 + ' ' + (-r) + ' h' + r + ' l' + r * 0.5 + ' ' + r * 0.8 + ' l' + (-r * 0.5) + ' ' + r + ' h' + (-r) + 'z', i % 2 ? C.steel : C.sand, 3); }
      } else if (type === 'area' || (type === 'mult' && pid === 'arrowStorm')) {
        for (i = 0; i < 14; i++) { var x = 30 + rnd(i + 2) * 330, y = 460 + rnd(i + 9) * 150;
          s += P('M' + x + ' ' + y + ' l-25 -50', 'none', 3) + P('M' + x + ' ' + y + ' l-2 -14 l-10 6z', type === 'area' ? C.red : C.white, 2); }
        if (type === 'area') for (i = 0; i < 7; i++) { var fx = 30 + i * 56; s += P('M' + fx + ' 690 q-12 -40 10 -70 q4 30 22 30 q4 -22 -4 -40 q30 30 14 80z', i % 2 ? C.red : C.gold, 3); }
      } else if (type === 'mult') {
        for (i = 0; i < 10; i++) s += P('M0 ' + (470 + i * 22) + ' h' + (120 + rnd(i) * 160), 'none', 3);
        s += P('M120 680 l20 -90 q14 -56 70 -66 l30 -26 l12 26 l30 28 l-20 16 l-30 -12 l-14 124z', C.pine, 4);
      } else if (type === 'shred') {
        s += P('M150 470 h120 v70 q0 80 -60 120 q-60 -40 -60 -120z', C.steelL, 4) + P('M212 470 l-14 50 l22 30 l-20 40 l10 70', 'none', 5) + star(212, 530, 30, 10, C.gold);
      } else if (type === 'half') {
        for (i = 0; i < 6; i++) s += P('M' + (24 + i * 60) + ' 560 h52 v50 q0 44 -26 66 q-26 -22 -26 -66z', i % 2 ? C.pine : C.moss, 3) + star(50 + i * 60, 600, 8, 3, C.gold);
      } else if (type === 'heal') {
        s += P('M120 560 h150 l-16 100 h-118z', C.steel, 4) + P('M108 552 h174', 'none', 7);
        for (i = 0; i < 3; i++) s += P('M' + (160 + i * 34) + ' 540 q-14 -24 0 -44 q14 -20 0 -40', 'none', 4);
      }
      return s;
    }
    var Pw = D.army.powers[cur.pid], col = Pw.colour, ra = D.army.roles[cur.a] || {}, rb = D.army.roles[cur.b] || {};
    var A = { cut: {} };
    A.cut.paper = function () { return wrap('0 0 390 693', '<rect width="390" height="693" fill="' + C.paper + '"/><rect x="10" y="10" width="370" height="673" fill="none" stroke="' + C.line + '" stroke-width="2" stroke-dasharray="7 6"/>'); };
    A.cut.p1 = function () { return panel('k24p1', ['12,14', '378,14', '378,196', '12,240'], '<rect width="390" height="260" fill="' + C.sand + '"/>' + rays(110, 130, 26, C.white, 1) + motif(ra.role, 290, 120, col) + face(K.look(D, cur.a, 0), 'open', 18, 30, 180, 214)); };
    A.cut.p2 = function () { return panel('k24p2', ['12,252', '378,208', '378,420', '12,436'], '<rect y="200" width="390" height="240" fill="' + C.pineL + '"/>' + rays(280, 330, 22, 'rgba(255,250,240,.6)', 4) + motif(rb.role, 110, 330, col) + face(K.look(D, cur.b, 0), 'flat', 196, 222, 180, 214, true)); };
    A.cut.p3 = function () { return panel('k24p3', ['12,448', '378,432', '378,680', '12,680'], '<rect y="420" width="390" height="273" fill="' + col + '"/>' + rays(195, 580, 30, 'rgba(255,250,240,.28)', 9) + face(cur.foe, Pw.aim === 'self' ? 'smile' : 'sad', 110, 452, 170, 210) + effect(Pw.effect.type, col, cur.pid)); };
    A.cut.sfx = function () {
      var w = K.esc(Pw.word), fs = Pw.word.length > 13 ? 40 : 50;
      var t = function (dx, dy, f) { return '<text x="' + (8 + dx) + '" y="' + (74 + dy) + '" font-family="system-ui,sans-serif" font-weight="900" font-style="italic" font-size="' + fs + '" fill="' + f + '" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round" paint-order="stroke">' + w + '</text>'; };
      return wrap('0 0 360 110', t(6, 6, INK) + t(3, 3, C.gold) + t(0, 0, C.white));
    };
    return A;
  }
  function slam(t) { return [[0, { o: 0 }], [t, { o: 1, sx: 1.2, sy: 1.2 }], [t + 1 / 12, { sx: 0.97, sy: 0.97 }], [t + 2 / 12, { sx: 1, sy: 1 }]]; }
  K.burstScene = function (D, pid) {
    var Pw = D.army.powers[pid];
    return {
      id: 'power_' + pid, w: 390, h: 693, len: 3.8, out: 0.33, stills: [3.0],
      aria: 'Power: ' + K.name(D, Pw.pair[0]) + ' and ' + K.name(D, Pw.pair[1]) + ' cast ' + Pw.name + '.',
      cam: [[0, 195, 346.5, 1]], shake: [[0.15, 0.17, 3], [1.0, 0.17, 3], [1.85, 0.25, 3], [2.2, 0.17, 2]], dips: [[1.85, Pw.colour]],
      layers: [
        { id: 'paper', flat: 1, art: 'cut.paper', screen: 1, x: 0, y: 0, w: 390, h: 693 },
        { id: 'p1', art: 'cut.p1', screen: 1, x: 0, y: 0, w: 390, h: 693, ox: 195, oy: 127, keys: slam(0.15) },
        { id: 'p2', art: 'cut.p2', screen: 1, x: 0, y: 0, w: 390, h: 693, ox: 195, oy: 330, keys: slam(1.0) },
        { id: 'p3', art: 'cut.p3', screen: 1, x: 0, y: 0, w: 390, h: 693, ox: 195, oy: 560, keys: slam(1.85) },
        { id: 'sfx', art: 'cut.sfx', screen: 1, x: 18, y: 566, w: 360, h: 110, ox: 180, oy: 55,
          keys: [[0, { o: 0 }], [2.2, { o: 1, sx: 1.5, sy: 1.5, r: -8 }], [2.2 + 1 / 12, { sx: 0.95, sy: 0.95, r: -6 }], [2.2 + 2 / 12, { sx: 1, sy: 1, r: -7 }], [2.75, { r: -6 }], [2.9, { r: -7 }], [3.25, { r: -6 }]] }
      ]
    };
  };
  // Play a power's burst over the page. foeLook: the target's look (self powers: the caster's). o: { calm, st }.
  K.burst = function (D, pid, foeLook, onEnd, o) {
    o = o || {};
    var doc = root.document, Pw = D.army.powers[pid], cur = { pid: pid, a: Pw.pair[0], b: Pw.pair[1], foe: foeLook || K.look(D, null, 1) };
    var calm = o.calm != null ? o.calm : K.calm(), A = art(D, cur), S = K.burstScene(D, pid), Cut = root.RPGCut, done = false, Pl = null, old = null;
    var wrapEl = doc.createElement('div'); wrapEl.className = 'k24a-burst cs-wrap';
    var s = Math.min(1, (root.innerWidth - 16) / 390, (root.innerHeight - 16) / 693);
    wrapEl.innerHTML = '<div class="cs-fit" style="width:' + Math.round(390 * s) + 'px;height:' + Math.round(693 * s) + 'px"><div class="cs-stage' + (calm || !Cut ? ' calm' : '') + '" tabindex="0" role="img" style="--cs-s:' + s + '" aria-label="' + K.esc(S.aria) + '">' +
      '<span class="cs-skip">Tap to skip</span><span class="cs-still">Still · tap to go on</span></div></div>';
    doc.body.appendChild(wrapEl);
    var stage = wrapEl.querySelector('.cs-stage');
    if (Cut && Cut.play) {
      old = Cut.artRoot; Cut.artRoot = A;
      Pl = Cut.play(stage, S, { style: 'anime', onEnd: finish });
      var inn = stage.querySelector('.cs-in'); if (inn) stage.insertBefore(inn, stage.firstChild);
    } else {
      // no shared player on this page: a plain still of the four layers, scaled to fit
      var still = doc.createElement('div'); still.className = 'k24a-still';
      still.innerHTML = ['paper', 'p1', 'p2', 'p3'].map(function (k) { return '<div class="k24a-layer">' + A.cut[k]() + '</div>'; }).join('') + '<div class="k24a-layer k24a-sfx">' + A.cut.sfx() + '</div>';
      stage.insertBefore(still, stage.firstChild);
    }
    if (o.st) { o.st.cuts = o.st.cuts || {}; o.st.cuts['power_' + pid] = true; }
    function finish() {
      if (done) return; done = true;
      if (Pl && Pl.stop) Pl.stop();
      if (Cut && old !== null) Cut.artRoot = old;
      root.setTimeout(function () { if (wrapEl.parentNode) wrapEl.parentNode.removeChild(wrapEl); if (onEnd) onEnd(); }, calm ? 0 : 120);
    }
    function tap() { if (!Pl || Pl.tap(calm || false) === false) finish(); }
    stage.addEventListener('click', tap);
    stage.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); tap(); } });
    if (Pl) Pl.start(calm);
    stage.focus();
    return { stage: stage, close: finish };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = UI;
})(typeof window !== 'undefined' ? window : globalThis);
