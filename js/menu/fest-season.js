// Home menu, Linked games Phase 8 (v1.239.0, offline-apps-design/linked-games/phase8/NOTES.md): while a seasonal festival
// runs (Kite, Rain, Lantern or Snow Week; v1.240.0 Chinese New Year), a banner in its colours above the festival week strip (its task, n of m, days
// left, the three pieces it gives; a tap opens the Collection) and a small drawing in the top bar. Rules: js/link-fest.js;
// art: js/collect-art8.js; styles: css/fest-season.css. Looks only.
// Festival dress (skins plan step 11, offline-apps-design/new-ideas/skins-plan/L3-festival/DESIGN.md): the drawing, a
// string of festival pieces under the top bar and a few slow things in the sky behind the cards (art: js/fest-dress-art.js)
// show on their own, with Linked games on or off. The banner (the task, so Linked games) shows only with it on. The
// banner's X, or the menu › Configuration › Festival dress, turns the dress off for good (og.festdress.v1 { on }, in backups)
// until it is turned back on. No festival, or the clock behind the latest day seen: all hide. Effects off or reduced
// motion: still. Everything sits behind the page (z-index -1) and takes no room, so it never moves or covers a button.
(function (root) {
  'use strict';
  var L = root.OGLink, U = root.OGLinkUI, A = root.OGCollectArt, A8 = root.OGCollectArt8, DA = root.OGDressArt, doc = root.document;
  if (!L || !L.festSeason || !U || !A || !A8 || !doc || !doc.getElementById('fsn')) return;
  var $ = function (id) { return doc.getElementById(id); };
  var KEY = 'og.festdress.v1', RUN = 14;   // the sky moves for RUN seconds after Home opens, then rests
  function dressOn() { try { var o = JSON.parse(root.localStorage.getItem(KEY)); return !(o && o.on === false); } catch (e) { return true; } }
  function setDress(on) { try { root.localStorage.setItem(KEY, JSON.stringify({ on: !!on })); } catch (e) { /* private mode: this visit only */ } }
  // Effects off or reduced motion. js/fx.js loads after this file, so read its save until it is there.
  function calm() { if (U.calm()) return true; if (root.FX) return false; try { var o = JSON.parse(root.localStorage.getItem('og.fx.v1')); return !!(o && o.on === false); } catch (e) { return false; } }
  function bar(n, of) { var s = '<span class="fw-bar" aria-hidden="true">'; for (var i = 0; i < of; i++) s += '<i' + (i < n ? ' class="on"' : '') + '></i>'; return s + '</span>'; }
  function dark() { return doc.documentElement.getAttribute('data-theme') === 'dark' || (doc.documentElement.getAttribute('data-theme') !== 'light' && root.matchMedia && root.matchMedia('(prefers-color-scheme: dark)').matches); }

  // ---- The garland and the sky (only when js/fest-dress-art.js loaded)
  var head = doc.querySelector('.bar.hb'), gar = null, sky = null, cur = '', loop = 0, t0 = 0, last = 0, parts = [];
  function dressTo(id) {
    if (!DA) return;
    if (!id) { if (gar) gar.hidden = true; if (sky) sky.hidden = true; stop(); cur = ''; return; }
    if (!gar && head) { gar = doc.createElement('span'); gar.className = 'fsg'; gar.id = 'fsg'; gar.setAttribute('aria-hidden', 'true'); head.appendChild(gar); }
    if (!sky) { sky = doc.createElement('canvas'); sky.className = 'fss'; sky.id = 'fss'; sky.setAttribute('aria-hidden', 'true'); doc.body.insertBefore(sky, doc.body.firstChild); }
    var key = id + (dark() ? 'd' : 'l') + (head ? head.clientWidth : 0) + '.' + root.innerWidth;
    if (gar) { gar.hidden = false; gar.classList.toggle('calm', calm()); if (gar._k !== key) { gar.innerHTML = DA.garland(id, head.clientWidth, dark()); gar._k = key; } }
    sky.hidden = false;
    if (cur === key) return;
    cur = key; start(id);
  }
  function stop() { if (loop) root.cancelAnimationFrame(loop); loop = 0; }
  function start(id) {
    stop();
    var S = DA.sky(id), w = root.innerWidth, h = 220, r = Math.min(1.5, root.devicePixelRatio || 1);
    if (!S) { sky.hidden = true; return; }
    sky.width = Math.round(w * r); sky.height = Math.round(h * r);
    var g = sky.getContext('2d'), P = DA.pal(id, dark());
    if (!g) return;
    parts = []; for (var i = 0; i < S.n; i++) { var p = {}; S.init(p, i, w, h); parts.push(p); }
    function paint() {
      g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
      parts.forEach(function (p) { g.save(); S.draw(g, p, P, h); g.restore(); });
    }
    paint();
    if (calm()) return;   // Effects off or reduced motion: one still frame
    t0 = last = 0;
    function tick(t) {
      if (!t0) t0 = last = t;
      var dt = Math.min(1 / 30, (t - last) / 1000);
      if (dt >= 1 / 32 || t === t0) {   // about 30 frames a second is plenty for slow things
        last = t;
        parts.forEach(function (p) { S.step(p, dt, w, h); });
        paint();
      }
      loop = (t - t0) / 1000 < RUN && !calm() ? root.requestAnimationFrame(tick) : 0;
    }
    loop = root.requestAnimationFrame(tick);
  }

  function draw() {
    var st = U.store(), f = L.festSeason(st), x = f.now, card = $('fsn'), deco = $('fsd'), wrap = $('fsn-w');
    var live = !!(!f.clock && x), dress = live && dressOn(), show = dress && !!f.on;
    card.hidden = !show; if (wrap) wrap.hidden = !show; deco.hidden = !dress;
    doc.documentElement.classList.toggle('fsn-on', show);
    doc.documentElement.classList.toggle('fsn-dress', dress);
    var sw = $('fd-toggle');
    if (sw) { var on = dressOn(); sw.setAttribute('aria-pressed', String(on)); sw.textContent = 'Festival dress: ' + (on ? 'On' : 'Off'); }
    dressTo(dress ? x.id : '');
    if (!dress) return;
    deco.innerHTML = A8.deco(x.id);
    deco.classList.toggle('calm', calm());   // Effects off or reduced motion: still
    if (!show) return;
    var c = A8.COL[x.id];
    card.style.setProperty('--fsc', c[0]); card.style.setProperty('--fsl', c[1]);
    card.setAttribute('data-fest', x.id);
    $('fsn-st').innerHTML = A8.sticker(x.id);
    $('fsn-n').textContent = x.name;
    var left = x.left + (x.left === 1 ? ' day' : ' days') + ' left';
    var grp = x.k && !x.done ? ' &middot; ' + Math.min(x.groups, x.k) + ' of ' + x.k + ' groups' : '';
    // v1.240.0 Chinese New Year: today's red packet (the first win of the day).
    var pk = x.pkt ? ' &middot; ' + (x.packet ? 'Red packet opened today' : 'Red packet: +' + x.pkt + ' on your first win today') : '';
    $('fsn-s').innerHTML = x.done ? 'Done this year! Every piece is yours. &middot; ' + left + pk :
      U.esc(x.what.charAt(0).toUpperCase() + x.what.slice(1)) + '. ' + bar(x.have, x.need) + ' ' + x.have + ' of ' + x.need + grp + ' &middot; ' + left + pk;
    $('fsn-g').innerHTML = x.items.concat([x.wear]).map(function (id) { return '<i>' + A.of(id) + '</i>'; }).join('');
    card.setAttribute('aria-label', x.name + (x.done ? ': done this year, every piece is yours. ' : ': ' + x.what + ', ' + x.have + ' of ' + x.need + '. ') + left + '.' + (x.pkt ? (x.packet ? ' Red packet opened today.' : ' A red packet on your first win today.') : '') + ' Open the Collection.');
  }
  function turn(on, say) {
    setDress(on); draw();
    var s = $('fsn-say'); if (s) s.textContent = say || '';
  }
  draw();
  root.addEventListener('pageshow', function (e) { if (e.persisted) cur = ''; draw(); });
  root.addEventListener('storage', function (e) { if (e.key === L.KEY || e.key === KEY) draw(); });
  root.addEventListener('focus', draw);
  var rz = 0; root.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(draw, 150); });
  var sw = $('ln-toggle'); if (sw) sw.addEventListener('click', function () { setTimeout(draw, 0); });
  var fx = $('fx-toggle'); if (fx) fx.addEventListener('click', function () { setTimeout(function () { cur = ''; draw(); }, 0); });
  doc.querySelectorAll('[data-theme-set]').forEach(function (b) { b.addEventListener('click', function () { setTimeout(draw, 0); }); });
  try { root.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', function () { cur = ''; draw(); }); } catch (e) { /* old Safari: next visit */ }
  var xb = $('fsn-x'); if (xb) xb.addEventListener('click', function () { turn(false, 'Festival dress off. Turn it back on in the menu › Configuration.'); var m = $('menu-open'); if (m) m.focus(); });
  var t = $('fd-toggle'); if (t) t.addEventListener('click', function () { turn(!dressOn(), ''); });
})(typeof window !== 'undefined' ? window : globalThis);
