// What's new page (v1.13.0): draws js/changelog.js (the latest 10), newest first. Opening it
// counts as having seen the current version (the menu card then stays away). Since v1.132.1
// a "Show older versions" button at the bottom loads js/changelog-old.js on tap.
// v1.200.0: a Show box picks one game (or App and home). whatsnew/?game=<id> opens on that game:
// every version with an item for it, from both lists (the older one loads by itself), and it counts
// as seen for that game's dot on the home page (og.gamelog.v1).
(function () {
  'use strict';
  var C = window.Changelog, G = window.GameLog, M = window.MenuParts, main = document.getElementById('wn');
  if (!C || !G || !main) return;
  var games = M ? M.GAMES : [], n = 0, more = null;
  function byId(id) { for (var i = 0; i < games.length; i++) if (games[i].id === id) return games[i]; return null; }
  function param() {
    var m = /[?&]game=([a-z0-9]+)/.exec(location.search);
    return m && (m[1] === G.APP || byId(m[1])) ? m[1] : '';
  }
  var pick = param();

  function draw(list, mark) {
    var firstH = null;
    list.forEach(function (v) {
      var i = n++;
      var sec = document.createElement('section');
      sec.className = 'wn-v';
      sec.setAttribute('aria-labelledby', 'v-' + i);
      var h = document.createElement('h2');
      h.id = 'v-' + i;
      h.appendChild(document.createTextNode(v.version + ' '));
      var t = document.createElement('time');
      t.dateTime = v.date;
      t.textContent = new Date(v.date + 'T12:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
      h.appendChild(t);
      if (mark && i === 0) { var tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = 'Latest'; h.appendChild(tag); }
      sec.appendChild(h);
      var ul = document.createElement('ul');
      v.items.forEach(function (it) { var li = document.createElement('li'); li.textContent = G.text(it); ul.appendChild(li); });
      sec.appendChild(ul);
      main.insertBefore(sec, more);
      if (!firstH) firstH = h;
    });
    return firstH;
  }
  function loadOld(done) {
    if (window.ChangelogOld) return done();
    var s = document.createElement('script');
    s.src = '../js/changelog-old.js';
    s.onload = done;
    s.onerror = done;
    document.body.appendChild(s);
  }

  // The Show box: All games, each game with items (A to Z), App and home.
  var bar = document.createElement('div');
  bar.className = 'wn-pick';
  var lab = document.createElement('label');
  lab.htmlFor = 'wn-game';
  lab.textContent = 'Show';
  var sel = document.createElement('select');
  sel.id = 'wn-game';
  sel.className = 'btn';
  [['', 'All games']].concat(games.slice().sort(function (a, b) { return a.name.localeCompare(b.name); })
    .map(function (g) { return [g.id, g.name]; })).concat([[G.APP, 'App and home']]).forEach(function (o) {
    var op = document.createElement('option');
    op.value = o[0];
    op.textContent = o[1];
    sel.appendChild(op);
  });
  sel.value = pick;
  bar.appendChild(lab);
  bar.appendChild(sel);
  var intro = main.querySelector('p');
  main.insertBefore(bar, intro.nextSibling);
  var head = document.createElement('div');
  head.className = 'wn-game';
  head.id = 'wn-head';
  main.insertBefore(head, bar.nextSibling);

  function clear() {
    Array.prototype.forEach.call(main.querySelectorAll('section.wn-v, .wn-more, .wn-none'), function (e) { e.remove(); });
    n = 0;
    more = null;
  }
  function all() {
    clear();
    head.hidden = true;
    intro.textContent = 'The latest versions of Offline Games, newest first.';
    more = document.createElement('div');
    more.className = 'wn-more';
    more.innerHTML = '<button type="button" class="btn" id="wn-older">Show older versions</button>';
    main.appendChild(more);
    draw(C.list, true);
    var btn = more.querySelector('button');
    btn.addEventListener('click', function () {
      btn.disabled = true;
      btn.textContent = 'Loading\u2026';
      loadOld(function () {
        var O = window.ChangelogOld;
        if (!O) { btn.disabled = false; btn.textContent = 'Show older versions'; return; }
        var h = draw(O.list);
        more.remove();
        more = null;
        if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
      });
    });
  }
  function one(id) {
    clear();
    var g = byId(id), name = g ? g.name : 'App and home';
    intro.textContent = g ? 'Every change to ' + name + ', newest first.' : 'Changes to the whole app and the home page, newest first.';
    head.hidden = !g;
    head.textContent = '';
    if (g) {
      head.insertAdjacentHTML('beforeend', g.icon);
      var hn = document.createElement('span');
      hn.className = 'wn-gname';
      hn.textContent = name;
      head.appendChild(hn);
      var play = document.createElement('a');
      play.className = 'btn';
      play.href = '../' + g.url;
      play.textContent = 'Play';
      head.appendChild(play);
      try {
        var s = JSON.parse(localStorage.getItem(G.SEEN_KEY)) || {};
        s[id] = C.current;
        localStorage.setItem(G.SEEN_KEY, JSON.stringify(s));
      } catch (e) { /* blocked */ }
    }
    loadOld(function () {
      if (sel.value !== id) return;
      var list = G.forGame(C.list.concat(window.ChangelogOld ? window.ChangelogOld.list : []), id);
      if (!list.length) {
        var p = document.createElement('p');
        p.className = 'wn-none';
        p.textContent = 'No changes listed yet.';
        main.appendChild(p);
      }
      draw(list, false);
    });
  }
  function show() { if (sel.value) one(sel.value); else all(); }
  sel.addEventListener('change', function () {
    try { history.replaceState(null, '', sel.value ? '?game=' + sel.value : location.pathname); } catch (e) { /* stays */ }
    show();
  });
  show();
  try { localStorage.setItem('og.whatsnew.seen', C.current); } catch (e) { /* blocked */ }
})();
