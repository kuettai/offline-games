// Pip Swap screens, part 2 of 5: the map. Worlds (a card a world in play order, a sideways carousel), then a
// world’s road of levels and a level card; Daily, Hints, How to play buttons. v1.198.0 (ps-tiers.js): the road rings
// each level by its tier (easy green, medium amber, hard red) and branches off level 15 to the two bosses.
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
  function starTxt(ml) { return '2 stars: ' + ml[0] + ' left, 3 stars: ' + ml[1] + ' left'; }
  function nextIn(wi) { return E.nextUp(sv, wi); }
  // the world to start on: the one with the next level to play (the last open world when all is won)
  function curWorld() { var n = E.nextUp(sv); if (n) return E.worldOf(n); for (var w = E.WORLDS.length - 1; w > 0; w--) if (E.worldOpen(sv, w)) return w; return 0; }
  function firstNext() { return E.nextUp(sv) || E.idAt(curWorld(), 1); }
  function lockWords(wi) { return 'Win level ' + E.label(E.idAt(wi - 1, 10)) + ' to open'; }
  function playWords(n) { return E.isBoss(n) ? 'Play ' + E.label(n) + ' \u00b7 World ' + (E.worldOf(n) + 1) : 'Play level ' + E.label(n); }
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
      var open = E.worldOpen(sv, wi), st = E.worldStars(sv, wi), max = w.ids.length * 3, c = document.createElement('section');
      var prev = E.WORLDS[wi - 1], lockTxt = prev ? lockWords(wi) : '', got = prev ? E.worldWon(sv, wi - 1, prev.ids.slice(0, 10)) : 0;
      c.className = 'wcard' + (open ? '' : ' locked'); c.dataset.w = wi; c.tabIndex = 0; c.setAttribute('role', 'button');
      c.setAttribute('aria-label', 'World ' + (wi + 1) + ', ' + w.name + '. ' + w.about + ' ' + (open ? st + ' of ' + max + ' stars, ' + E.worldWon(sv, wi, w.boss) + ' of 2 bosses beaten. Open its map.' : 'Locked. ' + lockTxt + ', ' + got + ' of its first 10 won.'));
      var art = document.createElement('canvas'); art.className = 'wart'; art.setAttribute('aria-hidden', 'true'); c.appendChild(art);
      c.insertAdjacentHTML('beforeend', '<div class="wb"><b class="wn">' + (wi + 1) + ' \u00b7 ' + w.name + '</b><small>' + w.about + '</small>' +
        (open ? '<span class="wsr">\u2605 ' + st + '/' + max + '</span><span class="pbar"><i style="width:' + (100 * st / max).toFixed(1) + '%"></i></span>'
          : '<span class="wsr lk">' + LOCK + ' ' + lockTxt + ' \u00b7 ' + got + '/10</span>') + '</div>');
      car.appendChild(c);
    });
    paintCards();
    if (ui.mapW >= 0) buildRoad(ui.mapW);
    var cw = ui.mapW >= 0 ? ui.mapW : curWorld(), next = nextIn(cw) || firstNext(), pb = $('play-next');
    pb.textContent = sv.cur ? (sv.cur.id === 'daily' ? 'Go on with the Daily' : 'Go on with ' + (E.isBoss(sv.cur.id) ? E.label(sv.cur.id) + ' \u00b7 World ' + (E.worldOf(sv.cur.id) + 1) : 'level ' + E.label(sv.cur.id))) : playWords(next);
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
    $('wm-st').textContent = '\u2605 ' + E.worldStars(sv, wi) + '/' + (w.ids.length * 3);
    $('wm-teach').innerHTML = 'New here: ' + w.teaches.join(', ') + '.<span class="tiers" aria-hidden="true"><i class="t-e">1-10 easy</i><i class="t-m">11-15 medium</i><i class="t-h">16-20 hard</i><i class="t-b">\u2605 2 bosses after 15</i></span>';
    var tr = document.createElement('div'); tr.className = 'track'; host.appendChild(tr);
    var cols = 4, rows = 5, rh = innerHeight < 640 || innerWidth > innerHeight ? 68 : 80, tw = Math.min(360, host.clientWidth || 360), pts = [], H = 32 + rows * rh + 46;
    tr.style.height = H + 'px';
    var TT = { easy: 't-e', medium: 't-m', hard: 't-h', boss: 't-b' };
    w.ids.forEach(function (n, j) {
      var boss = j >= 20, r = boss ? rows : Math.floor(j / cols), c = boss ? 0 : r % 2 ? cols - 1 - j % cols : j % cols;
      var x = boss ? tw * (j === 20 ? 0.34 : 0.7) : tw * (c + 0.5) / cols, y = boss ? 32 + rows * rh + 8 : 32 + r * rh;
      pts.push([x, y]);
      var lv = E.level(n), b = sv.best[n], lock = !E.levelOpen(sv, n), el = document.createElement('button'), lab = E.label(n);
      el.type = 'button'; el.className = 'node ' + TT[E.tierOf(n)] + (n === nx ? ' now' : '') + (n === ui.cardLv ? ' sel' : ''); el.dataset.lv = n;
      el.style.left = x + 'px'; el.style.top = y + 'px';
      if (lock) el.disabled = true;
      el.setAttribute('aria-label', (boss ? lab + ', World ' + (wi + 1) : 'Level ' + lab) + ', ' + E.tierOf(n) + ', ' + lv.name + (lock ? ', locked' + (boss ? ': win level ' + E.label(E.idAt(wi, 15)) + ' to open' : '') : b ? ', ' + b.st + (b.st === 1 ? ' star' : ' stars') : ', not won yet') + '. Goal: ' + goalsOf(lv) + '. ' + starTxt(lv.s) + '.' + (boss ? ' Same board every try.' : ''));
      if (boss) el.appendChild(canvasIcon(function (x2, s) { x2.fillStyle = '#4a2f5e'; x2.strokeStyle = '#e8b830'; x2.lineWidth = 3; x2.beginPath(); x2.arc(s / 2, s / 2, s * 0.44, 0, 7); x2.fill(); x2.stroke(); }, 64));
      else el.appendChild(canvasIcon(function (x2, s) { A.button(x2, (j + wi) % 5, s / 2, s / 2, s * 1.05, { plain: 1 }); }, 56));
      el.insertAdjacentHTML('beforeend', '<b aria-hidden="true">' + (lock ? '\uD83D\uDD12' : boss ? '\u2605<small>' + lab + '</small>' : lab) + '</b>');
      if (b) el.insertAdjacentHTML('beforeend', '<span class="st" aria-hidden="true">' + '\u2605\u2605\u2605'.slice(0, b.st) + '<span class="off">' + '\u2605\u2605\u2605'.slice(b.st) + '</span></span>');
      var gt = lv.goals.filter(function (q) { return q.t !== 'score' && q.t !== 'collect'; })[0];
      if (gt) { var gi = document.createElement('span'); gi.className = 'gi'; gi.setAttribute('aria-hidden', 'true'); gi.appendChild(canvasIcon(goalIcon(gt.t, gt.sp), 20)); el.appendChild(gi); }
      tr.appendChild(el);
    });
    var main = pts.slice(0, 20), p15 = pts[14], b1 = pts[20], b2 = pts[21];
    var d = 'M' + main.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L');
    // the boss branch: a dotted purple thread off level 15 to Boss 1, then Boss 2
    var bd = 'M' + p15[0].toFixed(1) + ' ' + p15[1].toFixed(1) + ' C ' + (p15[0] - 30).toFixed(1) + ' ' + (p15[1] + rh * 1.4).toFixed(1) + ' ' + (b1[0] - 50).toFixed(1) + ' ' + b1[1].toFixed(1) + ' ' + b1[0].toFixed(1) + ' ' + b1[1].toFixed(1) + ' L ' + b2[0].toFixed(1) + ' ' + b2[1].toFixed(1);
    tr.insertAdjacentHTML('afterbegin', '<svg class="tape" aria-hidden="true" viewBox="0 0 ' + tw + ' ' + H + '"><path d="' + d + '" fill="none" stroke="#e6c35a" stroke-width="16" stroke-linejoin="round" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#7a6a40" stroke-width="16" stroke-dasharray="1.2 8" stroke-linejoin="round" opacity=".6"/><path d="' + bd + '" fill="none" stroke="#8a4fb8" stroke-width="9" stroke-linecap="round" stroke-dasharray="2 9"/></svg>');
    tr.style.width = tw + 'px';
  }
  // a level's goals in words, with the totals the board gives (felt, lint, knots, mildew)
  function goalsOf(lv) { var st = E.start(lv, 1); return st.goals.map(goalWords).join(', '); }
  // The level card under the road: name, goals, moves, the star marks, best; Play.
  function levelCard(n) {
    var lv = E.level(n), b = sv.best[n], el = $('lcard'), boss = E.isBoss(n);
    ui.cardLv = n;
    el.classList.toggle('bc', boss);   // a boss card: plum and gold (tiers.css)
    el.innerHTML = '<h3>' + (boss ? '\u2605 ' + E.label(n) : 'Level ' + E.label(n)) + ' \u00b7 ' + lv.name + '</h3>' + (boss ? '<p>' + lv.tip.replace(/^Boss: /, '') + '</p><p class="same">Same board every try.</p>' : '<p class="tier">' + E.tierOf(n)[0].toUpperCase() + E.tierOf(n).slice(1) + (E.pos(n).p === 10 ? ': win it to open World ' + (E.worldOf(n) + 2) : '') + '</p>') + '<p>Goal: ' + goalsOf(lv) + '. ' + lv.m + ' moves.</p>' +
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
    var pb = $('play-next'); if (!sv.cur) { var nx = nextIn(curWorld()) || firstNext(); pb.textContent = playWords(nx); pb.dataset.lv = nx; }
  }
  function showWorld(wi, focus) {
    ui.mapW = wi; $('wpick').hidden = true; $('wmap').hidden = false; closeCard(false); vMap.classList.add('inworld');
    buildRoad(wi); window.scrollTo(0, 0);
    if (window.OGBack && !vMap.hidden) OGBack.set(showWorldsFocus);
    if (focus) { var nb = $('worlds').querySelector('.node.now') || $('worlds').querySelector('.node:not([disabled])'); if (nb) nb.focus({ preventScroll: true }); else $('wback').focus({ preventScroll: true }); }
    var nx = nextIn(wi), pb = $('play-next');
    if (!sv.cur && nx) { pb.textContent = playWords(nx); pb.dataset.lv = nx; }
  }
  function showWorldsFocus() { var w = ui.mapW; showWorlds(); var c = $('wcar').children[w >= 0 ? w : 0]; if (c) c.focus({ preventScroll: true }); }
  function tapCard(c) {
    var wi = +c.dataset.w;
    if (c.classList.contains('locked')) {
      c.classList.remove('shake'); void c.offsetWidth; if (!reduced()) c.classList.add('shake');
      toast('Win level ' + E.label(E.idAt(wi - 1, 10)) + ' in World ' + wi + ' to open World ' + (wi + 1) + '.'); return;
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
