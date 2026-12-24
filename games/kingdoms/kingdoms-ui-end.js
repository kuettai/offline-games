// Kingdoms screens, part 3 of 3: the end, the cover, pause and privacy, and the start.
(function () {
  'use strict';
  var priv = window.KingdomsUI;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var kg = priv.st;
  var $ = priv.$, HOLD_MS = priv.HOLD_MS, K = priv.K, P = priv.P, T = priv.T, after = priv.after, band = priv.band,
      bandText = priv.bandText, centerOn = priv.centerOn, clampView = priv.clampView, closeTechs = priv.closeTechs,
      colors = priv.colors, cover = priv.cover, draw = priv.draw, drawMini = priv.drawMini, esc = priv.esc,
      keepInView = priv.keepInView, load = priv.load, mk = priv.mk, pauseBtn = priv.pauseBtn, point = priv.point,
      redraw = priv.redraw, revealBtn = priv.revealBtn, rvLabel = priv.rvLabel, save = priv.save,
      showNew = priv.showNew, size = priv.size, stage = priv.stage, startTurn = priv.startTurn, view = priv.view,
      zoomButtons = priv.zoomButtons;
  priv.finish = finish; priv.record = record; priv.showCover = showCover; priv.showOver = showOver;
  // ---------- the end ----------
  function finish() {
    if (kg.rec || kg.st.phase !== 'over') return;
    kg.rec = true; kg.st.recorded = true;
    var w = kg.st.winner, empire = w >= 0 ? kg.st.best[w] : Math.max(kg.st.best[0], kg.st.best[1]);
    var r = { result: 'end', level: kg.st.cfg.size, score: empire,
      extra: { p1: w === 0 ? 1 : 0, p2: w === 1 ? 1 : 0, draws: w < 0 ? 1 : 0, turns: kg.st.round, capital: kg.st.reason === 'capital' ? 1 : 0 } };
    if (window.Stats) Stats.record('kingdoms', r);
    save();
  }
  function showOver(fresh) {
    kg.screen = 'over'; kg.viewer = -1; kg.sel = null; kg.aim = -1; kg.vis = null;
    var w = kg.st.winner, a = K.score(kg.st, 0), b = K.score(kg.st, 1);
    var why = kg.st.reason === 'capital' ? 'Took ' + P(1 - w) + '\u2019s capital on turn ' + kg.st.round + '.'
      : kg.st.reason === 'cities' ? 'Took all of ' + P(1 - w) + '\u2019s cities on turn ' + kg.st.round + '.'
      : kg.st.reason === 'resign' ? P(1 - w) + ' resigned on turn ' + kg.st.round + '.'
      : 'Score after ' + kg.st.round + ' turns: ' + a + ' to ' + b + '.';
    band.hidden = false; band.className = 'band p' + (w < 0 ? 'n' : w);
    bandText.innerHTML = (w >= 0 ? mk(w) : '') + '<span>' + (w < 0 ? 'A draw' : P(w) + ' wins') + '</span>';
    pauseBtn.hidden = true;
    stage.innerHTML = '<div class="win p' + (w < 0 ? 'n' : w) + '" id="win">' + (w >= 0 ? mk(w, 'mk-big') : '') + '<h2>' + (w < 0 ? 'A draw' : P(w) + ' wins') + '</h2><p>' + esc(why) + '</p></div>' +
      '<table class="scores"><thead><tr><th></th><th>Cities</th><th>Techs</th><th>Units</th><th>Score</th></tr></thead><tbody>' +
      [0, 1].map(function (p) { return '<tr><th>' + mk(p) + P(p) + '</th><td>' + K.citiesOf(kg.st, p).length + '</td><td>' + kg.st.players[p].techs.length + '</td><td>' + K.unitsOf(kg.st, p).length + '</td><td><b>' + K.score(kg.st, p) + '</b></td></tr>'; }).join('') +
      '</tbody></table>' +
      '<p class="cap-line">The whole map, no fog:</p>' +
      '<div class="mapbox over" id="mapbox"><canvas id="map" class="map" aria-label="The whole map"></canvas><canvas id="mini" class="mini" hidden></canvas><span class="fx-spot" id="fx-spot"></span></div>' +
      '<div class="act"><button class="btn primary" type="button" data-act="rematch" id="again">New game</button><span class="code muted">Map ' + esc(kg.st.code) + '</span></div>' + record();
    kg.box = $('mapbox'); kg.canvas = $('map'); kg.ctx = kg.canvas.getContext('2d'); kg.mini = $('mini'); kg.mctx = null; kg.fxSpot = $('fx-spot');
    kg.COL = colors(); kg.sprites = {};
    view.z = 0.01; size();
    if (fresh && window.FX) { FX.confetti(); FX.vibrate(30); var m0 = $('win').querySelector('.mk'); if (m0) FX.pop(m0, 0.2); }
    $('again').focus({ preventScroll: true });
  }
  function record() {
    if (!window.Stats) return '';
    var s = Stats.summary('kingdoms'), sm = s.sums || {}, best = null;
    for (var k in s.best) if (s.best[k].score != null && (best == null || s.best[k].score > best)) best = s.best[k].score;
    return '<dl class="record"><div><dt>Games</dt><dd>' + s.played + '</dd></div>' +
      '<div><dt>' + mk(0) + 'Player 1 wins</dt><dd>' + (sm.p1 || 0) + '</dd></div>' +
      '<div><dt>' + mk(1) + 'Player 2 wins</dt><dd>' + (sm.p2 || 0) + '</dd></div>' +
      '<div><dt>Average turns</dt><dd>' + (s.played ? Math.round((sm.turns || 0) / s.played) : '\u2013') + '</dd></div>' +
      '<div><dt>Biggest empire, cities</dt><dd>' + (best == null ? '\u2013' : best) + '</dd></div></dl>';
  }

  // ---------- cover ----------
  function showCover(p, kind, text) {
    kg.screen = 'cover';
    kg.cv = { p: p, kind: kind };
    closeTechsQuiet();
    stage.innerHTML = '';                       // no map in the page while covered
    kg.box = kg.canvas = kg.ctx = kg.mini = kg.mctx = kg.fxSpot = null; kg.vis = null;
    if (window.FX) document.querySelectorAll('.fx-badge').forEach(function (b) { b.remove(); });
    cover.className = 'cover p' + p;
    cover.dataset.p = String(p);
    cover.querySelector('.mk-big').outerHTML = mk(p, 'mk-big');
    $('cv-title').textContent = kind === 'pause' ? 'Paused' : 'Pass the phone to ' + P(p);
    $('cv-text').textContent = (text ? text + ' ' : '') + P(p) + '\u2019s turn ' + kg.st.round + '. The map is hidden.';
    rvLabel.textContent = 'I\u2019m ' + P(p) + ', show my map';
    revealBtn.classList.remove('armed', 'holding');
    $('cv-hint').textContent = 'Press and hold, or tap twice.';
    document.body.classList.add('covered');
    cover.hidden = false;
    kg.shown = true;
    save();
    revealBtn.focus({ preventScroll: true });
  }
  function closeTechsQuiet() { var sh = $('techs'); if (sh) sh.hidden = true; }
  function hideCover() { cover.hidden = true; document.body.classList.remove('covered'); kg.shown = false; kg.cv = null; }
  function reveal() {
    if (!kg.cv) return;
    var p = kg.cv.p, wasPass = kg.cv.kind === 'pass';
    hideCover();
    if (kg.st.phase === 'over') { showOver(false); return; }
    var keep = !wasPass && p === kg.viewer ? { z: view.z, ox: view.ox, oy: view.oy } : null;
    startTurn(p, false, wasPass);
    if (keep) { view.z = keep.z; view.ox = keep.ox; view.oy = keep.oy; clampView(); redraw(); drawMini(); zoomButtons(); }
    window.scrollTo(0, 0);
  }
  var holdT = 0, armT = 0;
  revealBtn.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    revealBtn.classList.add('holding');
    clearTimeout(holdT);
    holdT = setTimeout(function () { revealBtn.classList.remove('holding'); reveal(); }, HOLD_MS);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) {
    revealBtn.addEventListener(t, function () { clearTimeout(holdT); revealBtn.classList.remove('holding'); });
  });
  revealBtn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  revealBtn.addEventListener('click', function () {
    if (!kg.shown) return;
    if (revealBtn.classList.contains('armed')) { clearTimeout(armT); reveal(); return; }
    revealBtn.classList.add('armed');
    $('cv-hint').textContent = 'Tap again to show ' + P(kg.cv.p) + '\u2019s map.';
    clearTimeout(armT);
    armT = setTimeout(function () { revealBtn.classList.remove('armed'); if (kg.shown) $('cv-hint').textContent = 'Press and hold, or tap twice.'; }, 2500);
  });

  // ---------- pause and privacy ----------
  function pause() { if (kg.screen === 'play') showCover(kg.viewer, 'pause'); }
  pauseBtn.addEventListener('click', pause);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || kg.screen !== 'play') return;
    var inField = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (inField) return;
    if (e.key === 'Escape') {
      if (document.activeElement && document.activeElement.closest('details[open]')) return;
      var sh = $('techs');
      if (sh && !sh.hidden) { e.preventDefault(); closeTechs(); return; }
      if (kg.sel || kg.aim >= 0) { e.preventDefault(); kg.sel = null; kg.aim = -1; after(); return; }
      e.preventDefault(); pause(); return;
    }
    if (e.key === 'p' || e.key === 'P') { e.preventDefault(); pause(); }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
  window.addEventListener('pagehide', function () { pause(); save(); });
  document.addEventListener('og:exit', function () { pause(); save(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) pause(); });

  // For the browser tests: where a square is on the screen (after scrolling it into view).
  window.TKView = {
    point: function (i) {
      if (!kg.box) return null;
      keepInView(i); draw();
      var p = point(i);
      if (document.elementFromPoint(p.x, p.y) !== kg.canvas) { centerOn(i, false); draw(); p = point(i); }
      return p;
    },
    center: function (i) { if (!kg.box) return null; centerOn(i, false); draw(); return point(i); },
    view: function () { return { z: view.z, ox: view.ox, oy: view.oy, T: T(), W: kg.W, H: kg.H }; },
    // ms per frame for n frames of panning (draw + mini-map), for the performance check
    bench: function (n) {
      if (!kg.box) return null;
      var t0 = performance.now();
      for (var k = 0; k < n; k++) { view.ox += (k % 20 < 10 ? 3 : -3); view.oy += (k % 14 < 7 ? 2 : -2); clampView(); draw(); drawMini(); }
      return (performance.now() - t0) / n;
    },
    screen: function () { return kg.screen; }
  };

  // ---------- start ----------
  kg.COL = colors();
  if (!load()) showNew();
  else if (kg.st.phase === 'over') { if (!kg.rec) finish(); showOver(false); }
  else { kg.viewer = kg.st.turn; showCover(kg.st.turn, 'pause'); }
})();
