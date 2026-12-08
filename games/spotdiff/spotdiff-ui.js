// Spot the Difference UI: the two pictures (SpotDiffArt.panelSVG), taps, Hint, the clock with
// penalties, pause (hides the pictures), themes in order + codes (?p=park-0123) + Daily (?daily),
// stars, and the save og.spotdiff.v1 (SpotDiff.readSave; a game in progress reopens paused).
(function () {
  'use strict';
  var KEY = 'og.spotdiff.v1';
  var S = SpotDiff, A = SpotDiffArt;
  var $ = function (id) { return document.getElementById(id); };
  var main = $('sd'), pair = $('pair'), panel = $('panel'), pnTitle = $('pn-title'), pnText = $('pn-text'), pnStars = $('pn-stars');
  var goBtn = $('go'), goLabel = $('go-label'), againBtn = $('again'), pauseBtn = $('pause'), hintBtn = $('hint');
  var msgEl = $('msg'), live = $('live'), timeEl = $('time'), foundEl = $('found'), levelsEl = $('levels');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var SVGNS = 'http://www.w3.org/2000/svg';
  var TYPE_WORD = { remove: 'gone', move: 'moved', recolour: 'new colour', resize: 'new size', flip: 'flipped' };

  if (window.Stats && !Stats.get(S.STATS.id)) Stats.register(S.STATS);
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  var sv = S.blankSave(), lv = null, day = null, found = [], wrong = 0, hints = 0;
  var mode = 'ready';             // ready | playing | paused | win
  var elapsed = 0, runFrom = 0;   // ms (penalties are added to elapsed)
  var tick = 0, panelAt = 0, hintOff = 0, at = 'kitchen', lastMiss = 0;

  function now() { return performance.now(); }
  function clock() { return elapsed + (mode === 'playing' && runFrom ? now() - runFrom : 0); }
  function stopClock() { if (runFrom) { elapsed += now() - runFrom; runFrom = 0; } }
  function mmss(ms) { var t = Math.floor(ms / 1000), m = Math.floor(t / 60), s = t % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function today() { return S.dayKey(new Date()); }
  function label(l) { return S.THEMES[l.theme].label + ' ' + l.seed; }
  function name() { return day ? 'Daily' : label(lv); }
  function starText(n) { var s = ''; for (var i = 1; i <= 3; i++) s += i <= n ? '\u2605' : '<span class="off">\u2605</span>'; return s; }

  // ---- saving ----
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    sv = S.readSave(raw);
    var o = null;
    try { o = JSON.parse(raw); } catch (e) { o = null; }
    if (o && S.THEMES[o.at]) at = o.at;
  }
  function save() {
    if (lv && mode !== 'win') sv.cur = { code: lv.code, day: day, found: found.slice(), t: Math.round(clock()), wrong: wrong, hints: hints };
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, best: sv.best, next: sv.next, days: sv.days, cur: sv.cur, at: at, paused: mode === 'paused' })); } catch (e) { /* not saved */ }
  }

  // ---- levels ----
  function nextSeed(theme) { return sv.next[theme] || 1; }
  function begin(theme, seed, dayKey) {
    lv = S.makeLevel(theme, seed); day = dayKey || null; found = []; wrong = 0; hints = 0; elapsed = 0; runFrom = 0;
    if (!day) at = theme;
    draw();
    setMode('ready');
  }
  function playTheme(theme) { begin(theme, nextSeed(theme)); }
  function playDaily() {
    var k = today(), d = S.daily(k);
    if (lv && day === k && mode !== 'win') { if (mode === 'paused') setMode('playing'); return; }
    if (sv.cur && sv.cur.day === k && restore(sv.cur)) return;
    begin(d.theme, d.seed, k);
  }
  function restore(cur) {
    var p = S.parseCode(cur.code);
    if (!p) return false;
    lv = S.makeLevel(p.theme, p.seed); day = cur.day || null;
    found = cur.found.slice(); wrong = cur.wrong || 0; hints = cur.hints || 0; elapsed = cur.t || 0; runFrom = 0;
    if (!day) at = p.theme;
    draw();
    found.forEach(markFound);
    setMode(found.length || elapsed > 0 ? 'paused' : 'ready');
    return true;
  }

  // ---- drawing ----
  function draw() {
    var t0 = now();
    pair.innerHTML = '<figure>' + A.panelSVG(lv, 'L', 'First picture') + '</figure><figure>' + A.panelSVG(lv, 'R', 'Second picture') + '</figure>';
    pair.dataset.ms = String(Math.round(now() - t0));
    pair.dataset.code = lv.code;
    var st = S.STYLES[lv.style];
    $('style-name').textContent = st.name;
    $('lv').textContent = day ? 'Daily' : label(lv);
    $('daily-tag').hidden = !day;
    main.dataset.style = lv.style;
    hud();
  }
  function hud() {
    foundEl.textContent = found.length + '/' + lv.diffs.length;
    timeEl.textContent = mmss(clock());
    pair.dataset.found = String(found.length);
  }
  function markFound(i) {
    Array.prototype.forEach.call(pair.querySelectorAll('.hit[data-i="' + i + '"]'), function (g) { g.classList.add('found'); });
  }

  // ---- flow ----
  function setMode(m) {
    if (mode === 'playing' && m !== 'playing') stopClock();
    mode = m;
    if (m === 'playing' && !runFrom) runFrom = now();
    clearInterval(tick);
    if (m === 'playing') tick = setInterval(hud, 250);
    var showPanel = m !== 'playing';
    panel.hidden = !showPanel;
    panel.classList.toggle('see', m === 'win');
    main.classList.toggle('paused', m === 'paused');
    main.classList.toggle('ready', m === 'ready');
    if (showPanel) panelAt = now();
    pauseBtn.disabled = m !== 'playing' && m !== 'paused';
    pauseBtn.setAttribute('aria-pressed', m === 'paused' ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', m === 'paused' ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = m === 'paused' ? PLAY_ICON : PAUSE_ICON;
    hintBtn.disabled = m !== 'playing';
    againBtn.hidden = true;
    pnStars.innerHTML = '';
    var st = S.STYLES[lv.style];
    if (m === 'ready') {
      pnTitle.textContent = name();
      pnText.textContent = (day ? S.THEMES[lv.theme].label + ', ' : '') + st.name + '. Find ' + lv.diffs.length + ' differences. Par ' + mmss(lv.par * 1000) + '.';
      goLabel.textContent = 'Start';
    }
    if (m === 'paused') {
      pnTitle.textContent = 'Paused';
      pnText.textContent = name() + '. Found ' + found.length + ' of ' + lv.diffs.length + ', ' + mmss(clock()) + '.';
      goLabel.textContent = 'Resume';
    }
    if (m === 'playing') msgEl.textContent = msgEl.textContent || 'Tap a difference in either picture.';
    else if (m !== 'win') msgEl.textContent = '';
    if (m !== 'playing') clearHint();
    if (showPanel && m !== 'win' && !levelsEl.contains(document.activeElement)) goBtn.focus({ preventScroll: true });
    live.textContent = showPanel && m !== 'win' ? pnTitle.textContent + '. ' + pnText.textContent : '';
    pair.dataset.mode = m;
    hud();
    save();
  }
  function go() {
    if (mode === 'ready' || mode === 'paused') setMode('playing');
    else if (mode === 'win') playTheme(day ? at : lv.theme);
  }
  function pause() { if (mode === 'playing') setMode('paused'); }

  // ---- taps ----
  function svgPoint(svg, e) {
    var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  function tap(e) {
    // The picture under the tap by its box (the target can be the grid itself for a moment after Start).
    var svg = null;
    Array.prototype.forEach.call(pair.querySelectorAll('svg.sc'), function (s) {
      var b = s.getBoundingClientRect();
      if (e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom) svg = s;
    });
    if (!svg || !lv) return;
    if (mode === 'ready') return;
    if (mode !== 'playing') return;
    var p = svgPoint(svg, e), i = S.hitTest(lv, p.x, p.y);
    if (i >= 0) {
      if (found.indexOf(i) >= 0) return;   // already found: no cost
      found.push(i);
      markFound(i);
      clearHint();
      if (window.FX) FX.vibrate(15);
      var left = lv.diffs.length - found.length;
      msgEl.textContent = 'Found: ' + TYPE_WORD[lv.diffs[i].type] + '. ' + (left ? left + ' to go.' : '');
      live.textContent = msgEl.textContent;
      hud();
      if (!left) { won(); return; }
      save();
      return;
    }
    var t = now();
    if (t - lastMiss < 250) return;   // a double tap costs once
    lastMiss = t;
    wrong++;
    elapsed += S.WRONG_MS;
    missMark(svg, p);
    if (window.FX) FX.vibrate(30);
    msgEl.textContent = 'Nothing changed there. +5 s';
    hud(); save();
  }
  function missMark(svg, p) {
    var g = svg.querySelector('.marks'), m = document.createElementNS(SVGNS, 'path'), r = 9;
    m.setAttribute('class', 'miss');
    m.setAttribute('d', 'M' + (p.x - r) + ' ' + (p.y - r) + 'L' + (p.x + r) + ' ' + (p.y + r) + 'M' + (p.x + r) + ' ' + (p.y - r) + 'L' + (p.x - r) + ' ' + (p.y + r));
    g.appendChild(m);
    setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, mq.matches ? 600 : 900);
  }
  // Hint: a big dashed ring round a part of the picture with the first difference not found yet.
  function hint() {
    if (mode !== 'playing') return;
    var i = -1;
    for (var k = 0; k < lv.diffs.length; k++) if (found.indexOf(k) < 0) { i = k; break; }
    if (i < 0) return;
    hints++;
    elapsed += S.HINT_MS;
    var r = lv.diffs[i].rings[0], big = Math.max(r.rx, r.ry), R = big * 1.7 + 22;
    var a = ((lv.seed * 7 + i * 131) % 360) * Math.PI / 180, off = (R - big) * 0.55;
    var cx = Math.max(R * 0.5, Math.min(S.W - R * 0.5, r.cx + Math.cos(a) * off)), cy = Math.max(R * 0.5, Math.min(S.H - R * 0.5, r.cy + Math.sin(a) * off));
    clearHint();
    Array.prototype.forEach.call(pair.querySelectorAll('svg.sc .marks'), function (g) {
      var c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('class', 'hintc'); c.setAttribute('cx', cx.toFixed(1)); c.setAttribute('cy', cy.toFixed(1)); c.setAttribute('r', R.toFixed(1));
      g.appendChild(c);
    });
    hintOff = setTimeout(clearHint, 3000);
    msgEl.textContent = 'Look inside the blue ring. +20 s';
    live.textContent = msgEl.textContent;
    hud(); save();
  }
  function clearHint() {
    clearTimeout(hintOff);
    Array.prototype.forEach.call(pair.querySelectorAll('.hintc'), function (c) { c.parentNode.removeChild(c); });
  }

  function won() {
    stopClock();
    var ms = Math.round(elapsed), s = S.clear(sv, lv, ms, day);
    sv.cur = null;
    Stats.record('spotdiff', { result: 'win', level: day ? 'daily' : lv.style, timeMs: ms, daily: !!day,
      extra: { found: lv.diffs.length, wrong: wrong, hints: hints, daily: day ? 1 : 0, stars: s } });
    mode = 'win';
    save();
    buildThemes();
    setTimeout(function () {
      if (mode !== 'win') return;
      setMode('win');
      if (window.FX) {
        var b = pair.getBoundingClientRect();
        FX.burst({ x: b.left + b.width / 2, y: b.top + b.height / 2 }, 12, 0.8);
        if (s === 3) FX.confetti(50);
        FX.vibrate(30);
      }
      pnTitle.textContent = day ? 'Daily cleared' : label(lv) + ' cleared';
      pnStars.innerHTML = starText(s);
      pnStars.setAttribute('aria-label', s + (s === 1 ? ' star' : ' stars'));
      pnText.textContent = mmss(ms) + '. Par ' + mmss(lv.par * 1000) + '.' + (wrong ? ' Wrong taps: ' + wrong + '.' : '') + (hints ? ' Hints: ' + hints + '.' : '');
      var nt = day ? at : lv.theme;
      goLabel.textContent = 'Next: ' + S.THEMES[nt].label + ' ' + nextSeed(nt);
      againBtn.textContent = 'Play again'; againBtn.hidden = false;
      msgEl.textContent = '';
      live.textContent = pnTitle.textContent + '. ' + s + ' stars. ' + pnText.textContent;
      goBtn.focus({ preventScroll: true });
    }, mq.matches ? 150 : 650);
  }

  // ---- theme list and daily ----
  function buildThemes() {
    var host = $('themes');
    host.textContent = '';
    ['ink', 'ht'].forEach(function (style) {
      var grp = document.createElement('div'), h = document.createElement('h3'), gr = document.createElement('div');
      grp.className = 'th-group';
      h.textContent = S.STYLES[style].name + (style === 'ht' ? ' \u00b7 a bit harder' : '');
      gr.className = 'th-grid';
      S.THEME_LIST.filter(function (t) { return S.THEMES[t].style === style; }).forEach(function (t) {
        var b = document.createElement('button'), n = S.cleared(sv, t);
        b.type = 'button'; b.className = 'thb' + (lv && !day && lv.theme === t ? ' cur' : '');
        b.dataset.theme = t;
        b.innerHTML = '<b></b><small></small>';
        b.firstChild.textContent = S.THEMES[t].label;
        b.lastChild.textContent = S.STYLES[style].name + ' \u00b7 next ' + nextSeed(t) + (n ? ' \u00b7 ' + n + ' done' : '');
        b.setAttribute('aria-label', S.THEMES[t].label + ', ' + S.STYLES[style].name + ', next picture ' + nextSeed(t) + ', ' + n + ' done');
        gr.appendChild(b);
      });
      grp.appendChild(h); grp.appendChild(gr); host.appendChild(grp);
    });
    $('levels-sum').textContent = S.cleared(sv) + ' cleared';
    var d = sv.days[today()];
    $('daily-day').textContent = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    $('daily-done').innerHTML = d ? starText(d) : '';
  }
  function picked() { buildThemes(); levelsEl.open = false; $('wrap').scrollIntoView({ block: 'nearest' }); goBtn.focus({ preventScroll: true }); }
  $('themes').addEventListener('click', function (e) {
    var b = e.target.closest('.thb');
    if (!b) return;
    if (mode === 'playing') stopClock();
    save();
    playTheme(b.dataset.theme);
    picked();
  });
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var p = S.parseCode($('code-in').value);
    if (!p) { $('code-msg').textContent = 'A code is a theme and a number, such as park-0123.'; return; }
    $('code-msg').textContent = '';
    $('code-in').value = p.code;
    begin(p.theme, p.seed);
    picked();
  });

  // ---- input ----
  pair.addEventListener('click', tap);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, a = document.activeElement;
    if (a && a.closest && a.closest('select, input')) return;
    if (k === 'p' || k === 'P' || k === 'Escape') {
      e.preventDefault();
      if (mode === 'playing') pause(); else if (mode === 'paused') setMode('playing');
      return;
    }
    if (k === 'h' || k === 'H') { e.preventDefault(); hint(); }
  });
  goBtn.addEventListener('click', function () {
    if (mode === 'win' && now() - panelAt < 300) return;
    go(); buildThemes();
  });
  againBtn.addEventListener('click', function () { if (mode === 'win') { begin(lv.theme, lv.seed, day); buildThemes(); } });
  pauseBtn.addEventListener('click', function () { if (mode === 'playing') pause(); else if (mode === 'paused') setMode('playing'); });
  hintBtn.addEventListener('click', hint);
  $('daily').addEventListener('click', function () { playDaily(); buildThemes(); goBtn.focus({ preventScroll: true }); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { pause(); save(); } });
  window.addEventListener('pagehide', function () { pause(); save(); });
  document.addEventListener('og:exit', function () { pause(); save(); });
  if (mq.addEventListener) mq.addEventListener('change', function () { main.classList.toggle('reduce', mq.matches); });
  main.classList.toggle('reduce', mq.matches);

  // Read-only view for the browser test.
  S.ui = { get mode() { return mode; }, get lv() { return lv; }, get found() { return found.slice(); }, get wrong() { return wrong; },
    get hints() { return hints; }, get day() { return day; }, get ms() { return Math.round(clock()); } };

  // ---- start ----
  load();
  var q = location.search, pm = /[?&]p=([^&]+)/.exec(q), pc = pm ? S.parseCode(decodeURIComponent(pm[1])) : null;
  // ?daily: js/app.js clicks the Daily button once the page is up.
  if (/[?&]daily\b/.test(q)) playDaily();
  else if (pc && !(sv.cur && sv.cur.code === pc.code && !sv.cur.day && restore(sv.cur))) begin(pc.theme, pc.seed);
  else if (!pc && !(sv.cur && restore(sv.cur))) playTheme(at);
  buildThemes();
})();
