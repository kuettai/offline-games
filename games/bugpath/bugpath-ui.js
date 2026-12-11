// Bug Path UI: canvas drawing, a fixed-step requestAnimationFrame loop (1x or 2x), taps to build,
// upgrade and sell, pause (button, P, Esc, and on its own when the page is hidden or you Exit),
// maps that open in order, the best result per map, and the save between waves (og.bugpath.v1).
(function () {
  'use strict';
  var BP = window.BugPath, KEY = 'og.bugpath.v1', SET_KEY = 'og.bugpath.settings', DT = 0.05;
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('board'), ctx = cv.getContext('2d'), wrap = $('wrap');
  var panel = $('panel'), pnTitle = $('pn-title'), pnText = $('pn-text'), mapsEl = $('maps'), goBtn = $('go'), againBtn = $('again');
  var pauseBtn = $('pause'), startBtn = $('start'), startL = $('start-l'), speedBtn = $('speed'), sheetEl = $('sheet'), nextEl = $('next');
  var live = $('live'), toastEl = $('toast');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var LOCK_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

  var save = BP.blankSave(), s = null, sel = null, cursor = null;
  var mode = 'pick';        // pick | play | paused | over
  var speed = 1, tile = 44, acc = 0, last = 0, C = {}, compact = false;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mq && mq.matches); }

  var TIPS = {
    mite: 'Mites are fast.', beetle: 'Beetles have shells: Pins do nothing to them.', moth: 'Moths fly: only Pins and Lamps hit them.',
    shade: 'Shades hide: only a Lamp, or a Pin with Sharp Eye, sees them.', roach: 'Roaches split into 2 Ants.',
    grub: 'Grubs split into a Roach.', nurse: 'Nurse Ants heal bugs near them.', snail: 'Snails are tough, and a Beetle crawls out.',
    queen: 'Boss: the Queen Ant. She drops 6 Ants.', stag: 'Boss: the Stag Beetle. A shell, so no Pins.',
    mother: 'Boss: the Moth Mother. She flies: Pins and Lamps.', hive: 'Final boss: the Hive Queen. She heals.'
  };
  var UP_HINT = { pin: ['faster', 'hit 2, sees hidden'], ink: ['bigger blot', 'hit 6'], glue: ['3 bugs, 65%', 'acid hurts'],
    lamp: ['more range', 'hit 2, jumps to 5'], stamp: ['hit 14', 'hits all near'] };

  // ---- save and settings
  function readSaved() { try { return BP.readSave(localStorage.getItem(KEY)); } catch (e) { return BP.blankSave(); } }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* storage full or blocked */ } }
  // Between waves only: a run in a wave keeps the save from before it.
  function saveRun() { if (s && !s.running && !s.over) { save.run = BP.snap(s); write(); } }
  try { speed = JSON.parse(localStorage.getItem(SET_KEY)).speed === 2 ? 2 : 1; } catch (e) { speed = 1; }
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify({ speed: speed })); } catch (e) { /* ignore */ } }

  function record(won) {
    if (!window.Stats || !s) return;
    Stats.record('bugpath', { result: won ? 'win' : 'loss', score: won ? s.lives : undefined, level: 'map' + s.map,
      extra: { waves: won ? s.waves : Math.max(0, s.wave - 1), kills: s.kills } });
  }

  // ---- layout: the tile size fits the board in the screen (at least 40 px a square)
  function fit() {
    compact = window.matchMedia('(max-height: 760px)').matches;
    var vw = document.documentElement.clientWidth - 16, top = wrap.getBoundingClientRect().top + window.scrollY;
    var below = compact ? $('ctl').offsetHeight + 10 : $('ctl').offsetHeight + 118 + 30;
    var t = Math.floor(Math.min(vw / BP.COLS - 0.6, (window.innerHeight - top - below - 4) / BP.ROWS, 60));
    tile = Math.max(40, t);
    var dpr = window.devicePixelRatio || 1, w = tile * BP.COLS, h = tile * BP.ROWS;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = (w + 4) + 'px'; cv.style.height = (h + 4) + 'px';   // border-box: 2 px frame each side
    wrap.style.width = (w + 4) + 'px'; wrap.style.height = (h + 4) + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ['ctl', 'sheet', 'next', 'howto'].forEach(function (id) { if (!compact) $(id).style.width = (w + 4) + 'px'; else $(id).style.width = ''; });
    draw();
  }
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    ['bg', 'fg', 'muted', 'card', 'card-2', 'line', 'pencil', 'spot', 'accent-soft', 'ok'].forEach(function (k) { C[k] = cs.getPropertyValue('--' + k).trim(); });
    C.font = getComputedStyle(document.body).fontFamily;
  }

  // ---- drawing
  function P(x) { return x * tile; }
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
    } else if (k === 'stamp') {  // a rubber stamp: knob, neck, red pad
      g.fillStyle = C.fg; g.beginPath(); g.arc(0, -z * 0.28, z * 0.13, 0, 7); g.fill();
      g.fillRect(-z * 0.06, -z * 0.18, z * 0.12, z * 0.2);
      g.fillRect(-z * 0.3, z * 0.02, z * 0.6, z * 0.14);
      g.fillStyle = C.spot; g.fillRect(-z * 0.34, z * 0.18, z * 0.68, z * 0.12);
    }
    g.restore();
    if (lvl) { g.fillStyle = C.pencil; for (var i = 0; i < lvl; i++) { g.beginPath(); g.arc(x - z * 0.3 + i * z * 0.16, y + z * 0.46, z * 0.055, 0, 7); g.fill(); } }
  }
  function legs(z, n) {
    for (var i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * z * 0.35, -z * n); ctx.lineTo(i * z * 0.35 + z * 0.08, z * n); ctx.stroke(); }
  }
  function antBody(z) {
    ctx.beginPath(); ctx.arc(-z * 0.42, 0, z * 0.24, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, z * 0.18, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(z * 0.36, 0, z * 0.2, 0, 7); ctx.fill();
  }
  function wings(z) {
    var f = reduced() ? 1 : 0.75 + 0.25 * Math.abs(Math.sin(s.time * 14));
    ctx.save(); ctx.fillStyle = C['accent-soft']; ctx.strokeStyle = C.fg;
    [-1, 1].forEach(function (sd) {
      ctx.beginPath(); ctx.ellipse(-z * 0.05, sd * z * 0.42 * f, z * 0.38, z * 0.3 * f, sd * 0.4, 0, 7); ctx.fill(); ctx.stroke();
    });
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, 0, z * 0.5, z * 0.14, 0, 0, 7); ctx.fill();
  }
  function hexPath(x, y, r) {
    ctx.beginPath();
    for (var i = 0; i < 6; i++) { var a = Math.PI / 3 * i + Math.PI / 6; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.closePath();
  }
  var SIZE = { mite: 0.24, beetle: 0.36, moth: 0.34, shade: 0.32, roach: 0.36, grub: 0.36, nurse: 0.34, snail: 0.4,
    queen: 0.6, stag: 0.62, mother: 0.62, hive: 0.7 };
  function drawBug(b) {
    var B = BP.BUGS[b.t], x = P(b.pos[0]), y = P(b.pos[1]), p = s.paths[b.path];
    var ahead = BP.posAt(p, Math.min(p.len, b.d + 0.05)), ang = Math.atan2(ahead[1] - b.pos[1], ahead[0] - b.pos[0]);
    var z = tile * (SIZE[b.t] || 0.32), k = b.t;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.strokeStyle = C.fg; ctx.fillStyle = C.fg; ctx.lineWidth = Math.max(1, z * 0.08); ctx.lineCap = 'round';
    if (k === 'shade') ctx.globalAlpha = 0.4;
    if (k === 'beetle' || k === 'stag') {       // shell: one oval with a seam
      legs(z, 0.5);
      ctx.beginPath(); ctx.ellipse(0, 0, z * 0.62, z * 0.42, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = C.card; ctx.beginPath(); ctx.moveTo(-z * 0.45, 0); ctx.lineTo(z * 0.4, 0); ctx.stroke();
      if (k === 'stag') {                          // mandibles
        ctx.strokeStyle = C.fg; ctx.lineWidth = Math.max(1.5, z * 0.1);
        [-1, 1].forEach(function (sd) { ctx.beginPath(); ctx.moveTo(z * 0.55, sd * z * 0.12); ctx.quadraticCurveTo(z * 0.95, sd * z * 0.4, z * 0.98, -sd * z * 0.02); ctx.stroke(); });
      }
    } else if (k === 'moth' || k === 'mother') {
      wings(z);
    } else if (k === 'roach') {                    // long oval, two feelers
      legs(z, 0.48);
      ctx.beginPath(); ctx.ellipse(0, 0, z * 0.66, z * 0.3, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(z * 0.6, -z * 0.08); ctx.lineTo(z * 1.0, -z * 0.4); ctx.moveTo(z * 0.6, z * 0.08); ctx.lineTo(z * 1.0, z * 0.4); ctx.stroke();
    } else if (k === 'grub') {                     // pale and segmented
      ctx.fillStyle = C.card; ctx.lineWidth = Math.max(1, z * 0.07);
      for (var i = 3; i >= 0; i--) { ctx.beginPath(); ctx.arc(-z * 0.5 + i * z * 0.34, 0, z * (0.2 + i * 0.03), 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = C.fg; ctx.beginPath(); ctx.arc(z * 0.62, 0, z * 0.09, 0, 7); ctx.fill();
    } else if (k === 'snail') {                    // a spiral shell on a foot
      ctx.beginPath(); ctx.ellipse(z * 0.1, z * 0.18, z * 0.75, z * 0.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = C.card; ctx.beginPath(); ctx.arc(-z * 0.08, -z * 0.08, z * 0.46, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      for (var a = 0; a < 12; a += 0.3) { var rr = z * 0.4 * (1 - a / 13); ctx[a ? 'lineTo' : 'moveTo'](-z * 0.08 + Math.cos(a) * rr, -z * 0.08 + Math.sin(a) * rr); }
      ctx.stroke();
    } else if (k === 'hive') {                     // a big comb
      ctx.fillStyle = C['card-2']; ctx.lineWidth = Math.max(1.5, z * 0.06);
      hexPath(0, 0, z * 0.78); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 1;
      [[0, 0], [z * 0.36, 0], [-z * 0.36, 0], [z * 0.18, z * 0.32], [-z * 0.18, z * 0.32], [z * 0.18, -z * 0.32], [-z * 0.18, -z * 0.32]].forEach(function (q) { hexPath(q[0], q[1], z * 0.17); ctx.stroke(); });
    } else {                                       // ant-like: three body parts
      legs(z, 0.5);
      antBody(z);
      if (k === 'nurse') { ctx.fillStyle = C.spot; ctx.fillRect(-z * 0.1, -z * 0.04, z * 0.2, z * 0.08); ctx.fillRect(-z * 0.04, -z * 0.1, z * 0.08, z * 0.2); }
    }
    ctx.restore();
    if (B.boss) { ctx.fillStyle = C.spot; for (var c = -1; c <= 1; c++) { ctx.beginPath(); ctx.arc(x + c * z * 0.25, y - z * 0.78, z * 0.08, 0, 7); ctx.fill(); } }
    if (B.heal) { ctx.strokeStyle = C.ok; ctx.globalAlpha = 0.35; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, P(1.2), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    if (b.slowT > 0) { ctx.strokeStyle = C.pencil; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(x, y, z * 0.8, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (b.hp < b.max && !B.boss) {
      var w = Math.max(tile * 0.5, z * 1.2), f = Math.max(0, b.hp / b.max);
      ctx.fillStyle = C.line; ctx.fillRect(x - w / 2, y - z * 0.85 - 4, w, 3);
      ctx.fillStyle = C.spot; ctx.fillRect(x - w / 2, y - z * 0.85 - 4, w * f, 3);
    }
  }
  function ring(c, r, range) {
    ctx.strokeStyle = C.pencil; ctx.lineWidth = 1.5; ctx.fillStyle = C.pencil; ctx.globalAlpha = 0.08;
    ctx.beginPath(); ctx.arc(P(c + 0.5), P(r + 0.5), P(range), 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
  }
  function clampIn(v, n) { return Math.max(0.5, Math.min(n - 0.5, v)); }
  function drawFx(f) {
    var rm = reduced();
    if (f.k === 'point') { ctx.strokeStyle = C.pencil; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(P(f.fx), P(f.fy)); ctx.lineTo(P(f.x), P(f.y)); ctx.stroke(); }
    else if (f.k === 'blast') { ctx.fillStyle = C.fg; ctx.globalAlpha = (rm ? 0.5 : Math.min(1, f.t * 2)) * 0.35; ctx.beginPath(); ctx.arc(P(f.x), P(f.y), P(f.r), 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    else if (f.k === 'crush') {
      ctx.strokeStyle = C.spot; ctx.lineWidth = 2.5;
      if (f.r) { ctx.beginPath(); ctx.arc(P(f.x), P(f.y), P(f.r) * (rm ? 1 : 1 - f.t), 0, 7); ctx.stroke(); }
      else { var q = tile * 0.3; ctx.strokeRect(P(f.x) - q, P(f.y) - q, q * 2, q * 2); }
    }
    else if (f.k === 'spark') {
      ctx.strokeStyle = C.pencil; ctx.lineWidth = 2; ctx.beginPath();
      f.pts.forEach(function (pt, i) {
        if (!i) { ctx.moveTo(P(pt[0]), P(pt[1])); return; }
        var a = f.pts[i - 1], mx = (a[0] + pt[0]) / 2, my = (a[1] + pt[1]) / 2;
        ctx.lineTo(P(mx) + tile * 0.12, P(my) - tile * 0.12); ctx.lineTo(P(pt[0]), P(pt[1]));
      });
      ctx.stroke();
    }
    else if (f.k === 'glue') { ctx.strokeStyle = C.pencil; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P(f.x), P(f.y), tile * (rm ? 0.3 : 0.5 - f.t * 0.5), 0, 7); ctx.stroke(); }
    else if (f.k === 'clink') {
      ctx.strokeStyle = C.muted; ctx.lineWidth = 1.5; var cx = P(f.x), cy = P(f.y) - tile * 0.3, h = tile * 0.1;
      ctx.beginPath(); ctx.moveTo(cx - h, cy - h); ctx.lineTo(cx + h, cy + h); ctx.moveTo(cx + h, cy - h); ctx.lineTo(cx - h, cy + h); ctx.stroke();
    }
    else if (f.k === 'pop') {
      ctx.fillStyle = C.spot;
      for (var i = 0; i < 5; i++) { var an = i * 1.26, rr = tile * (rm ? 0.25 : 0.45 - f.t) * (f.boss ? 2 : 1); ctx.fillRect(P(f.x) + Math.cos(an) * rr, P(f.y) + Math.sin(an) * rr, 3, 3); }
    }
  }
  function draw() {
    if (!s) return;
    var W = P(BP.COLS), H = P(BP.ROWS);
    ctx.fillStyle = C.card; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.line;                       // faint dot grid, like squared paper
    for (var c = 1; c < BP.COLS; c++) for (var r = 1; r < BP.ROWS; r++) ctx.fillRect(P(c) - 1, P(r) - 1, 2, 2);
    ctx.fillStyle = C['card-2'];
    for (var k in s.pathTiles) { var a = k.split(','); ctx.fillRect(P(+a[0]), P(+a[1]), tile, tile); }
    var bit = s.fx.some(function (f) { return f.k === 'bite'; });
    s.paths.forEach(function (p) {
      ctx.strokeStyle = C.muted; ctx.lineWidth = 1.5; ctx.setLineDash([4, 6]); ctx.beginPath();
      p.seg.forEach(function (sg, i) { if (!i) ctx.moveTo(P(sg.a[0]), P(sg.a[1])); ctx.lineTo(P(sg.b[0]), P(sg.b[1])); });
      ctx.stroke(); ctx.setLineDash([]);
      var st = p.seg[0].a, en = p.seg[p.seg.length - 1].b;
      ctx.fillStyle = C.fg; ctx.font = '700 ' + Math.round(tile * 0.28) + 'px ' + C.font;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('IN', P(clampIn(st[0], BP.COLS)), P(clampIn(st[1], BP.ROWS)));
      var ex = P(clampIn(en[0], BP.COLS)), ey = P(clampIn(en[1], BP.ROWS)), q = tile * 0.3;
      ctx.fillStyle = C.spot;                     // the store: a small red house
      ctx.beginPath(); ctx.moveTo(ex - q, ey + q * 0.85); ctx.lineTo(ex - q, ey - q * 0.15); ctx.lineTo(ex, ey - q); ctx.lineTo(ex + q, ey - q * 0.15); ctx.lineTo(ex + q, ey + q * 0.85); ctx.closePath(); ctx.fill();
      if (bit) { ctx.strokeStyle = C.spot; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ex, ey, tile * 0.55, 0, 7); ctx.stroke(); }
    });
    if (sel && sel.tile) {
      ctx.strokeStyle = C.pencil; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
      ctx.strokeRect(P(sel.c) + 2, P(sel.r) + 2, tile - 4, tile - 4); ctx.setLineDash([]);
    }
    if (cursor && document.activeElement === cv && !(sel && sel.c === cursor.c && sel.r === cursor.r)) {
      ctx.strokeStyle = C.fg; ctx.lineWidth = 2; ctx.strokeRect(P(cursor.c) + 1, P(cursor.r) + 1, tile - 2, tile - 2);
    }
    s.towers.forEach(function (t) {
      var on = sel && sel.tower === t;
      ctx.fillStyle = C.card; ctx.strokeStyle = C.fg; ctx.lineWidth = on ? 3 : 1;
      ctx.fillRect(P(t.c) + 3, P(t.r) + 3, tile - 6, tile - 6); ctx.strokeRect(P(t.c) + 3.5, P(t.r) + 3.5, tile - 7, tile - 7);
      var dy = t.fire > 0 && t.k === 'stamp' && !reduced() ? tile * 0.05 : 0;
      drawTower(ctx, t.k, P(t.c + 0.5), P(t.r + 0.5) - tile * 0.04 + dy, tile * 0.8, t.lvl);
    });
    if (sel && sel.tower) ring(sel.tower.c, sel.tower.r, BP.stats(sel.tower).range);
    s.bugs.forEach(drawBug);
    s.fx.forEach(drawFx);
    // A boss on the board: its name and health in a band at the top.
    var boss = s.bugs.filter(function (b) { return BP.BUGS[b.t].boss; })[0];
    if (boss) {
      var bw = W - 16, f = Math.max(0, boss.hp / boss.max);
      ctx.fillStyle = C.card; ctx.globalAlpha = 0.9; ctx.fillRect(0, 0, W, tile * 0.62); ctx.globalAlpha = 1;
      ctx.fillStyle = C.fg; ctx.font = '700 ' + Math.round(tile * 0.27) + 'px ' + C.font; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(BP.BUGS[boss.t].name, 8, tile * 0.2);
      ctx.fillStyle = C.line; ctx.fillRect(8, tile * 0.38, bw, 6);
      ctx.fillStyle = C.spot; ctx.fillRect(8, tile * 0.38, bw * f, 6);
    }
  }

  // ---- the sheet under the board: what you tapped
  function statLine(st) {
    var a = ['Range ' + st.range];
    if (st.kind === 'glue') a.push('slows ' + Math.round(st.slow * 100) + '%', st.multi + ' bugs', st.acid ? 'acid ' + st.acid + '/s' : 'no damage');
    else a.push('hit ' + st.dmg + (st.splash ? ' to all near' : st.chain ? ', jumps to ' + st.chain : ''), 'every ' + st.rate + ' s');
    if (st.air) a.push('hits flyers'); else a.push('not flyers');
    if (st.see) a.push('sees hidden');
    if (st.kind === 'point') a.push('shells block it');
    return a.join(' · ');
  }
  function say(t) { sheetEl.innerHTML = t ? '<p class="say">' + t + '</p>' : ''; }
  function sheet() {
    sheetEl.classList.toggle('top', !!(compact && sel && sel.r != null && sel.r >= 5));
    if (mode !== 'play') { say(''); return; }
    if (!sel) { say(compact ? '' : 'Tap an empty square to build. Tap a tower to upgrade or sell it.'); return; }
    if (sel.path) { say('Bugs walk here. Build on the white squares.'); return; }
    if (sel.tile) {
      sheetEl.innerHTML = '<div class="picks">' + BP.ORDER.map(function (k) {
        var T = BP.TOWERS[k];
        return '<button class="btn pick" type="button" data-k="' + k + '"' + (s.gold < T.cost ? ' disabled' : '') +
          ' aria-label="Build ' + T.name + ', ' + T.cost + ' gold"><canvas width="60" height="60" data-icon="' + k + '"></canvas><span class="nm">' + T.name + '</span><span class="cost">' + T.cost + '</span></button>';
      }).join('') + '</div>';
      sheetEl.querySelectorAll('canvas[data-icon]').forEach(function (c) { var g = c.getContext('2d'); g.scale(2, 2); drawTower(g, c.dataset.icon, 15, 15, 28, 0); });
      sheetEl.querySelectorAll('.pick').forEach(function (b) { b.onclick = function () { buy(b.dataset.k); }; });
      return;
    }
    var t = sel.tower, T = BP.TOWERS[t.k], up = T.ups[t.lvl], sv = BP.sellValue(t);
    sheetEl.innerHTML = '<div class="tinfo"><h3>' + T.name + (t.lvl ? ' · ' + T.ups[t.lvl - 1].name : '') + ' <small>level ' + (t.lvl + 1) + ' of 3</small></h3>' +
      '<p class="stat">' + statLine(BP.stats(t)) + '</p>' +
      (up ? '<button class="btn primary" id="up" type="button"' + (s.gold < up.cost ? ' disabled' : '') + ' aria-label="Upgrade to ' + up.name + ', ' + up.cost + ' gold: ' + UP_HINT[t.k][t.lvl] + '">' + up.name + '<small>' + up.cost + ' gold · ' + UP_HINT[t.k][t.lvl] + '</small></button>'
          : '<button class="btn" type="button" disabled>Fully upgraded<small>&nbsp;</small></button>') +
      '<button class="btn" id="sell" type="button" aria-label="Sell for ' + sv + ' gold">Sell<small>+' + sv + ' gold' + (t.fresh ? ', all back' : '') + '</small></button></div>';
    if ($('up')) $('up').onclick = function () { if (BP.upgrade(s, t)) { tell(T.ups[t.lvl - 1].name + '.'); saveRun(); refresh(); } };
    $('sell').onclick = function () { var v = BP.sell(s, t); sel = null; tell('Sold for ' + v + ' gold.'); saveRun(); refresh(); };
  }
  function buy(k) {
    if (!sel || !sel.tile || mode !== 'play') return;
    var t = BP.build(s, k, sel.c, sel.r);
    if (t) { sel = { tower: t, r: t.r }; tell(BP.TOWERS[k].name + ' built.'); saveRun(); }
    refresh();
  }
  function nextNote() {
    if (!s || s.running || s.over || mode !== 'play') return '';
    var w = s.wave + 1, ks = BP.newKinds(s.map, w), boss = BP.bossOf(s.map, w);
    var parts = BP.MAPS[s.map].waves[w - 1].map(function (g) { return g[1] + ' ' + BP.BUGS[g[0]].name + (g[1] > 1 && !BP.BUGS[g[0]].boss ? 's' : ''); });
    var tips = ks.map(function (k) { return TIPS[k]; }).filter(Boolean);
    if (boss && ks.indexOf(boss) < 0) tips.push(TIPS[boss]);
    return '<b>Wave ' + w + ':</b> ' + parts.join(', ') + '.' + (tips.length ? ' ' + tips.join(' ') : '');
  }

  // ---- HUD and flow
  var shownGold = -1;
  function hud() {
    $('lives').textContent = s ? s.lives : BP.LIVES;
    $('gold').textContent = s ? s.gold : BP.GOLD;
    $('wave').textContent = s ? s.wave + '/' + s.waves : '0/20';
    $('lives-box').classList.toggle('low', !!s && s.lives <= 5);
  }
  function refresh() {
    hud();
    var can = mode === 'play' && s && !s.running && !s.over;
    startBtn.disabled = !can;
    startL.textContent = s && s.over ? (s.won ? 'Map held' : 'Map lost') : s && s.running ? 'Wave ' + s.wave + ' coming' : 'Start wave ' + (s ? Math.min(s.wave + 1, s.waves) : 1);
    speedBtn.setAttribute('aria-pressed', speed === 2 ? 'true' : 'false');
    nextEl.innerHTML = nextNote();
    nextEl.hidden = compact;
    shownGold = s ? s.gold : -1;
    sheet();
    draw();
  }
  function tell(t) { live.textContent = t; }
  function toast(t) {
    toastEl.textContent = t; clearTimeout(toast.h);
    toast.h = setTimeout(function () { toastEl.textContent = ''; }, 2200);
  }

  function mapList() {
    mapsEl.innerHTML = BP.MAP_IDS.map(function (m) {
      var M = BP.MAPS[m], b = save.best[m], open = BP.unlocked(save, m);
      var note = !open ? 'Win ' + BP.MAPS[m - 1].name + ' to open' : b && b.won ? 'Won · best ' + b.lives + ' lives' : b ? 'Best: ' + b.wave + ' of 20 waves' : M.about;
      return '<button class="btn mapb' + (b && b.won ? ' won' : '') + '" type="button" data-map="' + m + '"' + (open ? '' : ' disabled') +
        ' aria-label="Map ' + m + ', ' + M.name + '. ' + note + '"><span class="n">' + (open ? m : LOCK_ICON) + '</span><b>' + M.name + '</b><small>' + note + '</small></button>';
    }).join('');
    mapsEl.querySelectorAll('.mapb').forEach(function (b) { b.onclick = function () { begin(+b.dataset.map); }; });
  }
  function setMode(m, opts) {
    opts = opts || {};
    mode = m;
    var paused = m === 'paused';
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = m === 'pick' || m === 'over';
    panel.hidden = m === 'play';
    goBtn.hidden = !paused; againBtn.hidden = !(paused || m === 'over');
    mapsEl.innerHTML = '';
    if (m === 'pick') {
      pnTitle.textContent = 'Bug Path';
      pnText.textContent = 'Bugs walk the grey path to your store. Build towers beside it. Pick a map.';
      mapList();
      if (hasRun()) { goBtn.hidden = false; goBtn.textContent = 'Back to ' + BP.MAPS[s.map].name; }
    } else if (paused) {
      pnTitle.textContent = 'Paused';
      pnText.textContent = BP.MAPS[s.map].name + ' · wave ' + s.wave + ' of ' + s.waves + ' · ' + s.lives + ' lives · ' + s.gold + ' gold';
      goBtn.textContent = 'Resume'; againBtn.textContent = 'Maps';
    } else if (m === 'over') {
      pnTitle.textContent = s.won ? 'Map held' : 'The bugs got in';
      var nx = BP.MAPS[s.map + 1];
      pnText.textContent = s.won ? 'All ' + s.waves + ' waves held with ' + s.lives + ' lives left.' + (opts.opened && nx ? ' ' + nx.name + ' is open.' : '')
        : 'You held ' + Math.max(0, s.wave - 1) + ' of ' + s.waves + ' waves on ' + BP.MAPS[s.map].name + '.';
      againBtn.textContent = 'Maps';
      goBtn.hidden = false;
      goBtn.textContent = s.won ? (nx ? 'Play ' + nx.name : 'Play again') : 'Try again';
    }
    if (m !== 'play') { sel = null; live.textContent = pnTitle.textContent + '. ' + pnText.textContent; }
    refresh();
    if (m === 'pick') { var f = mapsEl.querySelector('.mapb:not([disabled])'); if (f && !opts.noFocus) f.focus({ preventScroll: true }); }
    else if (m !== 'play' && !opts.noFocus) goBtn.focus({ preventScroll: true });
  }
  function hasRun() { return !!(s && !s.over && save.run); }
  // Leaving a run that was under way: its best still counts, and Stats gets a loss.
  function abandon() {
    if (s && !s.over && s.wave > 0) { BP.noteBest(save, s); record(false); }
    save.run = null; write();
  }
  function begin(m) {
    if (!BP.unlocked(save, m)) return;
    abandon();
    s = BP.newGame(m); sel = null; cursor = null; acc = 0;
    saveRun();
    setMode('play');
    toast(BP.MAPS[m].name + '. Tap a square by the path to build.');
  }
  function start() {
    if (mode !== 'play' || !BP.startWave(s)) return;
    sel = sel && sel.tower ? sel : null;
    var boss = BP.bossOf(s.map, s.wave);
    tell('Wave ' + s.wave + ' started.' + (boss ? ' ' + BP.BUGS[boss].name + ' is coming.' : ''));
    if (boss) toast(BP.BUGS[boss].name + ' is coming!');
    refresh();
  }
  function pause() { if (mode === 'play') { setMode('paused'); saveRun(); } }
  function resume() { if (mode === 'paused') { last = 0; setMode('play'); } }
  function waveDone(w) {
    if (s.won) {
      var had = BP.unlocked(save, s.map + 1);
      BP.noteBest(save, s); record(true);
      save.run = null; write();
      setMode('over', { opened: !had && BP.unlocked(save, s.map + 1) });
      if (window.FX) FX.confetti(70);
    } else if (s.over) {
      BP.noteBest(save, s); record(false);
      save.run = null; write();
      setMode('over');
    } else {
      saveRun();
      toast('Wave ' + w + ' held: +' + BP.waveBonus(w) + ' gold');
      tell('Wave ' + w + ' held. ' + s.lives + ' lives, ' + s.gold + ' gold.');
      refresh();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    if (mode !== 'play' || !s) return;
    var wasRun = s.running, w = s.wave, lives = s.lives;
    acc += dt * speed;
    var n = 0;
    while (acc >= DT && n < 8) { BP.step(s, DT); acc -= DT; n++; }
    if (n === 8) acc = 0;
    if (s.lives < lives && window.FX) FX.flash($('lives-box'), C.spot);
    if (wasRun && !s.running) { waveDone(w); return; }
    if (s.gold !== shownGold) {         // gold came in: only the numbers and the buy buttons change
      shownGold = s.gold; hud();
      sheetEl.querySelectorAll('.pick').forEach(function (b) { b.disabled = s.gold < BP.TOWERS[b.dataset.k].cost; });
      var up = $('up'); if (up && sel && sel.tower) up.disabled = s.gold < (BP.upCost(sel.tower) || Infinity);
    } else if (s.running) hud();
    draw();
  }

  // ---- input
  function pick(c, r) {
    if (mode !== 'play' || c < 0 || r < 0 || c >= BP.COLS || r >= BP.ROWS) return;
    var t = BP.towerAt(s, c, r);
    if (t) sel = sel && sel.tower === t ? null : { tower: t, r: r };
    else if (s.pathTiles[c + ',' + r]) sel = sel && sel.path ? null : { path: 1, r: r };
    else sel = sel && sel.tile && sel.c === c && sel.r === r ? null : { tile: 1, c: c, r: r };
    refresh();
  }
  cv.addEventListener('click', function (e) {
    var b = cv.getBoundingClientRect();
    cursor = null;
    pick(Math.floor((e.clientX - b.left - 2) / tile), Math.floor((e.clientY - b.top - 2) / tile));
  });
  cv.addEventListener('keydown', function (e) {
    var d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (d && mode === 'play') {
      e.preventDefault();
      cursor = cursor || { c: 3, r: 5 };
      cursor = { c: Math.max(0, Math.min(BP.COLS - 1, cursor.c + d[0])), r: Math.max(0, Math.min(BP.ROWS - 1, cursor.r + d[1])) };
      draw();
    } else if (e.key === 'Enter' && cursor) { e.preventDefault(); pick(cursor.c, cursor.r); }
  });
  cv.addEventListener('blur', draw);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (k === 'p' || k === 'P' || k === 'Escape') {
      if (mode === 'play') { e.preventDefault(); pause(); } else if (mode === 'paused') { e.preventDefault(); resume(); }
      return;
    }
    if (k === '2') { toggleSpeed(); return; }
    if (e.target.closest && e.target.closest('button, a, summary, input, select')) return;
    if (k === ' ' && mode === 'play') { e.preventDefault(); start(); }
  });
  function toggleSpeed() { speed = speed === 1 ? 2 : 1; saveSet(); refresh(); tell(speed === 2 ? 'Double speed.' : 'Normal speed.'); }
  startBtn.addEventListener('click', start);
  speedBtn.addEventListener('click', toggleSpeed);
  pauseBtn.addEventListener('click', function () { if (mode === 'play') pause(); else resume(); });
  goBtn.addEventListener('click', function () {
    if (mode === 'paused' || (mode === 'pick' && hasRun())) { last = 0; setMode('play'); }
    else if (mode === 'over') begin(s.won && BP.MAPS[s.map + 1] ? s.map + 1 : s.map);
  });
  // Maps shows the list; the run you were in stays until you pick a map.
  againBtn.addEventListener('click', function () { setMode('pick'); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') pause(); });
  window.addEventListener('pagehide', pause);
  document.addEventListener('og:exit', pause);
  window.addEventListener('themechange', function () { readColors(); refresh(); });   // js/theme.js
  window.addEventListener('resize', fit);

  // ---- start
  readColors();
  save = readSaved();
  if (save.run) { s = BP.restore(save.run); setMode('paused', { noFocus: true }); }
  else { s = BP.newGame(1); setMode('pick', { noFocus: true }); }
  fit();
  requestAnimationFrame(frame);
  // For tests: the state, the save and a few actions.
  window.BugPath.ui = {
    get s() { return s; }, get mode() { return mode; }, get sel() { return sel; }, get speed() { return speed; }, get tile() { return tile; },
    get save() { return save; }, begin: begin, pick: pick, start: start,
    step: function (n) { for (var i = 0; i < n && s && mode === 'play'; i++) { var was = s.running, w = s.wave; BP.step(s, DT); if (was && !s.running) { waveDone(w); break; } } refresh(); }
  };
})();
