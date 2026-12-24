// Bug Path UI, board part 3 of 4: the bugs, auras, badges, crowns and status dots.
(function () {
  'use strict';
  var priv = window.BugPathBoard;   // names shared between the board parts (CODE-STRUCTURE.md)
  var brd = priv.st;
  var BP = priv.BP, C = priv.C, CHAR = priv.CHAR, P = priv.P, TAU = priv.TAU, UI = priv.UI, burn = priv.burn,
      burnTick = priv.burnTick, clamp = priv.clamp, eo = priv.eo, flap = priv.flap, frostShell = priv.frostShell,
      glueStrings = priv.glueStrings, hiddenAlpha = priv.hiddenAlpha, lerp = priv.lerp, prog = priv.prog,
      puffs = priv.puffs, reduced = priv.reduced, rnd = priv.rnd, shellCracks = priv.shellCracks;
  function drawPlace() { return priv.drawPlace.apply(this, arguments); }   // in a later part
  priv.auraRings = auraRings; priv.drawBug = drawBug; priv.drawCloud = drawCloud; priv.envSquares = envSquares;
  priv.ring = ring; priv.shutCover = shutCover;
  // Legs step as the bug walks: the phase comes from the distance walked (b.d), so a glued bug steps slowly.
  function legs(z, n, ph) {
    for (var i = -1; i <= 1; i++) {
      var sw = ph == null ? 0 : Math.sin(ph + (i ? 0 : Math.PI)) * z * 0.14, lx = i * z * 0.35;
      UI.ctx.beginPath(); UI.ctx.moveTo(lx, 0); UI.ctx.lineTo(lx + z * 0.04 + sw, -z * n); UI.ctx.moveTo(lx, 0); UI.ctx.lineTo(lx + z * 0.04 - sw, z * n); UI.ctx.stroke();
    }
  }
  function antBody(z) {
    UI.ctx.beginPath(); UI.ctx.arc(-z * 0.42, 0, z * 0.24, 0, 7); UI.ctx.fill();
    UI.ctx.beginPath(); UI.ctx.arc(0, 0, z * 0.18, 0, 7); UI.ctx.fill();
    UI.ctx.beginPath(); UI.ctx.arc(z * 0.36, 0, z * 0.2, 0, 7); UI.ctx.fill();
  }
  function wings(z) {
    var f = 0.5 + 0.5 * flap(), body = UI.ctx.fillStyle;
    UI.ctx.save(); UI.ctx.fillStyle = C['accent-soft']; UI.ctx.strokeStyle = C.fg;
    [-1, 1].forEach(function (sd) {
      UI.ctx.beginPath(); UI.ctx.ellipse(-z * 0.05, sd * z * 0.42 * f, z * 0.38, z * 0.3 * f + 0.5, sd * 0.4, 0, 7); UI.ctx.fill(); UI.ctx.stroke();
    });
    UI.ctx.restore();
    UI.ctx.fillStyle = body; UI.ctx.beginPath(); UI.ctx.ellipse(0, 0, z * 0.5, z * 0.14, 0, 0, 7); UI.ctx.fill();
  }
  function hexPath(x, y, r) {
    UI.ctx.beginPath();
    for (var i = 0; i < 6; i++) { var a = Math.PI / 3 * i + Math.PI / 6; UI.ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
    UI.ctx.closePath();
  }
  var SIZE = UI.SIZE = { mite: 0.24, beetle: 0.36, moth: 0.34, shade: 0.32, roach: 0.36, grub: 0.36, nurse: 0.34, snail: 0.4,
    queen: 0.6, stag: 0.62, mother: 0.62, hive: 0.7, hopper: 0.36, leaf: 0.34, mole: 0.66, silver: 0.26, weevil: 0.36, king: 0.66, spider: 0.34, wasp: 0.32, smother: 0.64, pill: 0.34, hfly: 0.32, rhino: 0.66, strider: 0.34, crane: 0.4, hornet: 0.64, stink: 0.34, click: 0.34, termite: 0.32, bomb: 0.34 };
  var LEAF = UI.LEAF = '#4f8a2e'; var SOIL = UI.SOIL = '#7a5636';
  function hopArc(b) {                       // a Hopper in the air: its place on the jump arc, or null
    for (var i = 0; i < UI.ufx.length; i++) {
      var f = UI.ufx[i]; if (f.type !== 'hopArc' || f.id !== b.id) continue;
      var p = prog(f); if (reduced() || p >= 1) return null;
      return [lerp(f.x, f.tx, eo(p)), lerp(f.y, f.ty, eo(p)) - UI.tile * 0.9 * Math.sin(p * Math.PI)];
    }
    return null;
  }
  function drawBug(b, budget) {
    var B = BP.BUGS[b.t], x = P(b.pos[0]), y = P(b.pos[1]), p = UI.s.paths[b.path], rm = reduced();
    var ahead = BP.posAt(p, Math.min(p.len, b.d + 0.05)), ang = Math.atan2(ahead[1] - b.pos[1], ahead[0] - b.pos[0]);
    var z = UI.tile * (SIZE[b.t] || 0.32) * (b.tier === 3 ? 1.15 : b.tier === 2 ? 1.08 : 1), k = b.t, ph = rm ? null : b.d * 14, hid = BP.hiddenNow(UI.s, b) ? hiddenAlpha(b) : null;   // v1.126.0 any hidden bug (a tag, a Shade, tall grass)
    if (b.under > 0 || b.tun) {                   // a digger under the floor or lawn, a bug in a tunnel: a mound moves along
      var mp = rm ? 0 : Math.sin(UI.T * 9) * 0.06;
      UI.ctx.fillStyle = SOIL; UI.ctx.beginPath(); UI.ctx.ellipse(x, y + z * 0.1, z * (0.7 + mp), z * 0.38, 0, Math.PI, 0); UI.ctx.fill();
      UI.ctx.fillStyle = '#5b3f26'; for (var cl = 0; cl < 4; cl++) { UI.ctx.beginPath(); UI.ctx.arc(x - z * 0.5 + cl * z * 0.33, y + z * 0.12, z * 0.08, 0, TAU); UI.ctx.fill(); }
      return;
    }
    var ha = B.hop ? hopArc(b) : null;
    if (ha) { x = ha[0]; y = ha[1]; }
    var slowed = b.slowT > 0, acid = b.acidT > 0 || b.burnT > 0, flames = acid && budget.burn > 0, pose = null;   // v1.127.0 a stove ring burn shows the same flames
    if (flames) budget.burn--;
    if (BP.flies(b)) {                            // flyers: a shadow on the ground, the bug bobs above it (a Wet Crane Fly walks)
      var lift = rm ? 0.5 : 0.5 + 0.5 * Math.sin(UI.T * 3 + b.id);
      UI.ctx.fillStyle = C.fg; UI.ctx.globalAlpha = 0.1 + 0.12 * (1 - lift);
      UI.ctx.beginPath(); UI.ctx.ellipse(x - 2, y + z * 0.5, z * (0.85 - 0.3 * lift), z * (0.3 - 0.07 * lift) + 0.5, 0, 0, TAU); UI.ctx.fill();
      UI.ctx.globalAlpha = 1; y -= z * (0.2 + 0.25 * lift);
    }
    if (B.boss && !rm && !B.fly) {                // heavy steps: a puff of dust behind each step
      var st = (b.d * 3) % 1, bx = x - Math.cos(ang) * z * 0.8, by = y - Math.sin(ang) * z * 0.8;
      puffs(bx, by + z * 0.3, st, 4, z * 0.5, C.line);
    }
    if (slowed && !rm) { var w = Math.sin(UI.T * 26 + b.id); pose = [w * 0.14, 1 + w * 0.05, 1 - w * 0.05]; }
    UI.ctx.save(); UI.ctx.translate(x, y); UI.ctx.rotate(ang + (pose ? pose[0] : 0)); if (pose) UI.ctx.scale(pose[1], pose[2]);
    if (slowed) glueStrings(0, 0, z, clamp((2 - b.slowT) / 2));
    UI.ctx.strokeStyle = C.fg; UI.ctx.fillStyle = acid ? CHAR : b.col ? BP.TINTS[b.col].col : C.fg; UI.ctx.lineWidth = Math.max(1, z * 0.08); UI.ctx.lineCap = 'round';   // combo-balance: a coloured bug's body
    if (hid) UI.ctx.globalAlpha = hid.a;
    if (k === 'beetle' || k === 'stag') {       // shell: one oval with a seam, cracks as it loses health
      legs(z, 0.5, ph);
      UI.ctx.beginPath(); UI.ctx.ellipse(0, 0, z * 0.62, z * 0.42, 0, 0, 7); UI.ctx.fill();
      UI.ctx.strokeStyle = C.card; UI.ctx.beginPath(); UI.ctx.moveTo(-z * 0.45, 0); UI.ctx.lineTo(z * 0.4, 0); UI.ctx.stroke();
      shellCracks(z, b.hp < b.max / 3 ? 2 : b.hp < b.max * 2 / 3 ? 1 : 0);
      if (k === 'stag') {                          // mandibles
        UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = Math.max(1.5, z * 0.1);
        [-1, 1].forEach(function (sd) { UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.55, sd * z * 0.12); UI.ctx.quadraticCurveTo(z * 0.95, sd * z * 0.4, z * 0.98, -sd * z * 0.02); UI.ctx.stroke(); });
      }
    } else if (k === 'strider') {               // a strider: a thin dark body, 4 long legs
      UI.ctx.lineWidth = Math.max(1, z * 0.06); var sl = ph == null ? 0 : Math.sin(ph) * 0.15;
      [[-0.1, -1], [-0.1, 1], [0.25, -1], [0.25, 1]].forEach(function (q, i) { UI.ctx.beginPath(); UI.ctx.moveTo(q[0] * z, 0); UI.ctx.lineTo((q[0] + (i % 2 ? sl : -sl)) * z * 2.2, q[1] * z * 0.9); UI.ctx.stroke(); });
      UI.ctx.fillStyle = acid ? CHAR : '#2d3a40'; UI.ctx.beginPath(); UI.ctx.ellipse(0, 0, z * 0.55, z * 0.16, 0, 0, 7); UI.ctx.fill();
    } else if (k === 'crane') {                 // a crane fly: very long legs, a thin brown body, narrow wings (folded when landed)
      UI.ctx.lineWidth = 1; for (var cl2 = -1; cl2 <= 1; cl2++) { UI.ctx.beginPath(); UI.ctx.moveTo(0, 0); UI.ctx.lineTo(cl2 * z * 0.6, -z * 0.8); UI.ctx.moveTo(0, 0); UI.ctx.lineTo(cl2 * z * 0.6, z * 0.8); UI.ctx.stroke(); }
      var cw = BP.flies(b) ? 0.5 + 0.5 * flap() : 0.25;
      UI.ctx.save(); UI.ctx.fillStyle = 'rgba(214,221,230,.85)'; [-1, 1].forEach(function (sd) { UI.ctx.beginPath(); UI.ctx.ellipse(-z * 0.15, sd * z * 0.28 * cw, z * 0.5, z * 0.1 + 0.5, sd * 0.3, 0, 7); UI.ctx.fill(); UI.ctx.stroke(); }); UI.ctx.restore();
      UI.ctx.fillStyle = acid ? CHAR : '#7a5a3a'; UI.ctx.beginPath(); UI.ctx.ellipse(0, 0, z * 0.6, z * 0.13, 0, 0, 7); UI.ctx.fill();
    } else if (k === 'hornet') {                // the Hornet Queen: a big orange-brown hornet, fast wings, a red crown band
      var qw = 0.5 + 0.5 * flap();
      UI.ctx.save(); UI.ctx.fillStyle = 'rgba(214,221,230,.85)'; UI.ctx.lineWidth = 1;
      [-1, 1].forEach(function (sd) { UI.ctx.beginPath(); UI.ctx.ellipse(-z * 0.05, sd * z * 0.34 * qw, z * 0.4, z * 0.18 * qw + 0.5, sd * 0.5, 0, 7); UI.ctx.fill(); UI.ctx.stroke(); }); UI.ctx.restore();
      UI.ctx.fillStyle = acid ? CHAR : '#c77a1a'; UI.ctx.beginPath(); UI.ctx.ellipse(0, 0, z * 0.62, z * 0.24, 0, 0, 7); UI.ctx.fill();
      UI.ctx.fillStyle = '#3a2510'; [-0.35, -0.1, 0.15].forEach(function (x0) { UI.ctx.fillRect(x0 * z, -z * 0.24, z * 0.1, z * 0.48); });
      UI.ctx.beginPath(); UI.ctx.arc(z * 0.6, 0, z * 0.16, 0, 7); UI.ctx.fill();
    } else if (k === 'pill') {                  // a pill bug: a grey banded dome; curled up, a grey ball
      if (b.curlT > 0) { UI.ctx.fillStyle = acid ? CHAR : '#5f6872'; UI.ctx.beginPath(); UI.ctx.arc(0, 0, z * 0.48, 0, 7); UI.ctx.fill(); UI.ctx.strokeStyle = '#d7dde3'; UI.ctx.lineWidth = 1.2; for (var pb = -1; pb <= 1; pb++) { UI.ctx.beginPath(); UI.ctx.arc(0, 0, z * 0.48, -1.2 + pb * 0.7, -0.6 + pb * 0.7); UI.ctx.lineTo(0, 0); UI.ctx.stroke(); } }
      else {
        legs(z, 0.46, ph); UI.ctx.fillStyle = acid ? CHAR : '#5f6872';
        UI.ctx.beginPath(); UI.ctx.ellipse(0, 0, z * 0.6, z * 0.42, 0, 0, 7); UI.ctx.fill();
        UI.ctx.strokeStyle = '#d7dde3'; UI.ctx.lineWidth = 1; for (var pk = -2; pk <= 2; pk++) { UI.ctx.beginPath(); UI.ctx.moveTo(pk * z * 0.18, -z * 0.38); UI.ctx.lineTo(pk * z * 0.18, z * 0.38); UI.ctx.stroke(); }
      }
    } else if (k === 'hfly') {                  // a horsefly: a dark grey body, big eyes, fast clear wings
      var hw = 0.5 + 0.5 * flap();
      UI.ctx.save(); UI.ctx.fillStyle = 'rgba(214,221,230,.85)'; UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = 1;
      [-1, 1].forEach(function (sd) { UI.ctx.beginPath(); UI.ctx.ellipse(-z * 0.1, sd * z * 0.34 * hw, z * 0.4, z * 0.17 * hw + 0.5, sd * 0.4, 0, 7); UI.ctx.fill(); UI.ctx.stroke(); });
      UI.ctx.restore();
      UI.ctx.fillStyle = acid ? CHAR : '#3b4148'; UI.ctx.beginPath(); UI.ctx.ellipse(-z * 0.05, 0, z * 0.55, z * 0.24, 0, 0, 7); UI.ctx.fill();
      UI.ctx.fillStyle = '#7a3a2a'; [-1, 1].forEach(function (sd) { UI.ctx.beginPath(); UI.ctx.arc(z * 0.5, sd * z * 0.13, z * 0.13, 0, 7); UI.ctx.fill(); });
    } else if (k === 'rhino') {                 // the Rhino Beetle: a big dark shell, a horn; streaks when it charges
      legs(z, 0.5, ph);
      UI.ctx.fillStyle = acid ? CHAR : '#3a2a1e'; UI.ctx.beginPath(); UI.ctx.ellipse(0, 0, z * 0.66, z * 0.46, 0, 0, 7); UI.ctx.fill();
      UI.ctx.strokeStyle = C.card; UI.ctx.beginPath(); UI.ctx.moveTo(-z * 0.5, 0); UI.ctx.lineTo(z * 0.35, 0); UI.ctx.stroke();
      UI.ctx.fillStyle = '#3a2a1e'; UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.55, -z * 0.12); UI.ctx.quadraticCurveTo(z * 1.0, -z * 0.15, z * 1.05, -z * 0.5); UI.ctx.quadraticCurveTo(z * 0.85, -z * 0.05, z * 0.6, z * 0.12); UI.ctx.fill();
      shellCracks(z, b.hp < b.max / 3 ? 2 : b.hp < b.max * 2 / 3 ? 1 : 0);
      if (b.chargeT > 0 && !rm) { UI.ctx.strokeStyle = C.fg; UI.ctx.globalAlpha = 0.5; UI.ctx.lineWidth = 1.5; [-0.3, 0, 0.3].forEach(function (o) { UI.ctx.beginPath(); UI.ctx.moveTo(-z * 0.8, o * z); UI.ctx.lineTo(-z * 1.3, o * z); UI.ctx.stroke(); }); UI.ctx.globalAlpha = 1; }
    } else if (k === 'moth' || k === 'mother') {
      wings(z);
    } else if (k === 'hopper') {                  // a grasshopper: a long green body, big folded back legs
      UI.ctx.fillStyle = acid ? CHAR : '#3d6b24'; UI.ctx.strokeStyle = C.fg;
      UI.ctx.beginPath(); UI.ctx.ellipse(0, 0, z * 0.62, z * 0.22, 0, 0, 7); UI.ctx.fill();
      UI.ctx.beginPath(); UI.ctx.arc(z * 0.62, 0, z * 0.16, 0, 7); UI.ctx.fill();
      var kn = ha ? -0.2 : (ph == null ? 0 : Math.sin(ph * 0.5) * 0.05);
      [-1, 1].forEach(function (sd) { UI.ctx.beginPath(); UI.ctx.moveTo(-z * 0.05, sd * z * 0.12); UI.ctx.lineTo(z * 0.2, sd * z * (0.55 + kn)); UI.ctx.lineTo(-z * 0.75, sd * z * 0.3); UI.ctx.stroke(); });
      UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.7, -z * 0.05); UI.ctx.lineTo(z * 1.05, -z * 0.35); UI.ctx.moveTo(z * 0.7, z * 0.05); UI.ctx.lineTo(z * 1.05, z * 0.35); UI.ctx.stroke();
    } else if (k === 'stink') {                   // v1.149.0 a stink bug: an olive shield, a small head, pale edge dots
      legs(z, 0.46, ph); UI.ctx.fillStyle = acid ? CHAR : '#6b7536';
      UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.42, -z * 0.3); UI.ctx.lineTo(z * 0.42, z * 0.3); UI.ctx.lineTo(-z * 0.1, z * 0.44); UI.ctx.lineTo(-z * 0.62, 0); UI.ctx.lineTo(-z * 0.1, -z * 0.44); UI.ctx.closePath(); UI.ctx.fill(); UI.ctx.stroke();
      UI.ctx.fillStyle = acid ? CHAR : '#4b5226'; UI.ctx.beginPath(); UI.ctx.arc(z * 0.55, 0, z * 0.14, 0, 7); UI.ctx.fill();
      UI.ctx.fillStyle = '#d9d39a'; [[-0.1, -0.3], [-0.1, 0.3], [-0.38, -0.16], [-0.38, 0.16]].forEach(function (q) { UI.ctx.beginPath(); UI.ctx.arc(q[0] * z, q[1] * z, z * 0.06, 0, 7); UI.ctx.fill(); });
      UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.62, -z * 0.06); UI.ctx.lineTo(z * 0.9, -z * 0.3); UI.ctx.moveTo(z * 0.62, z * 0.06); UI.ctx.lineTo(z * 0.9, z * 0.3); UI.ctx.stroke();
    } else if (k === 'click') {                   // v1.149.0 a click beetle: a long brown body, a hinged front plate with 2 eye spots
      legs(z, 0.44, ph); UI.ctx.fillStyle = acid ? CHAR : '#5a3d26';
      UI.ctx.beginPath(); UI.ctx.ellipse(-z * 0.2, 0, z * 0.5, z * 0.26, 0, 0, 7); UI.ctx.fill();
      var cj = b.clickCd > 0 && !rm ? Math.min(1, (BP.BUGS.click.click - b.clickCd) / 0.3) : 1;   // the front plate snaps up as it clicks
      UI.ctx.save(); UI.ctx.translate(z * 0.3, 0); UI.ctx.rotate((1 - cj) * 0.5); UI.ctx.beginPath(); UI.ctx.ellipse(z * 0.16, 0, z * 0.22, z * 0.24, 0, 0, 7); UI.ctx.fill();
      UI.ctx.fillStyle = '#e8d9b8'; [-1, 1].forEach(function (sd) { UI.ctx.beginPath(); UI.ctx.arc(z * 0.14, sd * z * 0.11, z * 0.06, 0, 7); UI.ctx.fill(); }); UI.ctx.restore();
      UI.ctx.strokeStyle = C.card; UI.ctx.lineWidth = 1; UI.ctx.beginPath(); UI.ctx.moveTo(-z * 0.62, 0); UI.ctx.lineTo(z * 0.22, 0); UI.ctx.stroke();
    } else if (k === 'termite') {                 // v1.149.0 a termite: a pale ringed body, a big orange head, pincers that chew
      legs(z, 0.42, ph); UI.ctx.fillStyle = acid ? CHAR : '#eadcb4';
      UI.ctx.beginPath(); UI.ctx.ellipse(-z * 0.25, 0, z * 0.45, z * 0.28, 0, 0, 7); UI.ctx.fill(); UI.ctx.stroke();
      UI.ctx.strokeStyle = '#b9a676'; UI.ctx.lineWidth = 1; [-0.45, -0.28, -0.1].forEach(function (x0) { UI.ctx.beginPath(); UI.ctx.moveTo(x0 * z, -z * 0.24); UI.ctx.lineTo(x0 * z, z * 0.24); UI.ctx.stroke(); });
      UI.ctx.fillStyle = acid ? CHAR : '#c7782a'; UI.ctx.strokeStyle = C.fg; UI.ctx.beginPath(); UI.ctx.ellipse(z * 0.32, 0, z * 0.24, z * 0.21, 0, 0, 7); UI.ctx.fill();
      var jw = ph == null ? 0.2 : 0.2 + Math.abs(Math.sin(UI.T * 8 + b.id)) * 0.15; UI.ctx.lineWidth = Math.max(1.2, z * 0.08);
      [-1, 1].forEach(function (sd) { UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.5, sd * z * 0.08); UI.ctx.quadraticCurveTo(z * 0.78, sd * z * (0.08 + jw), z * 0.82, -sd * z * 0.02); UI.ctx.stroke(); });
    } else if (k === 'bomb') {                    // v1.149.0 a bombardier beetle: an orange head and neck, blue-black wing cases with cream bands
      legs(z, 0.46, ph); UI.ctx.fillStyle = acid ? CHAR : '#242a44';
      UI.ctx.beginPath(); UI.ctx.ellipse(-z * 0.18, 0, z * 0.48, z * 0.36, 0, 0, 7); UI.ctx.fill();
      UI.ctx.fillStyle = '#ecd9a6'; [-0.38, -0.05].forEach(function (x0) { UI.ctx.beginPath(); UI.ctx.ellipse(x0 * z, 0, z * 0.05, z * 0.3, 0, 0, 7); UI.ctx.fill(); });
      UI.ctx.strokeStyle = C.card; UI.ctx.lineWidth = 1; UI.ctx.beginPath(); UI.ctx.moveTo(-z * 0.62, 0); UI.ctx.lineTo(z * 0.25, 0); UI.ctx.stroke(); UI.ctx.strokeStyle = C.fg;
      UI.ctx.fillStyle = acid ? CHAR : '#d0661c'; UI.ctx.beginPath(); UI.ctx.ellipse(z * 0.38, 0, z * 0.18, z * 0.16, 0, 0, 7); UI.ctx.fill(); UI.ctx.beginPath(); UI.ctx.arc(z * 0.6, 0, z * 0.12, 0, 7); UI.ctx.fill();
      UI.ctx.lineWidth = 1; UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.68, -z * 0.05); UI.ctx.lineTo(z * 0.98, -z * 0.32); UI.ctx.moveTo(z * 0.68, z * 0.05); UI.ctx.lineTo(z * 0.98, z * 0.32); UI.ctx.stroke();
    } else if (k === 'spider' || k === 'smother') {   // a spider: 8 legs stepping, a round body, (the Mother) a red mark
      var lg = ph == null ? 0 : Math.sin(ph) * 0.12;
      UI.ctx.lineWidth = Math.max(1, z * 0.07);
      for (var si = 0; si < 4; si++) [-1, 1].forEach(function (sd) {
        var off = (si - 1.5) * 0.28, sw2 = (si % 2 ? lg : -lg);
        UI.ctx.beginPath(); UI.ctx.moveTo(off * z * 0.6, 0); UI.ctx.lineTo((off + sw2) * z, sd * z * 0.55); UI.ctx.lineTo((off * 1.4 + sw2) * z, sd * z * 0.85); UI.ctx.stroke();
      });
      UI.ctx.beginPath(); UI.ctx.ellipse(-z * 0.12, 0, z * 0.38, z * 0.32, 0, 0, 7); UI.ctx.fill();
      UI.ctx.beginPath(); UI.ctx.arc(z * 0.3, 0, z * 0.18, 0, 7); UI.ctx.fill();
      if (k === 'smother') { UI.ctx.fillStyle = C.spot; UI.ctx.beginPath(); UI.ctx.moveTo(-z * 0.12, -z * 0.14); UI.ctx.lineTo(-z * 0.02, 0); UI.ctx.lineTo(-z * 0.12, z * 0.14); UI.ctx.lineTo(-z * 0.22, 0); UI.ctx.closePath(); UI.ctx.fill(); }
    } else if (k === 'wasp') {                    // a wasp: striped yellow body, fast wings
      var fw = 0.5 + 0.5 * flap();
      UI.ctx.save(); UI.ctx.fillStyle = 'rgba(214,221,230,.85)'; UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = 1;
      [-1, 1].forEach(function (sd) { UI.ctx.beginPath(); UI.ctx.ellipse(-z * 0.05, sd * z * 0.32 * fw, z * 0.34, z * 0.18 * fw + 0.5, sd * 0.5, 0, 7); UI.ctx.fill(); UI.ctx.stroke(); });
      UI.ctx.restore();
      UI.ctx.fillStyle = acid ? CHAR : '#e0a92a'; UI.ctx.beginPath(); UI.ctx.ellipse(0, 0, z * 0.55, z * 0.2, 0, 0, 7); UI.ctx.fill();
      UI.ctx.fillStyle = C.fg; [-0.3, -0.05, 0.2].forEach(function (x0) { UI.ctx.fillRect(x0 * z, -z * 0.2, z * 0.1, z * 0.4); });
      UI.ctx.beginPath(); UI.ctx.arc(z * 0.55, 0, z * 0.14, 0, 7); UI.ctx.fill();
    } else if (k === 'silver') {                  // a silverfish: a grey teardrop, 3 tail bristles, a quick wiggle
      var wg = ph == null ? 0 : Math.sin(ph * 1.6) * 0.12;
      UI.ctx.rotate(wg); UI.ctx.fillStyle = acid ? CHAR : '#6d7784';
      UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.7, 0); UI.ctx.quadraticCurveTo(z * 0.3, -z * 0.38, -z * 0.6, 0); UI.ctx.quadraticCurveTo(z * 0.3, z * 0.38, z * 0.7, 0); UI.ctx.fill();
      UI.ctx.lineWidth = 1; UI.ctx.beginPath(); [-0.3, 0, 0.3].forEach(function (a) { UI.ctx.moveTo(-z * 0.55, 0); UI.ctx.lineTo(-z * 1.0, a * z); }); UI.ctx.moveTo(z * 0.65, -z * 0.05); UI.ctx.lineTo(z * 0.95, -z * 0.3); UI.ctx.moveTo(z * 0.65, z * 0.05); UI.ctx.lineTo(z * 0.95, z * 0.3); UI.ctx.stroke();
    } else if (k === 'weevil') {                  // a weevil: a round dark body, a long snout
      legs(z, 0.48, ph);
      UI.ctx.fillStyle = acid ? CHAR : '#3b2e24';
      UI.ctx.beginPath(); UI.ctx.ellipse(-z * 0.1, 0, z * 0.5, z * 0.38, 0, 0, 7); UI.ctx.fill();
      UI.ctx.beginPath(); UI.ctx.arc(z * 0.42, 0, z * 0.16, 0, 7); UI.ctx.fill();
      UI.ctx.lineWidth = Math.max(1.5, z * 0.1); UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.55, 0); UI.ctx.lineTo(z * 0.95, z * 0.06); UI.ctx.stroke();
    } else if (k === 'king') {                    // the Roach King: a big roach with a red crown
      legs(z, 0.48, ph);
      UI.ctx.beginPath(); UI.ctx.ellipse(0, 0, z * 0.66, z * 0.32, 0, 0, 7); UI.ctx.fill();
      UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.6, -z * 0.08); UI.ctx.lineTo(z * 1.0, -z * 0.4); UI.ctx.moveTo(z * 0.6, z * 0.08); UI.ctx.lineTo(z * 1.0, z * 0.4); UI.ctx.stroke();
      UI.ctx.fillStyle = C.spot; UI.ctx.beginPath(); UI.ctx.moveTo(-z * 0.2, -z * 0.12); UI.ctx.lineTo(-z * 0.15, z * 0.12); UI.ctx.lineTo(z * 0.25, z * 0.12); UI.ctx.lineTo(z * 0.3, -z * 0.12); UI.ctx.lineTo(z * 0.15, 0); UI.ctx.lineTo(z * 0.05, -z * 0.14); UI.ctx.lineTo(-z * 0.05, 0); UI.ctx.closePath(); UI.ctx.fill();
    } else if (k === 'mole') {                    // a mole cricket: a brown body, a hood, big digging claws
      UI.ctx.fillStyle = acid ? CHAR : SOIL;
      legs(z, 0.45, ph);
      UI.ctx.beginPath(); UI.ctx.ellipse(-z * 0.15, 0, z * 0.62, z * 0.34, 0, 0, 7); UI.ctx.fill();
      UI.ctx.fillStyle = '#5b3f26'; UI.ctx.beginPath(); UI.ctx.ellipse(z * 0.42, 0, z * 0.3, z * 0.3, 0, 0, 7); UI.ctx.fill();
      UI.ctx.strokeStyle = '#5b3f26'; UI.ctx.lineWidth = Math.max(2, z * 0.12);
      [-1, 1].forEach(function (sd) { UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.55, sd * z * 0.2); UI.ctx.lineTo(z * 0.85, sd * z * 0.45); UI.ctx.lineTo(z * 0.95, sd * z * 0.3); UI.ctx.stroke(); });
    } else if (k === 'roach') {                    // long oval, two feelers
      legs(z, 0.48, ph);
      UI.ctx.beginPath(); UI.ctx.ellipse(0, 0, z * 0.66, z * 0.3, 0, 0, 7); UI.ctx.fill();
      UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.6, -z * 0.08); UI.ctx.lineTo(z * 1.0, -z * 0.4); UI.ctx.moveTo(z * 0.6, z * 0.08); UI.ctx.lineTo(z * 1.0, z * 0.4); UI.ctx.stroke();
    } else if (k === 'grub') {                     // pale and segmented; the segments ripple as it crawls
      UI.ctx.fillStyle = C.card; UI.ctx.lineWidth = Math.max(1, z * 0.07);
      for (var i = 3; i >= 0; i--) { var gy = ph == null ? 0 : Math.sin(ph * 0.6 + i) * z * 0.05; UI.ctx.beginPath(); UI.ctx.arc(-z * 0.5 + i * z * 0.34, gy, z * (0.2 + i * 0.03), 0, 7); UI.ctx.fill(); UI.ctx.stroke(); }
      UI.ctx.fillStyle = acid ? CHAR : C.fg; UI.ctx.beginPath(); UI.ctx.arc(z * 0.62, 0, z * 0.09, 0, 7); UI.ctx.fill();
    } else if (k === 'snail') {                    // a spiral shell on a foot that stretches
      var ft = ph == null ? 1 : 1 + 0.06 * Math.sin(ph * 0.5);
      UI.ctx.beginPath(); UI.ctx.ellipse(z * 0.1, z * 0.18, z * 0.75 * ft, z * 0.2, 0, 0, 7); UI.ctx.fill();
      UI.ctx.fillStyle = C.card; UI.ctx.beginPath(); UI.ctx.arc(-z * 0.08, -z * 0.08, z * 0.46, 0, 7); UI.ctx.fill(); UI.ctx.stroke();
      UI.ctx.beginPath();
      for (var a = 0; a < 12; a += 0.3) { var rr = z * 0.4 * (1 - a / 13); UI.ctx[a ? 'lineTo' : 'moveTo'](-z * 0.08 + Math.cos(a) * rr, -z * 0.08 + Math.sin(a) * rr); }
      UI.ctx.stroke();
    } else if (k === 'hive') {                     // a big comb
      UI.ctx.fillStyle = C['card-2']; UI.ctx.lineWidth = Math.max(1.5, z * 0.06);
      hexPath(0, 0, z * 0.78); UI.ctx.fill(); UI.ctx.stroke();
      UI.ctx.lineWidth = 1;
      [[0, 0], [z * 0.36, 0], [-z * 0.36, 0], [z * 0.18, z * 0.32], [-z * 0.18, z * 0.32], [z * 0.18, -z * 0.32], [-z * 0.18, -z * 0.32]].forEach(function (q) { hexPath(q[0], q[1], z * 0.17); UI.ctx.stroke(); });
    } else {                                       // ant-like: three body parts
      legs(z, 0.5, ph);
      antBody(z);
      if (k === 'leaf' && b.leaf > 0) {           // Leafcutter: an ant under a green leaf (the leaf blocks its first hits)
        UI.ctx.fillStyle = LEAF; UI.ctx.strokeStyle = '#2f5a1a'; UI.ctx.lineWidth = 1;
        var lw = rm ? 0 : Math.sin(UI.T * 6 + b.id) * 0.12;
        UI.ctx.save(); UI.ctx.rotate(-0.6 + lw); UI.ctx.beginPath(); UI.ctx.ellipse(-z * 0.1, -z * 0.35, z * 0.55, z * 0.28, 0, 0, 7); UI.ctx.fill(); UI.ctx.stroke();
        UI.ctx.beginPath(); UI.ctx.moveTo(-z * 0.6, -z * 0.35); UI.ctx.lineTo(z * 0.4, -z * 0.35); UI.ctx.stroke(); UI.ctx.restore();
        if (b.leaf === 1) { UI.ctx.strokeStyle = C.card; UI.ctx.beginPath(); UI.ctx.moveTo(-z * 0.2, -z * 0.6); UI.ctx.lineTo(z * 0.05, -z * 0.15); UI.ctx.stroke(); }
      }
      if (k === 'nurse') { UI.ctx.fillStyle = C.spot; UI.ctx.fillRect(-z * 0.1, -z * 0.04, z * 0.2, z * 0.08); UI.ctx.fillRect(-z * 0.04, -z * 0.1, z * 0.08, z * 0.2); }
    }
    UI.ctx.globalAlpha = 1;
    if (slowed) frostShell(z, clamp((2 - b.slowT) / 0.25));   // glue: an ice-blue shell while slowed
    UI.ctx.restore();
    if (flames) burn(x, y, z * 0.6, UI.T + b.id * 0.37, burnTick(UI.T + b.id * 0.37, 0.5));   // Acid Glue: burns
    if (hid) {                                   // v1.126.0 hidden: a dashed dark edge while unseen, a solid warm ring once seen
      UI.hidDrawn = (UI.hidDrawn || 0) + 1;
      if (hid.seen) { UI.ctx.strokeStyle = '#d98a1c'; UI.ctx.lineWidth = 2; UI.ctx.globalAlpha = 0.9; }
      else { UI.ctx.strokeStyle = C.fg; UI.ctx.setLineDash([3, 3]); UI.ctx.lineWidth = 1.4; UI.ctx.globalAlpha = 0.6; }
      UI.ctx.beginPath(); UI.ctx.arc(x, y, Math.max(z * 0.9, UI.tile * 0.3), 0, TAU); UI.ctx.stroke(); UI.ctx.setLineDash([]); UI.ctx.globalAlpha = 1;
    }
    if (B.boss) { UI.ctx.fillStyle = C.spot; for (var c = -1; c <= 1; c++) { UI.ctx.beginPath(); UI.ctx.arc(x + c * z * 0.25, y - z * 0.78, z * 0.08, 0, 7); UI.ctx.fill(); } }
    if (b.elder) elderCrown(x, y - z * 1.05, Math.max(10, UI.tile * 0.34));   // v1.130.0 an Elder: a gold crown with a red gem
    if (b.aur || b.war || b.sh) auraIcons(b, x, y, z, hid);   // (combo-balance: a Shields theme bug shows its shield badge too)
    if (b.col && !(hid && !hid.seen)) tintBadge(b.col, x - Math.max(z * 0.8, UI.tile * 0.3), y - Math.max(z * 0.7, UI.tile * 0.28), Math.max(5, UI.tile * 0.14));
    if (B.heal && !B.aura) { UI.ctx.strokeStyle = C.ok; UI.ctx.globalAlpha = 0.35; UI.ctx.lineWidth = 1; UI.ctx.beginPath(); UI.ctx.arc(x, y, P(1.2), 0, 7); UI.ctx.stroke(); UI.ctx.globalAlpha = 1; }
    if (b.tier) tierMark(b, x, y, z);
    if (b.netT > 0) {                             // v1.123.0 a Net Shot flyer: a brown net over it while it walks
      var nr = Math.max(z * 0.75, UI.tile * 0.3); UI.ctx.strokeStyle = '#5a3d1a'; UI.ctx.lineWidth = 1.2; UI.ctx.beginPath();
      for (var ni = -2; ni <= 2; ni++) { UI.ctx.moveTo(x - nr, y + ni * nr / 2.5); UI.ctx.lineTo(x + nr, y + ni * nr / 2.5); UI.ctx.moveTo(x + ni * nr / 2.5, y - nr); UI.ctx.lineTo(x + ni * nr / 2.5, y + nr); }
      UI.ctx.stroke(); UI.netDrawn = (UI.netDrawn || 0) + 1;
    }
    statusDots(b, x, y + Math.max(z * 0.8, UI.tile * 0.36));
    if (b.hp < b.max && !B.boss) {
      var bw = Math.max(UI.tile * 0.5, z * 1.2), f = Math.max(0, b.hp / b.max);
      UI.ctx.fillStyle = C.line; UI.ctx.fillRect(x - bw / 2, y - z * 0.85 - 4, bw, 3);
      UI.ctx.fillStyle = C.spot; UI.ctx.fillRect(x - bw / 2, y - z * 0.85 - 4, bw * f, 3);
    }
  }
  // v1.130.0 boss auras (design bug-path-2/boss-combos 2b): a ring under each boss (soft tint, dashed edge in its colour,
  // its icon on the edge; an Elder: a second edge and a darker tint); a small badge top right on each bug in a ring
  // (never colour only: each kind has its own icon). A bug still hidden shows none (no tells).
  var AURA_COL = UI.AURA_COL = { march: '#c25a00', flyMarch: '#c25a00', shield: '#24548a', dust: '#6b6660', jelly: '#2f7a3a', dig: '#7a5636', feast: '#7a1414', silk: '#7d7a8c', stampede: '#9a7438', war: '#c0261f' };
  function auraRings() {
    UI.ringsDrawn = 0;
    UI.s.bugs.forEach(function (b) {
      var k = BP.auraKind(b); if (!k || b.hp <= 0 || BP.gone(b)) return;
      UI.ringsDrawn++; drawAura(UI.ctx, k, P(b.pos[0]), P(b.pos[1]), P(BP.auraR(UI.s, b)), b.elder, Math.max(6, UI.tile * 0.17));
    });
  }
  // v1.140.2 one aura ring drawer (the board and the Library combos): soft tint, dashed edge in its colour, its badge on the edge
  function drawAura(g, k, x, y, r, elder, br) {
    var col = AURA_COL[k]; UI.auraKinds = UI.auraKinds || {}; UI.auraKinds[k] = (UI.auraKinds[k] || 0) + 1;
    g.save(); g.globalAlpha = elder ? 0.16 : 0.09; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.globalAlpha = 0.85; g.strokeStyle = col; g.lineWidth = 2; g.setLineDash([7, 5]); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    if (elder) { g.beginPath(); g.arc(x, y, Math.max(4, r - 4), 0, TAU); g.stroke(); }
    g.setLineDash([]); g.restore();
    auraBadge(k, x + r * Math.cos(2.3), y + r * Math.sin(2.3), br, g);
  }
  UI.drawAura = drawAura;
  // v1.140.2 one Pepper cloud drawer (the board and the Library): soft brown puffs and red flecks. a = fade in (0-1), dr = the drift
  function drawCloud(g, cx2, cy2, R0, a, dr, rm) {
    UI.cloudsDrawn = (UI.cloudsDrawn || 0) + 1;
    g.save(); g.fillStyle = '#a0866a';
    for (var pi = 0; pi < 5; pi++) { var an = pi * 1.26 + dr; g.globalAlpha = a * 0.32; g.beginPath(); g.arc(cx2 + Math.cos(an) * R0 * 0.45, cy2 + Math.sin(an) * R0 * 0.35, R0 * 0.55, 0, TAU); g.fill(); }
    g.globalAlpha = a * 0.8; g.fillStyle = C.spot;
    for (var fi = 0; fi < 7; fi++) { var fa = fi * 0.9 + dr * 3; g.fillRect(cx2 + Math.cos(fa) * R0 * 0.6 * rnd(fi), cy2 + Math.sin(fa) * R0 * 0.5 * rnd(fi + 3) - (rm ? 0 : (UI.T * 6 + fi) % 4), 2, 2); }
    g.restore();
  }
  UI.drawCloud = drawCloud;
  UI.auraRings = auraRings;
  function auraIcons(b, x, y, z, hid) {
    if (hid && !hid.seen) return;
    var ks = Object.keys(b.aur || {}).filter(function (k) { return k !== 'shield'; }); if (b.war && ks.indexOf('war') < 0) ks.push('war');
    if (b.sh) ks.unshift('shield');   // the shield badge while it has one (a used shield: none)
    var r = Math.max(5, UI.tile * 0.14), bx = x + Math.max(z * 0.8, UI.tile * 0.3), by = y - Math.max(z * 0.7, UI.tile * 0.28);
    ks.slice(0, 3).forEach(function (k, i) { auraBadge(k, bx + i * r * 2.1, by, r); });
    UI.auraIconsDrawn = (UI.auraIconsDrawn || 0) + Math.min(3, ks.length);
  }
  // combo-balance: a coloured bug's badge (never colour only): a white disc with an edge in its colour and its glyph,
  // a flame (red: fire x1/4), a bolt (yellow: lightning x1/4), a drop with a slash (blue: never Wet). Also the Library's.
  function tintBadge(col, x, y, r, gg) {
    var g = gg || UI.ctx, T = BP.TINTS[col], s = r * 0.62;
    g.save(); g.fillStyle = '#fff'; g.strokeStyle = T.col; g.lineWidth = Math.max(1.4, r * 0.22); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
    g.translate(x, y); g.fillStyle = T.col; g.strokeStyle = T.col; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = Math.max(1.2, r * 0.22);
    if (T.ic === 'flame') { g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 0.9, -s * 0.1, s * 0.55, s * 0.55); g.quadraticCurveTo(0, s * 1.05, -s * 0.55, s * 0.55); g.quadraticCurveTo(-s * 0.8, 0, -s * 0.15, -s * 0.3); g.closePath(); g.fill(); }
    else if (T.ic === 'bolt') { g.beginPath(); g.moveTo(s * 0.25, -s); g.lineTo(-s * 0.55, s * 0.15); g.lineTo(-s * 0.02, s * 0.15); g.lineTo(-s * 0.25, s); g.lineTo(s * 0.55, -s * 0.2); g.lineTo(s * 0.02, -s * 0.2); g.closePath(); g.fill(); }
    else { g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 0.75, 0, s * 0.55, s * 0.4); g.arc(0, s * 0.35, s * 0.55, 0, Math.PI); g.quadraticCurveTo(-s * 0.75, 0, 0, -s); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = Math.max(1.6, r * 0.3); g.beginPath(); g.moveTo(-s, s); g.lineTo(s, -s); g.stroke(); g.strokeStyle = T.col; g.lineWidth = Math.max(1, r * 0.16); g.beginPath(); g.moveTo(-s, s); g.lineTo(s, -s); g.stroke(); }
    g.restore(); UI.tintDrawn = (UI.tintDrawn || 0) + 1;
  }
  UI.tintBadge = tintBadge;
  // a white disc with a dark edge and the kind's icon in its colour
  function auraBadge(k, x, y, r, gg) {
    var g = gg || UI.ctx, col = AURA_COL[k] || C.fg;
    g.save(); g.fillStyle = '#fff'; g.strokeStyle = C.fg; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
    g.translate(x, y); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = Math.max(1.4, r * 0.28); var s = r * 0.62;
    if (k === 'shield') { g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.8, -s * 0.6); g.quadraticCurveTo(s * 0.75, s * 0.5, 0, s); g.quadraticCurveTo(-s * 0.75, s * 0.5, -s * 0.8, -s * 0.6); g.closePath(); g.fill(); }
    else if (k === 'march' || k === 'flyMarch') { [-0.45, 0.35].forEach(function (o) { g.beginPath(); g.moveTo(o * s - s * 0.35, -s * 0.65); g.lineTo(o * s + s * 0.3, 0); g.lineTo(o * s - s * 0.35, s * 0.65); g.stroke(); }); }
    else if (k === 'dust') { g.beginPath(); g.ellipse(0, 0, s, s * 0.55, 0, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(-s, s); g.lineTo(s, -s); g.stroke(); }
    else if (k === 'jelly') { g.fillRect(-s * 0.25, -s, s * 0.5, s * 2); g.fillRect(-s, -s * 0.25, s * 2, s * 0.5); }
    else if (k === 'dig') { g.beginPath(); g.moveTo(-s * 0.7, -s * 0.7); g.lineTo(s * 0.2, s * 0.2); g.stroke(); g.beginPath(); g.ellipse(s * 0.45, s * 0.45, s * 0.45, s * 0.3, 0.8, 0, TAU); g.fill(); }
    else if (k === 'feast') { [-0.5, 0, 0.5].forEach(function (o) { g.beginPath(); g.moveTo(o * s, -s); g.lineTo(o * s, -s * 0.1); g.stroke(); }); g.beginPath(); g.moveTo(-s * 0.55, -s * 0.1); g.lineTo(s * 0.55, -s * 0.1); g.moveTo(0, -s * 0.1); g.lineTo(0, s); g.stroke(); }
    else if (k === 'silk') { g.beginPath(); g.moveTo(-s, -s); g.quadraticCurveTo(0, s * 0.4, s, -s); g.moveTo(0, -s * 0.1); g.lineTo(0, s); g.stroke(); g.beginPath(); g.arc(0, s * 0.2, s * 0.25, 0, TAU); g.fill(); }
    else if (k === 'stampede') { g.beginPath(); g.arc(0, 0, s * 0.75, Math.PI * 0.15, Math.PI * 1.85); g.stroke(); g.beginPath(); g.moveTo(0, -s * 0.7); g.lineTo(0, s * 0.7); g.stroke(); }
    else if (k === 'war') { g.beginPath(); g.moveTo(-s * 0.5, -s); g.lineTo(s * 0.5, -s); g.lineTo(0, s); g.closePath(); g.fill(); }
    g.restore();
  }
  UI.auraBadge = auraBadge;
  function elderCrown(x, y, w, gg) {
    var g = gg || UI.ctx; g.save(); g.fillStyle = '#e0a800'; g.strokeStyle = '#5a3d00'; g.lineWidth = 1.3; g.beginPath();
    g.moveTo(x - w / 2, y + w * 0.3); g.lineTo(x - w / 2, y - w * 0.25); g.lineTo(x - w / 4, y + w * 0.02); g.lineTo(x, y - w * 0.42); g.lineTo(x + w / 4, y + w * 0.02); g.lineTo(x + w / 2, y - w * 0.25); g.lineTo(x + w / 2, y + w * 0.3); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#c0261f'; g.beginPath(); g.arc(x, y + w * 0.06, w * 0.13, 0, TAU); g.fill(); g.stroke(); g.restore();
    UI.eldersDrawn = (UI.eldersDrawn || 0) + 1;
  }
  UI.elderCrown = elderCrown;
  // v1.106.0 Elite: a thin gold ring (gold inside a dark-gold edge), a star top right, a soft glow; Leader: a thick red
  // ring (red inside a dark-red edge), a crown on top, a faint red aura ring (r 1.5). Never colour only: star / crown.
  function tierMark(b, x, y, z) {
    var R = Math.max(UI.tile * 0.42, z * 0.95), rm = reduced();
    if (b.tier === 2) {
      UI.ctx.globalAlpha = rm ? 0.22 : 0.16 + 0.08 * Math.sin(UI.T * 2.5 + b.id); UI.ctx.fillStyle = '#e0a800'; UI.ctx.beginPath(); UI.ctx.arc(x, y, R, 0, TAU); UI.ctx.fill(); UI.ctx.globalAlpha = 1;
      UI.ctx.strokeStyle = '#5a3d00'; UI.ctx.lineWidth = 4; UI.ctx.beginPath(); UI.ctx.arc(x, y, R, 0, TAU); UI.ctx.stroke();
      UI.ctx.strokeStyle = '#e0a800'; UI.ctx.lineWidth = 2; UI.ctx.stroke();
      star5(x + R * 0.75, y - R * 0.75, Math.max(4, UI.tile * 0.13));
    } else {
      UI.ctx.strokeStyle = 'rgba(192,38,31,.45)'; UI.ctx.setLineDash([5, 4]); UI.ctx.lineWidth = 1.5; UI.ctx.beginPath(); UI.ctx.arc(x, y, P(BP.AURA_R), 0, TAU); UI.ctx.stroke(); UI.ctx.setLineDash([]);
      UI.ctx.strokeStyle = '#4a0a0a'; UI.ctx.lineWidth = 5; UI.ctx.beginPath(); UI.ctx.arc(x, y, R, 0, TAU); UI.ctx.stroke();
      UI.ctx.strokeStyle = '#c0261f'; UI.ctx.lineWidth = 3; UI.ctx.stroke();
      crown(x, y - R - UI.tile * 0.08, Math.max(9, UI.tile * 0.3));
    }
    UI.tierDrawn = (UI.tierDrawn || 0) + 1;
  }
  function star5(x, y, r) { UI.ctx.fillStyle = '#e0a800'; UI.ctx.strokeStyle = '#5a3d00'; UI.ctx.lineWidth = 1.3; UI.ctx.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; UI.ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } UI.ctx.closePath(); UI.ctx.fill(); UI.ctx.stroke(); }
  function crown(x, y, w) { UI.ctx.fillStyle = '#c0261f'; UI.ctx.strokeStyle = '#4a0a0a'; UI.ctx.lineWidth = 1.4; UI.ctx.beginPath(); UI.ctx.moveTo(x - w / 2, y + w * 0.35); UI.ctx.lineTo(x - w / 2, y - w * 0.2); UI.ctx.lineTo(x - w / 4, y + w * 0.05); UI.ctx.lineTo(x, y - w * 0.35); UI.ctx.lineTo(x + w / 4, y + w * 0.05); UI.ctx.lineTo(x + w / 2, y - w * 0.2); UI.ctx.lineTo(x + w / 2, y + w * 0.35); UI.ctx.closePath(); UI.ctx.fill(); UI.ctx.stroke(); }
  // v1.104.0 status dots under a bug: Oiled, Wet (blue drop), Inked (navy blot); 2 at most.
  // Bug Path review fix 14: each its own shape, not only its colour: Oiled is a black diamond (it was a drop like Wet), and the dots are 4 px at least.
  var DOTS = [['oilT', '#16161a', 'diamond'], ['wetT', '#2463b0', 'drop'], ['inkT', '#1b2a6b', 'blot']];
  UI.DOT_SHAPE = { oilT: 'diamond', wetT: 'drop', inkT: 'blot' };
  function statusDots(b, x, y) {
    var on = DOTS.filter(function (d) { return b[d[0]] > 0; }).slice(0, 2); if (!on.length) return;
    UI.dotsDrawn = (UI.dotsDrawn || 0) + on.length;
    // v1.158.1 (rain-marks) 5.5 px at least (11 px across: clear on a 320 px board, was 4), the Wet drop fills more of it
    var r = Math.max(5.5, UI.tile * 0.15);
    if (b.wetT > 0) { UI.wetDrawn = (UI.wetDrawn || 0) + 1; UI.wetR = r; }
    on.forEach(function (d, i) {
      var cx = x + (i - (on.length - 1) / 2) * r * 2.4;
      UI.ctx.fillStyle = '#fff'; UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = 1; UI.ctx.beginPath(); UI.ctx.arc(cx, y, r, 0, TAU); UI.ctx.fill(); UI.ctx.stroke();
      UI.ctx.fillStyle = d[1]; UI.ctx.beginPath();
      if (d[2] === 'blot') UI.ctx.arc(cx, y, r * 0.55, 0, TAU);
      else if (d[2] === 'diamond') { UI.ctx.moveTo(cx, y - r * 0.7); UI.ctx.lineTo(cx + r * 0.6, y); UI.ctx.lineTo(cx, y + r * 0.7); UI.ctx.lineTo(cx - r * 0.6, y); UI.ctx.closePath(); }
      else { UI.ctx.moveTo(cx, y - r * 0.85); UI.ctx.quadraticCurveTo(cx + r * 0.8, y + r * 0.1, cx, y + r * 0.72); UI.ctx.quadraticCurveTo(cx - r * 0.8, y + r * 0.1, cx, y - r * 0.85); }
      UI.ctx.fill();
      if (d[2] === 'drop') { UI.ctx.fillStyle = '#fff'; UI.ctx.beginPath(); UI.ctx.arc(cx - r * 0.18, y + r * 0.12, r * 0.16, 0, TAU); UI.ctx.fill(); }   // a glint: reads as water
    });
  }
  UI.statusDots = statusDots;
  function ring(c, r, range) {
    UI.ctx.strokeStyle = C.pencil; UI.ctx.lineWidth = 1.5; UI.ctx.fillStyle = C.pencil; UI.ctx.globalAlpha = 0.08;
    UI.ctx.beginPath(); UI.ctx.arc(P(c + 0.5), P(r + 0.5), P(range), 0, 7); UI.ctx.fill(); UI.ctx.globalAlpha = 1; UI.ctx.stroke();
  }
  // v1.126.0 env-effects marks. Tall grass (a road square): green blades, a front row drawn over the bugs, swaying
  // (still under reduced motion). Window light (a build square): sky panes in a wood cross frame and a soft sun pool.
  function envSquares(front) {
    var z = UI.tile, rm = reduced(), g = UI.ctx;
    function each(set, kd) { Object.keys(set || {}).forEach(function (q) { var p = q.split(','); drawPlace(g, kd || set[q], P(+p[0]), P(+p[1]), z, { T: UI.T, rm: rm, c: +p[0], r: +p[1], front: front }); }); }
    each(UI.s.grass, 'grass');
    if (front) return;
    each(UI.s.ink, 'ink'); each(UI.s.ring, 'ring'); each(UI.s.bsq); each(UI.s.win, 'win');
  }
  // v1.140.1 one drawer for each special square: the board and the Library both call it, so they cannot drift.
  // x0, y0 = the square's top left, z = its size; o = { T (clock), rm (reduced motion), c, r (grid, for the seeds),
  // front (grass: the front row), col, n, into (a tunnel hole), vert (a bridge), txt, shut (a gate) }.
  function shutCover(g, x, y, z) {   // a shut door-switch gate: a grey cover and a red bar over its tag
    var q = z * 0.36; g.fillStyle = 'rgba(233,228,216,.8)'; g.fillRect(x - q, y - q, q * 2, q * 2);
    g.strokeStyle = '#a3402e'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - q, y - q); g.lineTo(x + q, y + q); g.stroke();
  }
})();
