// Pip Knights24 army ui (K2): the canvas war map. Board art cached once per battle, camera (drag, pinch, wheel, + / - /
// all buttons), mini-map (tap or drag to jump), tokens (commanders ringed gold, guards with a notched steel rim, seats as
// gold dots, a gold star while a power is unused), reach and target rings, the foe plan arrows, a keyboard cursor
// (arrows move, Enter taps, + / - zoom, Escape clears). Browser only. Used by ui-battle.js (K24UI.screens.army).
// S (the screen's state): { D, A (live), view (what is drawn, a copy while events replay), sel, aim, pick, inspect, kb,
//   plan (events), busy, onTap(cell), onEsc() }. makeMap(S, el) -> { kick, resize, centerOn, fit, zoomBy, cxy, stop }.
(function (root) {
  'use strict';
  var UI = root.K24UI = root.K24UI || { screens: {} };
  var K = UI.army = UI.army || {};
  var TS = 48;
  K.TS = TS;
  K.makeMap = function (S, el) {
    var RPG = root.RPG, D = S.D, C = K.C, H = RPG.k24ArmyHelpers, B = D.army.battles[S.A.battle];
    var WW = B.cols * TS, WH = B.rows * TS, cv = el.field, mini = el.mini, fw = el.wrap;
    var g = cv.getContext('2d'), mg = mini.getContext('2d'), vw = 0, vh = 0, dpr = 1, MW = 84, MH = Math.round(84 * B.rows / B.cols);
    var cam = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1 }, disp = {}, boardImg = buildBoard();
    function gr(c, r) { return B.map[r] ? B.map[r][c] || '~' : '~'; }
    function buildBoard() {
      var c = root.document.createElement('canvas'), Sx = 2; c.width = WW * Sx; c.height = WH * Sx;
      var b = c.getContext('2d'); b.scale(Sx, Sx);
      function tri(x, y, w, h, col) { b.fillStyle = col; b.strokeStyle = C.ink; b.lineWidth = 1.6; b.beginPath(); b.moveTo(x, y - h); b.lineTo(x + w / 2, y); b.lineTo(x - w / 2, y); b.closePath(); b.fill(); b.stroke(); }
      for (var r = 0; r < B.rows; r++) for (var q = 0; q < B.cols; q++) {
        var x = q * TS, y = r * TS, t = B.map[r][q], i = r * 31 + q, k;
        b.fillStyle = (q + r) % 2 ? '#e8d9b8' : '#ecdfc1'; b.fillRect(x, y, TS, TS);
        if (t === '.' || t === 'h') { b.strokeStyle = C.mossL; b.lineWidth = 1.2; for (k = 0; k < 3; k++) { var gx = x + 6 + K.rnd(i * 3 + k) * 34, gy = y + 10 + K.rnd(i * 7 + k) * 30; b.beginPath(); b.moveTo(gx, gy); b.lineTo(gx + 2, gy - 5); b.moveTo(gx + 4, gy); b.lineTo(gx + 6, gy - 4); b.stroke(); } }
        if (t === 'r') { b.fillStyle = '#d9c49a'; b.fillRect(x, y + 12, TS, TS - 24); b.strokeStyle = 'rgba(59,38,23,.25)'; b.lineWidth = 1; b.beginPath(); b.moveTo(x, y + 12); b.lineTo(x + TS, y + 12); b.moveTo(x, y + TS - 12); b.lineTo(x + TS, y + TS - 12); b.stroke(); }
        if (t === 'm') { b.fillStyle = 'rgba(127,155,184,.35)'; b.fillRect(x, y, TS, TS); b.strokeStyle = C.mossD; b.lineWidth = 1.4; for (k = 0; k < 4; k++) { var rx = x + 6 + K.rnd(i * 5 + k) * 36, ry = y + 14 + K.rnd(i * 9 + k) * 26; b.beginPath(); b.moveTo(rx, ry); b.lineTo(rx - 2, ry - 9); b.moveTo(rx + 3, ry); b.lineTo(rx + 4, ry - 8); b.stroke(); } }
        if (t === 'w') { b.fillStyle = 'rgba(95,138,58,.22)'; b.fillRect(x, y, TS, TS); tri(x + 14, y + 26, 18, 20, C.moss); tri(x + 32, y + 22, 20, 22, C.mossL); tri(x + 24, y + 42, 18, 18, C.moss); }
        if (t === 'h') { b.fillStyle = '#d9c59b'; b.strokeStyle = C.ink; b.lineWidth = 1.6; b.beginPath(); b.moveTo(x + 4, y + 40); b.quadraticCurveTo(x + 24, y + 6, x + 44, y + 40); b.closePath(); b.fill(); b.stroke(); }
        if (t === '~' || t === '=') { b.fillStyle = C.pineL; b.fillRect(x, y, TS, TS); b.strokeStyle = 'rgba(255,250,240,.8)'; b.lineWidth = 1.5;
          for (k = 0; k < 2; k++) { var wy = y + 14 + k * 18 + K.rnd(i + k) * 4; b.beginPath(); b.moveTo(x + 6, wy); b.quadraticCurveTo(x + 14, wy - 4, x + 22, wy); b.quadraticCurveTo(x + 30, wy + 4, x + 38, wy); b.stroke(); } }
        if (t === '=') { b.fillStyle = '#b48a5a'; b.strokeStyle = C.ink; b.lineWidth = 1.4; b.fillRect(x, y + 8, TS, TS - 16); b.strokeRect(x, y + 8, TS, TS - 16); for (k = 1; k < 5; k++) { b.beginPath(); b.moveTo(x + k * 9.6, y + 8); b.lineTo(x + k * 9.6, y + TS - 8); b.stroke(); } }
        if (t === 'f' || t === 'k') { b.fillStyle = t === 'k' ? '#d8cfbd' : '#c9c2b2'; b.strokeStyle = C.ink; b.lineWidth = 1.6; b.fillRect(x + 4, y + 10, TS - 8, TS - 14); b.strokeRect(x + 4, y + 10, TS - 8, TS - 14);
          for (k = 0; k < 4; k++) { b.fillRect(x + 4 + k * 11, y + 4, 7, 7); b.strokeRect(x + 4 + k * 11, y + 4, 7, 7); }
          if (t === 'k') { b.fillStyle = C.gold; K.star(b, x + 24, y + 28, 7, 3, 5); b.fill(); b.stroke(); } }
        if (t === 'W') { b.fillStyle = '#bdb4a2'; b.strokeStyle = C.ink; b.lineWidth = 1.4; for (k = 0; k < 3; k++) for (var m = 0; m < 3; m++) { b.fillRect(x + 2 + m * 15 + (k % 2) * 6, y + 4 + k * 14, 13, 12); b.strokeRect(x + 2 + m * 15 + (k % 2) * 6, y + 4 + k * 14, 13, 12); } }
        if (t === 'X') { b.fillStyle = '#a89a86'; b.fillRect(x, y, TS, TS); b.fillStyle = '#8c7e6a'; b.strokeStyle = C.ink; b.lineWidth = 1.6; b.beginPath(); b.moveTo(x + 4, y + 42); b.lineTo(x + 16, y + 10); b.lineTo(x + 26, y + 24); b.lineTo(x + 34, y + 6); b.lineTo(x + 46, y + 42); b.closePath(); b.fill(); b.stroke(); }
      }
      b.strokeStyle = C.ink; b.lineWidth = 2;
      var wet = function (a, z) { var t = gr(a, z); return t === '~' || t === '='; };
      for (var r2 = 0; r2 < B.rows; r2++) for (var q2 = 0; q2 < B.cols; q2++) {
        if (!wet(q2, r2)) continue;
        if (q2 > 0 && !wet(q2 - 1, r2)) { b.beginPath(); b.moveTo(q2 * TS, r2 * TS); b.lineTo(q2 * TS, r2 * TS + TS); b.stroke(); }
        if (q2 < B.cols - 1 && !wet(q2 + 1, r2)) { b.beginPath(); b.moveTo(q2 * TS + TS, r2 * TS); b.lineTo(q2 * TS + TS, r2 * TS + TS); b.stroke(); }
      }
      b.strokeStyle = 'rgba(59,38,23,.12)'; b.lineWidth = 1;
      for (var a = 1; a < B.cols; a++) { b.beginPath(); b.moveTo(a * TS, 0); b.lineTo(a * TS, WH); b.stroke(); }
      for (var z = 1; z < B.rows; z++) { b.beginPath(); b.moveTo(0, z * TS); b.lineTo(WW, z * TS); b.stroke(); }
      return c;
    }
    // ---------- camera ----------
    function zmin() { return Math.max(0.45, Math.min(vw / WW, vh / WH)); }
    function clampCam(o) {
      o.z = K.clamp(o.z, zmin(), 1.6);
      var w = vw / o.z, h = vh / o.z;
      o.x = w >= WW ? (WW - w) / 2 : K.clamp(o.x, -12, WW - w + 12);
      o.y = h >= WH ? (WH - h) / 2 : K.clamp(o.y, -12, WH - h + 12);
    }
    function setCam(x, y, z, now) { var o = { x: x, y: y, z: z }; clampCam(o); cam.tx = o.x; cam.ty = o.y; cam.tz = o.z; if (now || K.calm()) { cam.x = o.x; cam.y = o.y; cam.z = o.z; } run.kick(); }
    function centerOn(wx, wy, z, now) { z = z || cam.tz; setCam(wx - vw / z / 2, wy - vh / z / 2, z, now); }
    function zoomAt(sx, sy, f) { var z = K.clamp(cam.tz * f, zmin(), 1.6), wx = cam.tx + sx / cam.tz, wy = cam.ty + sy / cam.tz; setCam(wx - sx / z, wy - sy / z, z); }
    function resize() { vw = fw.clientWidth; vh = fw.clientHeight; dpr = K.fit(cv, vw, vh); K.fit(mini, MW, MH); setCam(cam.tx, cam.ty, cam.tz, true); }
    function cellAt(sx, sy) { return { col: Math.floor((cam.x + sx / cam.z) / TS), row: Math.floor((cam.y + sy / cam.z) / TS) }; }
    function cxy(s) { return [s.col * TS + TS / 2, s.row * TS + TS / 2]; }
    function posOf(s) { var d = disp[s.id]; return d ? [d.x, d.y] : cxy(s); }
    // ---------- drawing ----------
    function token(s, x, y, T) {
      var V = S.view, col = s.side ? C.red : s.cart ? C.gold : C.pine, r = s.cmd ? 19 : 17, a = s.side === 0 && s.done ? 0.55 : 1;
      g.save(); g.globalAlpha = a;
      g.fillStyle = 'rgba(59,38,23,.25)'; g.beginPath(); g.ellipse(x + 2, y + r - 2, r * 0.9, 5, 0, 0, 7); g.fill();
      if (s.guard) { g.fillStyle = C.steelL; g.strokeStyle = C.ink; g.lineWidth = 1.8; g.beginPath();
        for (var i = 0; i < 16; i++) { var an = i / 16 * Math.PI * 2, rr = i % 2 ? r + 4 : r + 7; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
        g.closePath(); g.fill(); g.stroke(); }
      if (s.wall) { g.strokeStyle = C.moss; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.stroke(); }
      g.fillStyle = col; g.strokeStyle = s.cmd ? C.gold : C.ink; g.lineWidth = s.cmd ? 3.2 : 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
      K.typeIcon(g, x, y - 2, 1.05, s.kind, s.cart ? C.ink : C.white);
      if (s.banner) { g.strokeStyle = C.ink; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + 12, y - 12); g.lineTo(x + 12, y - 36); g.stroke();
        var sw = K.calm() ? 0 : Math.sin(T * 2) * 2; g.fillStyle = C.red; g.beginPath(); g.moveTo(x + 12, y - 36); g.lineTo(x + 30 + sw, y - 32); g.lineTo(x + 24 + sw, y - 27); g.lineTo(x + 30 + sw, y - 22); g.lineTo(x + 12, y - 24); g.closePath(); g.fill(); g.stroke(); }
      if (s.cmd) { g.fillStyle = C.gold; K.star(g, x - 15, y - 15, 7, 3, 5); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.2; g.stroke(); }
      if (s.side === 0 && s.members) for (var m = 0; m < s.members.length; m++) { g.fillStyle = C.gold; g.strokeStyle = C.ink; g.lineWidth = 1; g.beginPath(); g.arc(x - 8 + m * 8, y - r - 3, 3.2, 0, 7); g.fill(); g.stroke(); }
      if (s.side === 0 && s.powers && s.powers.some(function (p) { return !V.used[p]; })) { g.fillStyle = C.gold; K.star(g, x + 15, y - 14, 6, 2.5, 4); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1; g.stroke(); }
      if (s.shred) { g.strokeStyle = C.white; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 6, y - 12); g.lineTo(x - 1, y - 4); g.lineTo(x - 5, y + 2); g.lineTo(x, y + 10); g.stroke(); }
      var t = String(s.troops); g.font = '800 12px system-ui,sans-serif'; g.textAlign = 'center'; var tw = g.measureText(t).width + 8;
      g.fillStyle = C.white; g.strokeStyle = C.ink; g.lineWidth = 1.5; g.beginPath(); if (g.roundRect) g.roundRect(x - tw / 2, y + r - 5, tw, 15, 6); else g.rect(x - tw / 2, y + r - 5, tw, 15); g.fill(); g.stroke();
      g.fillStyle = s.side ? C.redD : C.pineD; g.fillText(t, x, y + r + 7);
      g.restore();
    }
    function ringAt(s, col, dash, w) { var p = posOf(s); g.save(); g.strokeStyle = col; g.lineWidth = w || 2.5; if (dash) g.setLineDash(dash); g.beginPath(); g.arc(p[0], p[1], 25, 0, 7); g.stroke(); g.restore(); }
    function arrowLine(x1, y1, x2, y2, col) {
      g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2.4; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
      var an = Math.atan2(y2 - y1, x2 - x1); g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - Math.cos(an - 0.45) * 10, y2 - Math.sin(an - 0.45) * 10); g.lineTo(x2 - Math.cos(an + 0.45) * 10, y2 - Math.sin(an + 0.45) * 10); g.closePath(); g.fill(); g.restore();
    }
    function tag(x, y, t, col) { g.save(); g.font = '800 11px system-ui,sans-serif'; g.textAlign = 'center'; var w = g.measureText(t).width + 8; g.fillStyle = col; g.strokeStyle = C.ink; g.lineWidth = 1.2; g.fillRect(x - w / 2, y - 8, w, 15); g.strokeRect(x - w / 2, y - 8, w, 15); g.fillStyle = C.white; g.fillText(t, x, y + 3); g.restore(); }
    function drawPlan() {
      if (S.busy || S.A.over) return;
      var pos = {}; S.view.squads.forEach(function (s) { pos[s.id] = cxy(s); });
      (S.plan || []).forEach(function (e) {
        var by = H.get(S.A, e.by); if (!by || by.side !== 1) return;
        if (e.kind === 'move') { var p1 = [e.to[0] * TS + 24, e.to[1] * TS + 24]; arrowLine(e.from[0] * TS + 24, e.from[1] * TS + 24, p1[0], p1[1], 'rgba(184,57,44,.75)'); pos[e.by] = p1; }
        else if (e.hits && e.hits.length) {
          var a = pos[e.by], h = e.hits[0], b = pos[h.id]; if (!a || !b) return;
          arrowLine(a[0], a[1], b[0] + (a[0] - b[0]) * 0.35, b[1] + (a[1] - b[1]) * 0.35, C.redD);
          tag(b[0], b[1] - 30, String(h.to - h.from), C.red);
        }
      });
    }
    function frame(dt, T) {
      var calm = K.calm(), moving = false, V = S.view;
      ['x', 'y', 'z'].forEach(function (k) { var d = cam['t' + k] - cam[k]; if (Math.abs(d) > 0.002) { cam[k] += d * (calm ? 1 : 1 - Math.exp(-dt / 0.14)); moving = true; } else cam[k] = cam['t' + k]; });
      V.squads.forEach(function (s) {
        var p = cxy(s), d = disp[s.id] || (disp[s.id] = { x: p[0], y: p[1] }), ex = p[0] - d.x, ey = p[1] - d.y;
        if (Math.abs(ex) + Math.abs(ey) > 0.3) { var k = calm ? 1 : 1 - Math.exp(-dt / 0.07); d.x += ex * k; d.y += ey * k; moving = true; } else { d.x = p[0]; d.y = p[1]; }
      });
      var sh = K.shakeXY(dt, T);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = C.sand; g.fillRect(-5, -5, vw + 10, vh + 10);
      g.translate(sh[0] - cam.x * cam.z, sh[1] - cam.y * cam.z); g.scale(cam.z, cam.z);
      g.drawImage(boardImg, 0, 0, WW, WH);
      var s0 = S.sel && H.get(V, S.sel);
      if (s0 && !S.busy && !s0.done && !S.aim) {
        g.fillStyle = 'rgba(75,107,140,.28)'; RPG.k24ArmyReach(D, V, s0.id).forEach(function (c) { g.fillRect(c.col * TS + 2, c.row * TS + 2, TS - 4, TS - 4); });
        RPG.k24ArmyTargets(D, V, s0.id).forEach(function (id) { ringAt(H.get(V, id), C.red, [5, 4], 3); });
      }
      if (s0 && S.aim && !S.busy) {
        var P = D.army.powers[S.aim];
        if (P.aim === 'foe') {
          g.fillStyle = 'rgba(216,164,58,.18)';
          for (var r = 0; r < B.rows; r++) for (var q = 0; q < B.cols; q++) { var dd = Math.abs(q - s0.col) + Math.abs(r - s0.row); if (dd >= P.range[0] && dd <= P.range[1]) g.fillRect(q * TS + 2, r * TS + 2, TS - 4, TS - 4); }
          RPG.k24ArmyPowerTargets(D, V, s0.id, S.aim).forEach(function (id) { ringAt(H.get(V, id), C.gold, null, 3.5); });
        }
        if (S.pick || P.aim === 'self') {
          var pv = RPG.k24ArmyPreview(D, V, s0.id, S.pick, S.aim);
          pv.hits.forEach(function (h) { var x = H.get(V, h.id), p0 = posOf(x); ringAt(x, C.redD, [3, 3], 2); tag(p0[0], p0[1] - 32, h.from + '\u2192' + h.to, C.redD); });
          pv.heal.forEach(function (h) { var x = H.get(V, h.id), p0 = posOf(x); ringAt(x, C.moss, [3, 3], 2); tag(p0[0], p0[1] - 32, h.from + '\u2192' + h.to, C.mossD); });
          pv.wall.forEach(function (h) { ringAt(H.get(V, h.id), C.moss, [3, 3], 3); });
        }
      }
      drawPlan();
      V.squads.forEach(function (s) { if (!s.out) { var p = posOf(s); token(s, p[0], p[1], T); } });
      if (s0 && !s0.out) { g.save(); g.strokeStyle = C.gold; g.lineWidth = 3; g.setLineDash([7, 5]); g.lineDashOffset = calm ? 0 : -T * 20; var pp = posOf(s0); g.beginPath(); g.arc(pp[0], pp[1], 27, 0, 7); g.stroke(); g.restore(); }
      var ins = S.inspect && H.get(V, S.inspect); if (ins && !ins.out) ringAt(ins, C.ink, [2, 3], 2);
      if (S.kb) { g.save(); g.strokeStyle = C.ink; g.lineWidth = 2.5; g.strokeRect(S.kb.col * TS + 3, S.kb.row * TS + 3, TS - 6, TS - 6); g.restore(); }
      var fxOn = K.age(dt); K.drawFx(g);
      drawMini();
      var anim = !calm && ((s0 && !s0.done) || V.squads.some(function (s) { return s.banner && !s.out; }));
      return moving || fxOn || K.shakeT > 0 || (anim && !root.K24_STILL);
    }
    function drawMini() {
      var sx = MW / WW, sy = MH / WH;
      mg.setTransform(dpr, 0, 0, dpr, 0, 0); mg.clearRect(0, 0, MW, MH);
      for (var r = 0; r < B.rows; r++) for (var q = 0; q < B.cols; q++) {
        var t = gr(q, r); mg.fillStyle = t === '~' ? C.pineL : t === '=' ? '#b48a5a' : t === 'w' ? C.mossL : t === 'h' ? '#d9c59b' : t === 'f' || t === 'k' || t === 'W' ? C.steel : t === 'X' ? '#8c7e6a' : t === 'm' ? '#c9d2d0' : C.sand;
        mg.fillRect(q * TS * sx, r * TS * sy, TS * sx + 0.5, TS * sy + 0.5);
      }
      S.view.squads.forEach(function (s) { if (s.out) return; mg.fillStyle = s.side ? C.red : s.cart ? C.gold : C.pine; mg.strokeStyle = s.cmd ? C.gold : C.ink; mg.lineWidth = s.cmd ? 1.6 : 0.8;
        mg.beginPath(); mg.arc((s.col + 0.5) * TS * sx, (s.row + 0.5) * TS * sy, s.cmd ? 3.4 : 2.6, 0, 7); mg.fill(); mg.stroke(); });
      mg.strokeStyle = C.ink; mg.lineWidth = 1.5; mg.strokeRect(Math.max(0.5, cam.x * sx), Math.max(0.5, cam.y * sy), Math.min(MW - 1, vw / cam.z * sx), Math.min(MH - 1, vh / cam.z * sy));
    }
    var run = K.loop(frame);
    // ---------- input ----------
    var ptrs = {}, drag = null, off = [];
    function on(t, ev, f, o) { t.addEventListener(ev, f, o); off.push(function () { t.removeEventListener(ev, f, o); }); }
    function local(e) { var b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    on(cv, 'pointerdown', function (e) {
      if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId); ptrs[e.pointerId] = local(e);
      var ids = Object.keys(ptrs);
      if (ids.length === 1) drag = { p: local(e), cam: [cam.tx, cam.ty], moved: false };
      else if (ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; drag = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), z: cam.tz, moved: true, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cam: [cam.tx, cam.ty] }; }
    });
    on(cv, 'pointermove', function (e) {
      if (!ptrs[e.pointerId] || !drag) return; ptrs[e.pointerId] = local(e);
      var ids = Object.keys(ptrs);
      if (drag.pinch && ids.length >= 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]), z = K.clamp(drag.z * d / drag.pinch, zmin(), 1.6);
        var wx = drag.cam[0] + drag.mid[0] / drag.z, wy = drag.cam[1] + drag.mid[1] / drag.z, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        setCam(wx - m[0] / z, wy - m[1] / z, z, true); return;
      }
      var p = local(e), dx = p[0] - drag.p[0], dy = p[1] - drag.p[1];
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 8) drag.moved = true;
      if (drag.moved && !drag.pinch) { cv.classList.add('k24a-grab'); setCam(drag.cam[0] - dx / cam.z, drag.cam[1] - dy / cam.z, cam.tz, true); }
    });
    function up(e) {
      if (!ptrs[e.pointerId]) return; var p = ptrs[e.pointerId]; delete ptrs[e.pointerId]; cv.classList.remove('k24a-grab');
      if (drag && !drag.moved && e.type === 'pointerup') S.onTap(cellAt(p[0], p[1]));
      if (!Object.keys(ptrs).length) drag = null;
    }
    on(cv, 'pointerup', up); on(cv, 'pointercancel', up);
    on(cv, 'wheel', function (e) { e.preventDefault(); var p = local(e); zoomAt(p[0], p[1], Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
    on(cv, 'keydown', function (e) {
      var k = e.key, sel = S.sel && H.get(S.A, S.sel);
      if (!S.kb) S.kb = sel ? { col: sel.col, row: sel.row } : { col: B.start[0][0], row: B.start[0][1] };
      var mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
      if (mv) { e.preventDefault(); S.kb.col = K.clamp(S.kb.col + mv[0], 0, B.cols - 1); S.kb.row = K.clamp(S.kb.row + mv[1], 0, B.rows - 1);
        var x = S.kb.col * TS + 24, y = S.kb.row * TS + 24; if (x < cam.tx + 30 || x > cam.tx + vw / cam.tz - 30 || y < cam.ty + 30 || y > cam.ty + vh / cam.tz - 30) centerOn(x, y); run.kick(); return; }
      if (k === 'Enter' || k === ' ') { e.preventDefault(); S.onTap({ col: S.kb.col, row: S.kb.row }); return; }
      if (k === '+' || k === '=') zoomAt(vw / 2, vh / 2, 1.25);
      if (k === '-') zoomAt(vw / 2, vh / 2, 0.8);
      if (k === 'Escape') S.onEsc();
    });
    function miniGo(e) { var b = mini.getBoundingClientRect(); centerOn((e.clientX - b.left) / MW * WW, (e.clientY - b.top) / MH * WH, null, e.type === 'pointermove'); }
    on(mini, 'pointerdown', function (e) { if (mini.setPointerCapture) mini.setPointerCapture(e.pointerId); mini._on = true; miniGo(e); });
    on(mini, 'pointermove', function (e) { if (mini._on) miniGo(e); });
    on(mini, 'pointerup', function () { mini._on = false; });
    on(root, 'resize', function () { resize(); run.kick(); });
    return {
      kick: function () { run.kick(); }, resize: resize, cxy: cxy, cam: cam,
      centerOn: function (wx, wy, z, now) { centerOn(wx, wy, z, now); },
      start: function () { resize(); var p = B.start[0]; centerOn((p[0] + 3) * TS, (p[1] + 0.5) * TS, Math.max(zmin(), Math.min(1, vw / (7.5 * TS))), true); },
      fit: function () { setCam(0, 0, zmin()); }, zoomBy: function (f) { zoomAt(vw / 2, vh / 2, f); },
      follow: function (s) { var p = cxy(s); if (p[0] < cam.tx + 24 || p[0] > cam.tx + vw / cam.tz - 24 || p[1] < cam.ty + 24 || p[1] > cam.ty + vh / cam.tz - 24) centerOn(p[0], p[1]); },
      resetDisp: function () { disp = {}; },
      stop: function () { run.stop(); off.forEach(function (f) { f(); }); }
    };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = UI;
})(typeof window !== 'undefined' ? window : globalThis);
