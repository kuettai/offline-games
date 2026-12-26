// Home menu, part 7b (v1.211.0): stats live with each game. The (i) sheet gets a "Your stats" part for that
// game only (js/stats-view.js draws it; nothing shows when the game has none). ☰ Stats opens the Stats view
// (#stats): one row a game you have stats for, its key number at the right; a tap opens that game's sheet at
// its stats. #stats-<Stats id> (the old stats/#stats-<id> links) opens the same. The numbers are read from
// js/stats.js (og.stats.v1), as the old Stats page did: nothing is moved or reset.
(function (root) {
  'use strict';
  var priv = root.MenuParts, doc = root.document;
  if (!priv || !doc) return;
  var GAMES = priv.GAMES, byId = priv.byId;
  var keep = null;   // the game whose stats part stays open after a Reset (it shows "No games yet.")

  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function V() { return root.StatsView; }
  // The Stats ids of one game that js/stats.js knows.
  function defsOf(g) {
    var S = root.Stats;
    if (!S || !g) return [];
    return g.stats.map(function (id) { return S.get(id); }).filter(Boolean);
  }
  function gameOfDef(id) { return GAMES.filter(function (g) { return g.stats.indexOf(id) >= 0; })[0] || null; }
  function hasAny(g) { return defsOf(g).some(function (d) { try { return V().has(d); } catch (e) { return false; } }); }

  // ---- the sheet's part ----
  function drawSheet(d, id) {
    var host = d.querySelector('#gs-stats'), g = byId(id), defs = defsOf(g), V0 = V();
    host.textContent = '';
    if (keep !== id) keep = null;
    var show = V0 ? defs.filter(function (x) { return keep === id || V0.has(x); }) : [];
    host.hidden = !show.length;
    if (!show.length) return;
    var h = el('h3', null, 'Your stats');
    h.id = 'gs-sh';
    h.tabIndex = -1;
    host.appendChild(h);
    show.forEach(function (def) {
      host.appendChild(V0.section(doc, def, { head: defs.length > 1, href: '', onReset: function () {
        keep = id;
        drawSheet(d, id);
        drawList();
        var x = d.querySelector('#gs-sh');
        if (x) x.focus();
      } }));
    });
  }
  priv.drawStats = drawSheet;
  priv.sheetClosed = function () {
    keep = null;
    // Opened from a #stats-<id> link: closing it leaves the Stats list.
    if (/^#stats-/.test(root.location.hash)) { try { root.history.replaceState(null, '', '#stats'); } catch (e) { /* ignore */ } }
  };
  // Open a game's sheet and bring its stats into view.
  function openAt(id, opener) {
    priv.openSheet(doc, id, opener);
    var h = doc.getElementById('gs-sh');
    if (h) { h.scrollIntoView({ block: 'start' }); h.focus({ preventScroll: true }); }
  }

  // ---- the Stats view ----
  function recent() { try { return JSON.parse(root.localStorage.getItem('og.recent.v1')) || {}; } catch (e) { return {}; } }
  function drawList() {
    var list = doc.getElementById('st-list'), empty = doc.getElementById('st-empty');
    if (!list || !V()) return;
    var r = recent();
    var rows = GAMES.map(function (g, i) { return { g: g, i: i, t: +r[g.id] || 0 }; }).filter(function (x) { return hasAny(x.g); });
    rows.sort(function (a, b) { return b.t - a.t || a.i - b.i; });   // played last first
    list.textContent = '';
    rows.forEach(function (x) {
      var g = x.g, def = defsOf(g).filter(function (dd) { return V().has(dd); })[0], k = V().key(def);
      var li = el('li'), b = el('button', 'st-row');
      b.type = 'button';
      b.setAttribute('data-game', g.id);
      b.insertAdjacentHTML('beforeend', g.icon);
      b.appendChild(el('span', 'st-n', g.name));
      var kk = el('span', 'st-k', k.label + ' ');
      kk.appendChild(el('b', null, String(k.value)));
      b.appendChild(kk);
      b.setAttribute('aria-label', g.name + ': ' + k.label + ' ' + k.value + '. Open its stats');
      b.addEventListener('click', function () { openAt(g.id, b); });
      li.appendChild(b);
      list.appendChild(li);
    });
    list.hidden = !rows.length;
    empty.hidden = !!rows.length;
  }
  // Called by draw.js each time the Stats view shows.
  priv.showStats = function () {
    drawList();
    var m = /^#stats-(.+)$/.exec(root.location.hash), g = m && gameOfDef(decodeURIComponent(m[1]));
    var d = doc.getElementById('g-sheet');
    if (g && !(d && d.open && d.querySelector('#gs-play[data-game="' + g.id + '"]'))) openAt(g.id, null);
  };
})(typeof window !== 'undefined' ? window : globalThis);
