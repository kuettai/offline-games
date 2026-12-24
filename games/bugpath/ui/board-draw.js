// Bug Path UI, board part 4 of 4: places, soldiers, the page background, ambient bits and draw().
(function () {
  'use strict';
  var priv = window.BugPathBoard;   // names shared between the board parts (CODE-STRUCTURE.md)
  var brd = priv.st;
  var $ = priv.$, BP = priv.BP, C = priv.C, DESK = priv.DESK, MAX_BURN = priv.MAX_BURN, NC = priv.NC, NR = priv.NR,
      P = priv.P, TAU = priv.TAU, TBOSS = priv.TBOSS, TUN = priv.TUN, UI = priv.UI, auraRings = priv.auraRings,
      back = priv.back, background = priv.background, clamp = priv.clamp, cv = priv.cv, darkLayer = priv.darkLayer,
      doorMarks = priv.doorMarks, drawBase = priv.drawBase, drawBug = priv.drawBug, drawCloud = priv.drawCloud,
      drawTower = priv.drawTower, drawUfx = priv.drawUfx, ends = priv.ends, envSquares = priv.envSquares,
      fit = priv.fit, forkArrows = priv.forkArrows, harvest = priv.harvest, lamps = priv.lamps,
      rainNow = priv.rainNow, readColors = priv.readColors, reduced = priv.reduced, ring = priv.ring, rnd = priv.rnd,
      shk = priv.shk, shutCover = priv.shutCover, tagBox = priv.tagBox, zones2 = priv.zones2;
  priv.clampIn = clampIn; priv.draw = draw; priv.drawPlace = drawPlace;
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
    if (UI.s.dark) { UI.ctx.drawImage(darkLayer(W, H), 0, 0, W, H); UI.ctx.drawImage(brd.topc, 0, 0, W, H); }   // planks, dark, then the road over it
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
  UI.fit = fit; UI.readColors = readColors; UI.drawTower = drawTower; UI.drawBug = drawBug; UI.draw = draw;
})();
