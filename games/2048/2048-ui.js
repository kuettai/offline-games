// 2048 UI: rendering with slide/pop animations, swipe + keys, undo once, saving.
(function () {
  'use strict';
  var KEY = 'og.2048.v1';
  var BEST_KEY = 'og.2048.best';
  var G = window.Game2048;
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('board'), tilesEl = $('tiles'), scoreEl = $('score'), bestEl = $('best');
  var undoBtn = $('undo'), newBtn = $('new'), live = $('live');
  var overlay = $('overlay'), ovTitle = $('ov-title'), ovText = $('ov-text'), ovKeep = $('ov-keep');
  var SLIDE_MS = 120;

  var cells = null;          // current tiles
  var score = 0;
  var best = 0;
  var prev = null;           // { values, score } for one undo
  var won = false;           // reached 2048 (and was told)
  var over = false;
  var recorded = false;      // this game is already in Stats
  var els = {};              // tile id -> element
  var ovAction = null;
  var FX = window.FX || null;
  var bestAtStart = 0;       // best when this game began: passing it flashes Best once
  var bestFlashed = false;
  var CHEERS = [512, 1024, 2048];

  for (var i = 0; i < 16; i++) $('board').querySelector('.grid').appendChild(document.createElement('span'));

  // ---- storage ----
  // Exit (js/app.js): every move is already saved; save once more on the way out.
  document.addEventListener('og:exit', function () { save(); });
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ values: G.toValues(cells), score: score, prev: prev, won: won, recorded: recorded }));
      localStorage.setItem(BEST_KEY, String(best));
    } catch (e) { /* storage full or blocked */ }
  }

  function load() {
    try {
      best = parseInt(localStorage.getItem(BEST_KEY), 10) || 0;
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.values) && s.values.length === 16) {
        cells = G.fromValues(s.values);
        score = s.score || 0;
        prev = s.prev && Array.isArray(s.prev.values) ? s.prev : null;
        won = !!s.won;
        recorded = !!s.recorded;
        return true;
      }
    } catch (e) { /* corrupt save: start fresh */ }
    return false;
  }

  // ---- rendering ----
  function makeTile(t, at, cls) {
    var el = document.createElement('div');
    el.className = 'tile ' + (t.v > 2048 ? 'tsuper' : 't' + t.v) + (cls ? ' ' + cls : '');
    place(el, at);
    var inner = document.createElement('span');
    inner.textContent = t.v;
    el.appendChild(inner);
    tilesEl.appendChild(el);
    els[t.id] = el;
    return el;
  }

  function place(el, at) {
    el.style.setProperty('--x', at % 4);
    el.style.setProperty('--y', Math.floor(at / 4));
  }

  function renderAll() {
    tilesEl.textContent = '';
    els = {};
    cells.forEach(function (t, at) { if (t) makeTile(t, at); });
    renderScore();
  }

  function renderScore() {
    scoreEl.textContent = score;
    bestEl.textContent = best;
    undoBtn.disabled = !prev;
  }

  function animate(res, newAt) {
    res.slides.forEach(function (s) {
      var el = els[s[0]];
      if (el) place(el, s[1]);
    });
    res.merges.forEach(function (m) {
      m.from.forEach(function (id) {
        var el = els[id];
        delete els[id];
        if (el) setTimeout(function () { el.remove(); }, SLIDE_MS);
      });
      var mt = makeTile(res.cells[m.to], m.to, 'merged');
      if (FX) FX.glow(mt.firstChild);
    });
    if (newAt >= 0) makeTile(cells[newAt], newAt, 'new');
  }

  // ---- game flow ----
  // One Stats entry per game: at game over, or when a started game is replaced.
  function recordGame() {
    if (recorded || score === 0) return;
    recorded = true;
    if (window.Stats) Stats.record('2048', { result: won ? 'win' : 'end', score: score });
  }

  function newGame() {
    recordGame();
    recorded = false;
    cells = G.newBoard();
    score = 0;
    prev = null;
    won = false;
    over = false;
    bestAtStart = best; bestFlashed = false;
    hideOverlay();
    renderAll();
    save();
    live.textContent = 'New game';
  }

  function doMove(dir) {
    if (over || overlay.classList.contains('show')) return;
    var res = G.move(cells, dir);
    if (!res.moved) return;
    var topBefore = maxTile(cells);
    prev = { values: G.toValues(cells), score: score };
    cells = res.cells;
    score += res.score;
    if (score > best) best = score;
    var newAt = G.addRandom(cells);
    animate(res, newAt);
    renderScore();
    if (res.score) live.textContent = 'Score ' + score;
    celebrate(topBefore, maxTile(cells));
    if (!won && G.hasValue(cells, 2048)) {
      won = true;
      showOverlay('You win!', 'You made 2048. Keep going for a higher score?', 'Keep going', hideOverlay);
    } else if (!G.canMove(cells)) {
      over = true;
      recordGame();
      showOverlay('Game over', 'Score: ' + score + '. Best: ' + best + '.', 'Undo last move', undo);
    }
    save();
  }

  function maxTile(cs) {
    var m = 0;
    cs.forEach(function (t) { if (t && t.v > m) m = t.v; });
    return m;
  }

  // Effects only: a cheer the first time a 512 / 1024 / 2048 tile appears, a flash when Best is passed.
  function celebrate(before, after) {
    if (!FX) return;
    if (!bestFlashed && bestAtStart > 0 && score > bestAtStart) {
      bestFlashed = true;
      FX.flash(bestEl.parentNode);
    }
    CHEERS.forEach(function (t) {
      if (before < t && after >= t) {
        FX.badge(boardEl, t === 2048 ? '2048!' : t + '!', { place: 'over', ms: 1100 });
        // The board is ink in both modes: light flecks.
        var dark = document.documentElement.getAttribute('data-theme') === 'dark';
        FX.burst(boardEl, 26, 1.5, dark ? ['--fg', '--pencil', '--spot'] : ['--card', '--accent-soft', '--card']);
        if (t === 2048) FX.confetti();
        FX.vibrate(20);
      }
    });
  }

  function undo() {
    if (!prev) return;
    cells = G.fromValues(prev.values);
    score = prev.score;
    prev = null;
    over = false;
    hideOverlay();
    renderAll();
    save();
    live.textContent = 'Move undone';
  }

  function showOverlay(title, text, keepLabel, action) {
    ovTitle.textContent = title;
    ovText.textContent = text;
    ovKeep.textContent = keepLabel;
    ovKeep.hidden = action === undo && !prev;
    ovAction = action;
    overlay.classList.add('show');
    $('ov-new').focus();
  }

  function hideOverlay() {
    overlay.classList.remove('show');
  }

  // ---- input ----
  var KEYS = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    a: 'left', d: 'right', w: 'up', s: 'down', A: 'left', D: 'right', W: 'up', S: 'down'
  };
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { undo(); e.preventDefault(); }
      return;
    }
    if (overlay.classList.contains('show')) {
      if (e.key === 'Escape' && !over) hideOverlay();
      return;
    }
    var dir = KEYS[e.key];
    if (dir) { e.preventDefault(); doMove(dir); return; }
    if (e.key === 'u' || e.key === 'U') { e.preventDefault(); undo(); }
    else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); confirmNew(); }
  });

  var start = null;
  boardEl.addEventListener('pointerdown', function (e) {
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    boardEl.focus({ preventScroll: true });
  });
  boardEl.addEventListener('pointerup', function (e) {
    if (!start || e.pointerId !== start.id) return;
    var dx = e.clientX - start.x, dy = e.clientY - start.y;
    start = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) doMove(dx > 0 ? 'right' : 'left');
    else doMove(dy > 0 ? 'down' : 'up');
  });
  boardEl.addEventListener('pointercancel', function () { start = null; });
  // The on-screen pad under the board (js/pad.js): a tap moves like an arrow key.
  if (window.Pad) Pad.mount($('pad'), { onDir: doMove, name: 'Move tiles' });

  function confirmNew() {
    if (over || score === 0 || window.confirm('Start a new game? Your current game will be lost.')) newGame();
  }

  undoBtn.addEventListener('click', undo);
  newBtn.addEventListener('click', confirmNew);
  $('ov-new').addEventListener('click', newGame);
  ovKeep.addEventListener('click', function () { if (ovAction) ovAction(); });

  // ---- start ----
  if (load()) {
    bestAtStart = best;
    renderAll();
    if (!G.canMove(cells)) {
      over = true;
      showOverlay('Game over', 'Score: ' + score + '. Best: ' + best + '.', 'Undo last move', undo);
    }
  } else {
    newGame();
  }
})();
