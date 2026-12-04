// Stack Tac Toe UI: two players on one device. Tap a cup in your tray or on the board,
// then a marked square. Undo (any number), resign, new game, pause (P / Esc, and when the
// page is hidden). Saved after every move (og.stacktac.v1, the move list) and reopened paused.
// View: fixed, "Rotate each turn" (board and trays turn for the player to move) or
// "Face-to-face" (the top player's words drawn upside down). 4 x 4 is a variant.
(function () {
  'use strict';
  var KEY = 'og.stacktac.v1', SET_KEY = 'og.stacktac.settings';
  var T = StackTac;
  var $ = function (id) { return document.getElementById(id); };
  var main = $('stk'), band = $('band'), boardEl = $('board'), panel = $('panel'), pnText = $('pn-text');
  var turnEl = $('turn'), turnBot = $('turn-bot'), trayTop = $('tray-top'), trayBot = $('tray-bot');
  var pauseBtn = $('pause'), undoBtn = $('undo'), resignBtn = $('resign'), newBtn = $('new');
  var rotBtn = $('rotate'), ftfBtn = $('ftf'), bigBtn = $('big'), ov = $('overlay');
  var NAME = { 1: 'Player 1', 2: 'Player 2' };
  var SIZE = T.SIZE;
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';

  var st, sel = null, paused = false, rec = false, focusView = 4, cells = [];
  var set = { rotate: false, ftf: false, big: false };
  try {
    var s0 = JSON.parse(localStorage.getItem(SET_KEY));
    if (s0) { set.rotate = !!s0.rotate; set.ftf = !!s0.ftf && !s0.rotate; set.big = !!s0.big; }
  } catch (e) { /* defaults */ }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ n: st.n, moves: T.encode(st), result: st.result, paused: paused, rec: rec }));
    } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var g = JSON.parse(localStorage.getItem(KEY));
      if (!g || !Array.isArray(g.moves)) return false;
      st = T.replay(g.moves, { n: g.n });
      if (st.moves.length !== g.moves.length) return false;  // corrupt: start fresh
      if (!st.result && g.result && g.result.reason === 'resign') st.result = g.result;  // not in the move list
      rec = !!g.rec;
      paused = !st.result && st.moves.length > 0;  // a game in progress opens paused
      return true;
    } catch (e) { return false; }
  }

  // ---- drawing ----
  // A cup seen from above: a tinted disc in the player's ink, 1-3 rim rings (one per size step),
  // and the player's marker in the middle: a dot for Player 1, a triangle for Player 2.
  var R = [17, 29, 42];
  function cup(p, s) {
    var r = R[s], out = '<circle class="body" cx="50" cy="50" r="' + r + '"/>';
    for (var k = 1; k <= s + 1; k++) out += '<circle class="rim" cx="50" cy="50" r="' + (r - 7 * k + 1) + '"/>';
    var m = r * 0.3;
    out += p === 1 ? '<circle class="mk" cx="50" cy="50" r="' + m + '"/>'
      : '<path class="mk" d="M50 ' + (50 - m * 1.25) + 'L' + (50 + m * 1.2) + ' ' + (50 + m * .85) + 'H' + (50 - m * 1.2) + 'Z"/>';
    return '<svg class="cup p' + p + ' s' + s + '" viewBox="0 0 100 100" aria-hidden="true">' + out + '</svg>';
  }
  function marker(p) {
    return '<svg class="mark p' + p + '" viewBox="0 0 20 20" aria-hidden="true">' +
      (p === 1 ? '<circle cx="10" cy="10" r="7"/>' : '<path d="M10 2.5 18 17H2Z"/>') + '</svg>';
  }

  function build() {
    boardEl.textContent = '';
    boardEl.style.setProperty('--n', st.n);
    main.classList.toggle('n4', st.n === 4);
    cells = [];
    for (var i = 0; i < st.n * st.n; i++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sq'; b.tabIndex = -1; b.dataset.i = String(i);
      boardEl.appendChild(b);
      cells.push(b);
    }
  }
  function flipped() { return set.rotate && st.turn === 2 && !st.result; }
  function view(i) { return flipped() ? st.n * st.n - 1 - i : i; }
  function where(i) { return 'abcd'[i % st.n] + (st.n - Math.floor(i / st.n)); }
  function cupName(x) { return NAME[x.p] + ' ' + SIZE[x.s]; }
  function selTargets() { return sel ? T.targets(st, sel.f, sel.s) : []; }

  function render() {
    var over = !!st.result, n = st.n, tg = selTargets(), fl = flipped();
    var last = st.moves[st.moves.length - 1], win = over && st.result.line ? st.result.line : [];
    main.classList.toggle('ftf', set.ftf);
    main.classList.toggle('flipped', fl);
    band.classList.toggle('ftf', set.ftf);
    boardEl.dataset.flipped = fl ? '1' : '0';
    cells.forEach(function (el, idx) {
      var v = view(idx), stack = st.board[idx], tp = stack[stack.length - 1], t = tg.indexOf(idx) >= 0;
      el.style.gridRow = String(Math.floor(v / n) + 1);
      el.style.gridColumn = String(v % n + 1);
      el.innerHTML = tp ? cup(tp.p, tp.s) : '';
      el.className = 'sq' + (sel && sel.f === idx ? ' sel' : '') + (t ? ' tgt' + (tp ? ' cover' : '') : '') +
        (last && (idx === last.t || idx === last.f) ? ' last' + (idx === last.f ? ' from' : '') : '') +
        (win.indexOf(idx) >= 0 ? ' win p' + st.result.winner : '');
      el.tabIndex = v === focusView ? 0 : -1;
      el.setAttribute('aria-label', where(idx) + ', ' + (tp ? cupName(tp) + (stack.length > 1 ? ', stack of ' + stack.length : '') : 'empty') +
        (sel && sel.f === idx ? ', selected' : '') + (t ? (tp ? ', cover it' : ', put it here') : ''));
    });
    // Normally Player 2 sits at the top. Rotate each turn: the player to move is at the bottom.
    var topP = fl ? 1 : 2;
    fillTray(trayTop, topP);
    fillTray(trayBot, T.other(topP));

    var line = turnLine();
    var who = over ? (st.result.winner || 0) : st.turn;
    band.className = 'band p' + who + (set.ftf ? ' ftf' : '');
    turnEl.innerHTML = line;
    turnBot.className = 'turn bot-turn p' + who;
    turnBot.innerHTML = line;

    var started = st.moves.length > 0;
    undoBtn.disabled = paused || !started;
    resignBtn.disabled = paused || over || !started;
    pauseBtn.disabled = over || !started;
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    panel.hidden = !paused;
    if (paused) pnText.textContent = 'Move ' + (st.moves.length + 1) + '. ' + NAME[st.turn] + ' to play.';
    rotBtn.setAttribute('aria-pressed', set.rotate ? 'true' : 'false');
    ftfBtn.setAttribute('aria-pressed', set.ftf ? 'true' : 'false');
    bigBtn.setAttribute('aria-pressed', set.big ? 'true' : 'false');
    boardEl.dataset.moves = String(st.moves.length);
  }
  function fillTray(el, p) {
    el.textContent = '';
    el.className = 'tray p' + p + (el === trayTop ? ' top' : ' bot') + (!st.result && st.turn === p ? ' on' : '');
    el.dataset.p = String(p);
    el.setAttribute('aria-label', NAME[p] + ' cups to place');
    var lab = document.createElement('span');
    lab.className = 'who';
    lab.innerHTML = marker(p) + '<span>' + NAME[p] + '</span>';
    el.appendChild(lab);
    for (var s = 0; s < 3; s++) {
      var c = st.reserve[p][s], b = document.createElement('button');
      b.type = 'button'; b.className = 'res' + (sel && sel.f < 0 && sel.s === s && st.turn === p ? ' sel' : '');
      b.dataset.p = String(p); b.dataset.s = String(s);
      b.disabled = !c || paused || !!st.result;
      b.innerHTML = cup(p, s) + '<span class="cnt">×' + c + '</span>';
      b.setAttribute('aria-label', NAME[p] + ' ' + SIZE[s] + ', ' + c + ' left' + (b.className.indexOf('sel') > 0 ? ', selected' : ''));
      b.setAttribute('aria-pressed', b.className.indexOf('sel') > 0 ? 'true' : 'false');
      el.appendChild(b);
    }
  }
  function turnLine() {
    var r = st.result;
    if (r) {
      if (!r.winner) return '<span class="txt">Draw</span> <span class="over">' + reason(r) + '</span>';
      return marker(r.winner) + '<span class="txt">' + NAME[r.winner] + ' wins</span> <span class="over">' + reason(r) + '</span>';
    }
    return marker(st.turn) + '<span class="txt">' + NAME[st.turn] + '\u2019s turn</span>';
  }
  function reason(r) {
    var loser = r.winner ? NAME[T.other(r.winner)] : '';
    return { line: (st.n === 4 ? 'Four' : 'Three') + ' in a row.', reveal: loser + ' lifted a cup and showed the row.',
      both: 'A lift showed ' + NAME[r.winner] + '\u2019s row.', resign: loser + ' resigned.',
      repetition: 'Same position 3 times.', stuck: NAME[st.turn] + ' cannot move.' }[r.reason] || '';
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

  function pickReserve(p, s) {
    if (paused || st.result) return;
    if (p !== st.turn) { toast(NAME[st.turn] + '\u2019s turn.'); return; }
    sel = sel && sel.f < 0 && sel.s === s ? null : { f: -1, s: s };
    if (sel && !selTargets().length) toast('No square for a ' + SIZE[s] + ' cup.');
    render();
  }
  function tap(idx) {
    if (paused || st.result) return;
    var tp = T.top(st, idx);
    if (sel && selTargets().indexOf(idx) >= 0) { play(sel.f, idx, sel.s); return; }
    if (tp && tp.p === st.turn) {
      sel = sel && sel.f === idx ? null : { f: idx, s: tp.s };
      if (sel && !selTargets().length) toast('This cup has nowhere to go.');
    } else if (sel) {
      toast(tp && tp.s >= sel.s ? 'A cup can only cover a smaller cup.' : 'Not a legal move.');
      sel = null;
    } else if (tp) toast('That is ' + NAME[tp.p] + '\u2019s cup.');
    else toast('Pick a cup first.');
    render();
  }
  function play(f, t, s) {
    var m = T.move(st, f, t, s);
    sel = null;
    if (!m) { toast('Not a legal move.'); render(); return; }
    focusView = view(t);
    save();
    render();
    var banner = effects(m);
    if (st.result) finish(banner ? 1300 : 0);
  }
  // Effects only, after the move is drawn: a pop where the cup lands, a puff when it covers one,
  // the row swept and a banner on a win. js/fx.js honours the Effects switch and reduced motion.
  function effects(m) {
    var FX = window.FX;
    if (!FX) return false;
    var el = cells[m.t] && cells[m.t].querySelector('.cup');
    FX.pop(el, m.u ? 0.1 : 0.06);
    if (m.u) FX.burst(cells[m.t], 6, 0.4);
    var r = st.result;
    if (r && r.winner && r.line) {
      FX.sweep(r.line.map(function (i) { return cells[i]; }),
        getComputedStyle(document.documentElement).getPropertyValue(r.winner === 1 ? '--accent-soft' : '--card-2'));
      FX.vibrate(30);
      return !!FX.badge(boardEl, NAME[r.winner] + ' wins', { place: 'over', ms: 1100 });
    }
    return false;
  }
  function finish(wait) {
    var r = st.result;
    if (!rec) {
      rec = true;
      Stats.record('stacktac', { result: 'end', score: st.moves.length, level: st.n === 4 ? 'big' : 'all', extra: {
        p1: r.winner === 1 ? 1 : 0, p2: r.winner === 2 ? 1 : 0, draws: r.winner ? 0 : 1 } });
    }
    save();
    render();
    var title = $('ov-title');
    title.className = r.winner ? 'p' + r.winner : '';
    title.innerHTML = r.winner ? marker(r.winner) + ' ' + NAME[r.winner] + ' wins' : 'Draw';
    $('ov-text').textContent = reason(r) + ' ' + st.moves.length + ' moves.';
    var show = function () { if (st.result !== r) return; ov.classList.add('show'); $('ov-new').focus(); };
    if (wait) setTimeout(show, wait); else show();
  }
  function newGame() {
    st = T.create({ n: set.big ? 4 : 3 }); sel = null; paused = false; rec = false;
    focusView = Math.floor(st.n * st.n / 2);
    ov.classList.remove('show');
    build(); save(); render();
  }
  function inProgress() { return st.moves.length > 0 && !st.result; }
  function setPaused(v, quiet) {
    if (v && !inProgress()) return;
    if (v === paused) return;
    paused = v; sel = null;
    save(); render();
    if (!quiet) (paused ? $('resume') : pauseBtn).focus({ preventScroll: true });
  }

  // Board: click to play; hold (500 ms) to hear how many cups a square holds.
  var hold = 0, held = false;
  boardEl.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.sq');
    held = false;
    if (!b) return;
    clearTimeout(hold);
    hold = setTimeout(function () {
      var n = st.board[+b.dataset.i].length;
      held = true;
      toast(n ? (n === 1 ? '1 cup here.' : n + ' cups in this stack.') : 'Empty square.');
    }, 500);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
    boardEl.addEventListener(ev, function () { clearTimeout(hold); });
  });
  boardEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  boardEl.addEventListener('click', function (e) {
    var b = e.target.closest('.sq');
    if (!b) return;
    if (held) { held = false; return; }
    focusView = view(+b.dataset.i);
    tap(+b.dataset.i);
    cells[+b.dataset.i].focus({ preventScroll: true });
  });
  // Arrow keys move between squares (in screen order); Enter or Space taps.
  boardEl.addEventListener('keydown', function (e) {
    var n = st.n, d = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    var v = focusView + d;
    if (v < 0 || v >= n * n || (Math.abs(d) === 1 && Math.floor(v / n) !== Math.floor(focusView / n))) return;
    focusView = v;
    render();
    cells[flipped() ? n * n - 1 - v : v].focus();
  });
  [trayTop, trayBot].forEach(function (tr) {
    tr.addEventListener('click', function (e) {
      var b = e.target.closest('.res');
      if (!b) return;
      pickReserve(+b.dataset.p, +b.dataset.s);
      var again = tr.querySelector('.res[data-s="' + b.dataset.s + '"]');
      if (again && !again.disabled) again.focus({ preventScroll: true });
    });
  });
  undoBtn.addEventListener('click', function () {
    if (!T.undo(st)) return;
    sel = null;
    if (!st.result) { ov.classList.remove('show'); }
    save(); render();
  });
  newBtn.addEventListener('click', function () {
    if (inProgress() && !window.confirm('Start a new game? This game will be lost.')) return;
    newGame();
  });
  resignBtn.addEventListener('click', function () {
    var a = NAME[st.turn], b = NAME[T.other(st.turn)];
    if (!window.confirm(a + ': resign this game? ' + b + ' wins.')) return;
    T.resign(st, st.turn); finish();
  });
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  $('resume').addEventListener('click', function () { setPaused(false); });
  $('ov-new').addEventListener('click', newGame);
  $('ov-close').addEventListener('click', function () { ov.classList.remove('show'); newBtn.focus(); });
  rotBtn.addEventListener('click', function () { set.rotate = !set.rotate; if (set.rotate) set.ftf = false; saveSet(); render(); });
  ftfBtn.addEventListener('click', function () { set.ftf = !set.ftf; if (set.ftf) set.rotate = false; saveSet(); render(); });
  bigBtn.addEventListener('click', function () {
    var want = !set.big;
    if (inProgress() && !window.confirm('Start a new game on the ' + (want ? '4 x 4' : '3 x 3') + ' board? This game will be lost.')) return;
    set.big = want; saveSet(); newGame();
  });
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && ov.classList.contains('show')) { ov.classList.remove('show'); return; }
    if (e.key === 'Escape' && sel && !paused) { sel = null; render(); return; }
    if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && paused)) { e.preventDefault(); setPaused(!paused); }
    else if ((e.key === 'u' || e.key === 'U') && !undoBtn.disabled) undoBtn.click();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPaused(true, true); });
  document.addEventListener('og:exit', function () { setPaused(true, true); });

  // How to play: a tiny board where Player 1's row runs corner to corner and one red cup sits under a blue one.
  (function () {
    var pic = $('howto-pic'), g = [[1, 2], [2, 1], null, null, [1, 1], [2, 0], [2, 2], null, [1, 0]];
    pic.innerHTML = g.map(function (c, i) {
      return '<span class="' + ([0, 4, 8].indexOf(i) >= 0 ? 'w' : '') + '">' + (c ? cup(c[0], c[1]) : '') + '</span>';
    }).join('');
  })();

  if (!load()) st = T.create({ n: set.big ? 4 : 3 });
  focusView = Math.floor(st.n * st.n / 2);
  build();
  render();
  if (st.result && !rec) finish();
})();
