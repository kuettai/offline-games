// Animal Chess UI: two players on one device, or against the computer (Easy / Medium / Hard, in a
// Web Worker). Tap an animal, then a marked square. Undo, offer a draw, resign, new game, pause.
// Saved after every move (og.animalchess.v1, the move list) and reopened paused.
// The board, animals and marks are drawn on one canvas (animalchess-draw.js); a button per square
// sits on top for taps, keys and screen readers. One frame loop runs only while something moves.
(function () {
  'use strict';
  var KEY = 'og.animalchess.v1', SET_KEY = 'og.animalchess.settings';
  var X = AnimalChess, D = ACDraw;
  var $ = function (id) { return document.getElementById(id); };
  var main = $('ac'), boardEl = $('board'), wrapEl = $('wrap'), cv = $('cv'), panel = $('panel'), pnText = $('pn-text');
  var turnEl = $('turn'), turnTop = $('turn-top'), trayTop = $('tray-top'), trayBot = $('tray-bot');
  var pauseBtn = $('pause'), undoBtn = $('undo'), drawBtn = $('draw'), resignBtn = $('resign'), newBtn = $('new');
  var rotBtn = $('rotate'), ftfBtn = $('ftf'), threatSeg = $('threat'), legendEl = $('legend'), sayEl = $('say');
  var viewRow = $('view'), ov = $('overlay'), setupEl = $('setup'), infoEl = $('info');
  var SIDE = { r: 'Red', b: 'Blue' }, LEVEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var THREAT = { off: 1, marks: 1, arrows: 1 };
  var RED = 'rgba(179,32,30,.92)';
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';

  // meta: how this game is played (mode 'two' or 'cpu', level, you = 'r' or 'b', ert = Elephant can take Rat).
  var st, meta, sel = -1, paused = false, rec = false, focusView = 59;
  var think = { id: 0, on: false }, worker = null, workerBad = false;
  var set = { rotate: false, ftf: false, mode: 'two', level: 'medium', you: 'r', threat: 'arrows', ert: true };
  var s0 = null;
  var learn = null;   // the guided first game (animalchess-learn.js): no save, no stats, Blue's moves are set
  try {
    s0 = JSON.parse(localStorage.getItem(SET_KEY));
    if (s0) {
      set.rotate = !!s0.rotate;
      if (s0.mode === 'cpu') set.mode = 'cpu';
      if (LEVEL[s0.level]) set.level = s0.level;
      if (s0.you === 'b') set.you = 'b';
      if (THREAT[s0.threat]) set.threat = s0.threat;
      if (s0.ert === false) set.ert = false;
    }
  } catch (e) { s0 = null; }
  set.ftf = FaceToFace.initial(s0);
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }
  // v1.229.0 Collection looks under the board (js/look-row.js): only an open look is kept; kept in og.animalchess.settings.
  var LOOKS = window.OGLookRow ? OGLookRow.attach({ game: 'animalchess', main: main, el: $('looks'), saved: s0, set: set, save: function () { saveSet(); }, after: function () { D.style = main.classList.contains('pc-paper') ? 'paper' : ''; if (st) render(); } }) : null;
  D.style = main.classList.contains('pc-paper') ? 'paper' : '';   // the class: a try and High contrast too

  function cpu() { return meta.mode === 'cpu'; }
  function cpuTurn() { return cpu() && !st.result && st.turn !== meta.you; }

  document.addEventListener('og:exit', function () { stopThink(); save(); });
  function save() {
    if (learn) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 1, mode: meta.mode, level: meta.level, you: meta.you, ert: meta.ert,
        moves: st.moves.map(function (m) { return [m.f, m.t]; }), result: st.result, paused: paused, rec: rec
      }));
    } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var g = JSON.parse(localStorage.getItem(KEY));
      if (!g || !Array.isArray(g.moves)) return false;
      var ert = g.ert !== false, s = X.replay(g.moves, { ert: ert });
      if (s.moves.length !== g.moves.length) return false;  // corrupt: start fresh
      if (!s.result && g.result && (g.result.reason === 'resign' || g.result.reason === 'agreed')) s.result = g.result;
      st = s;
      meta = { mode: g.mode === 'cpu' ? 'cpu' : 'two', level: LEVEL[g.level] ? g.level : 'medium', you: g.you === 'b' ? 'b' : 'r', ert: ert };
      rec = !!g.rec;
      paused = !st.result && st.moves.length > 0;
      return true;
    } catch (e) { return false; }
  }

  // ---- squares ----
  var sqs = [];
  for (var i = 0; i < 63; i++) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'sq'; b.tabIndex = -1; b.dataset.i = String(i);
    boardEl.appendChild(b);
    sqs.push(b);
  }
  // Against the computer the board is fixed with your side at the bottom (Red is drawn at the bottom).
  function flipped() { return cpu() ? meta.you === 'b' : set.rotate && st.turn === 'b'; }
  function view(i) { return flipped() ? 62 - i : i; }
  function kind(p) { return X.KIND[X.rankOf(p)]; }
  function pieceName(p) { return SIDE[X.side(p)] + ' ' + X.NAME[p.toLowerCase()]; }
  function rank0(board, i) { var p = board[i]; return !!p && X.trapOf(i) === (X.side(p) === 'r' ? 'b' : 'r'); }
  function effects() { return !!(window.FX && FX.on()); }
  function calm() { return !effects() || FX.reduced(); }

  // What the threat marks show: for the side to move (vs computer: you, on your turn), each animal
  // a foe could take now, by whom, and foes one step from the den. Only what the move rules say now.
  function marks() {
    var out = { thr: [], den: [] }, s = st.turn;
    if (learn || set.threat === 'off' || st.result || paused || (cpu() && s !== meta.you)) return out;
    for (var j = 0; j < 63; j++) {
      if (X.side(st.board[j]) !== s) continue;
      var by = X.attackers(st.board, j, st.opts);
      if (by.length) out.thr.push({ i: j, by: by });
    }
    out.den = X.denDanger(st.board, s);
    return out;
  }

  // ---- drawing ----
  var ctx = null, G = null, cell = 0, M = { thr: [], den: [] };
  var anim = null, fxs = [], raf = 0, lastPaint = 0;
  function fit() {
    var w = wrapEl.clientWidth;
    if (!w) return;
    cell = w / 7;
    ctx = D.fit(cv, w, cell * 9);
    cv.style.width = ''; cv.style.height = '';
    paint(performance.now());
  }
  function xy(i) { return D.xy(G, i % 7, 8 - Math.floor(i / 7)); }
  function pieceAt(i, p, o) { var q = xy(i); D.piece(ctx, q[0], q[1], cell, X.side(p), kind(p), o); }
  function ftfOn() { return !cpu() && set.ftf; }
  function ease(x) { return 1 - Math.pow(1 - x, 3); }
  function paint(now) {
    if (!ctx) return;
    var s = cell, still = calm(), board = st.board, flipTop = ftfOn();
    if (anim && now >= anim.t0 + anim.dur) anim = null;
    G = D.G(s, 0, 0, flipped());
    ctx.clearRect(0, 0, s * 7, s * 9);
    D.board(ctx, G);
    var a = anim && now < anim.t0 + anim.dur ? anim : null, u = a ? (now - a.t0) / a.dur : 1;
    fxs = fxs.filter(function (f) { return now < f.t0 + f.dur; });
    fxs.forEach(function (f) {
      if (f.type !== 'trap' || now < f.t0) return;
      var k = still ? 0.8 : Math.max(0.35, 1 - (now - f.t0) / f.dur), q = xy(f.i);
      D.trap(ctx, q[0], q[1], s, k);
    });
    var pulse = still ? 0.4 : 0.5 + 0.5 * Math.sin(now / 1000 * Math.PI * 2 / 1.2);
    M.den.length && (function () { var q = xy(X.DEN[st.turn]); D.denDanger(ctx, q[0], q[1], s, pulse); })();
    var last = st.moves[st.moves.length - 1];
    if (last) [last.f, last.t].forEach(function (k) { var q = xy(k); D.last(ctx, q[0], q[1], s); });
    if (sel >= 0) { var q0 = xy(sel); D.sel(ctx, q0[0], q0[1], s); }
    if (!a) M.thr.forEach(function (x) { var q = xy(x.i); D.threat(ctx, q[0], q[1], s, pulse); });
    for (var k = 0; k < 63; k++) {
      var p = board[k];
      if (a && k === a.t) { if (a.x) pieceAt(k, a.x, { flip: flipTop && X.side(a.x) === 'b', rank0: a.x0 }); continue; }
      if (!p) continue;
      var sc = 1;
      fxs.forEach(function (f) { if (f.type === 'land' && f.i === k && now >= f.t0 && !still) { var e = (now - f.t0) / f.dur; sc = 1 + 0.07 * Math.sin(Math.PI * e); } });
      pieceAt(k, p, { flip: flipTop && X.side(p) === 'b', rank0: rank0(board, k), scale: sc });
    }
    // The taken animal swells and fades where it stood (under the winner's ring of bits).
    fxs.forEach(function (f) {
      if (f.type !== 'pop' || now < f.t0 || still) return;
      var e = (now - f.t0) / f.dur;
      pieceAt(f.i, f.p, { alpha: Math.max(0, 1 - e * 1.6), scale: 1 + 0.3 * e, flip: flipTop && X.side(f.p) === 'b' });
    });
    if (!a) M.thr.forEach(function (x) {
      var q = xy(x.i);
      D.tag(ctx, q[0] - s * 0.36, q[1] - s * 0.36, s, '!');
      if (set.threat === 'arrows') x.by.forEach(function (j) { D.arrow(ctx, xy(j), q, s, RED, null, 1); });
    });
    if (sel >= 0 && !a) {
      var from = xy(sel);
      X.targets(st, sel).forEach(function (t) {
        var q = xy(t);
        if (X.isJump(sel, t)) D.arc(ctx, from, q, s, 1);
        if (board[t]) D.capRing(ctx, q[0], q[1], s); else D.dot(ctx, q[0], q[1], s);
      });
      X.blockedJumps(board, sel).forEach(function (j) {
        var q = xy(j.to), r = xy(j.by);
        D.arc(ctx, from, q, s, 1);
        D.cross(ctx, r[0], r[1] - s * 0.5 * (flipped() ? -1 : 1), s);
      });
    }
    if (a) {
      var A = xy(a.f), B = xy(a.t), e;
      if (a.jump) {
        var path = D.arc(ctx, A, B, s, 0);
        e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        var P = path(e), gx = A[0] + (B[0] - A[0]) * e, gy = A[1] + (B[1] - A[1]) * e;
        ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath();
        ctx.ellipse(gx, gy + s * 0.3, s * 0.32 * (1 - 0.3 * Math.sin(Math.PI * e)), s * 0.1, 0, 0, 7); ctx.fill(); ctx.restore();
        D.piece(ctx, P[0], P[1], s, X.side(a.p), kind(a.p), { scale: 1 + 0.18 * Math.sin(Math.PI * e), flip: flipTop && X.side(a.p) === 'b' });
      } else {
        e = ease(u);
        D.piece(ctx, A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e, s, X.side(a.p), kind(a.p), { scale: 1.05, flip: flipTop && X.side(a.p) === 'b' });
      }
    }
    fxs.forEach(function (f) {
      if (f.type !== 'pop' || now < f.t0 || still) return;
      var e2 = (now - f.t0) / f.dur, q = xy(f.i);
      ctx.save(); ctx.strokeStyle = 'rgba(179,32,30,' + (1 - e2) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(q[0], q[1], s * (0.3 + 0.4 * e2), 0, 7); ctx.stroke();
      for (var n = 0; n < 8; n++) {
        var an = n / 8 * Math.PI * 2 + 0.3, dd = s * (0.25 + 0.5 * ease(e2));
        ctx.fillStyle = n % 2 ? '#e39b1b' : (X.side(f.p) === 'r' ? '#b3201e' : '#24548a'); ctx.globalAlpha = 1 - e2;
        ctx.beginPath(); ctx.arc(q[0] + Math.cos(an) * dd, q[1] + Math.sin(an) * dd, s * 0.05 * (1 - e2 * 0.5), 0, 7); ctx.fill();
      }
      ctx.restore();
    });
  }
  // One loop: it runs while a move, a pop or a glow plays, and at a slow rate for the threat pulse.
  function busy(now) { return (anim && now < anim.t0 + anim.dur + 20) || fxs.length; }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    var pulse = !calm() && (M.thr.length || M.den.length);
    if (busy(now) || now - lastPaint > 50) { paint(now); lastPaint = now; }
    if (busy(now) || pulse) kick();
    else if (anim) { anim = null; paint(now); }
  }

  function miniTray(p) {
    var c = document.createElement('canvas'), g = D.fit(c, 24, 24);
    c.style.width = c.style.height = '';
    D.piece(g, 12, 12, 26, X.side(p), kind(p), { flip: ftfOn() && X.side(p) === 'b' });
    return c;
  }
  function fillTray(el, s) {
    el.textContent = '';
    var got = st.moves.filter(function (m) { return m.x && X.side(m.p) === s; }).map(function (m) { return m.x; });
    el.setAttribute('aria-label', SIDE[s] + ' has taken: ' + (got.length ? got.map(pieceName).join(', ') : 'nothing'));
    el.dataset.side = s;
    got.forEach(function (p) { el.appendChild(miniTray(p)); });
  }
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function who(s) { return cpu() ? (s === meta.you ? 'You (' + SIDE[s] + ')' : 'Computer') : SIDE[s]; }
  function winLine(w) { return cpu() ? (w === meta.you ? 'You win' : 'Computer wins') : SIDE[w] + ' wins'; }
  function reason(r) {
    var loser = r.winner ? who(r.winner === 'r' ? 'b' : 'r') : '';
    var last = st.moves[st.moves.length - 1];
    return { den: last ? 'The ' + X.NAME[last.p.toLowerCase()] + ' walked into the ' + SIDE[r.winner === 'r' ? 'b' : 'r'] + ' den.' : 'Into the den.',
      all: 'Every animal of ' + loser + ' was taken.', stuck: loser + ' cannot move.', resign: loser + ' resigned.',
      repetition: 'Same position 3 times.', quiet: '100 moves with no take.', agreed: 'Draw agreed.' }[r.reason] || '';
  }
  function turnLine() {
    var r = st.result;
    if (r) {
      var head = r.winner ? winLine(r.winner) : 'Draw';
      return (r.winner ? '<span class="dot"></span>' : '') + esc(head) + ' <span class="over">' + esc(reason(r)) + '</span>';
    }
    var chips = '';
    if (M.den.length) chips += ' <span class="chip">\u25b2 Den in danger</span>';
    if (M.thr.length) chips += ' <span class="chip">\u25b2 ' + M.thr.length + ' in danger</span>';
    return '<span class="dot"></span>' + esc(who(st.turn)) + ' to move' + chips + (think.on ? ' <span class="think">Thinking\u2026</span>' : '');
  }
  var LEGEND = {
    off: '<span><b>\u25cf</b> move</span><span><b>\u25ef</b> take</span><span><b>\u22ef</b> jump</span>',
    marks: '<span><b>\u25cf</b> move</span><span><b>\u25ef</b> take</span><span class="lr"><b class="lr">\u25b2!</b> can be taken next move</span>',
    arrows: '<span><b>\u25cf</b> move</span><span><b>\u25ef</b> take</span><span class="lr"><b class="lr">\u25b2!</b> can be taken next move</span><span class="lr"><b class="lr">\u2192</b> by this animal</span>'
  };

  function render() {
    var over = !!st.result, two = !cpu(), ftf = two && set.ftf, fl = flipped();
    M = marks();
    main.classList.toggle('ftf', ftf);
    FaceToFace.apply(ftf);
    main.classList.toggle('flipped', fl);
    boardEl.dataset.flipped = fl ? '1' : '0';
    var tg = sel >= 0 ? X.targets(st, sel) : [], thrAt = {};
    M.thr.forEach(function (x) { thrAt[x.i] = x.by; });
    sqs.forEach(function (el, idx) {
      var v = view(idx), p = st.board[idx], t = tg.indexOf(idx) >= 0, extra = '';
      el.style.left = (v % 7) * 100 / 7 + '%';
      el.style.top = Math.floor(v / 7) * 100 / 9 + '%';
      el.tabIndex = v === focusView ? 0 : -1;
      el.className = 'sq' + (idx === sel ? ' sel' : '') + (t ? ' tgt' + (p ? ' cap' : '') + (X.isJump(sel, idx) ? ' jump' : '') : '') + (thrAt[idx] ? ' threat' : '');
      el.dataset.p = p || '';
      if (X.water(idx)) extra = ', water'; else if (X.trapOf(idx)) extra = ', ' + SIDE[X.trapOf(idx)] + ' trap'; else if (X.denOf(idx)) extra = ', ' + SIDE[X.denOf(idx)] + ' den';
      el.setAttribute('aria-label', (p ? pieceName(p) + ' ' + (rank0(st.board, idx) ? 0 : X.rankOf(p)) : 'empty') + ', ' + X.where(idx) + extra +
        (idx === sel ? ', selected' : '') + (t ? (p ? ', take' : X.isJump(sel, idx) ? ', jump here' : ', move here') : '') +
        (thrAt[idx] ? ', can be taken' : ''));
    });
    var top = fl ? 'r' : 'b';
    fillTray(trayTop, top);
    fillTray(trayBot, top === 'r' ? 'b' : 'r');
    trayTop.classList.add('flip');

    var line = turnLine(), cls = 'turn ' + (over ? (st.result.winner || '') : st.turn);
    turnEl.className = cls; turnEl.innerHTML = (cpu() && !over && st.turn === meta.you && window.OGPipSeat ? OGPipSeat.html() : '') + line;   // v1.230.0 your Pip (js/pip-seat.js)
    turnTop.className = cls + ' top-turn'; turnTop.innerHTML = line;

    var started = st.moves.length > 0;
    var mine = st.moves.some(function (m) { return two || X.side(m.p) === meta.you; });
    undoBtn.disabled = paused || over || !mine;
    drawBtn.disabled = resignBtn.disabled = paused || over || !started || think.on;
    pauseBtn.disabled = over || !started;
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    panel.hidden = !paused;
    if (paused) pnText.textContent = 'Move ' + (st.moves.length + 1) + '. ' + who(st.turn) + ' to move.';
    viewRow.hidden = !two;
    rotBtn.setAttribute('aria-pressed', set.rotate ? 'true' : 'false');
    ftfBtn.setAttribute('aria-pressed', set.ftf ? 'true' : 'false');
    threatSeg.querySelectorAll('.btn').forEach(function (bt) { bt.setAttribute('aria-pressed', bt.dataset.t === set.threat ? 'true' : 'false'); });
    legendEl.innerHTML = LEGEND[set.threat];
    infoEl.textContent = (cpu() ? 'Against the computer, ' + LEVEL[meta.level] + '. You are ' + SIDE[meta.you] + '.' : 'Two players.') +
      ' Elephant can take Rat: ' + (meta.ert ? 'On.' : 'Off.');
    $('ht-ert').textContent = 'Elephant can take Rat is a choice in the New game box. ' + (meta.ert ? 'On (this game): the Elephant may take the Rat on land.' :
      'Off (this game): the Elephant may not take the Rat.');
    boardEl.dataset.moves = String(st.moves.length);
    boardEl.dataset.threats = String(M.thr.length);
    if (learn) undoBtn.disabled = drawBtn.disabled = resignBtn.disabled = pauseBtn.disabled = true;
    paint(performance.now());
    kick();
    if (learn) learn.update();
  }

  // ---- play ----
  var toast = FaceToFace.toast();
  function tap(idx) {
    if (paused || st.result) return;
    if (cpuTurn()) { toast('The computer is thinking.'); return; }
    var p = st.board[idx];
    if (sel >= 0 && X.targets(st, sel).indexOf(idx) >= 0) { play(sel, idx); return; }
    if (p && X.side(p) === st.turn) {
      sel = sel === idx ? -1 : idx;
      if (sel >= 0 && !X.targets(st, sel).length) toast('This ' + X.NAME[p.toLowerCase()] + ' has no move.');
    } else {
      if (sel >= 0) toast(whyNot(sel, idx));
      else if (p) toast(who(st.turn) + ' to move.');
      sel = -1;
    }
    render();
  }
  // A short reason for a tap on a square the picked animal cannot reach.
  function whyNot(f, t) {
    var a = st.board[f], x = st.board[t], na = X.NAME[a.toLowerCase()];
    if (X.denOf(t) === X.side(a)) return 'You may not walk into your own den.';
    if (X.water(t) && X.rankOf(a) !== 1) return 'Only the Rat may swim.';
    if (x && X.side(x) !== X.side(a)) {
      var nx = X.NAME[x.toLowerCase()];
      if (X.water(f)) return 'A Rat in the water takes nothing on land.';
      if (X.water(t)) return 'Only a Rat in the water takes a Rat in the water.';
      if (X.rankOf(a) === 8 && X.rankOf(x) === 1) return 'Elephant can take Rat is Off in this game.';
      return 'The ' + na + ' (' + X.rankOf(a) + ') cannot take the ' + nx + ' (' + X.rankOf(x) + ').';
    }
    return 'Not a legal move.';
  }
  function play(f, t) {
    var x = st.board[t], p = st.board[f], x0 = rank0(st.board, t);
    var r = X.move(st, f, t);
    sel = -1;
    if (!r) { toast('Not a legal move.'); render(); return; }
    focusView = view(t);
    var now = performance.now(), still = calm();
    if (!still) {
      var dur = r.jump ? 620 : 240;
      anim = { f: f, t: t, p: p, x: x, x0: x0, jump: r.jump, t0: now, dur: dur };
      if (x) fxs.push({ type: 'pop', i: t, p: x, t0: now + dur, dur: 550 });
      fxs.push({ type: 'land', i: t, t0: now + dur, dur: 160 });
    } else anim = null;
    if (X.trapOf(t) && X.trapOf(t) !== X.side(p)) fxs.push({ type: 'trap', i: t, t0: now + (anim ? anim.dur : 0), dur: 1200 });
    save();
    render();
    tell(st.moves[st.moves.length - 1], r.jump);
    var wait = 0;
    if (effects() && x && window.FX) FX.vibrate(15);
    if (st.result && st.result.winner && effects()) {
      var won = st.result;
      wait = 1300;
      // The banner waits for the slide. A new game, Learn or Undo in that gap replaces st.result: then no banner (like finish's show).
      later(function () {
        if (st.result !== won) return;
        FaceToFace.badge(boardEl, won.reason === 'den' ? 'Into the den!' : winLine(won.winner), { place: 'over', ms: 1100, cls: 'ac-win' });
      }, anim ? anim.dur : 0);
    }
    if (st.result) finish(wait);
    else if (cpuTurn()) startThink();
  }
  function later(fn, ms) { if (ms) setTimeout(fn, ms); else fn(); }
  // Screen-reader words: the move, then (for the player to move) what can be taken.
  function tell(m, jump) {
    var w = pieceName(m.p) + (m.x ? ' takes ' + pieceName(m.x) + ' on ' : jump ? ' jumps the river to ' : ' to ') + X.where(m.t) + '.';
    if (X.trapOf(m.t) && X.trapOf(m.t) !== X.side(m.p)) w += ' It is in a trap: its rank is 0.';
    if (M.thr.length) {
      var you = cpu() ? 'your' : SIDE[st.turn] + "'s";
      w += ' ' + M.thr.length + ' of ' + you + ' animals can be taken: ' + M.thr.map(function (x) {
        return X.NAME[st.board[x.i].toLowerCase()] + ' on ' + X.where(x.i) + ' by ' + x.by.map(function (j) { return X.NAME[st.board[j].toLowerCase()] + ' on ' + X.where(j); }).join(' and ');
      }).join(', ') + '.';
    }
    if (M.den.length) w += ' Den in danger: ' + M.den.map(function (j) { return pieceName(st.board[j]) + ' on ' + X.where(j); }).join(', ') + ' can walk in.';
    sayEl.textContent = w;
  }
  function finish(wait) {
    var r = st.result;
    stopThink();
    if (learn) { render(); learn.end(); return; }
    if (!rec) {
      rec = true;
      var won = cpu() && r.winner === meta.you, lost = cpu() && r.winner && r.winner !== meta.you, ex = {
        red: r.winner === 'r' ? 1 : 0, blue: r.winner === 'b' ? 1 : 0, draws: r.winner ? 0 : 1 };
      if (won) ex[meta.level] = 1;
      Stats.record('animalchess', { result: won ? 'win' : lost ? 'loss' : 'end', score: st.moves.length, extra: ex });
    }
    save();
    render();
    $('ov-title').textContent = r.winner ? winLine(r.winner) + (cpu() && r.winner === meta.you ? '!' : '') : 'Draw';
    $('ov-text').textContent = reason(r) + ' ' + st.moves.length + (st.moves.length === 1 ? ' move.' : ' moves.');
    FaceToFace.dialog(ov);
    var show = function () { if (st.result !== r) return; ov.classList.add('show'); $('ov-new').focus(); };
    if (wait) setTimeout(show, wait); else show();
  }

  // ---- the computer ----
  function moveList() { return st.moves.map(function (m) { return [m.f, m.t]; }); }
  function getWorker() {
    if (worker || workerBad || typeof Worker === 'undefined') return worker;
    try {
      worker = new Worker('animalchess-worker.js');
      worker.onmessage = function (e) { answer(e.data.id, e.data.m); };
      worker.onerror = function () { workerBad = true; worker = null; if (think.on) runHere(think.id); };
    } catch (e) { workerBad = true; worker = null; }
    return worker;
  }
  function startThink() {
    if (!cpuTurn() || paused) return;
    if (learn) {
      var lm = learn.reply(), lid = ++think.id;
      if (lm) setTimeout(function () { if (learn && lid === think.id && cpuTurn()) play(lm[0], lm[1]); }, calm() ? 350 : 700);
      return;
    }
    var id = ++think.id;
    think.on = true; think.t0 = Date.now(); think.n = st.moves.length;
    render();
    var w = getWorker();
    if (w) w.postMessage({ id: id, moves: moveList(), level: meta.level, ert: meta.ert });
    else runHere(id);
  }
  function runHere(id) {
    setTimeout(function () {
      if (id !== think.id || !think.on) return;
      var r = X.think(X.replay(moveList(), { ert: meta.ert }), { level: meta.level });
      answer(id, r && [r.f, r.t]);
    }, 30);
  }
  function answer(id, m) {
    if (id !== think.id || !think.on || st.moves.length !== think.n) return;
    // A short pause, so the reply does not land while your own move is still moving.
    var wait = Math.max(0, (anim ? 700 : 350) - (Date.now() - think.t0));
    setTimeout(function () {
      if (id !== think.id || !think.on) return;
      think.on = false;
      if (!m || X.targets(st, m[0]).indexOf(m[1]) < 0) { render(); return; }
      play(m[0], m[1]);
    }, wait);
  }
  function stopThink() { think.id++; think.on = false; }

  // ---- buttons ----
  function inProgress() { return !learn && st.moves.length > 0 && !st.result; }
  function setPaused(v) {
    if (v && !inProgress()) return;
    if (!v && !paused) return;
    paused = v; sel = -1;
    if (paused) stopThink();
    save(); render();
    (paused ? $('resume') : pauseBtn).focus({ preventScroll: true });
    if (!paused) startThink();
  }
  function newGame(m) {
    stopThink();
    learn = null;
    meta = m; st = X.create(null, { ert: m.ert }); sel = -1; paused = false; rec = false; anim = null; fxs = [];
    ov.classList.remove('show');
    focusView = 59;
    save(); render();
    startThink();
  }

  var pick = {};
  function openSetup() {
    pick = { mode: set.mode, level: set.level, you: set.you, ert: set.ert ? '1' : '0' };
    drawSetup();
    setupEl.classList.add('show');
    var on = setupEl.querySelector('.btn[aria-pressed="true"]');
    (on || $('su-go')).focus();
  }
  function drawSetup() {
    setupEl.querySelectorAll('.seg .btn').forEach(function (bt) {
      bt.setAttribute('aria-pressed', String(pick[bt.dataset.k]) === bt.dataset.v ? 'true' : 'false');
    });
    $('su-cpu').hidden = pick.mode !== 'cpu';
    $('su-ert-note').textContent = pick.ert === '1' ? 'On: the main rule. The Elephant may take the Rat on land.' : 'Off: the Elephant may not take the Rat.';
  }
  setupEl.addEventListener('click', function (e) {
    var bt = e.target.closest('.seg .btn');
    if (!bt) return;
    pick[bt.dataset.k] = bt.dataset.v;
    drawSetup();
  });
  $('su-go').addEventListener('click', function () {
    if (inProgress() && !window.confirm('Start a new game? This game will be lost.')) return;
    set.mode = pick.mode; set.level = pick.level; set.you = pick.you; set.ert = pick.ert === '1';
    saveSet();
    setupEl.classList.remove('show');
    newGame({ mode: set.mode, level: set.level, you: set.you, ert: set.ert });
  });
  $('su-x').addEventListener('click', function () { setupEl.classList.remove('show'); newBtn.focus(); });

  boardEl.addEventListener('click', function (e) {
    var b = e.target.closest('.sq');
    if (!b) return;
    focusView = view(+b.dataset.i);
    tap(+b.dataset.i);
    sqs[+b.dataset.i].focus({ preventScroll: true });
  });
  boardEl.addEventListener('keydown', function (e) {
    var d = { ArrowUp: -7, ArrowDown: 7, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    var v = focusView + d;
    if (v < 0 || v > 62 || (Math.abs(d) === 1 && Math.floor(v / 7) !== Math.floor(focusView / 7))) return;
    focusView = v;
    render();
    sqs[flipped() ? 62 - v : v].focus();
  });
  undoBtn.addEventListener('click', function () {
    anim = null; fxs = [];
    if (!cpu()) { if (X.undo(st)) { sel = -1; save(); render(); } return; }
    stopThink();
    var any = false;
    while (st.moves.length && (!any || st.turn !== meta.you)) { X.undo(st); any = true; }
    sel = -1; save(); render();
    startThink();
  });
  newBtn.addEventListener('click', openSetup);
  drawBtn.addEventListener('click', function () {
    if (cpu()) {
      // The computer takes a draw only when it stands clearly worse.
      if (X.score(st, meta.you === 'r' ? 'b' : 'r') <= -150) { X.agreeDraw(st); finish(); } else toast('The computer says no. Play on.');
      return;
    }
    var a = SIDE[st.turn], o = SIDE[st.turn === 'r' ? 'b' : 'r'];
    if (!window.confirm(a + ' offers a draw. ' + o + ', do you accept?')) return;
    X.agreeDraw(st); finish();
  });
  resignBtn.addEventListener('click', function () {
    var s = cpu() ? meta.you : st.turn, o = s === 'r' ? 'b' : 'r';
    if (!window.confirm(cpu() ? 'Resign this game? The computer wins.' : SIDE[s] + ': resign this game? ' + SIDE[o] + ' wins.')) return;
    X.resign(st, s); finish();
  });
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  $('resume').addEventListener('click', function () { setPaused(false); });
  $('ov-new').addEventListener('click', function () { ov.classList.remove('show'); openSetup(); });
  $('ov-close').addEventListener('click', function () { ov.classList.remove('show'); newBtn.focus(); });
  rotBtn.addEventListener('click', function () { set.rotate = !set.rotate; if (set.rotate) set.ftf = false; saveSet(); render(); });
  ftfBtn.addEventListener('click', function () { set.ftf = !set.ftf; if (set.ftf) set.rotate = false; saveSet(); render(); });
  threatSeg.addEventListener('click', function (e) {
    var bt = e.target.closest('.btn');
    if (!bt) return;
    set.threat = bt.dataset.t; saveSet(); render();
  });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && setupEl.classList.contains('show')) { setupEl.classList.remove('show'); return; }
    if (e.key === 'Escape' && ov.classList.contains('show')) { ov.classList.remove('show'); return; }
    if (setupEl.classList.contains('show')) return;
    if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && paused)) { e.preventDefault(); setPaused(!paused); }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && inProgress()) setPaused(true); });
  window.addEventListener('resize', fit);
  if (window.matchMedia) {
    var dm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (dm.addEventListener) dm.addEventListener('change', function () { render(); });
  }

  // The tiny board in How to play: the start position.
  function mini() {
    var c = $('mini'), g = D.fit(c, 168, 216), gg = D.G(24, 0, 0, false), b0 = X.create().board;
    c.style.width = c.style.height = '';
    D.board(g, gg);
    b0.forEach(function (p, k) { if (!p) return; var q = D.xy(gg, k % 7, 8 - Math.floor(k / 7)); D.piece(g, q[0], q[1], 24, X.side(p), kind(p)); });
  }

  function fresh() {
    var h = load();
    if (!h) { meta = { mode: 'two', level: set.level, you: set.you, ert: set.ert }; st = X.create(null, { ert: set.ert }); }
    return h;
  }
  var had = fresh();
  fit();
  mini();
  render();
  // Learn to play (animalchess-learn.js): the real board from a set position, you (Red) against a set Blue.
  var offered = window.ACLearn && ACLearn.init({
    start: function (fen, hooks) {
      stopThink();
      learn = hooks; meta = { mode: 'cpu', level: 'easy', you: 'r', ert: true }; st = X.create(fen, { ert: true });
      sel = -1; paused = false; rec = true; anim = null; fxs = []; focusView = 59;
      ov.classList.remove('show'); setupEl.classList.remove('show');
      render();
    },
    stop: function (setup) {
      if (!learn && !setup) return;
      learn = null; stopThink(); sel = -1; anim = null; fxs = [];
      var h = fresh();
      render();
      if (setup || !h) openSetup(); else startThink();
    },
    st: function () { return st; }, sel: function () { return sel; }, square: function (i) { return sqs[i]; }
  }, !had);
  if (st.result && !rec) finish();
  else if (!had && !offered) openSetup();
  else startThink();
  // For the browser test.
  window.AnimalChessUI = { get st() { return st; }, get meta() { return meta; }, get thinking() { return think.on; }, get paused() { return paused; },
    get marks() { return M; }, get anim() { return anim; } };
})();
