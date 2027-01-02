// RPG UI fx: the route map's reveals (star-route-boards DESIGN 3). After each map draw it compares what is in view
// with the last draw (kept in memory only, so a reload shows the settled map): new places pop in and their fog holes
// grow; a job's spot that comes into view gets its ring drawn round and a line read out; a walk onto another board
// slides the new board in (down or up) under a banner. Reduced motion or Effects off (ui.calm): no motion, same words.
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var mem = null;
  function list(svg, sel, attr) { return Array.prototype.map.call(svg.querySelectorAll(sel), function (e) { return e.getAttribute(attr); }); }
  function grow(svg, pids) {
    var R = ui.routeFog ? ui.routeFog.HOLE : 54, holes = pids.map(function (p) { return svg.querySelector('[data-hole="' + p + '"]'); }).filter(Boolean), t0 = null;
    if (!holes.length) return;
    holes.forEach(function (h) { h.setAttribute('r', '0'); });
    (function step(ts) {
      if (t0 == null) t0 = ts;
      var done = true;
      holes.forEach(function (h, i) {
        var u = Math.max(0, Math.min(1, (ts - t0 - i * 80) / 600)), e = u * u * (3 - 2 * u);
        h.setAttribute('r', (R * e).toFixed(1));
        if (u < 1) done = false;
      });
      if (!done && h0()) root.requestAnimationFrame(step);
      else holes.forEach(function (h) { h.setAttribute('r', String(R)); });
    })(root.performance ? root.performance.now() : 0);
    function h0() { return holes[0].isConnected; }
  }
  function banner(box, text, sub) {
    var b = doc.createElement('div');
    b.className = 'mp-banner';
    b.setAttribute('aria-hidden', 'true');
    b.innerHTML = '<b>' + ui.esc(text) + '</b>' + (sub ? '<small>' + ui.esc(sub) + '</small>' : '');
    b.style.top = (box.scrollTop + 14) + 'px';   // a board box scrolls: keep the banner in sight
    box.appendChild(b);
    root.setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 2400);
  }
  ui.routeFx = {
    reset: function () { mem = null; },
    after: function (box, M, bd) {
      var svg = box.querySelector('svg'), D = ui.D, S = ui.S, calm = ui.calm();
      if (!svg) return;
      var view = list(svg, '.mp[data-place]:not(.mp-gate)', 'data-place'), rings = list(svg, '[data-ring]', 'data-ring');
      var was = mem;
      mem = { map: M.id, board: bd, view: view, rings: rings };
      if (!was || was.map !== M.id) return;   // first draw of this map (a load, a new chapter): nothing to reveal
      if (was.board !== bd && M.boards && bd && was.board) {
        var names = RPG.keys(M.boards || {}), down = names.indexOf(bd) > names.indexOf(was.board), Bd = M.boards[bd];
        ui.say(Bd.name + '. Board ' + (names.indexOf(bd) + 1) + ' of ' + names.length + '.');
        if (calm) return;
        box.classList.remove('mp-in-down', 'mp-in-up'); void box.offsetWidth;
        box.classList.add(down ? 'mp-in-down' : 'mp-in-up');
        banner(box, Bd.name, 'Board ' + (names.indexOf(bd) + 1) + ' of ' + names.length + (down ? ' · going down' : ''));
        return;
      }
      var fresh = view.filter(function (p) { return was.view.indexOf(p) < 0; }), newRings = rings.filter(function (p) { return was.rings.indexOf(p) < 0; });
      newRings.forEach(function (p) {
        var j = RPG.jobRings(D, S).filter(function (r) { return r.place === p; })[0], msg = 'Job spot found: ' + M.places[p].name + (j ? ' (' + D.jobs[j.job].name + ')' : '');
        ui.toast(msg); ui.say(msg);
      });
      if (calm) return;
      fresh.forEach(function (p, i) { var g = svg.querySelector('.mp[data-place="' + p + '"]'); if (g) { g.classList.add('mp-pop'); g.style.animationDelay = (200 + i * 100) + 'ms'; } });
      newRings.forEach(function (p) { var c = svg.querySelector('[data-ring="' + p + '"]'); if (c) c.classList.add('mp-ring-in'); });
      grow(svg, fresh);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
