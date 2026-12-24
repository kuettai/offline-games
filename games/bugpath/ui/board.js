// Bug Path UI, part 3 of 5: the board. Layout (the tile size fits the screen), colours, the tower icons, the world
// backgrounds (Desk, Garden, Kitchen, Attic: painted once into offscreen canvases), the dark layer, bugs, and draw().
(function () {
  'use strict';
  var UI = window.BugPathUI = window.BugPathUI || {};
  var wrap = UI.wrap, cv = UI.cv, C = UI.C, flap = UI.flap, prog = UI.prog, hiddenAlpha = UI.hiddenAlpha, puffs = UI.puffs, glueStrings = UI.glueStrings, CHAR = UI.CHAR, shellCracks = UI.shellCracks, frostShell = UI.frostShell, burn = UI.burn, burnTick = UI.burnTick, harvest = UI.harvest, shk = UI.shk, lamps = UI.lamps, drawUfx = UI.drawUfx;
  UI.fit = fit; UI.readColors = readColors; UI.drawTower = drawTower; UI.drawBug = drawBug; UI.draw = draw;

  var BP = window.BugPath, KEY = 'og.bugpath.v2', OLD_KEY = 'og.bugpath.v1', SET_KEY = 'og.bugpath.settings', DT = 0.05;
  var $ = function (id) { return document.getElementById(id); };
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mq && mq.matches); }

  // ---- layout: the tile size fits the board in the screen (at least 40 px a square on 7 x 11, 33 on the
  // Garden's 9 x 13, the design's option A)
  function NC() { return UI.s ? UI.s.cols : BP.COLS; }
  function NR() { return UI.s ? UI.s.rows : BP.ROWS; }
  function fit() {
    UI.compact = window.matchMedia('(max-height: 760px)').matches;
    var vw = document.documentElement.clientWidth - 16, top = wrap.getBoundingClientRect().top + window.scrollY;
    // v1.120.0: the menus sit on the board, so below it only Start and the next-wave tip (4 lines at most).
    // Bug Path review fixes 1, 5: the Start bar is docked at every height, and .bp keeps its height free under the board, so
    // on a very short screen (bug 11: 460 px) the last rows scroll clear of it. A short screen shows the tips as a card on the board.
    var ch = $('ctl').offsetHeight; $('bp').style.paddingBottom = ch + 'px';
    var below = UI.compact ? ch + 4 : ch + 8 + 80 + 16;
    var t = Math.floor(Math.min(vw / NC() - 0.6, (window.innerHeight - top - below - 4) / NR(), 60));
    UI.tile = Math.max(NC() > 7 ? 33 : 40, t);
    UI.dpr = Math.min(2, window.devicePixelRatio || 1);   // 3x costs 2.25x the pixels for no visible gain
    var w = UI.tile * NC(), h = UI.tile * NR();
    cv.width = Math.round(w * UI.dpr); cv.height = Math.round(h * UI.dpr);
    cv.style.width = (w + 4) + 'px'; cv.style.height = (h + 4) + 'px';   // border-box: 2 px frame each side
    wrap.style.width = (w + 4) + 'px'; wrap.style.height = (h + 4) + 'px';
    UI.ctx.setTransform(UI.dpr, 0, 0, UI.dpr, 0, 0);
    $('next').style.width = UI.compact ? '' : (w + 4) + 'px';   // (short screens: the line is sr-only, 1 px)
    draw();
  }
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    ['bg', 'fg', 'muted', 'card', 'card-2', 'line', 'pencil', 'spot', 'accent-soft', 'ok'].forEach(function (k) { C[k] = cs.getPropertyValue('--' + k).trim(); });
    C.font = getComputedStyle(document.body).fontFamily;
  }

  // ---- drawing
  function P(x) { return x * UI.tile; }
  // v1.124.0 a base under a tower (or alone on its square), z = the square. Bottle Cap: a red crimped disc with a light rim.
  function drawBase(g, k, x, y, z) {
    g.save(); g.translate(x, y);
    if (k === 'cap') {
      var R = z * 0.47; g.fillStyle = '#c0261f'; g.strokeStyle = '#4a0a0a'; g.lineWidth = Math.max(1, z * 0.03); g.beginPath();
      for (var i = 0; i <= 42; i++) { var a = i / 42 * Math.PI * 2, rr = i % 2 ? R : R * 0.92; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
      g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = '#f2c2bd'; g.beginPath(); g.arc(0, 0, R * 0.72, 0, Math.PI * 2); g.stroke();
    } else if (k === 'cork') {   // v1.128.0 Cork Coaster: a brown disc with dark flecks
      var Rc = z * 0.47; g.fillStyle = '#c99a64'; g.strokeStyle = '#6b4a24'; g.lineWidth = Math.max(1, z * 0.04); g.beginPath(); g.arc(0, 0, Rc, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#8a6438'; for (var fi = 0; fi < 14; fi++) { var fa = fi * 2.4, fr = Rc * (0.2 + 0.7 * ((fi * 37) % 10) / 10); g.fillRect(Math.cos(fa) * fr, Math.sin(fa) * fr, 2, 2); }
    } else if (k === 'coin') {   // Coin Dish: a brass dish, a gold coin
      var Rd = z * 0.46; g.fillStyle = '#b8862b'; g.strokeStyle = '#5a3d10'; g.lineWidth = Math.max(1, z * 0.04); g.beginPath(); g.arc(0, 0, Rd, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#e8c15a'; g.beginPath(); g.arc(Rd * 0.55, Rd * 0.55, Rd * 0.28, 0, Math.PI * 2); g.fill(); g.stroke();
    } else if (k === 'heat') {   // Heat Pad: an orange square pad, 3 red heat lines
      g.fillStyle = '#f2a04a'; g.strokeStyle = '#8a3a00'; g.lineWidth = Math.max(1, z * 0.04); g.fillRect(-z * 0.46, -z * 0.46, z * 0.92, z * 0.92); g.strokeRect(-z * 0.46, -z * 0.46, z * 0.92, z * 0.92);
      g.strokeStyle = '#c0261f'; for (var hl = -1; hl <= 1; hl++) { g.beginPath(); g.moveTo(-z * 0.4, hl * z * 0.3); g.lineTo(z * 0.4, hl * z * 0.3); g.stroke(); }
    } else if (k === 'mag') {   // v1.126.0 Magnifier: a pale glass disc in a brass rim, a short handle to the bottom right
      var Rm = z * 0.44; g.strokeStyle = '#5a3d10'; g.lineWidth = Math.max(3, z * 0.1); g.beginPath(); g.moveTo(Rm * 0.6, Rm * 0.6); g.lineTo(Rm * 1.05, Rm * 1.05); g.stroke();
      g.fillStyle = 'rgba(214,235,245,.9)'; g.beginPath(); g.arc(0, 0, Rm, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#b8862b'; g.lineWidth = Math.max(2, z * 0.07); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, z * 0.04); g.beginPath(); g.arc(0, 0, Rm * 0.7, -2.4, -1.6); g.stroke();
    }
    g.restore();
  }
  UI.drawBase = drawBase;
  function drawTower(g, k, x, y, z, lvl) {
    g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = Math.max(1.5, z * 0.07); g.strokeStyle = C.fg;
    if (k === 'pin') {           // a push pin: round head, short needle
      g.beginPath(); g.moveTo(0, z * 0.05); g.lineTo(0, z * 0.4); g.stroke();
      g.fillStyle = C.pencil; g.beginPath(); g.arc(0, -z * 0.12, z * 0.2, 0, 7); g.fill();
      g.fillStyle = C.fg; g.fillRect(-z * 0.22, z * 0.02, z * 0.44, z * 0.08);
    } else if (k === 'ink') {    // an ink pot with a drop
      g.fillStyle = C.fg; g.beginPath(); g.moveTo(-z * 0.28, -z * 0.05); g.lineTo(z * 0.28, -z * 0.05); g.lineTo(z * 0.32, z * 0.36);
      g.lineTo(-z * 0.32, z * 0.36); g.closePath(); g.fill();
      g.fillRect(-z * 0.14, -z * 0.2, z * 0.28, z * 0.15);
      g.fillStyle = C.card; g.beginPath(); g.arc(0, z * 0.16, z * 0.08, 0, 7); g.fill();
      g.fillStyle = C.fg; g.beginPath(); g.moveTo(z * 0.3, -z * 0.42); g.quadraticCurveTo(z * 0.42, -z * 0.26, z * 0.3, -z * 0.22);
      g.quadraticCurveTo(z * 0.18, -z * 0.26, z * 0.3, -z * 0.42); g.fill();
    } else if (k === 'glue') {   // a squeeze bottle with a drip
      g.fillStyle = C['accent-soft'];
      g.beginPath(); g.rect(-z * 0.2, -z * 0.12, z * 0.4, z * 0.48); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-z * 0.08, -z * 0.12); g.lineTo(0, -z * 0.36); g.lineTo(z * 0.08, -z * 0.12); g.stroke();
      g.fillStyle = C.pencil; g.beginPath(); g.arc(z * 0.3, z * 0.06, z * 0.07, 0, 7); g.fill();
      g.beginPath(); g.moveTo(z * 0.3, -z * 0.06); g.lineTo(z * 0.25, z * 0.04); g.lineTo(z * 0.35, z * 0.04); g.fill();
    } else if (k === 'lamp') {   // a desk lamp: foot, arm, shade, a pencil-blue bulb
      g.fillStyle = C.fg; g.fillRect(-z * 0.26, z * 0.3, z * 0.36, z * 0.08);
      g.beginPath(); g.moveTo(-z * 0.08, z * 0.3); g.lineTo(-z * 0.16, -z * 0.02); g.lineTo(z * 0.1, -z * 0.26); g.stroke();
      g.beginPath(); g.moveTo(z * 0.02, -z * 0.36); g.lineTo(z * 0.34, -z * 0.1); g.lineTo(z * 0.16, z * 0.06); g.closePath(); g.fill();
      g.fillStyle = C.pencil; g.beginPath(); g.arc(z * 0.28, z * 0.06, z * 0.09, 0, 7); g.fill();
    } else if (k === 'mirror') {      // a hand mirror: a silver oval in a dark rim, a short handle, a glint
      g.fillStyle = C.fg; g.beginPath(); g.ellipse(0, -z * 0.08, z * 0.26, z * 0.3, 0, 0, 7); g.fill();
      g.fillStyle = '#dfe6ee'; g.beginPath(); g.ellipse(0, -z * 0.08, z * 0.19, z * 0.23, 0, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(-z * 0.08, -z * 0.2); g.lineTo(z * 0.02, -z * 0.28); g.stroke();
      g.strokeStyle = C.fg; g.lineWidth = Math.max(2, z * 0.1); g.beginPath(); g.moveTo(0, z * 0.22); g.lineTo(0, z * 0.4); g.stroke();
    } else if (k === 'trap') {        // a snap trap: a board, a spring bar (lifted when set, flat when it has snapped)
      g.fillStyle = '#b0874f'; g.fillRect(-z * 0.36, -z * 0.18, z * 0.72, z * 0.4); g.strokeRect(-z * 0.36, -z * 0.18, z * 0.72, z * 0.4);
      g.lineWidth = Math.max(1.5, z * 0.06);
      if (lvl === -1) { g.beginPath(); g.moveTo(-z * 0.3, -z * 0.12); g.lineTo(z * 0.3, -z * 0.12); g.stroke(); }
      else { g.beginPath(); g.moveTo(-z * 0.3, z * 0.16); g.lineTo(-z * 0.3, -z * 0.36); g.lineTo(z * 0.3, -z * 0.36); g.lineTo(z * 0.3, z * 0.16); g.stroke(); }
      g.fillStyle = C.spot; g.beginPath(); g.arc(0, z * 0.05, z * 0.06, 0, 7); g.fill();
    } else if (k === 'tack') {        // a drawing tack: a flat round head, a short point
      g.fillStyle = C.pencil; g.beginPath(); g.ellipse(0, -z * 0.05, z * 0.3, z * 0.14, 0, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(0, z * 0.08); g.lineTo(0, z * 0.38); g.stroke();
    } else if (k === 'pepper') {      // a pepper shaker: a jar, a cap with holes, a few flecks
      g.fillStyle = C.card; g.beginPath(); g.rect(-z * 0.2, -z * 0.12, z * 0.4, z * 0.5); g.fill(); g.stroke();
      g.fillStyle = C.fg; g.beginPath(); g.moveTo(-z * 0.2, -z * 0.12); g.quadraticCurveTo(0, -z * 0.42, z * 0.2, -z * 0.12); g.fill();
      g.fillStyle = C.card; [-0.08, 0, 0.08].forEach(function (x) { g.beginPath(); g.arc(x * z, -z * 0.22, z * 0.025, 0, 7); g.fill(); });
      g.fillStyle = C.spot; [[-0.3, -0.38], [0.28, -0.42], [0.36, -0.3]].forEach(function (q) { g.fillRect(q[0] * z, q[1] * z, z * 0.06, z * 0.06); });
    } else if (k === 'sprinkler') {   // a sprinkler: a stake, a round head, three blue jets
      g.beginPath(); g.moveTo(0, z * 0.38); g.lineTo(0, z * 0.02); g.stroke();
      g.fillStyle = C.fg; g.beginPath(); g.arc(0, -z * 0.02, z * 0.13, 0, 7); g.fill();
      g.strokeStyle = C.pencil; g.lineWidth = Math.max(1.2, z * 0.05);
      [-1, 0, 1].forEach(function (sd) { g.beginPath(); g.moveTo(sd * z * 0.06, -z * 0.12); g.quadraticCurveTo(sd * z * 0.22, -z * 0.42, sd * z * 0.36, -z * 0.2); g.stroke(); });
      g.fillStyle = C.fg; g.fillRect(-z * 0.2, z * 0.34, z * 0.4, z * 0.06);
    } else if (k === 'torch') {  // a blowtorch: a red can, a brass nozzle, a small flame
      g.fillStyle = '#b8322a'; g.beginPath(); g.rect(-z * 0.2, -z * 0.02, z * 0.34, z * 0.4); g.fill(); g.stroke();
      g.fillStyle = '#c9a23a'; g.fillRect(-z * 0.08, -z * 0.14, z * 0.1, z * 0.12); g.fillRect(-z * 0.06, -z * 0.18, z * 0.36, z * 0.08);
      g.fillStyle = '#e8590c'; g.beginPath(); g.moveTo(z * 0.3, -z * 0.14); g.quadraticCurveTo(z * 0.5, -z * 0.3, z * 0.46, -z * 0.04); g.quadraticCurveTo(z * 0.42, -z * 0.12, z * 0.3, -z * 0.14); g.fill();
      g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(z * 0.36, -z * 0.14, z * 0.05, 0, 7); g.fill();
    } else if (k === 'fan') {    // a desk fan: a round guard, 3 blades, a stand
      g.fillStyle = C.fg; g.fillRect(-z * 0.04, z * 0.18, z * 0.08, z * 0.16); g.fillRect(-z * 0.2, z * 0.32, z * 0.4, z * 0.07);
      g.fillStyle = C.pencil; for (var bl = 0; bl < 3; bl++) { g.save(); g.translate(0, -z * 0.08); g.rotate(bl * 2.094 + 0.3); g.beginPath(); g.ellipse(0, -z * 0.13, z * 0.08, z * 0.14, 0, 0, 7); g.fill(); g.restore(); }
      g.beginPath(); g.arc(0, -z * 0.08, z * 0.28, 0, 7); g.stroke(); g.fillStyle = C.fg; g.beginPath(); g.arc(0, -z * 0.08, z * 0.05, 0, 7); g.fill();
    } else if (k === 'rod') {    // a lightning rod: a tall rod on a foot, a gold zigzag
      g.beginPath(); g.moveTo(-z * 0.06, z * 0.36); g.lineTo(-z * 0.06, -z * 0.4); g.stroke();
      g.fillStyle = C.fg; g.fillRect(-z * 0.24, z * 0.32, z * 0.36, z * 0.08);
      g.strokeStyle = '#c99700'; g.lineWidth = Math.max(1.6, z * 0.08); g.beginPath(); g.moveTo(z * 0.3, -z * 0.38); g.lineTo(z * 0.08, -z * 0.04); g.lineTo(z * 0.26, -z * 0.04); g.lineTo(z * 0.06, z * 0.3); g.stroke();
    } else if (k === 'barrel') { // a rain barrel: blue staves, 2 hoops, water on top
      g.fillStyle = '#3b6ea5'; g.beginPath(); g.rect(-z * 0.26, -z * 0.26, z * 0.52, z * 0.62); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-z * 0.26, -z * 0.04); g.lineTo(z * 0.26, -z * 0.04); g.moveTo(-z * 0.26, z * 0.18); g.lineTo(z * 0.26, z * 0.18); g.stroke();
      g.fillStyle = '#9fd0ff'; g.beginPath(); g.ellipse(0, -z * 0.26, z * 0.22, z * 0.07, 0, 0, 7); g.fill();
    } else if (k === 'sugar') {  // v1.128.0 a sugar cube: a white block with a pale top and grains
      g.fillStyle = '#fbfbf7'; g.beginPath(); g.rect(-z * 0.28, -z * 0.2, z * 0.56, z * 0.5); g.fill(); g.stroke();
      g.fillStyle = '#e9e9e0'; g.beginPath(); g.moveTo(-z * 0.28, -z * 0.2); g.lineTo(-z * 0.14, -z * 0.34); g.lineTo(z * 0.4, -z * 0.34); g.lineTo(z * 0.28, -z * 0.2); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#c9c9bc'; [[-0.12, 0.02], [0.1, 0.12], [0.02, -0.06], [-0.16, 0.18]].forEach(function (q) { g.fillRect(q[0] * z, q[1] * z, 2, 2); });
    } else if (k === 'candle') { // a candle: cream wax, a dark wick, an orange flame
      g.fillStyle = '#f3e6c4'; g.beginPath(); g.rect(-z * 0.12, -z * 0.12, z * 0.24, z * 0.48); g.fill(); g.stroke();
      g.fillStyle = C.fg; g.fillRect(-z * 0.2, z * 0.34, z * 0.4, z * 0.06);
      g.fillStyle = '#f08a1c'; g.beginPath(); g.moveTo(0, -z * 0.42); g.quadraticCurveTo(z * 0.12, -z * 0.24, 0, -z * 0.16); g.quadraticCurveTo(-z * 0.12, -z * 0.24, 0, -z * 0.42); g.fill();
      g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(0, -z * 0.22, z * 0.04, 0, 7); g.fill();
    } else if (k === 'honey') {  // a honey pot: an amber jar, a cloth lid, a drip
      g.fillStyle = '#e0a020'; g.beginPath(); g.ellipse(0, z * 0.08, z * 0.3, z * 0.26, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#c0261f'; g.fillRect(-z * 0.24, -z * 0.26, z * 0.48, z * 0.12); g.strokeRect(-z * 0.24, -z * 0.26, z * 0.48, z * 0.12);
      g.fillStyle = '#b8780c'; g.beginPath(); g.ellipse(z * 0.12, -z * 0.06, z * 0.05, z * 0.1, 0, 0, 7); g.fill();
    } else if (k === 'flytrap') { // a flytrap: green jaws with teeth on a stem
      g.strokeStyle = '#3f7a2c'; g.lineWidth = Math.max(2, z * 0.08); g.beginPath(); g.moveTo(0, z * 0.4); g.lineTo(0, z * 0.05); g.stroke();
      g.fillStyle = '#6bb04a'; g.strokeStyle = C.fg; g.lineWidth = Math.max(1, z * 0.05);
      [-1, 1].forEach(function (sd) { g.beginPath(); g.ellipse(sd * z * 0.14, -z * 0.12, z * 0.16, z * 0.24, sd * 0.5, 0, 7); g.fill(); g.stroke(); });
      g.fillStyle = '#c0261f'; g.beginPath(); g.ellipse(0, -z * 0.1, z * 0.06, z * 0.16, 0, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 1; for (var tt = -2; tt <= 2; tt++) { g.beginPath(); g.moveTo(-z * 0.04, -z * 0.12 + tt * z * 0.06); g.lineTo(-z * 0.1, -z * 0.12 + tt * z * 0.06); g.moveTo(z * 0.04, -z * 0.12 + tt * z * 0.06); g.lineTo(z * 0.1, -z * 0.12 + tt * z * 0.06); g.stroke(); }
    } else if (k === 'factory') { // v1.146.0 a toy factory: a red brick hall, a saw-tooth roof, a chimney, a blue door, a flag
      g.fillStyle = '#b5482f'; g.fillRect(-z * 0.32, -z * 0.06, z * 0.64, z * 0.42); g.strokeRect(-z * 0.32, -z * 0.06, z * 0.64, z * 0.42);
      g.fillStyle = '#d9d2c3'; g.beginPath(); g.moveTo(-z * 0.32, -z * 0.06); g.lineTo(-z * 0.32, -z * 0.2); g.lineTo(-z * 0.1, -z * 0.06); g.lineTo(-z * 0.1, -z * 0.2); g.lineTo(z * 0.12, -z * 0.06); g.lineTo(z * 0.12, -z * 0.2); g.lineTo(z * 0.32, -z * 0.06); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#6b6b66'; g.fillRect(z * 0.16, -z * 0.4, z * 0.1, z * 0.26); g.strokeRect(z * 0.16, -z * 0.4, z * 0.1, z * 0.26);
      g.fillStyle = '#2a5ea8'; g.fillRect(-z * 0.08, z * 0.12, z * 0.16, z * 0.24);
      g.strokeStyle = C.fg; g.beginPath(); g.moveTo(-z * 0.26, -z * 0.2); g.lineTo(-z * 0.26, -z * 0.44); g.stroke();
      g.fillStyle = '#c0261f'; g.beginPath(); g.moveTo(-z * 0.26, -z * 0.44); g.lineTo(-z * 0.06, -z * 0.38); g.lineTo(-z * 0.26, -z * 0.32); g.closePath(); g.fill();
    } else if (k === 'sniper') { // v1.124.0 a pea shooter on a tripod: a brass tube, a red sight
      g.beginPath(); g.moveTo(-z * 0.02, z * 0.06); g.lineTo(-z * 0.26, z * 0.4); g.moveTo(-z * 0.02, z * 0.06); g.lineTo(z * 0.22, z * 0.4); g.moveTo(-z * 0.02, z * 0.06); g.lineTo(-z * 0.02, z * 0.4); g.stroke();
      g.save(); g.rotate(-0.35); g.fillStyle = '#b8862b'; g.fillRect(-z * 0.3, -z * 0.1, z * 0.66, z * 0.15); g.strokeRect(-z * 0.3, -z * 0.1, z * 0.66, z * 0.15);
      g.fillStyle = C.fg; g.fillRect(z * 0.32, -z * 0.13, z * 0.06, z * 0.21);
      g.fillStyle = '#c0261f'; g.beginPath(); g.arc(-z * 0.04, -z * 0.18, z * 0.06, 0, 7); g.fill(); g.restore();
    } else if (k === 'sling') {  // v1.123.0 a slingshot: a wooden Y, a red band, a grey pebble in the pouch
      g.strokeStyle = C.fg; g.lineWidth = Math.max(3, z * 0.15);
      g.beginPath(); g.moveTo(0, z * 0.4); g.lineTo(0, z * 0.04); g.lineTo(-z * 0.24, -z * 0.32); g.moveTo(0, z * 0.04); g.lineTo(z * 0.24, -z * 0.32); g.stroke();
      g.strokeStyle = '#a0643a'; g.lineWidth = Math.max(1.6, z * 0.08);
      g.beginPath(); g.moveTo(0, z * 0.4); g.lineTo(0, z * 0.04); g.lineTo(-z * 0.24, -z * 0.32); g.moveTo(0, z * 0.04); g.lineTo(z * 0.24, -z * 0.32); g.stroke();
      g.strokeStyle = '#c0261f'; g.lineWidth = Math.max(1.2, z * 0.05);
      g.beginPath(); g.moveTo(-z * 0.24, -z * 0.32); g.quadraticCurveTo(0, -z * 0.02, z * 0.24, -z * 0.32); g.stroke();
      g.fillStyle = '#8d8d86'; g.strokeStyle = C.fg; g.lineWidth = Math.max(1, z * 0.04); g.beginPath(); g.arc(0, -z * 0.15, z * 0.08, 0, 7); g.fill(); g.stroke();
    } else if (k === 'stamp') {  // a rubber stamp: knob, neck, red pad
      g.fillStyle = C.fg; g.beginPath(); g.arc(0, -z * 0.28, z * 0.13, 0, 7); g.fill();
      g.fillRect(-z * 0.06, -z * 0.18, z * 0.12, z * 0.2);
      g.fillRect(-z * 0.3, z * 0.02, z * 0.6, z * 0.14);
      g.fillStyle = C.spot; g.fillRect(-z * 0.34, z * 0.18, z * 0.68, z * 0.12);
    }
    g.restore();
    if (lvl > 0) { g.fillStyle = C.pencil; for (var i = 0; i < lvl; i++) { g.beginPath(); g.arc(x - z * 0.3 + i * z * 0.16, y + z * 0.46, z * 0.055, 0, 7); g.fill(); } }
  }
  // ---- effects: smooth style, adapted from the canvas-game-fx skill (recipes.js). The engine's s.fx
  // events are read once each (harvest) and start a UI effect with its own life, so the engine and the
  // bot sims never change. Lasting looks (glue, frost, acid burn, cracks, shadows, hidden fade) come from
  // the bug's own state. Under reduced motion each effect shows one still frame and nothing shakes.
  // Caps for old phones: MAX_FX effects, MAX_COINS flying coins, MAX_BOOM booms, MAX_BURN bugs with flames.
  var TAU = Math.PI * 2, MAX_FX = 48, MAX_COINS = 6, MAX_BOOM = 4, MAX_BURN = 8;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function eo(p) { return 1 - (1 - p) * (1 - p); }
  function back(p) { var c = 2.2; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); }
  function rnd(i) { var x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); }

  // ---- the Desk background (World 1), from offline-apps-design/bug-path-2/maps: wood, a paper sheet
  // turned a little, pencil scribbles, an eraser and a pencil, the pencil-hatched road with a dark edge
  // (border 6.4:1 against the paper), a 10% grid, IN and the store. Painted once per map and size into an
  // offscreen canvas; each frame draws that one image.
  var DESK = { wood: '#c9a676', grain: '#7d5a33', paper: '#fbfaf3', fill: '#d6cfbd', edge: '#4e4a40', dash: '#6e685a' };
  var bgc = null, bgKey = '';
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
  function ends(p) { var st = p.seg[0].a, en = p.seg[p.seg.length - 1].b; return [P(clampIn(st[0], NC())), P(clampIn(st[1], NR())), P(clampIn(en[0], NC())), P(clampIn(en[1], NR()))]; }
  var GARDEN = { fill: '#b8976f', edge: '#5b4128', dash: '#f1e6d2' };
  var KITCHEN = { fill: '#cdd4de', edge: '#3e4c60', dash: '#6c7a8e' };
  var ATTIC = { fill: '#efe6cf', edge: '#2e2216', dash: '#7a6448' };
  // World 5 (v1.105.0, design worlds-5-6 section 7): concrete, slab seams, faint oil stains, a pegboard band on top;
  // a painted lane road with a dark edge (9.2:1 on the concrete); black oil blots with a sheen on the oil squares.
  var GARAGE = { ground: '#dcdbd6', seam: '#bdbcb5', fill: '#c8cbc4', edge: '#34322d', dash: '#6e685a' };
  // World 6 (v1.106.0, design worlds-5-6 section 7): slate tiles, half-staggered, low detail; a gutter channel along
  // row 12; rain squares a blue wash with a dashed edge and short slanted streaks (moving streaks are drawn per frame).
  var ROOF = { ground: '#a9b4ba', seam: '#8d999f', fill: '#d9d0bf', edge: '#232c33', dash: '#6c7178' };
  function MAPS_ROW() { return BP.MAPS[UI.s.map].gutter; }
  function rainRects(g, z) {
    (UI.s.rain || BP.MAPS[UI.s.map].rain || []).forEach(function (q, n) { drawPlace(g, 'rain', q[0] * z, q[1] * z, z, { w: q[2], h: q[3], n: n }); });   // v1.140.2 the shared drawer
  }
  // moving rain: about 12 streaks a zone (60 at most), none under reduced motion
  function rainNow() {
    var Rr = UI.s.rain || BP.MAPS[UI.s.map].rain; UI.rainDrawn = 0; if (!Rr || reduced()) return;
    var z = UI.tile, n = 0; UI.ctx.strokeStyle = 'rgba(30,80,150,.5)'; UI.ctx.lineWidth = 1.2; UI.ctx.beginPath();
    Rr.forEach(function (q, zi) { for (var i = 0; i < 12 && n < 60; i++, n++) { var ph = (UI.T * 1.6 + rnd(i + zi * 13)) % 1, x = (q[0] + rnd(i * 7 + zi) * q[2]) * z, y = (q[1] + ph * q[3]) * z; UI.ctx.moveTo(x, y); UI.ctx.lineTo(x - z * 0.07, y + z * 0.22); } });
    UI.ctx.stroke(); UI.rainDrawn = n;
  }
  // v1.144.0 trees v2 (design bug-path-2/trees-v2): the short-lived zones the new boxes make, drawn over the road and
  // under the bugs, fading as they end. Puddle / Rain Pool: the Garden puddle drawer; Crumble: sugar crumbs; Ink Trail /
  // Fire Trail / Oil Can: the ink and oil drawers; Splinter: a grey shard; Flash: a pale light; Aftershock: a dashed ring.
  function zones2(rm) {
    var s = UI.s, g = UI.ctx, z = UI.tile, n = 0; UI.zonesDrawn = 0;
    var fade = function (t, life) { return Math.max(0.15, Math.min(1, t / Math.min(0.6, life || 0.6))); };
    (s.pools || []).forEach(function (P) {
      g.save(); g.globalAlpha = fade(P.t, P.life) * (P.wet ? 0.75 : 0.9);
      if (P.wet) drawPlace(g, 'water', (P.x - 0.5) * z, (P.y - 0.5) * z, z, { n: n++ });
      else { g.fillStyle = '#f4ead2'; g.strokeStyle = '#8a6a3a'; g.lineWidth = 1; for (var i = 0; i < 7; i++) { var a = i * 2.39, r = z * (0.12 + 0.05 * (i % 3)); g.beginPath(); g.rect(P.x * z + Math.cos(a) * r - 2, P.y * z + Math.sin(a) * r - 2, 4, 4); g.fill(); g.stroke(); } }
      g.restore(); UI.zonesDrawn++;
    });
    var sqs = function (O, kd) { Object.keys(O || {}).forEach(function (k) { var a = k.split(','); g.save(); g.globalAlpha = fade(O[k], 0.6) * 0.8; drawPlace(g, kd, +a[0] * z, +a[1] * z, z, { n: n++ }); g.restore(); UI.zonesDrawn++; }); };
    sqs(s.tmpInk, 'ink'); sqs(s.tmpOil, 'oil');
    (s.canOil || []).forEach(function (k) { var a = k.split(','); drawPlace(g, 'oil', +a[0] * z, +a[1] * z, z, { n: n++ }); UI.zonesDrawn++; });
    (s.splinters || []).forEach(function (Z) { g.save(); g.translate(Z.x * z, Z.y * z); g.rotate(0.6); g.fillStyle = '#9b8f7a'; g.strokeStyle = '#3d3528'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-z * 0.16, 0); g.lineTo(z * 0.16, -z * 0.04); g.lineTo(z * 0.1, z * 0.05); g.closePath(); g.fill(); g.stroke(); g.restore(); UI.zonesDrawn++; });
    (s.flashes || []).forEach(function (F) { g.save(); g.globalAlpha = 0.22 * fade(F.t, 0.6); g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(F.p[0] * z, F.p[1] * z, F.r * z, 0, Math.PI * 2); g.fill(); g.restore(); UI.zonesDrawn++; });
    (s.after || []).forEach(function (A) { g.save(); g.strokeStyle = 'rgba(90,60,30,.6)'; g.lineWidth = 2; if (!rm) g.setLineDash([4, 4]); g.beginPath(); g.arc(A.p[0] * z, A.p[1] * z, A.r * z * (rm ? 1 : 0.6 + 0.4 * (1 - A.t)), 0, Math.PI * 2); g.stroke(); g.restore(); UI.zonesDrawn++; });
  }
  function oilSquares(g, z) {
    Object.keys(UI.s.oil || {}).forEach(function (k, n) { var a = k.split(','); drawPlace(g, 'oil', +a[0] * z, +a[1] * z, z, { n: n }); });   // v1.140.2 the shared drawer
  }   // edge darker than the mock's #4a3824: 3:1 against the darkest planks
  function cobweb(g, x, y, sx, sy, sz) {
    g.save(); g.translate(x, y); g.scale(sx, sy); g.strokeStyle = 'rgba(250,250,245,.75)'; g.lineWidth = 1;
    var n = 5, i, an;
    for (i = 0; i <= n; i++) { an = Math.PI / 2 * i / n; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(an) * sz, Math.sin(an) * sz); g.stroke(); }
    for (var rr = sz * 0.25; rr < sz; rr += sz * 0.22) { g.beginPath(); for (i = 0; i <= n; i++) { an = Math.PI / 2 * i / n; var r2 = rr * (i % 2 ? 0.92 : 1); g.lineTo(Math.cos(an) * r2, Math.sin(an) * r2); } g.stroke(); }
    g.restore();
  }
  function chev(g, x, y, sz, dx, dy) {
    g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx) - Math.PI / 2);
    g.strokeStyle = KITCHEN.edge; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-sz, -sz * 0.5); g.lineTo(0, sz * 0.5); g.lineTo(sz, -sz * 0.5); g.stroke(); g.restore();
  }
  function kitchenSplits(g, z) {
    Object.keys(UI.s.split).forEach(function (key) {                        // split squares: a pale green glaze and a thin cross
      var a = key.split(','), x = +a[0] * z, y = +a[1] * z;
      g.fillStyle = 'rgba(150,190,120,.22)'; g.fillRect(x, y, z, z);
      g.strokeStyle = 'rgba(120,110,92,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + z / 2, y + 2); g.lineTo(x + z / 2, y + z - 2); g.moveTo(x + 2, y + z / 2); g.lineTo(x + z - 2, y + z / 2); g.stroke();
    });
    Object.keys(UI.s.laneQ).forEach(function (key) {                       // the short cut: light lane quarters, dashed edges, chevrons
      var a = key.split(','), c = +a[0], r = +a[1], q = +a[2], qx = c + (q & 1 ? 0.5 : 0), qy = r + (q & 2 ? 0.5 : 0);
      g.fillStyle = '#e3e8ee'; g.fillRect(qx * z, qy * z, z / 2, z / 2);
      g.strokeStyle = KITCHEN.edge; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.beginPath();
      [[0, -1, qx, qy, qx + 0.5, qy], [0, 1, qx, qy + 0.5, qx + 0.5, qy + 0.5], [-1, 0, qx, qy, qx, qy + 0.5], [1, 0, qx + 0.5, qy, qx + 0.5, qy + 0.5]].forEach(function (e) {
        var nx = qx + 0.25 + e[0] * 0.5, ny = qy + 0.25 + e[1] * 0.5, nc = Math.floor(nx), nr = Math.floor(ny), nq = (nx - nc >= 0.5 ? 1 : 0) + (ny - nr >= 0.5 ? 2 : 0);
        if (UI.s.laneQ[nc + ',' + nr + ',' + nq] || UI.s.pathTiles[nc + ',' + nr]) return;
        g.moveTo(e[2] * z, e[3] * z); g.lineTo(e[4] * z, e[5] * z);
      });
      g.stroke(); g.setLineDash([]);
    });
    UI.s.lanes.forEach(function (li) {
      var L = UI.s.paths[li];
      L.seg.forEach(function (sg) {
        for (var d = 0.5; d < sg.l; d += 1) {
          var px = sg.a[0] + (sg.b[0] - sg.a[0]) * d / sg.l, py = sg.a[1] + (sg.b[1] - sg.a[1]) * d / sg.l;
          if (UI.s.split[Math.floor(px) + ',' + Math.floor(py)]) chev(g, px * z, py * z, z * 0.12, sg.b[0] - sg.a[0], sg.b[1] - sg.a[1]);
        }
      });
    });
  }
  function puddles(g, z) {
    Object.keys(UI.s.water).forEach(function (key) { var a = key.split(','); drawPlace(g, 'water', +a[0] * z, +a[1] * z, z, { c: +a[0], r: +a[1] }); });
  }
  // part: undefined = the whole board; 'base' / 'top' = the Attic's planks / its road and grid (the dark goes between).
  // v1.165.0 themed squares (design bug-path-2/backgrounds/tiles): only build squares get the grid; stage 5 has its own look.
  function TBOSS() { var w = BP.worldOf(UI.s.map); return BP.WORLDS[w.id - 1].stages[4] === UI.s.map; }
  function TBLK(c, r) { var k = c + ',' + r; return !!((UI.s.water && UI.s.water[k]) || (UI.s.gutter && UI.s.gutter[k] && !UI.s.pathTiles[k])); }
  function tEach(f) { for (var c = 0; c < NC(); c++) for (var r = 0; r < NR(); r++) f(c, r); }
  function gardenBase(g, W, H, R) { // mown stripes
    var b = TBOSS(); g.fillStyle = b ? '#c9d9a4' : '#cfe1ad'; g.fillRect(0, 0, W, H); var z = UI.tile;
    for (var c = 0; c < NC(); c += 2) { g.fillStyle = 'rgba(255,255,255,' + (b ? 0.08 : 0.16) + ')'; g.fillRect(c * z, 0, z, H); }
    g.strokeStyle = '#6f9a4a'; g.lineWidth = 1; g.lineCap = 'round';
    for (var i = 0; i < NC() * NR() * 2; i++) { var x = R() * W, y = R() * H; g.globalAlpha = 0.16 + R() * 0.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 2, y - 2 - R() * 2); g.stroke(); }
    g.globalAlpha = 1;
  }
  function kitchenBase(g, W, H, R, z) { // glazed tiles
    var b = TBOSS(), A = b ? '#f6e6e2' : '#f3efe6', B2 = b ? '#fbf3f0' : '#f8f6f0';
    tEach(function (c, r) { var x = c * z, y = r * z; g.fillStyle = (c + r) % 2 ? A : B2; g.fillRect(x, y, z, z);
      g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x + 2, y + 2, z - 4, 1.2); g.fillRect(x + 2, y + 2, 1.2, z - 4);
      g.fillStyle = 'rgba(90,80,60,.07)'; g.fillRect(x + 2, y + z - 3.5, z - 4, 1.5); g.fillRect(x + z - 3.5, y + 2, 1.5, z - 4); });
  }
  function atticBase(g, W, H, R, z) { // 2 planks a square, nails
    var b = TBOSS(), T = b ? ['#b39b7b', '#ad9474', '#b8a181'] : ['#c9b292', '#c3ab89', '#ccb796'], pw = z / 2;
    for (var p = 0; p * pw < W; p++) { g.fillStyle = T[(p * 7) % 3]; g.fillRect(p * pw, 0, pw, H); g.fillStyle = 'rgba(90,66,40,.22)'; g.fillRect(p * pw, 0, 1, H);
      for (var r = (p % 2); r < NR(); r += 2) { g.fillStyle = 'rgba(90,66,40,.32)'; g.fillRect(p * pw, r * z, pw, 1); g.fillStyle = 'rgba(80,60,40,.35)'; g.fillRect(p * pw + pw / 2 - 1, r * z + 3, 2, 2); } }
    g.strokeStyle = '#7a5c3a'; g.lineWidth = 1; for (var y = 3; y < H; y += 7 + R() * 9) { g.globalAlpha = 0.06; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + R() * 3); g.stroke(); }
    g.globalAlpha = 1; for (var d = 0; d < NC() * NR(); d++) { g.fillStyle = 'rgba(255,255,255,' + (0.12 + R() * 0.15) + ')'; g.fillRect(R() * W, R() * H, 1.2, 1.2); }
    cobweb(g, 0, 0, 1, 1, z * 1.1); cobweb(g, W, 0, -1, 1, z * 0.9); if (b) cobweb(g, 0, H, 1, -1, z * 1.3); cobweb(g, W, H, -1, -1, z * 1.2);
  }
  function garageBase(g, W, H, R, z) { // a slab a square; no dark stains (they read as oil)
    tEach(function (c, r) { var v = R() - 0.5; g.fillStyle = '#dcdbd6'; g.fillRect(c * z, r * z, z, z); g.fillStyle = v > 0 ? 'rgba(255,255,255,' + v * 0.22 + ')' : 'rgba(0,0,0,' + (-v) * 0.07 + ')'; g.fillRect(c * z, r * z, z, z); });
    for (var i = 0; i < NC() * NR() * 10; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(60,58,52,.12)'; g.fillRect(R() * W, R() * H, 1, 1); }
    g.strokeStyle = GARAGE.seam; g.lineWidth = 1.5; g.beginPath(); for (var c = 2; c < NC(); c += 2) { g.moveTo(c * z, 0); g.lineTo(c * z, H); } for (var r = 2; r < NR(); r += 2) { g.moveTo(0, r * z); g.lineTo(W, r * z); } g.stroke();
    g.fillStyle = '#cbb991'; g.fillRect(0, 0, W, z * 0.42); g.fillStyle = 'rgba(60,45,20,.35)';
    for (var px = z * 0.25; px < W; px += z * 0.36) for (var py = z * 0.12; py < z * 0.4; py += z * 0.18) { g.beginPath(); g.arc(px, py, Math.max(1, z * 0.03), 0, 7); g.fill(); }
  }
  function roofBase(g, W, H, R, z) { // 2 slate rows a square; Storm: wet, no streaks
    var b = TBOSS(), hz = z / 2; g.fillStyle = b ? '#97a3aa' : ROOF.ground; g.fillRect(0, 0, W, H);
    for (var rr = 0; rr * hz < H; rr++) for (var cc = -1; cc * hz < W; cc++) { var x = (cc + (rr % 2) * 0.5) * hz, y = rr * hz; g.fillStyle = R() > 0.5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.05)'; g.fillRect(x + 0.5, y, hz - 1, hz - 1);
      g.fillStyle = 'rgba(30,40,46,.16)'; g.fillRect(x + 0.5, y + hz - 2, hz - 1, 1.5); g.fillStyle = 'rgba(30,40,46,.12)'; g.fillRect(x, y, 1, hz); }
    var gr = MAPS_ROW(); if (gr != null) { var y0 = gr * z; // the gutter (no tower)
      g.fillStyle = '#7d878d'; g.fillRect(0, y0 + z * 0.12, W, z * 0.76); g.fillStyle = '#5c666c'; g.fillRect(0, y0 + z * 0.4, W, z * 0.42);
      g.strokeStyle = '#2f383e'; g.lineWidth = 2; g.strokeRect(0, y0 + z * 0.12, W, z * 0.76); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, y0 + z * 0.24); g.lineTo(W, y0 + z * 0.24); g.stroke();
      g.fillStyle = '#2f383e'; for (var bx = z * 0.75; bx < W; bx += z * 1.5) g.fillRect(bx - 1.5, y0 + z * 0.12, 3, z * 0.76);
      g.fillStyle = '#5c666c'; g.beginPath(); g.arc(W - z * 0.5, y0 + z * 0.6, z * 0.16, 0, 7); g.fill(); g.strokeStyle = '#2f383e'; g.stroke(); }
  }
  // the road texture, under its dark edge
  function tRoad(g, z, t, wid, R) {
    var b = TBOSS(), k, a;
    function side(c, r, f) { if (!t[c + ',' + (r - 1)]) f(0, -1); if (!t[c + ',' + (r + 1)]) f(0, 1); if (!t[(c - 1) + ',' + r]) f(-1, 0); if (!t[(c + 1) + ',' + r]) f(1, 0); }
    function line(c, r, dx, dy, ins, col, w, dash) { var x = c * z, y = r * z, X0, Y0, X1, Y1;
      if (dy) { Y0 = Y1 = y + (dy < 0 ? ins : z - ins); X0 = x; X1 = x + z; } else { X0 = X1 = x + (dx < 0 ? ins : z - ins); Y0 = y; Y1 = y + z; }
      g.strokeStyle = col; g.lineWidth = w; if (dash) g.setLineDash(dash); g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X1, Y1); g.stroke(); g.setLineDash([]); }
    for (k in t) { a = k.split(','); var c = +a[0], r = +a[1], x = c * z, y = r * z, hor = t[(c - 1) + ',' + r] || t[(c + 1) + ',' + r], ver = t[c + ',' + (r - 1)] || t[c + ',' + (r + 1)];
      if (wid === 1) { // paper strip
        g.fillStyle = b ? 'rgba(179,32,30,.05)' : 'rgba(120,96,50,.06)'; g.fillRect(x, y, z, z);
        g.strokeStyle = 'rgba(110,90,50,.12)'; g.lineWidth = 1; for (var f2 = 0; f2 < 3; f2++) { var fx = x + R() * z, fy = y + R() * z; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + 4, fy + (R() - 0.5) * 2); g.stroke(); }
        side(c, r, function (dx, dy) { line(c, r, dx, dy, 3.5, b ? 'rgba(179,32,30,.4)' : 'rgba(60,60,60,.28)', 1); });
      } else if (wid === 2) { // dirt, pale edge pebbles
        g.fillStyle = b ? 'rgba(70,45,20,.14)' : 'rgba(0,0,0,0)'; g.fillRect(x, y, z, z);
        for (var s2 = 0; s2 < 4; s2++) { g.fillStyle = 'rgba(80,56,30,.22)'; g.fillRect(x + R() * z, y + R() * z, 1.6, 1.6); }
        side(c, r, function (dx, dy) { var u = (0.3 + R() * 0.4) * z, px = dx ? x + (dx < 0 ? 4 : z - 4) : x + u, py = dy ? y + (dy < 0 ? 4 : z - 4) : y + u;
          g.fillStyle = '#cfc3ad'; g.beginPath(); g.ellipse(px, py, 2, 1.4, R() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(px - 1, py - 1, 1, 1); });
      } else if (wid === 3) { // runner
        g.strokeStyle = 'rgba(62,76,96,.035)'; g.lineWidth = 1; g.beginPath(); for (var w2 = 4; w2 < z; w2 += 6) { if (hor) { g.moveTo(x, y + w2); g.lineTo(x + z, y + w2); } else { g.moveTo(x + w2, y); g.lineTo(x + w2, y + z); } } g.stroke();
        side(c, r, function (dx, dy) { line(c, r, dx, dy, 4, b ? 'rgba(170,70,60,.55)' : 'rgba(62,76,96,.45)', 1.5); });
      } else if (wid === 4) { // rug
        side(c, r, function (dx, dy) { line(c, r, dx, dy, 4, b ? 'rgba(110,60,90,.55)' : 'rgba(150,90,80,.55)', 2.5); line(c, r, dx, dy, 8, 'rgba(150,90,80,.25)', 1); });
        g.strokeStyle = 'rgba(150,90,80,.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + z / 2, y + z * 0.3); g.lineTo(x + z * 0.7, y + z / 2); g.lineTo(x + z / 2, y + z * 0.7); g.lineTo(x + z * 0.3, y + z / 2); g.closePath(); g.stroke();
      } else if (wid === 5) { // lane line (boss: hazard)
        side(c, r, function (dx, dy) { line(c, r, dx, dy, 4, 'rgba(217,165,52,.75)', 2); if (b) line(c, r, dx, dy, 4, 'rgba(90,87,79,.75)', 2, [5, 5]); });
      } else if (wid === 6) { // crawl boards
        g.strokeStyle = 'rgba(90,70,40,.22)'; g.lineWidth = 1; g.beginPath();
        if (hor && !ver) for (var q = z / 4; q < z; q += z / 4) { g.moveTo(x + q, y + 2); g.lineTo(x + q, y + z - 2); }
        else if (ver && !hor) for (q = z / 4; q < z; q += z / 4) { g.moveTo(x + 2, y + q); g.lineTo(x + z - 2, y + q); }
        g.stroke();
      }
    }
  }
  // the grid: only round build squares, in the world's own joint colour; road and blocked squares get none.
  function tGrid(g, W, H, z, wid) {
    var t = UI.s.pathTiles, b = TBOSS();
    var col = { 1: b ? 'rgba(179,32,30,.16)' : 'rgba(60,110,170,.18)', 2: 'rgba(60,90,30,.16)', 3: 'rgba(150,140,120,.5)', 4: 'rgba(40,28,14,.2)', 5: 'rgba(60,58,52,.16)', 6: 'rgba(30,40,46,.22)' }[wid];
    g.strokeStyle = col; g.lineWidth = 1; g.beginPath();
    tEach(function (c, r) { if (t[c + ',' + r] || TBLK(c, r)) return; g.rect(c * z + 0.5, r * z + 0.5, z - 1, z - 1); }); g.stroke();
    if (wid === 1) { g.strokeStyle = b ? 'rgba(179,32,30,.07)' : 'rgba(60,110,170,.08)'; g.beginPath(); // graph paper: 2 fine lines a square
      tEach(function (c, r) { if (t[c + ',' + r]) return; var x = c * z, y = r * z; g.moveTo(x + z / 3, y); g.lineTo(x + z / 3, y + z); g.moveTo(x + 2 * z / 3, y); g.lineTo(x + 2 * z / 3, y + z); g.moveTo(x, y + z / 3); g.lineTo(x + z, y + z / 3); g.moveTo(x, y + 2 * z / 3); g.lineTo(x + z, y + 2 * z / 3); }); g.stroke(); }
  }
  function deskArt(g, W, H, part) {
    var R = rng(131 * UI.s.map + 977), z = UI.tile, t = UI.s.pathTiles, k, a, x, y, wid = BP.worldOf(UI.s.map).id, gard = wid === 2, kit = wid === 3, att = wid === 4, gar = wid === 5, roof = wid === 6;
    var RD = gard ? GARDEN : kit ? KITCHEN : att ? ATTIC : gar ? GARAGE : roof ? ROOF : DESK;
    if (part === 'base') { atticBase(g, W, H, R, z); return; }
    if (part === 'top') { /* the road and grid only */ } else
    if (gard) gardenBase(g, W, H, R); else if (kit) kitchenBase(g, W, H, R, z); else if (gar) garageBase(g, W, H, R, z); else if (roof) roofBase(g, W, H, R, z); else {
    g.fillStyle = DESK.wood; g.fillRect(0, 0, W, H);
    g.strokeStyle = DESK.grain; g.lineWidth = 1;
    var free = [];
    for (y = 4; y < H; y += 5 + R() * 6) {
      g.globalAlpha = 0.10 + R() * 0.12; g.beginPath(); var ph = R() * 6, amp = 1 + R() * 2.5;
      for (x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x / 40 + ph) * amp);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.save(); g.translate(W / 2, H / 2); g.rotate([-0.018, 0.014, -0.012][UI.s.map - 1] || -0.018);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(-W / 2 + z * 0.3 + 3, -H / 2 + z * 0.28 + 4, W - z * 0.6, H - z * 0.5);
    g.fillStyle = DESK.paper; g.fillRect(-W / 2 + z * 0.3, -H / 2 + z * 0.28, W - z * 0.6, H - z * 0.5);
    g.strokeStyle = 'rgba(179,32,30,.22)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-W / 2 + z * 0.85, -H / 2 + z * 0.28); g.lineTo(-W / 2 + z * 0.85, H / 2 - z * 0.22); g.stroke();
    g.restore();
    // pencil marks on free paper: 3 scribbles, an x and a doodle ring, on squares off the road
    for (var c = 1; c < NC() - 1; c++) for (var r = 1; r < NR() - 1; r++) if (!t[c + ',' + r]) free.push([c, r]);
    g.strokeStyle = 'rgba(60,60,60,.22)'; g.lineWidth = 1.2; g.lineCap = 'round';
    for (var m = 0; m < 5 && free.length; m++) {
      var q = free.splice(Math.floor(R() * free.length), 1)[0]; x = (q[0] + 0.2) * z; y = (q[1] + 0.5) * z;
      g.beginPath();
      if (m < 3) for (var i = 0; i < 7; i++) g.lineTo(x + i * z * 0.09, y + (i % 2 ? -1 : 1) * z * 0.07);
      else if (m === 3) { g.moveTo(x + z * 0.1, y - z * 0.2); g.lineTo(x + z * 0.5, y + z * 0.2); g.moveTo(x + z * 0.5, y - z * 0.2); g.lineTo(x + z * 0.1, y + z * 0.2); }
      else g.arc(x + z * 0.3, y, z * 0.16, 0.3, 5.6);
      g.stroke();
    }
    // an eraser on the wood corner, a pencil along the bottom edge
    g.save(); g.translate(W - z * 0.32, H - z * 0.2); g.rotate(-0.5);
    g.fillStyle = '#e7a7a0'; g.fillRect(-z * 0.45, -z * 0.13, z * 0.6, z * 0.26); g.fillStyle = '#5a7fb0'; g.fillRect(z * 0.15, -z * 0.13, z * 0.3, z * 0.26); g.restore();
    g.save(); g.translate(z * 0.4, H - z * 0.1); g.rotate(-0.04);
    g.fillStyle = '#e8c34a'; g.fillRect(0, -z * 0.07, z * 2.2, z * 0.14); g.fillStyle = '#e9d2a8'; g.beginPath(); g.moveTo(z * 2.2, -z * 0.07); g.lineTo(z * 2.45, 0); g.lineTo(z * 2.2, z * 0.07); g.fill();
    g.fillStyle = '#333'; g.beginPath(); g.moveTo(z * 2.38, -z * 0.02); g.lineTo(z * 2.45, 0); g.lineTo(z * 2.38, z * 0.02); g.fill(); g.restore();
    }
    // the road: fill, a light pencil hatch (Desk) or soil specks (Garden), a dark edge where road meets ground, the dashed centre line
    g.fillStyle = RD.fill;
    for (k in t) { a = k.split(','); g.fillRect(+a[0] * z, +a[1] * z, z, z); }
    tRoad(g, z, t, wid, R);
    g.strokeStyle = RD.edge; g.lineWidth = 2; g.lineCap = 'square'; g.beginPath();
    for (k in t) {
      a = k.split(','); var cc = +a[0], rr = +a[1], X = cc * z, Y = rr * z;
      if (!t[cc + ',' + (rr - 1)] && rr > 0) { g.moveTo(X, Y); g.lineTo(X + z, Y); }
      if (!t[cc + ',' + (rr + 1)] && rr < NR() - 1) { g.moveTo(X, Y + z); g.lineTo(X + z, Y + z); }
      if (!t[(cc - 1) + ',' + rr] && cc > 0) { g.moveTo(X, Y); g.lineTo(X, Y + z); }
      if (!t[(cc + 1) + ',' + rr] && cc < NC() - 1) { g.moveTo(X + z, Y); g.lineTo(X + z, Y + z); }
    }
    g.stroke(); g.lineCap = 'round';
    if (gard) puddles(g, z);
    if (gar) oilSquares(g, z);
    if (roof) rainRects(g, z);
    if (kit || att) kitchenSplits(g, z);
    g.strokeStyle = RD.dash; g.lineWidth = 1.5; g.setLineDash([4, 6]);
    UI.s.paths.forEach(function (p) { if (p.air) return; g.beginPath(); p.seg.forEach(function (sg, i) { if (!i || sg.tun || (p.seg[i - 1] && p.seg[i - 1].tun)) g.moveTo(P(sg.a[0]), P(sg.a[1])); if (!sg.tun) g.lineTo(P(sg.b[0]), P(sg.b[1])); }); g.stroke(); });
    tunnelArt(g, z);
    g.setLineDash([]);
    tGrid(g, W, H, z, wid);
    // IN in a little box; the store, a red house. Route-graph maps: gate letters (A, B) in blue tags, and with 2 stores
    // green tags with the store letter (X, Y); a ring where one gate's road splits.
    if (UI.s.routes) { routeTags(g, z); return; }
    UI.s.paths.forEach(function (p) {
      if (p.air) return;
      var e = ends(p), qq = z * 0.3;
      g.fillStyle = C.card; g.fillRect(e[0] - z * 0.28, e[1] - z * 0.2, z * 0.56, z * 0.4); g.strokeStyle = C.fg; g.lineWidth = 1.5; g.strokeRect(e[0] - z * 0.28, e[1] - z * 0.2, z * 0.56, z * 0.4);
      g.fillStyle = C.fg; g.font = '700 ' + Math.round(z * 0.26) + 'px ' + C.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('IN', e[0], e[1] + 1);
      g.fillStyle = C.spot; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath();
      g.moveTo(e[2] - qq, e[3] + qq * 0.85); g.lineTo(e[2] - qq, e[3] - qq * 0.15); g.lineTo(e[2], e[3] - qq); g.lineTo(e[2] + qq, e[3] - qq * 0.15); g.lineTo(e[2] + qq, e[3] + qq * 0.85); g.closePath();
      g.stroke(); g.fill();
    });
  }
  function tagBox(g, x, y, z, txt, col) {
    var w = z * 0.62; g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2; g.fillRect(x - w / 2, y - w / 2, w, w); g.strokeRect(x - w / 2, y - w / 2, w, w);
    g.fillStyle = '#fff'; g.font = '700 ' + Math.round(z * 0.4) + 'px ' + C.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + 1);
  }
  // Routes v2: a tunnel's 2 holes (the same colour and number, an arrow in or out) and the hose or dotted pipe between;
  // a bridge's planks across its second pass. Colour is never the only sign: number + arrow + the joining line.
  var TUN = { hose: '#2f8f4e', drain: '#2f6fa8', flue: '#c0582b' };
  function tunnelArt(g, z) {
    var m = BP.MAPS[UI.s.map];
    (m.tunnels || []).forEach(function (t, n) {
      var col = TUN[t.look] || '#555', ax = P(t.a[0] + 0.5), ay = P(t.a[1] + 0.5), bx = P(t.b[0] + 0.5), by = P(t.b[1] + 0.5);
      g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by);
      if (t.look === 'hose') { g.strokeStyle = '#1f5e33'; g.lineWidth = z * 0.26; g.stroke(); g.strokeStyle = '#3fae63'; g.lineWidth = z * 0.17; g.stroke(); }
      else { g.strokeStyle = col; g.globalAlpha = 0.8; g.lineWidth = 2.5; g.setLineDash([2, 6]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      [[ax, ay, 1], [bx, by, 0]].forEach(function (h) { drawPlace(g, 'hole', h[0] - z / 2, h[1] - z / 2, z, { col: col, n: n + 1, into: h[2] }); });
    });
    (m.bridges || []).forEach(function (q) {
      var p = UI.s.paths[0], h = p.hide && p.hide[p.hide.length - 1], vert = 1;
      if (h) { var a = BP.posAt(p, h[0]), b = BP.posAt(p, h[1]); vert = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? 1 : 0; }   // planks run across the pass below
      drawPlace(g, 'bridge', q[0] * z, q[1] * z, z, { vert: vert });
    });
  }
  // Routes v2 door switch: the gate that is shut this wave (or the next one, between waves) gets a grey cover and a red bar.
  function doorMarks() {
    var R = UI.s.routes, gates = [], z = UI.tile, w = UI.s.running ? UI.s.wave : UI.s.wave + 1, g = UI.ctx;
    R.forEach(function (r) { if (gates.indexOf(r.gate) < 0) gates.push(r.gate); }); gates.sort();
    var open = gates[(w - 1) % gates.length], done = {};
    UI.s.paths.forEach(function (p, i) {
      var r = R[i]; if (!r || r.gate === open || done[r.gate]) return; done[r.gate] = 1;
      var e = ends(p); drawPlace(g, 'gate', e[0] - z / 2, e[1] - z / 2, z, { txt: r.gate, shut: 1 });   // the tag again, under its cover
    });
  }
  function routeTags(g, z) {
    var R = UI.s.routes, exits = {}, done = {};
    R.forEach(function (r) { exits[r.exit] = 1; });
    var many = Object.keys(exits).length > 1, qq = z * 0.3;
    UI.s.paths.forEach(function (p, i) {
      var r = R[i]; if (!r) return; var e = ends(p);
      if (!done['g' + r.gate]) { done['g' + r.gate] = 1; tagBox(g, e[0], e[1], z, r.gate, '#24548a'); }
      if (done['x' + r.exit]) return; done['x' + r.exit] = 1;
      if (many) { tagBox(g, e[2], e[3], z, r.exit, '#1d6b3c'); return; }
      g.fillStyle = C.spot; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath();
      g.moveTo(e[2] - qq, e[3] + qq * 0.85); g.lineTo(e[2] - qq, e[3] - qq * 0.15); g.lineTo(e[2], e[3] - qq); g.lineTo(e[2] + qq, e[3] - qq * 0.15); g.lineTo(e[2] + qq, e[3] + qq * 0.85); g.closePath();
      g.stroke(); g.fill();
    });
    forks().forEach(function (q) { g.strokeStyle = C.fg; g.lineWidth = 2; g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(P(q[0]), P(q[1]), z * 0.36, 0, TAU); g.fill(); g.stroke(); });
  }
  // Where 2 routes from one gate part: the last point they share (shortcut: worked out by walking both, 0.25 a step).
  function forks() {
    var R = UI.s.routes, out = [], seen = {};
    for (var i = 0; i < R.length; i++) for (var j = i + 1; j < R.length; j++) {
      if (R[i].gate !== R[j].gate || R[i].exit === R[j].exit) continue;
      var a = UI.s.paths[i], b = UI.s.paths[j], d = 0, last = null;
      while (d <= Math.min(a.len, b.len)) { var pa = BP.posAt(a, d), pb = BP.posAt(b, d); if (BP.dist(pa, pb) > 0.01) break; last = pa; d += 0.25; }
      if (last) { var key = last[0].toFixed(2) + ',' + last[1].toFixed(2); if (!seen[key]) { seen[key] = 1; out.push(last); } }
    }
    return out;
  }
  UI.forks = forks;
  // v1.106.0 the live arrow in each fork ring: it points down the branch the NEXT bug from that gate takes there
  // (the nearest bug of that gate before the ring, else the next one in the queue).
  var forkCache = null, forkKey = '';
  function forkArrows() {
    if (forkKey !== bgKey) { forkCache = forksD(); forkKey = bgKey; }
    UI.arrows = [];
    forkCache.forEach(function (f) {
      var best = null, bd = -1;
      UI.s.bugs.forEach(function (b) { var r = UI.s.routes[b.path]; if (r && r.gate === f.gate && b.d < f.d && b.d > bd) { bd = b.d; best = b.path; } });
      if (best == null) for (var i = 0; i < UI.s.queue.length; i++) { var r2 = UI.s.routes[UI.s.queue[i].path]; if (r2 && r2.gate === f.gate) { best = UI.s.queue[i].path; break; } }
      if (best == null) return;
      var p0 = BP.posAt(UI.s.paths[best], f.d), p1 = BP.posAt(UI.s.paths[best], f.d + 0.7), a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), x = P(p0[0]), y = P(p0[1]), z = UI.tile;
      UI.ctx.save(); UI.ctx.translate(x, y); UI.ctx.rotate(a); UI.ctx.fillStyle = C.fg; UI.ctx.beginPath(); UI.ctx.moveTo(z * 0.28, 0); UI.ctx.lineTo(z * 0.02, -z * 0.17); UI.ctx.lineTo(z * 0.02, z * 0.17); UI.ctx.closePath(); UI.ctx.fill(); UI.ctx.restore();
      UI.arrows.push(UI.s.routes[best].exit);
    });
  }
  function forksD() {
    var R = UI.s.routes, out = [], seen = {};
    for (var i = 0; i < R.length; i++) for (var j = i + 1; j < R.length; j++) {
      if (R[i].gate !== R[j].gate || R[i].exit === R[j].exit) continue;
      var a = UI.s.paths[i], b = UI.s.paths[j], d = 0, last = -1;
      while (d <= Math.min(a.len, b.len)) { if (BP.dist(BP.posAt(a, d), BP.posAt(b, d)) > 0.01) break; last = d; d += 0.25; }
      var key = R[i].gate + ':' + last; if (last >= 0 && !seen[key]) { seen[key] = 1; out.push({ gate: R[i].gate, d: last }); }
    }
    return out;
  }
  var topc = null, darkc = null, darkKey = '';
  function layer(c, W, H) { c = c || document.createElement('canvas'); c.width = Math.round(W * UI.dpr); c.height = Math.round(H * UI.dpr); var g = c.getContext('2d'); g.setTransform(UI.dpr, 0, 0, UI.dpr, 0, 0); return [c, g]; }
  function background(W, H) {
    var key = UI.s.map + ':' + UI.tile + ':' + UI.dpr + ':' + NC();
    if (key !== bgKey) {
      var L = layer(bgc, W, H); bgc = L[0];
      if (UI.s.dark) { deskArt(L[1], W, H, 'base'); var T2 = layer(topc, W, H); topc = T2[0]; deskArt(T2[1], W, H, 'top'); }
      else deskArt(L[1], W, H);
      bgKey = key; UI.bgDraws++; darkKey = '';
    }
    return bgc;
  }
  // The Attic's dark: one layer at 36%, holes cut round each Lamp's light, a warm pool on top. Painted again
  // only when the Lamps change (built, sold, upgraded) or the board size does; each frame draws the image.
  function darkLayer(W, H) {
    var ls = UI.s.towers.filter(function (t) { return t.k === 'lamp' || (t.k === 'mirror' && UI.s.mods.mirLit); });
    var key = bgKey + '|' + ls.map(function (t) { var p = BP.towerPos(t); return p[0] + ',' + p[1] + ',' + (t.k === 'lamp' ? BP.stats(t).range : UI.s.mods.mirLit); }).join(';');
    if (key === darkKey) return darkc;
    var L = layer(darkc, W, H), g = L[1]; darkc = L[0];
    g.fillStyle = 'rgba(38,26,14,.36)'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    ls.forEach(function (t) {
      var p = BP.towerPos(t), r0 = P(t.k === 'lamp' ? BP.stats(t).range : UI.s.mods.mirLit), cx = P(p[0]), cy = P(p[1]);
      var rg = g.createRadialGradient(cx, cy, r0 * 0.15, cx, cy, r0);
      rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.85, 'rgba(0,0,0,.9)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(cx - r0, cy - r0, r0 * 2, r0 * 2);
    });
    g.globalCompositeOperation = 'source-over';
    ls.forEach(function (t) {
      var p = BP.towerPos(t), r0 = P(t.k === 'lamp' ? BP.stats(t).range : UI.s.mods.mirLit), cx = P(p[0]), cy = P(p[1]);
      var rg = g.createRadialGradient(cx, cy, r0 * 0.1, cx, cy, r0);
      rg.addColorStop(0, 'rgba(255,204,120,.34)'); rg.addColorStop(1, 'rgba(255,204,120,0)');
      g.fillStyle = rg; g.fillRect(cx - r0, cy - r0, r0 * 2, r0 * 2);
    });
    darkKey = key; UI.darkDraws++;
    return darkc;
  }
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
  function drawPlace(g, kd, x0, y0, z, o) {
    o = o || {}; var cx = x0 + z / 2, cy = y0 + z / 2, c = o.c || 0, r = o.r || 0, T = o.T || 0, i;
    var pk = UI.placeKinds = UI.placeKinds || {}; pk[kd] = (pk[kd] || 0) + 1;   // the e2e reads which kinds came through here
    g.save(); g.setLineDash([]); g.lineCap = 'round'; g.lineJoin = 'round';
    if (kd === 'grass') {   // v1.126.0 tall grass: green blades, a front row drawn over the bugs, swaying (still under reduced motion)
      for (i = 0; i < (o.front ? 5 : 9); i++) {
        var bx = x0 + z * (0.08 + (o.front ? 0.2 : 0.1) * i + (o.front ? 0.04 : 0)), h = z * (o.front ? 0.28 : 0.42) * (0.75 + 0.25 * rnd(i + c * 7 + r * 3));
        var by = y0 + z * (o.front ? 0.98 : 0.9), sw = o.rm ? 0 : Math.sin(T * 2 + i + c) * z * 0.04;
        g.strokeStyle = o.front ? '#3f7a2c' : i % 2 ? '#5b9a3d' : '#4c8a33'; g.lineWidth = Math.max(1.5, z * 0.05);
        g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + sw * 0.5, by - h * 0.6, bx + sw + z * 0.03, by - h); g.stroke();
      }
    } else if (kd === 'ink') {   // v1.127.0 spilled ink: a navy blot, 3 drops, a gloss
      g.fillStyle = 'rgba(27,42,107,.82)'; g.beginPath(); g.ellipse(cx, cy, z * 0.34, z * 0.26, 0.4, 0, TAU); g.fill();
      [[0.38, -0.2], [-0.36, 0.22], [0.1, 0.38]].forEach(function (d) { g.beginPath(); g.arc(cx + d[0] * z, cy + d[1] * z, z * 0.06, 0, TAU); g.fill(); });
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx - z * 0.08, cy - z * 0.06, z * 0.14, 3.6, 4.6); g.stroke();
    } else if (kd === 'ring') {   // the stove ring: a dark coil, a red-hot rim that flickers, 4 ticks
      var fl = o.rm ? 0.8 : 0.65 + 0.35 * Math.sin(T * 9 + c * 3);
      g.strokeStyle = '#2b2b2b'; g.lineWidth = Math.max(3, z * 0.12); g.beginPath(); g.arc(cx, cy, z * 0.32, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(214,52,24,' + fl + ')'; g.lineWidth = Math.max(1.5, z * 0.05); g.beginPath(); g.arc(cx, cy, z * 0.38, 0, TAU); g.stroke();
      g.strokeStyle = '#2b2b2b'; g.lineWidth = 2; for (i = 0; i < 4; i++) { var a = i * TAU / 4 + 0.78; g.beginPath(); g.moveTo(cx + Math.cos(a) * z * 0.4, cy + Math.sin(a) * z * 0.4); g.lineTo(cx + Math.cos(a) * z * 0.47, cy + Math.sin(a) * z * 0.47); g.stroke(); }
    } else if (kd === 'top') {   // build squares: a steel stove top with 3 red heat waves
      g.fillStyle = '#9aa1a6'; g.fillRect(x0 + z * 0.06, y0 + z * 0.06, z * 0.88, z * 0.88); g.strokeStyle = '#55595c'; g.lineWidth = 1.5; g.strokeRect(x0 + z * 0.06, y0 + z * 0.06, z * 0.88, z * 0.88);
      g.strokeStyle = '#c0261f'; g.lineWidth = 2; for (var w = 0; w < 3; w++) { var wx = x0 + z * (0.28 + 0.22 * w); g.beginPath(); g.moveTo(wx, y0 + z * 0.8); g.bezierCurveTo(wx - z * 0.08, y0 + z * 0.6, wx + z * 0.08, y0 + z * 0.45, wx, y0 + z * 0.22); g.stroke(); }
    } else if (kd === 'shelf') {   // a wood shelf on 2 brackets
      g.fillStyle = '#b07a44'; g.fillRect(x0 + z * 0.04, y0 + z * 0.62, z * 0.92, z * 0.16); g.strokeStyle = '#5a3a1a'; g.lineWidth = 1.5; g.strokeRect(x0 + z * 0.04, y0 + z * 0.62, z * 0.92, z * 0.16);
      [0.2, 0.8].forEach(function (q) { g.beginPath(); g.moveTo(x0 + z * q, y0 + z * 0.78); g.lineTo(x0 + z * q, y0 + z * 0.94); g.lineTo(x0 + z * (q + (q < 0.5 ? 0.12 : -0.12)), y0 + z * 0.78); g.stroke(); });
    } else if (kd === 'vent') {   // a grey vent grille
      g.fillStyle = '#c9ccce'; g.fillRect(x0 + z * 0.12, y0 + z * 0.12, z * 0.76, z * 0.76); g.strokeStyle = '#5d6266'; g.lineWidth = 1.5; g.strokeRect(x0 + z * 0.12, y0 + z * 0.12, z * 0.76, z * 0.76);
      for (var sl = 0; sl < 4; sl++) { g.beginPath(); g.moveTo(x0 + z * 0.2, y0 + z * (0.26 + 0.16 * sl)); g.lineTo(x0 + z * 0.8, y0 + z * (0.26 + 0.16 * sl)); g.stroke(); }
    } else if (kd === 'win') {   // window light: sky panes in a wood cross frame and a soft sun pool
      var sg = g.createRadialGradient(cx, cy, z * 0.1, cx, cy, z * 1.1); sg.addColorStop(0, 'rgba(255,236,170,.55)'); sg.addColorStop(1, 'rgba(255,236,170,0)');
      g.fillStyle = sg; g.fillRect(cx - z * 1.1, cy - z * 1.1, z * 2.2, z * 2.2);
      g.fillStyle = '#9fd0ee'; g.fillRect(x0 + z * 0.12, y0 + z * 0.12, z * 0.76, z * 0.76);
      g.strokeStyle = '#7a5530'; g.lineWidth = Math.max(2, z * 0.07); g.strokeRect(x0 + z * 0.12, y0 + z * 0.12, z * 0.76, z * 0.76);
      g.beginPath(); g.moveTo(cx, y0 + z * 0.12); g.lineTo(cx, y0 + z * 0.88); g.moveTo(x0 + z * 0.12, cy); g.lineTo(x0 + z * 0.88, cy); g.stroke();
    } else if (kd === 'water') {   // a Garden puddle: a wobbly blue pool, a dark edge, 2 white glints
      g.fillStyle = '#9fcae6'; g.beginPath();
      for (i = 0; i <= 12; i++) { var an = i / 12 * Math.PI * 2, rr = z * (0.44 + 0.04 * Math.sin(i * 2.3 + c)); g.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * 0.92); }
      g.closePath(); g.fill(); g.strokeStyle = '#3f7aa3'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx - z * 0.1, cy - z * 0.08, z * 0.16, 3.6, 4.6); g.stroke();
      g.beginPath(); g.arc(cx + z * 0.12, cy + z * 0.12, z * 0.1, 0.2, 1.2); g.stroke();
    } else if (kd === 'hole') {   // a tunnel hole: dark, its colour round it, an arrow in or out, its number in a dot
      var col = o.col || TUN.hose;
      g.fillStyle = '#1e1a14'; g.beginPath(); g.ellipse(cx, cy + z * 0.06, z * 0.3, z * 0.24, 0, 0, TAU); g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath();
      if (o.into) { g.moveTo(cx - z * 0.1, cy - z * 0.02); g.lineTo(cx, cy + z * 0.1); g.lineTo(cx + z * 0.1, cy - z * 0.02); }
      else { g.moveTo(cx - z * 0.1, cy + z * 0.12); g.lineTo(cx, cy); g.lineTo(cx + z * 0.1, cy + z * 0.12); }
      g.stroke();
      g.fillStyle = col; g.beginPath(); g.arc(cx - z * 0.32, cy - z * 0.3, z * 0.15, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#fff'; g.font = '700 ' + Math.round(z * 0.2) + 'px ' + C.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(o.n || 1), cx - z * 0.32, cy - z * 0.29);
    } else if (kd === 'bridge') {   // planks across the pass below (vert 1: the planks run left to right)
      var vert = o.vert == null ? 1 : o.vert;
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x0, y0, z, z); g.fillStyle = '#8a6136';
      var R2 = vert ? [x0 + z * 0.12, y0 - z * 0.05, z * 0.76, z * 1.1] : [x0 - z * 0.05, y0 + z * 0.12, z * 1.1, z * 0.76];
      g.fillRect(R2[0], R2[1], R2[2], R2[3]); g.strokeStyle = '#4e3418'; g.lineWidth = 1;
      for (i = 1; i < 5; i++) { g.beginPath(); if (vert) { g.moveTo(R2[0], y0 + i * z / 5); g.lineTo(R2[0] + R2[2], y0 + i * z / 5); } else { g.moveTo(x0 + i * z / 5, R2[1]); g.lineTo(x0 + i * z / 5, R2[1] + R2[3]); } g.stroke(); }
      g.strokeStyle = '#2e2216'; g.lineWidth = 2; g.strokeRect(R2[0], R2[1], R2[2], R2[3]);
    } else if (kd === 'gate') {   // a door switch gate: its blue letter tag; shut: the grey cover and red bar
      tagBox(g, cx, cy, z, o.txt || 'A', '#24548a');
      if (o.shut) shutCover(g, cx, cy, z);
    } else if (kd === 'oil') {   // v1.140.2 a Garage oil square: a flat puddle, wider than tall, see-through so it never reads as a bug; a thin rainbow sheen
      var on = o.n || 0; g.fillStyle = 'rgba(22,22,26,.5)'; g.beginPath();
      for (i = 0; i <= 16; i++) { var ot = i / 16 * TAU, orr = z * (0.4 + 0.05 * Math.sin(ot * 3 + on)); g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(ot) * orr, cy + Math.sin(ot) * orr * 0.55); }
      g.fill(); g.globalAlpha = 0.6; g.lineWidth = 1.2;
      ['#7a4fd6', '#2e9bd6', '#d6b42e'].forEach(function (cl, j) { g.strokeStyle = cl; g.beginPath(); g.ellipse(cx + z * 0.05, cy + z * 0.02, z * (0.12 + j * 0.05), z * (0.05 + j * 0.025), 0, 3.4, 5.4); g.stroke(); });
      g.globalAlpha = 1;
    } else if (kd === 'rain') {   // v1.140.2 a Roof rain zone (w x h squares from the top left): a blue wash, a dashed edge, still slanted streaks
      var rw = o.w || 1, rh = o.h || 1, rn = o.n || 0;
      g.fillStyle = 'rgba(52,104,168,.22)'; g.fillRect(x0, y0, rw * z, rh * z);
      g.strokeStyle = 'rgba(30,70,130,.6)'; g.setLineDash([4, 3]); g.lineWidth = 1.5; g.strokeRect(x0 + 1, y0 + 1, rw * z - 2, rh * z - 2); g.setLineDash([]);
      g.strokeStyle = 'rgba(30,80,150,.35)'; g.lineWidth = 1.2; for (i = 0; i < rw * rh * 3; i++) { var sx = x0 + rnd(i + rn * 31) * rw * z, sy = y0 + rnd(i + rn * 17 + 5) * rh * z; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - z * 0.07, sy + z * 0.2); g.stroke(); }
    } else if (kd === 'wind') {   // the turning wind (a Library tile): Roof slate, the gust's white streaks with arrow heads
      g.fillStyle = '#8d99a3'; g.fillRect(x0, y0, z, z); g.strokeStyle = '#fff'; g.lineWidth = 2;
      [[0.3, 1], [0.7, -1]].forEach(function (q) { var y = y0 + z * q[0], d = q[1], xa = cx - d * z * 0.32, xb = cx + d * z * 0.32;
        g.beginPath(); g.moveTo(xa, y); g.lineTo(xb, y); g.moveTo(xb, y); g.lineTo(xb - d * z * 0.15, y - z * 0.1); g.moveTo(xb, y); g.lineTo(xb - d * z * 0.15, y + z * 0.1); g.stroke(); });
    }
    g.restore();
  }
  UI.drawPlace = drawPlace;
  function clampIn(v, n) { return Math.max(0.5, Math.min(n - 0.5, v)); }
  // v1.146.0 the Factory: Move flag shows the road squares in its ring (blue); each flag (a pole, a red pennant) has
  // its soldiers by it: a held bug's soldier stands at the bug, free ones in a row at the flag. A soldier: a blue coat,
  // a tan face, a spear, a health bar when hurt; a Brace knock-down lies flat.
  function soldier(g, x, y, z, u, ph) {
    g.save(); g.translate(x, y); if (u.dn > 0) g.rotate(Math.PI / 2);
    g.strokeStyle = C.fg; g.lineWidth = 1;
    g.fillStyle = '#2a5ea8'; g.fillRect(-z * 0.1, -z * 0.06, z * 0.2, z * 0.24); g.strokeRect(-z * 0.1, -z * 0.06, z * 0.2, z * 0.24);
    g.fillStyle = '#e9c9a0'; g.beginPath(); g.arc(0, -z * 0.14, z * 0.08, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#c0261f'; g.fillRect(-z * 0.09, -z * 0.27, z * 0.18, z * 0.07);
    g.strokeStyle = '#6b4a1a'; g.lineWidth = Math.max(1.2, z * 0.04); g.beginPath(); g.moveTo(z * 0.16, z * 0.18); g.lineTo(z * 0.16 + ph * z * 0.06, -z * 0.3); g.stroke();
    g.restore();
  }
  UI.drawSoldier = soldier;
  function squads(rm) {
    var z = UI.tile; UI.soldiersDrawn = 0; UI.flagsDrawn = 0; UI.flagMarks = 0;
    if (UI.flagT && UI.s.towers.indexOf(UI.flagT) >= 0) {
      BP.flagSquares(UI.s, UI.flagT).forEach(function (q) { UI.flagMarks++; UI.ctx.fillStyle = 'rgba(46,127,196,.32)'; UI.ctx.fillRect(P(q[0]) + 2, P(q[1]) + 2, z - 4, z - 4); UI.ctx.strokeStyle = '#2e7fc4'; UI.ctx.lineWidth = 2; UI.ctx.strokeRect(P(q[0]) + 2, P(q[1]) + 2, z - 4, z - 4); });
      var fp0 = BP.towerPos(UI.flagT); ring(fp0[0] - 0.5, fp0[1] - 0.5, BP.stats(UI.flagT).range);
    }
    UI.s.towers.forEach(function (t) {
      if (t.k !== 'factory' || !t.flag) return;
      var fx = P(t.flag.x), fy = P(t.flag.y); UI.flagsDrawn++;
      if (UI.sel && UI.sel.tower === t) { var tp = BP.towerPos(t); UI.ctx.strokeStyle = 'rgba(42,94,168,.6)'; UI.ctx.lineWidth = 1.5; UI.ctx.setLineDash([4, 4]); UI.ctx.beginPath(); UI.ctx.moveTo(P(tp[0]), P(tp[1])); UI.ctx.lineTo(fx, fy); UI.ctx.stroke(); UI.ctx.setLineDash([]); }
      UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = 2; UI.ctx.beginPath(); UI.ctx.moveTo(fx + z * 0.28, fy + z * 0.3); UI.ctx.lineTo(fx + z * 0.28, fy - z * 0.34); UI.ctx.stroke();
      var wv = rm ? 0 : Math.sin(UI.T * 5 + t.id) * z * 0.03;
      UI.ctx.fillStyle = '#c0261f'; UI.ctx.beginPath(); UI.ctx.moveTo(fx + z * 0.28, fy - z * 0.34); UI.ctx.lineTo(fx + z * 0.52, fy - z * 0.26 + wv); UI.ctx.lineTo(fx + z * 0.28, fy - z * 0.16); UI.ctx.closePath(); UI.ctx.fill();
      var free = (t.men || []).filter(function (u) { return u.hp > 0 && !(u.hold && u.hold.hp > 0 && UI.s.bugs.indexOf(u.hold) >= 0); }), i = 0;
      (t.men || []).forEach(function (u) {
        if (u.hp <= 0) return;
        var held = u.hold && u.hold.hp > 0 && UI.s.bugs.indexOf(u.hold) >= 0, x, y;
        if (held) { x = P(u.hold.pos[0]) + z * 0.2; y = P(u.hold.pos[1]) - z * 0.08; }
        else { var n = free.length, j = i++; x = fx + (j - (n - 1) / 2) * z * 0.34; y = fy + z * 0.06; }
        soldier(UI.ctx, x, y, z * 1.45, u, rm ? 0 : held ? Math.sin(UI.T * 12 + u.cd * 3) : 0); UI.soldiersDrawn++;
        var mx = BP.stats(t).manHp; if (u.hp < mx) { UI.ctx.fillStyle = C.line; UI.ctx.fillRect(x - z * 0.12, y + z * 0.21, z * 0.24, 3); UI.ctx.fillStyle = '#2f6a30'; UI.ctx.fillRect(x - z * 0.12, y + z * 0.21, z * 0.24 * clamp(u.hp / mx), 3); }
      });
    });
  }
  // v1.165.0 backgrounds (ui/bg.js, design bug-path-2/backgrounds): the page round the board is one SVG, built when the
  // stage or the size changes (never per frame); the board's ambient set is drawn right after the ground, on UI.T
  // (real time: 1x at any speed, still on Pause, the rest frame under reduced motion).
  var pageEl = null, flashEl = null, pageKey = '', flashA = -1;
  UI.pageBgs = 0; UI.ambN = 0;
  var pageTick = 0, pageH = 0;
  function pageB() { return Math.floor($('bp').getBoundingClientRect().bottom + window.scrollY); }   // the page's foot (floor: never 1 px past it)
  function pageBg(wid, boss) {
    if (!window.BugPathBG || document.body.classList.contains('on-home')) { pageKey = ''; return; }
    if (++pageTick % 10 === 0 && Math.abs(pageB() - pageH) > 2) pageKey = '';   // the page grew or shrank (a tip line, the bar): build again
    var de = document.documentElement, key = UI.s.map + ':' + de.clientWidth + ':' + window.innerHeight + ':' + UI.tile + ':' + UI.compact;
    if (key === pageKey) return;
    if (!pageEl) { pageEl = document.createElement('div'); pageEl.id = 'bpbg'; pageEl.setAttribute('aria-hidden', 'true'); document.body.insertBefore(pageEl, document.body.firstChild); }
    var b = cv.getBoundingClientRect(), ct = $('ctl').getBoundingClientRect(), sy = window.scrollY, sx = window.scrollX, H = Math.max(window.innerHeight, pageB());
    var nx = $('next'), top = b.bottom + sy + (UI.compact ? 4 : Math.max(nx.offsetHeight, 72) + 8);   // the strip starts under 4 lines of tip text
    pageEl.innerHTML = BugPathBG.page(wid, boss, { w: de.clientWidth, h: H, b: [b.left + sx, b.top + sy, b.width, b.height], u: [top, ct.top + sy - 4] }) + (wid === 6 && boss ? '<div class="bpflash"></div>' : '');
    flashEl = pageEl.querySelector('.bpflash'); flashA = -1;
    $('ctl').style.background = BugPathBG.PAL[wid === 6 && boss ? 7 : wid][0];
    pageKey = key; pageH = pageB(); UI.pageBgs++;
  }
  function ambient(W, H, rm, wid, boss) {
    var z = UI.tile, lamps = wid === 4 ? UI.s.towers.filter(function (t) { return t.k === 'lamp'; }).map(function (t) { return [(t.c + 0.5) * z, (t.r + 0.5) * z, BP.stats(t).range * z]; }) : null;
    UI.ambN = window.BugPathBG ? BugPathBG.amb(UI.ctx, W, H, z, wid, boss, UI.T, rm, lamps) : 0;
    if (flashEl) { var a = BugPathBG.flash(UI.T, rm); if (a !== flashA) { flashA = a; flashEl.style.opacity = a; } }
  }
  function draw() {
    if (!UI.s) return;
    harvest();
    var W = P(NC()), H = P(NR()), rm = reduced();
    // The shake is an offset in this frame's transform only; the wood is painted past the edges so it leaves no smear.
    UI.ctx.setTransform(UI.dpr, 0, 0, UI.dpr, shk.x * UI.dpr, shk.y * UI.dpr);
    UI.ctx.globalAlpha = 1; UI.ctx.setLineDash([]); UI.ctx.lineCap = 'round'; UI.ctx.lineJoin = 'round';
    UI.ctx.fillStyle = ['', DESK.wood, '#cde0ac', '#f3efe6', '#b9a382'][BP.worldOf(UI.s.map).id] || DESK.wood; UI.ctx.fillRect(-4, -4, W + 8, H + 8);
    UI.ctx.drawImage(background(W, H), 0, 0, W, H);
    var wd = BP.worldOf(UI.s.map).id, bs = TBOSS(); pageBg(wd, bs); ambient(W, H, rm, wd, bs);
    if (UI.s.dark) { UI.ctx.drawImage(darkLayer(W, H), 0, 0, W, H); UI.ctx.drawImage(topc, 0, 0, W, H); }   // planks, dark, then the road over it
    rainNow();
    envSquares(false);   // v1.126.0 tall grass (back blades) and window light squares
    if (UI.s.routes) forkArrows();
    if (UI.s.swap) doorMarks();
    if (UI.s.fx.some(function (f) { return f.k === 'bite'; })) UI.s.paths.forEach(function (p) {
      var e = ends(p); UI.ctx.strokeStyle = C.spot; UI.ctx.lineWidth = 2; UI.ctx.beginPath(); UI.ctx.arc(e[2], e[3], UI.tile * 0.55, 0, 7); UI.ctx.stroke();
    });
    if (UI.sel && (UI.sel.tile || UI.sel.split)) {
      UI.ctx.strokeStyle = C.pencil; UI.ctx.lineWidth = 2; UI.ctx.setLineDash([4, 3]);
      if (UI.sel.q != null) { var qx = BP.quarterXY(UI.sel.c, UI.sel.r, UI.sel.q); UI.ctx.strokeRect(P(qx[0] - 0.25) + 1.5, P(qx[1] - 0.25) + 1.5, UI.tile / 2 - 3, UI.tile / 2 - 3); }
      else UI.ctx.strokeRect(P(UI.sel.c) + 2, P(UI.sel.r) + 2, UI.tile - 4, UI.tile - 4);
      UI.ctx.setLineDash([]);
    }
    if (UI.cursor && document.activeElement === cv && !(UI.sel && UI.sel.c === UI.cursor.c && UI.sel.r === UI.cursor.r)) {
      UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = 2;
      if (UI.cursor.q != null) { var cq = BP.quarterXY(UI.cursor.c, UI.cursor.r, UI.cursor.q); UI.ctx.strokeRect(P(cq[0] - 0.25) + 1, P(cq[1] - 0.25) + 1, UI.tile / 2 - 2, UI.tile / 2 - 2); }
      else UI.ctx.strokeRect(P(UI.cursor.c) + 1, P(UI.cursor.r) + 1, UI.tile - 2, UI.tile - 2);
    }
    // A Shade on the board: each Lamp's light shows as a pool, two flat discs (a big image here cost
    // 150 ms spikes in headless Chromium).
    if (UI.s.bugs.some(function (b) { return BP.BUGS[b.t].hide; })) lamps().forEach(function (t) {
      var rr = P(BP.stats(t).range), lx = P(t.c + 0.5), ly = P(t.r + 0.5);
      UI.ctx.fillStyle = C['accent-soft']; UI.ctx.globalAlpha = 0.3;
      UI.ctx.beginPath(); UI.ctx.arc(lx, ly, rr, 0, TAU); UI.ctx.fill(); UI.ctx.beginPath(); UI.ctx.arc(lx, ly, rr * 0.7, 0, TAU); UI.ctx.fill();
      UI.ctx.globalAlpha = 1;
    });
    // v1.124.0 bases: drawn under the tower, a bit wider, so they peek out (a red Bottle Cap with crimps)
    Object.keys(UI.s.bases || {}).forEach(function (q) { var b = UI.s.bases[q]; drawBase(UI.ctx, b.k, P(b.c + 0.5), P(b.r + 0.5), UI.tile); });
    // v1.124.0 a water tower picked in the build ring: every water square it may stand on gets a white dashed ring and a blue wave
    var pk = UI.sel && UI.sel.pick && !UI.sel.pickBase ? UI.sel.pick : null; UI.waterMarks = 0;
    if (pk && BP.WATER_T[pk]) for (var wc = 0; wc < NC(); wc++) for (var wr = 0; wr < NR(); wr++) {
      if (!BP.waterSq(UI.s, wc, wr) || !BP.canBuild(UI.s, wc, wr, null, pk)) continue;
      var mx = P(wc + 0.5), my = P(wr + 0.5); UI.waterMarks++;
      UI.ctx.strokeStyle = '#fff'; UI.ctx.lineWidth = 2; UI.ctx.setLineDash([4, 3]); UI.ctx.beginPath(); UI.ctx.arc(mx, my, UI.tile * 0.4, 0, TAU); UI.ctx.stroke(); UI.ctx.setLineDash([]);
      UI.ctx.strokeStyle = '#1f5f9e'; UI.ctx.lineWidth = 2; UI.ctx.beginPath();
      for (var wx = -0.22; wx <= 0.221; wx += 0.02) { var yy = my + Math.sin((wx + 0.22) / 0.44 * TAU) * UI.tile * 0.06; if (wx === -0.22) UI.ctx.moveTo(mx + wx * UI.tile, yy); else UI.ctx.lineTo(mx + wx * UI.tile, yy); }
      UI.ctx.stroke();
    }
    var warmOn = UI.s.towers.some(function (t) { return t.k === 'lamp' && t.lvl >= 2 && t.fork === 'b'; }); UI.glowDrawn = 0; UI.miniDrawn = 0; UI.timersDrawn = 0; UI.stopsDrawn = 0; UI.stunkDrawn = 0; UI.gnawDrawn = 0;
    UI.s.towers.forEach(function (t) {
      var on = UI.sel && UI.sel.tower === t, o = UI.towersSeen[t.id], age = o ? UI.T - o.born : 9;
      var tp = BP.towerPos(t), half = t.q != null, cx = P(tp[0]), cy = P(tp[1]), bz = half ? UI.tile / 2 : UI.tile;
      var sc = rm || age >= 0.4 ? 1 : back(clamp(age / 0.4));
      UI.ctx.save();
      if (sc !== 1) { UI.ctx.translate(cx, cy); UI.ctx.scale(sc, sc); UI.ctx.translate(-cx, -cy); }
      if (t.mini) {   // v1.146.0 a Candy Press mini cube: a small cube on the road, its bites left in a bar
        UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = 1; drawTower(UI.ctx, 'sugar', cx, cy, bz * 0.5, 0);
        UI.ctx.fillStyle = C.line; UI.ctx.fillRect(cx - bz * 0.2, cy + bz * 0.2, bz * 0.4, 3); UI.ctx.fillStyle = '#d98a1c'; UI.ctx.fillRect(cx - bz * 0.2, cy + bz * 0.2, bz * 0.4 * Math.max(0, t.hp / (t.max || 1)), 3);
        UI.miniDrawn = (UI.miniDrawn || 0) + 1; UI.ctx.restore(); return;
      }
      UI.ctx.fillStyle = C.card; UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = on ? 3 : 1;
      var bx = cx - bz / 2, by = cy - bz / 2, pad = half ? 1.5 : 3;
      if (!half && BP.baseAt(UI.s, t.c, t.r)) pad = 6;   // on a base: the box sits a little smaller, so the base shows round it
      if (!half && BP.onWaterSq(UI.s, t) && !BP.baseAt(UI.s, t.c, t.r)) UI.ctx.fillStyle = '#e6f1fb';   // a water tower on a puddle
      UI.ctx.fillRect(bx + pad, by + pad, bz - pad * 2, bz - pad * 2); UI.ctx.strokeRect(bx + pad + 0.5, by + pad + 0.5, bz - pad * 2 - 1, bz - pad * 2 - 1);
      var dy = t.fire > 0 && t.k === 'stamp' && !rm ? UI.tile * 0.05 : 0;
      var lvw = BP.lv ? BP.lv(t) : t.lvl;   // v1.149.0 gnawed: a level lower (its lost pip hollow, below)
      drawTower(UI.ctx, t.k, cx, cy - bz * 0.04 + dy, bz * 0.8, t.k === 'trap' && t.cd > 0 ? -1 : lvw);
      if (t.k === 'sugar') { var hf = Math.max(0, t.hp / BP.stats(t).hp); UI.ctx.fillStyle = C.line; UI.ctx.fillRect(bx + 4, by + bz - 7, bz - 8, 3); UI.ctx.fillStyle = '#d98a1c'; UI.ctx.fillRect(bx + 4, by + bz - 7, (bz - 8) * hf, 3); }   // v1.128.0 a cube's health
      if (t.k === 'candle') { var fr2 = P(BP.stats(t).range); UI.ctx.strokeStyle = 'rgba(240,138,28,' + (rm ? 0.5 : 0.35 + 0.15 * Math.sin(UI.T * 6 + t.id)) + ')'; UI.ctx.setLineDash([3, 3]); UI.ctx.lineWidth = 1.5; UI.ctx.beginPath(); UI.ctx.arc(cx, cy, fr2, 0, TAU); UI.ctx.stroke(); UI.ctx.setLineDash([]); }   // its flame reach
      var chip = t.win ? '#3d7fc0' : t.sq === 'top' ? '#c0261f' : t.sq === 'shelf' ? '#8a5a2b' : t.sq === 'vent' ? '#6b7075' : '';   // v1.127.0 a special square: a corner chip
      if (chip) { UI.ctx.fillStyle = chip; UI.ctx.beginPath(); UI.ctx.moveTo(bx + bz - pad, by + pad); UI.ctx.lineTo(bx + bz - pad - bz * 0.28, by + pad); UI.ctx.lineTo(bx + bz - pad, by + pad + bz * 0.28); UI.ctx.closePath(); UI.ctx.fill(); }
      if (t.k === 'trap' && t.lvl) { UI.ctx.fillStyle = C.pencil; for (var lv = 0; lv < t.lvl; lv++) { UI.ctx.beginPath(); UI.ctx.arc(cx - bz * 0.24 + lv * bz * 0.13, cy + bz * 0.37, bz * 0.045, 0, 7); UI.ctx.fill(); } }
      if (warmOn && BP.glowAt(UI.s, t) > 0) {   // v1.102.3 Warm Glow: a warm ring on each tower it speeds up (reduced motion: still)
        var gp = rm ? 0.5 : 0.5 + 0.5 * Math.sin(UI.T * 4 + t.id); UI.glowDrawn++;
        UI.ctx.strokeStyle = 'rgba(224,150,30,' + (0.45 + 0.4 * gp) + ')'; UI.ctx.lineWidth = 2;
        UI.ctx.beginPath(); UI.ctx.arc(cx, cy, bz * (0.5 + 0.04 * gp), 0, TAU); UI.ctx.stroke();
      }
      if (t.webT > 0 && (t.stopK || 'web') === 'web') {   // webbed: threads over the box
        UI.ctx.strokeStyle = 'rgba(250,250,245,.95)'; UI.ctx.lineWidth = 1;
        for (var wi = 0; wi < 4; wi++) { var wa = wi * Math.PI / 4; UI.ctx.beginPath(); UI.ctx.moveTo(cx - Math.cos(wa) * bz * 0.45, cy - Math.sin(wa) * bz * 0.45); UI.ctx.lineTo(cx + Math.cos(wa) * bz * 0.45, cy + Math.sin(wa) * bz * 0.45); UI.ctx.stroke(); }
        UI.ctx.beginPath(); UI.ctx.arc(cx, cy, bz * 0.22, 0, TAU); UI.ctx.stroke();
      } else if (t.webT > 0 && t.stopK === 'click') {   // v1.149.0 jammed by a Click Beetle: a yellow zigzag over the box
        UI.ctx.strokeStyle = '#d9a514'; UI.ctx.lineWidth = 2; UI.ctx.beginPath(); UI.ctx.moveTo(cx - bz * 0.3, cy - bz * 0.1); UI.ctx.lineTo(cx - bz * 0.1, cy + bz * 0.1); UI.ctx.lineTo(cx + bz * 0.05, cy - bz * 0.12); UI.ctx.lineTo(cx + bz * 0.3, cy + bz * 0.08); UI.ctx.stroke();
      } else if (t.webT > 0 && t.stopK === 'spray') {   // v1.149.0 sprayed by a Bombardier: orange drops over the box
        UI.ctx.fillStyle = 'rgba(224,110,28,.85)'; [[-0.25, -0.2], [0.2, -0.25], [0.05, 0.05], [-0.2, 0.22], [0.27, 0.18]].forEach(function (q) { UI.ctx.beginPath(); UI.ctx.arc(cx + q[0] * bz, cy + q[1] * bz, bz * 0.06, 0, TAU); UI.ctx.fill(); });
      }
      if (t.webT > 0) { UI.stopsDrawn++; UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = 2.5; UI.ctx.beginPath(); UI.ctx.arc(cx, cy, bz * 0.47, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, t.webT / (t.stopT || BP.WEB_T))); UI.ctx.stroke(); }   // a ring that empties as the stop lets go
      if (BP.stinkAt && BP.stinkAt(UI.s, t)) { UI.stunkDrawn++; UI.ctx.strokeStyle = '#6b7536'; UI.ctx.lineWidth = 2; UI.ctx.setLineDash([3, 3]); UI.ctx.beginPath(); UI.ctx.arc(cx, cy, bz * 0.34, 0, TAU); UI.ctx.stroke(); UI.ctx.setLineDash([]); }   // v1.149.0 in a Stink cloud: a short dashed ring
      if (t.gnawT > 0) {                         // v1.149.0 gnawed: bite marks on the top left corner, its lost level pip hollow
        UI.gnawDrawn++; UI.ctx.fillStyle = C.bg; UI.ctx.strokeStyle = C.fg; UI.ctx.lineWidth = 1;
        [0, 1, 2].forEach(function (i) { var ax = bx + pad + bz * (0.06 + i * 0.1), ay = by + pad; UI.ctx.beginPath(); UI.ctx.arc(ax, ay, bz * 0.06, 0, Math.PI); UI.ctx.fill(); UI.ctx.stroke(); });
        if (t.lvl > lvw) { var pz = bz * 0.8, py = cy - bz * 0.04 + pz * 0.46; UI.ctx.strokeStyle = C.pencil; UI.ctx.lineWidth = 1.2; UI.ctx.beginPath(); UI.ctx.arc(cx - pz * 0.3 + lvw * pz * 0.16, py, pz * 0.055, 0, TAU); UI.ctx.stroke(); }
      }
      if (t.k === 'factory' && t.men) {          // v1.146.0 'back in': a blue ring that fills while a soldier is down, its seconds
        var dn = t.men.filter(function (u) { return u.hp <= 0; });
        if (dn.length) {
          var rsp = BP.stats(t).respawn, nx = Math.min.apply(null, dn.map(function (u) { return u.rt; })); UI.timersDrawn++;
          UI.ctx.strokeStyle = '#2a5ea8'; UI.ctx.lineWidth = 3; UI.ctx.beginPath(); UI.ctx.arc(cx, cy, bz * 0.46, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - nx / rsp)); UI.ctx.stroke();
          UI.ctx.fillStyle = '#2a5ea8'; UI.ctx.beginPath(); UI.ctx.arc(cx + bz * 0.3, cy - bz * 0.3, bz * 0.17, 0, TAU); UI.ctx.fill();
          UI.ctx.fillStyle = '#fff'; UI.ctx.font = '700 ' + Math.round(bz * 0.2) + 'px ' + C.font; UI.ctx.textAlign = 'center'; UI.ctx.textBaseline = 'middle'; UI.ctx.fillText(Math.ceil(nx) + 's', cx + bz * 0.3, cy - bz * 0.3);
        }
      }
      if (t.k === 'sniper') {                    // v1.124.0 its reload: a red ring that fills over the gap
        var rs = BP.runStats(UI.s, t), fillR = clamp(1 - Math.max(0, t.cd) / rs.rate);
        UI.ctx.strokeStyle = '#c0261f'; UI.ctx.lineWidth = 2.5; UI.ctx.beginPath(); UI.ctx.arc(cx, cy, bz * 0.46, -Math.PI / 2, -Math.PI / 2 + TAU * fillR); UI.ctx.stroke();
      }
      UI.ctx.restore();
    });
    squads(rm);   // v1.146.0 the Factory's flags and soldiers
    // v1.124.0 the Sniper's aim between shots (during a wave): a dashed red line to its next target and a cross on it
    UI.aimDrawn = 0;
    if (UI.s.running) UI.s.towers.forEach(function (t) {
      if (t.k !== 'sniper' || t.webT > 0) return;
      var tg = BP.snipeList(UI.s, t)[0]; if (!tg) return;
      var a0 = BP.towerPos(t), ax = P(tg.pos[0]), ay = P(tg.pos[1]); UI.aimDrawn++;
      UI.ctx.strokeStyle = 'rgba(192,38,31,.7)'; UI.ctx.lineWidth = 1.5; UI.ctx.setLineDash([5, 4]);
      UI.ctx.beginPath(); UI.ctx.moveTo(P(a0[0]), P(a0[1])); UI.ctx.lineTo(ax, ay); UI.ctx.stroke(); UI.ctx.setLineDash([]);
      var cr = UI.tile * 0.28; UI.ctx.strokeStyle = '#c0261f'; UI.ctx.lineWidth = 2;
      UI.ctx.beginPath(); UI.ctx.arc(ax, ay, cr * 0.7, 0, TAU); UI.ctx.moveTo(ax - cr, ay); UI.ctx.lineTo(ax + cr, ay); UI.ctx.moveTo(ax, ay - cr); UI.ctx.lineTo(ax, ay + cr); UI.ctx.stroke();
    });
    // the picked tower's range (the Sniper's whole map is no ring: its card says 'whole map')
    if (UI.sel && UI.sel.tower && UI.sel.tower.k !== 'sniper') { var rp = BP.towerPos(UI.sel.tower); ring(rp[0] - 0.5, rp[1] - 0.5, BP.runStats(UI.s, UI.sel.tower).range); }
    UI.stinksDrawn = 0;
    if (UI.s.stinks) UI.s.stinks.forEach(function (c3) {   // v1.149.0 Stink clouds: grey-green puffs that fade as they end
      UI.stinksDrawn++; var a3 = Math.min(1, c3.t / 0.8, (c3.T - c3.t) / 0.3 + 0.3), r3 = P(c3.r), ox = P(c3.x), oy = P(c3.y), dr = rm ? 0 : UI.T * 0.6;
      UI.ctx.globalAlpha = 0.2 * a3; UI.ctx.fillStyle = '#7e8a45'; UI.ctx.beginPath(); UI.ctx.arc(ox, oy, r3, 0, TAU); UI.ctx.fill();
      UI.ctx.globalAlpha = 0.32 * a3; for (var pf = 0; pf < 6; pf++) { var pa = pf / 6 * TAU + dr; UI.ctx.beginPath(); UI.ctx.arc(ox + Math.cos(pa) * r3 * 0.55, oy + Math.sin(pa) * r3 * 0.55, r3 * 0.3, 0, TAU); UI.ctx.fill(); }
      UI.ctx.globalAlpha = 0.6 * a3; UI.ctx.strokeStyle = '#5b6630'; UI.ctx.lineWidth = 1.5; UI.ctx.setLineDash([5, 4]); UI.ctx.beginPath(); UI.ctx.arc(ox, oy, r3, 0, TAU); UI.ctx.stroke(); UI.ctx.setLineDash([]); UI.ctx.globalAlpha = 1;
    });
    if (UI.s.clouds) UI.s.clouds.forEach(function (c2) {     // Pepper clouds: soft brown puffs and red flecks
      if (c2.ink) {                                     // an Ink Pool: a flat navy puddle that fades
        UI.ctx.globalAlpha = Math.min(1, c2.t / 0.6) * 0.28; UI.ctx.fillStyle = '#1f2d5a';
        UI.ctx.beginPath(); UI.ctx.ellipse(P(c2.x), P(c2.y), P(c2.r) * 0.8, P(c2.r) * 0.6, 0, 0, TAU); UI.ctx.fill(); UI.ctx.globalAlpha = 1; return;
      }
      drawCloud(UI.ctx, P(c2.x), P(c2.y), P(c2.r), Math.min(1, c2.t / 0.6), rm ? 0 : (c2.life - c2.t) * 0.2, rm);
    });
    zones2(rm);   // v1.144.0 trees v2: puddles, crumbs, ink and oil on the road, splinters, Lamp Flashes, Aftershocks
    var budget = { burn: MAX_BURN };
    auraRings(); UI.auraIconsDrawn = 0; UI.eldersDrawn = 0;   // v1.130.0
    UI.s.bugs.forEach(function (b) { drawBug(b, budget); });
    envSquares(true);    // the front row of grass blades, over the bugs
    // A boss on the board: its name and health in a band at the top.
    var boss = UI.s.bugs.filter(function (b) { return BP.BUGS[b.t].boss; })[0];
    if (boss) {
      var bw = W - 16, f = Math.max(0, boss.hp / boss.max);
      UI.ctx.fillStyle = C.card; UI.ctx.globalAlpha = 0.9; UI.ctx.fillRect(0, 0, W, UI.tile * 0.62); UI.ctx.globalAlpha = 1;
      UI.ctx.fillStyle = C.fg; UI.ctx.font = '700 ' + Math.round(UI.tile * 0.27) + 'px ' + C.font; UI.ctx.textAlign = 'left'; UI.ctx.textBaseline = 'middle';
      UI.ctx.fillText((boss.elder ? 'Elder ' : '') + BP.BUGS[boss.t].name + (BP.auraKind(boss) ? ' \u00b7 ' + BP.AURAS[BP.auraKind(boss)].name : ''), 8, UI.tile * 0.2);
      UI.ctx.fillStyle = C.line; UI.ctx.fillRect(8, UI.tile * 0.38, bw, 6);
      UI.ctx.fillStyle = C.spot; UI.ctx.fillRect(8, UI.tile * 0.38, bw * f, 6);
    }
    drawUfx();
  }
})();
