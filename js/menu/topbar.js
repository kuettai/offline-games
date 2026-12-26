// Home menu, part 8 (v1.202.0): the slim top bar. Search and the menu (☰); v1.211.0 Home at the left.
// Home goes to My games from any view (draw.js routes it, as the menu's My games); on My games it closes the
// search and goes back to the top. It reads as "you are here" there (aria-current).
// Search: on My games it opens a box under the bar with the cursor in it (the / key too); typing lists the
// games that match (the same search as Categories). Esc, the x, or a tap outside an empty box closes it.
// On Categories it puts the cursor in that page's own search. The menu is a small modal sheet: My games,
// Categories (with the "N new" mark, also shown on ☰), What's new, Stats, Configuration and About (the footer).
// v1.204.0 Configuration opens its own modal sheet (#cfg-sheet): Effects, Vibrate, Auto / Light / Dark.
// The links keep their ids (tab-mine, tab-cats) so draw.js still routes them: #categories, and Back.
// The name comes from js/title.js (TITLE): the hidden h1, the tab title and About.
(function (root) {
  'use strict';
  var priv = root.MenuParts, doc = root.document;
  if (!priv || !doc || !doc.getElementById('menu-open')) return;
  var search = priv.search, isNew = priv.isNew, GAMES = priv.GAMES, markSeen = priv.markSeen;
  var $ = function (id) { return doc.getElementById(id); };
  var MAX = 8;

  // The name, from one place.
  var T = root.TITLE;
  if (T && T.name) {
    $('app-title').textContent = T.name;
    var an = $('about-name');
    if (an) an.textContent = T.name;
    if (doc.title !== T.name) doc.title = T.name;
  }

  function cats() { return root.location.hash === '#categories'; }
  function statsView() { return /^#stats(-|$)/.test(root.location.hash); }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // ---- search on My games ----
  var box = $('home-q'), inp = $('hq-in'), res = $('hq-res'), qb = $('q-open');
  function open() {
    if (cats()) { var q = $('cv-q'); if (q) { root.scrollTo(0, 0); q.focus(); } return; }
    if (statsView()) go('');   // the search box is on My games
    box.hidden = false;
    qb.setAttribute('aria-expanded', 'true');
    inp.focus();
  }
  function shut(focusBack) {
    inp.value = '';
    draw();
    box.hidden = true;
    qb.setAttribute('aria-expanded', 'false');
    if (focusBack) qb.focus();
  }
  function draw() {
    var q = inp.value.trim();
    res.textContent = '';
    res.hidden = !q;
    if (!q) return;
    var found = search(q);
    if (!found.length) { res.appendChild(el('li', 'hq-none', 'No game matches \u201c' + q + '\u201d.')); return; }
    found.slice(0, MAX).forEach(function (g) {
      var li = el('li'), a = el('a', 'hq-row');
      a.href = g.url;
      a.setAttribute('data-game', g.id);
      a.insertAdjacentHTML('beforeend', g.icon);
      var t = el('span', 'hq-t');
      t.appendChild(el('b', null, g.name));
      t.appendChild(el('span', 'hq-sub', g.sub));
      a.appendChild(t);
      a.addEventListener('click', function () { if (markSeen) markSeen(g.id); });
      li.appendChild(a);
      res.appendChild(li);
    });
    if (found.length > MAX) {
      var li = el('li'), more = el('a', 'hq-more', 'All ' + found.length + ' in Categories');
      more.href = '#categories';
      more.addEventListener('click', function (e) {
        e.preventDefault();
        var text = inp.value;
        shut(false);
        go('#categories');
        var cq = $('cv-q');
        if (cq) { cq.value = text; cq.dispatchEvent(new Event('input')); cq.focus(); }
      });
      li.appendChild(more);
      res.appendChild(li);
    }
  }
  qb.addEventListener('click', function () { if (!cats() && !box.hidden) shut(true); else open(); });
  inp.addEventListener('input', draw);
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); shut(true); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      var rows = res.querySelectorAll('a.hq-row');
      if (rows.length === 1) rows[0].click();
    }
  });
  $('hq-clear').addEventListener('click', function () { shut(true); });
  // A tap outside an empty box closes it; with words in it, it stays (the results are under it).
  doc.addEventListener('pointerdown', function (e) {
    if (box.hidden || inp.value.trim()) return;
    if (box.contains(e.target) || qb.contains(e.target)) return;
    shut(false);
  });
  doc.addEventListener('keydown', function (e) {
    var a = doc.activeElement;
    if (e.key !== '/' || cats() || e.ctrlKey || e.metaKey || e.altKey || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) return;
    if ($('menu-sheet').open || $('cfg-sheet').open || ($('g-sheet') && $('g-sheet').open)) return;
    e.preventDefault();
    open();
  });

  // ---- Home ----
  $('home-btn').addEventListener('click', function () {
    if (!box.hidden) shut(false);
    root.scrollTo(0, 0);
  });

  // ---- the menu sheet ----
  var sheet = $('menu-sheet'), mb = $('menu-open');
  // Routing as draw.js does it: the address, then a popstate so its showView runs.
  function go(hash) {
    try { root.history.pushState(null, '', hash || root.location.pathname + root.location.search); } catch (err) { root.location.hash = hash ? hash.slice(1) : ''; return; }
    root.dispatchEvent(new PopStateEvent('popstate'));
    root.scrollTo(0, 0);
  }
  function openMenu() {
    if (!box.hidden && !inp.value.trim()) shut(false);
    mark();
    if (sheet.showModal) sheet.showModal(); else sheet.setAttribute('open', '');
    mb.setAttribute('aria-expanded', 'true');
    var cur = sheet.querySelector('[aria-current="page"]') || sheet.querySelector('a');
    if (cur) cur.focus();
  }
  function closeMenu() { if (sheet.open) { if (sheet.close) sheet.close(); else { sheet.removeAttribute('open'); onClose(); } } }
  var keep = false;   // About moves the focus itself: the close does not send it back to ☰
  function onClose() { mb.setAttribute('aria-expanded', 'false'); if (!keep) mb.focus(); keep = false; }
  mb.addEventListener('click', openMenu);
  sheet.addEventListener('close', onClose);
  // A tap on the backdrop (the dialog box itself, outside its panel) closes it.
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeMenu(); });
  // My games and Categories are routed by draw.js (their own click handlers); then the sheet closes.
  ['tab-mine', 'tab-cats', 'm-news', 'm-stats'].forEach(function (id) { $(id).addEventListener('click', function () { closeMenu(); }); });
  $('m-about').addEventListener('click', function (e) {
    e.preventDefault();
    keep = true;
    closeMenu();
    var f = $('about');
    if (f) { f.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); f.focus({ preventScroll: true }); }
  });
  // Configuration: the menu closes, its sheet opens; closing it puts the focus back on ☰.
  var cfg = $('cfg-sheet');
  function shutCfg() { if (cfg.open) { if (cfg.close) cfg.close(); else { cfg.removeAttribute('open'); mb.focus(); } } }
  $('m-cfg').addEventListener('click', function () {
    keep = true;
    closeMenu();
    if (cfg.showModal) cfg.showModal(); else cfg.setAttribute('open', '');
    var f = $('fx-toggle');
    if (f) f.focus();
  });
  $('cfg-close').addEventListener('click', shutCfg);
  cfg.addEventListener('click', function (e) { if (e.target === cfg) shutCfg(); });
  cfg.addEventListener('close', function () { mb.focus(); });
  function calm() { try { return root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return true; } }

  // The "N new" mark: the same count as Categories (its #cats-new), on ☰ too.
  function mark() {
    var n = GAMES.filter(function (g) { return isNew(g.id); }).length, b = $('menu-new'), c = $('cats-new');
    b.hidden = !n;
    b.textContent = n ? String(n) : '';
    b.setAttribute('aria-hidden', 'true');
    mb.setAttribute('aria-label', n ? 'Menu, ' + n + ' new games' : 'Menu');
    if (c) { c.hidden = !n; c.textContent = n + ' new'; }
  }
  priv.topMark = mark;
  mark();
  root.addEventListener('pageshow', function (e) { if (e.persisted) mark(); });
})(typeof window !== 'undefined' ? window : globalThis);
