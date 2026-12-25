// Pip Swap screens, part 1 of 5: the shared state (window.PipSwapUI), the save, toasts, goal icons and words,
// the background, which screen shows, starting a level or the Daily, the goals and stars over the board.
// Split from pipswap-ui.js in v1.193.1 (CODE-STRUCTURE.md 2, "Screens in several files"): a value that changes lives on ui
// (ui.S, ui.busy, ui.cell ...); functions are shared through ui, each part calling the others’ through small wrappers.
// Pip Swap UI: the map (v1.179.0 the Bug Path way: a Worlds carousel of cards, then one world's road of levels and a
// level card; Daily, Hints and Effects), the play screen (moves, goals, score bar, the board on a
// canvas with a role="grid" of squares over it for touch, mouse, keys and screen readers), the end panel, How to play,
// the save (og.pipswap.v1) and stats. The engine (pipswap.js) does every rule; a move returns its steps, and this file
// plays them one by one (swap, clear, fall, exit, shuffle, finish) on one time-based loop that sleeps when nothing moves.
// Reduced motion or the Effects switch off: each step lands at once; the words still say it.
(function (root) {
  'use strict';
  var ui = root.PipSwapUI = {};
  function starTxt() { return ui.starTxt.apply(this, arguments); }
  function buildMap() { return ui.buildMap.apply(this, arguments); }
  function showWorlds() { return ui.showWorlds.apply(this, arguments); }
  function showWorld() { return ui.showWorld.apply(this, arguments); }
  function showWorldsFocus() { return ui.showWorldsFocus.apply(this, arguments); }
  function layout() { return ui.layout.apply(this, arguments); }
  function buildGrid() { return ui.buildGrid.apply(this, arguments); }
  function labelAll() { return ui.labelAll.apply(this, arguments); }
  function setFocus() { return ui.setFocus.apply(this, arguments); }
  function finishAnim() { return ui.finishAnim.apply(this, arguments); }
  function key() { return ui.key.apply(this, arguments); }
  function draw() { return ui.draw.apply(this, arguments); }
  function armHint() { return ui.armHint.apply(this, arguments); }
  function stopHint() { return ui.stopHint.apply(this, arguments); }
  function recordEnd() { return ui.recordEnd.apply(this, arguments); }
  var E = window.PipSwap, A = window.PSArt, FX = window.FX || null, N = E.N, TU = window.PSTypesUI;   // TU: Worlds 5-7 (ps-types-ui.js)
  var $ = function (id) { return document.getElementById(id); };
  var vMap = $('v-map'), vPlay = $('v-play'), vHow = $('v-how'), cv = $('cv'), gridEl = $('grid'), boardEl = $('board');
  var sayEl = $('say'), tagEl = $('tag'), ov = $('overlay'), toastEl = $('toast');
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var KIND = ['Red', 'Yellow', 'Green', 'Blue', 'Purple', 'Brown'];
  var NEW = { felt: 'New: felt. Clear a button on a green patch to take it.', thimble: 'New: thimbles. They never match: clear the buttons under them so they fall out the bottom.',
    lint: 'New: lint. Match next to it to take a layer. Nothing falls through it.', knot: 'New: knots. A tied button cannot be swapped, but it still matches. Its first match cuts the knot.',
    collect: 'Clear the buttons the goal shows.', score: 'Swap two buttons side by side to make 3 in a line.',
    mold: 'New: mildew. Match next to it or blast it. After a move that clears none, it grows.', bobbin: 'New: bobbins. Clear each before its count hits 0.',
    make: 'New: orders. Make the specials the goal shows.' };

  var sv = load();
  ui.S = null; ui.def = null; ui.view = null; ui.sel = -1; ui.focusI = 0; ui.busy = false; ui.hintPair = null; ui.hintTimer = 0;
  var dailyCache = {};
  ui.queue = []; ui.cur = null; ui.t0 = 0; ui.raf = 0; ui.fxs = []; ui.shownScore = 0; ui.shownGot = []; ui.from = 'map';
  var g = cv.getContext('2d');
  ui.cell = 40; ui.ox = 4; ui.oy = 4; ui.W = 0; ui.H = 0; ui.dpr = 1; ui.clipPath = null; ui.rowsTxt = null;
  var qs = new URLSearchParams(location.search), fixedSeed = qs.has('seed') ? (+qs.get('seed') >>> 0) : null;
  if (window.Stats && !Stats.get('pipswap')) Stats.register(E.STATS);
  // v1.184.0 items (items.js rules, items-ui.js screens)
  var IT = window.PSItemsUI({
    state: function () { return ui.S; }, save: function () { return sv; }, persist: function () { save(); }, busy: function () { return ui.busy; },
    calm: function () { return calm(); }, levelMoves: function () { return ui.def ? ui.def.m : 0; },
    say: function (t) { say(t); }, toast: function (t) { toast(t); }, tag: function (t) { tag(t); },
    refresh: function () { stopHint(); hud(); starsHud(ui.S.moves); labelAll(); draw(); armHint(); },
    afterOut: function () { setFocus(ui.focusI, true); }, recordEnd: function () { recordEnd(); }, overlay: ov
  });

  function reduced() { return !!(mq && mq.matches); }
  function calm() { return reduced() || (FX && !FX.on()); }
  function load() { var raw = null; try { raw = localStorage.getItem(E.KEY); } catch (e) { /* blocked */ } var o = E.readSave(raw); o.items = window.PipSwapItems ? PipSwapItems.readBag(raw) : {}; return o; }
  function save() { sv.cur = ui.S && !ui.S.over ? ui.S : null; try { localStorage.setItem(E.KEY, JSON.stringify(sv)); } catch (e) { /* full or blocked */ } }
  function toast(t) { toastEl.textContent = t; clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.textContent = ''; }, 2200); }
  function fmt(n) { return Math.round(n).toLocaleString('en'); }
  function canvasIcon(fn, size) {
    var d = Math.min(2, window.devicePixelRatio || 1), c = document.createElement('canvas');
    c.width = size * d; c.height = size * d; c.style.width = size + 'px'; c.style.height = size + 'px';
    var x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); fn(x, size); c.setAttribute('aria-hidden', 'true'); return c;
  }
  function goalIcon(t, k) {
    return function (x, s) {
      if (t === 'felt') A.felt(x, s / 2, s / 2, s, 1);
      else if (t === 'lint') A.lint(x, s / 2, s / 2, s, 1);
      else if (t === 'thimble') A.thimble(x, s / 2, s / 2, s);
      else if (t === 'knot') { A.button(x, 0, s / 2, s / 2, s * 0.9, {}); A.knot(x, s / 2, s / 2, s * 0.9); }
      else if (t === 'collect') A.button(x, k, s / 2, s / 2, s, {});
      else if (t === 'mold') A.mold(x, s / 2, s / 2, s);
      else if (t === 'bobbin') { A.button(x, 3, s / 2, s / 2, s * 0.9, {}); A.bobbin(x, s / 2, s / 2, s * 0.9, 5); }
      else if (t === 'make') { if (k === 'spool') A.spool(x, s / 2, s / 2, s * 0.9); else A.button(x, 1, s / 2, s / 2, s * 0.9, { sp: k === 'snap' ? 'snap' : 'zh' }); }
      else if (!TU.icon(x, t, s)) { x.fillStyle = '#b8860b'; x.font = '700 ' + Math.round(s * 0.8) + 'px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('\u2605', s / 2, s / 2 + 1); }
    };
  }

  // ---- background: small faint sewing things (hidden where space is tight) ----
  function deco() {
    var d = $('deco'), tight = innerHeight < 700 && innerWidth < innerHeight, ink = '#9b8f78', o = 0.5;
    d.innerHTML = (tight ? '' : '<svg width="120" height="90" style="right:-8px;bottom:56px;opacity:' + o + '" viewBox="0 0 120 90"><path d="M20 70 L104 14" stroke="' + ink + '" stroke-width="3" stroke-linecap="round"/><ellipse cx="98" cy="18" rx="4" ry="1.6" transform="rotate(-34 98 18)" fill="#ebebe8"/><path d="M98 18 C 70 40, 90 70, 50 80 S 10 60, 4 86" fill="none" stroke="#d8433b" stroke-width="1.6"/></svg>') +
      (tight ? '' : '<svg width="70" height="70" style="left:2px;bottom:70px;opacity:' + o + '" viewBox="0 0 70 70"><path d="M10 60 L40 22" stroke="' + ink + '" stroke-width="1.6"/><circle cx="41" cy="21" r="5" fill="#2f6fc0"/><path d="M24 64 L56 34" stroke="' + ink + '" stroke-width="1.6"/><circle cx="57" cy="33" r="5" fill="#e6ad1f"/></svg>') +
      '<svg width="150" height="40" style="right:-10px;bottom:4px;opacity:' + o + '" viewBox="0 0 150 40"><path d="M0 30 C 40 10, 90 40, 150 14" fill="none" stroke="#e6c35a" stroke-width="12"/><path d="M0 30 C 40 10, 90 40, 150 14" fill="none" stroke="' + ink + '" stroke-width="12" stroke-dasharray="1.2 7" opacity=".7"/></svg>' +
      '<svg width="40" height="40" style="left:6px;bottom:150px;opacity:' + o + '" viewBox="0 0 40 40"><circle cx="20" cy="20" r="13" fill="none" stroke="' + ink + '" stroke-width="2"/><circle cx="16" cy="16" r="2" fill="' + ink + '"/><circle cx="24" cy="16" r="2" fill="' + ink + '"/><circle cx="16" cy="24" r="2" fill="' + ink + '"/><circle cx="24" cy="24" r="2" fill="' + ink + '"/></svg>';
  }

  // ---- screens ----
  function show(v) {
    vMap.hidden = v !== 'map'; vPlay.hidden = v !== 'play'; vHow.hidden = v !== 'how';
    if (!window.OGBack) return;
    if (v === 'map') { if (ui.mapW >= 0) OGBack.set(showWorldsFocus); else OGBack.clear(); }
    else if (v === 'play') OGBack.set(toMap, { esc: false });
    else OGBack.set(hideHow);
  }
  function toMap() {
    IT.settle(); stopHint(); finishAnim(); save(); var w = ui.S && ui.S.id !== 'daily' ? E.worldOf(ui.S.id) : -1; buildMap(); show('map'); window.scrollTo(0, 0);
    if (w >= 0) showWorld(w, false); else showWorlds();
    var nb = $('play-next'); if (nb) nb.focus({ preventScroll: true });
  }
  function openHow() { ui.from = vPlay.hidden ? 'map' : 'play'; stopHint(); show('how'); window.scrollTo(0, 0); $('how-back').focus({ preventScroll: true }); }
  function hideHow() { show(ui.from); window.scrollTo(0, 0); if (ui.from === 'play') { layout(); armHint(); } }

  // ---- starting ----
  function newSeed() { sv.tries = (sv.tries + 1) >>> 0; if (fixedSeed != null) return (fixedSeed + sv.tries - 1) >>> 0; return ((Date.now() ^ Math.imul(sv.tries, 0x9e3779b1)) >>> 0); }
  function dailyDef(key) { return dailyCache[key] || (dailyCache[key] = E.daily(key)); }
  function startLevel(n) {
    if (sv.cur && sv.cur.id === n) { resume(sv.cur); return; }
    ui.def = E.level(n); begin(E.start(ui.def, newSeed()));
  }
  function startDaily() {
    var k = E.dayKey();
    if (sv.cur && sv.cur.id === 'daily' && sv.cur.day === k) { resume(sv.cur); return; }
    ui.def = dailyDef(k); begin(E.start(ui.def, ui.def.seed + sv.tries++));
  }
  function resume(st) { ui.def = st.id === 'daily' ? dailyDef(st.day) : E.level(st.id); begin(E.upgradeGame(st, ui.def), true); }
  function begin(st, resumed) {
    finishAnim(); ui.S = st; ui.sel = -1; ui.hintPair = null; ui.fxs = []; ov.classList.remove('show');
    ui.view = TU.view({ p: ui.S.p.slice(), felt: ui.S.felt.slice(), lint: ui.S.lint.slice(), mold: ui.S.mold.slice() }, { dye: ui.S.dye, thr: TU.fronts(ui.S), lid: ui.S.lid });
    ui.shownScore = ui.S.score; ui.shownGot = ui.S.goals.map(function (q) { return q.got; }); ui.starCap = capOf(ui.S.moves);
    ui.rowsTxt = { rows: [] };
    for (var r = 0; r < N; r++) { var row = ''; for (var c = 0; c < N; c++) row += ui.S.mask[r * N + c] ? '#' : '.'; ui.rowsTxt.rows.push(row); }
    show('play'); window.scrollTo(0, 0);
    var boss = ui.S.id !== 'daily' && E.isBoss(ui.S.id);
    $('lvl').textContent = ui.S.id === 'daily' ? ui.S.day + ' \u00b7 ' + ui.def.goals.length + (ui.def.goals.length > 1 ? ' goals' : ' goal') : (boss ? '\u2605 World ' + (E.worldOf(ui.S.id) + 1) + ' ' + E.label(ui.S.id) : 'Level ' + E.label(ui.S.id) + (innerWidth >= 360 ? ' \u00b7 ' + E.WORLDS[E.worldOf(ui.S.id)].name : '')) + ' \u00b7 ' + ui.def.name;
    vPlay.classList.toggle('bossplay', boss);   // v1.198.0: a boss has its own look (tiers.css)
    $('daily-tag').hidden = ui.S.id !== 'daily';
    IT.reset();
    buildGoals(); IT.build(); buildGrid(); layout(); hud(); starsHud(ui.S.moves);
    var intro = resumed ? 'Welcome back. ' + ui.S.moves + ' moves left.' : (newIdea() || '') + (boss ? ' Same board every try.' : '') + ' ' + goalLine() + ' ' + ui.S.moves + ' moves. ' + starTxt(ui.S.ml) + '.';
    say(intro.trim());
    save(); armHint();
    ui.focusI = firstOpen(); setFocus(ui.focusI, false);
  }
  function newIdea() {
    if (ui.S.id === 'daily') return '';
    var seen = {};
    for (var n = 0; n < E.LEVELS.length && E.LEVELS[n].n !== ui.S.id; n++) E.LEVELS[n].goals.forEach(function (q) { seen[q.t] = 1; });   // play order
    if (ui.def.tip) return ui.def.tip;
    var fresh = ui.def.goals.filter(function (q) { return !seen[q.t]; })[0];
    return fresh ? NEW[fresh.t] : '';
  }
  function goalLine() { return 'Goal: ' + ui.S.goals.map(function (q) { return goalWords(q); }).join(', ') + '.'; }
  function goalWords(q) {
    if (q.t === 'make') return 'make ' + q.n + ' ' + (q.sp === 'spool' ? 'Spool' : q.sp === 'snap' ? 'Snap' : 'Zip') + (q.n === 1 ? '' : 's');
    if (q.t === 'mold') return 'all mildew';
    if (q.t === 'bobbin') return q.n + ' bobbins';
    var tw = TU.words(q); if (tw) return tw;
    return q.t === 'score' ? 'score ' + fmt(q.n) : q.t === 'collect' ? q.n + ' ' + KIND[q.k].toLowerCase() + ' ' + E.SHAPES[q.k] + 's' : q.t === 'felt' ? q.n + ' felt' : q.t === 'lint' ? q.n + ' lint' : q.t === 'knot' ? q.n + ' knots' : q.n + ' thimbles';
  }
  function leftWords(q, l) { var tw = TU.left(q, l); if (tw) return tw; return q.t === 'collect' ? l + ' ' + KIND[q.k].toLowerCase() : q.t === 'make' ? l + ' ' + (q.sp === 'spool' ? 'Spool' : q.sp === 'snap' ? 'Snap' : 'Zip') + (l === 1 ? '' : 's') + ' to make' : l + ' ' + ({ felt: 'felt', lint: 'lint', knot: 'knots', thimble: 'thimbles', mold: 'mildew', bobbin: 'bobbins' })[q.t]; }
  function firstOpen() { for (var i = 0; i < N * N; i++) if (ui.S.mask[i]) return i; return 0; }

  // ---- HUD ----
  function buildGoals() {
    var el = $('goals'); el.innerHTML = '';
    ui.S.goals.forEach(function (q, j) {
      var d = document.createElement('div'); d.className = 'goal'; d.setAttribute('role', 'listitem'); d.id = 'goal' + j;
      d.appendChild(canvasIcon(goalIcon(q.t, q.t === 'make' ? q.sp : q.k), 30));
      d.insertAdjacentHTML('beforeend', '<span>' + (q.t === 'score' ? 'Score' : q.t === 'collect' ? KIND[q.k] : q.t === 'knot' ? 'Knots' : q.t === 'thimble' ? 'Thimbles' : q.t === 'mold' ? 'Mildew' : q.t === 'bobbin' ? 'Bobbins' : q.t === 'make' ? (q.sp === 'spool' ? 'Spools' : q.sp === 'snap' ? 'Snaps' : 'Zips') : E.GOAL_NAMES[q.t] || q.t[0].toUpperCase() + q.t.slice(1)) + '</span><b></b>');
      el.appendChild(d);
    });
  }
  function hud() {
    $('moves').textContent = ui.S.moves;
    $('moves').parentNode.classList.toggle('low', ui.S.moves <= 3 && !ui.S.over);
    ui.S.goals.forEach(function (q, j) {
      var d = $('goal' + j), left = q.t === 'score' ? Math.max(0, q.n - ui.shownScore) : Math.max(0, q.n - ui.shownGot[j]);
      d.querySelector('b').textContent = q.t === 'score' ? (left ? fmt(q.n) : '\u2713') : left ? left : '\u2713';
      d.classList.toggle('done', !left);
      d.setAttribute('aria-label', (q.t === 'score' ? 'Score ' + fmt(q.n) : goalWords(q)) + (left ? ', ' + (q.t === 'score' ? fmt(left) + ' to go' : left + ' left') : ', done'));
    });
    $('score').textContent = fmt(ui.shownScore);
  }
  // The stars still in reach under the moves: 3 while the moves left are at the 3-star mark or more, then 2, then 1.
  ui.starCap = 3;
  // v1.184.0: moves an item added do not count (E.starLeft), so the stars never jump up when one is used.
  function capOf(m) { var l = E.starLeft(ui.S, m); return ui.S.over === 'won' ? ui.S.stars : l >= ui.S.ml[1] ? 3 : l >= ui.S.ml[0] ? 2 : 1; }
  function starsHud(m) {
    var cap = capOf(m), el = $('mst'), add = ui.S.bought || 0;   // with an item used, the marks in real moves are the marks + added
    el.innerHTML = '\u2605\u2605\u2605'.slice(0, cap) + '<span class="off">' + '\u2605\u2605\u2605'.slice(cap) + '</span>';
    $('moves').parentNode.setAttribute('aria-label', m + ' moves left. ' + (cap === 3 ? '3 stars if you finish with ' + (ui.S.ml[1] + add) + ' left' : cap === 2 ? '2 stars if you finish with ' + (ui.S.ml[0] + add) + ' left' : '1 star'));
    $('stline').textContent = cap === 3 ? '\u2605\u2605\u2605 at ' + (ui.S.ml[1] + add) + ' left' : cap === 2 ? '\u2605\u2605 at ' + (ui.S.ml[0] + add) + ' left' : '';
    if (cap < ui.starCap && !ui.S.over) { tag(cap === 2 ? '3 stars gone' : '2 stars gone'); el.classList.remove('drop'); void el.offsetWidth; if (!calm()) el.classList.add('drop'); }
    ui.starCap = cap;
  }

  function goalsMetShown() { return ui.S.goals.every(function (q, j) { return q.t === 'score' ? ui.shownScore >= q.n : ui.shownGot[j] >= q.n; }); }
  function countShown(ev) {
    if (ev.type === 'clear') {
      ui.shownScore += ev.gain;
      ui.S.goals.forEach(function (q, j) {
        if (q.t === 'felt') ui.shownGot[j] += ev.felt.length; else if (q.t === 'lint') ui.shownGot[j] += ev.lint.length;
        else if (q.t === 'knot') ui.shownGot[j] += ev.knots.length; else if (q.t === 'collect') ui.shownGot[j] += ev.kinds[q.k];
        else if (q.t === 'mold') ui.shownGot[j] += ev.mold.length; else if (q.t === 'bobbin') ui.shownGot[j] += ev.bob;
        else if (q.t === 'make') ui.shownGot[j] += ev.made.filter(function (m) { return E.makeKind(m.v) === q.sp; }).length;
      });
    } else if (ev.type === 'exit') ui.S.goals.forEach(function (q, j) { if (q.t === 'thimble') ui.shownGot[j] += ev.cells.length; });
    ui.S.goals.forEach(function (q, j) { ui.shownGot[j] += TU.count(ui.S, ev, q); });
  }
  function say(t) { sayEl.textContent = t; }
  function tag(t) { if (!t) return; tagEl.textContent = t; tagEl.className = 'on'; clearTimeout(tag.t); tag.t = setTimeout(function () { tagEl.className = ''; }, 900); }

  // shared with the other parts
  ui.reduced = reduced; ui.calm = calm; ui.save = save; ui.toast = toast; ui.fmt = fmt; ui.canvasIcon = canvasIcon;
  ui.goalIcon = goalIcon; ui.deco = deco; ui.show = show; ui.toMap = toMap; ui.openHow = openHow;
  ui.hideHow = hideHow; ui.newSeed = newSeed; ui.dailyDef = dailyDef; ui.startLevel = startLevel;
  ui.startDaily = startDaily; ui.resume = resume; ui.begin = begin; ui.goalWords = goalWords;
  ui.leftWords = leftWords; ui.hud = hud; ui.starsHud = starsHud; ui.countShown = countShown; ui.say = say;
  ui.tag = tag; ui.E = E; ui.A = A; ui.FX = FX; ui.N = N; ui.TU = TU; ui.$ = $; ui.vMap = vMap; ui.vPlay = vPlay;
  ui.cv = cv; ui.gridEl = gridEl; ui.boardEl = boardEl; ui.ov = ov; ui.KIND = KIND; ui.sv = sv; ui.g = g; ui.IT = IT;
})(window);
