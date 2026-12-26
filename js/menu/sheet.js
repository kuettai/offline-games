// Home menu, part 6 (v1.200.0): the game info sheet. The (i) button on a My games card or a Categories
// row opens it: the game's icon, name and line, Play, a star that adds it to My games or takes it off, its stats (v1.211.0),
// and its own What's new (the last 3 versions with an item for it, and a link to all of them on
// whatsnew/?game=<id>). Opening it counts as reading that game's news (the dot goes).
(function (root) {
  'use strict';
  var priv = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.MenuParts;   // names shared between the menu parts
  var addGame = priv.addGame, byId = priv.byId, mine = priv.mine, removeGame = priv.removeGame;
  priv.openSheet = openSheet; priv.infoBtn = infoBtn;
  var INFO = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/></svg>';
  var STAR = '<svg class="ic star" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/></svg>';
  var CROSS = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var S = { id: null, opener: null, onChange: null };

  function el(doc, tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  // The (i) button for one game. onChange runs after the star changes My games.
  function infoBtn(doc, g, onChange) {
    var b = el(doc, 'button', 'g-info');
    b.type = 'button';
    b.setAttribute('aria-label', 'About ' + g.name + ' and what\u2019s new');
    b.setAttribute('aria-haspopup', 'dialog');
    b.setAttribute('data-game', g.id);
    b.insertAdjacentHTML('beforeend', INFO);
    b.addEventListener('click', function () { openSheet(doc, g.id, b, onChange); });
    return b;
  }

  function dialog(doc) {
    var d = doc.getElementById('g-sheet');
    if (d) return d;
    d = el(doc, 'dialog', 'g-sheet');
    d.id = 'g-sheet';
    d.setAttribute('aria-labelledby', 'gs-name');
    d.innerHTML = '<div class="gs-in"><div class="gs-top"><span class="gs-ic"></span><div class="gs-t"><h2 id="gs-name"></h2><p class="gs-sub"></p></div>' +
      '<button type="button" class="gs-x" id="gs-close" aria-label="Close">' + CROSS + '</button></div>' +
      '<div class="gs-act"><a class="btn gs-play" id="gs-play">Play</a><button type="button" class="btn gs-star" id="gs-star" aria-pressed="false">' + STAR + '<span></span></button></div>' +
      '<section class="gs-stats" id="gs-stats" aria-labelledby="gs-sh" hidden></section>' +
      '<section class="gs-log" aria-labelledby="gs-lh"><h3 id="gs-lh">What\u2019s new</h3><div id="gs-list" class="gs-list"></div>' +
      '<a class="gs-all" id="gs-all"></a></section></div>';
    doc.body.appendChild(d);
    d.querySelector('#gs-close').addEventListener('click', function () { close(d); });
    // A tap on the dim backdrop (outside the panel) closes it.
    d.addEventListener('click', function (e) { if (e.target === d) close(d); });
    d.addEventListener('close', function () {
      var o = S.opener;
      S.id = null;
      if (priv.sheetClosed) priv.sheetClosed();
      if (o && o.isConnected) o.focus();
    });
    d.querySelector('#gs-star').addEventListener('click', function () {
      var on = mine().indexOf(S.id) < 0;
      if (on) addGame(S.id); else removeGame(S.id);
      drawStar(doc);
      if (S.onChange) S.onChange(S.id, on);
    });
    return d;
  }
  function close(d) { if (d.open) { if (d.close) d.close(); else d.removeAttribute('open'); } }
  function drawStar(doc) {
    var b = doc.getElementById('gs-star'), on = mine().indexOf(S.id) >= 0, g = byId(S.id);
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('span').textContent = on ? 'In My games' : 'Add to My games';
    b.setAttribute('aria-label', on ? g.name + ' is in My games. Tap to take it off' : 'Add ' + g.name + ' to My games');
    b.classList.toggle('on', on);
  }
  function drawLog(doc) {
    var host = doc.getElementById('gs-list'), all = doc.getElementById('gs-all'), G = root.GameLog, id = S.id;
    host.textContent = '';
    host.appendChild(el(doc, 'p', 'gs-wait', 'Loading\u2026'));
    priv.loadOld(doc, function () {
      if (S.id !== id || !G) return;
      var list = G.forGame(priv.fullLog(), id), g = byId(id);
      host.textContent = '';
      list.slice(0, 3).forEach(function (v) {
        var h = el(doc, 'p', 'gs-v');
        h.appendChild(el(doc, 'b', null, v.version));
        var t = el(doc, 'time', null, ' ' + G.short(v.date));
        t.dateTime = v.date;
        h.appendChild(t);
        var ul = el(doc, 'ul');
        v.items.forEach(function (x) { ul.appendChild(el(doc, 'li', null, x)); });
        host.appendChild(h);
        host.appendChild(ul);
      });
      if (!list.length) host.appendChild(el(doc, 'p', 'gs-wait', 'No changes listed yet.'));
      all.href = 'whatsnew/?game=' + id;
      all.textContent = list.length > 3 ? 'All ' + list.length + ' updates to ' + g.name : 'What\u2019s new page';
    });
  }

  function openSheet(doc, id, opener, onChange) {
    var g = byId(id);
    if (!g) return;
    var d = dialog(doc);
    S.id = id; S.opener = opener || null; S.onChange = onChange || null;
    var ic = d.querySelector('.gs-ic');
    ic.innerHTML = g.icon;
    d.querySelector('#gs-name').textContent = g.name;
    d.querySelector('.gs-sub').textContent = g.sub;
    var play = d.querySelector('#gs-play');
    play.href = g.url;
    play.setAttribute('data-game', id);
    play.textContent = 'Play ' + g.name;
    drawStar(doc);
    if (priv.drawStats) priv.drawStats(d, id);   // v1.211.0 its own stats (js/menu/stats.js)
    drawLog(doc);
    if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
    priv.markPlayed(id);
    Array.prototype.forEach.call(doc.querySelectorAll('[data-game="' + id + '"] .g-dot'), function (x) { x.remove(); });
    play.focus();
  }
})(typeof window !== 'undefined' ? window : globalThis);
