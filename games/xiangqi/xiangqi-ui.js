// Chinese chess UI: two players on one device, or against the computer (Easy / Medium / Hard,
// in a Web Worker). Tap a piece, then a marked point. Undo, offer a draw, resign, new game,
// pause. Saved after every move (og.xiangqi.v1, the move list) and reopened paused.
// View (two players): fixed, "Rotate each turn" (the board turns so the player to move sees it
// from their side) or "Face-to-face" (board fixed, the top player's pieces drawn upside down).
(function () {
  'use strict';
  var KEY = 'og.xiangqi.v1', SET_KEY = 'og.xiangqi.settings';
  var X = Xiangqi;
  var $ = function (id) { return document.getElementById(id); };
  var main = $('xq'), boardEl = $('board'), panel = $('panel'), pnText = $('pn-text');
  var turnEl = $('turn'), turnTop = $('turn-top'), trayTop = $('tray-top'), trayBot = $('tray-bot');
  var pauseBtn = $('pause'), undoBtn = $('undo'), drawBtn = $('draw'), resignBtn = $('resign'), newBtn = $('new');
  var rotBtn = $('rotate'), ftfBtn = $('ftf'), viewRow = $('view'), ov = $('overlay'), setupEl = $('setup'), infoEl = $('info');
  var SIDE = { r: 'Red', b: 'Black' }, LEVEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var FILES = 'abcdefghi';
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';

  // meta: how this game is played (mode 'two' or 'cpu', level, you = 'r' or 'b').
  var st, meta, sel = -1, paused = false, rec = false, focusView = 85;
  var think = { id: 0, on: false }, worker = null, workerBad = false;
  var set = { rotate: false, ftf: false, mode: 'two', level: 'medium', you: 'r' };
  var s0 = null;
  try {
    s0 = JSON.parse(localStorage.getItem(SET_KEY));
    if (s0) {
      set.rotate = !!s0.rotate;
      if (s0.mode === 'cpu') set.mode = 'cpu';
      if (LEVEL[s0.level]) set.level = s0.level;
      if (s0.you === 'b') set.you = 'b';
    }
  } catch (e) { s0 = null; }
  // Face-to-face is ON until the player saves another choice.
  set.ftf = FaceToFace.initial(s0);
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }

  function cpu() { return meta.mode === 'cpu'; }
  function cpuTurn() { return cpu() && !st.result && st.turn !== meta.you; }

  // Exit (js/app.js): every move is already saved; save once more on the way out.
  document.addEventListener('og:exit', function () { stopThink(); save(); });
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        mode: meta.mode, level: meta.level, you: meta.you,
        moves: st.moves.map(function (m) { return [m.f, m.t]; }), result: st.result, paused: paused, rec: rec
      }));
    } catch (e) { /* storage full or blocked */ }
  }
  // Saves from before v1.65.0 have no mode: they are two-player games.
  function load() {
    try {
      var g = JSON.parse(localStorage.getItem(KEY));
      if (!g || !Array.isArray(g.moves)) return false;
      var s = X.replay(g.moves);
      if (s.moves.length !== g.moves.length) return false;  // corrupt: start fresh
      // Resign and agreed draws are not in the move list.
      if (!s.result && g.result && (g.result.reason === 'resign' || g.result.reason === 'agreed')) s.result = g.result;
      st = s;
      meta = { mode: g.mode === 'cpu' ? 'cpu' : 'two', level: LEVEL[g.level] ? g.level : 'medium', you: g.you === 'b' ? 'b' : 'r' };
      rec = !!g.rec;
      // A game in progress always opens paused, like Sudoku.
      paused = !st.result && st.moves.length > 0;
      return true;
    } catch (e) { return false; }
  }

  // ---- board drawing ----
  function lines() {
    var P = function (c, r) { return (5 + 10 * c) + ',' + (5 + 10 * r); }, d = '', mk = '', i;
    for (i = 0; i < 10; i++) d += 'M' + P(0, i) + 'H85';
    for (i = 1; i < 8; i++) d += 'M' + P(i, 0) + 'V45M' + P(i, 5) + 'V95';
    d += 'M' + P(3, 0) + 'L' + P(5, 2) + 'M' + P(5, 0) + 'L' + P(3, 2) + 'M' + P(3, 7) + 'L' + P(5, 9) + 'M' + P(5, 7) + 'L' + P(3, 9);
    // Small corner marks where the cannons and soldiers start.
    [[1, 2], [7, 2], [1, 7], [7, 7], [0, 3], [2, 3], [4, 3], [6, 3], [8, 3], [0, 6], [2, 6], [4, 6], [6, 6], [8, 6]].forEach(function (p) {
      var x = 5 + 10 * p[0], y = 5 + 10 * p[1];
      [-1, 1].forEach(function (sx) {
        if ((p[0] === 0 && sx < 0) || (p[0] === 8 && sx > 0)) return;
        [-1, 1].forEach(function (sy) {
          mk += 'M' + (x + sx * 3.4) + ',' + (y + sy * 1.2) + 'H' + (x + sx * 1.2) + 'V' + (y + sy * 3.4);
        });
      });
    });
    return '<svg class="lines" viewBox="0 0 90 100" aria-hidden="true">' +
      '<rect class="ln frame" x="5" y="5" width="80" height="90"/><path class="ln" d="' + d + '"/><path class="ln mk" d="' + mk + '"/>' +
      '<text x="25" y="51.8" text-anchor="middle">楚　河</text><text x="65" y="51.8" text-anchor="middle">漢　界</text></svg>';
  }
  boardEl.innerHTML = lines();
  var pts = [];
  for (var i = 0; i < 90; i++) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pt'; b.tabIndex = -1; b.dataset.i = String(i);
    boardEl.appendChild(b);
    pts.push(b);
  }

  // Against the computer the board is fixed with your side at the bottom.
  function flipped() { return cpu() ? meta.you === 'b' : set.rotate && st.turn === 'b'; }
  function view(i) { return flipped() ? 89 - i : i; }
  function disc(p) {
    var el = document.createElement('span');
    el.className = 'pc ' + X.side(p);
    el.innerHTML = '<i></i>';
    el.firstChild.textContent = X.GLYPH[p];
    el.setAttribute('aria-hidden', 'true');
    return el;
  }
  function pieceName(p) { return SIDE[X.side(p)] + ' ' + X.NAME[p.toLowerCase()]; }
  function where(i) { return FILES[i % 9] + (10 - Math.floor(i / 9)); }

  function render() {
    var fl = flipped(), over = !!st.result, two = !cpu(), ftf = two && set.ftf;
    var tg = sel >= 0 ? X.targets(st, sel) : [];
    var last = st.moves[st.moves.length - 1];
    var chk = !over && X.inCheck(st.board, st.turn) ? st.board.indexOf(st.turn === 'r' ? 'K' : 'k') : -1;
    main.classList.toggle('ftf', ftf);
    FaceToFace.apply(ftf);
    main.classList.toggle('flipped', fl);
    boardEl.dataset.flipped = fl ? '1' : '0';
    pts.forEach(function (el, idx) {
      var v = view(idx), p = st.board[idx], t = tg.indexOf(idx) >= 0;
      el.style.left = (v % 9) * 100 / 9 + '%';
      el.style.top = Math.floor(v / 9) * 10 + '%';
      el.textContent = '';
      if (p) el.appendChild(disc(p));
      el.className = 'pt' + (idx === sel ? ' sel' : '') + (t ? ' tgt' + (p ? ' cap' : '') : '') +
        (last && (idx === last.f || idx === last.t) ? ' last' : '') + (idx === chk ? ' check' : '');
      el.tabIndex = v === focusView ? 0 : -1;
      el.setAttribute('aria-label', (p ? pieceName(p) : 'empty') + ', ' + where(idx) +
        (idx === sel ? ', selected' : '') + (t ? (p ? ', capture' : ', move here') : ''));
    });
    // Each tray holds what the player on that edge has taken.
    var top = fl ? 'r' : 'b';
    fillTray(trayTop, top);
    fillTray(trayBot, top === 'r' ? 'b' : 'r');
    trayTop.classList.add('flip');

    var line = turnLine();
    turnEl.className = 'turn ' + (over ? (st.result.winner || '') : st.turn);
    turnEl.innerHTML = line;
    turnTop.className = turnEl.className + ' top-turn';
    turnTop.innerHTML = line;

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
    infoEl.textContent = cpu() ? 'Against the computer, ' + LEVEL[meta.level] + '. You are ' + SIDE[meta.you] + '.' : 'Two players.';
    boardEl.dataset.moves = String(st.moves.length);
  }
  function who(s) { return cpu() ? (s === meta.you ? 'You (' + SIDE[s] + ')' : 'Computer') : SIDE[s]; }
  function fillTray(el, s) {
    el.textContent = '';
    var got = st.moves.filter(function (m) { return m.x && X.side(m.p) === s; }).map(function (m) { return m.x; });
    el.setAttribute('aria-label', SIDE[s] + ' has taken: ' + (got.length ? got.map(pieceName).join(', ') : 'nothing'));
    el.dataset.side = s;
    got.forEach(function (p) { el.appendChild(disc(p)); });
  }
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function winLine(w) { return cpu() ? (w === meta.you ? 'You win' : 'Computer wins') : SIDE[w] + ' wins'; }
  function turnLine() {
    var r = st.result;
    if (r) {
      var head = r.winner ? winLine(r.winner) : 'Draw';
      return (r.winner ? '<span class="dot"></span>' : '') + esc(head) + ' <span class="over">' + esc(reason(r)) + '</span>';
    }
    var chk = X.inCheck(st.board, st.turn);
    return '<span class="dot"></span>' + esc(who(st.turn)) + ' to move' + (chk ? ' <span class="chk">Check</span>' : '') +
      (think.on ? ' <span class="think">Thinking…</span>' : '');
  }
  function reason(r) {
    var loser = r.winner ? who(r.winner === 'r' ? 'b' : 'r') : '';
    return { checkmate: 'Checkmate.', stalemate: loser + ' cannot move.', resign: loser + ' resigned.',
      repetition: 'Same position 3 times.', agreed: 'Draw agreed.' }[r.reason] || '';
  }

  // ---- play ----
  // Face-to-face: the same words at the top, upside down, for Player 2 (js/facetoface.js).
  var toast = FaceToFace.toast();

  function tap(idx) {
    if (paused || st.result) return;
    if (cpuTurn()) { toast('The computer is thinking.'); return; }
    var p = st.board[idx];
    if (sel >= 0 && X.targets(st, sel).indexOf(idx) >= 0) { play(sel, idx); return; }
    if (p && X.side(p) === st.turn) {
      sel = sel === idx ? -1 : idx;
      if (sel >= 0 && !X.targets(st, sel).length) toast('This ' + X.NAME[p.toLowerCase()] + ' has no legal move.');
    } else {
      if (sel >= 0) toast('Not a legal move.');
      else if (p) toast(who(st.turn) + ' to move.');
      sel = -1;
    }
    render();
  }
  function play(f, t) {
    var r = X.move(st, f, t);
    sel = -1;
    if (!r) { toast('Not a legal move.'); render(); return; }
    focusView = view(t);
    save();
    render();
    var banner = effects(t);
    if (st.result) finish(banner ? 1300 : 0);
    else if (cpuTurn()) startThink();
  }
  // Effects only, after the move is made and drawn: a puff on a capture, a pulse on a
  // checked general, a banner on checkmate.
  function effects(t) {
    var FX = window.FX, m = st.moves[st.moves.length - 1];
    if (!FX || !m) return;
    if (m.x) { FX.burst(pts[t], 9, 0.55); FX.pop(pts[t].querySelector('.pc'), 0.08); }
    if (st.result && st.result.reason === 'checkmate') {
      FX.vibrate(30);
      return !!FaceToFace.badge(boardEl, 'Checkmate', { place: 'over', ms: 1100 });
    } else if (!st.result && X.inCheck(st.board, st.turn)) {
      var g = pts[st.board.indexOf(st.turn === 'r' ? 'K' : 'k')];
      FX.pulse(g && g.querySelector('.pc'), 3);
      FX.vibrate(15);
    }
  }
  // wait: ms before the dialog opens, so the Checkmate banner is seen first (effects only).
  function finish(wait) {
    var r = st.result;
    stopThink();
    if (!rec) {
      rec = true;
      var won = cpu() && r.winner === meta.you, lost = cpu() && r.winner && r.winner !== meta.you, ex = {
        red: r.winner === 'r' ? 1 : 0, black: r.winner === 'b' ? 1 : 0, draws: r.winner ? 0 : 1 };
      if (won) ex[meta.level] = 1;
      // Longest game stays one row ('all'); wins per level are counted in the sums.
      Stats.record('xiangqi', { result: won ? 'win' : lost ? 'loss' : 'end', score: st.moves.length, extra: ex });
    }
    save();
    render();
    $('ov-title').textContent = r.winner ? winLine(r.winner) : 'Draw';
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
      worker = new Worker('xiangqi-worker.js');
      worker.onmessage = function (e) { answer(e.data.id, e.data.m); };
      worker.onerror = function () { workerBad = true; worker = null; if (think.on) runHere(think.id); };
    } catch (e) { workerBad = true; worker = null; }
    return worker;
  }
  function startThink() {
    if (!cpuTurn() || paused) return;
    var id = ++think.id;
    think.on = true; think.t0 = Date.now(); think.n = st.moves.length;
    render();
    var w = getWorker();
    if (w) w.postMessage({ id: id, moves: moveList(), level: meta.level });
    else runHere(id);
  }
  // No worker (or it failed): think on the page, after the board is drawn.
  function runHere(id) {
    setTimeout(function () {
      if (id !== think.id || !think.on) return;
      var r = X.think(X.replay(moveList()), { level: meta.level });
      answer(id, r && [r.f, r.t]);
    }, 30);
  }
  function answer(id, m) {
    if (id !== think.id || !think.on || st.moves.length !== think.n) return;
    // A short pause, so the reply does not land in the same instant as your move.
    var wait = Math.max(0, 350 - (Date.now() - think.t0));
    setTimeout(function () {
      if (id !== think.id || !think.on) return;
      think.on = false;
      if (!m || X.targets(st, m[0]).indexOf(m[1]) < 0) { render(); return; }
      play(m[0], m[1]);
    }, wait);
  }
  function stopThink() { think.id++; think.on = false; }

  // ---- buttons ----
  function inProgress() { return st.moves.length > 0 && !st.result; }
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
    meta = m; st = X.create(); sel = -1; paused = false; rec = false;
    ov.classList.remove('show');
    focusView = 85;
    save(); render();
    startThink();
  }

  // New game box: the last choices are kept in og.xiangqi.settings.
  var pick = {};
  function openSetup() {
    pick = { mode: set.mode, level: set.level, you: set.you };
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
  }
  setupEl.addEventListener('click', function (e) {
    var bt = e.target.closest('.seg .btn');
    if (!bt) return;
    pick[bt.dataset.k] = bt.dataset.v;
    drawSetup();
  });
  $('su-go').addEventListener('click', function () {
    if (inProgress() && !window.confirm('Start a new game? This game will be lost.')) return;
    set.mode = pick.mode; set.level = pick.level; set.you = pick.you;
    saveSet();
    setupEl.classList.remove('show');
    newGame({ mode: set.mode, level: set.level, you: set.you });
  });
  $('su-x').addEventListener('click', function () { setupEl.classList.remove('show'); newBtn.focus(); });

  boardEl.addEventListener('click', function (e) {
    var b = e.target.closest('.pt');
    if (!b) return;
    focusView = view(+b.dataset.i);
    tap(+b.dataset.i);
    pts[+b.dataset.i].focus({ preventScroll: true });
  });
  // Arrow keys move between points (in screen order); Enter or Space taps.
  boardEl.addEventListener('keydown', function (e) {
    var d = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    var v = focusView + d;
    if (v < 0 || v > 89 || (Math.abs(d) === 1 && Math.floor(v / 9) !== Math.floor(focusView / 9))) return;
    focusView = v;
    render();
    pts[flipped() ? 89 - v : v].focus();
  });
  undoBtn.addEventListener('click', function () {
    if (!cpu()) { if (X.undo(st)) { sel = -1; save(); render(); } return; }
    stopThink();
    // Back to your own turn: your last move and the computer's reply.
    var any = false;
    while (st.moves.length && (!any || st.turn !== meta.you)) { X.undo(st); any = true; }
    sel = -1; save(); render();
    startThink();
  });
  newBtn.addEventListener('click', openSetup);
  drawBtn.addEventListener('click', function () {
    if (cpu()) {
      // The computer takes a draw only when it stands clearly worse (by more than a soldier).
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
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && setupEl.classList.contains('show')) { setupEl.classList.remove('show'); return; }
    if (e.key === 'Escape' && ov.classList.contains('show')) { ov.classList.remove('show'); return; }
    if (setupEl.classList.contains('show')) return;
    if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && paused)) { e.preventDefault(); setPaused(!paused); }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && inProgress()) setPaused(true); });

  var had = load();
  if (!had) { meta = { mode: 'two', level: set.level, you: set.you }; st = X.create(); }
  render();
  if (st.result && !rec) finish();
  else if (!had) openSetup();
  else startThink();
  // For the browser test.
  window.XiangqiUI = { get st() { return st; }, get meta() { return meta; }, get thinking() { return think.on; }, get paused() { return paused; } };
})();
