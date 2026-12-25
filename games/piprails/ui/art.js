// Pip Rails art: SVG strings for the shapes, landmarks, cards and pencils. Our own simple drawings. Drawing only.
(function (root) {
  'use strict';
  var A = {};
  var INK = '#2f3350';
  A.INK = INK;
  A.LINE = { blue: '#2f6fd6', green: '#249a55', orange: '#ee8519', purple: '#8a4fc6' };
  A.FILL = { d: '#9cbf45', k: '#f0c75a', w: '#56b7c4', b: '#e8505f' };
  function f(n) { return Math.round(n * 1000) / 1000; }

  // A station shape centred on x,y, about s across. sw: outline width.
  A.shape = function (t, x, y, s, sw) {
    var m = root.Rails && root.Rails.MAP_ID;
    if (m && m !== 'my' && A.worldShape && 'dkwb'.indexOf(t) >= 0 && t) return A.worldShape(m, t, x, y, s, sw);
    var o = ' stroke="' + INK + '" stroke-width="' + f(sw || s * 0.12) + '" stroke-linejoin="round"', h = s / 2, i, p = '';
    if (t === 'd') {   // Durian: a round fruit with spikes
      for (i = 0; i < 12; i++) {
        var a = i * Math.PI / 6, b = a + Math.PI / 12, c2 = a - Math.PI / 12;
        p += (i ? 'L' : 'M') + f(x + Math.cos(c2) * h * 0.8) + ' ' + f(y + Math.sin(c2) * h * 0.8) + 'L' + f(x + Math.cos(a) * h) + ' ' + f(y + Math.sin(a) * h) + 'L' + f(x + Math.cos(b) * h * 0.8) + ' ' + f(y + Math.sin(b) * h * 0.8);
      }
      return '<path d="' + p + 'Z" fill="' + A.FILL.d + '"' + o + '/>';
    }
    if (t === 'k') {   // Ketupat: a woven diamond
      return '<path d="M' + f(x) + ' ' + f(y - h) + 'L' + f(x + h) + ' ' + f(y) + 'L' + f(x) + ' ' + f(y + h) + 'L' + f(x - h) + ' ' + f(y) + 'Z" fill="' + A.FILL.k + '"' + o + '/>' +
        '<path d="M' + f(x - h / 2) + ' ' + f(y - h / 2) + 'L' + f(x + h / 2) + ' ' + f(y + h / 2) + 'M' + f(x + h / 2) + ' ' + f(y - h / 2) + 'L' + f(x - h / 2) + ' ' + f(y + h / 2) + '" fill="none" stroke="' + INK + '" stroke-width="' + f((sw || s * 0.12) * 0.7) + '"/>';
    }
    if (t === 'w') {   // Wau: a moon kite (pointed top, wide wings, crescent tail)
      return '<path d="M' + f(x) + ' ' + f(y - h) + 'L' + f(x + h) + ' ' + f(y - h * 0.1) + 'L' + f(x + h * 0.3) + ' ' + f(y + h * 0.15) + 'Q' + f(x + h * 0.7) + ' ' + f(y + h) + ' ' + f(x) + ' ' + f(y + h * 0.6) +
        'Q' + f(x - h * 0.7) + ' ' + f(y + h) + ' ' + f(x - h * 0.3) + ' ' + f(y + h * 0.15) + 'L' + f(x - h) + ' ' + f(y - h * 0.1) + 'Z" fill="' + A.FILL.w + '"' + o + '/>';
    }
    if (t === 'b') {   // Bunga Raya: a hibiscus, 5 petals and a yellow heart
      for (i = 0; i < 5; i++) {
        var q = i * 2 * Math.PI / 5 - Math.PI / 2;
        p += '<circle cx="' + f(x + Math.cos(q) * h * 0.52) + '" cy="' + f(y + Math.sin(q) * h * 0.52) + '" r="' + f(h * 0.48) + '"/>';
      }
      return '<g fill="' + A.FILL.b + '"' + o + '>' + p + '</g><g fill="' + A.FILL.b + '">' + p.replace(/r="([0-9.]+)"/g, function (m, r) { return 'r="' + f(+r - (sw || s * 0.12) / 2) + '"'; }) + '</g>' +
        '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(h * 0.2) + '" fill="#ffd34d" stroke="' + INK + '" stroke-width="' + f((sw || s * 0.12) * 0.6) + '"/>';
    }
    if (t === 'any') {   // Jalan-Jalan: a compass star
      for (i = 0; i < 8; i++) { var k = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? h * 0.42 : h; p += (i ? 'L' : 'M') + f(x + Math.cos(k) * rr) + ' ' + f(y + Math.sin(k) * rr); }
      return '<path d="' + p + 'Z" fill="#ffd34d"' + o + '/>';
    }
    if (t === 'branch') {   // Simpang: a fork in the track
      return '<path d="M' + f(x) + ' ' + f(y + h) + 'V' + f(y) + 'L' + f(x - h * 0.8) + ' ' + f(y - h) + 'M' + f(x) + ' ' + f(y) + 'L' + f(x + h * 0.8) + ' ' + f(y - h) + '" fill="none" stroke="' + INK + '" stroke-width="' + f(s * 0.2) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    return '';
  };

  // Landmarks: an icon in a 2 x 2 box centred on 0,0 (scaled by the caller).
  var LM = {
    castle: '<path d="M-.7 .7V-.35h.28v.2h.24v-.2h.36v.2h.24v-.2h.28V.7Z" fill="#d8b88a"/><path d="M-.15 .7V.25a.15 .15 0 0 1 .3 0V.7" fill="' + INK + '"/>',
    hill: '<path d="M-.85 .65L-.2 -.55L.85 .65Z" fill="#7fb069"/><path d="M-.55 .45L.35 -.25" stroke="' + INK + '" stroke-width=".09" fill="none"/><rect x="-.12" y="-.04" width=".2" height=".14" fill="#e8505f" transform="rotate(-38)"/>',
    mosque: '<path d="M-.55 .7V.05h1.1V.7Z" fill="#a9d6f5"/><path d="M-.42 .05a.42 .42 0 0 1 .84 0Z" fill="#6fb6e8"/><path d="M.62 .7V-.6h.16V.7Z" fill="#a9d6f5"/><path d="M0 -.42V-.58" stroke="' + INK + '" stroke-width=".07"/>',
    caves: '<path d="M-.8 .7V.05Q-.8 -.7 0 -.7Q.8 -.7 .8 .05V.7Z" fill="#b69a7a"/><path d="M-.32 .7V.2Q-.32 -.2 0 -.2Q.32 -.2 .32 .2V.7Z" fill="' + INK + '"/><path d="M-.3 .7h.6M-.22 .55h.44M-.14 .4h.28" stroke="#ffd34d" stroke-width=".08"/>',
    towers: '<path d="M-.5 .75V-.35L-.36 -.8L-.22 -.35V.75ZM.22 .75V-.35L.36 -.8L.5 -.35V.75Z" fill="#c9ced6"/><path d="M-.22 -.02H.22" stroke="' + INK + '" stroke-width=".1"/>',
    forest: '<circle cx="-.3" cy="-.1" r=".42" fill="#3f8f4e"/><circle cx=".3" cy="-.2" r=".46" fill="#57a85f"/><rect x="-.07" y=".1" width=".14" height=".62" fill="#8a6142"/>',
    fort: '<path d="M-.8 .7V-.2h.22v-.18h.2v.18h.3v-.3h.16v.3h.3v-.18h.2v.18h.22V.7Z" fill="#c98a6a"/><path d="M-.2 .7V.15a.2 .2 0 0 1 .4 0V.7" fill="' + INK + '"/>',
    peak: '<path d="M-.85 .65L-.15 -.65L.25 0L.42 -.25L.85 .65Z" fill="#8c9bb0"/><path d="M-.32 -.33L-.15 -.65L.02 -.33L-.08 -.25L-.18 -.35Z" fill="#fff"/>'
  };
  A.landmark = function (id, x, y, s) {
    var g = LM[id] || (A.WORLD_LM && A.WORLD_LM[id]) || (/^a\d$/.test(id) && A.arena ? A.arena(id.charAt(1)) : '');
    return '<g transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + f(s / 2) + ')" stroke-linejoin="round"><g stroke="' + INK + '" stroke-width=".08">' + g + '</g></g>';
  };

  // A flyover: a wide pill (not round like a stop) with a thick ink edge, a teal ring and a raised bridge inside.
  A.FLYC = '#0e8a8f';
  A.flyover = function (x, y, s) {
    return '<g class="fly-ic" transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + f(s) + ')">' +
      '<rect x="-.34" y="-.22" width=".68" height=".44" rx=".22" fill="' + A.FLYC + '" stroke="' + INK + '" stroke-width=".05"/>' +
      '<rect x="-.26" y="-.14" width=".52" height=".28" rx=".14" fill="#fff"/>' +
      '<path d="M-.2 .09V-.03H.2V.09M-.11 .09Q0 -.07 .11 .09" fill="none" stroke="#9a6b3f" stroke-width=".055" stroke-linejoin="round"/>' +
      '<path d="M-.22 -.05Q0 -.2 .22 -.05" fill="none" stroke="' + INK + '" stroke-width=".04" stroke-linecap="round"/></g>';
  };

  // A card face as a small SVG (the band shows the kind: Express red with a roof, Local yellow).
  var nClip = 0;
  A.cardSvg = function (card, cls) {
    var cid = 'cc' + (++nClip);
    var band = card.kind === 'express' ? '<path d="M0 22L30 0L60 22Z" fill="#d9483b"/>' : '<rect x="0" y="0" width="60" height="14" fill="#f0b429"/>';
    return '<svg class="' + (cls || 'cardart') + '" viewBox="0 0 60 84" aria-hidden="true"><rect x="1.5" y="1.5" width="57" height="81" rx="7" fill="#fffdf6" stroke="' + INK + '" stroke-width="3"/>' +
      '<clipPath id="' + cid + '"><rect x="1.5" y="1.5" width="57" height="81" rx="7"/></clipPath><g clip-path="url(#' + cid + ')">' + band + '</g>' + A.shape(card.t, 30, 48, 34, 2.6) + '</svg>';
  };
  A.pencil = function (col, cls) {
    return '<svg class="' + (cls || 'pencil') + '" viewBox="0 0 60 14" aria-hidden="true"><rect x="8" y="2" width="44" height="10" rx="2" fill="' + A.LINE[col] + '" stroke="' + INK + '" stroke-width="1.5"/>' +
      '<path d="M8 2L1 7L8 12Z" fill="#f2d58a" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/><rect x="52" y="2" width="6" height="10" rx="2" fill="#f4a6a6" stroke="' + INK + '" stroke-width="1.5"/></svg>';
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = A;
  else root.RailsArt = A;
})(typeof window !== 'undefined' ? window : globalThis);
