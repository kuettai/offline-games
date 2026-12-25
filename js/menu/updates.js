// Home menu, part 5 (v1.200.0): Recently updated, built from What's new. The strip shows the 7 games
// changed last (GameLog.strip), each with New or Updated and the date; a tap opens the game. A small dot
// marks a game you played that changed since (GameLog.newSince). Opening a game from the home keeps
// the app version for it (og.gamelog.v1). The index of every game's last change is kept a version
// (og.updates.v1), so js/changelog-old.js is read once after each update, not on every visit.
(function (root) {
  'use strict';
  var priv = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.MenuParts;   // names shared between the menu parts
  var GAMES = priv.GAMES, RECENT_KEY = priv.RECENT_KEY, byId = priv.byId, get = priv.get, put = priv.put;
  priv.updIndex = updIndex; priv.drawUpdates = drawUpdates; priv.dotFor = dotFor; priv.markPlayed = markPlayed;
  priv.wireSeen = wireSeen; priv.loadOld = loadOld; priv.fullLog = fullLog;
  var U = { idx: null, wait: [] };
  function GL() { return root.GameLog; }
  function CL() { return root.Changelog; }

  // js/changelog-old.js once, on demand (precached, so offline too). done() runs either way.
  var oldWait = null;
  function loadOld(doc, done) {
    if (root.ChangelogOld || !doc || !doc.createElement) { done(); return; }
    if (oldWait) { oldWait.push(done); return; }
    oldWait = [done];
    var s = doc.createElement('script');
    s.src = 'js/changelog-old.js';
    s.onload = s.onerror = function () { var w = oldWait; oldWait = null; w.forEach(function (f) { f(); }); };
    doc.body.appendChild(s);
  }
  function fullLog() { return CL() ? CL().list.concat(root.ChangelogOld ? root.ChangelogOld.list : []) : []; }

  // cb(idx): from the saved index when it is for this version, else from both lists (then saved).
  function updIndex(doc, cb) {
    var G = GL(), C = CL();
    if (!G || !C) { cb(null); return; }
    if (U.idx) { cb(U.idx); return; }
    var c = get(G.CACHE_KEY);
    if (c && c.v === C.current && c.idx && typeof c.idx === 'object') { U.idx = c.idx; cb(U.idx); return; }
    U.wait.push(cb);
    if (U.wait.length > 1) return;
    loadOld(doc, function () {
      U.idx = G.index(fullLog());
      if (root.ChangelogOld) put(G.CACHE_KEY, { v: C.current, idx: U.idx });
      var w = U.wait; U.wait = [];
      w.forEach(function (f) { f(U.idx); });
    });
  }

  function seenMap() { var s = get(GL() ? GL().SEEN_KEY : ''); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; }
  function dotFor(id) {
    var G = GL(), r = get(RECENT_KEY) || {};
    return !!(G && U.idx && G.newSince(U.idx, id, seenMap()[id], r[id]));
  }
  // The player opened this game (or read its What's new): it is up to date for this version.
  function markPlayed(id) {
    var G = GL(), C = CL();
    if (!G || !C || !byId(id)) return;
    var s = seenMap();
    if (s[id] === C.current) return;
    s[id] = C.current;
    put(G.SEEN_KEY, s);
  }
  // Every game link on the home has data-game: one listener for all of them.
  function wireSeen(doc) {
    doc.addEventListener('click', function (e) {
      var a = e.target && e.target.closest && e.target.closest('a[data-game]');
      if (a && /games\//.test(a.getAttribute('href') || '')) markPlayed(a.getAttribute('data-game'));
    }, true);
  }

  function el(doc, tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  // The dot: a small mark with words for screen readers.
  function dot(doc) {
    var d = el(doc, 'span', 'g-dot');
    d.appendChild(el(doc, 'span', 'vh', ', updated since you played'));
    return d;
  }

  // Recently updated (#upd), then the dots on My games cards.
  function drawUpdates(doc) {
    var wrap = doc.getElementById('upd'), host = doc.getElementById('upd-list');
    updIndex(doc, function (idx) {
      var G = GL();
      if (wrap && host && G) {
        var list = idx ? G.strip(idx, GAMES.map(function (g) { return g.id; })) : [];
        host.textContent = '';
        wrap.hidden = !list.length;
        list.forEach(function (x) {
          var g = byId(x.id), li = el(doc, 'li'), a = el(doc, 'a', 'upd-tile');
          a.href = g.url;
          a.setAttribute('data-game', g.id);
          var ic = el(doc, 'span', 'upd-ic');
          ic.insertAdjacentHTML('beforeend', g.icon);
          a.appendChild(ic);
          a.appendChild(el(doc, 'span', 'upd-name', g.name));
          var meta = el(doc, 'span', 'upd-meta');
          meta.appendChild(el(doc, 'span', 'upd-tag' + (x.nw ? ' nw' : ''), x.nw ? 'New' : 'Updated'));
          var t = el(doc, 'time', 'upd-date', G.short(x.d));
          t.dateTime = x.d;
          meta.appendChild(doc.createTextNode(' '));
          meta.appendChild(t);
          if (dotFor(g.id)) meta.appendChild(dot(doc));
          a.appendChild(meta);
          li.appendChild(a);
          host.appendChild(li);
        });
      }
      Array.prototype.forEach.call(doc.querySelectorAll('#mine-list a.game-card[data-game]'), function (a) {
        var h = a.querySelector('h3'), on = dotFor(a.getAttribute('data-game')), had = h && h.querySelector('.g-dot');
        if (!h || !!had === on) return;
        if (on) h.appendChild(dot(doc)); else had.remove();
      });
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
