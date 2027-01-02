// Pip Knights24 army ui (K2): the shared kit of the army screens. "Oak and Banner" palette (light mode only), one rAF
// loop, map fx events (the rules return events, this draws them), a 3 px shake, kind icons, and faces as SVG data URIs
// built from games/rpg/art/kit.js (RPGArt.face) so no image files are needed. Browser only; loads in node as a no-op.
// Reduced motion: calm() is true, the loop snaps, fx are skipped by the screens, shake is off.
(function (root) {
  'use strict';
  var UI = root.K24UI = root.K24UI || { screens: {} };
  var K = UI.army = UI.army || {};
  // pine = our side (steel blue), red = the Clasp (banner red), moss = ground, gold = crests, powers and commanders.
  var C = K.C = {
    paper: '#f3e8cf', sand: '#e8d9b8', line: '#d4c29c', ink: '#3b2617', soft: '#7a6450',
    pine: '#4b6b8c', pineL: '#7f9bb8', pineD: '#33506d', moss: '#5f8a3a', mossL: '#8fb46a', mossD: '#3f6125', gold: '#d8a43a',
    red: '#b8392c', redL: '#d9705f', redD: '#842519', steel: '#9aa3a8', steelL: '#d3d9dc', steelD: '#5f696f',
    skin: '#f3d2b6', white: '#fffaf0'
  };
  K.calm = function () {
    var d = root.document && root.document.documentElement;   // html.fx-off: the app's Effects switch is off (K24UI.fxSync)
    return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) || !!root.K24_STILL || !!(d && d.classList.contains('fx-off'));
  };
  K.rnd = function (i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  K.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  K.out = function (p) { p = K.clamp(p, 0, 1); return 1 - (1 - p) * (1 - p) * (1 - p); };
  K.env = function (age, rise, fall) {   // living-ui envelope: rise fast, fall slower
    if (age < 0) return 0;
    if (age < rise) { var u = age / rise; return u * u * (3 - 2 * u); }
    var d = (age - rise) / fall; return d >= 1 ? 0 : 1 - d * d * (3 - 2 * d);
  };
  K.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  K.fit = function (cv, w, h) {
    var dpr = Math.min(2, root.devicePixelRatio || 1);
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    return dpr;
  };
  // One rAF loop; tick(dt, T) returns true while anything still moves. kick() wakes it.
  K.loop = function (tick) {
    var on = false, last = 0, T = 0, dead = false;
    function f(t) {
      if (dead) return;
      var dt = last ? Math.min(1 / 30, (t - last) / 1000) : 1 / 60; last = t; T += dt;
      if (root.document.hidden) { on = false; last = 0; return; }
      if (tick(dt, T)) root.requestAnimationFrame(f); else { on = false; last = 0; }
    }
    return { kick: function () { if (!on && !dead) { on = true; last = 0; root.requestAnimationFrame(f); } }, stop: function () { dead = true; } };
  };
  // Names shown to the player: K3's people table when it has the id, else the id with a capital.
  K.name = function (D, id) { var p = D.people && D.people[id]; return p && p.name ? p.name : String(id).charAt(0).toUpperCase() + String(id).slice(1); };

  // ---------- fx events ----------
  K.fx = [];
  K.push = function (type, x, y, life, o) {
    var f = o || {}; f.type = type; f.x = x; f.y = y; f.life = life; f.t = life; f.delay = f.delay || 0;
    K.fx.push(f); if (K.fx.length > 48) K.fx.shift(); return f;
  };
  K.age = function (dt) {
    for (var i = K.fx.length - 1; i >= 0; i--) { var f = K.fx[i]; if (f.delay > 0) { f.delay -= dt; continue; } f.t -= dt; if (f.t <= 0) K.fx.splice(i, 1); }
    return K.fx.length > 0;
  };
  K.shakeT = 0; K.shakeAmt = 0; K.shakeLife = 1;
  K.shake = function (a, s) { if (K.calm()) return; K.shakeAmt = Math.min(3, a); K.shakeT = s; K.shakeLife = s; };
  K.shakeXY = function (dt, T) {
    if (K.shakeT <= 0) return [0, 0];
    K.shakeT -= dt; var k = K.clamp(K.shakeT / K.shakeLife, 0, 1) * K.shakeAmt;
    return [Math.sin(T * 91) * k, Math.cos(T * 73) * k];
  };
  function star(g, x, y, R, r, n) {
    g.beginPath();
    for (var i = 0; i < n * 2; i++) { var a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath();
  }
  K.star = star;
  var DRAW = {
    spark: function (g, f, p) {
      var n = 9, r = 6 + 40 * K.out(p);
      g.globalAlpha = 1 - p; g.lineCap = 'round';
      for (var i = 0; i < n; i++) {
        var ang = i / n * Math.PI * 2 + K.rnd(i + f.x) * 0.5, l = r * (0.6 + K.rnd(i * 3 + f.y) * 0.6);
        g.strokeStyle = i % 3 ? (f.col || C.red) : C.ink; g.lineWidth = 3 * (1 - p) + 1;
        g.beginPath(); g.moveTo(f.x + Math.cos(ang) * l * 0.35, f.y + Math.sin(ang) * l * 0.35); g.lineTo(f.x + Math.cos(ang) * l, f.y + Math.sin(ang) * l); g.stroke();
      }
      var c = 14 * K.env(p * f.life, 0.05, 0.25);
      if (c > 0.5) { g.globalAlpha = 1; star(g, f.x, f.y, c, c * 0.4, 4); g.fillStyle = C.white; g.fill(); g.lineWidth = 2; g.strokeStyle = C.ink; g.stroke(); }
    },
    ring: function (g, f, p) {
      g.globalAlpha = (1 - p) * 0.9; g.strokeStyle = f.col || C.ink; g.lineWidth = 3 * (1 - p) + 0.5;
      g.beginPath(); g.arc(f.x, f.y, (f.r0 || 6) + (f.r || 40) * K.out(p), 0, 7); g.stroke();
    },
    num: function (g, f, p) {
      var y = f.y - 34 * K.out(p), s = 1 + 0.35 * K.env(p * f.life, 0.06, 0.2);
      g.globalAlpha = p > 0.75 ? (1 - p) / 0.25 : 1;
      g.font = '800 ' + Math.round((f.size || 20) * s) + 'px system-ui, sans-serif'; g.textAlign = 'center';
      g.lineWidth = 4; g.strokeStyle = C.white; g.strokeText(f.text, f.x, y); g.fillStyle = f.col || C.red; g.fillText(f.text, f.x, y);
    },
    dust: function (g, f, p) {
      for (var i = 0; i < 7; i++) {
        var a = K.rnd(i + f.x * 0.1) * Math.PI - Math.PI, d = 8 + 26 * K.out(p) * (0.5 + K.rnd(i * 7));
        g.globalAlpha = (1 - p) * 0.55; g.fillStyle = i % 2 ? C.line : C.sand;
        g.beginPath(); g.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.4, 4 + 6 * p, 0, 7); g.fill();
      }
    },
    slash: function (g, f, p) {
      var a = K.env(p * f.life, 0.04, 0.22); if (a <= 0) return;
      g.globalAlpha = a; g.strokeStyle = f.col || C.ink; g.lineCap = 'round'; g.lineWidth = 5;
      g.beginPath(); g.arc(f.x, f.y, f.r || 30, -2.2, -2.2 + 1.8 * K.out(Math.min(1, p * 3))); g.stroke();
      g.strokeStyle = C.white; g.lineWidth = 2; g.stroke();
    },
    arrow: function (g, f, p) {
      var q = K.clamp(p * 1.25, 0, 1); if (p > 0.8) return;
      for (var k = 0; k < 3; k++) {
        var qq = K.clamp(q - k * 0.08, 0, 1), dy = (k - 1) * 6;
        var x = f.x + (f.tx - f.x) * qq, y = f.y + dy + (f.ty - f.y) * qq - Math.sin(qq * Math.PI) * 28;
        var x2 = f.x + (f.tx - f.x) * (qq + 0.03), y2 = f.y + dy + (f.ty - f.y) * (qq + 0.03) - Math.sin((qq + 0.03) * Math.PI) * 28;
        g.save(); g.translate(x, y); g.rotate(Math.atan2(y2 - y, x2 - x)); g.strokeStyle = C.ink; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(-9, 0); g.lineTo(5, 0); g.stroke(); g.fillStyle = C.ink; g.beginPath(); g.moveTo(7, 0); g.lineTo(3, -2.5); g.lineTo(3, 2.5); g.fill(); g.restore();
      }
    },
    fire: function (g, f, p) {
      for (var i = 0; i < 4; i++) {
        var q = K.clamp(p * 1.6 - i * 0.12, 0, 1), x = f.x + (i - 1.5) * 10, y = f.y - 70 * (1 - q);
        if (q < 1) { g.globalAlpha = 1; g.fillStyle = i % 2 ? C.red : C.redL; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1; g.stroke(); }
      }
      var b = K.env(p * f.life - 0.35, 0.06, 0.4);
      if (b > 0) { g.globalAlpha = b * 0.8; g.fillStyle = C.redL; g.beginPath(); g.arc(f.x, f.y, 26 * b, 0, 7); g.fill(); g.strokeStyle = C.red; g.lineWidth = 2; g.stroke(); }
    }
  };
  K.drawFx = function (g) {
    for (var i = 0; i < K.fx.length; i++) { var f = K.fx[i]; if (f.delay > 0) continue; g.save(); (DRAW[f.type] || function () {})(g, f, 1 - f.t / f.life); g.restore(); }
  };
  // Kind icons on tokens (foot: spear + shield, horse: head, bow, rune star, cart, gate).
  K.typeIcon = function (g, x, y, s, type, col) {
    g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col || C.ink; g.fillStyle = col || C.ink; g.lineWidth = 1.8; g.lineCap = 'round'; g.lineJoin = 'round';
    if (type === 'foot') { g.beginPath(); g.moveTo(-6, 7); g.lineTo(6, -7); g.stroke(); g.beginPath(); g.moveTo(6, -7); g.lineTo(2, -6); g.lineTo(5, -3); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-4, -6); g.lineTo(4, -6); g.lineTo(4, 1); g.quadraticCurveTo(0, 7, -4, 1); g.closePath(); g.stroke(); }
    else if (type === 'horse') { g.beginPath(); g.moveTo(-6, 7); g.lineTo(-5, 0); g.quadraticCurveTo(-4, -5, 1, -6); g.lineTo(4, -8); g.lineTo(5, -5); g.lineTo(7, -2); g.lineTo(5, 0); g.lineTo(2, -1); g.lineTo(1, 7); g.stroke(); }
    else if (type === 'bow') { g.beginPath(); g.arc(-3, 0, 8, -1.2, 1.2); g.stroke(); g.beginPath(); g.moveTo(-0.3, -7.5); g.lineTo(-0.3, 7.5); g.stroke(); g.beginPath(); g.moveTo(-6, 0); g.lineTo(7, 0); g.stroke(); g.beginPath(); g.moveTo(8, 0); g.lineTo(5, -2.5); g.lineTo(5, 2.5); g.fill(); }
    else if (type === 'rune') { star(g, 0, -1, 7, 2.8, 4); g.stroke(); g.beginPath(); g.arc(0, -1, 1.6, 0, 7); g.fill(); g.beginPath(); g.moveTo(-5, 7); g.lineTo(5, 7); g.stroke(); }
    else if (type === 'cart') { g.strokeRect(-7, -5, 14, 8); g.beginPath(); g.arc(-4, 5, 2.5, 0, 7); g.arc(4, 5, 2.5, 0, 7); g.stroke(); }
    else if (type === 'gate') { g.strokeRect(-7, -7, 14, 14); g.beginPath(); g.moveTo(-2.5, -7); g.lineTo(-2.5, 7); g.moveTo(2.5, -7); g.lineTo(2.5, 7); g.moveTo(-7, 0); g.lineTo(7, 0); g.stroke(); }
    g.restore();
  };

  // ---------- faces (RPGArt kit, themed in Oak and Banner by the page) ----------
  // look: { skin, hair, coat }. mood: flat | smile | sad | open. flip: face left. Returns a data: URI (cached).
  var FOE = { skin: '#e8bf98', hair: '#3e1c13', coat: '#b8392c' }, cache = {};
  K.look = function (D, id, side, F) {
    if (F && F.look) return F.look;
    var r = D.army.roles[id];
    if (r && r.look && side !== 1) return r.look;
    return FOE;
  };
  K.face = function (look, mood, flip) {
    var key = JSON.stringify(look) + mood + (flip ? 1 : 0);
    if (cache[key]) return cache[key];
    var A = root.RPGArt, svg;
    if (A && A.face) {
      var hair = A.sh('M26 44 C22 20 34 10 48 10 C62 10 74 20 72 44 C68 32 60 26 48 26 C38 26 30 32 26 44z', look.hair || C.ink, { ex: 0, w: 2 });
      var body = A.face(look.skin || C.skin, mood || 'flat', look.coat || C.pine) + hair;
      svg = A.wrap('0 0 96 120', flip ? '<g transform="translate(96 0) scale(-1 1)">' + body + '</g>' : body);
      return (cache[key] = A.uri(svg));
    }
    svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 120"><path d="M18 120 Q16 90 34 86 L62 86 Q80 90 78 120z" fill="' + (look.coat || C.pine) + '" stroke="' + C.ink + '" stroke-width="2.6"/>' +
      '<circle cx="48" cy="46" r="26" fill="' + (look.skin || C.skin) + '" stroke="' + C.ink + '" stroke-width="2.6"/><path d="M24 40 Q30 16 48 16 Q66 16 72 40 Q60 28 48 28 Q36 28 24 40z" fill="' + (look.hair || C.ink) + '" stroke="' + C.ink + '" stroke-width="2"/>' +
      '<circle cx="40" cy="48" r="2.6" fill="' + C.ink + '"/><circle cx="56" cy="48" r="2.6" fill="' + C.ink + '"/></svg>';
    return (cache[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  };
  K.img = function (uri, cls, alt) { return '<img class="' + (cls || 'k24a-pt') + '" src="' + uri + '" alt="' + K.esc(alt || '') + '"' + (alt ? '' : ' aria-hidden="true"') + '>'; };
  if (typeof module !== 'undefined' && module.exports) module.exports = UI;
})(typeof window !== 'undefined' ? window : globalThis);
