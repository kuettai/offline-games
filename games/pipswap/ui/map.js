// Pip Swap screens, part 2 of 5: the map. Worlds (a card a world in play order, a sideways carousel), then a
// world’s road of levels and a level card; Daily, Hints, How to play buttons.
(function (root) {
  'use strict';
  var ui = root.PipSwapUI;
  var E = ui.E, A = ui.A, TU = ui.TU, $ = ui.$, vMap = ui.vMap, sv = ui.sv, IT = ui.IT;
  function reduced() { return ui.reduced.apply(this, arguments); }
  function save() { return ui.save.apply(this, arguments); }
  function toast() { return ui.toast.apply(this, arguments); }
  function fmt() { return ui.fmt.apply(this, arguments); }
  function canvasIcon() { return ui.canvasIcon.apply(this, arguments); }
  function goalIcon() { return ui.goalIcon.apply(this, arguments); }
  function openHow() { return ui.openHow.apply(this, arguments); }
  function hideHow() { return ui.hideHow.apply(this, arguments); }
  function startLevel() { return ui.startLevel.apply(this, arguments); }
  function startDaily() { return ui.startDaily.apply(this, arguments); }
  function resume() { return ui.resume.apply(this, arguments); }
  function goalWords() { return ui.goalWords.apply(this, arguments); }
  function next() { return ui.next.apply(this, arguments); }
  // ---- map: Worlds (a card a world in play order, a sideways carousel), then a world's road and a level card ----
  ui.mapW = -1; ui.cardLv = 0;   // -1: the Worlds carousel; else the world whose road shows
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
    if (ui.mapW >= 0) buildRoad(ui.mapW);
    var cw = ui.mapW >= 0 ? ui.mapW : curWorld(), next = nextIn(cw) || Math.min(E.unlocked(sv), E.LEVELS.length), pb = $('play-next');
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
      el.type = 'button'; el.className = 'node' + (n === nx ? ' now' : '') + (n === ui.cardLv ? ' sel' : ''); el.dataset.lv = n;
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
    ui.cardLv = n;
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
    $('lcard').hidden = true; vMap.classList.remove('cardon'); var was = ui.cardLv; ui.cardLv = 0;
    var nb = $('worlds').querySelector('.node[data-lv="' + was + '"]');
    if (nb) { nb.classList.remove('sel'); if (focus) nb.focus({ preventScroll: true }); }
  }
  function showWorlds() {
    ui.mapW = -1; $('wpick').hidden = false; $('wmap').hidden = true; closeCard(false); vMap.classList.remove('inworld');
    if (window.OGBack && !vMap.hidden) OGBack.clear();
    var c = $('wcar').children[curWorld()]; if (c) $('wcar').scrollLeft = c.offsetLeft - ($('wcar').clientWidth - c.clientWidth) / 2;
    var pb = $('play-next'); if (!sv.cur) { var nx = nextIn(curWorld()) || Math.min(E.unlocked(sv), E.LEVELS.length); pb.textContent = 'Play level ' + nx; pb.dataset.lv = nx; }
  }
  function showWorld(wi, focus) {
    ui.mapW = wi; $('wpick').hidden = true; $('wmap').hidden = false; closeCard(false); vMap.classList.add('inworld');
    buildRoad(wi); window.scrollTo(0, 0);
    if (window.OGBack && !vMap.hidden) OGBack.set(showWorldsFocus);
    if (focus) { var nb = $('worlds').querySelector('.node.now') || $('worlds').querySelector('.node:not([disabled])'); if (nb) nb.focus({ preventScroll: true }); else $('wback').focus({ preventScroll: true }); }
    var nx = nextIn(wi), pb = $('play-next');
    if (!sv.cur && nx) { pb.textContent = 'Play level ' + nx; pb.dataset.lv = nx; }
  }
  function showWorldsFocus() { var w = ui.mapW; showWorlds(); var c = $('wcar').children[w >= 0 ? w : 0]; if (c) c.focus({ preventScroll: true }); }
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

  // shared with the other parts
  ui.starTxt = starTxt; ui.buildMap = buildMap; ui.showWorlds = showWorlds; ui.showWorld = showWorld;
  ui.showWorldsFocus = showWorldsFocus;
})(window);
