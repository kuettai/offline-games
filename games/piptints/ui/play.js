// Pip Tints: the page. The picker, the colouring screen (picture, numbers, Hint, Start over) and the done reveal.
// Save: og.piptints.v1 = { cur: picture id or null, name, p: { id: { o: fills in order, h: hints, ms, d: 1 when done } } },
// written after every fill. A picture in progress opens again on reload. ?p=<id> opens a picture (tests).
// Stats 'piptints': a finished picture is a win (best time per level, hints, new pictures done).
(function () {
  'use strict';
  var PT = window.PipTints, V = window.PipTintsView, PK = window.PipTintsPicker, PICS = window.PipTintsPics;
  var KEY = 'og.piptints.v1';
  function $(id) { return document.getElementById(id); }
  var pickEl = $('pick'), playEl = $('play'), cardsEl = $('cards'), palEl = $('pal'), msgEl = $('msg'), overlay = $('overlay');
  var LV = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var lays = {}, pic = null, lay = null, st = null, num = 0, since = 0, wipeT = 0, finished = false;

  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || typeof s.p !== 'object' || !s.p) s = { cur: null, p: {} };
    return s;
  }
  var save = load();
  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* storage full or blocked */ }
  }
  function byId(id) { for (var i = 0; i < PICS.length; i++) if (PICS[i].id === id) return PICS[i]; return null; }
  function layOf(p) { return lays[p.id] || (lays[p.id] = PT.layout(p, 1)); }
  function stateOf(p) {
    var l = layOf(p), sv = save.p[p.id], s = PT.decode(p, l, sv && { id: p.id, o: sv.o, h: sv.h, ms: sv.ms }) || PT.newGame(p, l);
    return { st: s, done: !!(sv && sv.d), started: s.order.length > 0 };
  }
  function keep() {
    if (!st) return;
    tick();
    var e = PT.encode(st), old = save.p[st.id];
    e.d = (old && old.d) || (PT.done(st) ? 1 : 0);
    save.p[st.id] = { o: e.o, h: e.h, ms: e.ms, d: e.d, wasDone: old && old.wasDone ? 1 : 0 };
    save.cur = PT.done(st) ? null : st.id;
    save.name = pic.name;
    write();
  }
  function tick() {
    if (since && st && !finished) { var t = Date.now(); st.ms += t - since; since = t; }
  }
  function say(t, kind) { msgEl.textContent = t; msgEl.className = 'msg' + (kind ? ' ' + kind : ''); }
  function mmss(ms) { var s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }

  // ---- the view ----
  var view = V.create($('stage'), $('pic'), {
    canPaint: function (r) { return r >= 0 && st && !finished && !st.filled[r] && PT.num(pic, r) === num; },
    onTap: function (r, x, y) {
      if (!st || finished || r < 0) return;
      var res = PT.fill(pic, st, r, num);
      if (res === 'fill') filled(r, x, y);
      else if (res === 'wrong') { view.flash(r); say('That spot is number ' + PT.num(pic, r) + '.', 'oops'); }
    },
    onPaint: function (r, x, y) { if (PT.fill(pic, st, r, num) === 'fill') filled(r, x, y); }
  });

  function filled(r, x, y) {
    view.fill(r, x, y);
    var left = PT.left(pic, st, num);
    swatch(num);
    $('pct').textContent = Math.floor(PT.progress(st) * 100) + '%';
    if (PT.done(st)) { keep(); finish(); return; }
    if (!left) {
      var done = num;
      choose(PT.nextNum(pic, st, num));
      say('All the ' + done + 's are done!', 'win');
      var b = palEl.querySelector('[data-n="' + done + '"]');
      if (b && window.FX && FX.pop) FX.pop(b);
    } else say(left + ' left of number ' + num + '.');
    keep();
  }

  // ---- palette ----
  function swatch(n) {
    var b = palEl.querySelector('[data-n="' + n + '"]'); if (!b) return;
    var tot = PT.total(pic, n), left = PT.left(pic, st, n);
    b.style.setProperty('--p', Math.round((tot - left) / (tot || 1) * 360) + 'deg');
    b.classList.toggle('ok', left === 0);
    b.setAttribute('aria-label', 'Number ' + n + (left ? ', ' + left + ' left' : ', done'));
  }
  function lum(hex) { var v = parseInt(hex.slice(1), 16); return (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255; }
  function buildPal() {
    while (palEl.firstChild) palEl.removeChild(palEl.firstChild);
    pic.colors.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sw' + (lum(c) > 0.62 ? ' lt' : ''); b.setAttribute('data-n', i + 1);
      b.style.setProperty('--c', c);
      b.innerHTML = '<span class="dot"><b>' + (i + 1) + '</b></span>';
      b.addEventListener('click', function () { choose(i + 1); var l = PT.left(pic, st, i + 1); say(l ? l + ' left of number ' + (i + 1) + '.' : 'Number ' + (i + 1) + ' is all done.'); });
      palEl.appendChild(b);
      swatch(i + 1);
    });
  }
  function choose(n) {
    num = n;
    Array.prototype.forEach.call(palEl.children, function (b) {
      var on = +b.getAttribute('data-n') === n;
      b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on && b.scrollIntoView) { var r = b.getBoundingClientRect(), pr = palEl.getBoundingClientRect(); if (r.left < pr.left || r.right > pr.right) palEl.scrollLeft += r.left - pr.left - pr.width / 2 + r.width / 2; }
    });
    view.sel(n, st.filled);
  }

  // ---- screens ----
  function showPick() {
    keep(); since = 0; st = null; pic = null;
    save.cur = null; write();
    playEl.hidden = true; pickEl.hidden = false;
    PK.draw(cardsEl, PICS, function (id) {
      var p = byId(id), o = stateOf(p);
      return { filled: o.done ? null : o.st.filled, pct: PT.progress(o.st), done: o.done, started: o.started };
    }, open);
    if (history.replaceState) history.replaceState(null, '', location.pathname);
  }
  function open(id) {
    var p = byId(id); if (!p) return;
    pic = p; lay = layOf(p);
    var o = stateOf(p);
    st = o.st; finished = false;
    if (o.done && PT.done(st)) finished = true;
    pickEl.hidden = true; playEl.hidden = false; overlay.classList.remove('show');
    $('pname').textContent = p.name;
    $('pinfo').textContent = LV[PT.level(p)] + ' \u00b7 ' + p.shapes.length + ' spots';
    $('pct').textContent = Math.floor(PT.progress(st) * 100) + '%';
    view.set(p, lay, st.filled);
    buildPal();
    choose(PT.nextNum(pic, st, pic.colors.length) || 1);
    if (finished) { $('pic').classList.add('done'); say('Done! Start over to colour it again.', 'win'); }
    else say(st.order.length ? 'Welcome back. Pick a number and fill its grey spots.' : 'Pick a number, then tap its grey spots.');
    since = Date.now();
    if (!finished) { save.cur = id; save.name = p.name; write(); }
    if (history.replaceState) history.replaceState(null, '', '?p=' + id);
  }
  function finish() {
    finished = true;
    var first = !(save.p[st.id] && save.p[st.id].wasDone);
    save.p[st.id].wasDone = 1; save.cur = null; write();
    if (window.Stats) Stats.record('piptints', { result: 'win', timeMs: st.ms, level: PT.level(pic), extra: { hints: st.hints, pictures: first ? 1 : 0 } });
    say('Done! Watch it come alive.', 'win');
    view.reveal(st.order, function () {
      if (window.FX && FX.confetti) FX.confetti(60);
      $('ov-text').textContent = pic.name + ' \u00b7 ' + pic.shapes.length + ' spots \u00b7 ' + mmss(st.ms) +
        (st.hints ? ' \u00b7 ' + st.hints + (st.hints === 1 ? ' hint' : ' hints') : '');
      overlay.classList.add('show');
      $('ov-next').focus();
    });
  }
  function nextId() {
    var i = PICS.indexOf(pic), j, p;
    for (j = 1; j <= PICS.length; j++) { p = PICS[(i + j) % PICS.length]; if (!(save.p[p.id] && save.p[p.id].d)) return p.id; }
    return PICS[(i + 1) % PICS.length].id;
  }

  // ---- buttons and keys ----
  $('back').addEventListener('click', showPick);
  $('zin').addEventListener('click', function () { view.zoomBy(1.6); });
  $('zout').addEventListener('click', function () { view.zoomBy(1 / 1.6); });
  $('zfit').addEventListener('click', function () { view.fit(); });
  $('hint').addEventListener('click', hint);
  function hint() {
    if (!st || finished) return;
    var r = PT.hint(pic, lay, st, num);
    if (r < 0) return;
    if (PT.num(pic, r) !== num) choose(PT.num(pic, r));
    st.hints++;
    view.focus(r);
    say('Here is a number ' + num + ' spot.');
    keep();
  }
  $('restart').addEventListener('click', function () {
    var b = $('restart');
    if (!wipeT) { b.textContent = 'Tap again to clear'; wipeT = setTimeout(function () { wipeT = 0; b.textContent = 'Start over'; }, 3000); return; }
    clearTimeout(wipeT); wipeT = 0; b.textContent = 'Start over';
    var was = save.p[pic.id];
    save.p[pic.id] = { o: [], h: 0, ms: 0, d: 0, wasDone: was && was.wasDone ? 1 : 0 };
    write();
    open(pic.id);
  });
  $('ov-next').addEventListener('click', function () { open(nextId()); });
  $('ov-pick').addEventListener('click', function () { overlay.classList.remove('show'); showPick(); });
  $('ov-see').addEventListener('click', function () { overlay.classList.remove('show'); say('Done! Start over to colour it again.', 'win'); });
  document.addEventListener('keydown', function (e) {
    if (playEl.hidden || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    var k = e.key;
    if (/^[1-9]$/.test(k) && +k <= pic.colors.length) choose(+k);
    else if (k === '+' || k === '=') view.zoomBy(1.6);
    else if (k === '-') view.zoomBy(1 / 1.6);
    else if (k === '0') view.fit();
    else if (k === 'h' || k === 'H') hint();
    else if (k === 'ArrowLeft') view.pan(-0.2, 0);
    else if (k === 'ArrowRight') view.pan(0.2, 0);
    else if (k === 'ArrowUp') view.pan(0, -0.2);
    else if (k === 'ArrowDown') view.pan(0, 0.2);
    else return;
    e.preventDefault();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { keep(); since = 0; } else if (st) since = Date.now();
  });
  document.addEventListener('og:exit', keep);
  window.addEventListener('pagehide', keep);

  // ---- start ----
  var q = /[?&]p=([a-z0-9-]+)/.exec(location.search), first = q && byId(q[1]) ? q[1] : (save.cur && byId(save.cur) ? save.cur : null);
  if (first) open(first); else showPick();
})();
