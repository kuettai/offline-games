// Pip Tints: the picture view. One SVG: a path per region, a number on each region left, zoom and pan by the
// SVG viewBox (so lines and numbers stay sharp at any zoom). Pointers: a tap fills; a drag that starts on a
// grey spot (the chosen number) paints every grey spot it crosses; any other one-finger drag moves the picture;
// two fingers zoom and move. Mouse wheel zooms at the pointer. Up to 10x, or the picture's own zoom (big pictures). Numbers too small to read are hidden until you zoom.
//   var v = PipTintsView.create(stage, svg, { canPaint(r), onTap(r, x, y), onPaint(r, x, y), onView() })
//   v.set(pic, lay, filled), v.fill(r, x, y), v.sel(num, filled), v.flash(r), v.focus(r), v.fit(), v.zoomBy(f)
//   v.reveal(order, done)
(function (root) {
  'use strict';
  var PT = root.PipTints, NS = 'http://www.w3.org/2000/svg', SMAX = 10, MIN_PX = 7, TAP_PX = 9;
  function el(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; }
  function fxOn() { return !(root.FX && root.FX.on && !root.FX.on()) && !(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  function create(stage, svg, o) {
    var pic = null, lay = null, paths = [], nums = [], shown = [], numG, fxG, cpN = 0;
    var s = 1, vx = 0, vy = 0, raf = 0, tween = 0, smax = SMAX;
    var ptrs = {}, g = null;

    function vw() { return pic.w / s; }
    function vh() { return pic.h / s; }
    function clamp() {
      s = Math.max(1, Math.min(smax, s));
      vx = Math.max(0, Math.min(pic.w - vw(), vx));
      vy = Math.max(0, Math.min(pic.h - vh(), vy));
    }
    function draw() {
      raf = 0;
      if (!pic) return;
      svg.setAttribute('viewBox', vx.toFixed(2) + ' ' + vy.toFixed(2) + ' ' + vw().toFixed(2) + ' ' + vh().toFixed(2));
      var u = (svg.getBoundingClientRect().width || 300) / vw();
      for (var i = 0; i < nums.length; i++) {
        var on = !!nums[i] && lay.ls[i] * u >= MIN_PX;
        if (on !== shown[i]) { shown[i] = on; if (nums[i]) nums[i].style.display = on ? '' : 'none'; }
      }
      if (o.onView) o.onView(s);
    }
    function later() { if (!raf) raf = requestAnimationFrame(draw); }
    function toPic(cx, cy) {
      var b = svg.getBoundingClientRect();
      return [vx + (cx - b.left) / (b.width || 1) * vw(), vy + (cy - b.top) / (b.height || 1) * vh()];
    }
    function regionAt(cx, cy) {
      var p = toPic(cx, cy), r = PT.at(lay, p[0], p[1]);
      return { r: r, x: p[0], y: p[1] };
    }
    // zoom so the picture point (px, py) stays under the screen point (cx, cy)
    function zoomAt(ns, cx, cy) {
      var p = toPic(cx, cy), b = svg.getBoundingClientRect();
      s = Math.max(1, Math.min(smax, ns));
      vx = p[0] - (cx - b.left) / (b.width || 1) * vw();
      vy = p[1] - (cy - b.top) / (b.height || 1) * vh();
      clamp(); later();
    }
    function zoomBy(f) { var b = svg.getBoundingClientRect(); zoomAt(s * f, b.left + b.width / 2, b.top + b.height / 2); }
    // glide to zoom ns centred on (px, py)
    function glide(ns, px, py) {
      cancelAnimationFrame(tween);
      var s0 = s, x0 = vx + vw() / 2, y0 = vy + vh() / 2, t0 = performance.now(), D = fxOn() ? 380 : 0;
      ns = Math.max(1, Math.min(smax, ns));
      (function step(t) {
        var k = D ? Math.max(0, Math.min(1, (t - t0) / D)) : 1, e = 1 - Math.pow(1 - k, 3);
        s = s0 + (ns - s0) * e;
        var cx = x0 + (px - x0) * e, cy = y0 + (py - y0) * e;
        vx = cx - vw() / 2; vy = cy - vh() / 2; clamp(); draw();
        if (k < 1) tween = requestAnimationFrame(step);
      })(t0);
    }

    function set(p, l, filled) {
      pic = p; lay = l; s = 1; vx = 0; vy = 0; smax = p.zoom || SMAX;
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.classList.remove('done');
      var defs = el('defs', {}), cp = el('clipPath', { id: 'pt-frame' });
      cp.appendChild(el('rect', { x: 0, y: 0, width: p.w, height: p.h }));
      defs.appendChild(cp); svg.appendChild(defs);
      var rg = el('g', { 'class': 'regions', 'clip-path': 'url(#pt-frame)' });
      paths = []; nums = []; shown = [];
      p.shapes.forEach(function (sh, i) {
        var e = el('path', { d: PT.path(sh[1]), 'class': 'r', 'data-r': i, 'data-n': sh[0] + 1 });
        if (filled[i]) { e.classList.add('f'); e.style.fill = e.style.stroke = p.colors[sh[0]]; }
        rg.appendChild(e); paths.push(e);
      });
      svg.appendChild(rg);
      fxG = el('g', { 'class': 'fx', 'clip-path': 'url(#pt-frame)' });
      svg.appendChild(fxG);
      numG = el('g', { 'class': 'nums', 'aria-hidden': 'true' });
      p.shapes.forEach(function (sh, i) {
        if (filled[i] || !l.ls[i]) { nums.push(null); shown.push(false); return; }
        var t = el('text', { x: l.lx[i].toFixed(1), y: l.ly[i].toFixed(1), 'font-size': Math.min(12, l.ls[i]).toFixed(2), 'data-r': i });
        t.textContent = String(sh[0] + 1);
        numG.appendChild(t); nums.push(t); shown.push(true);
      });
      svg.appendChild(numG);
      draw();
    }
    // fill region r; the colour pours out from (x, y) when effects are on
    function fill(r, x, y) {
      var e = paths[r], c = pic.colors[pic.shapes[r][0]];
      e.classList.remove('on');
      if (nums[r]) { nums[r].parentNode.removeChild(nums[r]); nums[r] = null; }
      if (fxOn() && x != null) {
        var id = 'pt-cp' + (cpN++), cp = el('clipPath', { id: id });
        cp.appendChild(el('path', { d: e.getAttribute('d') }));
        svg.firstChild.appendChild(cp);
        var bb = e.getBBox(), R = Math.hypot(Math.max(x - bb.x, bb.x + bb.width - x), Math.max(y - bb.y, bb.y + bb.height - y)) + 1;
        var dot = el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 0.1, fill: c, 'clip-path': 'url(#' + id + ')' });
        fxG.appendChild(dot);
        var t0 = performance.now(), D = 260 + Math.min(220, R * 6);
        (function grow(t) {
          var k = Math.max(0, Math.min(1, (t - t0) / D)), q = 1 - Math.pow(1 - k, 2);
          dot.setAttribute('r', (R * q + 0.1).toFixed(2));
          if (k < 1) requestAnimationFrame(grow);
          else { e.classList.add('f'); e.style.fill = e.style.stroke = c; dot.remove(); cp.remove(); }
        })(t0);
      } else { e.classList.add('f'); e.style.fill = e.style.stroke = c; }
    }
    function sel(num, filled) {
      for (var i = 0; i < paths.length; i++) paths[i].classList.toggle('on', !filled[i] && pic.shapes[i][0] + 1 === num);
    }
    function flash(r) {
      var e = paths[r]; if (!e) return;
      e.classList.remove('no'); void e.getBBox(); e.classList.add('no');
      setTimeout(function () { e.classList.remove('no'); }, 450);
    }
    // a hint: glide to region r, big enough to read its number, and make it blink
    function focus(r) {
      var u = (svg.getBoundingClientRect().width || 300) / pic.w, want = 18 / (Math.min(12, lay.ls[r]) * u);
      glide(Math.max(s, Math.min(smax, want)), lay.lx[r], lay.ly[r]);
      var e = paths[r]; e.classList.remove('hint'); void e.getBBox(); e.classList.add('hint');
      setTimeout(function () { e.classList.remove('hint'); }, 2600);
    }
    function fit() { glide(1, pic.w / 2, pic.h / 2); }
    // the done reveal: lines and numbers go, then the picture fills again in the order it was coloured
    function reveal(order, done) {
      fit();
      svg.classList.add('done');
      if (!fxOn()) { done(); return; }
      var list = order.slice(), seen = {};
      list.forEach(function (r) { seen[r] = 1; });
      for (var i = 0; i < paths.length; i++) if (!seen[i]) list.unshift(i);   // free bits first
      paths.forEach(function (e) { e.classList.add('blank'); });
      var t0 = performance.now(), D = Math.min(2600, 700 + list.length * 16), k0 = 0;
      (function step(t) {
        var k = Math.max(0, Math.min(list.length, Math.ceil((t - t0) / D * list.length)));
        for (; k0 < k; k0++) paths[list[k0]].classList.remove('blank');
        if (k0 < list.length) requestAnimationFrame(step); else setTimeout(done, 350);
      })(t0);
    }

    // ---- pointers ----
    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    function two() { var k = Object.keys(ptrs); return [ptrs[k[0]], ptrs[k[1]]]; }
    stage.addEventListener('pointerdown', function (e) {
      if (!pic) return;
      cancelAnimationFrame(tween);
      try { stage.setPointerCapture(e.pointerId); } catch (x) { /* not capturable */ }
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var n = Object.keys(ptrs).length;
      if (n === 1) {
        var h = regionAt(e.clientX, e.clientY);
        g = { mode: 'press', x: e.clientX, y: e.clientY, vx: vx, vy: vy, r: h.r, px: h.x, py: h.y, paint: o.canPaint(h.r) };
      } else if (n === 2) {
        var p = two(), mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
        g = { mode: 'pinch', d0: dist(p[0], p[1]) || 1, s0: s, p0: toPic(mx, my) };
      }
      e.preventDefault();
    });
    stage.addEventListener('pointermove', function (e) {
      if (!ptrs[e.pointerId] || !g) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var b = svg.getBoundingClientRect();
      if (g.mode === 'pinch') {
        var p = two(); if (!p[1]) return;
        var mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
        s = Math.max(1, Math.min(smax, g.s0 * dist(p[0], p[1]) / g.d0));
        vx = g.p0[0] - (mx - b.left) / b.width * vw(); vy = g.p0[1] - (my - b.top) / b.height * vh();
        clamp(); later(); return;
      }
      var moved = Math.hypot(e.clientX - g.x, e.clientY - g.y);
      if (g.mode === 'press' && moved > TAP_PX) {
        g.mode = g.paint ? 'paint' : 'pan';
        if (g.mode === 'paint') o.onPaint(g.r, g.px, g.py);
      }
      if (g.mode === 'pan') {
        vx = g.vx - (e.clientX - g.x) / b.width * vw(); vy = g.vy - (e.clientY - g.y) / b.height * vh();
        clamp(); later();
      } else if (g.mode === 'paint') {
        var h = regionAt(e.clientX, e.clientY);
        if (h.r >= 0 && o.canPaint(h.r)) o.onPaint(h.r, h.x, h.y);
      }
    });
    function up(e) {
      if (!ptrs[e.pointerId]) return;
      delete ptrs[e.pointerId];
      var n = Object.keys(ptrs).length;
      if (g && g.mode === 'press' && n === 0 && e.type === 'pointerup') o.onTap(g.r, g.px, g.py);
      if (n === 0) g = null;
      else if (g && g.mode === 'pinch') { var k = Object.keys(ptrs)[0]; g = { mode: 'pan', x: ptrs[k].x, y: ptrs[k].y, vx: vx, vy: vy }; }
    }
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', function (e) {
      if (!pic) return;
      e.preventDefault();
      zoomAt(s * Math.pow(1.0018, -e.deltaY), e.clientX, e.clientY);
    }, { passive: false });
    root.addEventListener('resize', later);

    return {
      set: set, fill: fill, sel: sel, flash: flash, focus: focus, fit: fit, reveal: reveal,
      zoomBy: zoomBy, scale: function () { return s; }, maxZoom: function () { return smax; },
      pan: function (dx, dy) { vx += dx * vw(); vy += dy * vh(); clamp(); later(); }
    };
  }

  // A small still picture (the picker's cards): filled regions in colour, the rest as faint lines.
  function thumb(pic, filled) {
    var svg = el('svg', { viewBox: '0 0 ' + pic.w + ' ' + pic.h, 'class': 'thumb', 'aria-hidden': 'true' });
    pic.shapes.forEach(function (sh, i) {
      var f = !filled || filled[i];
      svg.appendChild(el('path', { d: PT.path(sh[1]), fill: f ? pic.colors[sh[0]] : '#fff', stroke: f ? pic.colors[sh[0]] : '#c3c6cc', 'stroke-width': 0.5 }));
    });
    return svg;
  }

  root.PipTintsView = { create: create, thumb: thumb, SMAX: SMAX };
})(window);
