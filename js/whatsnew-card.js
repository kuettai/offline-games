// Menu "What's new" card (v1.13.0). After an update (last seen version older than
// the current one) the menu shows a small card once: the newest items, See all
// (whatsnew/) and Close. Close or See all remembers the version (og.whatsnew.seen).
// A first visit (no saved games, nothing seen) just records the version: no card.
// v1.348.0 Configuration > "What's new after an update" (#wn-toggle, og.whatsnew.card.v1 = 'off'): Off, the card never
// shows; the version is still recorded as seen. whatsnew/, the ☰ link and per-game news stay.
(function () {
  'use strict';
  var C = window.Changelog, KEY = 'og.whatsnew.seen', OFF = 'og.whatsnew.card.v1';
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function remember() { if (C) try { localStorage.setItem(KEY, C.current); } catch (e) { /* blocked */ } }
  var sw = document.getElementById('wn-toggle');
  function drawSw() { var on = get(OFF) !== 'off'; sw.setAttribute('aria-pressed', String(on)); sw.textContent = 'What\u2019s new card: ' + (on ? 'On' : 'Off'); }
  if (sw) {
    drawSw();
    sw.addEventListener('click', function () {
      var on = sw.getAttribute('aria-pressed') !== 'true';
      try { if (on) localStorage.removeItem(OFF); else localStorage.setItem(OFF, 'off'); } catch (e) { /* blocked */ }
      if (!on) { var c = document.getElementById('wn-card'); if (c) { remember(); c.remove(); } }
      drawSw();
    });
  }
  if (!C) return;
  var seen = null;
  try { seen = localStorage.getItem(KEY); } catch (e) { return; }
  if (get(OFF) === 'off') { if (!seen || C.cmp(seen, C.current) < 0) remember(); return; }
  if (!seen) {
    // Someone who played before v1.13.0 has og.* keys but no seen version: show it.
    // og.mygames.v1 does not count: the menu writes it on a first visit (v1.44.0). Nor og.updates.v1 (v1.251.3): a cache
    // js/menu/updates.js may write first, once js/changelog-old.js has loaded.
    var played = false;
    try { for (var i = 0; i < localStorage.length; i++) if (/^og\.(?!mygames\.|updates\.)/.test(localStorage.key(i))) { played = true; break; } } catch (e) { /* ignore */ }
    if (!played) { remember(); return; }
  } else if (C.cmp(seen, C.current) >= 0) return;
  var v = C.list[0], home = document.getElementById('view-mine');   // v1.202.0 at the top of My games
  if (!home) return;
  var card = document.createElement('section');
  card.className = 'wn-card';
  card.id = 'wn-card';
  card.setAttribute('aria-labelledby', 'wn-card-h');
  card.innerHTML = '<h2 id="wn-card-h"></h2><ul></ul><div class="wn-row"><a class="btn" href="whatsnew/">See all</a>' +
    '<button type="button" class="btn wn-close" aria-label="Close What\u2019s new"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg> Close</button></div>';
  card.querySelector('h2').textContent = 'What\u2019s new in ' + v.version;
  var ul = card.querySelector('ul');
  // v1.200.0: items are { g, t }; the card shows the first 2 (Recently updated has the games), See all has the rest.
  v.items.slice(0, 2).forEach(function (it) { var li = document.createElement('li'); li.textContent = typeof it === 'string' ? it : it.t; ul.appendChild(li); });
  home.insertBefore(card, document.getElementById('continue-wrap') || home.firstChild);   // under the search box
  card.querySelector('a').addEventListener('click', remember);
  card.querySelector('.wn-close').addEventListener('click', function () {
    remember();
    card.remove();
    var h = document.querySelector('main h2, main a, main button');
    if (h && h.focus) h.focus({ preventScroll: true });
  });
})();
