// Gomoku UI: two players on one device, or against the computer (Easy / Medium / Hard, in a Web
// Worker). Tap a point to show a see-through stone, tap it again to place (One tap: at once).
// Undo, offer a draw, resign, new game, pause. Saved after every move (og.gomoku.v1, the move
// list) and reopened paused. View: Numbers (move number on each stone), One tap, Face-to-face.
// Laid out like Chinese Chess (games/xiangqi/xiangqi-ui.js).
(function () {
  'use strict';
  var KEY = 'og.gomoku.v1', SET_KEY = 'og.gomoku.settings';
  var G = Gomoku, AI = GomokuAI, N = G.N, NN = N * N, MID = G.at(7, 7);
  var $ = function (id) { return document.getElementById(id); };
  var main = $('gm'), boardEl = $('board'), panel = $('panel'), pnText = $('pn-text');
  var turnEl = $('turn'), turnTop = $('turn-top');
  var pauseBtn = $('pause'), undoBtn = $('undo'), drawBtn = $('draw'), resignBtn = $('resign'), newBtn = $('new');
  var numsBtn = $('nums'), oneBtn = $('onetap'), ftfBtn = $('ftf'), thrBtn = $('thr-btn'), thrSheet = $('thr-sheet');
  var sayEl = $('say'), ov = $('overlay'), setupEl = $('setup'), infoEl = $('info');
  var SIDE = { b: 'Black', w: 'White' }, LEVEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var COLS = 'ABCDEFGHJKLMNOP';   // board letters skip I, as on paper Go and Gomoku boards
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';

  // meta: how this game is played (mode 'two' or 'cpu', level, you = 'b' or 'w').
  // sel: the point with the see-through stone (-1: none). focusI: the point with keyboard focus.
  var st, meta, sel = -1, paused = false, rec = false, focusI = MID;
  var think = { id: 0, on: false }, worker = null, workerBad = false;
  var set = { nums: false, one: false, ftf: false, mode: 'two', level: 'medium', you: 'b', threat: 'mine', hints: true };
  var s0 = null;
  try {
    s0 = JSON.parse(localStorage.getItem(SET_KEY));
    if (s0) {
      set.nums = !!s0.nums; set.one = !!s0.one;
      if (s0.mode === 'cpu') set.mode = 'cpu';
      if (LEVEL[s0.level]) set.level = s0.level;
      if (s0.you === 'w') set.you = 'w';
      if (s0.threat === 'both') set.threat = 'both';
      // Hints On/Off (v1.218.1): turns every threat mark off. An old saved threat 'off' reads as Hints Off.
      if (s0.hints === false || s0.threat === 'off') set.hints = false;
    }
  } catch (e) { s0 = null; }
  // Face-to-face is ON until the player saves another choice (as Chinese Chess).
  set.ftf = FaceToFace.initial(s0);
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }

  function cpu() { return meta.mode === 'cpu'; }
  function cpuTurn() { return cpu() && !st.result && st.turn !== meta.you; }

  document.addEventListener('og:exit', function () { stopThink(); save(); });
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        mode: meta.mode, level: meta.level, you: meta.you, moves: st.moves.slice(), result: st.result, paused: paused, rec: rec
      }));
    } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var g = JSON.parse(localStorage.getItem(KEY));
      if (!g || !Array.isArray(g.moves)) return false;
      var s = G.replay(g.moves);
      if (s.moves.length !== g.moves.length) return false;   // corrupt: start fresh
      // Resign and agreed draws are not in the move list.
      if (!s.result && g.result && (g.result.reason === 'resign' || g.result.reason === 'agreed')) s.result = g.result;
      st = s;
      meta = { mode: g.mode === 'cpu' ? 'cpu' : 'two', level: LEVEL[g.level] ? g.level : 'medium', you: g.you === 'w' ? 'w' : 'b' };
      rec = !!g.rec;
      paused = !st.result && st.moves.length > 0;   // a game in progress always opens paused
      return true;
    } catch (e) { return false; }
  }

  // ---- board drawing: lines in SVG (viewBox 150 x 150, points at 5 + 10 i), a button per point ----
  (function lines() {
    var d = '', i, P = function (v) { return 5 + 10 * v; };
    for (i = 0; i < N; i++) d += 'M5,' + P(i) + 'H145M' + P(i) + ',5V145';
    var stars = [[3, 3], [3, 11], [11, 3], [11, 11], [7, 7]].map(function (p) {
      return '<circle class="star" cx="' + P(p[1]) + '" cy="' + P(p[0]) + '" r="1.3"/>';
    }).join('');
    boardEl.innerHTML = '<svg class="lines" viewBox="0 0 150 150" aria-hidden="true"><rect class="ln frame" x="5" y="5" width="140" height="140"/>' +
      '<path class="ln" d="' + d + '"/>' + stars + '</svg>';
  })();
  var pts = [];
  for (var i = 0; i < NN; i++) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pt'; b.tabIndex = -1; b.dataset.i = String(i);
    b.style.left = (i % N) * 100 / N + '%';
    b.style.top = Math.floor(i / N) * 100 / N + '%';
    boardEl.appendChild(b);
    pts.push(b);
  }
  // The five-line, under the stones: it shows between them, and the numbers still read.
  var winSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), winKey = '';
  winSvg.setAttribute('class', 'winline'); winSvg.setAttribute('viewBox', '0 0 150 150'); winSvg.setAttribute('aria-hidden', 'true');
  boardEl.insertBefore(winSvg, pts[0]);
  function drawWin() {
    var r = st.result, line = r && r.reason === 'five' ? r.line : null, k = line ? line.join('-') : '';
    if (k === winKey) return;
    winKey = k;
    if (!line) { winSvg.innerHTML = ''; return; }
    var a = G.rc(line[0]), z = G.rc(line[1]), P = function (v) { return 5 + 10 * v; };
    winSvg.innerHTML = '<line pathLength="1" x1="' + P(a[1]) + '" y1="' + P(a[0]) + '" x2="' + P(z[1]) + '" y2="' + P(z[0]) + '"/>';
  }

  function where(i) { return COLS[i % N] + (N - Math.floor(i / N)); }
  function stoneEl(side, ghost) {
    var el = document.createElement('span');
    el.className = 'stone ' + side + (ghost ? ' ghost' : '');
    el.dataset.s = ghost ? 'g' + side : side;
    el.setAttribute('aria-hidden', 'true');
    el.appendChild(document.createElement('i'));
    return el;
  }
  // Threat marks: where the other side makes five next move (five) or an open four (four);
  // Both: where the side to move makes five (can). Against the computer: your turn only.
  function threats() {
    var out = { five: {}, four: {}, can: {}, n5: 0, n4: 0 }, s = st.turn;
    if (!set.hints || st.result || paused || (cpu() && s !== meta.you) || st.moves.length < 3) return out;
    var sp = G.spots(st.board, G.other(s));
    sp.five.forEach(function (i) { out.five[i] = 1; out.n5++; });
    sp.open4.forEach(function (i) { out.four[i] = 1; out.n4++; });
    if (set.threat === 'both') G.spots(st.board, s).five.forEach(function (i) { out.can[i] = 1; });
    return out;
  }

  function render() {
    var over = !!st.result, two = !cpu(), ftf = two && set.ftf;
    var last = st.moves.length ? st.moves[st.moves.length - 1] : -1, num = {}, thr = threats();
    st.moves.forEach(function (m, k) { num[m] = k + 1; });
    var inFive = {};
    if (over && st.result.reason === 'five') G.span(st.result.line[0], st.result.line[1]).forEach(function (i) { inFive[i] = 1; });
    var FXo = window.FX;
    main.classList.toggle('fx-still', !FXo || !FXo.on() || FXo.reduced());
    main.classList.toggle('ftf', ftf);
    main.classList.toggle('nums', set.nums);
    FaceToFace.apply(ftf);
    if (sel >= 0 && (st.board[sel] || over || paused || cpuTurn())) sel = -1;
    pts.forEach(function (el, idx) {
      var v = st.board[idx], side = v === 1 ? 'b' : v === 2 ? 'w' : '', want = side || (idx === sel ? 'g' + st.turn : '');
      var had = el.firstChild;
      if ((had ? had.dataset.s : '') !== want) {
        el.textContent = '';
        if (want) el.appendChild(stoneEl(side || st.turn, !side));
      }
      if (side) el.firstChild.firstChild.textContent = set.nums ? String(num[idx]) : '';
      el.className = 'pt' + (idx === sel ? ' sel' : '') + (idx === last ? ' last' : '') + (inFive[idx] ? ' five' : '') +
        (thr.five[idx] ? ' th-free' : thr.four[idx] ? ' th-guard' : '') + (thr.can[idx] ? ' th-can' : '');
      el.tabIndex = idx === focusI ? 0 : -1;
      el.setAttribute('aria-label', where(idx) + ', ' + (side ? SIDE[side] + ' stone, move ' + num[idx] : idx === sel ? 'picked, tap again to place' : 'empty') +
        (thr.five[idx] ? ', they make five here' : thr.four[idx] ? ', they make an open four here' : '') + (thr.can[idx] ? ', you make five here' : ''));
    });
    drawWin();
    var line = turnLine(thr);
    turnEl.className = 'turn ' + (over ? (st.result.winner || '') : st.turn);
    turnEl.innerHTML = line;
    turnTop.className = turnEl.className + ' top-turn';
    turnTop.innerHTML = line;

    var started = st.moves.length > 0;
    var mine = two ? started : st.moves.some(function (m, k) { return (k % 2 ? 'w' : 'b') === meta.you; });
    undoBtn.disabled = paused || over || !mine;
    drawBtn.disabled = resignBtn.disabled = paused || over || !started || think.on;
    pauseBtn.disabled = over || !started;
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    panel.hidden = !paused;
    if (paused) pnText.textContent = 'Move ' + (st.moves.length + 1) + '. ' + who(st.turn) + ' to move.';
    ftfBtn.hidden = !two;
    numsBtn.setAttribute('aria-pressed', set.nums ? 'true' : 'false');
    oneBtn.setAttribute('aria-pressed', set.one ? 'true' : 'false');
    ftfBtn.setAttribute('aria-pressed', set.ftf ? 'true' : 'false');
    thrBtn.classList.toggle('off', !set.hints);
    thrBtn.setAttribute('aria-label', 'Hints ' + (set.hints ? 'on' : 'off'));
    infoEl.textContent = (cpu() ? 'Against the computer, ' + LEVEL[meta.level] + '. You are ' + SIDE[meta.you] + '.' : 'Two players.') +
      ' ' + st.moves.length + (st.moves.length === 1 ? ' stone.' : ' stones.');
    boardEl.dataset.moves = String(st.moves.length);
  }
  function who(s) { return cpu() ? (s === meta.you ? 'You (' + SIDE[s] + ')' : 'Computer') : SIDE[s]; }
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function winLine(w) { return cpu() ? (w === meta.you ? 'You win' : 'Computer wins') : SIDE[w] + ' wins'; }
  function turnLine(thr) {
    var r = st.result;
    if (r) {
      return (r.winner ? '<span class="dot"></span>' : '') + esc(r.winner ? winLine(r.winner) : 'Draw') + ' <span class="over">' + esc(reason(r)) + '</span>';
    }
    var tag = thr.n5 ? '! ' + thr.n5 + ' to block' : thr.n4 ? '! open three' : '';
    return '<span class="dot"></span>' + esc(who(st.turn)) + ' to move' + (tag ? ' <span class="cnt">' + tag + '</span>' : '') +
      (think.on ? ' <span class="think">Thinking…</span>' : '');
  }
  function reason(r) {
    var loser = r.winner ? who(G.other(r.winner)) : '';
    return { five: 'Five in a row.', full: 'The board is full.', resign: loser + ' resigned.', agreed: 'Draw agreed.' }[r.reason] || '';
  }

  // ---- play ----
  var toast = FaceToFace.toast();
  function tap(idx) {
    if (paused || st.result) return;
    if (cpuTurn()) { toast('The computer is thinking.'); return; }
    if (st.board[idx]) { sel = -1; toast('That point is taken.'); render(); return; }
    if (set.one || sel === idx) { play(idx); return; }
    sel = idx;
    render();
  }
  function play(idx) {
    if (!G.move(st, idx)) { toast('That point is taken.'); return; }
    sel = -1;
    focusI = idx;
    save();
    render();
    var el = pts[idx].firstChild;
    GomokuFX.place(el);
    tell(idx);
    if (st.result) {
      var banner = st.result.reason === 'five' &&
        GomokuFX.win(boardEl, G.span(st.result.line[0], st.result.line[1]).map(function (i) { return pts[i].firstChild; }));
      finish(banner ? 1300 : 0);
    } else if (cpuTurn()) startThink();
  }
  // Screen-reader words for the stone just placed and any threat it makes.
  function tell(idx) {
    var s = st.board[idx] === 1 ? 'b' : 'w', w = SIDE[s] + ' on ' + where(idx) + '.';
    if (st.result && st.result.reason === 'five') w += ' Five in a row.';
    else if (!st.result && set.hints) {   // Hints Off: no threat words either
      var sp = G.spots(st.board, s);
      if (sp.five.length) w += ' ' + SIDE[s] + ' has a four.';
      else if (sp.open4.length) w += ' ' + SIDE[s] + ' has an open three.';
    }
    sayEl.textContent = w;
  }
  function finish(wait) {
    var r = st.result;
    stopThink();
    if (!rec) {
      rec = true;
      var won = cpu() && r.winner === meta.you, lost = cpu() && r.winner && r.winner !== meta.you;
      var ex = { black: r.winner === 'b' ? 1 : 0, white: r.winner === 'w' ? 1 : 0, draws: r.winner ? 0 : 1 };
      if (won) ex[meta.level] = 1;
      Stats.record('gomoku', { result: won ? 'win' : lost ? 'loss' : 'end', score: st.moves.length, extra: ex });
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
  function getWorker() {
    if (worker || workerBad || typeof Worker === 'undefined') return worker;
    try {
      worker = new Worker('gomoku-worker.js');
      worker.onmessage = function (e) { answer(e.data.id, e.data.i); };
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
    if (w) w.postMessage({ id: id, moves: st.moves.slice(), level: meta.level });
    else runHere(id);
  }
  function runHere(id) {
    setTimeout(function () {
      if (id !== think.id || !think.on) return;
      var r = AI.think(G.replay(st.moves), { level: meta.level });
      answer(id, r ? r.i : -1);
    }, 30);
  }
  function answer(id, m) {
    if (id !== think.id || !think.on || st.moves.length !== think.n) return;
    // A short pause, so the reply does not land in the same instant as your move.
    var wait = Math.max(0, 450 - (Date.now() - think.t0));
    setTimeout(function () {
      if (id !== think.id || !think.on) return;
      think.on = false;
      if (!(m >= 0) || st.board[m]) { render(); return; }
      play(m);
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
    meta = m; st = G.create(); sel = -1; paused = false; rec = false; focusI = MID;
    ov.classList.remove('show');
    save(); render();
    startThink();
  }

  var pick = {};
  function openSetup() {
    pick = { mode: set.mode, level: set.level, you: set.you, hints: set.hints };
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
    drawSwitch($('su-hints'), pick.hints);
  }
  // A Hints switch: aria-checked plus the word On or Off, so not colour alone.
  function drawSwitch(el, on) {
    el.setAttribute('aria-checked', on ? 'true' : 'false');
    el.querySelector('.tgl-v').textContent = on ? 'On' : 'Off';
  }
  $('su-hints').addEventListener('click', function () { pick.hints = !pick.hints; drawSetup(); });
  setupEl.addEventListener('click', function (e) {
    var bt = e.target.closest('.seg .btn');
    if (!bt) return;
    pick[bt.dataset.k] = bt.dataset.v;
    drawSetup();
  });
  $('su-go').addEventListener('click', function () {
    if (inProgress() && !window.confirm('Start a new game? This game will be lost.')) return;
    set.mode = pick.mode; set.level = pick.level; set.you = pick.you; set.hints = pick.hints;
    saveSet();
    setupEl.classList.remove('show');
    newGame({ mode: set.mode, level: set.level, you: set.you });
  });
  $('su-x').addEventListener('click', function () { setupEl.classList.remove('show'); newBtn.focus(); });

  boardEl.addEventListener('click', function (e) {
    var b = e.target.closest('.pt');
    if (!b) return;
    focusI = +b.dataset.i;
    tap(focusI);
    pts[focusI].focus({ preventScroll: true });
  });
  // Arrow keys move between points; Enter or Space taps (first picks, then places).
  boardEl.addEventListener('keydown', function (e) {
    var d = { ArrowUp: -N, ArrowDown: N, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    var v = focusI + d;
    if (v < 0 || v >= NN || (Math.abs(d) === 1 && Math.floor(v / N) !== Math.floor(focusI / N))) return;
    focusI = v;
    render();
    pts[v].focus();
  });
  undoBtn.addEventListener('click', function () {
    if (!cpu()) { if (G.undo(st)) { sel = -1; save(); render(); } return; }
    stopThink();
    var any = false;
    while (st.moves.length && (!any || st.turn !== meta.you)) { G.undo(st); any = true; }
    sel = -1; save(); render();
    startThink();
  });
  newBtn.addEventListener('click', openSetup);
  drawBtn.addEventListener('click', function () {
    if (cpu()) {
      // The computer takes a draw only when it stands clearly worse, or the board is nearly full.
      if (AI.score(st, G.other(meta.you)) <= -5000 || st.moves.length >= NN - 20) { G.agreeDraw(st); finish(); } else toast('The computer says no. Play on.');
      return;
    }
    var a = SIDE[st.turn], o = SIDE[G.other(st.turn)];
    if (!window.confirm(a + ' offers a draw. ' + o + ', do you accept?')) return;
    G.agreeDraw(st); finish();
  });
  resignBtn.addEventListener('click', function () {
    var s = cpu() ? meta.you : st.turn, o = G.other(s);
    if (!window.confirm(cpu() ? 'Resign this game? The computer wins.' : SIDE[s] + ': resign this game? ' + SIDE[o] + ' wins.')) return;
    G.resign(st, s); finish();
  });
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  $('resume').addEventListener('click', function () { setPaused(false); });
  $('ov-new').addEventListener('click', function () { ov.classList.remove('show'); openSetup(); });
  $('ov-close').addEventListener('click', function () { ov.classList.remove('show'); newBtn.focus(); });
  numsBtn.addEventListener('click', function () { set.nums = !set.nums; saveSet(); render(); });
  oneBtn.addEventListener('click', function () { set.one = !set.one; sel = -1; saveSet(); render(); });
  ftfBtn.addEventListener('click', function () { set.ftf = !set.ftf; saveSet(); render(); });
  function drawSheet() {
    thrSheet.querySelectorAll('.seg .btn').forEach(function (bt) {
      bt.setAttribute('aria-pressed', set[bt.dataset.k] === bt.dataset.v ? 'true' : 'false');
      bt.disabled = !set.hints;
    });
    drawSwitch($('th-hints'), set.hints);
  }
  function closeSheet() { thrSheet.classList.remove('show'); thrBtn.focus({ preventScroll: true }); }
  thrBtn.addEventListener('click', function () {
    drawSheet();
    thrSheet.classList.add('show');
    $('th-hints').focus();
  });
  thrSheet.addEventListener('click', function (e) {
    if (e.target.closest('#th-hints')) set.hints = !set.hints;
    else {
      var bt = e.target.closest('.seg .btn');
      if (!bt) return;
      set[bt.dataset.k] = bt.dataset.v;
    }
    saveSet(); drawSheet(); render();
  });
  $('th-x').addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && thrSheet.classList.contains('show')) { closeSheet(); return; }
    if (thrSheet.classList.contains('show')) return;
    if (e.key === 'Escape' && setupEl.classList.contains('show')) { setupEl.classList.remove('show'); return; }
    if (e.key === 'Escape' && ov.classList.contains('show')) { ov.classList.remove('show'); return; }
    if (setupEl.classList.contains('show')) return;
    if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && paused)) { e.preventDefault(); setPaused(!paused); }
    else if (e.key === 'Escape' && sel >= 0) { sel = -1; render(); }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && inProgress()) setPaused(true); });

  var had = load();
  if (!had) { meta = { mode: 'two', level: set.level, you: set.you }; st = G.create(); }
  render();
  if (st.result && !rec) finish();
  else if (!had) openSetup();
  else startThink();
  // For the browser test.
  window.GomokuUI = { get st() { return st; }, get meta() { return meta; }, get thinking() { return think.on; }, get paused() { return paused; }, get sel() { return sel; } };
})();
