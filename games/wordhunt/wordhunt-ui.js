// Word Hunt UI: grid, drag or tap a path, typing, found words, timed or relaxed
// mode, end list of every word, codes (enter, share, ?p= links), daily, pause, save, stats.
(function () {
  'use strict';
  var KEY = 'og.wordhunt.v1', SET_KEY = 'og.wordhunt.settings';
  var FX = window.FX || null, K = window.WGKit;
  var $ = function (id) { return document.getElementById(id); };
  var gridEl = $('grid'), trailEl = $('trail'), entryEl = $('entry'), lineEl = $('line'), foundEl = $('found');
  var mainEl = document.querySelector('.hunt'), sizeSel = $('size'), overlay = $('overlay');
  var pauseBtn = $('pause'), pauseOv = $('pause-ov'), resumeBtn = $('resume');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var MODES = { t2: { label: '2 min', ms: 120000 }, t3: { label: '3 min', ms: 180000 }, r: { label: 'Relaxed', ms: 0 } };
  var INTRO = 'Drag across touching letters, or tap them.';

  var set = { mode: 't2', size: 4 };
  try { var raw = JSON.parse(localStorage.getItem(SET_KEY)); if (raw && MODES[raw.mode]) set.mode = raw.mode; if (raw && (raw.size === 4 || raw.size === 5)) set.size = raw.size; } catch (e) { /* defaults */ }

  var S = null, G = null, path = [], typed = '', tiles = [], lineTimer = 0;
  var gesture = null;   // { moved, submit }
  var clock = K.clock({
    state: function () { return S; },
    running: function (s) { return !s.paused && !s.over; },
    tick: tick,
    save: function () { if (S) save(); },
    hidden: function () { if (S && !S.over && !S.paused && started()) { S.paused = true; renderPause(); } }
  });

  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }
  function save() {
    clock.sync();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      var g = s && WordHunt.fromCode(s.code);
      if (!g || !Array.isArray(s.found) || !MODES[s.mode]) return null;
      s.found = s.found.filter(function (w) { return typeof w === 'string' && WordHunt.pathOf(g.tiles, g.size, w); });
      s.elapsed = +s.elapsed || 0;
      s.paused = !s.over && (s.found.length > 0 || s.elapsed >= 1000);
      G = g;
      return s;
    } catch (e) { return null; }
  }
  function started() { return S && !S.over && (S.found.length > 0 || S.elapsed >= 3000); }
  function limit() { return MODES[S.mode].ms; }

  function newGame(code, daily) {
    var g = WordHunt.fromCode(code);
    if (!g) return;
    clock.stop();
    if (started() && window.Stats) Stats.record('wordhunt', { result: 'loss', level: 's' + S.size + '-' + S.mode });
    overlay.classList.remove('show');
    G = g;
    S = { code: g.code, size: g.size, mode: set.mode, daily: daily || null, found: [], elapsed: 0, paused: false, over: false };
    set.size = g.size; saveSet();
    path = []; typed = '';
    build();
    save();
    render();
    clock.start();
  }

  // ---- drawing ----
  function build() {
    gridEl.textContent = '';
    gridEl.style.setProperty('--n', G.size);
    tiles = G.tiles.map(function (t, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tile' + (t === 'q' ? ' qu' : '');
      b.dataset.i = i;
      b.textContent = t === 'q' ? 'Qu' : t.toUpperCase();
      b.setAttribute('aria-label', (t === 'q' ? 'Qu' : t.toUpperCase()) + ', row ' + (Math.floor(i / G.size) + 1) + ', column ' + (i % G.size + 1));
      gridEl.appendChild(b);
      return b;
    });
    sizeSel.value = String(G.size);
  }
  function renderPath() {
    // A typed word lights the tiles of one path that spells it.
    var lit = path.length ? path : typed ? WordHunt.pathOf(G.tiles, G.size, typed) || [] : [];
    tiles.forEach(function (b, i) {
      var at = lit.indexOf(i);
      b.classList.toggle('on', at >= 0);
      b.classList.toggle('last', at >= 0 && at === lit.length - 1 && !!path.length);
    });
    var word = path.length ? WordHunt.spell(G.tiles, path) : typed;
    entryEl.textContent = word;
    entryEl.className = 'entry' + (typed && !lit.length ? ' bad' : '');
    // The trail: a pencil line through the tile centres.
    var box = trailEl.getBoundingClientRect();
    trailEl.firstChild.setAttribute('points', path.map(function (i) {
      var r = tiles[i].getBoundingClientRect();
      return (r.left + r.width / 2 - box.left).toFixed(1) + ',' + (r.top + r.height / 2 - box.top).toFixed(1);
    }).join(' '));
  }
  function render() {
    $('code').textContent = S.code;
    $('daily-tag').hidden = !(S.daily && S.daily === WordHunt.dateKey());
    $('mode-tag').textContent = MODES[S.mode].label;
    var score = WordHunt.points(S.found);
    $('counts').textContent = 'Score ' + score + ' · ' + S.found.length + (S.found.length === 1 ? ' word' : ' words');
    foundEl.textContent = '';
    S.found.slice().reverse().forEach(function (w) {
      var li = document.createElement('li');
      li.textContent = w;
      if (w.length >= 6) li.className = 'pan';
      foundEl.appendChild(li);
    });
    $('found-n').textContent = String(S.found.length);
    $('found-empty').hidden = S.found.length > 0;
    document.querySelectorAll('.modes [data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === set.mode)); });
    mainEl.classList.toggle('over', !!S.over);
    $('finish').disabled = !!S.over || !!S.paused;
    $('enter').disabled = !!S.over || !!S.paused;
    $('clear').disabled = !!S.over || !!S.paused;
    renderPath();
    tick();
    renderPause();
  }
  function tick() {
    if (!S) return;
    clock.sync();
    var lim = limit(), t = $('timer');
    if (lim) {
      var left = lim - S.elapsed;
      t.textContent = K.fmt(Math.ceil(left / 1000) * 1000);
      t.classList.toggle('low', left <= 15000 && !S.over);
      t.setAttribute('aria-label', 'Time left');
      if (left <= 0 && !S.over) end(true);
    } else {
      t.textContent = K.fmt(S.elapsed);
      t.classList.remove('low');
      t.setAttribute('aria-label', 'Time');
    }
  }
  function renderPause() {
    var p = !!S.paused;
    pauseOv.hidden = !p;
    mainEl.classList.toggle('paused', p);
    gridEl.inert = p;
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = p ? PLAY_ICON : PAUSE_ICON;
    pauseBtn.disabled = !!S.over;
    if (p) {
      $('pz-code').textContent = S.code;
      $('pz-time').textContent = limit() ? K.fmt(limit() - S.elapsed) + ' left' : K.fmt(S.elapsed);
      $('pz-score').textContent = String(WordHunt.points(S.found));
    }
  }
  function say(text, cls) {
    lineEl.textContent = text;
    lineEl.className = 'line' + (cls ? ' ' + cls : '');
    clearTimeout(lineTimer);
    lineTimer = setTimeout(function () { lineEl.textContent = INTRO; lineEl.className = 'line'; }, 2400);
  }

  // ---- play ----
  function canPlay() { return S && !S.paused && !S.over; }
  function submit() {
    if (!canPlay()) return;
    var word = path.length ? WordHunt.spell(G.tiles, path) : typed;
    var cells = path.slice();
    path = []; typed = '';
    if (!word) { renderPath(); return; }
    var r = WordHunt.check(G, word, S.found);
    if (!r.ok) {
      renderPath();
      entryEl.textContent = word;
      entryEl.className = 'entry bad';
      say(r.text, 'bad');
      return;
    }
    S.found.push(word);
    save();
    render();
    entryEl.textContent = word;
    entryEl.className = 'entry good';
    say((word.length >= 7 ? 'Superb! +' : word.length >= 5 ? 'Nice! +' : 'Good. +') + r.score, 'on');
    if (FX) {
      (cells.length ? cells : r.path).forEach(function (i) { FX.pop(tiles[i], 0.12); });
      if (foundEl.firstChild) FX.pop(foundEl.firstChild, 0.2);
      if (word.length >= 6) { FX.burst(entryEl, 24, 1.4); FX.badge(entryEl, word.length >= 8 ? 'Huge word!' : 'Long word!', { place: 'near' }); FX.vibrate(20); }
    }
  }
  function clearPath() { path = []; typed = ''; if (S) renderPath(); }

  function end(timeUp) {
    if (!S || S.over) return;
    clock.stop();
    S.over = true; S.paused = false;
    path = []; typed = '';
    var score = WordHunt.points(S.found), prev = best();
    if (window.Stats) Stats.record('wordhunt', { result: S.found.length ? 'win' : 'end', score: score,
      level: 's' + S.size + '-' + S.mode, extra: { words: S.found.length },
      daily: !!S.daily && S.daily === WordHunt.dateKey() && S.found.length > 0 });
    save();
    render();
    showResult(timeUp, prev && score > prev);
    if (FX && S.found.length) { FX.confetti(70); FX.vibrate(30); }
  }
  function best() {
    if (!window.Stats) return 0;
    var b = Stats.summary('wordhunt').best['s' + S.size + '-' + S.mode];
    return b && b.score || 0;
  }
  function possible() {
    var all = G.common.slice();
    S.found.forEach(function (w) { if (all.indexOf(w) < 0) all.push(w); });
    return all.sort(function (a, b) { return b.length - a.length || (a < b ? -1 : 1); });
  }
  function showResult(timeUp, newBest) {
    var all = possible();
    $('ov-title').textContent = timeUp ? 'Time!' : 'Finished';
    $('ov-text').textContent = 'You found ' + S.found.length + ' of ' + all.length + ' words.';
    $('ov-score').textContent = String(WordHunt.points(S.found));
    $('ov-words').textContent = S.found.length + ' of ' + all.length;
    $('ov-code').textContent = S.code;
    var b = best();
    $('ov-best').textContent = b ? b + ' (' + G.size + ' × ' + G.size + ', ' + MODES[S.mode].label + ')' + (newBest ? ' new!' : '') : '–';
    var ul = $('all');
    ul.textContent = '';
    all.forEach(function (w) {
      var li = document.createElement('li');
      li.textContent = w;
      var mine = S.found.indexOf(w) >= 0;
      li.className = mine ? (G.common.indexOf(w) < 0 ? 'extra' : '') : 'miss';
      if (mine && G.common.indexOf(w) < 0) li.title = 'A rarer word you found';
      ul.appendChild(li);
    });
    overlay.classList.add('show');
    $('ov-new').focus();
  }

  // ---- pointer: drag a path, or tap tiles one by one ----
  function tileAt(x, y, strict) {
    var r = gridEl.getBoundingClientRect(), n = G.size;
    var fx = (x - r.left) / r.width * n, fy = (y - r.top) / r.height * n;
    var c = Math.floor(fx), rr = Math.floor(fy);
    if (c < 0 || rr < 0 || c >= n || rr >= n) return -1;
    // Only the middle of a tile counts while dragging, so corners are easy to cut.
    if (strict && (Math.abs(fx - c - 0.5) > 0.36 || Math.abs(fy - rr - 0.5) > 0.36)) return -1;
    return rr * n + c;
  }
  function extend(i) {
    var last = path[path.length - 1];
    if (path.length > 1 && i === path[path.length - 2]) { path.pop(); return true; }   // back up one
    if (path.indexOf(i) >= 0 || !WordHunt.adjacent(G.size, last, i)) return false;
    path.push(i);
    return true;
  }
  gridEl.addEventListener('pointerdown', function (e) {
    if (!canPlay()) return;
    var i = tileAt(e.clientX, e.clientY, false);
    if (i < 0) return;
    e.preventDefault();
    clock.start();
    typed = '';
    gesture = { moved: false, submit: false };
    if (path.length && i === path[path.length - 1]) gesture.submit = true;
    else if (!path.length || !extend(i)) path = [i];
    try { gridEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    renderPath();
  });
  gridEl.addEventListener('pointermove', function (e) {
    if (!gesture || !canPlay()) return;
    var i = tileAt(e.clientX, e.clientY, true);
    if (i < 0 || i === path[path.length - 1]) return;
    if (extend(i)) { gesture.moved = true; gesture.submit = false; renderPath(); }
  });
  function up() {
    if (!gesture) return;
    var g = gesture;
    gesture = null;
    if ((g.moved && path.length > 1) || g.submit) submit();
  }
  gridEl.addEventListener('pointerup', up);
  gridEl.addEventListener('pointercancel', function () { gesture = null; });
  // Keyboard on a focused tile: Enter or Space adds it (or submits when it is the last one).
  gridEl.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.i != null && canPlay()) {
      var i = +e.target.dataset.i;
      e.preventDefault(); e.stopPropagation();
      typed = '';
      if (path.length && i === path[path.length - 1]) { submit(); return; }
      if (!path.length || !extend(i)) path = [i];
      renderPath();
    }
  });

  // ---- pause ----
  function pause() {
    if (!S || S.paused || S.over) return;
    clock.stop();
    S.paused = true;
    path = []; typed = '';
    save(); render();
    $('pause-live').textContent = 'Paused.';
    resumeBtn.focus();
  }
  function resume() {
    if (!S || !S.paused) return;
    S.paused = false;
    save(); render();
    clock.start();
    $('pause-live').textContent = 'Resumed.';
  }

  // ---- codes ----
  function playCode(code, daily) {
    var c = WordHunt.parseCode(code);
    if (!c) return false;
    if (S && S.code === c.code && (!S.over || !daily)) { overlay.classList.remove('show'); if (S.over) showResult(false, false); return true; }
    if (started() && !window.confirm('Play grid ' + c.code + '? This grid will end.')) return false;
    newGame(c.code, daily);
    return true;
  }
  var dlg = K.codeDialog({ parse: WordHunt.parseCode, play: function (code) { playCode(code, null); },
    error: 'That is not a grid code. Use G, 4 or 5 and a number, like G4-01234.' });
  function confirmNew(size) {
    if (!started() || window.confirm('Start a new grid? This grid will end.')) { newGame(WordHunt.randomCode(+size)); return true; }
    return false;
  }

  // ---- events ----
  $('enter').addEventListener('click', submit);
  $('clear').addEventListener('click', clearPath);
  $('finish').addEventListener('click', function () { if (canPlay() && (!S.found.length || window.confirm('Finish this grid now?'))) end(false); });
  pauseBtn.addEventListener('click', function () { if (S && S.paused) resume(); else pause(); });
  resumeBtn.addEventListener('click', resume);
  $('new').addEventListener('click', function () { confirmNew(sizeSel.value); });
  sizeSel.addEventListener('change', function () { if (!confirmNew(sizeSel.value)) sizeSel.value = String(S.size); });
  document.querySelectorAll('.modes [data-mode]').forEach(function (b) {
    b.addEventListener('click', function () {
      set.mode = b.dataset.mode; saveSet();
      if (S && !started() && !S.over && S.mode !== set.mode) { S.mode = set.mode; S.elapsed = 0; save(); }
      else K.toast(MODES[set.mode].label + ' from the next grid.');
      render();
    });
  });
  $('ov-new').addEventListener('click', function () { newGame(WordHunt.randomCode(+sizeSel.value)); });
  $('ov-close').addEventListener('click', function () { overlay.classList.remove('show'); });
  $('ov-share').addEventListener('click', function () {
    K.share('Word Hunt ' + S.code, 'Word Hunt ' + S.code + ' (' + MODES[S.mode].label + '): ' + WordHunt.points(S.found) + ' points, ' +
      S.found.length + ' of ' + possible().length + ' words.', S.code);
  });
  $('share').addEventListener('click', function () { K.share('Word Hunt ' + S.code, 'Play Word Hunt grid ' + S.code + ' with me.', S.code); });
  $('daily').addEventListener('click', function () { var now = new Date(); playCode(WordHunt.dailyCode(+sizeSel.value, now), WordHunt.dateKey(now)); });
  $('enter-code').addEventListener('click', dlg.open);
  window.addEventListener('resize', function () { if (S) renderPath(); });

  document.addEventListener('keydown', function (e) {
    if (!S) return;
    if (dlg.shown()) { if (e.key === 'Escape') dlg.close(); return; }
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') overlay.classList.remove('show'); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT') return;
    if (S.paused) {
      if (k === 'p' || k === 'P' || k === 'Escape') { resume(); e.preventDefault(); }
      return;
    }
    if (S.over) return;
    var handled = true;
    if ((k === 'p' || k === 'P') && !typed && G.tiles.indexOf('p') < 0) pause();   // P pauses unless the grid has a P
    else if (/^[a-zA-Z]$/.test(k)) {
      clock.start();
      typed += k.toLowerCase(); path = [];
      renderPath();
    } else if (k === 'Backspace') {
      if (path.length) path.pop(); else typed = typed.slice(0, -1);
      renderPath();
    } else if (k === 'Enter') { if (tag === 'BUTTON' && !typed && !path.length) handled = false; else submit(); }
    else if (k === 'Escape') { if (typed || path.length) clearPath(); else pause(); }
    else handled = false;
    if (handled) e.preventDefault();
  });

  // ---- start ----
  S = load();
  var linked = WordHunt.parseCode(new URLSearchParams(location.search).get('p'));
  if (S) { build(); if (S.paused) save(); render(); clock.start(); }
  if (linked) {
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (!playCode(linked.code, null) && !S) newGame(WordHunt.randomCode(set.size));
  } else if (!S) {
    newGame(WordHunt.randomCode(set.size));
  }
})();
