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
  U.ROLES = { player: 'Player', hostplay: 'Host + Play', solo: 'Solo', host: 'Host only' };

  // ---- storage ----
  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked: play on */ } }
  U.get = get; U.put = put;

  // Settings: click 'normal' (tap a stop, then confirm) or 'quick' (one tap places). Normal is the default.
  // side: the world's map, 'A' (day) or 'B' (night), last picked. zoom: the play map's Zoom is on (ui/zoom.js). map: the last map picked at New game; stairs: Hollowmere Vale's stairs ('fixed' or 'random').
  U.set = (function () { var s = get(U.SET) || {}; return { click: s.click === 'quick' ? 'quick' : 'normal', map: R.MAPS[s.map] ? s.map : 'my', stairs: s.stairs === 'random' ? 'random' : 'fixed', role: U.ROLES[s.role] ? s.role : 'player', zoom: s.zoom === true, side: s.side === 'B' ? 'B' : 'A' }; })();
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
    if (G && G.v === 1) {
      // the map the game is on: a sheet's own (v1.199.0-v1.203.0 saves say map: 2, Malaysia), else the host's
      var m = G.sheet ? R.sheetMap(G.sheet) : null;
      G.map = m ? m.id : G.host && R.MAPS[G.host.map] ? G.host.map : G.map || 'my';
      // A game saved on an older version of its map: its track ids mean other links now, so it cannot go on.
      if (G.role !== 'host' && !R.sheetMapOk(G.sheet) && !G.over) { U.oldMap = true; U.clearGame(); return null; }
    }
    if (!G || G.v !== 1 || !U.ROLES[G.role] || !R.MAPS[G.map]) return null;
    U.useMap(G.map);
    if (G.role !== 'host') { G.sheet = R.load(G.sheet); if (!G.sheet) return null; }
    if (G.role !== 'player') {
      var H = G.host;
      if (!H || !Array.isArray(H.deck) || H.deck.length !== 11 || !(H.n >= 0 && H.n <= 11)) return null;
    }
    if (!Array.isArray(G.goals)) G.goals = [];
    if (!Array.isArray(G.scores)) G.scores = [];
    return G;
  };
  // Switch the map in play and put its words on the page (How to play, the intro).
  U.useMap = function (id) {
    var was = R.MAP_ID;
    R.use(id);
    if (was !== R.MAP_ID || !U.wordsDone) U.words();
  };
  U.words = function () {
    var D = R.DATA, sn = D.shapeNames, w = {
      map: D.name, hub: D.names.K, wild: D.wildName, 'switch': D.switchName,
      shapes: sn.d + ', ' + sn.k + ', ' + sn.w + ' or ' + sn.b, rule: D.ruleText || '',
      bonus: D.rule === 'gyms' ? ', + the arena run' : D.rule === 'bridges' ? ', + 5 a bridge' : D.rule === 'stairs' ? ', + 4 a stair' : ''
    };
    if (typeof document === 'undefined') return;
    U.wordsDone = true;
    Array.prototype.forEach.call(document.querySelectorAll('[data-w]'), function (el) { el.textContent = w[el.getAttribute('data-w')]; });
    var hr = U.$('how-rule'); if (hr) hr.hidden = !D.ruleText;
    ['lib-key', 'how-key'].forEach(function (k) { var el = U.$(k); if (el) el.innerHTML = ''; });   // rebuilt for this map on open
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
  // The 4 lines: this round's line as one big chip (colour, name, live score), the others as small chips.
  U.lineScoresHTML = function (S) {
    return S.order.map(function (col, i) {
      var L = S.lines[i], sc = L.length ? R.lineScore(L).total : null, now = i === S.round && S.phase !== 'over', v = sc == null ? '&ndash;' : sc;
      var lab = U.cap(col) + ' line, round ' + (i + 1) + ': ' + (sc == null ? 'no track yet' : sc + ' points') + (now ? ', this round' : '');
      return now ? '<div class="ls now" role="img" aria-label="' + lab + '" style="--c:' + A.LINE[col] + '"><i></i><span class="nm">' + U.cap(col) + ' line<small>Round ' + (i + 1) + ' &middot; now</small></span><b>' + v + '</b></div>'
        : '<div class="ls' + (i < S.round ? ' done' : '') + '" role="img" aria-label="' + lab + '" style="--c:' + A.LINE[col] + '"><i></i><b>' + v + '</b></div>';
    }).join('');
  };
  // The live bonus so far (all lines): flyovers and junctions, each a button that lights its part on the map.
  U.bonusHTML = function (S, on) {
    var fl = R.flyovers(S.lines), j = R.junctions(S.lines), rows = [];
    rows.push(['fly', 'Flyovers', fl.once + ' &times; 2 &middot; ' + fl.twice + ' &times; 6', fl.pts, fl.once + ' used once, ' + fl.twice + ' used both ways']);
    rows.push(['junc', 'Junctions', j[2] + ' &times; 2 &middot; ' + j[3] + ' &times; 5 &middot; ' + j[4] + ' &times; 9', j.pts, j[2] + ' stops on 2 lines, ' + j[3] + ' on 3, ' + j[4] + ' on 4']);
    if (R.bonusRows) rows = rows.concat(R.bonusRows(S));
    return rows.map(function (r) {
      return '<button class="bn" type="button" data-hl="' + r[0] + '" aria-pressed="' + (on === r[0]) + '" aria-label="' + r[1] + ': ' + r[3] + ' points, ' + r[4] + '. Show on the map">' +
        '<span class="bt">' + r[1] + '</span><span class="bd">' + r[2] + '</span><b>' + r[3] + '</b></button>';
    }).join('');
  };
  U.goalsHTML = function (ids) {
    return ids.map(function (id) { var g = R.goal(id); return '<div class="goal"><b>' + g.name + ' +10</b><span>' + g.text + '</span></div>'; }).join('');
  };
  U.roofs = function (n) { var h = ''; for (var i = 0; i < 5; i++) h += '<span class="roof' + (i < n ? ' on' : '') + '"></span>'; return '<span class="roofs" role="img" aria-label="' + n + ' of 5 Express cards">' + h + '</span>'; };

  // The map state every phone needs (Hollowmere Vale's stairs). X: a sheet or the host; big: the host's card.
  // A player with random stairs taps the set the host shows, until the first stretch of the round.
  U.mapStateHTML = function (X, big) {
    var badge = U.MAPINFO ? ' <span class="mchip' + (R.WORLD === 'my' ? ' classic' : '') + '">' + U.MAPINFO[R.WORLD][0] + '</span>' : '';
    if (!X || R.DATA.rule !== 'stairs') return big && X ? '<span class="mname">World: <b>' + U.esc(R.DATA.name) + '</b>' + badge + '</span>' : '';
    var open = X.open, c = U.STAIRC || {}, mode = X.stairs === 'random' ? 'random' : 'Sun, Moon, Star';
    var chip = open ? '<span class="stairchip" style="--c:' + c[open] + '"><b>' + R.STAIR_NAMES[open] + ' stairs</b> open</span>' : '<span class="stairchip none">Stairs: tap the set the host shows</span>';
    if (big) return '<span class="mname">World: <b>' + U.esc(R.DATA.name) + '</b>' + badge + '</span>' + chip + '<span class="muted">(' + mode + ')</span>';
    if (!R.canSetStairs(X)) return chip;
    return '<span class="stairq">Host shows:</span>' + R.STAIRS.map(function (k) {
      return '<button class="btn stairb" type="button" data-set="' + k + '" aria-pressed="' + (open === k) + '" style="--c:' + c[k] + '">' + R.STAIR_NAMES[k] + '</button>';
    }).join('');
  };
  // ---- in-game menu ----
  U.openMenu = function () { U.setClick(U.set.click); U.$('m-goals').innerHTML = U.G && U.G.goals.length && !U.G.over ? U.goalsHTML(U.G.goals) : ''; U.open('menu'); };
})(typeof window !== 'undefined' ? window : globalThis);
