// Pip Rails UI, part 3a: a swipe carousel of banners (New game: This phone is, then the world).
// Swipe, the arrows, the dots or the arrow keys change the slide; a tap on the banner or Choose picks it.
// Screen readers: a region with aria-roledescription "carousel", labelled slides, and a polite line on each change.
// No slide motion with Effects off or reduced motion.
(function (root) {
  'use strict';
  var U = root.RailsUI;
  // el: the .car region. o: { slides: [{ id, label, html }], start, onChange(id), onPick(id), say: element }.
  U.carousel = function (el, o) {
    var view = el.querySelector('.car-view'), track = el.querySelector('.car-track'), dots = el.parentNode.querySelector('.car-dots');
    var n = o.slides.length, i = Math.max(0, o.start || 0), C = { el: el };
    track.innerHTML = o.slides.map(function (s, k) {
      return '<div class="car-slide" role="group" aria-roledescription="slide" aria-label="' + (k + 1) + ' of ' + n + ': ' + U.esc(s.label) + '" data-k="' + k + '">' + s.html + '</div>';
    }).join('');
    dots.innerHTML = o.slides.map(function (s, k) {
      return '<button type="button" class="car-dot" data-dot="' + k + '" aria-label="' + U.esc(s.label) + ' (' + (k + 1) + ' of ' + n + ')"><i></i></button>';
    }).join('');
    function still() { return !(root.FX && FX.on()) || (root.FX && FX.reduced()); }
    function paint(announce) {
      track.style.transition = still() ? 'none' : '';
      track.style.transform = 'translateX(' + (-100 * i) + '%)';
      Array.prototype.forEach.call(track.children, function (sl, k) {
        sl.setAttribute('aria-hidden', String(k !== i));
        Array.prototype.forEach.call(sl.querySelectorAll('button'), function (b) { b.tabIndex = k === i ? 0 : -1; });
      });
      Array.prototype.forEach.call(dots.children, function (d, k) { d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      el.querySelector('.car-prev').disabled = i === 0;
      el.querySelector('.car-next').disabled = i === n - 1;
      if (announce && o.say) { o.say.textContent = ''; var t = o.slides[i].label + ', ' + (i + 1) + ' of ' + n; setTimeout(function () { o.say.textContent = t; }, 30); }
      if (o.onChange) o.onChange(o.slides[i].id, i);
    }
    C.go = function (k, announce) { k = Math.max(0, Math.min(n - 1, k)); if (k === i && !announce) { paint(false); return; } i = k; paint(announce !== false); };
    C.index = function () { return i; };
    C.id = function () { return o.slides[i].id; };
    el.querySelector('.car-prev').addEventListener('click', function () { C.go(i - 1); });
    el.querySelector('.car-next').addEventListener('click', function () { C.go(i + 1); });
    dots.addEventListener('click', function (e) { var d = e.target.closest('[data-dot]'); if (d) C.go(+d.getAttribute('data-dot')); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); C.go(i - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); C.go(i + 1); }
    });
    // swipe: a pointer drag of 40 px or more; a drag never counts as a tap on the banner
    var x0 = null, y0 = 0, moved = false;
    view.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; moved = false; });
    view.addEventListener('pointermove', function (e) {
      if (x0 == null) return;
      var dx = e.clientX - x0;
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - y0)) { moved = true; if (!still()) { track.style.transition = 'none'; track.style.transform = 'translateX(calc(' + (-100 * i) + '% + ' + dx + 'px))'; } }
    });
    function end(e) {
      if (x0 == null) return;
      var dx = e.clientX - x0;
      x0 = null;
      if (moved && Math.abs(dx) >= 40) C.go(i + (dx < 0 ? 1 : -1)); else paint(false);
    }
    view.addEventListener('pointerup', end);
    view.addEventListener('pointercancel', function () { x0 = null; paint(false); });
    view.addEventListener('click', function (e) {
      if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); return; }
      if (e.target.closest('.nopick')) return;   // a button of its own on the slide (the world's (?) help)
      var b = e.target.closest('.car-slide');
      if (b && +b.getAttribute('data-k') === i && o.onPick) o.onPick(o.slides[i].id);
    }, true);
    paint(false);
    return C;
  };
})(typeof window !== 'undefined' ? window : globalThis);
