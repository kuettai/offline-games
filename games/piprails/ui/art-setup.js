// Pip Rails art, part 3: the New game banners (the 4 phone roles). Our own simple drawings, light only. Drawing only.
(function (root) {
  'use strict';
  var A = root.RailsArt, INK = A.INK, L = A.LINE;
  // a phone at x,y (w x h), with inner art drawn by fn(x, y, w, h)
  function phone(x, y, w, h, inner, tilt) {
    return '<g transform="rotate(' + (tilt || 0) + ' ' + (x + w / 2) + ' ' + (y + h / 2) + ')"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="9" fill="#fffdf6" stroke="' + INK + '" stroke-width="3"/>' +
      '<rect x="' + (x + w / 2 - 8) + '" y="' + (y + 5) + '" width="16" height="3" rx="1.5" fill="' + INK + '" opacity=".5"/>' + (inner ? inner(x + 6, y + 12, w - 12, h - 20) : '') + '</g>';
  }
  function mini(x, y, w, h, col) {   // a tiny map: dots and one drawn line
    var s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="#e9f3dc"/>';
    for (var r = 0; r < 4; r++) for (var c = 0; c < 3; c++) s += '<circle cx="' + (x + 7 + c * (w - 14) / 2) + '" cy="' + (y + 7 + r * (h - 14) / 3) + '" r="2.4" fill="#c9c2ab"/>';
    return s + '<path d="M' + (x + 7) + ' ' + (y + h - 7) + 'L' + (x + w / 2) + ' ' + (y + h / 2) + 'L' + (x + w - 7) + ' ' + (y + 7) + '" stroke="' + (col || L.orange) + '" stroke-width="4" stroke-linecap="round" fill="none"/>';
  }
  function card(x, y, s, t, kind) {   // a card face, s wide
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (s / 60) + ')">' + A.cardSvg({ kind: kind || 'express', t: t }, 'x').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</g>';
  }
  function person(x, y, col) {
    return '<circle cx="' + x + '" cy="' + y + '" r="9" fill="#f2d2b0" stroke="' + INK + '" stroke-width="2"/><path d="M' + (x - 13) + ' ' + (y + 26) + 'q13 -18 26 0Z" fill="' + col + '" stroke="' + INK + '" stroke-width="2"/>';
  }
  function bg(c1, c2) {
    return '<defs><linearGradient id="g' + c1.slice(1) + '" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="120"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>' +
      '<rect x="-300" y="-60" width="900" height="240" fill="url(#g' + c1.slice(1) + ')"/><path d="M-300 104q75 -14 150 0t150 0t150 0t150 0t150 0t150 0V180H-300Z" fill="#fff" opacity=".45"/>';
  }
  A.ROLE_ART = {
    player: function () {   // your own phone: tap the card the host flipped, then draw
      return bg('#dcecfb', '#f2f8ff') + '<circle cx="250" cy="26" r="13" fill="#ffd34d" opacity=".8"/>' +
        phone(118, 12, 64, 100, function (x, y, w, h) { return card(x + 2, y + 2, 17, 'w', 'local') + card(x + 21, y + 2, 17, 'd', 'local') + card(x + 40, y + 2, 13, 'k', 'local') + mini(x, y + 30, w, h - 32, L.blue); }) +
        '<path d="M196 92l26 -40l7 5l-26 40l-9 3Z" fill="' + L.blue + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/><path d="M196 92l-2 8l9 -3" fill="#f2d58a" stroke="' + INK + '" stroke-width="2"/>';
    },
    hostplay: function () {   // flips the card and plays a map too
      return bg('#fff2c2', '#fffaf0') + '<path d="M30 24l4 8l9 1l-7 6l2 9l-8 -5l-8 5l2 -9l-7 -6l9 -1Z" fill="#ffd34d" stroke="' + INK + '" stroke-width="1.5"/>' +
        phone(98, 12, 64, 100, function (x, y, w, h) { return mini(x, y, w, h, L.green); }, -6) +
        '<g transform="rotate(8 196 60)">' + card(170, 18, 54, 'b', 'express') + '</g>' +
        '<path d="M160 40q14 -14 24 -4" stroke="' + INK + '" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M181 31l4 6l-7 1" stroke="' + INK + '" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    },
    solo: function () {   // you alone: flip and draw, then a rating
      return bg('#dff3e2', '#f4fbf2') + phone(116, 12, 68, 100, function (x, y, w, h) { return mini(x, y, w, h - 18, L.purple) + '<rect x="' + x + '" y="' + (y + h - 14) + '" width="' + w + '" height="14" rx="5" fill="' + INK + '"/><text x="' + (x + w / 2) + '" y="' + (y + h - 3.5) + '" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">Flip</text>'; }) +
        [0, 1, 2].map(function (k) { var x = 208 + k * 24, y = 40 - (k === 1 ? 8 : 0); return '<path d="M' + x + ' ' + (y - 10) + 'l3.5 7.5l8 1l-6 5.5l1.6 8l-7.1 -4l-7.1 4l1.6 -8l-6 -5.5l8 -1Z" fill="#ffd34d" stroke="' + INK + '" stroke-width="1.6"/>'; }).join('') +
        person(70, 54, L.purple);
    },
    host: function () {   // lies in the middle of the table and shows the card big
      return bg('#fde3d3', '#fff6ef') + '<ellipse cx="150" cy="86" rx="118" ry="24" fill="#e8c9a3" stroke="' + INK + '" stroke-width="2.5"/>' +
        '<g transform="translate(150 76) scale(1 .55) rotate(-90) translate(-150 -60)">' + phone(118, 10, 64, 100, function (x, y, w, h) { return card(x + 6, y + 6, w - 12, 'k', 'express'); }) + '</g>' +
        person(52, 44, L.blue) + person(250, 44, L.green) + person(150, 18, L.orange);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
