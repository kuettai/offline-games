// RPG UI: the route map's fog (rules.fog, engine/route.js RPG.inView) and gate stubs (map.boards).
// Fog: a board-wide mist with soft holes round each place in view (an SVG mask; ui/route-fx.js grows new holes);
// the board's goal and a town not in view yet show as faint silhouettes. Gates: the far end of a gate link, drawn as a
// pill at the board edge (boards.X.gates[pid].at); tap it like a place to walk to the other board.
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI;
  var HOLE = 54;
  ui.routeFog = {
    HOLE: HOLE,
    layer: function (D, S, M, G, vis) {
      var K = root.RPGArt, A = ui.art, s = '<defs><filter id="mp-fogblur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>' +
        '<pattern id="mp-fogpat" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" class="mp-fog-a"/><circle cx="15" cy="18" r="13" class="mp-fog-b"/><circle cx="45" cy="44" r="16" class="mp-fog-b"/></pattern>' +
        '<mask id="mp-fogmask" maskUnits="userSpaceOnUse" x="0" y="0" width="' + G.W + '" height="' + G.H + '"><rect width="' + G.W + '" height="' + G.H + '" fill="#fff"/><g filter="url(#mp-fogblur)">';
      vis.forEach(function (p) { var c = G.xy(M.places[p]); s += '<circle data-hole="' + p + '" cx="' + c[0] + '" cy="' + c[1] + '" r="' + HOLE + '" fill="#000"/>'; });
      s += '</g></mask></defs><rect class="mp-fog" width="' + G.W + '" height="' + G.H + '" fill="url(#mp-fogpat)" mask="url(#mp-fogmask)"/>';
      // silhouettes: the board's goal (else the map's boss place) and towns, while not in view
      var goal = G.board ? M.boards[G.board].goal : M.boss;
      RPG.keys(M.places).forEach(function (p) {
        var P = M.places[p];
        if (vis.indexOf(p) >= 0 || (G.board && P.board !== G.board) || !(p === goal || P.kind === 'town')) return;
        var c = G.xy(P);
        s += '<g class="mp-ghost" data-ghost="' + p + '" aria-hidden="true"><circle cx="' + c[0] + '" cy="' + c[1] + '" r="18"/>' +
          '<g transform="translate(' + (c[0] - 22) + ' ' + (c[1] - 22) + ') scale(.733)" opacity=".55">' + K.badge(K.P.white, (A.place[P.kind] || A.place.unknown)()) + '</g>' +
          '<text x="' + c[0] + '" y="' + (c[1] > G.H - 50 ? c[1] - 28 : c[1] + 40) + '" class="mp-lbl" text-anchor="middle">' + ui.esc(P.name) + '</text></g>';
      });
      return s;
    },
    gates: function (D, S, M, G, next, sel) {
      var B = M.boards[G.board], s = '';
      RPG.gateLinks(M).forEach(function (l) {
        var mine = M.places[l[0]].board === G.board ? l[0] : l[1], far = mine === l[0] ? l[1] : l[0], g = B.gates && B.gates[far];
        if (!g || !RPG.inView(D, S, mine)) return;
        var c = G.at(g.at), can = next.indexOf(far) >= 0, w = Math.max(96, g.text.length * 7 + 20);
        s += '<g class="mp mp-gate' + (can ? ' can' : '') + (sel === far ? ' sel' : '') + '" data-place="' + far + '"' + (can ? ' role="button" tabindex="0"' : '') +
          ' aria-label="' + ui.esc(g.text + (can ? ', you can go here' : ', not open yet')) + '">' +
          '<rect x="' + (c[0] - w / 2) + '" y="' + (c[1] - 14) + '" width="' + w + '" height="28" rx="14"/><text x="' + c[0] + '" y="' + (c[1] + 4.5) + '" text-anchor="middle" class="mp-lbl">' + ui.esc(g.text) + '</text></g>';
        var m = G.xy(M.places[mine]);
        s = '<path class="mp-gatepath" d="M' + m[0] + ' ' + m[1] + 'L' + c[0] + ' ' + c[1] + '"/>' + s;
      });
      return s;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
