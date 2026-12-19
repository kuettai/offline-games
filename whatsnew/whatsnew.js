// What's new page (v1.13.0): draws js/changelog.js (the latest 10), newest first. Opening it
// counts as having seen the current version (the menu card then stays away). Since v1.132.1
// a "Show older versions" button at the bottom loads js/changelog-old.js on tap.
(function () {
  'use strict';
  var C = window.Changelog, main = document.getElementById('wn');
  if (!C || !main) return;
  var n = 0;
  function draw(list) {
    var firstH = null;
    list.forEach(function (v) {
      var i = n++;
      var sec = document.createElement('section');
      sec.setAttribute('aria-labelledby', 'v-' + i);
      var h = document.createElement('h2');
      h.id = 'v-' + i;
      h.appendChild(document.createTextNode(v.version + ' '));
      var t = document.createElement('time');
      t.dateTime = v.date;
      t.textContent = new Date(v.date + 'T12:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
      h.appendChild(t);
      if (i === 0) { var tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = 'Latest'; h.appendChild(tag); }
      sec.appendChild(h);
      var ul = document.createElement('ul');
      v.items.forEach(function (it) { var li = document.createElement('li'); li.textContent = it; ul.appendChild(li); });
      sec.appendChild(ul);
      main.insertBefore(sec, more);
      if (!firstH) firstH = h;
    });
    return firstH;
  }
  var more = document.createElement('div');
  more.className = 'wn-more';
  more.innerHTML = '<button type="button" class="btn" id="wn-older">Show older versions</button>';
  main.appendChild(more);
  draw(C.list);
  var btn = more.querySelector('button');
  btn.addEventListener('click', function () {
    btn.disabled = true;
    btn.textContent = 'Loading\u2026';
    function done() {
      var O = window.ChangelogOld;
      if (!O) { btn.disabled = false; btn.textContent = 'Show older versions'; return; }
      var h = draw(O.list);
      more.remove();
      if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    }
    if (window.ChangelogOld) return done();
    var s = document.createElement('script');
    s.src = '../js/changelog-old.js';
    s.onload = done;
    s.onerror = done;
    document.body.appendChild(s);
  });
  try { localStorage.setItem('og.whatsnew.seen', C.current); } catch (e) { /* blocked */ }
})();
