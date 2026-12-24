// Pip Flip card art (DOM), our own: a cream card, a big serif number and a row of pips (dots) under it.
// Bands: 0 grey, 1-4 green, 5-8 blue, 9-12 brick, each with a dark-theme colour. Actions get an icon and a word.
// + and x2 are gold bonus cards. Pips mean a number is never told by colour alone.
(function () {
  'use strict';
  var BAND = [['#6f6f68', '#2f7a46', '#24548a', '#a3331f'], ['#a9a9a2', '#7ad69c', '#92b9e6', '#ff8a6a']]; // [light, dark]
  var ACT = {
    spare: { name: 'Spare', col: ['#2f7a46', '#7ad69c'], tip: 'saves you from one bust' },
    gust:  { name: 'Gust',  col: ['#1f7a7a', '#6fd3d3'], tip: 'a player flips 3 cards' },
    nap:   { name: 'Nap',   col: ['#5b4a9e', '#b9a8f0'], tip: 'a player stays now' },
    peek:  { name: 'Peek',  col: ['#9a6a00', '#f0c060'], tip: 'see the next card, take it or bury it' }
  };
  function band(n) { return n === 0 ? 0 : n <= 4 ? 1 : n <= 8 ? 2 : 3; }
  function theme() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 1 : 0; }
  // Pip dots for a number: up to 12, in rows of 4 (0 shows one hollow ring).
  function pipsSvg(n, col) {
    var s = '', per = 4, rows = Math.max(1, Math.ceil(n / per)), r = 1.6;
    if (n === 0) return '<svg viewBox="0 0 24 10" aria-hidden="true"><circle cx="12" cy="5" r="2.4" fill="none" stroke="' + col + '" stroke-width="1"/></svg>';
    for (var i = 0; i < n; i++) {
      var row = Math.floor(i / per), inRow = Math.min(per, n - row * per), k = i - row * per;
      var x = 12 + (k - (inRow - 1) / 2) * 5.2, y = 10 / (rows + 1) * (row + 1);
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '" fill="' + col + '"/>';
    }
    return '<svg viewBox="0 0 24 10" aria-hidden="true">' + s + '</svg>';
  }
  var ICON = {
    spare: '<path d="M4 13a8 8 0 0 1 16 0z" /><path d="M12 13v6a2 2 0 0 1-4 0" fill="none" stroke-width="1.8"/>',
    gust: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7" fill="none" stroke-width="2" stroke-linecap="round"/>',
    nap: '<path d="M15 3a8 8 0 1 0 6 12A7 7 0 0 1 15 3z"/><path d="M17 5h4l-4 4h4" fill="none" stroke-width="1.4"/>',
    peek: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" fill="none" stroke-width="1.8"/><circle cx="12" cy="12" r="3.2"/>'
  };
  function iconSvg(k, col) { return '<svg viewBox="0 0 24 24" fill="' + col + '" stroke="' + col + '" aria-hidden="true">' + ICON[k] + '</svg>'; }
  function label(c) {
    if (typeof c === 'number') return String(c);
    if (ACT[c]) return ACT[c].name + ': ' + ACT[c].tip;
    return 'Bonus ' + (c === 'x2' ? '\u00d72, doubles your numbers' : c + ' points') + ', never a bust';
  }
  // c: number | 'spare'|'gust'|'nap'|'peek' | '+2'..'+6' | 'x2' ; opts: {dup, back, cls, attrs}
  function cardHtml(c, opts) {
    opts = opts || {};
    var t = theme(), extra = (opts.cls ? ' ' + opts.cls : ''), at = opts.attrs || '';
    if (opts.back) return '<span class="pc back' + extra + '" aria-hidden="true"' + at + '><i></i></span>';
    if (typeof c === 'number') {
      var col = BAND[t][band(c)];
      return '<span class="pc num' + (opts.dup ? ' dup' : '') + extra + '" style="--c:' + col + '" role="img" aria-label="' + c + (opts.dup ? ', a second one: bust' : '') + '"' + at + '>' +
        '<b aria-hidden="true">' + c + '</b>' + pipsSvg(c, col) + '</span>';
    }
    if (ACT[c]) {
      var a = ACT[c], ac = a.col[t];
      return '<span class="pc act' + extra + '" style="--c:' + ac + '" role="img" aria-label="' + label(c) + '"' + at + '>' + iconSvg(c, ac) + '<em aria-hidden="true">' + a.name + '</em></span>';
    }
    return '<span class="pc mod' + extra + '" role="img" aria-label="' + label(c) + '"' + at + '><b aria-hidden="true">' + (c === 'x2' ? '\u00d72' : c) + '</b></span>';
  }
  window.PF = { cardHtml: cardHtml, label: label, ACT: ACT, band: band, BAND: BAND };
})();
