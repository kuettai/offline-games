// Reversi UI. Two players on one phone (Face-to-face on by default) or you vs the computer (Easy, Medium, Hard;
// you pick Black, who moves first, or White). Tap a square with a dot to play. Flips run as a wave (reversi-fx.js);
// a side with no move passes on its own, with a banner. Undo, resign, new game, pause (P / Esc, and when the page
// is hidden). Saved after every move (og.reversi.v1: the setup and the move list), reopened paused.
(function () {
  'use strict';
  var KEY = 'og.reversi.v1', SET_KEY = 'og.reversi.settings';
  var R = window.Reversi, AI = window.ReversiAI;
  var $ = function (id) { return document.getElementById(id); };
  var main = $('rv'), band = $('band'), boardEl = $('board'), panel = $('panel'), pnText = $('pn-text'), banner = $('banner');
  var turnEl = $('turn'), turnBot = $('turn-bot'), mvEl = $('mv'), infoEl = $('info');
  var pauseBtn = $('pause'), undoBtn = $('undo'), resignBtn = $('resign'), newBtn = $('new'), hintsBtn = $('hints'), ftfBtn = $('ftf');
  var ov = $('overlay'), setupEl = $('setup');
  var LEVELS = ['easy', 'medium', 'hard'], CPU_WAIT = 450, PASS_MS = 1300;
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';

  // game: the setup of the game on the board; set: the choices kept for the next game.
  var st, game = { mode: 'cpu', level: 'easy', you: 1 }, paused = false, rec = false;
  var wait = 0, cpuT = 0, passing = false, flipped = [], focusAt = 19, cells = [];
  var set = { mode: 'cpu', level: 'easy', you: 1, hints: true, ftf: true };
  var s0 = null;
  try {
    s0 = JSON.parse(localStorage.getItem(SET_KEY));
    if (s0) {
      if (s0.mode === 'two' || s0.mode === 'cpu') set.mode = s0.mode;
      if (LEVELS.indexOf(s0.level) >= 0) set.level = s0.level;
      if (s0.you === 1 || s0.you === 2) set.you = s0.you;
      if (typeof s0.hints === 'boolean') set.hints = s0.hints;
    }
  } catch (e) { s0 = null; }
  set.ftf = FaceToFace.initial(s0);   // Face-to-face is ON until the player saves another choice.
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }

  function cpu() { return game.mode === 'cpu'; }
  function cpuSide() { return cpu() ? 3 - game.you : 0; }
  function colourName(p) { return p === 1 ? 'Black' : 'White'; }
  function name(p) { return cpu() ? (p === game.you ? 'You' : 'Computer') : colourName(p); }
  function ftfOn() { return set.ftf && !cpu(); }
  function disc(p) { return '<span class="disc-i ' + (p === 1 ? 'b' : 'w') + '" aria-hidden="true"></span>'; }
  function busy() { return !!wait || !!cpuT || passing; }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ mode: game.mode, level: game.level, you: game.you, moves: st.moves,
        result: st.result && st.result.reason === 'resign' ? st.result : null, paused: paused, rec: rec }));
    } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var g = JSON.parse(localStorage.getItem(KEY));
      if (!g || !Array.isArray(g.moves) || (g.mode !== 'two' && g.mode !== 'cpu')) return false;
      st = R.replay(g.moves);
      if (st.moves.length !== g.moves.length) return false;   // corrupt: start fresh
      if (!st.result && g.result && g.result.reason === 'resign' && (g.result.winner === 1 || g.result.winner === 2)) st.result = g.result;
      game = { mode: g.mode, level: LEVELS.indexOf(g.level) >= 0 ? g.level : 'easy', you: g.you === 2 ? 2 : 1 };
      rec = !!g.rec;
      paused = !st.result && st.moves.length > 0;   // a game in progress opens paused
      var last = st.log[st.log.length - 1];
      flipped = last ? last.flips.slice() : [];
      return true;
    } catch (e) { return false; }
  }

  // ---- drawing ----
  function build() {
    boardEl.textContent = '';
    cells = [];
    for (var i = 0; i < 64; i++) {
      var el = document.createElement('button');
      el.type = 'button'; el.className = 'sq'; el.dataset.i = String(i);
      boardEl.appendChild(el);
      cells.push(el);
    }
    [[25, 25], [75, 25], [25, 75], [75, 75]].forEach(function (p) {
      var s = document.createElement('i');
      s.className = 'star'; s.style.left = p[0] + '%'; s.style.top = p[1] + '%';
      boardEl.appendChild(s);
    });
  }
  function myTurn() { return !st.result && !paused && !busy() && (!cpu() || st.turn === game.you); }
  function render() {
    var lg = myTurn() ? R.legal(st) : [], ftf = ftfOn(), last = st.moves.length ? st.moves[st.moves.length - 1] : -1;
    main.classList.toggle('ftf', ftf);
    main.classList.toggle('hints', set.hints);
    FaceToFace.apply(ftf);
    cells.forEach(function (el, i) {
      var v = st.b[i], d = el.firstChild, can = lg.indexOf(i) >= 0;
      if (v && !d) { d = document.createElement('span'); d.className = 'disc'; d.setAttribute('aria-hidden', 'true'); el.appendChild(d); }
      if (!v && d) { el.removeChild(d); d = null; }
      if (d) d.className = 'disc' + (v === 2 ? ' w' : '');
      el.className = 'sq' + (can ? ' can' : '') + (i === last ? ' last' : '') + (v && flipped.indexOf(i) >= 0 ? ' fl' : '');
      el.setAttribute('aria-label', R.name(i) + ', ' + (v ? colourName(v).toLowerCase() : can ? 'you can play here' : 'empty') + (i === last ? ', last move' : ''));
      el.setAttribute('aria-disabled', can ? 'false' : 'true');
      el.tabIndex = i === focusAt ? 0 : -1;
    });
    var c = R.count(st.b), over = !!st.result;
    [1, 2].forEach(function (p) {
      $('sc-' + p).textContent = String(c[p]);
      $('nm-' + p).textContent = name(p);
      $('pill-' + p).className = 'pill p' + p + (!over && st.turn === p ? ' on' : '');
      $('pill-' + p).setAttribute('aria-label', name(p) + (cpu() ? ' (' + colourName(p) + ')' : '') + ': ' + c[p] + ' discs');
    });
    mvEl.textContent = over ? 'Game over' : 'Move ' + (st.moves.length + 1);
    var line = turnLine(), who = over ? (st.result.winner || 0) : st.turn;
    band.className = 'band p' + who + (ftf ? ' ftf' : '');
    turnEl.innerHTML = line;
    turnBot.className = 'turn bot-turn p' + who;
    turnBot.innerHTML = line;
    var started = st.moves.length > 0;
    undoBtn.disabled = paused || !started || undoTo() < 0;
    resignBtn.disabled = paused || over || !started;
    pauseBtn.disabled = over || !started;
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    panel.hidden = !paused;
    if (paused) pnText.textContent = 'Move ' + (st.moves.length + 1) + '. ' + (cpu() && st.turn === game.you ? 'Your turn.' : name(st.turn) + ' to play.');
    hintsBtn.setAttribute('aria-pressed', set.hints ? 'true' : 'false');
    ftfBtn.hidden = cpu();
    ftfBtn.setAttribute('aria-pressed', set.ftf ? 'true' : 'false');
    infoEl.textContent = cpu() ? 'Vs the computer, ' + cap(game.level) + '. You play ' + colourName(game.you) + '.' : 'Two players on one phone.';
    boardEl.dataset.moves = String(st.moves.length);
    boardEl.dataset.busy = busy() ? '1' : '0';
    boardEl.dataset.turn = String(st.turn);
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function winText(r) { return !r.winner ? 'Draw' : cpu() ? (r.winner === game.you ? 'You win' : 'Computer wins') : colourName(r.winner) + ' wins'; }
  function turnLine() {
    var r = st.result;
    if (r) {
      var sc = 'Black ' + r.score[1] + ' \u2013 ' + r.score[2] + ' White';
      var why = r.reason === 'resign' ? (cpu() ? (r.winner === game.you ? 'Computer' : 'You') : colourName(3 - r.winner)) + ' resigned. ' : '';
      return (r.winner ? disc(r.winner) : '') + '<span class="txt">' + winText(r) + '</span> <span class="over">' + why + sc + '</span>';
    }
    if (cpu()) return disc(st.turn) + '<span class="txt">' + (st.turn === game.you ? 'Your turn' : 'Computer\u2019s turn') + '</span>';
    return disc(st.turn) + '<span class="txt">' + colourName(st.turn) + '\u2019s turn</span>';
  }

  // ---- play ----
  var toast = FaceToFace.toast(), sayEl = document.createElement('p');
  sayEl.className = 'sr-only'; sayEl.setAttribute('aria-live', 'polite'); main.appendChild(sayEl);
  function say(t) { sayEl.textContent = t; }

  function tap(i) {
    if (st.result || paused || busy()) return;
    if (cpu() && st.turn !== game.you) return;
    if (st.b[i]) { toast('That square is taken.'); return; }
    if (!R.canPlay(st.b, i, st.turn)) { toast('No flips there. Pick a square with a dot.'); return; }
    play(i);
  }
  function play(i) {
    var m = R.move(st, i);
    if (!m) return;
    focusAt = i;
    flipped = m.flips.slice();
    save();
    render();
    var x0 = i % 8, y0 = Math.floor(i / 8);
    var ms = window.ReversiFX ? ReversiFX.move(cells[i].firstChild, m.flips.map(function (k) {
      return { el: cells[k].firstChild, dist: Math.max(Math.abs(k % 8 - x0), Math.abs(Math.floor(k / 8) - y0)) };
    })) : 0;
    say(name(m.p) + ' ' + R.name(i) + ', ' + m.flips.length + (m.flips.length === 1 ? ' disc flips.' : ' discs flip.'));
    wait = setTimeout(function () { wait = 0; after(m); }, document.hidden ? 0 : ms + 40);
    render();
  }
  function after(m) {
    if (st.result) { finish(); return; }
    if (m.pass) {
      passing = true; render();
      var t = name(m.pass) === 'You' ? 'You have no move: pass.' : name(m.pass) + ' has no move: pass.';
      say(t);
      showBanner(t, m.p);   // read by the side that plays again (upside down for White, face-to-face)
      wait = setTimeout(function () { wait = 0; passing = false; hideBanner(); next(); }, PASS_MS);
      return;
    }
    next();
  }
  function showBanner(t, p) { banner.textContent = t; banner.className = 'banner show p' + (p || 0); }
  function hideBanner() { banner.className = 'banner'; }
  // The computer's turn: a short wait, then it plays.
  function next() {
    render();
    if (!cpu() || st.result || paused || st.turn !== cpuSide() || busy()) return;
    cpuT = setTimeout(function () {
      cpuT = 0;
      if (paused || st.result || !cpu() || st.turn !== cpuSide()) { render(); return; }
      play(AI.pick(st.b, st.turn, game.level));
    }, CPU_WAIT);
    render();
  }
  function stopAll() {
    if (cpuT) { clearTimeout(cpuT); cpuT = 0; }
    if (wait) { clearTimeout(wait); wait = 0; }
    passing = false; hideBanner();
  }

  function finish() {
    var r = st.result, w = r.winner, margin = Math.abs(r.score[1] - r.score[2]);
    if (!rec) {
      rec = true;
      var ex = { black: w === 1 ? 1 : 0, white: w === 2 ? 1 : 0, draws: w ? 0 : 1 };
      if (cpu()) {
        ex[game.level] = w === game.you ? 1 : 0;
        Stats.record('reversi', { result: w === game.you ? 'win' : w ? 'loss' : 'end', score: r.score[game.you], level: game.level, extra: ex });
      } else {
        Stats.record('reversi', { result: 'end', score: w ? r.score[w] : r.score[1], level: 'two', extra: ex });
      }
    }
    save();
    render();
    var title = $('ov-title');
    title.innerHTML = (w ? disc(w) + ' ' : '') + winText(r);
    $('ov-text').textContent = (r.reason === 'resign' ? 'Resigned. ' : 'No more moves. ') + 'Black ' + r.score[1] + ', White ' + r.score[2] +
      (w && margin ? ' (by ' + margin + ').' : '.');
    FaceToFace.dialog(ov);
    var ms = 0;
    if (r.reason !== 'resign' && w && window.ReversiFX) {
      var ds = [];
      cells.forEach(function (el, i) { if (st.b[i] === w && el.firstChild) ds.push({ el: el.firstChild, row: Math.floor(i / 8) }); });
      ReversiFX.end(ds);
      ms = window.FX && FX.on() && !FX.reduced() ? 900 : 0;
      if (window.FX && FX.on() && FaceToFace.badge(boardEl, winText(r), { place: 'over', ms: 1000 })) ms = 1200;
    }
    var show = function () { if (st.result !== r) return; ov.classList.add('show'); $('ov-new').focus(); };
    if (ms) setTimeout(show, ms); else show();
  }
  function newGame() {
    stopAll();
    game = { mode: set.mode, level: set.level, you: set.you };
    st = R.create(); paused = false; rec = false; flipped = []; focusAt = 19;
    ov.classList.remove('show');
    save(); render(); next();
  }
  function inProgress() { return st.moves.length > 0 && !st.result; }
  function setPaused(v, quiet) {
    if (v && !inProgress()) return;
    if (v === paused) return;
    paused = v;
    if (paused) {
      // a running move finishes at once: its pass or the computer's reply waits for Resume
      var was = !!wait || passing;
      stopAll();
      if (was) render();
    }
    save(); render();
    if (!quiet) (paused ? $('resume') : pauseBtn).focus({ preventScroll: true });
    if (!paused) next();
  }
  // Undo: two players, one move back; vs the computer, back to your last turn before its reply.
  function undoTo() {
    var n = st.moves.length;
    if (!n) return -1;
    if (!cpu()) return n - 1;
    for (var L = n - 1; L >= 0; L--) {
      var r = R.replay(st.moves.slice(0, L));
      if (r.turn === game.you && !r.result) return L;
    }
    return -1;
  }

  boardEl.addEventListener('click', function (e) {
    var b = e.target.closest('.sq');
    if (b) tap(+b.dataset.i);
  });
  boardEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  boardEl.addEventListener('keydown', function (e) {
    var b = e.target.closest('.sq');
    if (!b) return;
    var i = +b.dataset.i, x = i % 8, y = Math.floor(i / 8);
    var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) {
      e.preventDefault();
      x = Math.min(7, Math.max(0, x + d[0])); y = Math.min(7, Math.max(0, y + d[1]));
      focusAt = y * 8 + x;
      cells.forEach(function (c, k) { c.tabIndex = k === focusAt ? 0 : -1; });
      cells[focusAt].focus();
    } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); focusAt = i; tap(i); }
  });
  undoBtn.addEventListener('click', function () {
    var L = undoTo();
    if (L < 0) return;
    stopAll();
    R.undo(st, st.moves.length - L);
    var last = st.log[st.log.length - 1];
    flipped = last ? last.flips.slice() : [];
    rec = false;
    ov.classList.remove('show');
    save(); render(); next();
  });

  // ---- New game box ----
  var draft = null;
  function drawSetup() {
    setupEl.querySelectorAll('[data-k]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(draft[b.dataset.k]) === b.dataset.v ? 'true' : 'false');
    });
    $('su-cpu').hidden = draft.mode !== 'cpu';
    var h = $('su-hints');
    h.setAttribute('aria-checked', draft.hints ? 'true' : 'false');
    h.querySelector('.tgl-v').textContent = draft.hints ? 'On' : 'Off';
  }
  function openSetup() {
    ov.classList.remove('show');
    draft = { mode: set.mode, level: set.level, you: set.you, hints: set.hints };
    drawSetup();
    setupEl.classList.add('show');
    $('su-go').focus();
  }
  function closeSetup() { setupEl.classList.remove('show'); newBtn.focus({ preventScroll: true }); }
  setupEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]');
    if (!b) { if (e.target === setupEl) closeSetup(); return; }
    draft[b.dataset.k] = b.dataset.k === 'you' ? +b.dataset.v : b.dataset.v;
    drawSetup();
  });
  $('su-hints').addEventListener('click', function () { draft.hints = !draft.hints; drawSetup(); });
  $('su-go').addEventListener('click', function () {
    if (inProgress() && !window.confirm('Start a new game? This game will be lost.')) return;
    setupEl.classList.remove('show');
    set.mode = draft.mode; set.level = draft.level; set.you = draft.you; set.hints = draft.hints;
    saveSet(); newGame();
  });
  $('su-x').addEventListener('click', closeSetup);
  newBtn.addEventListener('click', openSetup);
  resignBtn.addEventListener('click', function () {
    var me = cpu() ? game.you : st.turn;
    if (!window.confirm(cpu() ? 'Resign this game? The computer wins.' : colourName(me) + ': resign this game? ' + colourName(3 - me) + ' wins.')) return;
    stopAll();
    R.resign(st, me); finish();
  });
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  $('resume').addEventListener('click', function () { setPaused(false); });
  $('ov-new').addEventListener('click', openSetup);
  $('ov-close').addEventListener('click', function () { ov.classList.remove('show'); newBtn.focus(); });
  hintsBtn.addEventListener('click', function () { set.hints = !set.hints; saveSet(); render(); });
  ftfBtn.addEventListener('click', function () { set.ftf = !set.ftf; saveSet(); render(); });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (setupEl.classList.contains('show')) { if (e.key === 'Escape') closeSetup(); return; }
    if (e.key === 'Escape' && ov.classList.contains('show')) { ov.classList.remove('show'); return; }
    if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && paused)) { e.preventDefault(); setPaused(!paused); }
    else if ((e.key === 'u' || e.key === 'U') && !undoBtn.disabled) undoBtn.click();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPaused(true, true); });
  document.addEventListener('og:exit', function () { setPaused(true, true); });

  var firstVisit = false;
  try { firstVisit = !s0 && !localStorage.getItem(KEY); } catch (e) { /* storage blocked: no box */ }
  if (!load()) { st = R.create(); game = { mode: set.mode, level: set.level, you: set.you }; }
  build();
  render();
  if (firstVisit) openSetup();   // a new player picks who plays before the first move
  if (st.result && !rec) finish();
  else next();
})();
