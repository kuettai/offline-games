// Mancala UI. Two players on one phone (Face-to-face on by default) or you vs the computer
// (Easy or Hard; you are Player 1, bottom row, and go first). Tap a pit on your side to sow it.
// The seeds drop one pit at a time (instant with reduced motion). Undo, resign, new game,
// pause (P / Esc, and when the page is hidden). Saved after every move (og.mancala.v1: the
// mode and the move list) and reopened paused.
(function () {
  'use strict';
  var KEY = 'og.mancala.v1', SET_KEY = 'og.mancala.settings';
  var S = Mancala;
  var $ = function (id) { return document.getElementById(id); };
  var main = $('sow'), band = $('band'), boardEl = $('board'), panel = $('panel'), pnText = $('pn-text');
  var turnEl = $('turn'), turnBot = $('turn-bot'), whoTop = $('who-top'), whoBot = $('who-bot');
  var pauseBtn = $('pause'), undoBtn = $('undo'), resignBtn = $('resign'), newBtn = $('new');
  var ftfBtn = $('ftf'), ov = $('overlay');
  var MODES = ['two', 'easy', 'hard'];
  var STEP = 170, CPU_WAIT = 550;
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  var st, mode = 'two', paused = false, rec = false;
  var disp = null, hot = {}, anim = 0, cpuT = 0, slots = [];
  var set = { ftf: true, mode: 'two' };
  try {
    var s0 = JSON.parse(localStorage.getItem(SET_KEY));
    if (s0 && MODES.indexOf(s0.mode) >= 0) set.mode = s0.mode;
  } catch (e) { s0 = null; }
  set.ftf = FaceToFace.initial(s0);   // Face-to-face is ON until the player saves another choice.

  function cpu() { return mode !== 'two'; }
  function name(p) { return cpu() ? (p === 1 ? 'You' : 'Computer') : 'Player ' + p; }
  function ftfOn() { return set.ftf && !cpu(); }
  function reduced() { return !!(mq && mq.matches); }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ mode: mode, moves: st.moves, result: st.result, paused: paused, rec: rec }));
    } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var g = JSON.parse(localStorage.getItem(KEY));
      if (!g || !Array.isArray(g.moves) || MODES.indexOf(g.mode) < 0) return false;
      st = S.replay(g.moves);
      if (st.moves.length !== g.moves.length) return false;   // corrupt: start fresh
      if (!st.result && g.result && g.result.reason === 'resign') st.result = g.result;  // not in the move list
      mode = g.mode;
      rec = !!g.rec;
      paused = !st.result && st.moves.length > 0;               // a game in progress opens paused
      return true;
    } catch (e) { return false; }
  }

  // ---- drawing ----
  // Seeds: up to 15 dots in a pit, 30 in a store, on fixed spots (a sunflower spiral); the number always shows.
  var SPOTS = [];
  for (var k = 0; k < 30; k++) {
    var r = Math.sqrt((k + 0.6) / 30), a = k * 2.39996;
    SPOTS.push([50 + 40 * r * Math.cos(a), 50 + 44 * r * Math.sin(a)]);
  }
  function seeds(n, max) {
    var out = '', step = 30 / max;
    for (var i = 0; i < Math.min(n, max); i++) {
      var p = SPOTS[Math.floor(i * step)];
      out += '<i style="left:' + p[0].toFixed(1) + '%;top:' + p[1].toFixed(1) + '%"></i>';
    }
    return out;
  }
  function marker(p) {
    return '<svg class="mark p' + p + '" viewBox="0 0 20 20" aria-hidden="true">' +
      (p === 1 ? '<circle cx="10" cy="10" r="7"/>' : '<path d="M10 2.5 18 17H2Z"/>') + '</svg>';
  }

  // Grid: 8 columns, 2 rows. P2's store (13) left, P1's store (6) right, both rows tall.
  // Top row left to right: pits 12..7. Bottom row: pits 0..5.
  function build() {
    boardEl.textContent = '';
    slots = [];
    for (var i = 0; i < 14; i++) {
      var store = i === 6 || i === 13, el = document.createElement(store ? 'div' : 'button');
      if (!store) el.type = 'button';
      el.className = store ? 'store p' + (i === 6 ? 1 : 2) : 'pit p' + S.owner(i);
      el.dataset.i = String(i);
      el.style.gridColumn = String(i === 13 ? 1 : i === 6 ? 8 : i < 6 ? i + 2 : 14 - i);
      el.style.gridRow = store ? '1 / span 2' : (i < 6 ? '2' : '1');
      el.innerHTML = '<span class="sd" aria-hidden="true"></span><span class="cnt" aria-hidden="true"></span>';
      boardEl.appendChild(el);
      slots.push(el);
    }
  }

  function render() {
    var b = disp || st.b, over = !!st.result, busy = !!disp || !!cpuT;
    var lg = busy || paused ? [] : S.legal(st), ftf = ftfOn();
    if (cpu() && st.turn === 2) lg = [];
    main.classList.toggle('ftf', ftf);
    FaceToFace.apply(ftf);
    var last = st.moves.length ? st.moves[st.moves.length - 1] : -1;
    slots.forEach(function (el, i) {
      var n = b[i], store = i === 6 || i === 13, p = store ? (i === 6 ? 1 : 2) : S.owner(i);
      el.querySelector('.sd').innerHTML = seeds(n, store ? 30 : 15);
      el.querySelector('.cnt').textContent = String(n);
      var cls = (store ? 'store' : 'pit') + ' p' + p + (lg.indexOf(i) >= 0 ? ' can' : '') + (hot[i] ? ' ' + hot[i] : '') +
        (!disp && i === last ? ' last' : '');
      el.className = cls;
      var label = (store ? name(p) + (cpu() && p === 1 ? 'r store' : '\u2019s store') : (cpu() && p === 1 ? 'Your' : name(p) + '\u2019s') + ' pit ' + (p === 1 ? i + 1 : i - 6)) +
        ', ' + n + (n === 1 ? ' seed' : ' seeds');
      el.setAttribute('aria-label', label);
      if (!store) {
        el.setAttribute('aria-disabled', lg.indexOf(i) >= 0 ? 'false' : 'true');
        el.tabIndex = lg.indexOf(i) >= 0 ? 0 : -1;
      }
    });
    whoTop.innerHTML = marker(2) + '<span>' + name(2) + '</span>';
    whoBot.innerHTML = marker(1) + '<span>' + name(1) + '</span>';
    whoTop.className = 'who top p2' + (!over && st.turn === 2 ? ' on' : '');
    whoBot.className = 'who bot p1' + (!over && st.turn === 1 ? ' on' : '');

    var line = turnLine(), who = over ? (st.result.winner || 0) : st.turn;
    band.className = 'band p' + who + (ftf ? ' ftf' : '');
    turnEl.innerHTML = line;
    turnBot.className = 'turn bot-turn p' + who;
    turnBot.innerHTML = line;

    var started = st.moves.length > 0;
    undoBtn.disabled = paused || !started || !!disp || undoTo() < 0;
    resignBtn.disabled = paused || over || !started;
    pauseBtn.disabled = over || !started;
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    panel.hidden = !paused;
    if (paused) pnText.textContent = 'Move ' + (st.moves.length + 1) + '. ' + (cpu() && st.turn === 1 ? 'Your turn.' : name(st.turn) + ' to play.');
    MODES.forEach(function (m) { $('m-' + m).setAttribute('aria-pressed', m === mode ? 'true' : 'false'); });
    $('view-two').hidden = cpu();
    ftfBtn.setAttribute('aria-pressed', set.ftf ? 'true' : 'false');
    boardEl.dataset.moves = String(st.moves.length);
    boardEl.dataset.busy = busy ? '1' : '0';
  }
  function turnLine() {
    var r = st.result;
    if (r) {
      var sc = r.score[1] + ' \u2013 ' + r.score[2];
      if (!r.winner) return '<span class="txt">Draw</span> <span class="over">' + reason(r) + ' ' + sc + '</span>';
      var t = cpu() ? (r.winner === 1 ? 'You win' : 'Computer wins') : name(r.winner) + ' wins';
      return marker(r.winner) + '<span class="txt">' + t + '</span> <span class="over">' + reason(r) + ' ' + sc + '</span>';
    }
    if (cpu()) return marker(st.turn) + '<span class="txt">' + (st.turn === 1 ? 'Your turn' : 'Computer\u2019s turn') + '</span>';
    return marker(st.turn) + '<span class="txt">' + name(st.turn) + '\u2019s turn</span>';
  }
  function reason(r) {
    if (r.reason === 'resign') return (cpu() ? (r.winner === 1 ? 'Computer' : 'You') : name(S.other(r.winner))) + ' resigned.';
    return 'A row is empty.';
  }

  // ---- play ----
  var toast = FaceToFace.toast();

  function tap(i) {
    if (paused || st.result || disp || cpuT) return;
    var p = S.owner(i);
    if (cpu() && st.turn === 2) return;
    if (p !== st.turn) { toast(cpu() ? 'Tap a pit in your row.' : name(st.turn) + '\u2019s turn: tap a pit in your row.'); return; }
    if (!st.b[i]) { toast('That pit is empty.'); return; }
    play(i);
  }
  function play(i) {
    var before = st.b.slice(), m = S.move(st, i);
    if (!m) return;
    save();
    sow(before, m, function () {
      say(m);
      if (st.result) finish(effects(m) ? 1300 : 0);
      else { effects(m); next(); }
    });
  }
  // The seeds drop one slot at a time on a copy of the board; the real state is already moved and saved.
  function sow(before, m, done) {
    if (reduced() || document.hidden) { hot = {}; if (m.cap) { hot[m.cap.at] = 'took'; hot[m.cap.from] = 'took'; } render(); done(); return; }
    disp = before.slice();
    disp[m.pit] = 0;
    hot = {}; hot[m.pit] = 'from';
    render();
    var k = 0;
    function step() {
      if (k < m.path.length) {
        var at = m.path[k++];
        disp[at]++;
        hot = {}; hot[m.pit] = 'from'; hot[at] = 'drop';
        render();
        anim = setTimeout(step, STEP);
        return;
      }
      if (m.cap && hot.cap !== 1) {
        var s = S.STORE[m.p];
        disp[m.cap.at] = 0; disp[m.cap.from] = 0; disp[s] += m.cap.n;
        hot = { cap: 1 }; hot[m.cap.at] = 'took'; hot[m.cap.from] = 'took'; hot[s] = 'drop';
        render();
        anim = setTimeout(step, STEP * 2);
        return;
      }
      disp = null; hot = {}; anim = 0;
      render();
      done();
    }
    anim = setTimeout(step, STEP);
  }
  function stopSow() {
    if (anim) { clearTimeout(anim); anim = 0; }
    disp = null; hot = {};
  }
  function say(m) {
    if (st.result) return;
    var who = cpu() ? (m.p === 1 ? 'You' : 'The computer') : name(m.p);
    if (m.cap) toast(who + ' took ' + m.cap.n + ' seeds.' + (m.extra ? ' Go again.' : ''));
    else if (m.extra) toast(cpu() && m.p === 2 ? 'The computer goes again.' : 'Last seed in the store: ' + (cpu() ? 'go' : name(m.p) + ' goes') + ' again.');
  }
  // Effects only, after the sowing is drawn: a puff on a capture, a banner on a win.
  function effects(m) {
    var FX = window.FX;
    if (!FX) return false;
    var store = slots[S.STORE[m.p]];
    if (m.cap) FX.burst(store, 6, 0.4);
    else if (m.extra) FX.pop(store.querySelector('.cnt'), 0.1);
    var r = st.result;
    if (r && r.winner) {
      FX.vibrate(30);
      var t = cpu() ? (r.winner === 1 ? 'You win' : 'Computer wins') : name(r.winner) + ' wins';
      return !!FaceToFace.badge(boardEl, t, { place: 'over', ms: 1100 });
    }
    return false;
  }
  // The computer's turn: think after a short wait, then sow.
  function next() {
    render();
    if (!cpu() || st.result || paused || st.turn !== 2 || cpuT) return;
    cpuT = setTimeout(function () {
      cpuT = 0;
      if (paused || st.result || st.turn !== 2 || !cpu()) { render(); return; }
      play(S.ai(st, mode));
    }, CPU_WAIT);
    render();
  }
  function stopCpu() { if (cpuT) { clearTimeout(cpuT); cpuT = 0; } }

  function finish(wait) {
    var r = st.result;
    if (!rec) {
      rec = true;
      var w = r.winner;
      if (cpu()) {
        Stats.record('mancala', { result: w === 1 ? 'win' : w === 2 ? 'loss' : 'end', score: r.score[1], level: mode,
          extra: { cpuWin: w === 1 ? 1 : 0, cpuLoss: w === 2 ? 1 : 0, draws: w ? 0 : 1 } });
      } else {
        Stats.record('mancala', { result: 'end', score: Math.max(r.score[1], r.score[2]), level: 'two',
          extra: { p1: w === 1 ? 1 : 0, p2: w === 2 ? 1 : 0, draws: w ? 0 : 1 } });
      }
    }
    save();
    render();
    var title = $('ov-title');
    title.className = r.winner ? 'p' + r.winner : '';
    title.innerHTML = r.winner ? marker(r.winner) + ' ' + (cpu() ? (r.winner === 1 ? 'You win' : 'Computer wins') : name(r.winner) + ' wins') : 'Draw';
    $('ov-text').textContent = reason(r) + ' ' + (cpu() ? 'You ' + r.score[1] + ', Computer ' + r.score[2] :
      'Player 1: ' + r.score[1] + ', Player 2: ' + r.score[2]) + ' seeds.';
    FaceToFace.dialog(ov);
    var show = function () { if (st.result !== r) return; ov.classList.add('show'); $('ov-new').focus(); };
    if (wait) setTimeout(show, wait); else show();
  }
  function newGame() {
    stopSow(); stopCpu();
    st = S.create(); paused = false; rec = false; mode = set.mode;
    ov.classList.remove('show');
    save(); render();
  }
  function inProgress() { return st.moves.length > 0 && !st.result; }
  function setPaused(v, quiet) {
    if (v && !inProgress()) return;
    if (v === paused) return;
    paused = v;
    if (paused) { stopCpu(); if (disp) { stopSow(); } }
    save(); render();
    if (!quiet) (paused ? $('resume') : pauseBtn).focus({ preventScroll: true });
    if (!paused) next();
  }
  // Undo goes back one move (two players), or to your last turn before the computer replied.
  function undoTo() {
    var n = st.moves.length;
    if (!n) return -1;
    if (!cpu()) return n - 1;
    for (var L = n - 1; L >= 0; L--) {
      var r = S.replay(st.moves.slice(0, L));
      if (r.turn === 1 && !r.result) return L;
    }
    return -1;
  }

  boardEl.addEventListener('click', function (e) {
    var b = e.target.closest('.pit');
    if (b) tap(+b.dataset.i);
  });
  boardEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  undoBtn.addEventListener('click', function () {
    var L = undoTo();
    if (L < 0) return;
    stopSow(); stopCpu();
    S.undo(st, st.moves.length - L);
    rec = false;
    ov.classList.remove('show');
    save(); render();
  });
  newBtn.addEventListener('click', function () {
    if (inProgress() && !window.confirm('Start a new game? This game will be lost.')) return;
    newGame();
  });
  resignBtn.addEventListener('click', function () {
    var me = cpu() ? 1 : st.turn;
    if (!window.confirm(cpu() ? 'Resign this game? The computer wins.' : name(me) + ': resign this game? ' + name(S.other(me)) + ' wins.')) return;
    stopSow(); stopCpu();
    S.resign(st, me); finish();
  });
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  $('resume').addEventListener('click', function () { setPaused(false); });
  $('ov-new').addEventListener('click', newGame);
  $('ov-close').addEventListener('click', function () { ov.classList.remove('show'); newBtn.focus(); });
  MODES.forEach(function (m) {
    $('m-' + m).addEventListener('click', function () {
      if (m === mode && m === set.mode) return;
      var words = { two: 'a two-player game', easy: 'a game vs the Easy computer', hard: 'a game vs the Hard computer' }[m];
      if (inProgress() && !window.confirm('Start ' + words + '? This game will be lost.')) return;
      set.mode = m; saveSet(); newGame();
    });
  });
  ftfBtn.addEventListener('click', function () { set.ftf = !set.ftf; saveSet(); render(); });
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && ov.classList.contains('show')) { ov.classList.remove('show'); return; }
    if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && paused)) { e.preventDefault(); setPaused(!paused); }
    else if ((e.key === 'u' || e.key === 'U') && !undoBtn.disabled) undoBtn.click();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPaused(true, true); });
  document.addEventListener('og:exit', function () { setPaused(true, true); });

  if (!load()) { st = S.create(); mode = set.mode; }
  build();
  render();
  if (st.result && !rec) finish();
  else next();
})();
