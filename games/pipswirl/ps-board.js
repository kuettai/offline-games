// Pip Swirl fight screen: the scene (foes, dials, HP, hits), the team cards, the board and the drag.
// The drag: press an orb, drag it (8 ways, or 4 in the Straight Maze), every orb it enters swaps with it. Timer 5 s
// starts at the first swap; Calm and Tap path count steps (20). Keyboard: arrows, Space/Enter, Q E Z C, Backspace, Escape.
// After the drag the engine (pipswirl.js) settles the turn and returns a log; the show plays it back in steps.
// Motion only with motion allowed and the Effects switch on; else each step shows at once, 0.25 s apart.
// window.PSFight: start(st, opts), stop(), state(), redraw(); test hooks drag(path), settle().
(function () {
  'use strict';
  var PS = window.PipSwirl, A = window.PSArt, FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  function motion() { return !(mq && mq.matches) && (!FX || FX.on()); }
  function now() { return performance.now(); }
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var sceneC = $('scenec'), boardC = $('boardc'), sg = sceneC.getContext('2d'), bg = boardC.getContext('2d');
  var foesEl = $('foes'), teamEl = $('team'), live = $('live'), gridEl = $('grid');
  var F = null; // { st, q, opts, mode, drag, busy, cur, D, fx, raf }
  var G = { sw: 0, sh: 0, cell: 0, bw: 0, bh: 0 };
  var NAMES = PS.NAME;
  function heroName(id) { return PS.HEROES[id].name; }
  function foeName(f) { return PS.FOES[f.id].name; }
  function say(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); if (F && F.opts.onSay) F.opts.onSay(t); }
  function rc(i) { var w = F.st.b.w; return 'Row ' + ((i / w | 0) + 1) + ', column ' + (i % w + 1); }
  function kindWord(k, hid, gm) { return hid === 1 ? 'hidden' : k == null ? 'empty' : (NAMES[k] || k) + (hid === 2 ? ' with a burr' : '') + (gm ? ', Gleam' : ''); }

  // ---- sizes ----
  function layout() {
    if (!F) return;
    var b = F.st.b, land = window.matchMedia && matchMedia('(orientation: landscape) and (max-height: 500px)').matches;
    var hdr = document.querySelector('.bar'), top = hdr && hdr.getClientRects().length ? hdr.getBoundingClientRect().bottom + window.scrollY : 0;
    var sec = $('v-fight'), H = window.innerHeight;
    sec.style.height = Math.max(300, H - top - 4) + 'px';
    var cell;
    if (land) {
      cell = Math.floor((H - top - 12 - ($('modebar').offsetHeight || 34)) / b.h);
      cell = Math.min(cell, Math.floor(window.innerWidth * 0.5 / b.w));
    } else {
      var other = ($('team').hidden ? 0 : $('team').offsetHeight || 40) + ($('hpbar').hidden ? 0 : 14) + ($('phase').parentNode.offsetHeight || 30) + ($('modebar').offsetHeight || 34) + 5 * 5 + 6;
      var availH = H - top - 4 - other - 100;
      cell = Math.floor(Math.min((sec.clientWidth || 300) / b.w, availH / b.h));
    }
    cell = Math.max(30, cell);
    G.cell = cell; G.bw = cell * b.w; G.bh = cell * b.h;
    boardC.width = G.bw * dpr; boardC.height = G.bh * dpr; boardC.style.width = G.bw + 'px'; boardC.style.height = G.bh + 'px';
    bg.setTransform(dpr, 0, 0, dpr, 0, 0);
    var sc = $('scene'); G.sw = sc.clientWidth || 300; G.sh = sc.clientHeight || 150;
    sceneC.width = G.sw * dpr; sceneC.height = G.sh * dpr; sceneC.style.width = G.sw + 'px'; sceneC.style.height = G.sh + 'px';
    sg.setTransform(dpr, 0, 0, dpr, 0, 0);
    placeFoes(); draw();
  }
  function foePos(i, n) {
    var w = G.sw, h = G.sh, r = Math.max(16, Math.min(h * 0.27, w / (n * 2.7)));
    return { x: w * (i + 0.5) / n, y: h * 0.58, r: r };
  }

  // ---- display state (what is on screen; the engine state moves ahead during a show) ----
  function snap() {
    var st = F.st;
    F.D = { c: st.b.c.slice(), f: st.b.f.slice(), g: PS.gl(st.b).slice(), foes: st.foes.map(function (f) { return { id: f.id, k: f.k, hp: f.hp, max: f.max, d: f.d, boss: f.boss, a: 1, enter: 0 }; }),
      hp: st.hp, hpMax: st.hpMax, trail: st.hp, combo: 0, pop: {}, fall: {}, ghost: {} };
  }
  function syncFoes() { F.D.foes = F.st.foes.map(function (f) { return { id: f.id, k: f.k, hp: f.hp, max: f.max, d: f.d, boss: f.boss, a: 1, enter: 0 }; }); }

  // ---- effects (canvas-game-fx: one frame loop, sleeps when nothing moves) ----
  function fx(e) { e.t0 = now(); F.fx.push(e); wake(); }
  function wake() { if (F && !F.raf) F.raf = requestAnimationFrame(frame); }
  function frame() {
    if (!F) return;
    F.raf = 0;
    var t = now();
    F.fx = F.fx.filter(function (e) { return t - e.t0 < e.dur; });
    if (F.drag && F.drag.t0 && F.mode === 'timer') {
      var left = F.drag.lim.secs * 1000 - (t - F.drag.t0);
      $('tm-i').style.width = Math.max(0, 100 * left / (F.drag.lim.secs * 1000)) + '%';
      $('tm').classList.toggle('warn', left < 1000);
      if (left <= 0) { endDrag(); }
    }
    draw();
    var anim = F.fx.length || (F.drag && (F.drag.t0 && F.mode === 'timer')) || Object.keys(F.D.pop).length || Object.keys(F.D.fall).length || F.D.trail !== F.D.hp || (F.drag && F.drag.slide);
    if (anim) wake();
  }

  // ---- drawing ----
  function cellXY(i) { var w = F.st.b.w; return { x: (i % w + 0.5) * G.cell, y: ((i / w | 0) + 0.5) * G.cell }; }
  function draw() { if (!F || !G.cell) return; drawScene(); drawBoard(); }
  function drawScene() {
    var w = G.sw, h = G.sh, t = now(), D = F.D, P = F.st.place ? PS.place(F.st.place) : null;
    sg.save(); sg.clearRect(0, 0, w, h);
    var shake = 0; F.fx.forEach(function (e) { if (e.type === 'shake') shake = (1 - (t - e.t0) / e.dur) * 2 * Math.sin((t - e.t0) / 12); });
    sg.translate(shake, 0);
    A.backdrop(sg, w, h, motion() ? t / 1000 : 0, { boss: D.foes.some(function (f) { return f.boss; }) });
    var n = D.foes.length;
    if (!n && F.q) A.building(sg, w / 2, h * 0.88, Math.min(h * 0.55, 130), 'board'); // a quest with no foes: the Notice Board
    D.foes.forEach(function (f, i) {
      var p = foePos(i, n), o = { knock: 0, flash: 0, a: f.a };
      if (f.hp <= 0 && !f.dying) o.a = 0;
      F.fx.forEach(function (e) {
        var k = (t - e.t0) / e.dur;
        if (e.foe !== i) return;
        if (e.type === 'flash') { o.flash = Math.max(o.flash, 0.85 * (1 - k)); o.knock = 6 * Math.sin(Math.PI * k); }
        if (e.type === 'lunge') o.grow = 0.12 * Math.sin(Math.PI * k);
        if (e.type === 'die') o.a = Math.max(0, 1 - k);
        if (e.type === 'enter') { o.knock = (1 - k) * 60; o.a = k; }
      });
      if (o.a <= 0.01) return;
      A.foe(sg, p.x, p.y, p.r, f.id, o);
      // HP bar above, element chip, dial on the left
      var bw2 = Math.min(p.r * 2.1, w / n - 16), bx = p.x - bw2 / 2 + 8, by = p.y - p.r * 1.55;
      sg.globalAlpha = o.a;
      // a taller bar with the HP left written on it, so you can see how close the foe is
      sg.fillStyle = 'rgba(0,0,0,.18)'; A.roundRect(sg, bx, by - 3, bw2, 12, 6); sg.fill();
      sg.fillStyle = A.COL[f.k]; A.roundRect(sg, bx, by - 3, Math.max(0, bw2 * f.hp / f.max), 12, 6); sg.fill();
      if (f.hp > 0) {
        sg.font = '700 10px system-ui, sans-serif'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
        sg.lineWidth = 3; sg.strokeStyle = '#fff'; sg.strokeText(String(Math.ceil(f.hp)), bx + bw2 / 2, by + 3.5);
        sg.fillStyle = '#111'; sg.fillText(String(Math.ceil(f.hp)), bx + bw2 / 2, by + 3.5);
      }
      A.orb(sg, bx - 9, by + 3, 8, f.k);
      var dsc = p.r < 26 ? 1 : 1.25, grow = 0;
      F.fx.forEach(function (e) { if (e.type === 'tick' && e.foe === i) grow = 0.25 * Math.sin(Math.PI * (t - e.t0) / e.dur); });
      A.dial(sg, p.x - p.r * 0.95, p.y - p.r * 0.75, Math.max(0, f.d), f.d <= 1, dsc * (1 + grow));
      var sf = F.st.foes[i], multi = F.st.foes.length > 1 && f.hp > 0;
      if (multi && F.st.aimSet && F.st.aim === i) { // tapped: a solid ring
        sg.save(); sg.strokeStyle = '#111'; sg.lineWidth = 2.5; sg.beginPath(); sg.ellipse(p.x, p.y + p.r * 0.95, p.r * 0.95, p.r * 0.22, 0, 0, 7); sg.stroke(); sg.restore();
      } else if (multi && !F.st.aimSet && F.auto === i) { // smart aim's last pick: a dashed ring and an Auto tag
        sg.save(); sg.setLineDash([5, 4]); sg.strokeStyle = '#111'; sg.lineWidth = 2; sg.beginPath(); sg.ellipse(p.x, p.y + p.r * 0.95, p.r * 0.95, p.r * 0.22, 0, 0, 7); sg.stroke(); sg.setLineDash([]);
        badge(p.x, Math.min(h - 9, p.y + p.r * 1.25), 'Auto', true); sg.restore();
      }
      if (sf && f.hp > 0 && sf.trick === 'bubble' && (sf.pops || 0) < PS.RULE.bubble) bubbleTag(p.x + p.r * 0.85, p.y - p.r * 0.75, PS.RULE.bubble - (sf.pops || 0));
      if (sf && f.hp > 0 && sf.trick === 'prism') badge(p.x, Math.min(h - 9, p.y + p.r * 1.25 + (multi && !F.st.aimSet && F.auto === i ? 17 : 0)), '3 kinds', true);
      if (F.danger && F.danger.indexOf(i) >= 0 && f.hp > 0) A.danger(sg, p.x - p.r * 0.95 + 12 * dsc + 9, p.y - p.r * 0.75, 15 * dsc);
      sg.globalAlpha = 1;
    });
    // flying orbs and numbers
    F.fx.forEach(function (e) {
      var k = Math.min(1, (t - e.t0) / e.dur);
      if (e.type === 'fly') {
        var x = e.x0 + (e.x1 - e.x0) * k, y = e.y0 + (e.y1 - e.y0) * k - Math.sin(Math.PI * k) * 30;
        A.orb(sg, x, y, 7, e.k);
      } else if (e.type === 'num') {
        var rise = e.still ? 0 : 26 * k, a = e.still ? 1 : (k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3);
        sg.save(); sg.globalAlpha = a; sg.font = '800 ' + (e.big ? 22 : 17) + 'px system-ui, sans-serif'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
        sg.lineWidth = 4; sg.strokeStyle = '#fff'; sg.strokeText(e.text, e.x, e.y - rise); sg.fillStyle = e.col || '#1d1a22'; sg.fillText(e.text, e.x, e.y - rise); sg.restore();
      } else if (e.type === 'spark') {
        e.parts.forEach(function (q) { sg.fillStyle = q.c; sg.globalAlpha = 1 - k; sg.beginPath(); sg.arc(q.x + q.vx * k, q.y + q.vy * k + 20 * k * k, 2.4, 0, 7); sg.fill(); });
        sg.globalAlpha = 1;
      }
    });
    sg.restore();
  }
  // a small white tag with text, centred at x, y
  function badge(x, y, t, centre) {
    sg.save(); sg.font = '700 10px system-ui, sans-serif'; var w = sg.measureText(t).width + 10; x = centre ? x - w / 2 : x;
    x = Math.max(2, Math.min(G.sw - w - 2, x));
    sg.fillStyle = '#fff'; sg.strokeStyle = '#1d1a22'; sg.lineWidth = 1.2; A.roundRect(sg, x, y - 7.5, w, 15, 7); sg.fill(); sg.stroke();
    sg.fillStyle = '#1d1a22'; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText(t, x + w / 2, y + 0.5); sg.restore();
  }
  // Foam Frog's bubble: a pale ring with the hits left
  function bubbleTag(x, y, n) {
    x = Math.min(G.sw - 12, x); sg.save(); sg.fillStyle = 'rgba(225,240,250,.95)'; sg.strokeStyle = '#24548a'; sg.lineWidth = 1.5; sg.beginPath(); sg.arc(x, y, 10, 0, 7); sg.fill(); sg.stroke();
    sg.fillStyle = '#1d1a22'; sg.font = '700 11px system-ui, sans-serif'; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText(String(n), x, y + 0.5); sg.restore();
  }
  function drawBoard() {
    var b = F.st.b, D = F.D, cell = G.cell, r = cell * 0.43, t = now(), dr = F.drag;
    bg.clearRect(0, 0, G.bw, G.bh);
    A.tray(bg, 0, 0, G.bw, G.bh, b.w, b.h);
    var c = dr ? dr.c : D.c, f = dr ? dr.f : D.f, gm = dr ? dr.g : D.g;
    for (var i = 0; i < c.length; i++) {
      if (dr && i === dr.at) continue;
      var p = cellXY(i), k = c[i], o = {};
      if (k == null) continue;
      if (k === '#') { A.hedge(bg, p.x, p.y, r); continue; }
      var pop = D.pop[i];
      if (pop) { var pk = (t - pop.t0) / pop.dur; if (pk >= 1) continue; o.glow = Math.min(1, pk * 3); o.scale = pk < 0.35 ? 1 + 0.25 * pk / 0.35 : 1.25 * (1 - (pk - 0.35) / 0.65); }
      var fl = D.fall[i];
      if (fl) { var fk = Math.min(1, (t - fl.t0) / fl.dur), ease = fk * fk; p = { x: p.x, y: p.y - fl.dy * cell * (1 - ease) + (fk > 0.85 ? Math.sin((fk - 0.85) / 0.15 * Math.PI) * cell * 0.04 : 0) }; if (fk >= 1) delete D.fall[i]; }
      if (dr && dr.slide && dr.slide.i === i) { var sk = Math.min(1, (t - dr.slide.t0) / 150), q = cellXY(dr.slide.from); p = { x: q.x + (p.x - q.x) * sk, y: q.y + (p.y - q.y) * sk }; if (sk >= 1) dr.slide = null; }
      o.gleam = gm[i]; o.burr = f[i] === 2;
      if (f[i] === 1) A.hidden(bg, p.x, p.y, r); else A.orb(bg, p.x, p.y, r, k, o);
      if (F.cue && F.cue[i]) { bg.save(); bg.strokeStyle = '#111'; bg.lineWidth = 3; bg.beginPath(); bg.arc(p.x, p.y, r + 2, 0, 7); bg.stroke(); bg.restore(); }
    }
    for (var key in D.pop) if (t - D.pop[key].t0 >= D.pop[key].dur) delete D.pop[key];
    if (dr) {
      // the trail and (Tap path) the step numbers
      if (dr.path.length > 1) {
        bg.save(); bg.strokeStyle = 'rgba(255,255,255,.75)'; bg.lineWidth = Math.max(3, cell * 0.08); bg.lineCap = bg.lineJoin = 'round'; bg.beginPath();
        dr.path.forEach(function (j, n) { var p = cellXY(j); if (n) bg.lineTo(p.x, p.y); else bg.moveTo(p.x, p.y); }); bg.stroke();
        bg.strokeStyle = 'rgba(29,26,34,.55)'; bg.lineWidth = Math.max(1.5, cell * 0.03); bg.stroke(); bg.restore();
      }
      if (F.mode !== 'timer') dr.path.forEach(function (j, n) {
        if (!n) return; var p = cellXY(j); bg.save(); bg.fillStyle = '#1d1a22'; bg.beginPath(); bg.arc(p.x + r * 0.62, p.y - r * 0.62, r * 0.3, 0, 7); bg.fill();
        bg.fillStyle = '#fff'; bg.font = '700 ' + Math.round(r * 0.36) + 'px system-ui, sans-serif'; bg.textAlign = 'center'; bg.textBaseline = 'middle'; bg.fillText(String(n), p.x + r * 0.62, p.y - r * 0.62 + 1); bg.restore();
      });
      var hp = dr.px != null && F.mode !== 'tap' ? { x: dr.px, y: dr.py } : cellXY(dr.at);
      var lift = motion() ? 1 : 0;
      if (!lift) { bg.save(); bg.strokeStyle = '#111'; bg.lineWidth = 3; bg.beginPath(); bg.arc(hp.x, hp.y, r + 3, 0, 7); bg.stroke(); bg.restore(); }
      A.orb(bg, hp.x, hp.y, r, c[dr.at], { lift: lift, gleam: gm[dr.at] });
    }
    if (F.kb && !F.busy) { // keyboard cursor
      var cp = cellXY(F.cur); bg.save(); bg.strokeStyle = '#24548a'; bg.lineWidth = 3; bg.setLineDash([6, 4]); bg.strokeRect(cp.x - cell / 2 + 2, cp.y - cell / 2 + 2, cell - 4, cell - 4); bg.restore();
    }
  }

  // ---- DOM: foes (aim buttons), team cards, HP bar, readout ----
  function placeFoes() {
    var D = F.D, n = D.foes.length, html = '';
    D.foes.forEach(function (f, i) {
      var p = foePos(i, n), dead = f.hp <= 0, aim = F.st.aimSet && F.st.aim === i, sf = F.st.foes[i] || {};
      var tw = sf.trick === 'bubble' && (sf.pops || 0) < PS.RULE.bubble ? ', bubble: ' + (PS.RULE.bubble - (sf.pops || 0)) + ' hits left' : sf.trick === 'prism' ? ', hurt only with 3 kinds' : sf.trick === 'burr' ? ', puts burrs on orbs' : sf.trick === 'hurry' ? ', drags 1 second shorter' : '';
      if (!dead && F.danger && F.danger.indexOf(i) >= 0) tw += ', danger';
      html += '<button type="button" class="foe-b" data-foe="' + i + '" style="left:' + (p.x - p.r) + 'px;top:' + (p.y - p.r * 1.2) + 'px;width:' + (2 * p.r) + 'px;height:' + (2.2 * p.r) + 'px"' + (dead ? ' disabled' : '') +
        ' aria-pressed="' + (aim && n > 1) + '" aria-label="' + foeName(f) + ', ' + NAMES[f.k] + (f.boss ? ', boss' : '') + ', ' + Math.max(0, f.hp) + ' of ' + f.max + ' HP' + (dead ? ', beaten' : ', strikes in ' + f.d) + tw + (n > 1 ? (aim ? ', aimed: tap again for smart aim' : ', tap to aim') : '') + '"></button>';
    });
    foesEl.innerHTML = html;
  }
  function renderTeam() {
    var st = F.st, html = '';
    if (!st.team.length) { teamEl.hidden = true; $('hpbar').hidden = true; return; }
    teamEl.hidden = false; $('hpbar').hidden = !!F.q;
    st.team.forEach(function (h, i) {
      var ready = !F.q && h.cd === 0, lead = st.leads.some(function (l) { return l.id === h.id; });
      html += '<button type="button" class="hc' + (ready ? ' ready' : '') + '" data-hero="' + i + '" aria-label="' + heroName(h.id) + ', ' + NAMES[h.k] + (lead ? ', leader' : '') + ', Lv ' + h.lv +
        (F.q ? '' : ', skill ' + (ready ? 'ready' : 'in ' + h.cd + ' turn' + (h.cd > 1 ? 's' : ''))) + '">' + A.tag('hero:' + h.id, 30) +
        '<span class="t"><b>' + (lead ? '<i class="crown" aria-hidden="true">\u265b</i>' : '') + heroName(h.id) + '</b><span>' + (F.q ? NAMES[h.k] : ready ? 'Ready' : 'in ' + h.cd) + '</span></span></button>';
      // a Duo move ready with the next card: a small star button between the two
      var dp = F.q || !window.PSDuo ? null : PSDuo.ready(st).filter(function (p) { return p.i === i; })[0];
      if (dp) { var dd = PSDuo.duo(dp.id); html += '<button type="button" class="duo-b" data-duo="' + dp.id + '" aria-label="Duo move ready: ' + dd.name + ', ' + heroName(dd.a) + ' + ' + heroName(dd.b) + '">\u2726</button>'; }
    });
    teamEl.innerHTML = html; A.fill(teamEl);
  }
  function renderHP() {
    var D = F.D, dz = !!(F.danger && F.danger.length);
    $('hpbar').classList.toggle('ko', dz); $('hp-w').hidden = !dz;
    $('hp-fill').style.width = Math.max(0, 100 * D.hp / D.hpMax) + '%';
    $('hp-trail').style.width = Math.max(0, 100 * Math.max(D.hp, D.trail) / D.hpMax) + '%';
    $('hp-t').textContent = Math.max(0, Math.round(D.hp)) + ' / ' + D.hpMax;
    if (D.trail !== D.hp) { var to = D.hp; setTimeout(function () { if (F && F.D.hp === to) { F.D.trail = to; renderHP(); } }, motion() ? 450 : 0); }
  }
  function phase(t) { $('phase').textContent = t; }
  function combo(n, x) { $('combo').innerHTML = n ? '<b>' + n + ' Combo</b> <small>\u00d7' + x + '</small>' : ''; }
  function renderMode() {
    var lim = PS.limits(F.st), steps = F.st.stepCap || lim.steps;
    Array.prototype.forEach.call(document.querySelectorAll('#mode-fight [data-mode]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === F.mode)); b.disabled = !!F.drag || F.busy; });
    var tb = document.querySelector('#mode-fight [data-mode="timer"]'); tb.textContent = F.mode === 'timer' && lim.secs !== 5 ? 'Timer ' + lim.secs + ' s' : (window.innerWidth < 360 ? 'Timer' : 'Timer 5 s');
    var dr = F.drag, used = dr ? dr.path.length - 1 : 0;
    $('steps').textContent = F.mode === 'timer' ? (F.st.stepCap ? used + ' / ' + steps + ' steps' : '') : used + ' / ' + steps;
    $('b-undo').hidden = F.mode === 'timer'; $('b-go').hidden = F.mode !== 'tap';
    $('b-undo').disabled = !dr || used < 1; $('b-go').disabled = !dr || used < 1;
    $('tm').hidden = F.mode !== 'timer';
    if (!dr) { $('tm-i').style.width = '100%'; $('tm').classList.remove('warn'); }
  }
  function renderGrid() { // the screen reader copy of the board
    var b = F.st.b, c = F.drag ? F.drag.c : F.D.c, f = F.drag ? F.drag.f : F.D.f, html = '';
    for (var r = 0; r < b.h; r++) {
      html += '<div role="row">';
      for (var q = 0; q < b.w; q++) { var i = r * b.w + q; html += '<span role="gridcell">' + rc(i) + ', ' + kindWord(c[i], f[i], (F.drag ? F.drag.g : F.D.g)[i]) + '</span>'; }
      html += '</div>';
    }
    gridEl.innerHTML = '<div role="grid" aria-label="Orb board">' + html + '</div>';
  }
  function renderAll() { placeFoes(); renderTeam(); renderHP(); renderMode(); renderGrid(); draw(); if (window.PSRushUI) PSRushUI.paint(); }

  // ---- the drag ----
  function cellAt(x, y, strict) {
    var b = F.st.b, c = Math.floor(x / G.cell), r = Math.floor(y / G.cell);
    if (c < 0 || r < 0 || c >= b.w || r >= b.h) return -1;
    if (strict) { var cx = (c + 0.5) * G.cell, cy = (r + 0.5) * G.cell; if (Math.hypot(x - cx, y - cy) > G.cell * 0.46) return -2; }
    return r * b.w + c;
  }
  function canStart() { return F && !F.busy && !F.st.over && !F.paused && !F.rush; } // no drag during a Swirl Rush
  function pick(i) {
    if (!canStart() || !PS.canPick(F.st, i)) return false;
    var b = F.st.b, lim = PS.limits(F.st);
    if (F.st.stepCap) lim.steps = F.st.stepCap;
    F.drag = { at: i, path: [i], c: b.c.slice(), f: b.f.slice(), g: PS.gl(b).slice(), t0: 0, lim: lim, px: null, py: null, slide: null };
    F.auto = -1; F.danger = [];
    if (F.mode === 'timer') phase('Drag: the clock starts at the first swap'); else phase('Move the orb, then ' + (F.mode === 'tap' ? 'Go' : 'let go'));
    renderMode(); draw(); return true;
  }
  function stepTo(j) {
    var dr = F.drag; if (!dr) return false;
    var b = F.st.b;
    if (!PS.adj(b, dr.at, j, F.st.diag)) return false;
    var lim = dr.lim, used = dr.path.length - 1;
    if ((F.mode !== 'timer' || F.st.stepCap) && used >= lim.steps) return false;
    // swap in the drag copy; a burr on j ends the drag after this swap
    var burr = dr.f[j] === 2;
    var t = dr.c[dr.at]; dr.c[dr.at] = dr.c[j]; dr.c[j] = t; t = dr.f[dr.at]; dr.f[dr.at] = dr.f[j]; dr.f[j] = t; t = dr.g[dr.at]; dr.g[dr.at] = dr.g[j]; dr.g[j] = t;
    if (motion()) dr.slide = { i: dr.at, from: j, t0: now() };
    if (dr.path.length >= 2 && dr.path[dr.path.length - 2] === j && F.mode !== 'timer') { /* stepping back is still a step */ }
    dr.path.push(j); dr.at = j;
    if (!dr.t0) { dr.t0 = now(); }
    renderMode(); wake();
    if (F.kb || F.mode === 'tap') say(NAMES[dr.c[j]] + ' to ' + rc(j).toLowerCase().replace('row', 'row'));
    if (burr) { say('A burr: the drag stops here'); endDrag(); return false; }
    if ((F.mode === 'calm' || F.st.stepCap) && dr.path.length - 1 >= lim.steps && F.mode !== 'tap') { endDrag(); }
    return true;
  }
  // Walk toward a cell (a fast finger can skip cells): one step at a time, toward the target.
  function walkTo(j) {
    var dr = F.drag, b = F.st.b, guard = 0;
    while (dr && dr.at !== j && guard++ < 12) {
      var r0 = dr.at / b.w | 0, c0 = dr.at % b.w, r1 = j / b.w | 0, c1 = j % b.w;
      var dr0 = Math.sign(r1 - r0), dc0 = Math.sign(c1 - c0);
      if (!F.st.diag && dr0 && dc0) { if (Math.abs(r1 - r0) >= Math.abs(c1 - c0)) dc0 = 0; else dr0 = 0; }
      var nx = (r0 + dr0) * b.w + (c0 + dc0);
      if (!stepTo(nx)) break;
      dr = F.drag;
    }
  }
  function undo() {
    var dr = F.drag; if (!dr || dr.path.length < 2 || F.mode === 'timer') return;
    var j = dr.path.pop(), back = dr.path[dr.path.length - 1];
    var t = dr.c[j]; dr.c[j] = dr.c[back]; dr.c[back] = t; t = dr.f[j]; dr.f[j] = dr.f[back]; dr.f[back] = t; t = dr.g[j]; dr.g[j] = dr.g[back]; dr.g[back] = t;
    dr.at = back; dr.slide = null; renderMode(); draw(); say('Step back. ' + (dr.path.length - 1) + ' steps.');
  }
  function cancelDrag() { F.drag = null; phase(idleText()); renderMode(); draw(); }
  function endDrag() {
    var dr = F.drag; if (!dr) return;
    F.drag = null;
    if (dr.path.length < 2) { phase(idleText()); renderMode(); draw(); return; } // no swap: not a turn
    commit(dr);
  }
  function idleText() {
    if (F.st.over) return '';
    if (F.q) return F.mode === 'tap' ? 'Tap an orb, then the cells to move it' : 'One drag. Press an orb and move it';
    return F.mode === 'tap' ? 'Tap an orb, then the cells next to it' : 'Press an orb and drag it';
  }

  // ---- a turn and its show ----
  function commit(dr) {
    var st = F.st, q = F.q;
    F.D.c = dr.c.slice(); F.D.f = dr.f.map(function (x) { return x === 2 ? 2 : 0; }); F.D.g = dr.g.slice();
    var before = { foes: F.D.foes.map(function (f) { return Object.assign({}, f); }), hp: F.D.hp };
    var log = q ? PS.questTurn(st, q, dr.path, F.mode === 'tap' ? 'tap' : 'calm') : PS.turn(st, dr.path, F.mode === 'tap' ? 'tap' : F.mode);
    if (!log) { snap(); renderAll(); return; }
    F.busy = true; renderMode();
    if (F.opts.onTurn) F.opts.onTurn(log);
    show(log, before);
  }
  // Build the steps of the show: pops one by one, falls, hits, heal, the wave, foe strikes and dials.
  function show(log, before) {
    var mv = motion(), steps = [], st = F.st, D = F.D, popMs = mv ? 280 : 250, n = 0;
    if (log.burr >= 0) steps.push({ ms: mv ? 300 : 250, run: function () { phase('A burr stopped the drag'); } });
    log.passes.forEach(function (ps, pi) {
      ps.sets.forEach(function (s) {
        steps.push({ ms: popMs, run: function () {
          n++; var cx = st.combos != null ? 0 : 0;
          s.cells.forEach(function (i) { if (mv) D.pop[i] = { t0: now(), dur: 280 }; else D.c[i] = null; });
          if (mv) spark(s);
          combo(n, PS.comboX(st, n).toFixed(2).replace(/0$/, '').replace(/\.0$/, ''));
          phase(pi === 0 ? 'Sets pop in order' : '+' + (n - log.passes[0].sets.length) + ' from the drop');
          wake();
        } });
      });
      steps.push({ ms: mv ? 300 : 250, run: function () {
        ps.sets.forEach(function (s) { s.cells.forEach(function (i) { delete D.pop[i]; }); });
        D.c = ps.after.slice(); if (ps.afterG) D.g = ps.afterG.slice();
        if (mv) { var t0 = now(); ps.falls.forEach(function (m) { D.fall[m.to] = { t0: t0, dur: 260, dy: ((m.to - m.from) / st.b.w) }; }); ps.adds.forEach(function (a) { D.fall[a.i] = { t0: t0, dur: 260, dy: a.drop + 0.3 }; }); }
        wake();
      } });
    });
    if (log.spark) steps.push({ ms: 300, run: function () { n++; combo(n, PS.comboX(st, n).toFixed(2)); phase('Lumen: +1 combo'); } });
    if (log.tw) steps.push({ ms: 300, run: function () { n++; combo(n, PS.comboX(st, n).toFixed(2)); phase('Twilight: +1 combo'); } });
    // the final board (stones turned back) once the drops are done
    steps.push({ ms: 10, run: function () { D.c = st.b.c.slice(); D.g = PS.gl(st.b).slice(); D.f = st.b.f.map(function (x) { return x === 2 ? 2 : 0; }); if (!log.combos) phase('No set this turn'); } });
    // hits
    var hitsByHero = {};
    (log.hits || []).forEach(function (h) { (hitsByHero[h.hero] = hitsByHero[h.hero] || []).push(h); });
    var big = 0; (log.hits || []).forEach(function (h) { if (h.dmg > big) big = h.dmg; });
    Object.keys(hitsByHero).forEach(function (hi) {
      steps.push({ ms: mv ? 260 : 250, run: function () { heroHits(+hi, hitsByHero[hi], big, mv); } });
    });
    if (log.hits && log.hits.length) steps.push({ ms: mv ? 320 : 10, run: function () {} });
    if (log.shielded && log.shielded.length) steps.push({ ms: mv ? 420 : 250, run: function () {
      phase(log.shielded.map(function (fi) { var f = st.foes[fi]; return foeName(f) + (f.trick === 'prism' ? ': Prism, it needs sets of 3 kinds' : ': its bubble took the hit'); }).join('. '));
    } });
    if (log.heal) steps.push({ ms: mv ? 380 : 250, run: function () {
      D.hp = Math.min(D.hpMax, D.hp + log.heal); D.trail = D.hp; renderHP();
      var r = $('hpbar').getBoundingClientRect(), sr = $('scene').getBoundingClientRect();
      fx({ type: 'num', dur: mv ? 800 : 900, text: '+' + log.heal, x: G.sw / 2, y: Math.min(G.sh - 14, r.top - sr.top - 10), col: '#1d6b3c', still: !mv });
      phase('Hearts heal +' + log.heal);
    } });
    // the wave is beaten
    if (log.wave) steps.push({ ms: mv ? 450 : 250, run: function () {
      D.foes.forEach(function (f, i) { if (mv) fx({ type: 'die', foe: i, dur: 400 }); f.hp = 0; });
      phase(log.wave === 'won' ? 'Won!' : 'Wave beaten');
    } });
    if (log.wave === 'next') steps.push({ ms: mv ? 450 : 250, run: function () {
      syncFoes(); placeFoes(); if (mv) D.foes.forEach(function (f, i) { fx({ type: 'enter', foe: i, dur: 420 }); });
      phase('Wave ' + (st.wave + 1) + ' of ' + PS.place(st.place).waves.length + (st.rested ? '. Rest: +' + st.rested + ' HP' : ''));
    } });
    // foe strikes, then the dials tick
    if (!log.wave) {
      (log.strikes || []).forEach(function (s) {
        steps.push({ ms: mv ? 420 : 250, run: function () {
          if (mv) fx({ type: 'lunge', foe: s.foe, dur: 300 });
          D.hp = Math.max(0, D.hp - s.dmg); renderHP();
          var r = $('hpbar').getBoundingClientRect(), sr = $('scene').getBoundingClientRect();
          fx({ type: 'num', dur: mv ? 800 : 900, text: '\u2212' + s.dmg, x: G.sw * 0.5, y: Math.min(G.sh - 14, r.top - sr.top - 10), col: '#b3201e', still: !mv, big: true });
          if (mv) { $('hpbar').classList.remove('hurt'); void $('hpbar').offsetWidth; $('hpbar').classList.add('hurt'); }
          var f = st.foes[s.foe], tx = s.trick === 'glare' ? '. Glare: 3 orbs turn to Stone' : s.trick === 'mend' ? '. Mend: ' + foeName(st.foes[s.mend.foe]) + ' +' + s.mend.hp : s.trick === 'fog' ? '. Fog: 6 orbs are hidden' : s.trick === 'burr' ? '. Burr: 2 orbs get burrs' : '';
          phase(foeName(f) + ' strikes: \u2212' + s.dmg + tx);
          if (s.mend) { D.foes[s.mend.foe].hp = st.foes[s.mend.foe].hp; }
          if (FX && FX.vibrate) FX.vibrate(20);
        } });
      });
      steps.push({ ms: mv ? 260 : 250, run: function () {
        D.foes.forEach(function (f, i) { var sf = st.foes[i]; if (sf && sf.d !== f.d) { f.d = sf.d; if (mv) fx({ type: 'tick', foe: i, dur: 240 }); } f.hp = sf ? sf.hp : f.hp; });
        D.c = st.b.c.slice(); D.f = st.b.f.slice();
      } });
    }
    steps.push({ ms: 0, run: function () { finish(log, before); } });
    F.show = steps; runSteps();
  }
  function runSteps() {
    if (!F || !F.show) return;
    if (F.paused) { F.resumeShow = true; return; }
    var s = F.show.shift(); if (!s) return;
    s.run(); draw();
    if (F.fast) { runSteps(); return; }
    F.showT = setTimeout(runSteps, s.ms);
  }
  function spark(s) {
    var parts = [], t = 0;
    s.cells.forEach(function (i) { var p = cellXY(i); for (var q = 0; q < 6; q++) { var a = q / 6 * Math.PI * 2 + i; parts.push({ x: p.x, y: p.y, vx: Math.cos(a) * 18, vy: Math.sin(a) * 18, c: A.COL[s.k] || '#999' }); } });
    // sparks are drawn on the board canvas
    F.fx.push({ type: 'bspark', t0: now(), dur: 380, parts: parts }); wake();
    t = t;
  }
  function heroHits(hi, hits, big, mv) {
    var D = F.D, st = F.st, cards = teamEl.querySelectorAll('.hc'), card = cards[hi], sr = $('scene').getBoundingClientRect();
    var cr = card ? card.getBoundingClientRect() : { left: G.sw / 2, top: G.sh, width: 0 };
    if (card && mv) { card.classList.remove('hop'); void card.offsetWidth; card.classList.add('hop'); }
    var h = st.team[hi];
    hits.forEach(function (x) {
      var n = D.foes.length, p = foePos(x.foe, n), land = function () {
        var f = D.foes[x.foe]; if (!f) return;
        f.hp = Math.max(0, f.hp - x.dmg);
        if (mv) fx({ type: 'flash', foe: x.foe, dur: 220 });
        fx({ type: 'num', dur: mv ? 760 : 900, text: String(x.dmg), x: p.x + (x.wide ? 0 : (hi - 1.5) * 8), y: p.y - p.r * 0.3, col: A.DARK[h.k], still: !mv, big: x.dmg === big });
        if (mv && x.dmg === big) fx({ type: 'shake', dur: 120 });
        if (f.hp <= 0 && mv) fx({ type: 'die', foe: x.foe, dur: 420 });
        placeFoes(); draw();
      };
      if (mv) { fx({ type: 'fly', dur: 260, k: h.k, x0: cr.left - sr.left + cr.width / 2, y0: G.sh - 4, x1: p.x, y1: p.y }); setTimeout(land, 250); }
      else land();
    });
    var words = hits.map(function (x) { return foeName(D.foes[x.foe] || st.foes[x.foe]) + ' took ' + x.dmg; });
    phase(heroName(h.id) + ': ' + hits.reduce(function (a, x) { return a + x.dmg; }, 0) + (hits.some(function (x) { return x.wide; }) ? ' (wide)' : ''));
    F.turnWords.push(words.join(', '));
  }
  function finish(log, before) {
    var st = F.st;
    F.show = null; F.busy = false;
    F.auto = log.auto != null ? log.auto : -1; F.danger = PS.danger(st);
    snap(); D_sync();
    var lines = [(log.combos || 0) + ' combo'];
    if (F.turnWords.length) lines.push(F.turnWords.join('. ')); F.turnWords = [];
    if (log.heal) lines.push('Healed ' + log.heal);
    if (log.strikes && log.strikes.length) lines.push(log.strikes.map(function (s) { return foeName(st.foes[s.foe]) + ' hit for ' + s.dmg; }).join('. '));
    if (!st.over && !F.q) { var al = PS.alive(st); if (al.length) lines.push(al.map(function (f) { return foeName(f) + ' strikes in ' + f.d; }).join('. ')); }
    if (log.fog && log.fog.length) lines.push('6 orbs are hidden');
    if (log.burrs && log.burrs.length) lines.push(log.burrs.length + ' orbs have burrs');
    if (F.danger.length) lines.push('Danger: the next strikes can knock you out');
    say(lines.join('. ') + '.');
    phase(st.over === 'won' ? 'Won!' : st.over === 'lost' ? 'Lost' : idleText());
    renderAll();
    if (F.opts.save) F.opts.save();
    if (st.over && F.opts.onEnd) { var o = F.opts; setTimeout(function () { if (F && F.st === st) o.onEnd(st, log); }, F.fast ? 0 : 500); }
  }
  function D_sync() { F.D.c = F.st.b.c.slice(); F.D.f = F.st.b.f.slice(); F.D.g = PS.gl(F.st.b).slice(); }

  // board sparks (on the board canvas, after the orbs)
  var drawBoard0 = drawBoard;
  drawBoard = function () {
    drawBoard0();
    if (window.PSRushUI) PSRushUI.overlay(bg, cellXY, G.cell * 0.43);
    var t = now();
    F.fx.forEach(function (e) {
      if (e.type !== 'bspark') return; var k = Math.min(1, (t - e.t0) / e.dur);
      e.parts.forEach(function (q) { bg.globalAlpha = 1 - k; bg.fillStyle = q.c; bg.beginPath(); bg.arc(q.x + q.vx * k, q.y + q.vy * k, 2.2, 0, 7); bg.fill(); });
      bg.globalAlpha = 1;
    });
  };

  // ---- skills ----
  function useSkill(hi) {
    var st = F.st, h = st.team[hi];
    if (!h || F.busy || F.drag || F.rush || st.over) return null;
    var res = PS.useSkill(st, hi);
    if (!res.ok) return res;
    if (res.hits && res.hits.length) {
      var mv = motion(), big = 0; res.hits.forEach(function (x) { big = Math.max(big, x.dmg); });
      F.turnWords = []; heroHits(hi, res.hits, big, mv); F.turnWords = [];
    }
    if (res.changed && res.changed.length && motion()) { var t0 = now(); res.changed.forEach(function (i) { F.D.pop[i] = { t0: t0, dur: 1 }; }); }
    var after = function () {
      if (!F) return;
      if (res.wave === 'next') { syncFoes(); placeFoes(); }
      F.danger = PS.danger(st); snap(); renderAll(); phase(heroName(h.id) + ': ' + res.says);
      say(heroName(h.id) + ' used the skill: ' + res.says + '.');
      if (F.opts.save) F.opts.save();
      if (st.over && F.opts.onEnd) F.opts.onEnd(st, null);
    };
    if (res.hits && res.hits.length && motion() && !F.fast) setTimeout(after, 700); else after();
    if (FX && FX.vibrate) FX.vibrate(15);
    return res;
  }

  // ---- Duo moves (ps-duo.js) ----
  function useDuo(id) {
    var st = F.st;
    if (F.busy || F.drag || st.over) return null;
    var res = PSDuo.use(st, id);
    if (!res.ok) return res;
    if (res.changed && res.changed.length && motion()) { var t0 = now(); res.changed.forEach(function (i) { F.D.pop[i] = { t0: t0, dur: 1 }; }); }
    if (res.wave === 'next') { syncFoes(); placeFoes(); }
    F.danger = PS.danger(st); snap(); renderAll(); phase('\u2726 ' + res.name + ': ' + res.says);
    say('Duo move ' + res.name + '. ' + res.says);
    if (F.opts.save) F.opts.save();
    if (st.over && F.opts.onEnd) F.opts.onEnd(st, null);
    if (FX && FX.vibrate) FX.vibrate(20);
    return res;
  }

  // ---- input: pointer ----
  function local(e) { var r = boardC.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  boardC.addEventListener('pointerdown', function (e) {
    if (!F) return;
    var p = local(e), i = cellAt(p.x, p.y);
    if (i < 0) return;
    e.preventDefault();
    F.kb = false;
    if (F.rush && window.PSRushUI) { PSRushUI.tap(i); return; } // Swirl Rush: a tap pops a group
    if (F.mode === 'tap') {
      if (!F.drag) { pick(i); return; }
      if (i === F.drag.at) return;
      if (!stepTo(i)) say('Tap a cell next to the orb');
      draw(); return;
    }
    if (F.drag) return;
    if (!pick(i)) return;
    F.drag.px = p.x; F.drag.py = p.y; F.drag.pid = e.pointerId;
    try { boardC.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
    draw();
  });
  boardC.addEventListener('pointermove', function (e) {
    if (!F || !F.drag || F.mode === 'tap' || F.drag.pid !== e.pointerId) return;
    e.preventDefault();
    var p = local(e); F.drag.px = Math.max(0, Math.min(G.bw, p.x)); F.drag.py = Math.max(0, Math.min(G.bh, p.y));
    var i = cellAt(F.drag.px, F.drag.py, true);
    if (i >= 0 && i !== F.drag.at) walkTo(i);
    draw();
  });
  function up(e) { if (!F || !F.drag || F.mode === 'tap' || F.drag.pid !== e.pointerId) return; endDrag(); }
  boardC.addEventListener('pointerup', up);
  boardC.addEventListener('pointercancel', up);
  boardC.addEventListener('lostpointercapture', up);

  // ---- input: keyboard ----
  var DIRS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], q: [-1, -1], e: [-1, 1], z: [1, -1], c: [1, 1] };
  boardC.addEventListener('keydown', function (e) {
    if (!F) return;
    var b = F.st.b, k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    F.kb = true;
    if (DIRS[k]) {
      e.preventDefault();
      var d = DIRS[k], at = F.drag ? F.drag.at : F.cur, r = (at / b.w | 0) + d[0], c = at % b.w + d[1];
      if (r < 0 || c < 0 || r >= b.h || c >= b.w) return;
      var j = r * b.w + c;
      if (F.drag) { if (!stepTo(j)) say('Cannot move there'); else F.cur = F.drag ? F.drag.at : j; }
      else if (k.length > 1) { F.cur = j; say(rc(j) + ', ' + kindWord(F.D.c[j], F.D.f[j])); }
      draw(); return;
    }
    if (k === ' ' || k === 'Enter') {
      e.preventDefault();
      if (F.rush && window.PSRushUI) { PSRushUI.tap(F.cur); return; }
      if (F.drag) { F.cur = F.drag.at; endDrag(); }
      else if (pick(F.cur)) say('Picked up ' + NAMES[F.st.b.c[F.cur]] + '. Move it with the arrows, or Q E Z C for diagonals.');
      else say(PS.canPick(F.st, F.cur) ? 'Wait' : 'That orb cannot be picked up');
      return;
    }
    if (k === 'Backspace') { e.preventDefault(); undo(); return; }
    if (k === 'Escape' && F.drag) { e.preventDefault(); e.stopPropagation(); if (F.drag.path.length < 2) { cancelDrag(); say('Put back'); } return; }
  });
  boardC.addEventListener('focus', function () { if (F) { F.kb = true; draw(); } });
  boardC.addEventListener('blur', function () { if (F) { F.kb = false; draw(); } });

  // ---- buttons ----
  $('b-undo').addEventListener('click', undo);
  $('b-go').addEventListener('click', function () { if (F && F.drag) endDrag(); });
  foesEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-foe]'); if (!b || !F || F.busy) return;
    PS.setAim(F.st, +b.getAttribute('data-foe')); F.auto = -1; placeFoes(); draw();
    var f = F.st.foes[F.st.aim]; say(F.st.aimSet ? 'Aim: ' + foeName(f) : 'Smart aim: your heroes pick the best foe'); if (F.opts.save) F.opts.save();
  });
  window.addEventListener('resize', function () { if (F) layout(); });

  // ---- API ----
  function start(st, opts) {
    stop();
    F = { st: st, q: opts.quest || null, opts: opts, mode: opts.mode || 'timer', drag: null, busy: false, cur: 0, fx: [], raf: 0, kb: false, turnWords: [], fast: !!window.__psFast, paused: false, auto: -1, danger: opts.quest ? [] : PS.danger(st) };
    snap();
    $('goal').hidden = !F.q; if (F.q) $('goal').textContent = F.q.says + (F.q.steps ? ' (at most ' + F.q.steps + ' steps)' : '') + (F.q.diag === false ? ' 4 ways only.' : '');
    renderTeam(); layout(); renderAll(); phase(idleText()); combo(0);
  }
  function stop() { if (F) { clearTimeout(F.showT); if (F.raf) cancelAnimationFrame(F.raf); } F = null; }
  function setMode(m) { if (!F || F.drag || F.busy) return false; F.mode = m; renderMode(); phase(idleText()); draw(); return true; }
  function pause(on) { if (!F) return; F.paused = on; if (on && F.drag) cancelDrag(); if (!on && F.resumeShow) { F.resumeShow = false; runSteps(); } }
  window.PSFight = {
    start: start, stop: stop, setMode: setMode, useSkill: useSkill, useDuo: useDuo, phase: function (t) { if (F) phase(t); }, pause: pause, layout: layout,
    state: function () { return F; }, redraw: function () { if (F) { snap(); renderAll(); } },
    // test hooks: play a whole path as if dragged; finish a show at once
    drag: function (path) { if (!F || !pick(path[0])) return false; for (var i = 1; i < path.length; i++) if (!stepTo(path[i])) return false; if (F.drag) endDrag(); return true; },
    settle: function () { if (!F) return; while (F && F.show && F.show.length) { clearTimeout(F.showT); var s = F.show.shift(); s.run(); } },
    geo: function () { return { cell: G.cell, bw: G.bw, bh: G.bh }; }
  };
})();
