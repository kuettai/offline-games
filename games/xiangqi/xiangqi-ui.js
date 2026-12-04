// Chinese chess UI: two players on one device. Tap a piece, then a marked
// point. Undo, offer a draw, resign, new game, pause. Saved after every move
// (og.xiangqi.v1, the move list) and reopened paused. View: fixed, "Rotate each
// turn" (the board turns so the player to move sees it from their side) or
// "Face-to-face" (board fixed, the top player's pieces drawn upside down).
(function () {
  'use strict';
  var KEY = 'og.xiangqi.v1', SET_KEY = 'og.xiangqi.settings';
  var X = Xiangqi;
  var $ = function (id) { return document.getElementById(id); };
  var main = $('xq'), boardEl = $('board'), panel = $('panel'), pnText = $('pn-text');
  var turnEl = $('turn'), turnTop = $('turn-top'), trayTop = $('tray-top'), trayBot = $('tray-bot');
  var pauseBtn = $('pause'), undoBtn = $('undo'), drawBtn = $('draw'), resignBtn = $('resign'), newBtn = $('new');
  var rotBtn = $('rotate'), ftfBtn = $('ftf'), ov = $('overlay');
  var SIDE = { r: 'Red', b: 'Black' };
  var FILES = 'abcdefghi';
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';

  var st, sel = -1, paused = false, rec = false, focusView = 85;
  var set = { rotate: false, ftf: false };
  try {
    var s0 = JSON.parse(localStorage.getItem(SET_KEY));
    if (s0) { set.rotate = !!s0.rotate; set.ftf = !!s0.ftf && !s0.rotate; }
  } catch (e) { /* defaults */ }

  // Exit (js/app.js): every move is already saved; save once more on the way out.
  document.addEventListener('og:exit', function () { save(); });
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        moves: st.moves.map(function (m) { return [m.f, m.t]; }), result: st.result, paused: paused, rec: rec
      }));
    } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var g = JSON.parse(localStorage.getItem(KEY));
      if (!g || !Array.isArray(g.moves)) return false;
      st = X.replay(g.moves);
      if (st.moves.length !== g.moves.length) return false;  // corrupt: start fresh
      // Resign and agreed draws are not in the move list.
      if (!st.result && g.result && (g.result.reason === 'resign' || g.result.reason === 'agreed')) st.result = g.result;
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

  function flipped() { return set.rotate && st.turn === 'b'; }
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
    var fl = flipped(), over = !!st.result;
    var tg = sel >= 0 ? X.targets(st, sel) : [];
    var last = st.moves[st.moves.length - 1];
    var chk = !over && X.inCheck(st.board, st.turn) ? st.board.indexOf(st.turn === 'r' ? 'K' : 'k') : -1;
    main.classList.toggle('ftf', set.ftf);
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
    undoBtn.disabled = paused || over || !started;
    drawBtn.disabled = resignBtn.disabled = paused || over || !started;
    pauseBtn.disabled = over || !started;
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    panel.hidden = !paused;
    if (paused) pnText.textContent = 'Move ' + (st.moves.length + 1) + '. ' + SIDE[st.turn] + ' to move.';
    rotBtn.setAttribute('aria-pressed', set.rotate ? 'true' : 'false');
    ftfBtn.setAttribute('aria-pressed', set.ftf ? 'true' : 'false');
    boardEl.dataset.moves = String(st.moves.length);
  }
  function fillTray(el, s) {
    el.textContent = '';
    var got = st.moves.filter(function (m) { return m.x && X.side(m.p) === s; }).map(function (m) { return m.x; });
    el.setAttribute('aria-label', SIDE[s] + ' has taken: ' + (got.length ? got.map(pieceName).join(', ') : 'nothing'));
    el.dataset.side = s;
    got.forEach(function (p) { el.appendChild(disc(p)); });
  }
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function turnLine() {
    var r = st.result;
    if (r) {
      var head = r.winner ? SIDE[r.winner] + ' wins' : 'Draw';
      return (r.winner ? '<span class="dot"></span>' : '') + esc(head) + ' <span class="over">' + esc(reason(r)) + '</span>';
    }
    var chk = X.inCheck(st.board, st.turn);
    return '<span class="dot"></span>' + SIDE[st.turn] + ' to move' + (chk ? ' <span class="chk">Check</span>' : '');
  }
  function reason(r) {
    var loser = r.winner ? SIDE[r.winner === 'r' ? 'b' : 'r'] : '';
    return { checkmate: 'Checkmate.', stalemate: loser + ' cannot move.', resign: loser + ' resigned.',
      repetition: 'Same position 3 times.', agreed: 'Draw agreed.' }[r.reason] || '';
  }

  // ---- play ----
  var toastEl = document.createElement('p'), toastT = 0;
  toastEl.className = 'toast'; toastEl.setAttribute('role', 'status');
  document.body.appendChild(toastEl);
  function toast(msg) {
    toastEl.textContent = msg;
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.textContent = ''; }, 2200);
  }

  function tap(idx) {
    if (paused || st.result) return;
    var p = st.board[idx];
    if (sel >= 0 && X.targets(st, sel).indexOf(idx) >= 0) { play(sel, idx); return; }
    if (p && X.side(p) === st.turn) {
      sel = sel === idx ? -1 : idx;
      if (sel >= 0 && !X.targets(st, sel).length) toast('This ' + X.NAME[p.toLowerCase()] + ' has no legal move.');
    } else {
      if (sel >= 0) toast('Not a legal move.');
      else if (p) toast(SIDE[st.turn] + ' to move.');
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
  }
  // Effects only, after the move is made and drawn: a puff on a capture, a pulse on a
  // checked general, a banner on checkmate.
  function effects(t) {
    var FX = window.FX, m = st.moves[st.moves.length - 1];
    if (!FX || !m) return;
    if (m.x) { FX.burst(pts[t], 9, 0.55); FX.pop(pts[t].querySelector('.pc'), 0.08); }
    if (st.result && st.result.reason === 'checkmate') {
      FX.vibrate(30);
      return !!FX.badge(boardEl, 'Checkmate', { place: 'over', ms: 1100 });
    } else if (!st.result && X.inCheck(st.board, st.turn)) {
      var g = pts[st.board.indexOf(st.turn === 'r' ? 'K' : 'k')];
      FX.pulse(g && g.querySelector('.pc'), 3);
      FX.vibrate(15);
    }
  }
  // wait: ms before the dialog opens, so the Checkmate banner is seen first (effects only).
  function finish(wait) {
    var r = st.result;
    if (!rec) {
      rec = true;
      Stats.record('xiangqi', { result: 'end', score: st.moves.length, extra: {
        red: r.winner === 'r' ? 1 : 0, black: r.winner === 'b' ? 1 : 0, draws: r.winner ? 0 : 1 } });
    }
    save();
    render();
    $('ov-title').textContent = r.winner ? SIDE[r.winner] + ' wins' : 'Draw';
    $('ov-text').textContent = reason(r) + ' ' + st.moves.length + ' moves.';
    var show = function () { if (st.result !== r) return; ov.classList.add('show'); $('ov-new').focus(); };
    if (wait) setTimeout(show, wait); else show();
  }
  function newGame() {
    st = X.create(); sel = -1; paused = false; rec = false;
    ov.classList.remove('show');
    save(); render();
  }
  function inProgress() { return st.moves.length > 0 && !st.result; }
  function setPaused(v) {
    if (v && !inProgress()) return;
    paused = v; sel = -1;
    save(); render();
    (paused ? $('resume') : pauseBtn).focus({ preventScroll: true });
  }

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
  undoBtn.addEventListener('click', function () { if (X.undo(st)) { sel = -1; save(); render(); } });
  newBtn.addEventListener('click', function () {
    if (inProgress() && !window.confirm('Start a new game? This game will be lost.')) return;
    newGame();
  });
  drawBtn.addEventListener('click', function () {
    var a = SIDE[st.turn], b = SIDE[st.turn === 'r' ? 'b' : 'r'];
    if (!window.confirm(a + ' offers a draw. ' + b + ', do you accept?')) return;
    X.agreeDraw(st); finish();
  });
  resignBtn.addEventListener('click', function () {
    var a = SIDE[st.turn], b = SIDE[st.turn === 'r' ? 'b' : 'r'];
    if (!window.confirm(a + ': resign this game? ' + b + ' wins.')) return;
    X.resign(st, st.turn); finish();
  });
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  $('resume').addEventListener('click', function () { setPaused(false); });
  $('ov-new').addEventListener('click', newGame);
  $('ov-close').addEventListener('click', function () { ov.classList.remove('show'); newBtn.focus(); });
  rotBtn.addEventListener('click', function () { set.rotate = !set.rotate; if (set.rotate) set.ftf = false; saveSet(); render(); });
  ftfBtn.addEventListener('click', function () { set.ftf = !set.ftf; if (set.ftf) set.rotate = false; saveSet(); render(); });
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && ov.classList.contains('show')) { ov.classList.remove('show'); return; }
    if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && paused)) { e.preventDefault(); setPaused(!paused); }
  });

  if (!load()) st = X.create();
  render();
  if (st.result && !rec) finish();
})();
