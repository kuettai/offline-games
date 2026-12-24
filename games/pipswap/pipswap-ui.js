// Pip Swap UI: the map (v1.179.0 the Bug Path way: a Worlds carousel of cards, then one world's road of levels and a
// level card; Daily, Hints and Effects), the play screen (moves, goals, score bar, the board on a
// canvas with a role="grid" of squares over it for touch, mouse, keys and screen readers), the end panel, How to play,
// the save (og.pipswap.v1) and stats. The engine (pipswap.js) does every rule; a move returns its steps, and this file
// plays them one by one (swap, clear, fall, exit, shuffle, finish) on one time-based loop that sleeps when nothing moves.
// Reduced motion or the Effects switch off: each step lands at once; the words still say it.
(function () {
  'use strict';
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

  var sv = load(), S = null, def = null, view = null, sel = -1, focusI = 0, busy = false, hintPair = null, hintTimer = 0;
  var queue = [], cur = null, t0 = 0, raf = 0, fxs = [], shownScore = 0, shownGot = [], dailyCache = {}, from = 'map';
  var cell = 40, ox = 4, oy = 4, W = 0, H = 0, dpr = 1, g = cv.getContext('2d'), clipPath = null, rowsTxt = null;
  var qs = new URLSearchParams(location.search), fixedSeed = qs.has('seed') ? (+qs.get('seed') >>> 0) : null;
  if (window.Stats && !Stats.get('pipswap')) Stats.register(E.STATS);
  // v1.184.0 items (items.js rules, items-ui.js screens)
  var IT = window.PSItemsUI({
    state: function () { return S; }, save: function () { return sv; }, persist: function () { save(); }, busy: function () { return busy; },
    calm: function () { return calm(); }, levelMoves: function () { return def ? def.m : 0; },
    say: function (t) { say(t); }, toast: function (t) { toast(t); }, tag: function (t) { tag(t); },
    refresh: function () { stopHint(); hud(); starsHud(S.moves); labelAll(); draw(); armHint(); },
    afterOut: function () { setFocus(focusI, true); }, recordEnd: function () { recordEnd(); }, overlay: ov
  });

  function reduced() { return !!(mq && mq.matches); }
  function calm() { return reduced() || (FX && !FX.on()); }
  function load() { var raw = null; try { raw = localStorage.getItem(E.KEY); } catch (e) { /* blocked */ } var o = E.readSave(raw); o.items = window.PipSwapItems ? PipSwapItems.readBag(raw) : {}; return o; }
  function save() { sv.cur = S && !S.over ? S : null; try { localStorage.setItem(E.KEY, JSON.stringify(sv)); } catch (e) { /* full or blocked */ } }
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
    if (v === 'map') { if (mapW >= 0) OGBack.set(showWorldsFocus); else OGBack.clear(); }
    else if (v === 'play') OGBack.set(toMap, { esc: false });
    else OGBack.set(hideHow);
  }
  function toMap() {
    IT.settle(); stopHint(); finishAnim(); save(); var w = S && S.id !== 'daily' ? E.worldOf(S.id) : -1; buildMap(); show('map'); window.scrollTo(0, 0);
    if (w >= 0) showWorld(w, false); else showWorlds();
    var nb = $('play-next'); if (nb) nb.focus({ preventScroll: true });
  }
  function openHow() { from = vPlay.hidden ? 'map' : 'play'; stopHint(); show('how'); window.scrollTo(0, 0); $('how-back').focus({ preventScroll: true }); }
  function hideHow() { show(from); window.scrollTo(0, 0); if (from === 'play') { layout(); armHint(); } }

  // ---- map: Worlds (a card a world in play order, a sideways carousel), then a world's road and a level card ----
  var mapW = -1, cardLv = 0;   // -1: the Worlds carousel; else the world whose road shows
  var LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  function wStars(w) { var st = 0; for (var n = w.from; n <= w.to; n++) st += sv.best[n] ? sv.best[n].st : 0; return st; }
  function wWon(w) { var k = 0; for (var n = w.from; n <= w.to; n++) if (sv.best[n]) k++; return k; }
  function starTxt(ml) { return '2 stars: ' + ml[0] + ' left, 3 stars: ' + ml[1] + ' left'; }
  function nextIn(wi) { var w = E.WORLDS[wi]; for (var n = w.from; n <= w.to; n++) if (!sv.best[n] && E.levelOpen(sv, n)) return n; return 0; }
  // the world to start on: the one with the next level to play
  function curWorld() { var w = E.worldOf(Math.min(E.unlocked(sv), E.LEVELS.length)); return E.worldOpen(sv, w) ? w : 0; }
  function worldArt(wi) {
    var BG = ['#c9b48a', '#d9a77a', '#9fc3dc', '#b89a7a'].concat(TU.BG);
    return function (x, W, H) {
      x.fillStyle = BG[wi]; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(255,255,255,.18)'; for (var i = 1; i < 6; i++) x.fillRect(0, i * H / 6, W, 1);
      var bs = Math.min(34, W / 7);
      for (var k = 0; k < 6; k++) A.button(x, (k + wi) % (wi ? 6 : 5), W * (k + 0.5) / 6, H * 0.5 + (k % 2 ? 14 : -12), bs, {});
      if (wi === 1) A.thimble(x, W * 0.9, H * 0.22, 26);
      if (wi === 2) A.mold(x, W * 0.92, H * 0.8, 26);
      if (wi === 3) { A.eye(x, W * 0.5, H * 0.94, 40, false, 0); }
      TU.worldArt(x, wi, W, H);
    };
  }
  function buildMap() {
    var tot = E.totalStars(sv), streak = E.dailyStreak(sv);
    $('m-sum').textContent = tot + ' of ' + (E.LEVELS.length * 3) + ' stars' + (streak ? ' \u00b7 Daily streak ' + streak : '');
    var car = $('wcar'); car.innerHTML = '';
    E.WORLDS.forEach(function (w, wi) {
      var open = E.worldOpen(sv, wi), st = wStars(w), max = (w.to - w.from + 1) * 3, c = document.createElement('section');
      var prev = E.WORLDS[wi - 1], lockTxt = prev ? 'Win World ' + wi + ' to open' : '';
      c.className = 'wcard' + (open ? '' : ' locked'); c.dataset.w = wi; c.tabIndex = 0; c.setAttribute('role', 'button');
      c.setAttribute('aria-label', 'World ' + (wi + 1) + ', ' + w.name + '. ' + w.about + ' ' + (open ? st + ' of ' + max + ' stars. Open its map.' : 'Locked. ' + lockTxt + ', ' + wWon(prev) + ' of 20 won.'));
      var art = document.createElement('canvas'); art.className = 'wart'; art.setAttribute('aria-hidden', 'true'); c.appendChild(art);
      c.insertAdjacentHTML('beforeend', '<div class="wb"><b class="wn">' + (wi + 1) + ' \u00b7 ' + w.name + '</b><small>' + w.about + '</small>' +
        (open ? '<span class="wsr">\u2605 ' + st + '/' + max + '</span><span class="pbar"><i style="width:' + (100 * st / max).toFixed(1) + '%"></i></span>'
          : '<span class="wsr lk">' + LOCK + ' ' + lockTxt + ' \u00b7 ' + wWon(prev) + '/20</span>') + '</div>');
      car.appendChild(c);
    });
    paintCards();
    if (mapW >= 0) buildRoad(mapW);
    var cw = mapW >= 0 ? mapW : curWorld(), next = nextIn(cw) || Math.min(E.unlocked(sv), E.LEVELS.length), pb = $('play-next');
    pb.textContent = sv.cur ? (sv.cur.id === 'daily' ? 'Go on with the Daily' : 'Go on with level ' + sv.cur.id) : 'Play level ' + next;
    pb.dataset.lv = sv.cur ? sv.cur.id : next;
    var dk = E.dayKey(), dd = sv.days[dk];
    $('daily-day').textContent = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    $('daily-done').textContent = dd ? '\u2605\u2605\u2605'.slice(0, dd.st) + ' done' : '';
    $('b-hint').setAttribute('aria-pressed', String(sv.hint));
  }
  function paintCards() {
    Array.prototype.forEach.call($('wcar').querySelectorAll('canvas.wart'), function (c) {
      var W = c.parentNode.clientWidth || 280, H = 100, d = Math.min(2, window.devicePixelRatio || 1), x = c.getContext('2d');
      c.width = W * d; c.height = H * d; c.style.width = W + 'px'; c.style.height = H + 'px'; x.setTransform(d, 0, 0, d, 0, 0);
      worldArt(+c.parentNode.dataset.w)(x, W, H);
    });
  }
  function buildRoad(wi) {
    var host = $('worlds'), w = E.WORLDS[wi], nx = nextIn(wi);
    host.innerHTML = '';
    $('wm-h').textContent = (wi + 1) + ' \u00b7 ' + w.name;
    $('wm-st').textContent = '\u2605 ' + wStars(w) + '/' + ((w.to - w.from + 1) * 3);
    $('wm-teach').textContent = 'New here: ' + w.teaches.join(', ') + '.';
    var tr = document.createElement('div'); tr.className = 'track'; host.appendChild(tr);
    var cols = 4, rows = Math.ceil((w.to - w.from + 1) / cols), rh = innerHeight < 640 || innerWidth > innerHeight ? 68 : 80, tw = Math.min(360, host.clientWidth || 360), n, pts = [];
    tr.style.height = (rows * rh + 10) + 'px';
    for (n = w.from; n <= w.to; n++) {
      var j = n - w.from, r = Math.floor(j / cols), c = r % 2 ? cols - 1 - j % cols : j % cols;
      var x = tw * (c + 0.5) / cols, y = 32 + r * rh;
      pts.push([x, y]);
      var lv = E.level(n), b = sv.best[n], lock = !E.levelOpen(sv, n), el = document.createElement('button');
      el.type = 'button'; el.className = 'node' + (n === nx ? ' now' : '') + (n === cardLv ? ' sel' : ''); el.dataset.lv = n;
      el.style.left = x + 'px'; el.style.top = y + 'px';
      if (lock) el.disabled = true;
      el.setAttribute('aria-label', 'Level ' + n + ', ' + lv.name + (lock ? ', locked' : b ? ', ' + b.st + (b.st === 1 ? ' star' : ' stars') : ', not won yet') + '. Goal: ' + goalsOf(lv) + '. ' + starTxt(lv.s) + '.');
      el.appendChild(canvasIcon(function (x2, s) { A.button(x2, (n - 1) % 5, s / 2, s / 2, s * 1.05, { plain: 1 }); }, 56));
      el.insertAdjacentHTML('beforeend', '<b aria-hidden="true">' + (lock ? '\uD83D\uDD12' : n) + '</b>');
      if (b) el.insertAdjacentHTML('beforeend', '<span class="st" aria-hidden="true">' + '\u2605\u2605\u2605'.slice(0, b.st) + '<span class="off">' + '\u2605\u2605\u2605'.slice(b.st) + '</span></span>');
      var gt = lv.goals.filter(function (q) { return q.t !== 'score' && q.t !== 'collect'; })[0];
      if (gt) { var gi = document.createElement('span'); gi.className = 'gi'; gi.setAttribute('aria-hidden', 'true'); gi.appendChild(canvasIcon(goalIcon(gt.t, gt.sp), 20)); el.appendChild(gi); }
      tr.appendChild(el);
    }
    var d = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L');
    tr.insertAdjacentHTML('afterbegin', '<svg class="tape" aria-hidden="true" viewBox="0 0 ' + tw + ' ' + (rows * rh + 10) + '"><path d="' + d + '" fill="none" stroke="#e6c35a" stroke-width="16" stroke-linejoin="round" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#7a6a40" stroke-width="16" stroke-dasharray="1.2 8" stroke-linejoin="round" opacity=".6"/></svg>');
    tr.style.width = tw + 'px';
  }
  // a level's goals in words, with the totals the board gives (felt, lint, knots, mildew)
  function goalsOf(lv) { var st = E.start(lv, 1); return st.goals.map(goalWords).join(', '); }
  // The level card under the road: name, goals, moves, the star marks, best; Play.
  function levelCard(n) {
    var lv = E.level(n), b = sv.best[n], el = $('lcard');
    cardLv = n;
    el.innerHTML = '<h3>Level ' + n + ' \u00b7 ' + lv.name + '</h3><p>Goal: ' + goalsOf(lv) + '. ' + lv.m + ' moves.</p>' +
      '<p class="lst">' + starTxt(lv.s) + '</p>' +
      (b ? '<p class="muted">Best: ' + b.st + (b.st === 1 ? ' star' : ' stars') + ' \u00b7 ' + fmt(b.sc) + ' points</p>' : '') + IT.bagLine() +
      '<div class="row"><button class="btn" type="button" id="lc-x">Close</button><button class="btn primary" type="button" id="lc-go">Play</button></div>';
    el.hidden = false; vMap.classList.add('cardon');
    Array.prototype.forEach.call($('worlds').querySelectorAll('.node'), function (x) { x.classList.toggle('sel', +x.dataset.lv === n); });
    $('lc-go').onclick = function () { startLevel(n); };
    $('lc-x').onclick = function () { closeCard(true); };
    if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  }
  function closeCard(focus) {
    $('lcard').hidden = true; vMap.classList.remove('cardon'); var was = cardLv; cardLv = 0;
    var nb = $('worlds').querySelector('.node[data-lv="' + was + '"]');
    if (nb) { nb.classList.remove('sel'); if (focus) nb.focus({ preventScroll: true }); }
  }
  function showWorlds() {
    mapW = -1; $('wpick').hidden = false; $('wmap').hidden = true; closeCard(false); vMap.classList.remove('inworld');
    if (window.OGBack && !vMap.hidden) OGBack.clear();
    var c = $('wcar').children[curWorld()]; if (c) $('wcar').scrollLeft = c.offsetLeft - ($('wcar').clientWidth - c.clientWidth) / 2;
    var pb = $('play-next'); if (!sv.cur) { var nx = nextIn(curWorld()) || Math.min(E.unlocked(sv), E.LEVELS.length); pb.textContent = 'Play level ' + nx; pb.dataset.lv = nx; }
  }
  function showWorld(wi, focus) {
    mapW = wi; $('wpick').hidden = true; $('wmap').hidden = false; closeCard(false); vMap.classList.add('inworld');
    buildRoad(wi); window.scrollTo(0, 0);
    if (window.OGBack && !vMap.hidden) OGBack.set(showWorldsFocus);
    if (focus) { var nb = $('worlds').querySelector('.node.now') || $('worlds').querySelector('.node:not([disabled])'); if (nb) nb.focus({ preventScroll: true }); else $('wback').focus({ preventScroll: true }); }
    var nx = nextIn(wi), pb = $('play-next');
    if (!sv.cur && nx) { pb.textContent = 'Play level ' + nx; pb.dataset.lv = nx; }
  }
  function showWorldsFocus() { var w = mapW; showWorlds(); var c = $('wcar').children[w >= 0 ? w : 0]; if (c) c.focus({ preventScroll: true }); }
  function tapCard(c) {
    var wi = +c.dataset.w;
    if (c.classList.contains('locked')) {
      c.classList.remove('shake'); void c.offsetWidth; if (!reduced()) c.classList.add('shake');
      toast('Win every level of World ' + wi + ' to open World ' + (wi + 1) + '.'); return;
    }
    showWorld(wi, true);
  }
  $('wcar').addEventListener('click', function (e) { var c = e.target.closest('.wcard'); if (c) tapCard(c); });
  $('wcar').addEventListener('keydown', function (e) {
    var c = e.target.closest('.wcard'); if (!c) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapCard(c); return; }
    var k = e.key, to = k === 'ArrowRight' || k === 'ArrowDown' ? c.nextElementSibling : k === 'ArrowLeft' || k === 'ArrowUp' ? c.previousElementSibling : k === 'Home' ? c.parentNode.firstElementChild : k === 'End' ? c.parentNode.lastElementChild : undefined;
    if (to === undefined) return;
    e.preventDefault();
    if (to) { to.focus({ preventScroll: true }); to.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest', inline: 'center' }); }
  });
  $('wback').addEventListener('click', showWorldsFocus);
  $('worlds').addEventListener('click', function (e) { var b = e.target.closest('.node'); if (b && !b.disabled) levelCard(+b.dataset.lv); });
  // Esc with the level card open closes only the card (before OGBack's Esc takes the map back to Worlds)
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !vMap.hidden && !$('lcard').hidden) { e.preventDefault(); e.stopImmediatePropagation(); closeCard(true); } }, true);
  $('play-next').addEventListener('click', function () { var v = this.dataset.lv; if (sv.cur && String(sv.cur.id) === v) resume(sv.cur); else startLevel(+v); });
  $('daily').addEventListener('click', startDaily);
  $('b-hint').addEventListener('click', function () { sv.hint = !sv.hint; this.setAttribute('aria-pressed', String(sv.hint)); save(); toast(sv.hint ? 'Hints on: after 5 seconds a swap glows.' : 'Hints off. H still says one.'); });
  $('b-how').addEventListener('click', openHow);
  $('how-back').addEventListener('click', hideHow);

  // ---- starting ----
  function newSeed() { sv.tries = (sv.tries + 1) >>> 0; if (fixedSeed != null) return (fixedSeed + sv.tries - 1) >>> 0; return ((Date.now() ^ Math.imul(sv.tries, 0x9e3779b1)) >>> 0); }
  function dailyDef(key) { return dailyCache[key] || (dailyCache[key] = E.daily(key)); }
  function startLevel(n) {
    if (sv.cur && sv.cur.id === n) { resume(sv.cur); return; }
    def = E.level(n); begin(E.start(def, newSeed()));
  }
  function startDaily() {
    var k = E.dayKey();
    if (sv.cur && sv.cur.id === 'daily' && sv.cur.day === k) { resume(sv.cur); return; }
    def = dailyDef(k); begin(E.start(def, def.seed + sv.tries++));
  }
  function resume(st) { def = st.id === 'daily' ? dailyDef(st.day) : E.level(st.id); begin(E.upgradeGame(st, def), true); }
  function begin(st, resumed) {
    finishAnim(); S = st; sel = -1; hintPair = null; fxs = []; ov.classList.remove('show');
    view = TU.view({ p: S.p.slice(), felt: S.felt.slice(), lint: S.lint.slice(), mold: S.mold.slice() }, { dye: S.dye, thr: TU.fronts(S) });
    shownScore = S.score; shownGot = S.goals.map(function (q) { return q.got; }); starCap = capOf(S.moves);
    rowsTxt = { rows: [] };
    for (var r = 0; r < N; r++) { var row = ''; for (var c = 0; c < N; c++) row += S.mask[r * N + c] ? '#' : '.'; rowsTxt.rows.push(row); }
    show('play'); window.scrollTo(0, 0);
    $('lvl').textContent = S.id === 'daily' ? S.day + ' \u00b7 ' + def.goals.length + (def.goals.length > 1 ? ' goals' : ' goal') : 'Level ' + S.id + (innerWidth >= 360 ? ' \u00b7 ' + E.WORLDS[E.worldOf(S.id)].name : '') + ' \u00b7 ' + def.name;
    $('daily-tag').hidden = S.id !== 'daily';
    IT.reset();
    buildGoals(); IT.build(); buildGrid(); layout(); hud(); starsHud(S.moves);
    var intro = resumed ? 'Welcome back. ' + S.moves + ' moves left.' : (newIdea() || '') + ' ' + goalLine() + ' ' + S.moves + ' moves. ' + starTxt(S.ml) + '.';
    say(intro.trim());
    save(); armHint();
    focusI = firstOpen(); setFocus(focusI, false);
  }
  function newIdea() {
    if (S.id === 'daily') return '';
    var seen = {};
    for (var n = 1; n < S.id; n++) E.level(n).goals.forEach(function (q) { seen[q.t] = 1; });
    if (def.tip) return def.tip;
    var fresh = def.goals.filter(function (q) { return !seen[q.t]; })[0];
    return fresh ? NEW[fresh.t] : '';
  }
  function goalLine() { return 'Goal: ' + S.goals.map(function (q) { return goalWords(q); }).join(', ') + '.'; }
  function goalWords(q) {
    if (q.t === 'make') return 'make ' + q.n + ' ' + (q.sp === 'spool' ? 'Spool' : q.sp === 'snap' ? 'Snap' : 'Zip') + (q.n === 1 ? '' : 's');
    if (q.t === 'mold') return 'all mildew';
    if (q.t === 'bobbin') return q.n + ' bobbins';
    var tw = TU.words(q); if (tw) return tw;
    return q.t === 'score' ? 'score ' + fmt(q.n) : q.t === 'collect' ? q.n + ' ' + KIND[q.k].toLowerCase() + ' ' + E.SHAPES[q.k] + 's' : q.t === 'felt' ? q.n + ' felt' : q.t === 'lint' ? q.n + ' lint' : q.t === 'knot' ? q.n + ' knots' : q.n + ' thimbles';
  }
  function leftWords(q, l) { var tw = TU.left(q, l); if (tw) return tw; return q.t === 'collect' ? l + ' ' + KIND[q.k].toLowerCase() : q.t === 'make' ? l + ' ' + (q.sp === 'spool' ? 'Spool' : q.sp === 'snap' ? 'Snap' : 'Zip') + (l === 1 ? '' : 's') + ' to make' : l + ' ' + ({ felt: 'felt', lint: 'lint', knot: 'knots', thimble: 'thimbles', mold: 'mildew', bobbin: 'bobbins' })[q.t]; }
  function firstOpen() { for (var i = 0; i < N * N; i++) if (S.mask[i]) return i; return 0; }

  // ---- HUD ----
  function buildGoals() {
    var el = $('goals'); el.innerHTML = '';
    S.goals.forEach(function (q, j) {
      var d = document.createElement('div'); d.className = 'goal'; d.setAttribute('role', 'listitem'); d.id = 'goal' + j;
      d.appendChild(canvasIcon(goalIcon(q.t, q.t === 'make' ? q.sp : q.k), 30));
      d.insertAdjacentHTML('beforeend', '<span>' + (q.t === 'score' ? 'Score' : q.t === 'collect' ? KIND[q.k] : q.t === 'knot' ? 'Knots' : q.t === 'thimble' ? 'Thimbles' : q.t === 'mold' ? 'Mildew' : q.t === 'bobbin' ? 'Bobbins' : q.t === 'make' ? (q.sp === 'spool' ? 'Spools' : q.sp === 'snap' ? 'Snaps' : 'Zips') : E.GOAL_NAMES[q.t] || q.t[0].toUpperCase() + q.t.slice(1)) + '</span><b></b>');
      el.appendChild(d);
    });
  }
  function hud() {
    $('moves').textContent = S.moves;
    $('moves').parentNode.classList.toggle('low', S.moves <= 3 && !S.over);
    S.goals.forEach(function (q, j) {
      var d = $('goal' + j), left = q.t === 'score' ? Math.max(0, q.n - shownScore) : Math.max(0, q.n - shownGot[j]);
      d.querySelector('b').textContent = q.t === 'score' ? (left ? fmt(q.n) : '\u2713') : left ? left : '\u2713';
      d.classList.toggle('done', !left);
      d.setAttribute('aria-label', (q.t === 'score' ? 'Score ' + fmt(q.n) : goalWords(q)) + (left ? ', ' + (q.t === 'score' ? fmt(left) + ' to go' : left + ' left') : ', done'));
    });
    $('score').textContent = fmt(shownScore);
  }
  // The stars still in reach under the moves: 3 while the moves left are at the 3-star mark or more, then 2, then 1.
  var starCap = 3;
  // v1.184.0: moves an item added do not count (E.starLeft), so the stars never jump up when one is used.
  function capOf(m) { var l = E.starLeft(S, m); return S.over === 'won' ? S.stars : l >= S.ml[1] ? 3 : l >= S.ml[0] ? 2 : 1; }
  function starsHud(m) {
    var cap = capOf(m), el = $('mst'), add = S.bought || 0;   // with an item used, the marks in real moves are the marks + added
    el.innerHTML = '\u2605\u2605\u2605'.slice(0, cap) + '<span class="off">' + '\u2605\u2605\u2605'.slice(cap) + '</span>';
    $('moves').parentNode.setAttribute('aria-label', m + ' moves left. ' + (cap === 3 ? '3 stars if you finish with ' + (S.ml[1] + add) + ' left' : cap === 2 ? '2 stars if you finish with ' + (S.ml[0] + add) + ' left' : '1 star'));
    $('stline').textContent = cap === 3 ? '\u2605\u2605\u2605 at ' + (S.ml[1] + add) + ' left' : cap === 2 ? '\u2605\u2605 at ' + (S.ml[0] + add) + ' left' : '';
    if (cap < starCap && !S.over) { tag(cap === 2 ? '3 stars gone' : '2 stars gone'); el.classList.remove('drop'); void el.offsetWidth; if (!calm()) el.classList.add('drop'); }
    starCap = cap;
  }

  function goalsMetShown() { return S.goals.every(function (q, j) { return q.t === 'score' ? shownScore >= q.n : shownGot[j] >= q.n; }); }
  function countShown(ev) {
    if (ev.type === 'clear') {
      shownScore += ev.gain;
      S.goals.forEach(function (q, j) {
        if (q.t === 'felt') shownGot[j] += ev.felt.length; else if (q.t === 'lint') shownGot[j] += ev.lint.length;
        else if (q.t === 'knot') shownGot[j] += ev.knots.length; else if (q.t === 'collect') shownGot[j] += ev.kinds[q.k];
        else if (q.t === 'mold') shownGot[j] += ev.mold.length; else if (q.t === 'bobbin') shownGot[j] += ev.bob;
        else if (q.t === 'make') shownGot[j] += ev.made.filter(function (m) { return E.makeKind(m.v) === q.sp; }).length;
      });
    } else if (ev.type === 'exit') S.goals.forEach(function (q, j) { if (q.t === 'thimble') shownGot[j] += ev.cells.length; });
    S.goals.forEach(function (q, j) { shownGot[j] += TU.count(S, ev, q); });
  }
  function say(t) { sayEl.textContent = t; }
  function tag(t) { if (!t) return; tagEl.textContent = t; tagEl.className = 'on'; clearTimeout(tag.t); tag.t = setTimeout(function () { tagEl.className = ''; }, 900); }

  // ---- layout ----
  function layout() {
    if (vPlay.hidden) return;
    var land = innerWidth > innerHeight && innerHeight <= 500, avW, avH;
    var top = boardEl.getBoundingClientRect().top + window.scrollY;
    if (land) { avW = innerWidth - 300 - 40; avH = innerHeight - top - 12; }
    else { avW = Math.min(innerWidth, 560) - 20; avH = innerHeight - top - (innerHeight < 640 ? 50 : 72); }
    var pad = TU.pad(S);   // a level with threads: a frame of half a square round the board for the pins and forms
    cell = Math.max(28, Math.min(56, Math.floor(Math.min((avW - 8) / (N + 2 * pad), (avH - 14) / (N + 2 * pad)))));
    ox = oy = 4 + Math.round(pad * cell); W = cell * N + 2 * ox; H = cell * N + 2 * oy + 8;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    boardEl.style.width = W + 'px'; boardEl.style.height = H + 'px';
    gridEl.style.width = W + 'px'; gridEl.style.height = H + 'px';
    Array.prototype.forEach.call(gridEl.querySelectorAll('.cell'), function (el) {
      var i = +el.dataset.i, r = Math.floor(i / N), c = i % N;
      el.style.left = (ox + c * cell) + 'px'; el.style.top = (oy + r * cell) + 'px'; el.style.width = cell + 'px'; el.style.height = cell + 'px';
    });
    clipPath = new Path2D();
    for (var i = 0; i < N * N; i++) if (S.mask[i]) clipPath.rect(ox + (i % N) * cell - 0.5, oy + Math.floor(i / N) * cell - 0.5, cell + 1, cell + 1);
    draw();
  }
  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { deco(); if (!vPlay.hidden) layout(); else if (!vMap.hidden) buildMap(); }, 80); });

  // ---- the grid over the canvas (touch, mouse, keys, screen readers) ----
  function buildGrid() {
    gridEl.innerHTML = '';
    for (var r = 0; r < N; r++) {
      var row = document.createElement('div'); row.setAttribute('role', 'row');
      for (var c = 0; c < N; c++) {
        var i = r * N + c, el = document.createElement('div');
        el.className = 'cell'; el.dataset.i = i; el.setAttribute('role', 'gridcell'); el.tabIndex = -1;
        row.appendChild(el);
      }
      gridEl.appendChild(row);
    }
    labelAll();
  }
  function cellText(i) {
    var r = Math.floor(i / N) + 1, c = i % N + 1, head = 'Row ' + r + ', column ' + c + ': ';
    if (!S.mask[i]) return head + 'no square';
    var v = S.p[i], bits = [];
    if (S.lint[i] && S.mold[i]) bits.push('mildew');
    else if (S.lint[i]) bits.push((S.lint[i] > 1 ? '2-layer ' : '') + 'lint');
    else if (v >= 0) bits.push(E.pieceName(v));
    else bits.push('empty');
    if (S.felt[i]) bits.push('on ' + (S.felt[i] > 1 ? '2-layer ' : '') + 'felt');
    if (E.exits(S).indexOf(i) >= 0 && S.goals.some(function (q) { return q.t === 'thimble'; })) bits.push('exit below');
    S.eyes.forEach(function (e, k) { if (e[0] === i) bits.push('needle eye ' + (k + 1) + ' below'); if (e[1] === i) bits.push('needle eye ' + (k + 1) + ' above'); });
    TU.cell(S, i, bits);
    return head + bits.join(', ');
  }
  function labelAll() {
    Array.prototype.forEach.call(gridEl.querySelectorAll('.cell'), function (el) {
      var i = +el.dataset.i;
      el.setAttribute('aria-label', cellText(i));
      el.setAttribute('aria-selected', String(i === sel));
      if (!S.mask[i]) el.setAttribute('aria-disabled', 'true'); else el.removeAttribute('aria-disabled');
    });
  }
  function setFocus(i, move) {
    var els = gridEl.querySelectorAll('.cell');
    Array.prototype.forEach.call(els, function (el) { el.tabIndex = +el.dataset.i === i ? 0 : -1; });
    focusI = i;
    if (move) els[i].focus({ preventScroll: true });
  }
  function stepDir(i, key) {
    var r = Math.floor(i / N), c = i % N, dr = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0, dc = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
    r += dr; c += dc;
    return r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1;
  }
  gridEl.addEventListener('keydown', function (e) {
    if (!S || e.ctrlKey || e.metaKey || e.altKey) return;
    var i = focusI, k = e.key;
    if (/^Arrow/.test(k)) {
      e.preventDefault(); poke();
      var j = stepDir(i, k); if (j < 0) return;
      if (sel >= 0) { var a = sel; sel = -1; trySwap(a, j); return; }
      // skip holes when moving the focus
      while (j >= 0 && !S.mask[j]) j = stepDir(j, k);
      if (j >= 0) setFocus(j, true);
    } else if (k === ' ' || k === 'Enter') {
      e.preventDefault(); poke();
      if (busy || S.over) return;
      if (sel === i) { sel = -1; say('Dropped.'); }
      else if (S.mask[i] && S.p[i] >= 0 && !E.knotted(S.p[i])) { sel = i; say('Picked ' + E.pieceName(S.p[i]) + '. An arrow swaps it, Esc drops it.'); }
      else say(S.mask[i] && E.knotted(S.p[i]) ? 'A knot cannot be swapped.' : 'Nothing to pick here.');
      labelAll(); draw();
    } else if (k === 'Escape') {
      if (sel >= 0) { e.preventDefault(); sel = -1; say('Dropped.'); labelAll(); draw(); }
    } else if (k === 'h' || k === 'H') { e.preventDefault(); sayHint(); }
  });
  document.addEventListener('keydown', function (e) {
    if (vPlay.hidden || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); toMap(); }
    else if ((e.key === 'h' || e.key === 'H') && document.activeElement && !gridEl.contains(document.activeElement)) sayHint();
  });
  gridEl.addEventListener('focusin', function (e) { var c = e.target.closest('.cell'); if (c) { focusI = +c.dataset.i; setFocus(focusI, false); } });

  // pointer: a swipe from a button toward a neighbour, or tap one then the other
  var down = null;
  function cellAt(x, y) {
    var b = cv.getBoundingClientRect(), c = Math.floor((x - b.left - ox) / cell), r = Math.floor((y - b.top - oy) / cell);
    return r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1;
  }
  gridEl.addEventListener('pointerdown', function (e) {
    if (!S || e.button) return;
    var i = cellAt(e.clientX, e.clientY); poke();
    if (i < 0 || !S.mask[i]) return;
    down = { i: i, x: e.clientX, y: e.clientY, id: e.pointerId, done: false };
    try { gridEl.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
  });
  gridEl.addEventListener('pointermove', function (e) {
    if (!down || down.done || e.pointerId !== down.id) return;
    var dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < cell * 0.4) return;
    down.done = true;
    var key = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : (dy > 0 ? 'ArrowDown' : 'ArrowUp');
    var j = stepDir(down.i, key);
    sel = -1;
    if (j >= 0) trySwap(down.i, j);
  });
  gridEl.addEventListener('pointerup', function (e) {
    if (!down || e.pointerId !== down.id) return;
    var d = down; down = null;
    if (d.done || busy || S.over) return;
    var i = d.i;
    if (sel === i) sel = -1;
    else if (sel >= 0 && E.adjacent(sel, i)) { var a = sel; sel = -1; trySwap(a, i); return; }
    else if (S.p[i] >= 0 && !E.knotted(S.p[i])) sel = i;
    else { sel = -1; if (E.knotted(S.p[i])) say('A knot cannot be swapped.'); }
    setFocus(i, false); labelAll(); draw();
  });
  gridEl.addEventListener('pointercancel', function () { down = null; });

  // ---- a move ----
  function trySwap(a, b) {
    if (busy || !S || S.over) return;
    stopHint();
    if (!S.mask[a] || !S.mask[b]) { labelAll(); draw(); return; }
    var x = S.p[a], y = S.p[b];
    if (x < 0 || y < 0 || E.knotted(x) || E.knotted(y)) { say(E.knotted(x) || E.knotted(y) ? 'A knot cannot be swapped.' : 'Nothing to swap there.'); labelAll(); draw(); armHint(); return; }
    var o = E.move(S, a, b);
    if (!o.ok) { say(TU.why(S, a, b) || 'No line there. The swap slides back; no move spent.'); play(o.steps, null); return; }
    save();
    if (S.over && !IT.holdLoss()) recordEnd();   // a loss an item can undo is counted when the panel is left (items-ui.js)
    play(o.steps, summary(o.steps));
    setFocus(b, gridEl.contains(document.activeElement));   // the picked button moved there; the focus goes with it
  }
  function summary(steps) {
    var first = null, chain = 1, fired = 0, made = [], shuffled = false, words = [];
    steps.forEach(function (s) {
      if (s.type === 'clear') { if (!first) first = s; chain = Math.max(chain, s.step); fired += s.fired.length; s.made.forEach(function (m) { made.push(m.v); }); }
      if (s.type === 'shuffle') shuffled = true;
    });
    if (first && first.combo) words.push(comboWords(first));
    else if (first && first.swiped != null && !first.groups.length) words.push(first.fired.length && first.fired[0].sp === E.SNAP ? 'The Snap fired.' : 'The Zip fired.');
    else if (first && first.groups && first.groups.length) {
      var gr = first.groups[0];
      words.push('Matched ' + gr.cells.length + ' ' + KIND[gr.k].toLowerCase() + (first.groups.length > 1 ? ' and more' : '') + '.');
    }
    made.forEach(function (v) { var sp = E.spec(v); words.push(sp === 4 ? 'A Spool!' : sp === E.SNAP ? 'A Snap!' : 'A Zip!'); });
    if (chain > 1) words.push('Chain \u00d7' + chain + '.');
    words = words.concat(TU.summary(steps));
    if (S.over === 'won') words.push('Goal met with ' + S.left + (S.left === 1 ? ' move' : ' moves') + ' left: ' + S.stars + (S.stars === 1 ? ' star.' : ' stars.') + (S.bought ? ' Stars count ' + E.starLeft(S) + ' of them: added moves do not count.' : '') + (S.finish ? ' ' + S.finish + ' moves left became Zips.' : ''));
    else if (S.over === 'lost') words.push(S.why === 'bobbin' ? 'A bobbin ran out.' : 'Out of moves.');
    else {
      if (steps.some(function (s) { return s.type === 'grow'; })) words.push('The mildew grew.');
      var low = E.bobs(S).filter(function (i) { return E.bobN(S.p[i]) <= 3; });
      if (low.length) words.push('A bobbin has ' + Math.min.apply(null, low.map(function (i) { return E.bobN(S.p[i]); })) + ' left!');
      S.goals.forEach(function (q) { var l = E.goalLeft(S, q); if (q.t !== 'score') words.push(l ? leftWords(q, l) + ' left.' : goalWords(q) + ': done.'); });
      words.push(S.moves + (S.moves === 1 ? ' move' : ' moves') + ' left.');
    }
    if (shuffled) words.push('No swaps were left: the board shuffled.');
    return words.join(' ');
  }
  function comboWords(s) {
    return { 'spool+spool': 'Spool + Spool: the whole board!', 'spool+zip': 'Spool + Zip: every ' + (KIND[s.k] || '').toLowerCase() + ' became a Zip!', 'spool+snap': 'Spool + Snap: every ' + (KIND[s.k] || '').toLowerCase() + ' became a Snap!',
      spool: 'Spool: every ' + (KIND[s.k] || '').toLowerCase() + ' button went.', 'zip+zip': 'Zip + Zip: a cross!', 'zip+snap': 'Zip + Snap: 3 rows and 3 columns!', 'snap+snap': 'Snap + Snap: the 5 \u00d7 5!' }[s.combo] || '';
  }

  // ---- playing the steps ----
  function play(steps, words) {
    busy = true; queue = steps.slice(); queue.words = words;
    if (calm()) {
      while (queue.length) { var s = queue.shift(); enter(s); land(s); }
      cur = null; done(words); return;
    }
    next();
  }
  function next() {
    cur = queue.shift();
    if (!cur) { var w = queue.words; cur = null; done(w); return; }
    enter(cur); build(cur); t0 = performance.now();
    loop();
  }
  // words and tags when a step starts
  function enter(s) {
    if (s.type === 'clear') {
      if (s.step >= 2) tag('Chain \u00d7' + s.step);
      if (s.combo) tag(s.combo === 'spool' ? 'Spool!' : 'Combo!');
      else if (s.fired.some(function (f) { return f.sp === 1 || f.sp === 2; })) tag('Zip!');
      else if (s.fired.some(function (f) { return f.sp === 3; })) tag('Snap!');
      if (s.made.length && s.step < 2 && !s.combo) tag(E.spec(s.made[0].v) === 4 ? 'Spool made' : E.spec(s.made[0].v) === E.SNAP ? 'Snap made' : 'Zip made');
    } else if (s.type === 'shuffle') tag('Shuffle');
    else if (s.type === 'grow') tag('Mildew grew');
    else if (s.type === 'tick' && s.zero.length) tag('Bobbin out!');
    else if (s.type === 'finish') tag('Sewing finish');
    else if (TU.tag(s)) tag(TU.tag(s));
  }
  // the board after a step
  function land(s) {
    if (s.board) view = TU.view({ p: s.board.p.slice(), felt: s.board.felt.slice(), lint: s.board.lint.slice(), mold: s.board.mold.slice() }, s.board);
    countShown(s);
    if (s.type === 'swap' || s.type === 'finish') $('moves').textContent = s.type === 'finish' ? s.left : +$('moves').textContent - 1;
    hudShown();
  }
  function hudShown() {
    var m = +$('moves').textContent; hud(); $('moves').textContent = m; starsHud(m);
  }
  function done(words) {
    busy = false; cur = null;
    view = TU.view({ p: S.p.slice(), felt: S.felt.slice(), lint: S.lint.slice(), mold: S.mold.slice() }, { dye: S.dye, thr: TU.fronts(S) });
    shownScore = S.score; shownGot = S.goals.map(function (q) { return q.got; });
    hud(); starsHud(S.moves); labelAll(); draw();
    if (words) say(words);
    if (S.over) setTimeout(endPanel, calm() ? 0 : 350);
    else armHint();
  }
  function finishAnim() {
    if (!busy) return;
    while (cur || queue.length) { if (cur) land(cur); cur = queue.shift() || null; if (cur) enter(cur); }
    cancelAnimationFrame(raf); raf = 0; busy = false; fxs = [];
  }

  // sprites: { v, keys: [{ t, r, c, s, a, v, e }] }, cover: squares not drawn from the board under them
  var spr = [], cover = {}, dur = 0, shake = 0, swapFelt = 0;
  function key(t, r, c, o) { var k = { t: t, r: r, c: c, s: 1, a: 1 }; for (var x in o) k[x] = o[x]; return k; }
  function build(s) {
    spr = []; cover = {}; dur = 0.3; shake = 0; swapFelt = 1e9;
    var rcA, rcB;
    if (s.type === 'swap' || s.type === 'back') {
      rcA = E.rc(s.a); rcB = E.rc(s.b);
      var va = view.p[s.a], vb = view.p[s.b];
      cover[s.a] = cover[s.b] = 1;
      if (s.type === 'swap') {
        spr.push({ v: va, keys: [key(0, rcA[0], rcA[1]), key(0.36, rcB[0], rcB[1], { e: 'swap' })], lift: 1 });
        spr.push({ v: vb, keys: [key(0, rcB[0], rcB[1]), key(0.36, rcA[0], rcA[1], { e: 'swap' })] });
        dur = 0.36;
      } else {
        spr.push({ v: va, keys: [key(0, rcA[0], rcA[1]), key(0.2, rcB[0], rcB[1], { e: 'swap' }), key(0.42, rcA[0], rcA[1], { e: 'swap' })], lift: 1 });
        spr.push({ v: vb, keys: [key(0, rcB[0], rcB[1]), key(0.2, rcA[0], rcA[1], { e: 'swap' }), key(0.42, rcB[0], rcB[1], { e: 'swap' })] });
        dur = 0.42;
      }
    } else if (s.type === 'clear') {
      var fired = s.fired.map(function (f) { return E.rc(f.i); }), inMatch = {}, spots = {};
      (s.groups || []).forEach(function (gr) { gr.cells.forEach(function (i) { inMatch[i] = gr; }); if (gr.make) spots[gr.spot] = gr; });
      var delay = function (i) {
        if (inMatch[i] || !fired.length) return 0;
        var p = E.rc(i), d = 9;
        fired.forEach(function (f) { d = Math.min(d, Math.max(Math.abs(f[0] - p[0]), Math.abs(f[1] - p[1]))); });
        return 0.08 + d * 0.045;
      };
      s.cleared.forEach(function (i) {
        var p = E.rc(i), v = view.p[i], gr = inMatch[i], t = delay(i);
        cover[i] = 1;
        if (v < 0) return;
        if (gr && gr.make && !spots[i]) { var sp = E.rc(gr.spot); spr.push({ v: v, keys: [key(0, p[0], p[1]), key(0.2, sp[0], sp[1], { s: 0.7, a: 0.2, e: 'swap' }), key(0.24, sp[0], sp[1], { s: 0.6, a: 0 })] }); }
        else { spr.push({ v: v, keys: [key(t, p[0], p[1]), key(t + 0.1, p[0], p[1], { s: 1.18, e: 'out' }), key(t + 0.28, p[0], p[1], { s: 0.1, a: 0, e: 'in' })] }); fx('pop', t + 0.08, i, { k: E.kind(v), life: 0.4 }); }
        dur = Math.max(dur, t + 0.3);
      });
      s.made.forEach(function (m) {
        var p = E.rc(m.i); cover[m.i] = 1;
        spr.push({ v: view.p[m.i], keys: [key(0, p[0], p[1]), key(0.2, p[0], p[1], { v: m.v }), key(0.32, p[0], p[1], { s: 1.28, e: 'out', v: m.v }), key(0.5, p[0], p[1], { v: m.v, e: 'in' })] });
        fx('gleam', 0.22, m.i, { life: 0.5 });
        dur = Math.max(dur, 0.5);
      });
      s.knots.forEach(function (i) {
        var p = E.rc(i); if (cover[i]) return; cover[i] = 1;
        var cut = view.p[i] & E.KNOT2 ? view.p[i] & ~E.KNOT2 : view.p[i] & ~E.KNOT;
        spr.push({ v: view.p[i], keys: [key(0, p[0], p[1]), key(0.15, p[0], p[1], { v: cut }), key(0.2, p[0], p[1], { s: 1.1, v: cut, e: 'out' }), key(0.3, p[0], p[1], { v: cut, e: 'in' })] });
        fx('snip', 0.12, i, { life: 0.35 });
      });
      s.felt.forEach(function (i) { fx('puff', 0.12 + delay(i), i, { life: 0.45 }); });
      s.lint.forEach(function (i) { fx('fluff', 0.1 + delay(i), i, { life: 0.4 }); });
      swapFelt = 0.15;
      s.fired.forEach(function (f) {
        if (f.sp === 1 || f.sp === 2) fx('zip', 0, f.i, { v: f.sp === 2, life: 0.6 });
        else if (f.sp === 3) fx('ring', 0, f.i, { life: 0.45, n: 1.5 });
        else if (f.sp === 4) fx('ring', 0, f.i, { life: 0.6, n: 4 });
      });
      if (s.combo) fx('ring', 0, s.cleared[s.cleared.length - 1], { life: 0.6, n: s.combo === 'snap+snap' ? 2.5 : 4 });
      if (s.fired.length || s.combo) { shake = 2.5; dur = Math.max(dur, 0.6); }
    } else if (s.type === 'fall') {
      // a button's trip: straight drops (one eased fall, or smooth when more follows), a short diagonal slide, or a
      // needle eye (in at one, out at its twin). Returns how long it takes.
      var slid = false, trip = function (v, start, path) {
        var pts = start.concat(path.map(function (i) { return E.rc(i); })), t = 0, ks = [key(0, pts[0][0], pts[0][1])], j = 1;
        while (j < pts.length) {
          var a = pts[j - 1], b = pts[j], dr = b[0] - a[0], dc = b[1] - a[1];
          if (dc === 0 && dr === 1) {
            var e = j; while (e + 1 < pts.length && pts[e + 1][1] === b[1] && pts[e + 1][0] - pts[e][0] === 1) e++;
            var d = pts[e][0] - a[0]; t += 0.1 + 0.07 * Math.sqrt(d);
            ks.push(key(t, pts[e][0], pts[e][1], { e: e === pts.length - 1 ? 'fall' : 'in' })); j = e + 1; continue;
          }
          if (Math.abs(dc) === 1 && dr === 1) { slid = true; t += 0.14; ks.push(key(t, b[0], b[1], { e: 'swap' })); j++; continue; }
          ks.push(key(t + 0.06, a[0] + 0.4, a[1], { s: 0.3, a: 0, e: 'in' }), key(t + 0.07, b[0] - 0.4, b[1], { s: 0.3, a: 0 }));
          t += 0.15; ks.push(key(t, b[0], b[1], { e: 'out' })); j++;
        }
        spr.push({ v: v, keys: ks });
        return t;
      };
      s.moves.forEach(function (m) {
        cover[m[0]] = 1; cover[m[1]] = 1;
        var a = E.rc(m[0]), du = trip(view.p[m[0]], [[a[0], a[1]]], m[2] || [m[0], m[1]]);
        dur = Math.max(dur, du);
      });
      s.spawns.forEach(function (sp) {
        var b = E.rc(sp.i), p0 = E.rc((sp.path || [sp.i])[0]); cover[sp.i] = 1;
        if (sp.top) dur = Math.max(dur, trip(sp.v, [[p0[0] - sp.d, p0[1]]], sp.path || [sp.i]));
        else { spr.push({ v: sp.v, keys: [key(0, b[0], b[1], { s: 0.2, a: 0 }), key(0.25, b[0], b[1], { e: 'out' })] }); dur = Math.max(dur, 0.25); }
      });
      dur = Math.min(Math.max(dur, 0.15), slid ? 0.9 : 0.4);
    } else if (s.type === 'exit') {
      s.cells.forEach(function (i) { var p = E.rc(i); cover[i] = 1; spr.push({ v: E.THIMBLE, keys: [key(0, p[0], p[1]), key(0.3, p[0] + 0.7, p[1], { a: 0, e: 'in' })] }); fx('gleam', 0.05, i, { life: 0.4 }); });
      dur = 0.32;
    } else if (s.type === 'shuffle') {
      dur = 0.5;
    } else if (s.type === 'grow') {
      swapFelt = 0.2; fx('fluff', 0, s.i, { life: 0.4 }); dur = 0.35;
    } else if (s.type === 'tick') {
      s.cells.forEach(function (i) { fx('ring', 0, i, { life: 0.3, n: 0.3 }); });
      dur = s.zero.length ? 0.6 : 0.2; if (s.zero.length) shake = 2.5;
    } else if (s.type === 'finish') {
      var p2 = E.rc(s.i); cover[s.i] = 1;
      spr.push({ v: s.v, keys: [key(0, p2[0], p2[1], { s: 0.6 }), key(0.16, p2[0], p2[1], { s: 1.28, e: 'out' }), key(0.3, p2[0], p2[1], { e: 'in' })] });
      fx('gleam', 0, s.i, { life: 0.4 });
      dur = 0.3;
    } else { dur = Math.max(0, TU.build(s, fx)); swapFelt = 0; }
  }
  function fx(type, t, i, o) { var f = { type: type, t: performance.now() / 1000 + t, i: i }; for (var x in o) f[x] = o[x]; fxs.push(f); }
  function loop() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    if (cur) {
      var T = (now - t0) / 1000;
      if (T >= dur) { land(cur); next(); if (!cur) { draw(); if (fxs.length) loop(); return; } T = 0; }
      draw(T);
    } else draw();
    fxs = fxs.filter(function (f) { return now / 1000 < f.t + f.life; });
    if ((cur || fxs.length || (hintPair && !calm())) && !document.hidden) loop();
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && (cur || fxs.length)) loop(); if (document.hidden) save(); });
  window.addEventListener('pagehide', save);

  // ---- drawing ----
  var EASE = { swap: function (p) { return p * p * (3 - 2 * p); }, out: function (p) { return 1 - (1 - p) * (1 - p); }, in: function (p) { return p * p; },
    fall: function (p) { return p < 0.82 ? Math.pow(p / 0.82, 2) : 1 - 0.07 * Math.sin((p - 0.82) / 0.18 * Math.PI); } };
  function pose(sp, T) {
    var ks = sp.keys, i;
    if (T < ks[0].t) return ks[0];
    for (i = ks.length - 1; i >= 0; i--) if (ks[i].t <= T) break;
    var a = ks[i], b = ks[i + 1];
    var v = a.v != null ? a.v : null;
    for (var j = i; j >= 0 && v == null; j--) if (ks[j].v != null) v = ks[j].v;
    if (!b) return { r: a.r, c: a.c, s: a.s, a: a.a, v: v };
    var p = (T - a.t) / Math.max(1e-6, b.t - a.t), e = (EASE[b.e] || EASE.swap)(p);
    var o = { r: a.r + (b.r - a.r) * e, c: a.c + (b.c - a.c) * e, s: a.s + (b.s - a.s) * e, a: a.a + (b.a - a.a) * e, v: v };
    if (sp.lift && b.e === 'swap' && (a.r !== b.r || a.c !== b.c)) o.s *= 1 + 0.12 * Math.sin(p * Math.PI);
    return o;
  }
  function piece(v, x, y, s, sc, al) {
    if (v < 0 || al <= 0.01) return;
    g.save(); g.globalAlpha = al; g.translate(x, y); g.scale(sc, sc);
    if (E.isNeedle(v)) TU.art.needle(g, 0, 0, s);
    else if (E.isThimble(v)) A.thimble(g, 0, 0, s);
    else if (E.isSpool(v)) A.spool(g, 0, 0, s);
    else {
      var sp = E.spec(v);
      A.button(g, E.kind(v), 0, 0, s, { sp: sp === 1 ? 'zh' : sp === 2 ? 'zv' : sp === 3 ? 'snap' : '' });
      if (E.bob(v)) A.bobbin(g, 0, 0, s, E.bobN(v));
      if (E.knotted(v)) { if (v & E.KNOT2) A.knot2(g, 0, 0, s); else A.knot(g, 0, 0, s); }
    }
    g.restore();
  }
  function draw(T) {
    if (!S || vPlay.hidden || !clipPath) return;
    var now = performance.now() / 1000, i, r, c, x, y;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (cur && shake && T < 0.2 && !calm()) { var k = 2.5 * (1 - T / 0.2); g.translate(Math.round(Math.sin(T * 90) * k), Math.round(Math.cos(T * 77) * k)); }
    A.cloth(g, rowsTxt, ox, oy, cell);
    var after = cur && cur.board && T >= swapFelt ? cur.board : view;
    for (i = 0; i < N * N; i++) if (S.mask[i] && after.felt[i]) A.felt(g, ox + (i % N) * cell + cell / 2, oy + Math.floor(i / N) * cell + cell / 2, cell, after.felt[i]);
    if (S.goals.some(function (q) { return q.t === 'thimble'; })) E.exits(S).forEach(function (j) { A.exit(g, ox + (j % N) * cell + cell / 2, oy + Math.floor(j / N) * cell + cell + 3, cell); });
    TU.under(g, S, after, ox, oy, cell);
    S.eyes.forEach(function (e, k) { A.eye(g, ox + (e[0] % N) * cell + cell / 2, oy + Math.floor(e[0] / N) * cell + cell / 2, cell, false, k); A.eye(g, ox + (e[1] % N) * cell + cell / 2, oy + Math.floor(e[1] / N) * cell + cell / 2, cell, true, k); });
    // the hint: two squares outlined in gold, a slow pulse (still with reduced motion)
    if (hintPair && !cur) {
      var pu = calm() ? 1 : 0.65 + 0.35 * Math.sin(now * 4);
      g.save(); g.strokeStyle = 'rgba(184,134,11,' + pu.toFixed(2) + ')'; g.lineWidth = 3;
      hintPair.forEach(function (j) { g.beginPath(); A.roundRect(g, ox + (j % N) * cell + 2, oy + Math.floor(j / N) * cell + 2, cell - 4, cell - 4, cell * 0.2); g.stroke(); });
      g.restore();
    }
    g.save(); g.clip(clipPath);
    var shuffling = cur && cur.type === 'shuffle';
    for (i = 0; i < N * N; i++) {
      if (!S.mask[i] || (cur && cover[i])) continue;
      r = Math.floor(i / N); c = i % N; x = ox + c * cell + cell / 2; y = oy + r * cell + cell / 2;
      if (shuffling) {
        var half = T < dur / 2, pp = half ? T / (dur / 2) : (T - dur / 2) / (dur / 2);
        piece(half ? view.p[i] : cur.board.p[i], x, y, cell, half ? 1 - 0.5 * pp : 0.5 + 0.5 * pp, half ? 1 - 0.7 * pp : 0.3 + 0.7 * pp);
      } else piece(view.p[i], x, y, cell, 1, 1);
    }
    if (cur) spr.forEach(function (sp) { var o = pose(sp, T); piece(o.v != null ? o.v : sp.v, ox + o.c * cell + cell / 2, oy + o.r * cell + cell / 2, cell, o.s, o.a); });
    g.restore();
    var lb = cur && cur.board && T >= swapFelt ? cur.board : view, lint = lb.lint, mold = lb.mold || [];
    for (i = 0; i < N * N; i++) if (S.mask[i] && lint[i]) { if (mold[i]) A.mold(g, ox + (i % N) * cell + cell / 2, oy + Math.floor(i / N) * cell + cell / 2, cell); else A.lint(g, ox + (i % N) * cell + cell / 2, oy + Math.floor(i / N) * cell + cell / 2, cell, lint[i]); }
    TU.over(g, S, lb, ox, oy, cell);
    if (sel >= 0 && !cur) {
      g.save(); g.strokeStyle = '#24548a'; g.lineWidth = 3; g.beginPath();
      A.roundRect(g, ox + (sel % N) * cell + 2, oy + Math.floor(sel / N) * cell + 2, cell - 4, cell - 4, cell * 0.2); g.stroke(); g.restore();
    }
    if (!calm()) fxs.forEach(function (f) { var p = (now - f.t) / f.life; if (p >= 0 && p <= 1) FXD[f.type](f, p); });
  }
  function ctr(i) { return [ox + (i % N) * cell + cell / 2, oy + Math.floor(i / N) * cell + cell / 2]; }
  var FXD = {
    pop: function (f, p) {
      if (f.k < 0) return; var q = ctr(f.i), K = A.KINDS[f.k];
      g.save(); g.globalAlpha = 1 - p; g.fillStyle = K.c; g.strokeStyle = K.rim; g.lineWidth = 1;
      for (var j = 0; j < 6; j++) { var a = j * 1.047 + f.i, d = cell * (0.2 + 0.45 * (1 - Math.pow(1 - p, 2))); g.beginPath(); g.arc(q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d, cell * 0.07 * (1 - p * 0.6), 0, 7); g.fill(); g.stroke(); }
      g.restore();
    },
    puff: function (f, p) { var q = ctr(f.i); g.save(); g.globalAlpha = (1 - p) * 0.9; g.strokeStyle = '#4f8c5d'; g.lineWidth = 2; g.setLineDash([4, 3]); g.beginPath(); g.arc(q[0], q[1], cell * (0.3 + 0.35 * p), 0, 7); g.stroke(); g.restore(); },
    fluff: function (f, p) { var q = ctr(f.i); g.save(); g.globalAlpha = (1 - p) * 0.8; g.fillStyle = '#a9a8a0'; for (var j = 0; j < 5; j++) { var a = j * 1.26 + 0.3, d = cell * (0.25 + 0.4 * p); g.beginPath(); g.arc(q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d - p * cell * 0.2, cell * 0.08, 0, 7); g.fill(); } g.restore(); },
    snip: function (f, p) { var q = ctr(f.i); g.save(); g.globalAlpha = 1 - p; g.strokeStyle = '#7a4b2a'; g.lineWidth = 2; g.lineCap = 'round'; [-1, 1].forEach(function (s) { g.beginPath(); g.moveTo(q[0] + s * cell * 0.2, q[1]); g.lineTo(q[0] + s * cell * (0.3 + 0.3 * p), q[1] + cell * 0.25 * p); g.stroke(); }); g.restore(); },
    gleam: function (f, p) {
      var q = ctr(f.i); g.save(); g.globalAlpha = Math.sin(p * Math.PI); g.strokeStyle = '#d9a21b'; g.lineWidth = 3; g.beginPath(); g.arc(q[0], q[1], cell * (0.45 + 0.25 * p), 0, 7); g.stroke();
      g.fillStyle = '#f0c060'; for (var j = 0; j < 4; j++) { var a = j * 1.571 + 0.785, d = cell * (0.5 + 0.3 * p); g.beginPath(); g.arc(q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d, 3, 0, 7); g.fill(); } g.restore();
    },
    ring: function (f, p) { var q = ctr(f.i); g.save(); g.globalAlpha = 1 - p; g.strokeStyle = '#d9a21b'; g.lineWidth = 4 * (1 - p) + 1; g.beginPath(); g.arc(q[0], q[1], cell * (0.4 + f.n * p), 0, 7); g.stroke(); g.restore(); },
    zip: function (f, p) {
      var q = ctr(f.i), reach = cell * N * Math.min(1, p * 1.6);
      g.save(); g.globalAlpha = p < 0.7 ? 1 : (1 - p) / 0.3; g.translate(q[0], q[1]); if (f.v) g.rotate(Math.PI / 2);
      var along = f.v ? q[1] - oy : q[0] - ox, lo = Math.max(-along, -reach), hi = Math.min(cell * N - along, reach);
      g.fillStyle = '#3a3a3a'; g.fillRect(lo, -cell * 0.09, hi - lo, cell * 0.18);
      g.fillStyle = '#e8e8e0'; for (var x = lo; x < hi; x += cell * 0.12) g.fillRect(x, -cell * 0.07 + ((Math.round(x / (cell * 0.12)) & 1) ? cell * 0.07 : 0), cell * 0.05, cell * 0.07);
      [lo, hi].forEach(function (x2) { g.fillStyle = '#c9c9c0'; g.strokeStyle = '#444'; g.lineWidth = 1.5; g.beginPath(); A.roundRect(g, x2 - cell * 0.08, -cell * 0.16, cell * 0.16, cell * 0.32, 3); g.fill(); g.stroke(); });
      g.restore();
    }
  };

  // ---- hint ----
  function poke() { stopHint(); if (!busy && S && !S.over) armHint(); }
  function armHint() { clearTimeout(hintTimer); if (!sv.hint || !S || S.over || vPlay.hidden) return; hintTimer = setTimeout(function () { if (busy || S.over || vPlay.hidden) return; hintPair = E.hint(S); draw(); loop(); }, 5000); }
  function stopHint() { clearTimeout(hintTimer); if (hintPair) { hintPair = null; draw(); } }
  function sayHint() {
    if (!S || S.over || busy) return;
    var h = E.hint(S); if (!h) return;
    var a = E.rc(h[0]), b = E.rc(h[1]), dir = h[1] - h[0] === 1 ? 'right' : 'down', cb = E.special(S.p[h[0]]) && E.special(S.p[h[1]]);
    say((cb ? 'A combo is ready! ' : '') + 'Hint: swap the ' + E.pieceName(S.p[h[0]]) + ' at row ' + (a[0] + 1) + ', column ' + (a[1] + 1) + ' ' + dir + ', with the ' + E.pieceName(S.p[h[1]]) + ' at row ' + (b[0] + 1) + ', column ' + (b[1] + 1) + '.');
    hintPair = h; draw(); loop();
  }

  // ---- the end ----
  function recordEnd() {
    var won = S.over === 'won', daily = S.id === 'daily';
    if (won) {
      var bag = daily ? sv.days : sv.best, k = daily ? S.day : S.id, was = bag[k];
      bag[k] = { st: Math.max(S.stars, was ? was.st : 0), sc: Math.max(S.score, was ? was.sc : 0), lf: Math.max(E.starLeft(S), was && was.lf ? was.lf : 0) };
    }
    save();
    if (window.Stats) Stats.record('pipswap', { result: won ? 'win' : 'loss', level: 'chain', score: S.chain, daily: daily && won,
      extra: won ? { stars: S.stars, daily: daily ? 1 : 0, zips: S.finish } : {} });
  }
  function endPanel() {
    if (!S || !S.over || vPlay.hidden) return;
    var won = S.over === 'won', daily = S.id === 'daily', last = S.id === E.LEVELS.length;
    $('ov-title').textContent = won ? (daily ? 'Daily done' : 'Level ' + S.id + ' done') : 'Out of moves';
    $('ov-stars').innerHTML = won ? '\u2605\u2605\u2605'.slice(0, S.stars) + '<span class="off">' + '\u2605\u2605\u2605'.slice(S.stars) + '</span>' : '';
    var use = won ? null : IT.panel();
    $('ov-text').innerHTML = won ? 'Goal met with <b>' + S.left + '</b> ' + (S.left === 1 ? 'move' : 'moves') + ' left: ' + S.stars + (S.stars === 1 ? ' star' : ' stars') + '. <b>' + fmt(S.score) + '</b> points.' + (S.bought ? ' Stars count ' + E.starLeft(S) + ': added moves do not count.' : '') :
      (S.why === 'bobbin' ? 'A bobbin ran out. ' : '') + S.goals.filter(function (q) { return E.goalLeft(S, q); }).map(function (q) { var l = E.goalLeft(S, q); return q.t === 'score' ? fmt(l) + ' points to go' : leftWords(q, l) + ' left'; }).join(', ') + (use ? '.' : '. Again is free.');
    var b = daily ? sv.days[S.day] : sv.best[S.id];
    $('ov-sm').textContent = won ? starTxt(S.ml) + '. Best score ' + fmt(b ? b.sc : S.score) + '.' : starTxt(S.ml) + '.' + (!use && !daily && S.why !== 'bobbin' ? ' Get +3 Moves in Pip Farm (Trade).' : '');
    if (won) IT.button.hidden = true;
    $('ov-next').hidden = !won || daily || last;
    $('ov-again').className = won || use ? 'btn' : 'btn primary';
    ov.classList.add('show');
    if (won && FX && !calm()) { FX.confetti(); FX.vibrate(30); }
    (use ? IT.button : $('ov-next').hidden ? $('ov-again') : $('ov-next')).focus({ preventScroll: true });
  }
  $('ov-map').addEventListener('click', function () { ov.classList.remove('show'); IT.settle(); S = null; toMap(); });
  $('ov-again').addEventListener('click', function () { ov.classList.remove('show'); IT.settle(); if (S.id === 'daily') { def = dailyDef(S.day); begin(E.start(def, def.seed + (sv.tries++ >>> 0) + 1)); } else { def = E.level(S.id); begin(E.start(def, newSeed())); } });
  $('ov-next').addEventListener('click', function () { ov.classList.remove('show'); startLevel(S.id + 1); });
  ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ov.classList.remove('show'); IT.settle(); S = null; toMap(); } });

  // ---- open ----
  if (FX && FX.bind) FX.bind();
  deco();
  buildMap(); showWorlds();
  IT.takeMail();
  // after js/app.js (loaded next) has set up OGBack, so a game that comes back gets its Back
  var go = function () { if (!S) { if (sv.cur) resume(sv.cur); else { show('map'); showWorlds(); } } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else setTimeout(go, 0);
  window.__pipswap = { state: function () { return S; }, busy: function () { return busy; }, hint: function () { return hintPair; }, cell: function () { return { cell: cell, ox: ox, oy: oy }; }, save: function () { return sv; } };
})();
