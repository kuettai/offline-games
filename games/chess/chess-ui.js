// Chess UI: two players on one phone, or against the computer (Easy / Medium / Hard, in a Web
// Worker). Tap a piece, then a marked square. Undo, offer a draw, resign, new game, pause.
// Saved after every move (og.chess.v1, the move tokens) and reopened paused.
// View (two players): fixed, "Rotate each turn" or "Face-to-face" (Black drawn upside down).
(function () {
  'use strict';
  var KEY = 'og.chess.v1', SET_KEY = 'og.chess.settings';
  var C = Chess;
  var $ = function (id) { return document.getElementById(id); };
  var main = $('ch'), boardEl = $('board'), panel = $('panel'), pnText = $('pn-text');
  var turnEl = $('turn'), turnTop = $('turn-top'), trayTop = $('tray-top'), trayBot = $('tray-bot');
  var pauseBtn = $('pause'), undoBtn = $('undo'), drawBtn = $('draw'), resignBtn = $('resign'), newBtn = $('new');
  var rotBtn = $('rotate'), ftfBtn = $('ftf'), viewRow = $('view'), ov = $('overlay'), setupEl = $('setup');
  var promoEl = $('promo'), promoRow = $('promo-row'), movesEl = $('moves'), infoEl = $('info');
  var SIDE = { w: 'White', b: 'Black' }, LEVEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var CODE = ['', 'p', 'n', 'b', 'r', 'q', 'k'];

  // meta: how this game is played. n: the Shuffled start number (0-959), or null.
  var g, meta, sel = -1, paused = false, rec = false, focusView = 52, promoFor = null;
  var think = { id: 0, on: false }, worker = null, workerBad = false;
  var set = { rotate: false, ftf: false, mode: 'two', level: 'medium', you: 'w', shuffle: false };
  var s0 = null;
  try {
    s0 = JSON.parse(localStorage.getItem(SET_KEY));
    if (s0) {
      set.rotate = !!s0.rotate;
      if (s0.mode === 'cpu') set.mode = 'cpu';
      if (LEVEL[s0.level]) set.level = s0.level;
      if (s0.you === 'b') set.you = 'b';
      set.shuffle = !!s0.shuffle;
    }
  } catch (e) { s0 = null; }
  set.ftf = FaceToFace.initial(s0);
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }

  function startFen(m) { return m.n == null ? C.START : C.shuffled(m.n); }
  function cpu() { return meta.mode === 'cpu'; }
  function turn() { return g.pos.turn ? 'b' : 'w'; }
  function cpuTurn() { return cpu() && !g.result && turn() !== meta.you; }

  document.addEventListener('og:exit', function () { stopThink(); save(); });
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 1, mode: meta.mode, level: meta.level, you: meta.you, n: meta.n,
        moves: g.moves.map(function (m) { return m.tk; }), result: g.result, paused: paused, rec: rec
      }));
    } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (!s || !Array.isArray(s.moves)) return false;
      var m = { mode: s.mode === 'cpu' ? 'cpu' : 'two', level: LEVEL[s.level] ? s.level : 'medium', you: s.you === 'b' ? 'b' : 'w',
        n: typeof s.n === 'number' && s.n >= 0 && s.n < 960 ? Math.floor(s.n) : null };
      var gg = C.replay(startFen(m), s.moves);
      if (gg.moves.length !== s.moves.length) return false;   // corrupt: start fresh
      if (!gg.result && s.result && (s.result.reason === 'resign' || s.result.reason === 'agreed')) gg.result = s.result;
      g = gg; meta = m; rec = !!s.rec;
      paused = !g.result && g.moves.length > 0;
      return true;
    } catch (e) { return false; }
  }

  // ---- board ----
  var sqs = [];
  for (var v = 0; v < 64; v++) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'sq'; b.tabIndex = -1;
    b.style.left = (v % 8) * 12.5 + '%'; b.style.top = Math.floor(v / 8) * 12.5 + '%';
    boardEl.appendChild(b);
    sqs.push(b);
  }
  function flipped() { return cpu() ? meta.you === 'b' : set.rotate && turn() === 'b'; }
  function sqAt(v) { var r = v >> 3, f = v & 7; if (flipped()) { r = 7 - r; f = 7 - f; } return r * 16 + f; }
  function viewOf(sq) { var r = sq >> 4, f = sq & 7; if (flipped()) { r = 7 - r; f = 7 - f; } return r * 8 + f; }
  function pieceSvg(pc) {
    return '<svg class="pc ' + (pc & 8 ? 'b' : 'w') + '" viewBox="0 0 45 45" aria-hidden="true"><use href="#cp-' + CODE[pc & 7] + '"/></svg>';
  }
  function pieceName(pc) { return SIDE[pc & 8 ? 'b' : 'w'] + ' ' + C.NAME[pc & 7]; }

  // Legal moves of this position, and the squares each piece may go to.
  var cache = { n: -1, list: [] };
  function legalNow() {
    if (cache.n !== g.moves.length || cache.r !== g.result) cache = { n: g.moves.length, r: g.result, list: C.moves(g) };
    return cache.list;
  }
  // Moves of the piece on sq, by the square you tap. A castle can be tapped on the king's end square or on its rook.
  function targets(from) {
    var out = {};
    legalNow().forEach(function (m) {
      if (C.from(m) !== from) return;
      var fl = C.flag(m), add = function (t) { (out[t] = out[t] || []).push(m); };
      if (fl >= 3) {
        var rf = g.pos.castle[(g.pos.turn ? 2 : 0) + (fl === 4 ? 1 : 0)];
        if (C.to(m) !== from) add(C.to(m));
        if (rf !== C.to(m)) add(rf);
      } else add(C.to(m));
    });
    return out;
  }

  function render() {
    var over = !!g.result, tg = sel >= 0 ? targets(sel) : {}, two = !cpu();
    var last = g.moves[g.moves.length - 1], b = g.pos.b;
    var chk = !over && C.inCheck(g.pos) ? g.pos.king[g.pos.turn >> 3] : -1;
    if (over && g.result.reason === 'checkmate') chk = g.pos.king[g.pos.turn >> 3];
    var ftf = two && set.ftf;
    main.classList.toggle('ftf', ftf);
    FaceToFace.apply(ftf);
    var fl = flipped();
    boardEl.dataset.flipped = fl ? '1' : '0';
    for (var v = 0; v < 64; v++) {
      var sq = sqAt(v), el = sqs[v], pc = b[sq], t = !!tg[sq], r = sq >> 4, f = sq & 7;
      var cap = t && pc && (pc & 8) !== (b[sel] & 8);
      el.dataset.sq = C.name(sq);
      el.className = 'sq' + ((r + f) % 2 ? ' dk' : '') + (sq === sel ? ' sel' : '') + (t ? ' tgt' + (cap ? ' cap' : '') : '') +
        (last && (sq === last.from || sq === last.to) ? ' last' : '') + (sq === chk ? ' check' : '');
      var h = pc ? pieceSvg(pc) : '';
      if ((v & 7) === 0) h += '<span class="coord cr" aria-hidden="true">' + (8 - r) + '</span>';
      if (v >= 56) h += '<span class="coord cf" aria-hidden="true">' + 'abcdefgh'[f] + '</span>';
      if (el.innerHTML !== h) el.innerHTML = h;
      el.tabIndex = v === focusView ? 0 : -1;
      el.setAttribute('aria-label', (pc ? pieceName(pc) : 'empty') + ', ' + C.name(sq) +
        (sq === sel ? ', selected' : '') + (t ? (cap ? ', take' : ', move here') : ''));
    }
    // Each tray holds what the player on that edge has taken.
    var top = fl ? 'w' : 'b';
    fillTray(trayTop, top);
    fillTray(trayBot, top === 'w' ? 'b' : 'w');
    trayTop.classList.add('flip');

    var line = turnLine();
    turnEl.className = 'turn ' + (over ? (g.result.winner || '') : turn());
    turnEl.innerHTML = line;
    turnTop.className = turnEl.className + ' top-turn';
    turnTop.innerHTML = line;

    var mine = g.moves.some(function (m) { return !cpu() || m.side === meta.you; });
    undoBtn.disabled = paused || over || !mine;
    drawBtn.disabled = resignBtn.disabled = paused || over || !g.moves.length || think.on;
    pauseBtn.disabled = over || !g.moves.length;
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    panel.hidden = !paused;
    if (paused) pnText.textContent = 'Move ' + g.pos.full + '. ' + who(turn()) + ' to move.';
    viewRow.hidden = !two;
    rotBtn.setAttribute('aria-pressed', set.rotate ? 'true' : 'false');
    ftfBtn.setAttribute('aria-pressed', set.ftf ? 'true' : 'false');
    infoEl.textContent = (cpu() ? 'Against the computer, ' + LEVEL[meta.level] + '. You are ' + SIDE[meta.you] + '.' : 'Two players.') +
      (meta.n != null ? ' Shuffled start no. ' + meta.n + '.' : '');
    renderMoves();
    boardEl.dataset.moves = String(g.moves.length);
  }
  function who(s) { return cpu() ? (s === meta.you ? 'You (' + SIDE[s] + ')' : 'Computer') : SIDE[s]; }
  var VAL = [0, 1, 3, 3, 5, 9, 0];
  function fillTray(el, s) {
    el.textContent = '';
    var got = g.moves.filter(function (m) { return m.cap && m.side === s; }).map(function (m) { return m.cap; });
    got.sort(function (a, c) { return VAL[c & 7] - VAL[a & 7]; });
    el.setAttribute('aria-label', SIDE[s] + ' has taken: ' + (got.length ? got.map(pieceName).join(', ') : 'nothing'));
    el.dataset.side = s;
    var h = got.map(pieceSvg).join(''), mat = 0;
    g.moves.forEach(function (m) { if (m.cap) mat += (m.side === s ? 1 : -1) * VAL[m.cap & 7]; });
    g.moves.forEach(function (m) {
      var pr = C.promo(m.m);
      if (pr) mat += (m.side === s ? 1 : -1) * (VAL[pr] - 1);
    });
    if (mat > 0) h += '<span class="adv">+' + mat + '</span>';
    el.innerHTML = h;
  }
  function renderMoves() {
    var h = '', ms = g.moves, w0 = ms.length && ms[0].side === 'b' ? 1 : 0, startNo = C.parse(g.start).full;
    var items = [];
    if (w0) items.push([null, ms[0]]);
    for (var i = w0; i < ms.length; i += 2) items.push([ms[i], ms[i + 1]]);
    items.forEach(function (it, k) {
      var n = startNo + k, last = ms.length - 1;
      var cell = function (m) { return m ? '<span' + (ms.indexOf(m) === last ? ' class="cur"' : '') + '>' + esc(m.san) + '</span>' : '…'; };
      h += '<li><span class="n">' + n + '.</span> ' + cell(it[0]) + (it[1] ? ' ' + cell(it[1]) : '') + '</li>';
    });
    if (movesEl.innerHTML !== h) { movesEl.innerHTML = h; movesEl.scrollTop = movesEl.scrollHeight; }
  }
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function turnLine() {
    var r = g.result;
    if (r) {
      var head = r.winner ? (cpu() ? (r.winner === meta.you ? 'You win' : 'Computer wins') : SIDE[r.winner] + ' wins') : 'Draw';
      return (r.winner ? '<span class="dot"></span>' : '') + esc(head) + ' <span class="over">' + esc(reason(r)) + '</span>';
    }
    var chk = C.inCheck(g.pos);
    return '<span class="dot"></span>' + esc(who(turn())) + ' to move' + (chk ? ' <span class="chk">Check</span>' : '') +
      (think.on ? ' <span class="think">Thinking…</span>' : '');
  }
  function reason(r) {
    var loser = r.winner ? (r.winner === 'w' ? 'b' : 'w') : '';
    return { checkmate: 'Checkmate.', stalemate: 'Stalemate: no legal move.', resign: (loser ? who(loser) : '') + ' resigned.',
      repetition: 'Same position 3 times.', fifty: '50 moves with no pawn move or capture.',
      material: 'Too few pieces left to checkmate.', agreed: 'Draw agreed.' }[r.reason] || '';
  }

  // ---- play ----
  var toast = FaceToFace.toast();
  function canTap() { return !paused && !g.result && !cpuTurn() && promoEl.hidden; }
  function tap(sq) {
    if (!canTap()) {
      if (cpuTurn() && !paused) toast('The computer is thinking.');
      return;
    }
    var pc = g.pos.b[sq];
    if (sel >= 0) {
      var tg = targets(sel)[sq];
      if (tg) {
        if (tg.length > 1) { askPromo(tg); return; }
        play(tg[0]);
        return;
      }
    }
    if (pc && (pc & 8) === g.pos.turn) {
      sel = sel === sq ? -1 : sq;
      if (sel >= 0 && !Object.keys(targets(sel)).length) toast('This ' + C.NAME[pc & 7] + ' has no legal move.');
    } else {
      if (sel >= 0) toast('Not a legal move.');
      else if (pc) toast(who(turn()) + ' to move.');
      sel = -1;
    }
    render();
  }
  function askPromo(list) {
    promoFor = list;
    promoRow.textContent = '';
    [5, 4, 3, 2].forEach(function (t) {
      var m = list.filter(function (x) { return C.promo(x) === t; })[0];
      if (!m) return;
      var bt = document.createElement('button');
      bt.type = 'button'; bt.className = 'btn'; bt.dataset.p = CODE[t];
      bt.setAttribute('aria-label', C.NAME[t]);
      bt.innerHTML = pieceSvg(t | g.pos.turn);
      bt.addEventListener('click', function () { promoEl.hidden = true; promoFor = null; play(m); });
      promoRow.appendChild(bt);
    });
    promoEl.classList.toggle('flip', !cpu() && set.ftf && turn() === 'b');
    promoEl.hidden = false;
    promoRow.firstChild.focus({ preventScroll: true });
  }
  function closePromo() { promoEl.hidden = true; promoFor = null; sel = -1; render(); }
  function play(m) {
    var r = C.play(g, m);
    sel = -1;
    if (!r) { toast('Not a legal move.'); render(); return; }
    focusView = viewOf(r.to);
    save();
    render();
    var banner = effects(r);
    if (g.result) finish(banner ? 1300 : 0);
    else if (cpuTurn()) startThink();
  }
  function effects(r) {
    var FX = window.FX;
    if (!FX) return false;
    var el = sqs[viewOf(r.to)];
    if (r.cap) { FX.burst(el, 9, 0.55); FX.pop(el.querySelector('.pc'), 0.08); }
    if (g.result && g.result.reason === 'checkmate') {
      FX.vibrate(30);
      return !!FaceToFace.badge(boardEl, 'Checkmate', { place: 'over', ms: 1100 });
    } else if (!g.result && C.inCheck(g.pos)) {
      FX.pulse(sqs[viewOf(g.pos.king[g.pos.turn >> 3])].querySelector('.pc'), 3);
      FX.vibrate(15);
    }
    return false;
  }
  function finish(wait) {
    var r = g.result;
    stopThink();
    if (!rec) {
      rec = true;
      var won = cpu() && r.winner === meta.you, lost = cpu() && r.winner && r.winner !== meta.you, ex = {
        white: r.winner === 'w' ? 1 : 0, black: r.winner === 'b' ? 1 : 0, draws: r.winner ? 0 : 1 };
      if (won) ex[meta.level] = 1;
      Stats.record('chess', { result: won ? 'win' : lost ? 'loss' : 'end', score: g.pos.full, level: cpu() ? meta.level : 'two', extra: ex });
    }
    save();
    render();
    $('ov-title').textContent = r.winner ? (cpu() ? (r.winner === meta.you ? 'You win' : 'Computer wins') : SIDE[r.winner] + ' wins') : 'Draw';
    $('ov-text').textContent = reason(r) + ' ' + g.moves.length + (g.moves.length === 1 ? ' move.' : ' moves.');
    FaceToFace.dialog(ov);
    var show = function () { if (g.result !== r) return; ov.classList.add('show'); $('ov-new').focus(); };
    if (wait) setTimeout(show, wait); else show();
  }

  // ---- the computer ----
  function getWorker() {
    if (worker || workerBad || typeof Worker === 'undefined') return worker;
    try {
      worker = new Worker('chess-worker.js');
      worker.onmessage = function (e) { answer(e.data.id, e.data.tk); };
      worker.onerror = function () { workerBad = true; worker = null; if (think.on) runHere(think.id); };
    } catch (e) { workerBad = true; worker = null; }
    return worker;
  }
  function startThink() {
    if (!cpuTurn() || paused) return;
    var id = ++think.id;
    think.on = true; think.t0 = Date.now(); think.n = g.moves.length;
    render();
    var w = getWorker();
    if (w) w.postMessage({ id: id, start: g.start, moves: g.moves.map(function (m) { return m.tk; }), level: meta.level });
    else runHere(id);
  }
  // No worker (or it failed): think on the page, after the board is drawn.
  function runHere(id) {
    setTimeout(function () {
      if (id !== think.id || !think.on) return;
      var r = C.think(C.replay(g.start, g.moves.map(function (m) { return m.tk; })), { level: meta.level });
      answer(id, r && r.tk);
    }, 30);
  }
  function answer(id, tk) {
    if (id !== think.id || !think.on || g.moves.length !== think.n) return;
    // A short pause, so the reply does not land in the same instant as your move.
    var wait = Math.max(0, 350 - (Date.now() - think.t0));
    setTimeout(function () {
      if (id !== think.id || !think.on) return;
      think.on = false;
      var m = tk && C.find(g, tk);
      if (!m) { render(); return; }
      play(m);
    }, wait);
  }
  function stopThink() { think.id++; think.on = false; }

  // ---- buttons ----
  function inProgress() { return g.moves.length > 0 && !g.result; }
  function setPaused(v) {
    if (v && !inProgress()) return;
    if (!v && !paused) return;
    paused = v; sel = -1;
    if (paused) { stopThink(); promoEl.hidden = true; }
    save(); render();
    (paused ? $('resume') : pauseBtn).focus({ preventScroll: true });
    if (!paused) startThink();
  }
  function newGame(m) {
    stopThink();
    meta = m; g = C.create(startFen(m)); sel = -1; paused = false; rec = false;
    promoEl.hidden = true;
    ov.classList.remove('show');
    focusView = meta.mode === 'cpu' && meta.you === 'b' ? 52 : 52;
    save(); render();
    startThink();
  }
  function pickNumber() { var n; do { n = Math.floor(Math.random() * 960); } while (n === 518); return n; }

  // New game box: the last choices are kept in og.chess.settings.
  var pick = {};
  function openSetup() {
    pick = { mode: set.mode, level: set.level, you: set.you, shuffle: set.shuffle ? '1' : '0' };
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
    set.mode = pick.mode; set.level = pick.level; set.you = pick.you; set.shuffle = pick.shuffle === '1';
    saveSet();
    setupEl.classList.remove('show');
    newGame({ mode: set.mode, level: set.level, you: set.you, n: set.shuffle ? pickNumber() : null });
  });
  $('su-x').addEventListener('click', function () { setupEl.classList.remove('show'); newBtn.focus(); });

  boardEl.addEventListener('click', function (e) {
    var bt = e.target.closest('.sq');
    if (!bt) return;
    var v = sqs.indexOf(bt);
    focusView = v;
    tap(sqAt(v));
    sqs[v].focus({ preventScroll: true });
  });
  boardEl.addEventListener('keydown', function (e) {
    var d = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    var v = focusView + d;
    if (v < 0 || v > 63 || (Math.abs(d) === 1 && (v >> 3) !== (focusView >> 3))) return;
    focusView = v;
    render();
    sqs[v].focus();
  });
  undoBtn.addEventListener('click', function () {
    if (!cpu()) { if (C.undo(g)) { sel = -1; save(); render(); } return; }
    stopThink();
    // Back to your own turn: your last move and the computer's reply.
    var any = false;
    while (g.moves.length && (!any || turn() !== meta.you)) { C.undo(g); any = true; }
    sel = -1; save(); render();
    startThink();
  });
  newBtn.addEventListener('click', openSetup);
  drawBtn.addEventListener('click', function () {
    if (cpu()) {
      // The computer takes a draw only when it stands worse.
      if (C.evaluate(g.pos) >= 60) { C.agreeDraw(g); finish(); } else toast('The computer says no. Play on.');
      return;
    }
    var a = SIDE[turn()], o = SIDE[turn() === 'w' ? 'b' : 'w'];
    if (!window.confirm(a + ' offers a draw. ' + o + ', do you accept?')) return;
    C.agreeDraw(g); finish();
  });
  resignBtn.addEventListener('click', function () {
    var s = cpu() ? meta.you : turn(), o = s === 'w' ? 'b' : 'w';
    if (!window.confirm((cpu() ? 'Resign this game? The computer wins.' : SIDE[s] + ': resign this game? ' + SIDE[o] + ' wins.'))) return;
    C.resign(g, s); finish();
  });
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  $('resume').addEventListener('click', function () { setPaused(false); });
  $('promo-x').addEventListener('click', closePromo);
  $('ov-new').addEventListener('click', function () { ov.classList.remove('show'); openSetup(); });
  $('ov-close').addEventListener('click', function () { ov.classList.remove('show'); newBtn.focus(); });
  rotBtn.addEventListener('click', function () { set.rotate = !set.rotate; if (set.rotate) set.ftf = false; saveSet(); render(); });
  ftfBtn.addEventListener('click', function () { set.ftf = !set.ftf; if (set.ftf) set.rotate = false; saveSet(); render(); });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && setupEl.classList.contains('show')) { setupEl.classList.remove('show'); return; }
    if (e.key === 'Escape' && ov.classList.contains('show')) { ov.classList.remove('show'); return; }
    if (e.key === 'Escape' && !promoEl.hidden) { closePromo(); return; }
    if (setupEl.classList.contains('show')) return;
    if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && paused)) { e.preventDefault(); setPaused(!paused); }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && inProgress()) setPaused(true); });

  var had = load();
  if (!had) { meta = { mode: 'two', level: set.level, you: set.you, n: null }; g = C.create(); }
  render();
  if (g.result && !rec) finish();
  else if (!had) openSetup();
  else startThink();
  // For the browser test.
  window.ChessUI = { get g() { return g; }, get meta() { return meta; }, get thinking() { return think.on; }, get paused() { return paused; } };
})();
