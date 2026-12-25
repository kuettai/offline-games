// Pip Rails UI, part 7: the Library (every icon on the map and every card, and what each one does). The same key is
// shown at the end of How to play.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, A = U.A, $ = U.$, D = R.DATA;
  function ic(inner, vb) { return '<svg class="ic-k" viewBox="' + (vb || '-0.6 -0.6 1.2 1.2') + '" aria-hidden="true">' + inner + '</svg>'; }
  function row(icon, name, text) { return '<li><span class="k-ic">' + icon + '</span><span class="k-t"><b>' + name + '</b> ' + text + '</span></li>'; }
  function startIc(col) { return ic('<circle r="0.42" fill="#fff" stroke="' + A.LINE[col] + '" stroke-width="0.12"/>' + A.shape(R.MAP.stops[R.MAP.starts[col]].sym, 0, 0, 0.55, 0.05)); }
  // A small worked example of Jalan-Jalan to a landmark: end of the line -> landmark -> any stop, two stretches.
  function tourSvg() {
    return '<svg class="k-tour" viewBox="-0.6 -0.7 4.2 1.4" role="img" aria-label="Example: from the end of your line to a landmark, then one more stretch to any stop">' +
      '<path d="M0 0H3" stroke="#8d8a7e" stroke-width="0.05" stroke-dasharray="0.02 0.13" stroke-linecap="round"/>' +
      '<path d="M-0.5 0H0" stroke="' + A.LINE.green + '" stroke-width="0.17" stroke-linecap="round"/>' +
      '<path d="M0 0H1.5M1.5 0H3" stroke="' + A.LINE.green + '" stroke-width="0.17" stroke-linecap="round" stroke-dasharray="0.25 0.12"/>' +
      A.shape('w', 0, 0, 0.5, 0.05) + '<circle cx="1.5" cy="0" r="0.36" fill="#fff" stroke="' + A.INK + '" stroke-width="0.05"/>' + A.landmark('towers', 1.5, 0, 0.56) + A.shape('d', 3, 0, 0.5, 0.05) +
      '<text x="0.75" y="-0.32" font-size="0.24" text-anchor="middle" fill="' + A.INK + '" font-weight="700">1</text><text x="2.25" y="-0.32" font-size="0.24" text-anchor="middle" fill="' + A.INK + '" font-weight="700">2</text></svg>';
  }
  // A small picture of a flyover used both ways: the blue line hops over the orange one at the bridge.
  function flySvg() {
    var seg = function (x1, y1, x2, y2, c, w) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>'; };
    return '<svg class="k-fly" viewBox="-1.3 -0.65 2.6 1.3" role="img" aria-label="Example: two lines cross at a flyover; the second hops over the first">' +
      seg(-1.1, -0.5, 1.1, 0.5, '#8d8a7e', 0.04) + seg(-1.1, 0.5, 1.1, -0.5, '#8d8a7e', 0.04) + A.flyover(0, 0, 1) +
      seg(-1.1, -0.5, 1.1, 0.5, A.LINE.orange, 0.17) + seg(-1.1, 0.5, 1.1, -0.5, A.LINE.blue, 0.17) +
      seg(-0.28, 0.2, 0.34, -0.08, A.INK, 0.3).replace('stroke-width', 'stroke-opacity=".3" stroke-width') + seg(-0.31, 0.14, 0.31, -0.14, '#fff', 0.36) + seg(-0.31, 0.14, 0.31, -0.14, A.LINE.blue, 0.17) +
      '<text x="0" y="0.6" font-size="0.22" font-weight="700" text-anchor="middle" fill="' + A.INK + '">+' + R.FLY[2] + ' both ways</text></svg>';
  }
  U.keyHTML = function () {
    var h = '<h3>On the map</h3><ul class="key">';
    R.SHAPES.forEach(function (t) { h += row(ic(A.shape(t, 0, 0, 0.9, 0.08)), D.shapeNames[t], 'stop. A ' + D.shapeNames[t] + ' card goes here. 11 on the map.'); });
    h += row(ic('<circle r="0.5" fill="#fff" stroke="' + A.INK + '" stroke-width="0.07"/>' + A.landmark('towers', 0, 0, 0.78)), 'Landmark', 'any card goes here, no shape needed. +2 for each line that visits it. Jalan-Jalan to a landmark gives one more stretch (below).');
    h += row(D.landmarks.map(function (m) { return ic('<circle r="0.5" fill="#fff" stroke="' + A.INK + '" stroke-width="0.07"/>' + A.landmark(m.id, 0, 0, 0.78)); }).join(''), 'The 8 landmarks',
      D.landmarks.map(function (m) { return m.name; }).join(', ') + '.');
    h += row(ic('<rect x="-0.52" y="-0.52" width="1.04" height="1.04" rx="0.2" fill="#fff6d6" stroke="' + A.INK + '" stroke-width="0.06"/><path d="M-0.18 0.3V-0.25l.08-.2l.08.2V0.3M0.1 0.3V-0.25l.08-.2l.08.2V0.3" fill="#c9ced6" stroke="' + A.INK + '" stroke-width="0.03"/>'), 'KL Sentral', 'the big centre stop. Any card goes here. A line goes in once and out once (a Simpang may add one more way out). It is a district and a stop.');
    h += row(startIc('blue') + startIc('green') + startIc('orange') + startIc('purple'), 'Start stops', 'a ring in a pencil colour. That colour\u2019s line starts here. Other lines may pass it as a normal stop.');
    h += row(ic('<path d="M-0.55 0H0.55" stroke="#8d8a7e" stroke-width="0.06" stroke-dasharray="0.02 0.13" stroke-linecap="round"/>'), 'Dotted guide', 'track goes only along these, in a straight line, to the next stop.');
    h += row(ic('<path d="M-0.55 0H0.55" stroke="#8d8a7e" stroke-width="0.06" stroke-dasharray="0.02 0.13" stroke-linecap="round"/><circle r="0.16" fill="#fff" stroke="#c9c2ab" stroke-width="0.04"/>'), 'Gap', 'an empty point, no stop. Track runs straight through it to the next stop. Two tracks may not cross at a gap (unless it has a flyover).');
    h += row(ic(A.flyover(0, 0, 1.6)), 'Flyover', 'two lines may cross here. ' + R.FLY[1] + ' points for one, ' + R.FLY[2] + ' for both ways. A teal bridge, in a square between 4 points or on a gap. Nowhere else may tracks cross. The second line hops over the first.' + flySvg());
    h += row(ic('<rect x="-0.5" y="-0.5" width="1" height="1" fill="#e9dcc0"/><path d="M-0.5 -0.5V0.5" stroke="#e2a72e" stroke-width="0.07"/>'), 'Districts', 'yellow borders. The 4 corners (Langkawi, Kota Bharu, Melaka, Johor Bahru) are one stop each.');
    h += '</ul><h3>The cards</h3><ul class="key">';
    h += row(A.cardSvg({ kind: 'local', t: 'd' }, 'k-card'), 'Local', 'yellow top. 6 cards: the 4 shapes, Jalan-Jalan and Simpang.');
    h += row(A.cardSvg({ kind: 'express', t: 'd' }, 'k-card'), 'Express', 'red roof. 5 cards: the 4 shapes and Jalan-Jalan. The round ends after the 5th Express card.');
    h += row(A.cardSvg({ kind: 'local', t: 'k' }, 'k-card'), 'A shape card', 'draw one stretch to the next stop with that shape (or a landmark, or KL Sentral).');
    h += row(A.cardSvg({ kind: 'express', t: 'any' }, 'k-card'), 'Jalan-Jalan', 'pick one: <b>go anywhere</b>: one stretch to any stop. Or <b>landmark tour</b>: one stretch to a landmark, then one more stretch from that landmark, to any stop. Two stretches from one card.' + tourSvg());
    h += row(A.cardSvg({ kind: 'local', t: 'branch' }, 'k-card'), 'Simpang', 'the next card is flipped at once. Its stretch may leave from any stop of this line, so the line gets a third end.');
    return h + '</ul>';
  };
  var libFrom = 'v-home';
  U.openLib = function () {
    libFrom = U.view === 'v-lib' ? libFrom : U.view;
    U.close('menu');
    if (!$('lib-key').innerHTML) $('lib-key').innerHTML = U.keyHTML();
    U.show('v-lib', libFrom);
  };
  U.libBack = function () { U.show(libFrom); if (libFrom === 'v-home') U.home(); else U.refresh(); };
  U.fillHowKey = function () { if (!$('how-key').innerHTML) $('how-key').innerHTML = U.keyHTML(); };
})(typeof window !== 'undefined' ? window : globalThis);
