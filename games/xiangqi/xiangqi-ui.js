// Chinese chess UI: two players on one device, or against the computer (Easy / Medium / Hard,
// in a Web Worker). Tap a piece, then a marked point. Undo, offer a draw, resign, new game,
// pause. Saved after every move (og.xiangqi.v1, the move list) and reopened paused.
// View (two players): fixed, "Rotate each turn" (the board turns so the player to move sees it
// from their side) or "Face-to-face" (board fixed, the top player's pieces drawn upside down).
(function () {
  'use strict';
  var KEY = 'og.xiangqi.v1', SET_KEY = 'og.xiangqi.settings';
  var X = Xiangqi, ART = XiangqiArt, SCENE = XQScene;
  var $ = function (id) { return document.getElementById(id); };
  var main = $('xq'), boardEl = $('board'), panel = $('panel'), pnText = $('pn-text');
  var turnEl = $('turn'), turnTop = $('turn-top'), trayTop = $('tray-top'), trayBot = $('tray-bot');
  var pauseBtn = $('pause'), undoBtn = $('undo'), drawBtn = $('draw'), resignBtn = $('resign'), newBtn = $('new');
  var rotBtn = $('rotate'), ftfBtn = $('ftf'), bigBtn = $('bigpc'), thrBtn = $('thr-btn'), thrSheet = $('thr-sheet'), stripEl = $('strip'), sayEl = $('say'), wrapEl = boardEl.parentNode, viewRow = $('view'), ov = $('overlay'), setupEl = $('setup'), infoEl = $('info'), lookEl = $('look');
  var SIDE = { r: 'Red', b: 'Black' }, LEVEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var FILES = 'abcdefghi';
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';

  // meta: how this game is played (mode 'two' or 'cpu', level, you = 'r' or 'b').
  var st, meta, sel = -1, paused = false, rec = false, focusView = 85;
  var think = { id: 0, on: false }, worker = null, workerBad = false;
  // threat: which threat marks show, 'off', 'mine' (your pieces that can be taken next move)
  // or 'both' (also the pieces you can take). marks: 'strong' (rings and tags) or 'soft' (a glow).
  // look: 'trad' (paper discs with characters, the default) or 'modern' (units seen from above,
  // and the clean board with a blue river); xiangqi-art.js draws them.
  // v1.229.0 Collection looks: look = the pieces ('trad', 'modern', 'lantern', 'papercut'), board ('paper', 'meadow',
  // 'dryplain'). Only an open look is kept (js/look-row.js); a locked one falls back to the default with a line.
  var set = { rotate: false, ftf: false, mode: 'two', level: 'medium', you: 'r', threat: 'mine', marks: 'strong', look: 'trad', board: 'paper', big: false };
  var s0 = null;
  try {
    s0 = JSON.parse(localStorage.getItem(SET_KEY));
    if (s0) {
      set.rotate = !!s0.rotate;
      if (s0.mode === 'cpu') set.mode = 'cpu';
      if (LEVEL[s0.level]) set.level = s0.level;
      if (s0.you === 'b') set.you = 'b';
      // Before v1.111.0 threat was true / false (Show threats): on reads as Mine, off as Off.
      if (s0.threat === false || s0.threat === 'off') set.threat = 'off';
      else if (s0.threat === 'both') set.threat = 'both';
      if (s0.marks === 'soft') set.marks = 'soft';
      set.big = s0.big === true;
      set.look = ART.parseLook(s0);
      // Before v1.229.0 Modern meant Modern pieces on the meadow board.
      set.board = ['paper', 'meadow', 'dryplain', 'lantern'].indexOf(s0.board) >= 0 ? s0.board : set.look === 'modern' ? 'meadow' : 'paper';
    }
  } catch (e) { s0 = null; }
  // Face-to-face is ON until the player saves another choice.
  set.ftf = FaceToFace.initial(s0);
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }
  // Pieces and Board looks under the board (v1.229.0, js/look-row.js); kept in og.xiangqi.settings.
  var looks = { pieces: set.look, board: set.board }, lost = window.OGLookRow ? OGLookRow.fix('xiangqi', looks) : [];
  set.look = looks.pieces; set.board = looks.board;
  // v1.230.0 a Try it once today look shows (shown) but is never saved (js/look-row.js)
  var shown = {};
  var lookRow = window.OGLookRow ? OGLookRow.mount(lookEl, { game: 'xiangqi', set: looks, onPick: function (k, v, how) {
    if (how === 'try') { shown[k] = v; render(); return; }
    delete shown[k];
    if (how === 'end') { render(); return; }
    if (k === 'pieces') set.look = v; else set.board = v;
    saveSet(); render();
  } }) : null;
  if (lost.length && lookRow) lookRow.say(OGLookRow.lostLine(lost));
  window.addEventListener('oglook', function (e) { if (e.detail && e.detail.game === '*' && st) render(); });   // High contrast on or off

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
    // Modern board only (CSS hides it on the paper board): the meadow scenery from xiangqi-scene.js.
    return '<svg class="lines" viewBox="0 0 90 100" aria-hidden="true">' + SCENE.mod() + (window.XQDryPlain ? XQDryPlain.dry() : '') + (window.XQLantern ? XQLantern.svg() : '') +
      '<rect class="ln frame" x="5" y="5" width="80" height="90"/><path class="ln" d="' + d + '"/><path class="ln mk" d="' + mk + '"/>' +
      '<text x="25" y="51.8" text-anchor="middle">楚　河</text><text x="65" y="51.8" text-anchor="middle">漢　界</text></svg>';
  }
  boardEl.innerHTML = lines();
  document.body.insertAdjacentHTML('afterbegin', ART.sprite());
  // How to play: which Modern figure is which traditional piece (both sides, both looks).
  $('legend').innerHTML = ART.TYPES.split('').map(function (t) {
    var d = function (p, c) { return '<span class="pc ' + X.side(p) + ' ' + c + '" aria-hidden="true"><i>' + X.GLYPH[p] + '</i>' + ART.use(t) + '</span>'; };
    var nm = X.NAME[t];
    return '<li>' + d(t.toUpperCase(), 'lg-m') + d(t, 'lg-m') + '<span class="lg-n">' + nm.charAt(0).toUpperCase() + nm.slice(1) +
      ' <span class="lg-g">' + X.GLYPH[t.toUpperCase()] + ' ' + X.GLYPH[t] + '</span></span></li>';
  }).join('');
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
    el.dataset.p = p;
    // Both looks are in every disc; CSS shows one (.xq.modern), so a switch needs no redraw.
    el.innerHTML = '<i></i>' + ART.use(p.toLowerCase());
    el.firstChild.textContent = X.GLYPH[p];
    el.setAttribute('aria-hidden', 'true');
    return el;
  }
  function pieceName(p) { return SIDE[X.side(p)] + ' ' + X.NAME[p.toLowerCase()]; }
  function where(i) { return FILES[i % 9] + (10 - Math.floor(i / 9)); }
  // Threat marks (issue #25). mine: pieces of the side to move the other side could take with a
  // legal move now (X.threats: free or guarded; the general is left out, that is check).
  // theirs (Both): pieces the side to move could take. Only what the legal-move check shows,
  // so it says nothing of the computer's plans. Two players: the side to move; vs computer: you.
  function threats() {
    var out = { mine: {}, theirs: {}, free: 0 }, s = st.turn;
    if (set.threat === 'off' || st.result || paused || (cpu() && s !== meta.you)) return out;
    X.threats(st.board, s).forEach(function (e) { out.mine[e.i] = e; if (e.free) out.free++; });
    if (set.threat === 'both') X.threats(st.board, s === 'r' ? 'b' : 'r').forEach(function (e) { out.theirs[e.i] = e; });
    return out;
  }
  function markCls(idx, thr) {
    var m = thr.mine[idx], c = thr.theirs[idx];
    if (set.marks === 'soft') return (m ? ' threat' : '') + (c ? ' threat-can' : '');
    return (m ? (m.free ? ' th-free' : ' th-guard') : '') + (c ? ' th-can' : '');
  }
  // Arrows in board units (viewBox 90 x 100), under the discs: [from, to, screen] (screen: the
  // piece a cannon jumps, a dotted ring). Drawn again only when they change, so the draw-on
  // (0.35 s, CSS) runs once.
  var arrowsEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), arrowKey = '';
  arrowsEl.setAttribute('class', 'arrows');
  arrowsEl.setAttribute('viewBox', '0 0 90 100');
  arrowsEl.setAttribute('aria-hidden', 'true');
  boardEl.insertBefore(arrowsEl, pts[0]);
  function drawArrows(list) {
    var k = (flipped() ? 'f' : '') + list.map(function (a) { return a.join(','); }).join(';');
    if (k === arrowKey) return;
    arrowKey = k;
    var h = '', xy = function (i) { var v = view(i); return [5 + 10 * (v % 9), 5 + 10 * Math.floor(v / 9)]; };
    list.forEach(function (a) {
      var p = xy(a[0]), q = xy(a[1]), len = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
      // From the attacker's rim to just short of the target's rim, then a head.
      var sx = p[0] + ux * 4.6, sy = p[1] + uy * 4.6, ex = q[0] - ux * 6.2, ey = q[1] - uy * 6.2;
      var bx = ex - ux * 2.6, by = ey - uy * 2.6, n = function (v) { return v.toFixed(2); };
      var d = 'M' + n(sx) + ' ' + n(sy) + 'L' + n(bx) + ' ' + n(by);
      h += '<g class="arrow ' + a[3] + '" data-f="' + a[0] + '" data-t="' + a[1] + '"><path class="case" d="' + d + '"/>' +
        '<path class="shaft" pathLength="1" d="' + d + '"/>' +
        '<path class="head" d="M' + n(ex) + ' ' + n(ey) + 'L' + n(bx - uy * 1.5) + ' ' + n(by + ux * 1.5) + 'L' + n(bx + uy * 1.5) + ' ' + n(by - ux * 1.5) + 'Z"/>';
      if (a[2] >= 0) { var c = xy(a[2]); h += '<circle class="jump" data-i="' + a[2] + '" cx="' + c[0] + '" cy="' + c[1] + '" r="5.4"/>'; }
      h += '</g>';
    });
    arrowsEl.innerHTML = h;
  }
  // Check: which pieces give it, in words for the strip ("Check! by cannon").
  function checkWords(list) {
    var names = [];
    list.forEach(function (c) { var nm = X.NAME[st.board[c.f].toLowerCase()]; if (names.indexOf(nm) < 0) names.push(nm); });
    return names.join(' and ');
  }

  function render() {
    var fl = flipped(), over = !!st.result, two = !cpu(), ftf = two && set.ftf;
    var tg = sel >= 0 ? X.targets(st, sel) : [];
    var last = st.moves[st.moves.length - 1];
    var chk = !over && X.inCheck(st.board, st.turn) ? st.board.indexOf(st.turn === 'r' ? 'K' : 'k') : -1;
    var thr = threats();
    var FXo = window.FX;
    main.classList.toggle('fx-still', !FXo || !FXo.on() || FXo.reduced());
    // Arrows: the check line from each checker; a tapped marked piece: one from each attacker.
    var chks = chk >= 0 ? X.checkers(st.board, st.turn) : [], arr = [];
    chks.forEach(function (c) { arr.push([c.f, chk, c.screen, 'chk']); });
    if (sel >= 0 && thr.mine[sel]) thr.mine[sel].by.forEach(function (b) { arr.push([b.f, sel, b.screen, 'atk']); });
    drawArrows(arr);
    stripEl.hidden = chk < 0 || paused;
    main.classList.toggle('in-check', !stripEl.hidden);
    stripEl.classList.toggle('flip', st.turn === 'b');
    if (chk >= 0) stripEl.innerHTML = '<b>Check!</b> by ' + esc(checkWords(chks));
    main.classList.toggle('ftf', ftf);
    FaceToFace.apply(ftf);
    main.classList.toggle('flipped', fl);
    var pcs = shown.pieces || set.look, bdv = shown.board || set.board;
    if (window.OGLookRow && OGLookRow.plain && OGLookRow.plain()) { pcs = 'trad'; bdv = 'paper'; }   // High contrast: the default look
    main.classList.toggle('modern', pcs === 'modern' || pcs === 'papercut');
    ['lantern', 'papercut'].forEach(function (k) { main.classList.toggle('pc-' + k, pcs === k); });
    main.classList.toggle('bigpc', set.big && pcs === 'trad');   // XQ-1: Big pieces (Traditional look)
    ['meadow', 'dryplain', 'lantern'].forEach(function (k) { main.classList.toggle('bd-' + k, bdv === k); });   // v1.239.0 + Lantern River
    boardEl.dataset.flipped = fl ? '1' : '0';
    pts.forEach(function (el, idx) {
      var v = view(idx), p = st.board[idx], t = tg.indexOf(idx) >= 0;
      el.style.left = (v % 9) * 100 / 9 + '%';
      el.style.top = Math.floor(v / 9) * 10 + '%';
      // Keep a disc that is still the same piece, so an effect running on it is not cut off.
      var had = el.firstChild;
      if (!had || had.dataset.p !== p) {
        el.textContent = '';
        if (p) el.appendChild(disc(p));
      }
      el.className = 'pt' + (idx === sel ? ' sel' : '') + (t ? ' tgt' + (p ? ' cap' : '') : '') +
        (last && (idx === last.f || idx === last.t) ? ' last' : '') + (idx === chk ? ' check' : '') + markCls(idx, thr) +
        (el.classList.contains('landing') ? ' landing' : '');
      el.tabIndex = v === focusView ? 0 : -1;
      el.setAttribute('aria-label', (p ? pieceName(p) : 'empty') + ', ' + where(idx) +
        (idx === sel ? ', selected' : '') + (t ? (p ? ', capture' : ', move here') : '') +
        (thr.mine[idx] ? ', under threat, ' + (thr.mine[idx].free ? 'free' : 'guarded') : '') + (thr.theirs[idx] ? ', you can take it' : ''));
    });
    // Each tray holds what the player on that edge has taken.
    var top = fl ? 'r' : 'b';
    fillTray(trayTop, top);
    fillTray(trayBot, top === 'r' ? 'b' : 'r');
    trayTop.classList.add('flip');

    var line = turnLine(set.marks === 'strong' ? thr.free : 0);
    turnEl.className = 'turn ' + (over ? (st.result.winner || '') : st.turn);
    turnEl.innerHTML = (cpu() && !over && st.turn === meta.you && window.OGPipSeat ? OGPipSeat.html() : '') + line;   // v1.230.0 your Pip (js/pip-seat.js)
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
    bigBtn.setAttribute('aria-pressed', set.big ? 'true' : 'false');
    thrBtn.classList.toggle('off', set.threat === 'off');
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
  // free: how many of your pieces can be taken for free (Strong marks), "2 pieces can be taken" (XQ-3: plain words).
  function turnLine(free) {
    var r = st.result;
    if (r) {
      var head = r.winner ? winLine(r.winner) : 'Draw';
      return (r.winner ? '<span class="dot"></span>' : '') + esc(head) + ' <span class="over">' + esc(reason(r)) + '</span>';
    }
    var chk = X.inCheck(st.board, st.turn);
    return '<span class="dot"></span>' + esc(who(st.turn)) + ' to move' + (chk ? ' <span class="chk">Check</span>' : '') +
      (free ? ' <span class="cnt">' + free + (free === 1 ? ' piece' : ' pieces') + ' can be taken</span>' : '') +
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
    var x = st.board[t];
    var r = X.move(st, f, t);
    sel = -1;
    if (!r) { toast('Not a legal move.'); render(); return; }
    focusView = view(t);
    save();
    render();
    tell(st.moves[st.moves.length - 1]);
    var banner = effects(f, t, x);
    if (st.result) finish(banner ? 1300 : 0);
    else if (cpuTurn()) startThink();
  }
  // Screen-reader words for a capture or a check (the turn line says whose move it is).
  function tell(m) {
    var chk = !st.result && X.inCheck(st.board, st.turn), w = '';
    if (m && m.x) w = pieceName(m.p) + ' takes ' + pieceName(m.x) + ' on ' + where(m.t) + '.';
    if (st.result && st.result.reason === 'checkmate') w += (w ? ' ' : '') + 'Checkmate.';
    else if (chk) {
      w += (w ? ' ' : '') + 'Check! ' + SIDE[st.turn] + ' general is in check by ' +
        X.checkers(st.board, st.turn).map(function (c) { return pieceName(st.board[c.f]); }).join(' and ') + '.';
    }
    sayEl.textContent = w;
  }
  // Effects only, after the move is made and drawn; they never change the game or the
  // computer's timing. A capture: the taken piece shakes, cracks and fades (a copy drawn over
  // the point), then the mover slides in and lands. A check: the board shakes and "Check!"
  // pops up; the general glows (CSS) until the check ends. Checkmate: a banner.
  // Reduced motion: no shake or slide; the crack shows still and the copy fades.
  var CAP_MS = 520, LAND_AT = 300, LAND_MS = 220;
  function effects(f, t, x) {
    var FX = window.FX, m = st.moves[st.moves.length - 1];
    if (!FX || !m || !FX.on()) return;
    var wait = 0;
    if (m.x && x) { capture(f, t, x); wait = LAND_AT + LAND_MS; FX.burst(pts[t], 9, 0.55); }
    if (st.result && st.result.reason === 'checkmate') {
      FX.vibrate(30);
      return !!FaceToFace.badge(boardEl, 'Checkmate', { place: 'over', ms: 1100 });
    } else if (!st.result && X.inCheck(st.board, st.turn)) {
      var n = st.moves.length;
      later(function () {
        if (st.moves.length !== n) return;
        if (!FX.reduced()) { wrapEl.classList.remove('shake'); void wrapEl.offsetWidth; wrapEl.classList.add('shake'); }
        FaceToFace.badge(boardEl, 'Check! \u5c06\u519b', { place: 'over', ms: 900, cls: 'xq-check' });
        FX.vibrate(15);
      }, wait);
    }
  }
  function later(fn, ms) { if (ms) setTimeout(fn, ms); else fn(); }
  function capture(f, t, x) {
    var FX = window.FX, still = FX.reduced(), pt = pts[t];
    var g = document.createElement('span');
    g.className = 'xq-ghost';
    g.style.left = pt.style.left; g.style.top = pt.style.top;
    var d = disc(x);
    d.insertAdjacentHTML('beforeend', '<svg class="crack" viewBox="0 0 20 20" aria-hidden="true">' +
      '<path pathLength="1" d="M10 1.5 8.6 6.2 11.4 8.4 7.8 11.6 10.6 14.2 9.2 18.5M8.6 6.2 4.4 5.8M11.4 8.4 16.2 7.2M7.8 11.6 3.2 13.4M10.6 14.2 15 15.6"/></svg>');
    g.appendChild(d);
    boardEl.appendChild(g);
    var gone = function () { g.remove(); };
    var a;
    if (still) {
      a = g.animate ? g.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: 420, easing: 'ease-out', fill: 'forwards' }) : null;
    } else {
      d.animate([{ transform: 'none' }, { transform: 'translateX(-7%) rotate(-6deg)', offset: 0.1 }, { transform: 'translateX(6%) rotate(5deg)', offset: 0.22 },
        { transform: 'translateX(-4%) rotate(-3deg)', offset: 0.34 }, { transform: 'translateX(2%)', offset: 0.44 },
        { transform: 'none', offset: 0.55 }, { transform: 'scale(.92)' }], { duration: CAP_MS, easing: 'ease-out' });
      d.querySelector('.crack path').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 1, offset: 0.2 }, { strokeDashoffset: 0, offset: 0.5 }, { strokeDashoffset: 0 }],
        { duration: CAP_MS, fill: 'forwards' });
      a = g.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: CAP_MS, easing: 'ease-in', fill: 'forwards' });
    }
    if (a) a.onfinish = gone; else setTimeout(gone, CAP_MS);
    // The mover waits on its old point, then slides over and lands (reduced motion: fades in).
    var pc = pt.querySelector('.pc');
    if (!pc || !pc.animate) return;
    if (still) { pc.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 220, fill: 'backwards' }); return; }
    var r0 = pts[f].getBoundingClientRect(), r1 = pt.getBoundingClientRect();
    var dx = r0.left - r1.left, dy = r0.top - r1.top;
    // Upside-down pieces (face-to-face) only turn their glyph, so the disc moves as drawn.
    pt.classList.add('landing');
    var mv = pc.animate([{ transform: 'translate(' + dx + 'px, ' + dy + 'px)' },
      { transform: 'translate(0, 0) scale(1.08)', offset: 0.75 }, { transform: 'none' }],
    { duration: LAND_MS, delay: LAND_AT, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'backwards' });
    var down = function () { pt.classList.remove('landing'); };
    if (mv) { mv.onfinish = down; mv.oncancel = down; } else down();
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
  // moves: a line to play first (Play from here, openings.html), as [[from, to]...].
  function newGame(m, moves) {
    stopThink();
    meta = m; st = X.create(); sel = -1; paused = false; rec = false;
    (moves || []).forEach(function (mv) { X.move(st, mv[0], mv[1]); });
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
    $('su-pz').hidden = pick.mode !== 'puzzles';   // v1.246.0 Puzzles: a page of its own (puzzles.html)
    $('su-op').hidden = pick.mode !== 'openings';  // Openings: a page of its own too (openings.html)
  }
  setupEl.addEventListener('click', function (e) {
    var bt = e.target.closest('.seg .btn');
    if (!bt) return;
    pick[bt.dataset.k] = bt.dataset.v;
    drawSetup();
  });
  $('su-go').addEventListener('click', function () {
    if (pick.mode === 'puzzles') { save(); location.href = 'puzzles.html'; return; }
    if (pick.mode === 'openings') { save(); location.href = 'openings.html'; return; }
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
  // Threat marks sheet: Threats Off / Mine / Both, Marks Soft / Strong; each tap is kept at once.
  function drawSheet() {
    thrSheet.querySelectorAll('.seg .btn').forEach(function (bt) {
      bt.setAttribute('aria-pressed', set[bt.dataset.k] === bt.dataset.v ? 'true' : 'false');
    });
  }
  function closeSheet() { thrSheet.classList.remove('show'); thrBtn.focus({ preventScroll: true }); }
  thrBtn.addEventListener('click', function () {
    drawSheet();
    thrSheet.classList.add('show');
    thrSheet.querySelector('.btn[aria-pressed="true"]').focus();
  });
  thrSheet.addEventListener('click', function (e) {
    var bt = e.target.closest('.seg .btn');
    if (!bt) return;
    set[bt.dataset.k] = bt.dataset.v;
    saveSet(); drawSheet(); render();
  });
  $('th-x').addEventListener('click', closeSheet);
  bigBtn.addEventListener('click', function () { set.big = !set.big; saveSet(); render(); });
  ftfBtn.addEventListener('click', function () { set.ftf = !set.ftf; if (set.ftf) set.rotate = false; saveSet(); render(); });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && thrSheet.classList.contains('show')) { closeSheet(); return; }
    if (thrSheet.classList.contains('show')) return;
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
  // ?new: back from the puzzle page (v1.246.1): the New game box opens on the last Versus mode.
  if (/[?&]new\b/.test(location.search)) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!setupEl.classList.contains('show')) openSetup();
  }
  // ?from=<opening>&level=<l>: Play from here (openings.html). A vs computer game with the opening's line already
  // played, you on its side (Red openings as Red, Black defences as Black). A game in progress is asked about first.
  var fromQ = /[?&]from=([a-z-]+)/.exec(location.search), lvQ = /[?&]level=(easy|medium|hard)\b/.exec(location.search);
  var line = fromQ && (window.XiangqiOpeningsData || []).filter(function (o) { return o.id === fromQ[1]; })[0];
  if (fromQ) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ } }
  if (line && (!inProgress() || window.confirm('Start from this opening? The game in progress will be lost.'))) {
    var at = function (q) { return (9 - +q[1]) * 9 + 'abcdefghi'.indexOf(q[0]); };
    set.mode = 'cpu'; set.level = lvQ ? lvQ[1] : set.level; set.you = line.side;
    saveSet();
    setupEl.classList.remove('show');
    newGame({ mode: 'cpu', level: set.level, you: set.you }, line.moves.map(function (m) { return [at(m.slice(0, 2)), at(m.slice(2))]; }));
  }
  // For the browser test.
  window.XiangqiUI = { get st() { return st; }, get meta() { return meta; }, get thinking() { return think.on; }, get paused() { return paused; } };
})();
