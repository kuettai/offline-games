// Chinese Chess openings: the board view. The same paper board, points and discs as the game (xiangqi.css), turned
// round for a Black defence (Black at the bottom). Marks: lit pieces (gold ring), points (blue dot), arrows (can take /
// guards / can go / looks at; a horse's arrow bends through its leg), last move, Try it's pick and targets and hint.
// Knows no opening; xiangqi-openings-walk.js drives it.
(function () {
  'use strict';
  var X = window.Xiangqi, XO = window.XiangqiOpenings, ART = window.XiangqiArt;
  var SIDE = { r: 'Red', b: 'Black' };
  var KIND = { hit: 'can take', guard: 'guards', path: 'can go to', look: 'looks at' };

  function lines(turned) {
    var P = function (c, r) { return (5 + 10 * c) + ',' + (5 + 10 * r); }, d = '', mk = '', i;
    for (i = 0; i < 10; i++) d += 'M' + P(0, i) + 'H85';
    for (i = 1; i < 8; i++) d += 'M' + P(i, 0) + 'V45M' + P(i, 5) + 'V95';
    d += 'M' + P(3, 0) + 'L' + P(5, 2) + 'M' + P(5, 0) + 'L' + P(3, 2) + 'M' + P(3, 7) + 'L' + P(5, 9) + 'M' + P(5, 7) + 'L' + P(3, 9);
    [[1, 2], [7, 2], [1, 7], [7, 7], [0, 3], [2, 3], [4, 3], [6, 3], [8, 3], [0, 6], [2, 6], [4, 6], [6, 6], [8, 6]].forEach(function (p) {
      var x = 5 + 10 * p[0], y = 5 + 10 * p[1];
      [-1, 1].forEach(function (sx) {
        if ((p[0] === 0 && sx < 0) || (p[0] === 8 && sx > 0)) return;
        [-1, 1].forEach(function (sy) { mk += 'M' + (x + sx * 3.4) + ',' + (y + sy * 1.2) + 'H' + (x + sx * 1.2) + 'V' + (y + sy * 3.4); });
      });
    });
    var a = turned ? '\u6f22\u3000\u754c' : '\u695a\u3000\u6cb3', b = turned ? '\u695a\u3000\u6cb3' : '\u6f22\u3000\u754c';
    return '<svg class="lines" viewBox="0 0 90 100" aria-hidden="true"><rect class="ln frame" x="5" y="5" width="80" height="90"/>' +
      '<path class="ln" d="' + d + '"/><path class="ln mk" d="' + mk + '"/>' +
      '<text x="25" y="51.8" text-anchor="middle">' + a + '</text><text x="65" y="51.8" text-anchor="middle">' + b + '</text></svg>';
  }
  function disc(p) {
    var el = document.createElement('span');
    el.className = 'pc ' + X.side(p);
    el.dataset.p = p;
    el.innerHTML = '<i></i>' + (ART ? ART.use(p.toLowerCase()) : '');
    el.firstChild.textContent = X.GLYPH[p];
    el.setAttribute('aria-hidden', 'true');
    return el;
  }
  function pname(p) { return SIDE[X.side(p)] + ' ' + X.NAME[p.toLowerCase()]; }
  var n2 = function (v) { return v.toFixed(2); };
  // One arrow as SVG: a pale case, the line (+ head for take / go, a round cap for guards), revealed by a mask.
  function arrow(board, a, view, k) {
    var pts = XO.route(board, a, view), d = 'M' + pts.map(function (p) { return n2(p[0]) + ' ' + n2(p[1]); }).join('L');
    var e = pts[pts.length - 1], q = pts[pts.length - 2], L = Math.hypot(e[0] - q[0], e[1] - q[1]);
    var ux = (e[0] - q[0]) / L, uy = (e[1] - q[1]) / L, hx = -uy * 1.9, hy = ux * 1.9, head = '', cap = '';
    if (a[2] === 'hit' || a[2] === 'path') {
      head = 'M' + n2(e[0] - ux * 2.6 + hx) + ' ' + n2(e[1] - uy * 2.6 + hy) + 'L' + n2(e[0]) + ' ' + n2(e[1]) + 'L' + n2(e[0] - ux * 2.6 - hx) + ' ' + n2(e[1] - uy * 2.6 - hy);
    }
    if (a[2] === 'guard') cap = '<circle class="cap" cx="' + n2(e[0] + ux * 0.6) + '" cy="' + n2(e[1] + uy * 0.6) + '" r="1.5"/>';
    return '<mask id="xo-m' + k + '" style="--i:' + k + '" maskUnits="userSpaceOnUse" x="0" y="0" width="90" height="100"><path class="mk-p" d="' + d + '" pathLength="1"/>' +
      '<circle class="mk-e" cx="' + n2(e[0]) + '" cy="' + n2(e[1]) + '" r="4"/></mask>' +
      '<g class="xo-ar ' + a[2] + '" mask="url(#xo-m' + k + ')" style="--i:' + k + '"><path class="case" d="' + d + head + '"/><path class="ln2" d="' + d + head + '"/>' + cap + '</g>';
  }

  function mount(el) {
    el.innerHTML = lines(false);
    if (ART && !document.querySelector('.xqm-sprite')) document.body.insertAdjacentHTML('afterbegin', ART.sprite());
    var arrows = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    arrows.setAttribute('class', 'arrows'); arrows.setAttribute('viewBox', '0 0 90 100'); arrows.setAttribute('aria-hidden', 'true');
    el.appendChild(arrows);
    var pts = [], turned = false;
    for (var i = 0; i < 90; i++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pt'; b.tabIndex = -1; b.dataset.i = String(i);
      el.appendChild(b); pts.push(b);
    }
    var cv = document.createElement('canvas');
    cv.className = 'xo-fx'; cv.setAttribute('aria-hidden', 'true');
    el.appendChild(cv);
    var view = function (i) { return turned ? 89 - i : i; };
    var place = function () {
      el.firstChild.outerHTML = lines(turned);
      pts.forEach(function (pt, i) { var v = view(i); pt.style.left = (v % 9) * 100 / 9 + '%'; pt.style.top = Math.floor(v / 9) * 10 + '%'; });
    };
    place();
    var V = {
      el: el, pts: pts, canvas: cv, focus: 85,
      view: view,
      // the point of cell i in the 90 x 100 box, as drawn
      xy: function (i) { var v = view(i); return [5 + 10 * (v % 9), 5 + 10 * Math.floor(v / 9)]; },
      turn: function (t) { if (t !== turned) { turned = t; place(); } },
      // mk: { lit: [], dots: [], arrows: [[f, t, kind]], last: [f, t], sel, tgt: [], hint, hintT, focus: bool }
      draw: function (board, mk) {
        mk = mk || {};
        var lit = mk.lit || [], dots = mk.dots || [], tg = mk.tgt || [];
        el.classList.toggle('focus', !!mk.focus && lit.length > 0);
        pts.forEach(function (pt, i) {
          var p = board[i], had = pt.firstChild;
          if (!had || had.dataset.p !== p) { pt.textContent = ''; if (p) pt.appendChild(disc(p)); }
          var t = tg.indexOf(i) >= 0, L = lit.indexOf(i) >= 0, D = dots.indexOf(i) >= 0;
          pt.className = 'pt' + (L ? ' lit' : '') + (D ? ' dot' + (p ? ' on' : '') : '') + (i === mk.sel ? ' sel' : '') +
            (t ? ' tgt' + (p ? ' cap' : '') : '') + (mk.last && (i === mk.last[0] || i === mk.last[1]) ? ' last' : '') +
            (i === mk.hint ? ' hint' : '') + (i === mk.hintT ? ' hint-t' : '');
          if (L) pt.style.setProperty('--i', lit.indexOf(i)); else pt.style.removeProperty('--i');
          if (D) pt.style.setProperty('--j', dots.indexOf(i));
          pt.tabIndex = i === V.focus ? 0 : -1;
          pt.setAttribute('aria-label', (p ? pname(p) : 'empty') + ', ' + XO.name(i) + (L ? ', marked' : '') + (D ? ', point' : '') +
            (i === mk.sel ? ', selected' : '') + (t ? (p ? ', capture' : ', move here') : '') +
            (i === mk.hint ? ', hint: move this piece' : '') + (i === mk.hintT ? ', hint: to here' : ''));
        });
        var h = (mk.arrows || []).map(function (a, k) { return arrow(board, a, view, k); }).join('');
        var key = h + turned;
        if (arrows._k !== key) { arrows.innerHTML = h; arrows._k = key; }
      },
      // Words for a screen reader: what the arrows of a step say.
      arrowText: function (board, list) {
        return (list || []).map(function (a) { var p = board[a[0]] || board[a[1]]; return (p ? pname(p) : '') + ' ' + KIND[a[2]] + ' ' + XO.name(a[1]); }).join('. ');
      },
      // Replay the step's entrance (ring pop, arrows drawing, dots popping): CSS, under .xo-in.
      reveal: function () { el.classList.remove('xo-in'); void el.offsetWidth; el.classList.add('xo-in'); },
      // Slide the disc now on `to` in from `from` (after the board is drawn). Effects only.
      slide: function (from, to, ms, delay) {
        var FX = window.FX, pc = pts[to].querySelector('.pc');
        if (!pc || !pc.animate || !FX || !FX.on() || FX.reduced()) return;
        var r0 = pts[from].getBoundingClientRect(), r1 = pts[to].getBoundingClientRect();
        pts[to].classList.add('landing');
        var a = pc.animate([{ transform: 'translate(' + (r0.left - r1.left) + 'px, ' + (r0.top - r1.top) + 'px)' },
          { transform: 'translate(0, 0) scale(1.06)', offset: 0.8 }, { transform: 'none' }],
        { duration: ms || 260, delay: delay || 0, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'backwards' });
        var done = function () { pts[to].classList.remove('landing'); };
        a.onfinish = done; a.oncancel = done;
      }
    };
    return V;
  }
  // A small still board for the list: lines and dots, moved pieces ringed gold; turned for a defence.
  function mini(o) {
    var st = XO.stateAt(o, o.moves.length), b = st.board, start = X.create().board, moved = {}, turned = o.side === 'b';
    o.moves.forEach(function (m) { moved[XO.mv(m)[1]] = 1; });
    var d = '', c = '', i;
    for (i = 0; i < 10; i++) d += 'M5,' + (5 + 10 * i) + 'H85';
    for (i = 0; i < 9; i++) d += 'M' + (5 + 10 * i) + ',5V' + (i % 8 ? '45M' + (5 + 10 * i) + ',55V95' : '95');
    for (i = 0; i < 90; i++) {
      if (!b[i]) continue;
      var v = turned ? 89 - i : i, x = 5 + 10 * (v % 9), y = 5 + 10 * Math.floor(v / 9), mv = moved[i] && b[i] !== start[i];
      c += '<circle class="' + X.side(b[i]) + (mv ? ' moved' : '') + '" cx="' + x + '" cy="' + y + '" r="' + (mv ? 4.2 : 2.6) + '"/>';
    }
    return '<svg class="xo-mini" viewBox="0 0 90 100" aria-hidden="true"><rect class="mb" width="90" height="100"/><path class="ml" d="' + d + '"/>' + c + '</svg>';
  }
  window.XQOBoard = { mount: mount, mini: mini, name: pname };
})();
