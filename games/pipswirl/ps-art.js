// Pip Swirl art: orbs with glyphs (a colour AND a white sign, so no orb is told by colour alone), the day hill,
// the tray, turn dials, foes and heroes in style B (ink outline + wash), shards, the Crest and the camp places.
// Light only. Plain canvas, nothing from outside. Foes and heroes are drawn once per size into a sprite and reused.
// window.PSArt.
(function () {
  'use strict';
  var INK = '#1d1a22';
  var FOES = { moth: { k: 'E' }, toad: { k: 'W' }, snail: { k: 'L' }, wasp: { k: 'S' }, bat: { k: 'M' }, gloom: { k: 'M' }, beetle: { k: 'L' }, crab: { k: 'W' }, frog: { k: 'E' }, cricket: { k: 'S' } };
  var HEROES = { cinder: { k: 'E' }, coalby: { k: 'E' }, flint: { k: 'E' }, ripple: { k: 'W' }, brine: { k: 'W' }, misty: { k: 'W' }, sprout: { k: 'L' }, tansy: { k: 'L' }, moss: { k: 'L' },
    glint: { k: 'S' }, goldie: { k: 'S' }, lumen: { k: 'S' }, dusk: { k: 'M' }, sable: { k: 'M' }, hollow: { k: 'M' } };
  var COL = { E: '#d6452a', W: '#2577cc', L: '#33923b', S: '#e09c12', M: '#7a4cc2', H: '#dc4f8c', X: '#8a8a84' };
  var DARK = { E: '#8e2412', W: '#124a85', L: '#1c5c22', S: '#9a6400', M: '#46257d', H: '#8f2756', X: '#55554f' };
  function shade(g, x, y, r, k) {
    var gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.18, COL[k]); gr.addColorStop(1, DARK[k]);
    return gr;
  }
  // Glyphs, white with a dark edge, centred at 0,0, size s (about r).
  function glyph(g, k, s) {
    g.save(); g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = s * 0.08; g.lineJoin = 'round';
    g.beginPath();
    if (k === 'E') { // flame with two tongues
      g.moveTo(-s * 0.05, -s * 0.64); g.bezierCurveTo(s * 0.12, -s * 0.38, s * 0.22, -s * 0.36, s * 0.26, -s * 0.5);
      g.bezierCurveTo(s * 0.55, -s * 0.15, s * 0.5, s * 0.42, 0, s * 0.5);
      g.bezierCurveTo(-s * 0.48, s * 0.45, -s * 0.52, -s * 0.05, -s * 0.22, -s * 0.28);
      g.bezierCurveTo(-s * 0.16, -s * 0.42, -s * 0.1, -s * 0.5, -s * 0.05, -s * 0.64); g.fill(); g.stroke();
      g.beginPath(); g.fillStyle = COL.E; g.moveTo(0, -s * 0.02); g.bezierCurveTo(s * 0.2, s * 0.12, s * 0.2, s * 0.38, 0, s * 0.38); g.bezierCurveTo(-s * 0.2, s * 0.38, -s * 0.2, s * 0.15, 0, -s * 0.02); g.fill();
    } else if (k === 'W') { // wave curl: two waves
      g.lineWidth = s * 0.17; g.strokeStyle = '#fff'; g.lineCap = 'round';
      for (var i = 0; i < 2; i++) {
        var yy = -s * 0.18 + i * s * 0.38; g.moveTo(-s * 0.5, yy);
        g.bezierCurveTo(-s * 0.25, yy - s * 0.25, -s * 0.05, yy + s * 0.2, s * 0.15, yy - s * 0.05);
        g.bezierCurveTo(s * 0.3, yy - s * 0.2, s * 0.42, yy - s * 0.1, s * 0.5, yy);
      }
      g.stroke();
    } else if (k === 'L') { // leaf
      g.moveTo(-s * 0.45, s * 0.45); g.bezierCurveTo(-s * 0.55, -s * 0.25, s * 0.05, -s * 0.6, s * 0.5, -s * 0.5);
      g.bezierCurveTo(s * 0.55, 0, s * 0.1, s * 0.55, -s * 0.45, s * 0.45); g.fill(); g.stroke();
      g.beginPath(); g.strokeStyle = COL.L; g.lineWidth = s * 0.08; g.moveTo(-s * 0.4, s * 0.4); g.lineTo(s * 0.3, -s * 0.3); g.stroke();
    } else if (k === 'S') { // sun: disc and 8 rays
      g.arc(0, 0, s * 0.24, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.lineWidth = s * 0.12; g.strokeStyle = '#fff'; g.lineCap = 'round';
      for (var a = 0; a < 8; a++) { var t = a * Math.PI / 4; g.moveTo(Math.cos(t) * s * 0.38, Math.sin(t) * s * 0.38); g.lineTo(Math.cos(t) * s * 0.56, Math.sin(t) * s * 0.56); }
      g.stroke();
    } else if (k === 'M') { // crescent
      g.arc(0, 0, s * 0.5, Math.PI * 0.3, Math.PI * 1.7, false);
      g.arc(s * 0.2, -s * 0.06, s * 0.38, Math.PI * 1.55, Math.PI * 0.45, true); g.closePath(); g.fill(); g.stroke();
    } else if (k === 'H') { // heart
      g.moveTo(0, s * 0.5); g.bezierCurveTo(-s * 0.7, 0, -s * 0.45, -s * 0.6, 0, -s * 0.25);
      g.bezierCurveTo(s * 0.45, -s * 0.6, s * 0.7, 0, 0, s * 0.5); g.fill(); g.stroke();
    } else if (k === 'X') { // stone: a cross
      g.lineWidth = s * 0.16; g.strokeStyle = '#eee'; g.lineCap = 'round';
      g.moveTo(-s * 0.3, -s * 0.3); g.lineTo(s * 0.3, s * 0.3); g.moveTo(s * 0.3, -s * 0.3); g.lineTo(-s * 0.3, s * 0.3); g.stroke();
    }
    g.restore();
  }
  function star(g, x, y, r) { g.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke(); }
  function gleamMark(g, x, y, r) {
    g.save(); g.strokeStyle = '#b88a1a'; g.lineWidth = Math.max(2, r * 0.14); g.beginPath(); g.arc(x, y, r * 1.04, 0, 7); g.stroke();
    g.fillStyle = '#fff1c9'; g.strokeStyle = '#8a6400'; g.lineWidth = Math.max(1, r * 0.06); star(g, x + r * 0.72, y - r * 0.72, r * 0.36); g.restore();
  }
  function burrMark(g, x, y, r) {
    g.save(); g.fillStyle = '#6b4a2a'; g.strokeStyle = '#2d1d0e'; g.lineWidth = Math.max(0.8, r * 0.04);
    for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 + 0.3, r1 = r * 0.9, r2 = r * 1.2, d = 0.16; g.beginPath(); g.moveTo(x + Math.cos(a - d) * r1, y + Math.sin(a - d) * r1); g.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); g.lineTo(x + Math.cos(a + d) * r1, y + Math.sin(a + d) * r1); g.closePath(); g.fill(); g.stroke(); }
    g.restore();
  }
  // Danger: a red heart with a white crack (the next strikes can knock the team out). s: size.
  function danger(g, x, y, s) {
    g.save(); g.translate(x, y); g.fillStyle = '#b3201e'; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1.2, s * 0.1); g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, s * 0.5); g.bezierCurveTo(-s * 0.7, 0, -s * 0.45, -s * 0.6, 0, -s * 0.25); g.bezierCurveTo(s * 0.45, -s * 0.6, s * 0.7, 0, 0, s * 0.5); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0, -s * 0.22); g.lineTo(-s * 0.1, 0); g.lineTo(s * 0.08, s * 0.1); g.lineTo(-s * 0.02, s * 0.38); g.stroke(); g.restore();
  }
  // One orb. o: { a: alpha, lift: 0..1 (held), glow: 0..1 (in a set), scale, gleam, burr }
  function orb(g, x, y, r, k, o) {
    o = o || {}; var sc = o.scale == null ? 1 : o.scale; if (sc <= 0.01) return;
    r *= sc;
    g.save(); g.globalAlpha = o.a == null ? 1 : o.a;
    if (o.lift) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x + r * 0.15, y + r * 0.9, r * 0.9, r * 0.3, 0, 0, 7); g.fill(); y -= r * 0.25 * o.lift; r *= 1 + 0.18 * o.lift; }
    if (o.glow) { g.fillStyle = 'rgba(255,240,170,' + (0.7 * o.glow) + ')'; g.beginPath(); g.arc(x, y, r * 1.25, 0, 7); g.fill(); }
    if (k === 'X') { g.fillStyle = shade(g, x, y, r, 'X'); roundRect(g, x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, r * 0.35); g.fill(); }
    else { g.fillStyle = shade(g, x, y, r, k); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = Math.max(1, r * 0.06); g.stroke();
    g.save(); g.translate(x, y + r * 0.04); glyph(g, k, r * 0.92); g.restore();
    if (o.burr) burrMark(g, x, y, r);
    if (o.gleam) gleamMark(g, x, y, r);
    g.restore();
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  // The day hill (light only): sky, sun, two drifting clouds, two hills, grass and small flowers. T: seconds (clouds drift).
  function backdrop(g, w, h, T, o) {
    T = T || 0; o = o || {};
    var sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, o.boss ? '#c9cfe6' : '#bfe3f5'); sky.addColorStop(1, '#eaf6ea');
    g.fillStyle = sky; g.fillRect(-4, -4, w + 8, h + 8);
    g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(w * 0.84, h * 0.2, h * 0.09, 0, 7); g.fill();
    cloud(g, ((w * 0.15 + T * 6) % (w + 80)) - 40, h * 0.18, h * 0.07); cloud(g, ((w * 0.55 + T * 4) % (w + 80)) - 40, h * 0.1, h * 0.05);
    g.fillStyle = '#9fd08a'; g.beginPath(); g.moveTo(-4, h * 0.62); g.quadraticCurveTo(w * 0.3, h * 0.42, w * 0.6, h * 0.58); g.quadraticCurveTo(w * 0.85, h * 0.66, w + 4, h * 0.5); g.lineTo(w + 4, h + 4); g.lineTo(-4, h + 4); g.fill();
    g.fillStyle = '#7dbb6a'; g.beginPath(); g.moveTo(-4, h * 0.78); g.quadraticCurveTo(w * 0.5, h * 0.66, w + 4, h * 0.8); g.lineTo(w + 4, h + 4); g.lineTo(-4, h + 4); g.fill();
    for (var i = 0; i < 9; i++) {
      var gx = (i * 47 + 13) % w, gy = h * 0.84 + (i % 3) * h * 0.05;
      g.strokeStyle = '#4e9a4a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx - 3, gy - 7); g.moveTo(gx, gy); g.lineTo(gx + 3, gy - 8); g.stroke();
      if (i % 3 === 0) { g.fillStyle = ['#f4d35e', '#f28fb1', '#ffffff'][(i / 3) % 3 | 0]; g.beginPath(); g.arc(gx + 6, gy - 4, 2.5, 0, 7); g.fill(); }
    }
  }
  function cloud(g, x, y, r) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.arc(x + r, y + r * 0.2, r * 0.8, 0, 7); g.arc(x - r, y + r * 0.25, r * 0.7, 0, 7); g.fill(); }
  // The board tray: a rounded stone tray with a soft checker.
  function tray(g, x, y, w, h, cols, rows) {
    g.save(); roundRect(g, x, y, w, h, 10); g.fillStyle = '#d9cfbd'; g.fill(); g.strokeStyle = '#a89a80'; g.lineWidth = 2; g.stroke();
    var cw = w / cols, ch = h / rows; g.fillStyle = 'rgba(255,255,255,.28)';
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) if ((r + c) % 2 === 0) g.fillRect(x + c * cw + 1, y + r * ch + 1, cw - 2, ch - 2);
    g.restore();
  }
  // A hedge cell (Straight Maze): a clipped green block.
  function hedge(g, x, y, r) {
    g.save(); roundRect(g, x - r * 0.95, y - r * 0.95, r * 1.9, r * 1.9, r * 0.3);
    var f = g.createLinearGradient(0, y - r, 0, y + r); f.addColorStop(0, '#6fb365'); f.addColorStop(1, '#2d6b2c'); g.fillStyle = f; g.fill();
    g.strokeStyle = INK; g.lineWidth = Math.max(1, r * 0.07); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = Math.max(1, r * 0.06);
    for (var i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * r * 0.5 - r * 0.15, y - r * 0.45); g.lineTo(x + i * r * 0.5, y - r * 0.7); g.lineTo(x + i * r * 0.5 + r * 0.15, y - r * 0.45); g.stroke(); }
    g.restore();
  }
  // A hidden orb (Fog): a grey disc with a "?".
  function hidden(g, x, y, r) {
    g.save(); var f = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r); f.addColorStop(0, '#f4f2ee'); f.addColorStop(1, '#8d8a96');
    g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = Math.max(1, r * 0.06); g.stroke();
    g.fillStyle = '#3a3546'; g.font = '700 ' + Math.round(r * 1.1) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', x, y + r * 0.06);
    g.restore();
  }
  // A foe's turn dial: a round tag with the turns until it strikes; red at 1.
  function dial(g, x, y, n, warn, sc) {
    sc = sc || 1; g.save(); g.translate(x, y); g.scale(sc, sc);
    g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fillStyle = warn ? '#b3201e' : '#fff'; g.fill();
    g.lineWidth = 2; g.strokeStyle = warn ? '#fff' : '#111'; g.stroke();
    g.fillStyle = warn ? '#fff' : '#111'; g.font = '700 13px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 0, 1);
    g.restore();
  }
  // ---- shapes: 6 foes and 15 heroes, each a list of [role, SVG path] in a 100 x 100 box (ground at y 92) ----
  function C(x, y, r) { return 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0Z'; }
  function E(x, y, rx, ry) { return 'M' + (x - rx) + ' ' + y + 'a' + rx + ' ' + ry + ' 0 1 0 ' + 2 * rx + ' 0a' + rx + ' ' + ry + ' 0 1 0 ' + -2 * rx + ' 0Z'; }
  var FOE = {
    moth: { fly: 1, hatch: 35, parts: [
      ['line', 'M47 24Q40 12 30 9M53 24Q60 12 70 9'],
      ['tex', 'M44 18l-3-4M40 14l-4-2M56 18l3-4M60 14l4-2'],
      ['wing', 'M47 56L20 60Q16 78 34 82L48 64Z'], ['wing', 'M53 56L80 60Q84 78 66 82L52 64Z'],
      ['body', 'M48 44L14 18Q5 30 12 47L46 57Z'], ['body', 'M52 44L86 18Q95 30 88 47L54 57Z'],
      ['dark', 'M14 18Q5 30 12 47L19 45Q15 33 22 25Z'], ['dark', 'M86 18Q95 30 88 47L81 45Q85 33 78 25Z'],
      ['tex', 'M45 48L21 27M45 52L16 39M46 60L26 72M55 48L79 27M55 52L84 39M54 60L74 72'],
      ['accent', C(28, 35, 4.5)], ['accent', C(72, 35, 4.5)],
      ['body', 'M50 33Q58 37 57 52Q56 72 50 83Q44 72 43 52Q42 37 50 33Z'],
      ['tex', 'M44 58Q50 61 56 58M45 66Q50 69 55 66M46 74Q50 76 54 74'],
      ['line', 'M45 60L37 71M55 60L63 71'],
      ['body', C(50, 28, 7)], ['eye', C(46.8, 28, 1.7)], ['eye', C(53.2, 28, 1.7)]] },
    toad: { hatch: 25, parts: [
      ['dark', 'M14 88Q3 72 18 63Q31 65 31 88Z'], ['dark', 'M86 88Q97 72 82 63Q69 65 69 88Z'],
      ['body', 'M14 88Q8 60 28 50Q36 34 50 36Q64 34 72 50Q92 60 86 88Z'],
      ['body', C(35, 41, 8)], ['body', C(65, 41, 8)],
      ['tex', 'M27 51Q35 47 40 53M60 53Q65 47 73 51M20 76Q24 80 30 80M80 76Q76 80 70 80'],
      ['tex', C(30, 57, 1.8) + C(44, 50, 1.4) + C(58, 50, 1.8) + C(71, 59, 1.6) + C(52, 57, 1.2) + C(24, 68, 1.5) + C(77, 68, 1.5)],
      ['accent', E(50, 75, 12, 6)],
      ['line', 'M23 63Q50 72 77 63'],
      ['line', 'M37 86L33 92M41 86L41 92M59 86L59 92M63 86L67 92'],
      ['eye', E(35, 41, 3.2, 1.6)], ['eye', E(65, 41, 3.2, 1.6)]] },
    snail: { hatch: 60, flip: 1, parts: [
      ['body', 'M6 88Q9 74 26 72L80 74Q91 80 88 88Z'],
      ['body', 'M10 87Q7 62 20 58Q31 58 30 75Z'],
      ['line', 'M16 60L10 44M23 59L25 42'],
      ['eye', C(10, 43, 2.2)], ['eye', C(25, 41, 2.2)],
      ['tex', 'M33 83L39 81M46 84L52 82M62 84L68 82M8 76Q12 78 15 76'],
      ['accent', 'M40 37L35 24L47 32ZM57 31L58 17L64 31ZM75 36L84 27L80 41ZM84 55L95 55L84 62ZM36 50L26 46L34 58Z'],
      ['dark', C(59, 56, 26)],
      ['tex', 'M59 56m-4 0a4 4 0 1 1 8 0a9 9 0 1 1-17 2a14 14 0 1 1 28-2a19 19 0 1 1-38 4']] },
    wasp: { fly: 1, hatch: 50, parts: [
      ['wing', 'M44 41Q30 8 15 14Q19 31 42 47Z'], ['wing', 'M50 41Q56 6 71 10Q71 30 52 47Z'],
      ['tex', 'M42 44L22 18M50 42L64 14'],
      ['line', 'M88 66L95 70'],
      ['line', 'M42 62L36 76L32 81M48 63L48 78L46 85M54 62L60 76L64 82'],
      ['body', 'M55 50Q80 45 89 62Q87 77 68 75Q55 71 51 58Z'],
      ['accent', 'M65 48Q72 60 67 74L73 75Q78 60 72 47ZM78 51Q84 62 80 73L84 70Q88 62 83 54Z'],
      ['body', E(45, 54, 10, 9)],
      ['tex', 'M40 50Q45 47 50 50M40 58Q45 61 50 58'],
      ['line', 'M30 44Q26 32 18 30M33 44Q34 32 28 25'],
      ['body', C(30, 53, 9)],
      ['line', 'M23 57L18 61M25 59L23 64'],
      ['eye', E(26.5, 50, 2.2, 2.8)]] },
    bat: { fly: 1, hatch: 70, parts: [
      ['dark', 'M45 46L28 28L4 34Q10 42 8 52Q16 46 20 56Q26 48 32 58Q38 50 46 61Z'],
      ['dark', 'M55 46L72 28L96 34Q90 42 92 52Q84 46 80 56Q74 48 68 58Q62 50 54 61Z'],
      ['tex', 'M44 48L9 51M40 44L20 55M43 52L32 57M56 48L91 51M60 44L80 55M57 52L68 57'],
      ['body', 'M43 42L39 25L48 37ZM57 42L61 25L52 37Z'],
      ['body', 'M50 37Q60 41 59 56Q58 71 50 75Q42 71 41 56Q40 41 50 37Z'],
      ['tex', 'M45 59l2 3M51 61l2 3M47 67l2 3M43 53l-2 3M57 53l2 3M53 68l-1 3'],
      ['accent', 'M47 58a4.5 4.5 0 1 0 7 4a3.4 3.4 0 1 1-7-4Z'],
      ['fang', 'M47 52L48 55.5L49.4 52ZM50.6 52L52 55.5L53 52Z'],
      ['line', 'M47 75L46 81M53 75L54 81'],
      ['eye', C(46, 46, 1.8)], ['eye', C(54, 46, 1.8)]] },
    gloom: { hatch: 75, boss: 1, parts: [
      ['dark', 'M38 22Q25 11 29 5Q33 13 43 17ZM62 22Q75 11 71 5Q67 13 57 17Z'],
      ['dark', 'M22 44Q7 54 9 71L13 66L14 75L18 68L21 75Q20 60 28 52ZM78 44Q93 54 91 71L87 66L86 75L82 68L79 75Q80 60 72 52Z'],
      ['body', 'M50 13Q74 15 78 40Q84 62 92 89L82 82L76 91L66 82L58 91L50 82L42 91L34 82L24 91L18 82L8 89Q16 62 22 40Q26 15 50 13Z'],
      ['tex', 'M30 60L26 80M40 62L38 84M60 62L62 84M70 60L74 80M33 30Q29 44 31 56M67 30Q71 44 69 56'],
      ['dark', 'M50 19Q67 21 67 40Q65 55 50 57Q35 55 33 40Q33 21 50 19Z'],
      ['mask', 'M50 25Q60 27 60 39Q58 50 50 52Q42 50 40 39Q40 27 50 25Z'],
      ['tex', 'M50 25L49 31L51 35M44 46Q50 49 56 46'],
      ['accent', 'M44 61A8 8 0 1 0 56 70A6 6 0 1 1 44 61Z'],
      ['eye', 'M42 37L48 38.5L42 40ZM58 37L52 38.5L58 40Z']] },
    beetle: { hatch: 40, parts: [
      ['line', 'M30 70L17 82M38 75L32 89M62 75L68 89M70 70L83 82'],
      ['body', E(50, 62, 30, 22)],
      ['line', 'M50 41L50 76'],
      ['tex', C(38, 56, 1.6) + C(62, 56, 1.6) + C(40, 68, 1.4) + C(60, 68, 1.4) + C(34, 62, 1.2) + C(66, 62, 1.2)],
      ['accent', 'M30 47L24 34L36 43ZM43 41L42 27L50 40ZM57 41L60 27L62 42ZM70 47L77 35L72 49Z'],
      ['dark', E(50, 80, 12, 8)],
      ['line', 'M45 75L39 67M55 75L61 67'],
      ['eye', C(46, 79, 1.9)], ['eye', C(54, 79, 1.9)]] },
    crab: { hatch: 45, parts: [
      ['line', 'M28 74L18 88M35 78L30 90M65 78L70 90M72 74L82 88'],
      ['line', 'M22 52L27 62M78 52L73 62'],
      ['body', 'M15 51Q3 40 11 28Q20 31 18 40Q25 37 26 46Q22 56 15 51Z'], ['body', 'M85 51Q97 40 89 28Q80 31 82 40Q75 37 74 46Q78 56 85 51Z'],
      ['body', E(50, 67, 29, 16)],
      ['line', 'M44 54L42 43M56 54L58 43'],
      ['accent', 'M40 65L50 57L60 65L50 74Z'], ['tex', 'M40 65L60 65M50 57L50 74'],
      ['eye', C(42, 41, 2.8)], ['eye', C(58, 41, 2.8)]] },
    frog: { hatch: 30, parts: [
      ['wing', C(50, 60, 41)], ['wing', C(86, 26, 6) + C(14, 32, 4)],
      ['dark', 'M18 88Q12 80 22 75L31 88ZM82 88Q88 80 78 75L69 88Z'],
      ['body', 'M22 88Q16 64 32 57Q38 45 50 47Q62 45 68 57Q84 64 78 88Z'],
      ['body', C(39, 51, 7)], ['body', C(61, 51, 7)],
      ['line', 'M34 67Q50 75 66 67'],
      ['accent', E(50, 80, 10, 5)],
      ['tex', C(30, 70, 1.4) + C(70, 70, 1.4) + C(44, 60, 1.2) + C(57, 60, 1.2)],
      ['eye', E(39, 51, 2.8, 1.5)], ['eye', E(61, 51, 2.8, 1.5)]] },
    cricket: { hatch: 40, flip: 1, parts: [
      ['line', 'M40 72L33 88M50 73L52 88M30 70L19 85'],
      ['dark', 'M55 60L76 33L82 37L64 66Z'], ['line', 'M79 35L90 88'],
      ['body', 'M22 66Q30 52 58 54Q82 56 86 66Q82 75 58 75Q30 77 22 66Z'],
      ['accent', 'M40 57Q61 51 82 61Q61 65 40 61Z'],
      ['tex', 'M46 65L46 73M56 65L56 74M66 65L66 73'],
      ['body', C(21, 62, 10)],
      ['line', 'M16 55Q6 30 20 13M20 53Q21 30 37 17'],
      ['eye', C(17, 60, 2.3)]] }
  };
  // Heroes: head circle r 30 at 50,58, so the hero's r is 30 box units.
  var head = ['body', C(50, 58, 30)], muzzle = ['mask', E(50, 69, 17, 11)];
  function face(extra) { return [head, muzzle, ['eye', C(40, 54, 2.8)], ['eye', C(60, 54, 2.8)]].concat(extra || []); }
  var HERO = {
    cinder: [['dark', 'M24 47L27 15L44 33ZM76 47L73 15L56 33Z']].concat(face([['eye', E(50, 63, 3.4, 2.4)], ['tex', 'M30 44l6 2M70 44l-6 2']])),
    ripple: [['dark', C(28, 35, 8) + C(72, 35, 8)]].concat(face([['eye', E(50, 63, 3.4, 2.4)], ['line', 'M56 69L74 65M44 69L26 65']])),
    sprout: [['accent', 'M50 29Q36 13 23 19Q34 30 50 29ZM50 29Q64 13 77 19Q66 30 50 29Z'], ['line', 'M50 29L50 24']].concat(face([['eye', E(50, 63, 3.4, 2.4)]])),
    glint: [['dark', 'M43 31Q50 4 58 31Z']].concat(face([['accent', 'M45 61L55 61L50 69Z']])),
    dusk: [['dark', 'M24 45L21 18L42 32ZM76 45L79 18L58 32Z']].concat(face([['tex', C(40, 54, 6) + C(60, 54, 6)], ['accent', 'M47 61L53 61L50 66Z']]))
  };

  var eyes = [['eye', C(40, 54, 2.8)], ['eye', C(60, 54, 2.8)]];
  function face2(pre, extra) { return pre.concat([head, muzzle], eyes, extra || []); }
  var NEW = {
    coalby: face2([['dark', C(27, 36, 7) + C(73, 36, 7)]], [['dark', 'M44 29Q50 25 56 29L54 49Q50 52 46 49Z'], ['accent', E(50, 64, 3.5, 2.5)]]),
    flint: face2([['dark', 'M34 33L39 19L44 30L50 15L56 30L61 19L66 33Z']], [['tex', C(33, 63, 1.6) + C(67, 63, 1.6) + C(30, 58, 1.2) + C(70, 58, 1.2)], ['line', 'M44 72Q50 75 56 72']]),
    brine: face2([['dark', 'M24 44Q9 27 21 14Q24 25 31 25Q28 16 35 17Q38 32 29 45ZM76 44Q91 27 79 14Q76 25 69 25Q72 16 65 17Q62 32 71 45Z']], [['line', 'M44 71Q50 74 56 71']]),
    misty: face2([['line', 'M52 29Q58 11 77 7M55 30Q64 18 79 17']], [['accent', 'M44 62L56 62L50 76Z']]),
    tansy: face2([['dark', 'M21 56L15 43L26 44L23 30L34 35L37 22L45 30L50 18L55 30L63 22L66 35L77 30L74 44L85 43L79 56Z']], [['accent', E(50, 64, 3.2, 2.4)]]),
    moss: face2([['dark', 'M22 52Q23 22 50 20Q77 22 78 52Q65 41 50 41Q35 41 22 52Z'], ['tex', 'M38 26L44 36L56 36L62 26M30 40L38 36M70 40L62 36']], [['line', 'M44 72Q50 75 56 72']]),
    goldie: face2([['dark', 'M50 18L58 25L68 22L71 32L80 37L76 47L82 56L75 63L77 73L68 75L64 84L55 81L50 88L45 81L36 84L32 75L23 73L25 63L18 56L24 47L20 37L29 32L32 22L42 25Z']], [['accent', 'M46 62L54 62L50 67Z']]),
    lumen: face2([['line', 'M44 31Q40 16 31 13M56 31Q60 16 69 13'], ['accent', C(31, 13, 3.4) + C(69, 13, 3.4)]], [['accent', E(50, 66, 3, 2)]]),
    sable: face2([['dark', 'M27 44L25 14L45 31ZM73 44L75 14L55 31Z']], [['accent', 'M45 37A7 7 0 1 0 55 44A5.5 5.5 0 1 1 45 37Z'], ['line', 'M57 69L75 66M57 72L74 73M43 69L25 66M43 72L26 73']]),
    hollow: [['dark', C(27, 35, 8) + C(73, 35, 8)], head, muzzle, ['dark', 'M22 55Q36 45 50 52Q64 45 78 55Q64 62 50 57Q36 62 22 55Z'], ['fang', C(40, 54, 2.6)], ['fang', C(60, 54, 2.6)], ['accent', E(50, 64, 3.2, 2.4)]]
  };

  Object.keys(NEW).forEach(function (id) { HERO[id] = NEW[id]; });

  // ---- style B: ink + wash (light only) ----
  function tint(hex, t) { var n = parseInt(hex.slice(1), 16), r = n >> 16, gg = n >> 8 & 255, b = n & 255; r += (255 - r) * t; gg += (255 - gg) * t; b += (255 - b) * t; return 'rgb(' + (r | 0) + ',' + (gg | 0) + ',' + (b | 0) + ')'; }
  function drawB(g, parts, o) {
    var px = o.px, ink = '#1d1a22', col = COL[o.k], dk = DARK[o.k];
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    parts.forEach(function (p) {
      var r = p[0], P = new Path2D(p[1]);
      if (r === 'line' || r === 'tex') {
        g.strokeStyle = r === 'tex' ? 'rgba(29,26,34,.55)' : ink; g.lineWidth = (r === 'tex' ? 0.9 : 1.8) * px; g.stroke(P); return;
      }
      var fill;
      if (r === 'eye') fill = o.foe ? '#fff1b8' : ink;
      else if (r === 'fang' || r === 'mask') fill = '#ece6d6';
      else if (r === 'wing') fill = 'rgba(235,240,245,.55)';
      else if (r === 'accent') fill = o.foe ? col : tint(col, 0.15);
      else if (r === 'dark') fill = o.foe ? dk : tint(dk, 0.25);
      else { fill = g.createLinearGradient(0, 10, 0, 92); fill.addColorStop(0, tint(col, o.foe ? 0.45 : 0.35)); fill.addColorStop(1, tint(dk, o.foe ? 0.1 : 0.2)); }
      g.fillStyle = fill; g.fill(P);
      if (o.foe && (r === 'body' || r === 'dark' || r === 'mask')) { // shadow wash, low on the shape
        g.save(); g.clip(P); var sh = g.createLinearGradient(0, 30, 0, 95); sh.addColorStop(0, 'rgba(20,16,30,0)'); sh.addColorStop(1, 'rgba(20,16,30,.45)'); g.fillStyle = sh; g.fillRect(0, 0, 100, 100); g.restore();
      }
      if (r === 'eye' && o.foe) { g.strokeStyle = ink; g.lineWidth = 0.7 * px; g.stroke(P); return; }
      g.strokeStyle = ink; g.lineWidth = (r === 'wing' ? 1.3 : r === 'fang' ? 0.8 : o.foe ? 2.4 : 1.3) * px; if (r !== 'eye') g.stroke(P);
    });
    g.restore();
  }

  // ---- sprites: each foe / hero drawn once per size (and a white silhouette for the hit flash) ----
  var CACHE = {};
  function sprite(kind, id, r, white) {
    var dpr = Math.min(2, (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1), key = kind + id + Math.round(r * 2) + (white ? 'w' : '') + dpr;
    if (CACHE[key]) return CACHE[key];
    var isFoe = kind === 'f', size = Math.ceil(r * (isFoe ? 3.5 : 3.8)), c = document.createElement('canvas');
    c.width = c.height = Math.ceil(size * dpr); var g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var cx = size / 2, cy = size / 2;
    if (isFoe) {
      var f = FOE[id], s = r / 38;
      g.translate(cx, cy); g.translate(-50 * s, r * 0.95 - (f.fly ? 98 : 92) * s); g.scale(s, s);
      if (f.flip) { g.translate(100, 0); g.scale(-1, 1); }
      if (white) { g.fillStyle = '#fff'; f.parts.forEach(function (p) { if (p[0] !== 'line' && p[0] !== 'tex') g.fill(new Path2D(p[1])); }); }
      else drawB(g, f.parts, { k: FOES[id].k, px: 1 / s, foe: 1 });
    } else {
      var hs = r / 30; g.translate(cx, cy); g.scale(hs, hs); g.translate(-50, -58);
      drawB(g, HERO[id], { k: HEROES[id].k, px: 1 / hs, foe: 0 });
    }
    var out = { c: c, size: size };
    CACHE[key] = out; return out;
  }
  // A foe at x, y (its middle), size r. o: { knock (px), grow, flash 0..1 }
  function foe(g, x, y, r, id, o) {
    o = o || {}; var f = FOE[id];
    g.save(); g.translate(x + (o.knock || 0), y);
    g.fillStyle = 'rgba(0,0,0,' + (f.fly ? 0.12 : 0.2) + ')'; g.beginPath(); g.ellipse(0, r * 0.95, r * (f.fly ? 0.6 : 0.95), r * 0.16, 0, 0, 7); g.fill();
    var gr = 1 + (o.grow || 0); g.scale(gr, gr);
    if (o.a != null) g.globalAlpha = o.a;
    var sp = sprite('f', id, r);
    g.drawImage(sp.c, -sp.size / 2, -sp.size / 2, sp.size, sp.size);
    if (o.flash) { var wh = sprite('f', id, r, true); g.globalAlpha = Math.min(1, o.flash) * (o.a == null ? 1 : o.a); g.drawImage(wh.c, -wh.size / 2, -wh.size / 2, wh.size, wh.size); }
    g.restore();
  }
  // A hero head at x, y, size r. o: { hop (px), grow, a (alpha), grey }
  function hero(g, x, y, r, id, o) {
    o = o || {};
    g.save(); g.translate(x, y + (o.hop || 0)); g.scale(1 + (o.grow || 0), 1 - (o.grow || 0) * 0.5);
    if (o.a != null) g.globalAlpha = o.a;
    if (o.grey) g.globalAlpha = 0.3;
    var sp = sprite('h', id, r); g.drawImage(sp.c, -sp.size / 2, -sp.size / 2, sp.size, sp.size);
    g.restore();
  }
  // ---- shards, the Crest, the camp places ----
  var SH = { E: ['#d6452a', '#8e2412', 'Ember'], W: ['#2577cc', '#124a85', 'Wave'], L: ['#33923b', '#1c5c22', 'Leaf'], G: ['#e09c12', '#7a4cc2', 'Glow'] };
  function tint2(hex, t) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; return 'rgb(' + ((r + (255 - r) * t) | 0) + ',' + ((g + (255 - g) * t) | 0) + ',' + ((b + (255 - b) * t) | 0) + ')'; }
  function wash(g, top, bot, y0, y1) { var f = g.createLinearGradient(0, y0, 0, y1); f.addColorStop(0, top); f.addColorStop(1, bot); return f; }
  // A shard: a 6-sided gem with a facet line. Glow is half Sun gold, half Moon purple.
  function shard(g, x, y, r, k) {
    var c = SH[k];
    g.save(); g.translate(x, y); g.lineJoin = 'round';
    var P = new Path2D(); P.moveTo(0, -r); P.lineTo(r * 0.72, -r * 0.35); P.lineTo(r * 0.55, r * 0.7); P.lineTo(0, r); P.lineTo(-r * 0.55, r * 0.7); P.lineTo(-r * 0.72, -r * 0.35); P.closePath();
    if (k === 'G') {
      g.save(); g.clip(P); g.fillStyle = wash(g, tint2('#e09c12', 0.35), '#9a6400', -r, r); g.fillRect(-r, -r, r, 2 * r);
      g.fillStyle = wash(g, tint2('#7a4cc2', 0.35), '#46257d', -r, r); g.fillRect(0, -r, r, 2 * r); g.restore();
    } else { g.fillStyle = wash(g, tint(c[0], 0.4), c[1], -r, r); g.fill(P); }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = Math.max(1, r * 0.1); g.beginPath(); g.moveTo(-r * 0.4, -r * 0.3); g.lineTo(0, -r * 0.62); g.lineTo(r * 0.12, -r * 0.1); g.stroke();
    g.strokeStyle = INK; g.lineWidth = Math.max(1, r * 0.14); g.stroke(P);
    g.restore();
  }
  // A Crest: a gold shield with a star.
  function crest(g, x, y, r) {
    g.save(); g.translate(x, y); g.lineJoin = 'round';
    var P = new Path2D(); P.moveTo(-r * 0.8, -r * 0.85); P.lineTo(r * 0.8, -r * 0.85); P.quadraticCurveTo(r * 0.85, r * 0.35, 0, r); P.quadraticCurveTo(-r * 0.85, r * 0.35, -r * 0.8, -r * 0.85); P.closePath();
    g.fillStyle = wash(g, '#ffe39a', '#c48a10', -r, r); g.fill(P); g.strokeStyle = INK; g.lineWidth = Math.max(1, r * 0.13); g.stroke(P);
    g.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.2 : r * 0.46; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr - r * 0.05); }
    g.closePath(); g.fillStyle = '#fff8e2'; g.fill(); g.lineWidth = Math.max(0.8, r * 0.07); g.stroke();
    g.restore();
  }
  // Buildings, drawn in a box of size s centred at x, bottom at y. id: trialE/W/L/G, maze, board, gate, rush, plot.
  function building(g, x, y, s, id, o) {
    o = o || {}; g.save(); g.translate(x, y); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = Math.max(1.2, s * 0.035);
    g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(0, 0, s * 0.48, s * 0.09, 0, 0, 7); g.fill();
    if (id === 'plot') {
      g.setLineDash([s * 0.06, s * 0.06]); g.strokeStyle = 'rgba(29,26,34,.55)'; g.beginPath(); g.ellipse(0, -s * 0.04, s * 0.42, s * 0.12, 0, 0, 7); g.stroke(); g.setLineDash([]);
      g.lineWidth = s * 0.06; g.beginPath(); g.moveTo(0, -s * 0.3); g.lineTo(0, -s * 0.06); g.moveTo(-s * 0.12, -s * 0.18); g.lineTo(s * 0.12, -s * 0.18); g.stroke();
      g.restore(); return;
    }
    var stone = wash(g, '#ece6d6', '#a89a80', -s, 0);
    if (id.indexOf('trial') === 0) { // a stone arch with the element orb on top
      var k = id.slice(5), ok = { E: 'E', W: 'W', L: 'L', G: 'S' }[k];
      var P = new Path2D(); P.moveTo(-s * 0.36, 0); P.lineTo(-s * 0.36, -s * 0.5); P.quadraticCurveTo(-s * 0.36, -s * 0.8, 0, -s * 0.8); P.quadraticCurveTo(s * 0.36, -s * 0.8, s * 0.36, -s * 0.5); P.lineTo(s * 0.36, 0);
      P.lineTo(s * 0.18, 0); P.lineTo(s * 0.18, -s * 0.45); P.quadraticCurveTo(s * 0.18, -s * 0.6, 0, -s * 0.6); P.quadraticCurveTo(-s * 0.18, -s * 0.6, -s * 0.18, -s * 0.45); P.lineTo(-s * 0.18, 0); P.closePath();
      g.fillStyle = stone; g.fill(P); g.stroke(P);
      g.fillStyle = tint2(SH[k][0], 0.55); g.beginPath(); g.moveTo(-s * 0.17, 0); g.lineTo(-s * 0.17, -s * 0.45); g.quadraticCurveTo(-s * 0.17, -s * 0.59, 0, -s * 0.59); g.quadraticCurveTo(s * 0.17, -s * 0.59, s * 0.17, -s * 0.45); g.lineTo(s * 0.17, 0); g.fill();
      orb(g, 0, -s * 0.9, s * 0.14, ok);
    } else if (id === 'maze') { // low hedges in straight lines
      g.fillStyle = wash(g, tint2('#33923b', 0.3), '#1c5c22', -s * 0.4, 0);
      [[-0.45, -0.32, 0.9, 0.12], [-0.45, -0.32, 0.12, 0.32], [0.05, -0.2, 0.12, 0.2], [-0.2, -0.12, 0.62, 0.12]].forEach(function (b) { g.beginPath(); g.rect(b[0] * s, b[1] * s, b[2] * s, b[3] * s); g.fill(); g.stroke(); });
      g.fillStyle = '#ece6d6'; g.beginPath(); g.rect(s * 0.3, -s * 0.62, s * 0.05, s * 0.32); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(s * 0.35, -s * 0.62); g.lineTo(s * 0.55, -s * 0.55); g.lineTo(s * 0.35, -s * 0.48); g.fillStyle = '#2577cc'; g.fill(); g.stroke();
    } else if (id === 'board') { // notice board on two posts
      g.fillStyle = wash(g, '#c99a6a', '#7a5434', -s * 0.8, 0);
      g.beginPath(); g.rect(-s * 0.3, -s * 0.5, s * 0.06, s * 0.5); g.rect(s * 0.24, -s * 0.5, s * 0.06, s * 0.5); g.fill(); g.stroke();
      g.beginPath(); g.rect(-s * 0.4, -s * 0.82, s * 0.8, s * 0.42); g.fill(); g.stroke();
      ['#fff8ec', '#fff1c9', '#e7eefb'].forEach(function (c, i) { g.save(); g.translate(-s * 0.24 + i * s * 0.24, -s * 0.62); g.rotate((i - 1) * 0.12); g.fillStyle = c; g.beginPath(); g.rect(-s * 0.09, -s * 0.12, s * 0.18, s * 0.22); g.fill(); g.lineWidth = 1; g.stroke(); g.restore(); });
    } else if (id === 'gate') { // round moon gate
      g.fillStyle = wash(g, tint2('#7a4cc2', 0.55), '#46257d', -s, 0);
      var Q = new Path2D(); Q.rect(-s * 0.42, -s * 0.86, s * 0.84, s * 0.86); Q.moveTo(s * 0.26, -s * 0.4); Q.arc(0, -s * 0.4, s * 0.26, 0, Math.PI * 2, true);
      g.fill(Q, 'evenodd'); g.stroke(Q);
      g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(0, -s * 0.4, s * 0.25, 0, 7); g.fill();
      g.fillStyle = '#f3ecc8'; g.beginPath(); g.arc(s * 0.02, -s * 0.66, s * 0.08, 0, 7); g.fill(); g.stroke();
    } else if (id === 'rush') { // a tower with a flag
      g.fillStyle = stone; g.beginPath(); g.moveTo(-s * 0.24, 0); g.lineTo(-s * 0.2, -s * 0.72); g.lineTo(s * 0.2, -s * 0.72); g.lineTo(s * 0.24, 0); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); for (var i = 0; i < 4; i++) g.rect(-s * 0.24 + i * s * 0.14, -s * 0.84, s * 0.08, s * 0.12); g.fill(); g.stroke();
      g.fillStyle = INK; g.beginPath(); g.moveTo(-s * 0.06, 0); g.lineTo(-s * 0.06, -s * 0.2); g.quadraticCurveTo(0, -s * 0.28, s * 0.06, -s * 0.2); g.lineTo(s * 0.06, 0); g.fill();
      g.beginPath(); g.moveTo(0, -s * 0.84); g.lineTo(0, -s * 1.08); g.stroke(); g.fillStyle = '#d6452a'; g.beginPath(); g.moveTo(0, -s * 1.08); g.lineTo(s * 0.24, -s * 1.0); g.lineTo(0, -s * 0.93); g.fill(); g.stroke();
    }
    else if (id === 'climb') { // Long Climb: a rock peak with a ladder and a flag on top
      g.fillStyle = stone; g.beginPath(); g.moveTo(-s * 0.44, 0); g.lineTo(-s * 0.1, -s * 0.86); g.lineTo(s * 0.04, -s * 0.7); g.lineTo(s * 0.14, -s * 0.8); g.lineTo(s * 0.44, 0); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = '#7a5434'; g.lineWidth = Math.max(1.2, s * 0.04); g.beginPath(); g.moveTo(-s * 0.16, 0); g.lineTo(-s * 0.06, -s * 0.78); g.moveTo(s * 0.02, 0); g.lineTo(s * 0.06, -s * 0.74);
      for (var q = 1; q < 6; q++) { var t = q / 6; g.moveTo(-s * 0.16 + s * 0.1 * t, -s * 0.78 * t); g.lineTo(s * 0.02 + s * 0.04 * t, -s * 0.74 * t); } g.stroke();
      g.strokeStyle = INK; g.lineWidth = Math.max(1.2, s * 0.035); g.beginPath(); g.moveTo(-s * 0.1, -s * 0.86); g.lineTo(-s * 0.1, -s * 1.06); g.stroke();
      g.fillStyle = '#e09c12'; g.beginPath(); g.moveTo(-s * 0.1, -s * 1.06); g.lineTo(s * 0.12, -s * 0.99); g.lineTo(-s * 0.1, -s * 0.92); g.fill(); g.stroke();
    }
    if (o.lock) { g.fillStyle = 'rgba(235,235,232,.55)'; g.fillRect(-s * 0.5, -s * 1.1, s, s * 1.1); }
    g.restore();
  }
  // DOM helper: draw every <canvas data-art="..."> in a node (orb:E, shard:W, crest, hero:cinder, hero:coalby:off, foe:moth, place:trialL).
  function fill(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('canvas[data-art]'), function (c) {
      var art = c.getAttribute('data-art');
      if (c.__drawn === art) return;
      var a = art.split(':'), px = +c.getAttribute('data-px') || 24, dpr = Math.min(2, devicePixelRatio || 1);
      c.width = c.height = Math.round(px * dpr); c.style.width = c.style.height = px + 'px'; c.setAttribute('aria-hidden', 'true');
      var g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, px, px);
      if (a[0] === 'orb') orb(g, px / 2, px / 2, px * (a[2] ? 0.36 : 0.44), a[1], { gleam: a[2] === 'g', burr: a[2] === 'b' });
      else if (a[0] === 'danger') danger(g, px / 2, px * 0.52, px * 0.8);
      else if (a[0] === 'shard') shard(g, px / 2, px / 2, px * 0.44, a[1]);
      else if (a[0] === 'crest') crest(g, px / 2, px / 2, px * 0.44);
      else if (a[0] === 'hero') hero(g, px / 2, px * 0.56, px * 0.36, a[1], { grey: a[2] === 'off' });
      else if (a[0] === 'foe') foe(g, px / 2, px * 0.45, px * 0.3, a[1]);
      else if (a[0] === 'place') building(g, px / 2, px * 0.92, px * 0.8, a[1], { lock: a[2] === 'off' });
      c.__drawn = art;
    });
  }
  function tag(art, px, cls) { return '<canvas class="' + (cls || 'pi') + '" data-art="' + art + '" data-px="' + (px || 16) + '"></canvas>'; }
  window.PSArt = { K: ['E', 'W', 'L', 'S', 'M', 'H'], COL: COL, DARK: DARK, INK: INK, orb: orb, glyph: glyph, roundRect: roundRect, backdrop: backdrop, tray: tray, hedge: hedge, hidden: hidden,
    dial: dial, danger: danger, gleamMark: gleamMark, burrMark: burrMark, foe: foe, hero: hero, sprite: sprite, FOE: FOE, HERO: HERO, shard: shard, crest: crest, building: building, fill: fill, tag: tag, SH: SH };
})();
