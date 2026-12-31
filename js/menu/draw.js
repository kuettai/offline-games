// Home menu, part 7 (the last): drawing (index.html only): My games, Categories, Recently played, views,
// Continue, the toast, streaks; and the Menu object. (Today went in v1.204.0: Categories keeps the daily marks.)
(function (root) {
  'use strict';
  var priv = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.MenuParts;   // names shared between the menu parts
  var CATS_KEY = priv.CATS_KEY, CHIPS = priv.CHIPS, DEFAULT_MINE = priv.DEFAULT_MINE, GAMES = priv.GAMES,
      GROUPS = priv.GROUPS, HIDE_KEY = priv.HIDE_KEY, MINE_KEY = priv.MINE_KEY, RECENT_KEY = priv.RECENT_KEY,
      TAGS = priv.TAGS, addGame = priv.addGame, ago = priv.ago, byId = priv.byId, catsPrefs = priv.catsPrefs,
      chipGames = priv.chipGames, dailyDone = priv.dailyDone, get = priv.get, inProgress = priv.inProgress,
      isNew = priv.isNew, markSeen = priv.markSeen, mine = priv.mine, moveGame = priv.moveGame, put = priv.put,
      recentGames = priv.recentGames, removeGame = priv.removeGame, score = priv.score, search = priv.search,
      setHidden = priv.setHidden, streak = priv.streak, OWN = priv.OWN, infoBtn = priv.infoBtn,
      HOME_MAX = priv.HOME_MAX, moreMine = priv.moreMine;
  // ---- drawing (index.html only) ----
  var ARROW = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var CROSS = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function el(doc, tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  var UP = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>';
  var DOWN = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
  var PLUS = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';

  function btn(doc, cls, label, html) {
    var b = el(doc, 'button', cls);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    if (html) b.insertAdjacentHTML('beforeend', html);
    return b;
  }
  // Name, Chinese name, subtitle (the same for My games and Categories).
  function cardText(doc, g, isNewGame) {
    var t = el(doc, 'div', 'c-text'), h = el(doc, 'h3', null, g.name);
    if (isNewGame) { h.appendChild(doc.createTextNode(' ')); h.appendChild(el(doc, 'span', 'new-tag', 'New')); }
    if (g.soon) { h.appendChild(doc.createTextNode(' ')); h.appendChild(el(doc, 'span', 'soon-tag', 'Soon')); }
    t.appendChild(h);
    if (g.zh) { var z = el(doc, 'p', 'sub', g.zh); z.lang = 'zh-Hant'; t.appendChild(z); }
    t.appendChild(el(doc, 'p', 'c-sub', g.sub));
    return t;
  }

  // My games: two cards a row. Edit turns them into rows with up, down and Move to More.
  // v1.259.0: at most HOME_MAX, with "N of 12" by the title; the More games button counts the rest.
  // The first Home draw of a page load plays the ripple (js/menu/ripple.js).
  var editing = false, rippled = false;
  function drawMine(doc, focus) {
    var host = doc.getElementById('mine-list'), edit = doc.getElementById('mine-edit');
    if (!host) return;
    var list = mine();
    host.textContent = '';
    if (!list.length) editing = false;
    host.className = editing ? 'm-edit' : 'cards';
    if (edit) {
      edit.hidden = !list.length;
      edit.textContent = editing ? 'Done' : 'Edit';
      edit.setAttribute('aria-pressed', String(editing));
    }
    var empty = doc.getElementById('mine-empty'), cnt = doc.getElementById('mine-n'), mn = doc.getElementById('more-n');
    if (empty) empty.hidden = !!list.length;
    if (cnt) cnt.textContent = list.length + ' of ' + HOME_MAX;
    if (mn) mn.textContent = String(GAMES.length - list.length);
    list.forEach(function (id, i) {
      var g = byId(id), li = el(doc, 'li');
      li.setAttribute('data-game', id);
      if (!editing) {
        var a = el(doc, 'a', 'game-card');
        a.href = g.url;
        a.setAttribute('data-game', id);
        a.insertAdjacentHTML('beforeend', g.icon);
        var t = cardText(doc, g);
        var st = el(doc, 'p', 'c-meta');
        st.hidden = true;
        t.appendChild(st);
        a.appendChild(t);
        li.className = 'mc';
        li.appendChild(a);
        li.appendChild(infoBtn(doc, g, function () { drawMine(doc); }));
      } else {
        li.className = 'm-row';
        li.insertAdjacentHTML('beforeend', g.icon);
        li.appendChild(el(doc, 'span', 'm-name', g.name));
        var up = btn(doc, 'm-btn m-up', 'Move ' + g.name + ' up', UP), down = btn(doc, 'm-btn m-down', 'Move ' + g.name + ' down', DOWN);
        var rm = btn(doc, 'm-btn m-rm', 'Move ' + g.name + ' to More games', CROSS);
        up.disabled = i === 0;
        down.disabled = i === list.length - 1;
        up.addEventListener('click', function () { moveGame(id, -1); drawMine(doc, { id: id, act: 'm-up' }); });
        down.addEventListener('click', function () { moveGame(id, 1); drawMine(doc, { id: id, act: 'm-down' }); });
        rm.addEventListener('click', function () {
          removeGame(id);
          var next = list[i + 1] || list[i - 1];
          drawMine(doc, next ? { id: next, act: 'm-rm' } : { done: true });
        });
        li.appendChild(up);
        li.appendChild(down);
        li.appendChild(rm);
      }
      host.appendChild(li);
    });
    if (focus) {
      var to = null;
      if (focus.id) {
        to = host.querySelector('li[data-game="' + focus.id + '"] .' + focus.act);
        if (to && to.disabled) to = host.querySelector('li[data-game="' + focus.id + '"] .m-btn:not([disabled])');
      }
      to = to || (edit && !edit.hidden ? edit : doc.getElementById('add-more'));
      if (to) to.focus();
    }
    drawStreaks(doc);
    if (priv.drawUpdates) priv.drawUpdates(doc);
    var vm = doc.getElementById('view-mine');
    if (!rippled && !editing && list.length && vm && !vm.hidden) {
      rippled = true;
      if (priv.ripple) priv.ripple(host.children);
    }
  }

  // Categories (v1.122.0): a sticky search row with the list / grid switch, group chips with counts,
  // Recently played (All, no search), then the games: list rows (as before) or grid tiles.
  // The card opens the game; Add / Remove (or the tile's corner + / tick) changes My games.
  var cv = { q: '', chip: 'all', view: 'list', built: false, sayT: 0, toastT: 0 };
  var GRID = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/></svg>';
  var LIST = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="4.5" width="4" height="4" rx=".8"/><rect x="4" y="10" width="4" height="4" rx=".8"/><rect x="4" y="15.5" width="4" height="4" rx=".8"/><path d="M11 6.5h9M11 12h9M11 17.5h9"/></svg>';
  var FIND = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20"/></svg>';
  var DAY = '<svg class="ic cv-day" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>';
  var TICK3 = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  // Where a long one-word name may break in a 3-across tile (a soft hyphen).
  var BRK = { skyscrapers: 'Sky\u00ADscrapers', calcudoku: 'Calcu\u00ADDoku', futoshiki: 'Futo\u00ADshiki', nonogram: 'Nono\u00ADgram',
    klondike: 'Klon\u00ADdike', codewords: 'Code\u00ADwords', spotdiff: 'Spot the Differ\u00ADence' };
  function calm() { try { return root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return true; } }
  function plural(n) { return n === 1 ? '1 game' : n + ' games'; }

  function buildCats(doc) {
    var view = doc.getElementById('view-cats'), host = doc.getElementById('groups');
    var p = catsPrefs();
    cv.chip = p.chip; cv.view = p.view; cv.built = true;
    var top = el(doc, 'div', 'cv-top'), box = el(doc, 'div', 'cv-search');
    box.insertAdjacentHTML('beforeend', FIND);
    var inp = el(doc, 'input');
    inp.type = 'search'; inp.id = 'cv-q'; inp.placeholder = 'Search ' + GAMES.length + ' games';
    inp.setAttribute('aria-label', 'Search games'); inp.setAttribute('aria-controls', 'groups');
    inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('enterkeyhint', 'search');
    var clr = btn(doc, 'cv-clear', 'Clear search', CROSS);
    clr.id = 'cv-clear';
    box.appendChild(inp); box.appendChild(clr);
    var sw = btn(doc, 'cv-view');
    sw.id = 'cv-view';
    top.appendChild(box); top.appendChild(sw);
    var chips = el(doc, 'div', 'cv-chips');
    chips.id = 'cv-chips';
    chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Show');
    [CHIPS[0]].concat(OWN, CHIPS.slice(1)).forEach(function (c) {
      var b = btn(doc, 'cv-chip' + (c.id === 'mine' || c.id === 'recent' ? ' own' : ''));
      b.setAttribute('data-chip', c.id);
      b.appendChild(el(doc, 'span', null, c.name));
      b.appendChild(doc.createTextNode(' '));
      b.appendChild(el(doc, 'span', 'cv-n', String(chipGames(c.id).length)));
      b.addEventListener('click', function () { setChip(doc, c.id); });
      chips.appendChild(b);
    });
    var rec = el(doc, 'section', 'cv-recent');
    rec.id = 'cv-recent';
    rec.setAttribute('aria-labelledby', 'cv-rh');
    var live = el(doc, 'p', 'vh');
    live.id = 'cv-live'; live.setAttribute('aria-live', 'polite');
    var toast = el(doc, 'div', 'toast cv-toast');
    toast.id = 'cv-toast'; toast.setAttribute('role', 'status'); toast.hidden = true;
    [top, chips, rec, live].forEach(function (n) { view.insertBefore(n, host); });
    doc.body.appendChild(toast);

    inp.addEventListener('input', function () {
      cv.q = inp.value;
      // Typing searches every game: a chosen chip goes back to All.
      if (cv.q.trim() && cv.chip !== 'all') { cv.chip = 'all'; saveCats(); }
      drawCats(doc, null, 'filter');
      say(doc);
    });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && inp.value) { e.preventDefault(); clearQ(doc); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        var f = search(cv.q);
        if (f.length === 1) { var a = host.querySelector('a[data-game]'); if (a) a.click(); }
      }
    });
    clr.addEventListener('click', function () { clearQ(doc); inp.focus(); });
    sw.addEventListener('click', function () {
      cv.view = cv.view === 'grid' ? 'list' : 'grid';
      saveCats();
      drawCats(doc, null, 'morph');
    });
    doc.addEventListener('keydown', function (e) {
      var a = doc.activeElement;
      if (e.key === '/' && !view.hidden && !e.ctrlKey && !e.metaKey && !e.altKey && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) { e.preventDefault(); inp.focus(); }
    });
  }
  function saveCats() { put(CATS_KEY, { chip: cv.chip, view: cv.view }); }
  function clearQ(doc) {
    var inp = doc.getElementById('cv-q');
    if (inp) inp.value = '';
    cv.q = '';
    drawCats(doc, null, 'filter');
    say(doc);
  }
  function setChip(doc, id) {
    if (id === cv.chip && !cv.q.trim()) return;
    var a = chipAt(cv.chip), b = chipAt(id);
    cv.chip = id; cv.q = '';
    var inp = doc.getElementById('cv-q');
    if (inp) inp.value = '';
    saveCats();
    drawCats(doc, null, b >= a ? 'right' : 'left');
    say(doc);
    var c = doc.querySelector('#cv-chips [data-chip="' + id + '"]');
    if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  function chipAt(id) { for (var i = 0; i < CHIPS.length; i++) if (CHIPS[i].id === id) return i; return 0; }
  // The live line: "Showing 6 games" half a second after typing stops.
  function say(doc) {
    clearTimeout(cv.sayT);
    var q = cv.q.trim(), n = q ? search(q).length : chipGames(cv.chip).length;
    cv.sayT = setTimeout(function () {
      var live = doc.getElementById('cv-live');
      if (live) live.textContent = n ? 'Showing ' + plural(n) : 'No games for \u201c' + q + '\u201d';
    }, 500);
  }
  function catsToast(doc, text) {
    var t = doc.getElementById('cv-toast');
    if (!t) return;
    t.textContent = text;
    t.hidden = false;
    clearTimeout(cv.toastT);
    cv.toastT = setTimeout(function () { t.hidden = true; }, 2600);
  }

  // One game: a list row (the same markup as before v1.122.0) or a grid tile.
  function catItem(doc, g, list, grid) {
    var nw = isNew(g.id), have = list.indexOf(g.id) >= 0, day = g.daily && !dailyDone(g);
    var li = el(doc, 'li', grid ? 'cv-tile' : 'cat-row'), a = el(doc, 'a', grid ? 'card cv-card' : 'card');
    li.setAttribute('data-k', g.id);
    a.href = g.url;
    a.setAttribute('data-game', g.id);
    a.insertAdjacentHTML('beforeend', g.icon);
    a.addEventListener('click', function () { markSeen(g.id); });
    var label = (have ? 'Unpin ' + g.name + ' from' : 'Pin ' + g.name + ' to') + ' Home', b;
    if (grid) {
      a.appendChild(el(doc, 'span', 'cv-name', BRK[g.id] || g.name));
      if (nw || day || g.soon) {
        var mk = el(doc, 'span', 'cv-marks');
        if (nw) mk.appendChild(el(doc, 'span', 'new-tag', 'New'));
        if (g.soon) mk.appendChild(el(doc, 'span', 'soon-tag', 'Soon'));
        if (day) { mk.insertAdjacentHTML('beforeend', DAY); mk.appendChild(el(doc, 'span', 'vh', ', daily not done today')); }
        a.appendChild(mk);
      }
      b = btn(doc, 'cv-add' + (have ? ' on' : ''), label, '<span class="cv-dot">' + (have ? TICK3 : PLUS) + '</span>');
    } else {
      var t = cardText(doc, g, nw);
      if (day) { var h = t.querySelector('h3'); h.insertAdjacentHTML('beforeend', ' ' + DAY); h.appendChild(el(doc, 'span', 'vh', ', daily not done today')); }
      a.appendChild(t);
      b = btn(doc, 'c-add' + (have ? ' on' : ''), label, have ? '' : PLUS);
      b.appendChild(el(doc, 'span', null, have ? 'Unpin' : 'Pin'));
    }
    var info = grid ? null : infoBtn(doc, g, function () { drawCats(doc); });
    b.setAttribute('data-game', g.id);
    b.setAttribute('aria-pressed', String(have));
    b.addEventListener('click', function () {
      var on = mine().indexOf(g.id) < 0;
      if (on) addGame(g.id); else removeGame(g.id);
      var bm = on && priv.bumped ? byId(priv.bumped) : null;
      catsToast(doc, on ? 'Pinned ' + g.name + ' to Home' + (bm ? '. ' + bm.name + ' moved to More' : '') : 'Moved ' + g.name + ' to More');
      drawCats(doc, g.id);
    });
    li.appendChild(a);
    if (info) li.appendChild(info);
    li.appendChild(b);
    return li;
  }
  function catBlock(doc, id, title, n, games, list) {
    var grid = cv.view === 'grid', sec = el(doc, 'section', 'group');
    sec.setAttribute('data-group', id);
    sec.setAttribute('data-k', 'h-' + id);
    sec.setAttribute('aria-labelledby', 'gh-' + id);
    var h = el(doc, 'h2', 'g-head');
    h.id = 'gh-' + id;
    h.appendChild(el(doc, 'span', 'g-name', title));
    if (n != null) {
      var c = el(doc, 'span', 'g-n', String(n));
      c.setAttribute('aria-label', plural(n));
      h.appendChild(doc.createTextNode(' '));
      h.appendChild(c);
    }
    var ul = el(doc, 'ul', grid ? 'cv-tiles' : 'cat-list');
    ul.id = 'g-' + id;
    games.forEach(function (g) { ul.appendChild(catItem(doc, g, list, grid)); });
    sec.appendChild(h);
    sec.appendChild(ul);
    return sec;
  }
  function drawRecent(doc, show) {
    var rec = doc.getElementById('cv-recent');
    if (!rec) return;
    rec.textContent = '';
    var r = show ? recentGames(get(RECENT_KEY), 4) : [];
    rec.hidden = !r.length;
    if (!r.length) return;
    var h = el(doc, 'h2', 'cv-rh', 'Recently played');
    h.id = 'cv-rh';
    var ul = el(doc, 'ul', 'cv-rlist');
    r.forEach(function (x) {
      var li = el(doc, 'li'), a = el(doc, 'a', 'cv-rcard');
      li.setAttribute('data-k', 'r-' + x.game.id);
      a.href = x.game.url;
      a.setAttribute('data-game', x.game.id);
      a.insertAdjacentHTML('beforeend', x.game.icon);
      a.appendChild(el(doc, 'span', 'cv-rname', x.game.name));
      a.appendChild(el(doc, 'span', 'cv-rago', ago(x.t)));
      li.appendChild(a);
      ul.appendChild(li);
    });
    rec.appendChild(h);
    rec.appendChild(ul);
  }

  function drawCats(doc, focusId, motion) {
    var host = doc.getElementById('groups');
    if (!host) return;
    if (!cv.built && doc.getElementById('view-cats')) buildCats(doc);
    var before = motion && !calm() ? snap(doc) : null;
    var list = mine(), q = cv.q.trim(), grid = cv.view === 'grid';
    var view = doc.getElementById('view-cats'), sw = doc.getElementById('cv-view'), clr = doc.getElementById('cv-clear');
    if (view) view.classList.toggle('cv-grid', grid);
    if (sw) {
      sw.innerHTML = grid ? LIST : GRID;
      sw.setAttribute('aria-label', grid ? 'Show as list' : 'Show as grid');
      sw.title = sw.getAttribute('aria-label');
    }
    if (clr) clr.hidden = !q;
    Array.prototype.forEach.call(doc.querySelectorAll('#cv-chips [data-chip]'), function (b) {
      var id = b.getAttribute('data-chip'), nn = b.querySelector('.cv-n');
      b.setAttribute('aria-pressed', String(id === cv.chip));
      if ((id === 'mine' || id === 'recent') && nn) nn.textContent = String(chipGames(id).length);
    });
    drawRecent(doc, !q && cv.chip === 'all');
    host.textContent = '';
    host.className = grid ? 'cv-gridview' : '';
    if (q) {
      var f = search(q);
      if (f.length) host.appendChild(catBlock(doc, 'q', plural(f.length), null, f, list));
      else {
        var e = el(doc, 'div', 'cv-empty');
        e.appendChild(el(doc, 'p', 'cv-e1', 'No games for \u201c' + q + '\u201d'));
        e.appendChild(el(doc, 'p', 'cv-e2', 'Try a shorter word, or a kind of game: cards, chess, maths.'));
        var cb = btn(doc, 'btn cv-ebtn');
        cb.id = 'cv-empty-clear';
        cb.textContent = 'Clear search';
        cb.addEventListener('click', function () { clearQ(doc); var i = doc.getElementById('cv-q'); if (i) i.focus(); });
        e.appendChild(cb);
        host.appendChild(e);
      }
    } else if (cv.chip === 'mine' || cv.chip === 'recent') {
      // v1.200.0 the player's own chips: one list, in its own order (My games order, or latest first).
      var own = chipGames(cv.chip);
      if (own.length) host.appendChild(catBlock(doc, cv.chip, cv.chip === 'mine' ? 'My games' : 'Recently played', own.length, own, list));
      else {
        var oe = el(doc, 'div', 'cv-empty');
        oe.appendChild(el(doc, 'p', 'cv-e1', cv.chip === 'mine' ? 'No games in My games yet' : 'No games played yet'));
        oe.appendChild(el(doc, 'p', 'cv-e2', cv.chip === 'mine' ? 'Tap Pin, or the star in a game’s info, to keep up to 12 on Home.' : 'Games you open show here, latest first.'));
        host.appendChild(oe);
      }
    } else {
      // v1.259.0 More games: the player's own other games first (All, no search).
      var kept = cv.chip === 'all' ? moreMine().map(byId) : [];
      if (kept.length) host.appendChild(catBlock(doc, 'kept', 'Your other games', kept.length, kept, list));
      GROUPS.forEach(function (gr) {
        if (cv.chip !== 'all' && cv.chip !== gr.id) return;
        var games = chipGames(gr.id);
        if (games.length) host.appendChild(catBlock(doc, gr.id, gr.name, games.length, games, list));
      });
    }
    var fresh = GAMES.filter(function (g) { return isNew(g.id); }).length;
    var tag = doc.getElementById('cats-new');
    if (tag) { tag.hidden = !fresh; tag.textContent = fresh + ' new'; }
    if (priv.topMark) priv.topMark();   // v1.202.0 the same count on the menu button
    if (focusId) { var fb = host.querySelector('button[data-game="' + focusId + '"]'); if (fb) fb.focus(); }
    if (before) play(doc, before, motion);
  }

  // Motion (none under reduced motion): a chip slides the results in from the side you went;
  // typing moves the rest to their place; list <-> grid flies each icon to its new spot.
  function snap(doc) {
    var out = {};
    Array.prototype.forEach.call(doc.querySelectorAll('#view-cats [data-k]'), function (n) {
      var ic = n.querySelector('svg');
      out[n.getAttribute('data-k')] = { r: n.getBoundingClientRect(), ic: ic ? ic.getBoundingClientRect() : null };
    });
    return out;
  }
  var EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
  function play(doc, before, kind) {
    var host = doc.getElementById('groups');
    if (!host || !host.animate) return;
    if (kind === 'left' || kind === 'right') {
      host.animate([{ transform: 'translateX(' + (kind === 'right' ? 28 : -28) + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: EASE });
      return;
    }
    Array.prototype.forEach.call(doc.querySelectorAll('#view-cats [data-k]'), function (n) {
      var k = n.getAttribute('data-k'), b = before[k];
      if (/^h-/.test(k)) return;
      if (!b) { n.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 200, delay: 90, easing: EASE, fill: 'backwards' }); return; }
      if (kind === 'morph') {
        var ic = n.querySelector('svg');
        if (!ic || !b.ic) return;
        var ir = ic.getBoundingClientRect();
        if (!ir.width) return;
        ic.animate([{ transform: 'translate(' + (b.ic.left - ir.left) + 'px,' + (b.ic.top - ir.top) + 'px) scale(' + (b.ic.width / ir.width) + ')', transformOrigin: '0 0' },
          { transform: 'none', transformOrigin: '0 0' }], { duration: 300, easing: EASE });
        Array.prototype.forEach.call(n.querySelectorAll('.c-text, .cv-name, .cv-marks, .c-add, .cv-add'), function (t) {
          t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay: 60, fill: 'backwards' });
        });
        return;
      }
      var r = n.getBoundingClientRect(), dx = b.r.left - r.left, dy = b.r.top - r.top;
      if (Math.abs(dx) + Math.abs(dy) > 0.5) n.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 240, easing: EASE });
    });
  }

  // Three views on one page: My games (the address with no #), Categories (#categories) and, from v1.211.0,
  // Stats (#stats, or #stats-<Stats id> that also opens that game's sheet at its stats; js/menu/stats.js).
  function isCats() { return (root.location && root.location.hash) === '#categories'; }
  function isStats() { return /^#stats(-|$)/.test((root.location && root.location.hash) || ''); }
  // v1.247.0 Explore games (#explore, js/menu/explore-ui.js).
  function isExplore() { return (root.location && root.location.hash) === '#explore'; }
  function showView(doc) {
    var cats = isCats(), stats = !cats && isStats(), ex = !cats && !stats && isExplore(), home = !cats && !stats && !ex,
      vm = doc.getElementById('view-mine'), vc = doc.getElementById('view-cats'), vs = doc.getElementById('view-stats'), ve = doc.getElementById('view-explore');
    if (!vm || !vc) return;
    if (!home) editing = false;
    vm.hidden = !home;
    vc.hidden = !cats;
    if (vs) vs.hidden = !stats;
    if (ve) ve.hidden = !ex;
    [['tab-mine', home], ['tab-cats', cats], ['m-stats', stats], ['m-explore', ex], ['home-btn', home]].forEach(function (t) {
      var a = doc.getElementById(t[0]);
      if (!a) return;
      if (t[1]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    // The search text is not kept: a new visit to Categories starts with an empty box.
    cv.q = '';
    var qi = doc.getElementById('cv-q');
    if (qi) qi.value = '';
    drawCats(doc);
    // Back on Categories: the remembered chip is in view.
    var row = doc.getElementById('cv-chips'), on = row && row.querySelector('[aria-pressed="true"]');
    if (cats && on) row.scrollLeft = Math.max(0, on.offsetLeft - row.offsetLeft - 16);
    drawMine(doc);
    drawContinue(doc);
    if (stats && priv.showStats) priv.showStats();
    if (ex && priv.showExplore) priv.showExplore(doc);
  }
  function wireViews(doc) {
    // hash: '' (My games), '#categories', '#stats' or '#explore'.
    function go(hash) {
      return function (e) {
        if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (hash !== (isCats() ? '#categories' : isStats() ? root.location.hash : isExplore() ? '#explore' : '')) {
          try { root.history.pushState(null, '', hash || root.location.pathname + root.location.search); } catch (err) { root.location.hash = hash.slice(1); }
          showView(doc);
          root.scrollTo(0, 0);
        }
      };
    }
    [['tab-mine', ''], ['tab-cats', '#categories'], ['add-more', '#categories'], ['m-stats', '#stats'], ['m-explore', '#explore'], ['explore-go', '#explore'], ['home-btn', '']].forEach(function (t) {
      var a = doc.getElementById(t[0]);
      if (a) a.addEventListener('click', go(t[1]));
    });
    var edit = doc.getElementById('mine-edit');
    if (edit) edit.addEventListener('click', function () { editing = !editing; drawMine(doc, { done: true }); });
    root.addEventListener('popstate', function () { showView(doc); });
    root.addEventListener('hashchange', function () { showView(doc); });
  }

  // Continue: one row per game in progress, the latest first (an ink bar, id "continue"),
  // each with its own x. The x hides that row only; the saved game stays.
  // v1.204.0: at most 3 rows. With 4 or more, 2 rows and an "N more in progress" row that shows the rest.
  var undo = { timer: 0, id: null }, contAll = false, CONT_MAX = 3;
  function drawContinue(doc, focusAt) {
    var wrap = doc.getElementById('continue-wrap'), host = doc.getElementById('continue-list');
    if (!wrap || !host) return;
    var list = inProgress(), rest = 0;
    host.textContent = '';
    wrap.hidden = !list.length;
    if (list.length > CONT_MAX && !contAll) { rest = list.length - (CONT_MAX - 1); list = list.slice(0, CONT_MAX - 1); }
    list.forEach(function (x, n) {
      var li = el(doc, 'li', 'c-row' + (n ? '' : ' first')), a = el(doc, 'a', 'continue');
      if (!n) a.id = 'continue';
      a.href = x.game.url;
      a.setAttribute('data-game', x.game.id);
      // textContent reads "Continue: <game> <code> <time>"; the spans only style it.
      [['c-lbl', 'Continue:'], ['c-game', x.game.name], ['c-code', x.info.code], ['c-time', x.info.time]].forEach(function (p, i) {
        if (!p[1]) return;
        if (i) a.appendChild(doc.createTextNode(' '));
        a.appendChild(el(doc, 'span', p[0], p[1]));
      });
      a.insertAdjacentHTML('beforeend', ARROW);
      var b = el(doc, 'button', 'c-x');
      b.type = 'button';
      b.setAttribute('aria-label', 'Hide Continue for ' + x.game.name);
      b.setAttribute('data-game', x.game.id);
      b.insertAdjacentHTML('beforeend', CROSS);
      b.addEventListener('click', function () { hideRow(doc, x, n); });
      li.appendChild(a);
      li.appendChild(b);
      host.appendChild(li);
    });
    if (rest) {
      var mli = el(doc, 'li', 'c-row c-more'), mb = el(doc, 'button', 'c-mb', rest + ' more in progress');
      mb.type = 'button';
      mb.setAttribute('aria-expanded', 'false');
      mb.addEventListener('click', function () {
        contAll = true;
        drawContinue(doc);
        var as = host.querySelectorAll('a.continue');
        if (as[CONT_MAX - 1]) as[CONT_MAX - 1].focus();
      });
      mli.appendChild(mb);
      host.appendChild(mli);
    }
    if (focusAt != null) {
      var xs = host.querySelectorAll('.c-x');
      var to = xs[Math.min(focusAt, xs.length - 1)] || doc.getElementById('continue-undo');
      if (to) to.focus();
    }
  }
  function hideRow(doc, x, n) {
    setHidden(x.game.id, x.stamp);
    undo.id = x.game.id;
    var t = doc.getElementById('continue-toast');
    if (t) {
      t.querySelector('.ct-text').textContent = 'Continue for ' + x.game.name + ' hidden';
      t.hidden = false;
      clearTimeout(undo.timer);
      undo.timer = setTimeout(function () { closeToast(doc); }, 4000);
    }
    drawContinue(doc, n);
  }
  function closeToast(doc) {
    clearTimeout(undo.timer);
    var t = doc.getElementById('continue-toast');
    if (!t || t.hidden) return;
    var had = t.contains(doc.activeElement);
    t.hidden = true;
    undo.id = null;
    if (had) {
      var to = doc.querySelector('#continue-list .c-x, #mine-list a, #add-more');
      if (to) to.focus();
    }
  }
  function wireToast(doc) {
    var btn = doc.getElementById('continue-undo');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var id = undo.id;
      if (id) setHidden(id, null);
      closeToast(doc);
      drawContinue(doc);
      var a = doc.querySelector('#continue-list a[data-game="' + id + '"]');
      if (a) a.focus();
    });
  }

  function drawStreaks(doc) {
    GAMES.forEach(function (g) {
      var m = doc.querySelector('a.game-card[data-game="' + g.id + '"] .c-meta');
      if (!m) return;
      var s = streak(g);
      m.hidden = !s;
      m.textContent = s ? s + '-day streak' : '';
    });
  }

  var Menu = { GROUPS: GROUPS, GAMES: GAMES, RECENT_KEY: RECENT_KEY, MINE_KEY: MINE_KEY, DEFAULT_MINE: DEFAULT_MINE,
    CATS_KEY: CATS_KEY, CHIPS: CHIPS, OWN: OWN, TAGS: TAGS, search: search, score: score, chipGames: chipGames, recentGames: recentGames, ago: ago, catsPrefs: catsPrefs,
    mine: mine, moreMine: moreMine, HOME_MAX: HOME_MAX, bumped: function () { return priv.bumped || null; }, addGame: addGame, removeGame: removeGame, moveGame: moveGame, isNew: isNew, markSeen: markSeen, HIDE_KEY: HIDE_KEY, inProgress: inProgress, setHidden: setHidden };

  if (typeof module !== 'undefined' && module.exports) module.exports = Menu;
  else {
    root.Menu = Menu;
    var doc = root.document;
    if (doc && doc.getElementById('groups')) {
      wireToast(doc);
      wireViews(doc);
      if (priv.wireSeen) priv.wireSeen(doc);
      showView(doc);
      // Back from a game restores this page from the browser cache: draw it again.
      root.addEventListener('pageshow', function (e) { if (e.persisted) showView(doc); });
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
