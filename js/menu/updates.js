// Home menu, part 5 (v1.200.0): Recently updated, built from What's new. The strip shows the 7 games
// (v1.202.0: as poster tiles, from img/posters/ via js/menu/posters.js; tools/posters.js ships them)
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

  // v1.202.0 one poster tile: the game's scene (img/posters/, js/menu/posters.js) or, with none, its big icon.
  // On top: New or Updated and the date, the dot, the name and the hook (h, a few words from What's new).
  function tile(doc, x) {
    var g = byId(x.id), li = el(doc, 'li'), a = el(doc, 'a', 'upd-tile');
    var P = root.Posters, file = P && P.files && P.files[g.id], dot1 = dotFor(g.id);
    a.href = g.url;
    a.setAttribute('data-game', g.id);
    a.setAttribute('aria-label', g.name + ', ' + (x.nw ? 'New' : 'Updated') + ' ' + GL().short(x.d) + (x.h ? ': ' + x.h : '') + (dot1 ? ', updated since you played' : ''));
    if (file) {
      var im = el(doc, 'img', 'upd-art');
      im.src = 'img/posters/' + file; im.alt = ''; im.width = 160; im.height = 180; im.decoding = 'async';
      im.setAttribute('aria-hidden', 'true');
      a.appendChild(im);
      a.classList.add('art');
    } else {
      var ic = el(doc, 'span', 'upd-ic');
      ic.insertAdjacentHTML('beforeend', g.icon);
      a.appendChild(ic);
    }
    var t = el(doc, 'time', null, GL().short(x.d));
    t.dateTime = x.d;
    var rib = el(doc, 'span', 'upd-tag' + (x.nw ? ' nw' : ''), x.nw ? 'New' : 'Updated');
    rib.appendChild(doc.createTextNode(' '));
    rib.appendChild(t);
    rib.setAttribute('aria-hidden', 'true');
    a.appendChild(rib);
    if (dot1) a.appendChild(dot(doc));
    var tx = el(doc, 'span', 'upd-txt');
    tx.setAttribute('aria-hidden', 'true');
    tx.appendChild(el(doc, 'span', 'upd-name', g.name));
    if (x.h) tx.appendChild(el(doc, 'span', 'upd-hook', x.h));
    a.appendChild(tx);
    li.appendChild(a);
    return li;
  }
  // A gentle drift: each poster slides up to 6 px against the strip's scroll. None with reduced motion or Effects off.
  function still() {
    try { if (root.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e) { return true; }
    var fx = get('og.fx.v1');
    return !!(fx && fx.on === false);
  }
  function drift(host) {
    if (host._drift) { host._drift(); return; }
    var busy = false;
    function run() {
      busy = false;
      var calm = still(), w = host.clientWidth, h0 = host.getBoundingClientRect().left;
      Array.prototype.forEach.call(host.querySelectorAll('.upd-art'), function (im) {
        if (calm) { im.style.removeProperty('--px'); return; }
        var r = im.parentNode.getBoundingClientRect(), c = r.left - h0 + r.width / 2 - w / 2;
        im.style.setProperty('--px', Math.max(-6, Math.min(6, -c * 0.025)).toFixed(1) + 'px');
      });
    }
    host._drift = run;
    host.addEventListener('scroll', function () { if (!busy) { busy = true; root.requestAnimationFrame(run); } }, { passive: true });
    run();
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
        list.forEach(function (x) { host.appendChild(tile(doc, x)); });
        drift(host);
      }
      Array.prototype.forEach.call(doc.querySelectorAll('#mine-list a.game-card[data-game]'), function (a) {
        var h = a.querySelector('h3'), on = dotFor(a.getAttribute('data-game')), had = h && h.querySelector('.g-dot');
        if (!h || !!had === on) return;
        if (on) h.appendChild(dot(doc)); else had.remove();
      });
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
