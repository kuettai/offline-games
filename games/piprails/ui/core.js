// Pip Rails UI, part 1: the shared state (window.RailsUI), saves, settings, screens, the in-game menu, messages.
(function (root) {
  'use strict';
  var U = root.RailsUI = {};
  var R = U.R = root.Rails, A = U.A = root.RailsArt;
  U.KEY = 'og.piprails.v1';
  U.SET = 'og.piprails.settings.v1';
  U.BEST = 'og.piprails.best.v1';
  U.$ = function (id) { return document.getElementById(id); };
  U.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  U.cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  U.ROLES = { solo: 'Solo', host: 'Host: flip only', hostplay: 'Host: flip + play', player: 'Player' };

  // ---- storage ----
  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked: play on */ } }
  U.get = get; U.put = put;

  // Settings: click 'normal' (tap a stop, then confirm) or 'quick' (one tap places). Normal is the default.
  U.set = (function () { var s = get(U.SET) || {}; return { click: s.click === 'quick' ? 'quick' : 'normal' }; })();
  U.saveSet = function () { put(U.SET, U.set); };
  U.setClick = function (mode) {
    U.set.click = mode === 'quick' ? 'quick' : 'normal';
    U.saveSet();
    U.cancelPreview && U.cancelPreview();
    Array.prototype.forEach.call(document.querySelectorAll('[data-click]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-click') === U.set.click)); });
    U.refresh && U.refresh();
  };

  // The game: G = { v, role, first, goalsOn, goals, board, sheet, host, round, over, start, recorded, scores }.
  U.G = null;
  U.save = function () {
    var G = U.G;
    if (!G) return;
    G.round = G.sheet ? G.sheet.round : G.host ? G.host.round : 0;
    G.over = G.sheet ? G.sheet.phase === 'over' : !!(G.host && G.host.over);
    put(U.KEY, G);
  };
  U.loadGame = function () {
    var G = get(U.KEY);
    // A game saved on the old map (v1.197.0, map 1): its track ids mean other links now, so it cannot go on.
    if (G && G.v === 1 && G.role !== 'host' && !(G.sheet && G.sheet.map === R.MAP_V) && !G.over) { U.oldMap = true; U.clearGame(); return null; }
    if (!G || G.v !== 1 || !U.ROLES[G.role]) return null;
    if (G.role !== 'host') { G.sheet = R.load(G.sheet); if (!G.sheet) return null; }
    if (G.role !== 'player') {
      var H = G.host;
      if (!H || !Array.isArray(H.deck) || H.deck.length !== 11 || !(H.n >= 0 && H.n <= 11)) return null;
    }
    if (!Array.isArray(G.goals)) G.goals = [];
    if (!Array.isArray(G.scores)) G.scores = [];
    return G;
  };
  U.clearGame = function () { U.G = null; try { localStorage.removeItem(U.KEY); } catch (e) { /* ignore */ } };

  // ---- screens ----
  var VIEWS = ['v-home', 'v-setup', 'v-host', 'v-play', 'v-end', 'v-how', 'v-lib'];
  U.view = 'v-home';
  U.show = function (id, backTo) {
    U.view = id;
    VIEWS.forEach(function (v) { var el = U.$(v); if (el) el.hidden = v !== id; });
    if (window.OGBack) {
      if (id === 'v-setup' || id === 'v-how' || id === 'v-lib' || id === 'v-end') OGBack.set(function () { U.show(backTo || (U.G && !U.G.over ? U.playView() : 'v-home')); if (U.view === 'v-home') U.home(); else U.refresh(); });
      else OGBack.clear();
    }
    window.scrollTo(0, 0);
  };
  U.playView = function () { return U.G && U.G.role === 'host' ? 'v-host' : 'v-play'; };
  U.refresh = function () {
    if (!U.G) return;
    if (U.view === 'v-host' && U.renderHost) U.renderHost();
    if (U.view === 'v-play' && U.renderPlay) U.renderPlay();
  };

  // ---- messages ----
  var tt = 0;
  U.toast = function (msg) {
    var t = U.$('toast');
    if (!t) return;
    t.textContent = msg;
    clearTimeout(tt); tt = setTimeout(function () { t.textContent = ''; }, 2200);
  };
  U.say = function (msg) { var s = U.$('say'); if (s) { s.textContent = ''; setTimeout(function () { s.textContent = msg; }, 30); } };

  // ---- overlays ----
  U.open = function (id) { var o = U.$(id); if (o) { o.classList.add('show'); var f = o.querySelector('button:not([disabled])'); if (f) f.focus(); } };
  U.close = function (id) { var o = U.$(id); if (o) o.classList.remove('show'); };
  U.isOpen = function (id) { var o = U.$(id); return !!(o && o.classList.contains('show')); };

  // ---- small pieces used by several screens ----
  U.cardTile = function (id, state) {
    var c = R.card(id), label = (c.kind === 'express' ? 'Express ' : 'Local ') + R.cardName(id);
    return '<button class="tile' + (state ? ' ' + state : '') + '" type="button" data-card="' + id + '" aria-label="' + label + '"' + (state === 'spent' ? ' aria-disabled="true"' : '') + '>' + A.cardSvg(c) + '</button>';
  };
  U.lineScoresHTML = function (S) {
    return S.order.map(function (col, i) {
      var L = S.lines[i], sc = L.length ? R.lineScore(L).total : null;
      return '<div class="ls' + (i === S.round && S.phase !== 'over' ? ' now' : '') + '"><i style="background:' + A.LINE[col] + '"></i>Line ' + (i + 1) + '<b>' + (sc == null ? '&ndash;' : sc) + '</b></div>';
    }).join('');
  };
  U.goalsHTML = function (ids) {
    return ids.map(function (id) { var g = R.goal(id); return '<div class="goal"><b>' + g.name + ' +10</b><span>' + g.text + '</span></div>'; }).join('');
  };
  U.roofs = function (n) { var h = ''; for (var i = 0; i < 5; i++) h += '<span class="roof' + (i < n ? ' on' : '') + '"></span>'; return '<span class="roofs" role="img" aria-label="' + n + ' of 5 Express cards">' + h + '</span>'; };

  // ---- in-game menu ----
  U.openMenu = function () { U.setClick(U.set.click); U.$('m-goals').innerHTML = U.G && U.G.goals.length && !U.G.over ? U.goalsHTML(U.G.goals) : ''; U.open('menu'); };
})(typeof window !== 'undefined' ? window : globalThis);
