// Bug Path UI, part 3 of 5: the board. Layout (the tile size fits the screen), colours, the tower icons, the world
// backgrounds (Desk, Garden, Kitchen, Attic: painted once into offscreen canvases), the dark layer, bugs, and draw().
//
// Board part 1 of 4 (ui/board*.js, in load order): layout, colours, the tower drawings, effect helpers.
(function () {
  'use strict';
  var priv = window.BugPathBoard = {};   // names shared between the board parts (CODE-STRUCTURE.md)
  var brd = priv.st = {};   // values more than one part reads and some part changes
  function draw() { return priv.draw.apply(this, arguments); }   // in a later part
  priv.NC = NC; priv.NR = NR; priv.P = P; priv.back = back; priv.clamp = clamp; priv.drawBase = drawBase;
  priv.drawTower = drawTower; priv.eo = eo; priv.fit = fit; priv.lerp = lerp; priv.readColors = readColors;
  priv.reduced = reduced; priv.rnd = rnd;
  var UI = window.BugPathUI = window.BugPathUI || {};
  var wrap = UI.wrap, cv = UI.cv, C = UI.C, flap = UI.flap, prog = UI.prog, hiddenAlpha = UI.hiddenAlpha, puffs = UI.puffs, glueStrings = UI.glueStrings, CHAR = UI.CHAR, shellCracks = UI.shellCracks, frostShell = UI.frostShell, burn = UI.burn, burnTick = UI.burnTick, harvest = UI.harvest, shk = UI.shk, lamps = UI.lamps, drawUfx = UI.drawUfx;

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


  priv.$ = $; priv.BP = BP; priv.C = C; priv.CHAR = CHAR; priv.MAX_BURN = MAX_BURN; priv.TAU = TAU; priv.UI = UI;
  priv.burn = burn; priv.burnTick = burnTick; priv.cv = cv; priv.drawUfx = drawUfx; priv.flap = flap;
  priv.frostShell = frostShell; priv.glueStrings = glueStrings; priv.harvest = harvest;
  priv.hiddenAlpha = hiddenAlpha; priv.lamps = lamps; priv.prog = prog; priv.puffs = puffs;
  priv.shellCracks = shellCracks; priv.shk = shk;
})();
