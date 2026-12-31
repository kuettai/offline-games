// Pip Knights24 screens (K6): duel stage drawing (K24UI.duelArt). OWNER: K6-C roam. Port of battles/duel.html's stage:
// a painted backdrop, Aled (left) and the duelist (right) in poses read from one clash event by age, and fx pushed by
// the screen (spark, ring, num, dust, slash, flash), drawn here. canvas-game-fx: one frame loop, fx events, pure draw.
// Node-safe: nothing touches the DOM at load.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var C = { ink: '#3b2617', paper: '#f3e8cf', card: '#fffaf0', red: '#b8392c', redD: '#8e2a20', blue: '#4b6b8c', steel: '#8fa3b4',
    steelL: '#dfe5ea', moss: '#5f8a3a', pine: '#3f6b45', gold: '#c9962a', wheat: '#d8a43a', skin: '#f1c6a4', sky: '#e8e1cc', hill: '#c9c09a' };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(p) { p = clamp(p, 0, 1); return p * p * (3 - 2 * p); }
  function out(p) { p = clamp(p, 0, 1); return 1 - Math.pow(1 - p, 3); }
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  // Poses during a clash (t seconds into it; the hit lands at 0.45 s, both step back from 1.05 s).
  var HIT = 0.45, DUR = 1.6;
  function poseAt(side, ev, t) {
    var m = side ? ev.foe : ev.mine, won = ev.win === (side ? 'foe' : 'me'), lost = ev.win !== 'clash' && !won;
    var go = out(t / 0.42), back = ease((t - 1.05) / 0.45), hit = clamp((t - HIT) / 0.4, 0, 1);
    var reach = m === 'lunge' ? 0.42 : m === 'cut' ? 0.3 : 0.1, p = { lean: 0, arm: -0.9, guard: 0, hurt: 0 }, dx = reach * go;
    if (m === 'lunge') { p.lean = go * (1 - back); p.arm = -0.9 + 2.3 * go * (1 - back); }
    if (m === 'cut') { var sw = clamp((t - 0.3) / 0.18, 0, 1); p.arm = Math.min(2.3, -0.9 - 1.6 * go * (1 - sw) + 3.2 * sw * (1 - back)); }
    if (m === 'guard') { p.guard = go * (1 - back); p.arm = -0.9 - 0.9 * go * (1 - back); }
    if (lost && t > HIT) { p.hurt = Math.sin(hit * Math.PI); dx -= 0.14 * out(hit); }
    if (ev.win === 'clash' && t > HIT && t < 1.05) dx -= 0.06 * Math.sin(clamp((t - HIT) / 0.6, 0, 1) * Math.PI);
    return { dx: dx * (1 - back), pose: p };
  }
  function backdrop(g, W, H, ground, tone) {
    g.fillStyle = tone === 'night' ? '#cfd2dc' : C.sky; g.fillRect(0, 0, W, H);
    g.fillStyle = C.hill; g.strokeStyle = C.ink; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(0, ground - 40); g.quadraticCurveTo(W * 0.25, ground - 86, W * 0.5, ground - 46); g.quadraticCurveTo(W * 0.75, ground - 92, W, ground - 50); g.lineTo(W, ground); g.lineTo(0, ground); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#b8a77a'; g.fillRect(0, ground, W, H - ground); g.beginPath(); g.moveTo(0, ground); g.lineTo(W, ground); g.stroke();
    g.strokeStyle = 'rgba(59,38,23,.25)'; g.lineWidth = 1;
    for (var i = 0; i < 18; i++) { var x = rnd(i) * W, y = ground + 6 + rnd(i + 30) * (H - ground - 10); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y); g.stroke(); }
  }
  // One fighter facing right from the feet; side -1 mirrors. o: { coat, cape, hair, band, knives, tic, isHero }
  function fighter(g, x, ground, side, o, pose, T, calm, scale) {
    var s = scale || 1, br = calm ? 0 : Math.sin(T * 2.2 + (o.isHero ? 0 : 1)) * 1.2;
    g.save(); g.translate(x, ground); g.scale(s * side, s);
    g.fillStyle = 'rgba(59,38,23,.22)'; g.beginPath(); g.moveTo(-26, 0); g.lineTo(34, 0); g.lineTo(42, 7); g.lineTo(-18, 7); g.closePath(); g.fill();
    g.rotate((pose.lean || 0) * 0.25 - (pose.hurt || 0) * 0.22);
    g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = C.ink; g.lineWidth = 2;
    var fly = 8 + (pose.lean || 0) * 22;
    g.fillStyle = o.cape; g.beginPath(); g.moveTo(-6, -84 + br); g.quadraticCurveTo(-20 - fly, -50, -26 - fly, -14); g.lineTo(-4, -26); g.closePath(); g.fill(); g.stroke();
    var st = 10 + (pose.lean || 0) * 8;
    g.lineWidth = 6; g.beginPath(); g.moveTo(-3, -36); g.lineTo(-st, -2); g.moveTo(4, -36); g.lineTo(st + 2, -2); g.stroke(); g.lineWidth = 2;
    g.fillStyle = C.ink; g.fillRect(-st - 5, -6, 10, 6); g.fillRect(st - 2, -6, 11, 6);
    g.fillStyle = o.coat; g.beginPath(); g.moveTo(-12, -86 + br); g.lineTo(13, -86 + br); g.lineTo(15, -36); g.lineTo(-14, -34); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = o.band; g.fillRect(-14, -44, 29, 6); g.strokeRect(-14, -44, 29, 6);
    if (pose.guard > 0.02) {
      g.save(); g.translate(16 + pose.guard * 6, -62); g.globalAlpha = Math.min(1, pose.guard * 1.5);
      if (o.knives) { [-0.6, 0.6].forEach(function (a) { g.save(); g.rotate(a); g.fillStyle = C.steelL; g.fillRect(-2, -22, 4, 26); g.strokeRect(-2, -22, 4, 26); g.restore(); }); }
      else { g.fillStyle = C.pine; g.beginPath(); g.moveTo(-10, -18); g.lineTo(10, -18); g.lineTo(10, 4); g.quadraticCurveTo(0, 20, -10, 4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = C.wheat; g.beginPath(); g.arc(0, -5, 4, 0, 7); g.fill(); g.stroke(); }
      g.restore();
    }
    g.save(); g.translate(8, -80 + br); g.rotate(-(pose.arm == null ? -0.9 : pose.arm));
    g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 26); g.stroke(); g.lineWidth = 1.5;
    g.fillStyle = C.skin; g.beginPath(); g.arc(0, 28, 3.6, 0, 7); g.fill(); g.stroke();
    if (!(o.knives && pose.guard > 0.02)) { var len = o.knives ? 30 : 56; g.fillStyle = C.ink; g.fillRect(-6, 30, 12, 3); g.fillStyle = C.steelL; g.beginPath(); g.moveTo(-2.4, 33); g.lineTo(2.4, 33); g.lineTo(2.4, 33 + len); g.lineTo(0, 40 + len); g.lineTo(-2.4, 33 + len); g.closePath(); g.fill(); g.stroke(); }
    g.restore();
    // head: skin, hair cap, band, eyes (one shut for a tic)
    g.lineWidth = 2; g.fillStyle = C.skin; g.beginPath(); g.arc(2, -100 + br, 13, 0, 7); g.fill(); g.stroke();
    g.fillStyle = o.hair; g.beginPath(); g.arc(2, -102 + br, 13.5, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fill(); g.stroke();
    if (o.isHero) { g.fillStyle = C.red; g.fillRect(-11, -107 + br, 26, 4); }
    g.fillStyle = C.ink;
    g.beginPath(); g.ellipse(8, -99 + br, 1.6, 2.4, 0, 0, 7); g.fill();
    if (o.tic) { g.lineWidth = 2; g.beginPath(); g.moveTo(-1, -99 + br); g.lineTo(4, -98 + br); g.stroke(); }
    else { g.beginPath(); g.ellipse(1, -99 + br, 1.6, 2.4, 0, 0, 7); g.fill(); }
    if (pose.hurt > 0.2) { g.lineWidth = 1.6; g.beginPath(); g.moveTo(1, -92 + br); g.lineTo(8, -93 + br); g.stroke(); }
    g.restore();
  }
  // fx: plain objects { type, x, y, t, life, ... } pushed by the screen, aged and drawn here.
  var DRAW = {
    spark: function (g, f, p) {
      for (var i = 0; i < f.n; i++) { var a = i / f.n * 6.283 + f.x, r0 = 10 + 34 * (1 - p), r1 = r0 + 12 * p; g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0); g.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); g.stroke(); g.strokeStyle = f.col; g.lineWidth = 1.6; g.stroke(); }
      g.fillStyle = '#fff6d8'; g.strokeStyle = C.ink; g.lineWidth = 1.6; g.beginPath(); g.arc(f.x, f.y, 9 * p, 0, 7); g.fill(); g.stroke();
    },
    ring: function (g, f, p) { g.globalAlpha = p; g.strokeStyle = f.col; g.lineWidth = 4; g.beginPath(); g.arc(f.x, f.y, f.r * (1.3 - p), 0, 7); g.stroke(); },
    num: function (g, f, p) {
      g.globalAlpha = Math.min(1, p * 2); g.font = '800 ' + (f.size || 20) + 'px system-ui, sans-serif'; g.textAlign = 'center';
      var y = f.y - (1 - p) * 26; g.lineWidth = 4; g.strokeStyle = C.card; g.strokeText(f.text, f.x, y); g.fillStyle = f.col; g.fillText(f.text, f.x, y);
    },
    dust: function (g, f, p) { for (var i = 0; i < 4; i++) { g.globalAlpha = p * 0.8; g.fillStyle = C.card; g.strokeStyle = C.ink; g.lineWidth = 1.2; g.beginPath(); g.arc(f.x + f.dir * (1 - p) * (10 + i * 8), f.y - 4 - i * 2, 3 + (1 - p) * 5, 0, 7); g.fill(); g.stroke(); } },
    slash: function (g, f, p) { g.globalAlpha = p; g.strokeStyle = f.col; g.lineWidth = 4 * p + 1; g.beginPath(); g.arc(f.x, f.y, f.r, f.a0, f.a0 + 1.6 * (1 - p * 0.3)); g.stroke(); },
    flash: function (g, f, p) { g.globalAlpha = f.a * (p > 0.8 ? (1 - p) * 5 : p / 0.8); g.fillStyle = f.col; g.fillRect(0, 0, f.w, f.h); }
  };
  function drawFx(g, fx) { fx.forEach(function (f) { var p = 1 - f.t / f.life; if (p <= 0) return; g.save(); (DRAW[f.type] || function () {})(g, f, p); g.restore(); }); }
  function ageFx(fx, dt) { for (var i = fx.length - 1; i >= 0; i--) { fx[i].t += dt; if (fx[i].t >= fx[i].life) fx.splice(i, 1); } return fx.length > 0; }
  // The clash's fx list: what the screen pushes when the hit lands.
  function clashFx(ev, W, H, ground) {
    var cx = W * 0.5, cy = ground - 70, col = ev.win === 'me' ? C.pine : ev.win === 'foe' ? C.red : C.gold, L = [];
    L.push({ type: 'spark', x: cx, y: cy, life: 0.5, col: col, n: ev.flash ? 14 : 10 });
    L.push({ type: 'ring', x: cx, y: cy, life: 0.5, col: ev.flash ? C.gold : col, r: ev.flash ? 70 : 46 });
    L.push({ type: 'flash', x: 0, y: 0, life: 0.3, w: W, h: H, a: ev.flash ? 0.5 : 0.22, col: ev.flash ? C.gold : '#fff' });
    if (ev.mine === 'lunge' || ev.foe === 'lunge') { L.push({ type: 'dust', x: W * 0.36, y: ground, life: 0.6, dir: -1 }); L.push({ type: 'dust', x: W * 0.64, y: ground, life: 0.6, dir: 1 }); }
    if (ev.win !== 'clash') L.push({ type: 'slash', x: ev.win === 'me' ? W * 0.68 : W * 0.32, y: cy, life: 0.4, r: 26, a0: ev.win === 'me' ? -2.4 : -0.9, col: C.ink });
    if (ev.win === 'me') L.push({ type: 'num', x: W * 0.7, y: cy - 30, life: 0.9, text: '-' + ev.dmg + ' Grit', col: ev.flash ? C.gold : C.redD, size: ev.flash ? 26 : 22 });
    if (ev.win === 'foe') L.push({ type: 'num', x: W * 0.3, y: cy - 30, life: 0.9, text: '-' + ev.dmg + ' Grit', col: C.redD });
    if (ev.win === 'clash') L.push({ type: 'num', x: W * 0.5, y: cy - 40, life: 0.9, text: '+1 Focus', col: C.ink, size: 16 });
    L.forEach(function (f) { f.t = 0; });
    return L;
  }
  var LOOK = { hero: { coat: '#ece0c6', cape: C.pine, hair: '#5a3a26', band: C.red, isHero: true },
    foe: { coat: '#6b5a48', cape: '#3e3227', hair: '#2e2420', band: C.ink, knives: false } };
  K24UI.duelArt = { C: C, HIT: HIT, DUR: DUR, poseAt: poseAt, backdrop: backdrop, fighter: fighter, drawFx: drawFx, ageFx: ageFx, clashFx: clashFx, LOOK: LOOK, ease: ease };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
