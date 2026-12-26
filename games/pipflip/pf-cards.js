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
    peek:  { name: 'Peek',  col: ['#9a6a00', '#f0c060'], tip: 'see the next card, take it or bury it' },
    // Thorny mode
    pinch: { name: 'Pinch', col: ['#a3331f', '#ff8a6a'], tip: 'take a player\u2019s biggest number' },
    knock: { name: 'Knock', col: ['#6a4a2a', '#d9b48a'], tip: 'a player\u2019s biggest number goes away' },
    nudge: { name: 'Nudge', col: ['#8a2f6a', '#f09ad0'], tip: 'a player flips 1 card, then stays' }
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
    peek: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" fill="none" stroke-width="1.8"/><circle cx="12" cy="12" r="3.2"/>',
    pinch: '<path d="M5 20l6-8M19 20l-6-8M11 12l-4-8 6 5M13 12l4-8-6 5" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    knock: '<rect x="3" y="4" width="11" height="6" rx="1.5"/><path d="M9 10l8 10" fill="none" stroke-width="2.6" stroke-linecap="round"/><path d="M17 4l3-1M18 8l3 1" fill="none" stroke-width="1.4" stroke-linecap="round"/>',
    nudge: '<path d="M4 12h9" fill="none" stroke-width="2.6" stroke-linecap="round"/><path d="M13 7l7 5-7 5z"/><circle cx="5" cy="6" r="1.2"/><circle cx="5" cy="18" r="1.2"/>'
  };
  // Thorn cards: a dark berry card, a small thorn and the minus. Half shows ½.
  var THORN_SVG = '<svg class="th" viewBox="0 0 24 10" aria-hidden="true"><path d="M2 8q10-6 20 0" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 5l1-4 2 3M14 5l2-4 1 4" fill="currentColor"/></svg>';
  // Sweep 7 and Twin 12 marks on the number card.
  var MARK = { s7: '<svg class="mk" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 10l6-8M5 9l5 1-1-5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    c12: '<svg class="mk" viewBox="0 0 12 12" aria-hidden="true" fill="currentColor"><circle cx="6" cy="3.4" r="2.2"/><circle cx="3.4" cy="6" r="2.2"/><circle cx="8.6" cy="6" r="2.2"/><circle cx="6" cy="8.4" r="2.2"/></svg>' };
  var SPECIAL = { s7: { v: 7, name: 'Sweep 7', tip: 'when it lands, your other numbers and bonus cards go away' },
    c12: { v: 12, name: 'Twin 12', tip: 'you may hold two 12s' } };
  function iconSvg(k, col) { return '<svg viewBox="0 0 24 24" fill="' + col + '" stroke="' + col + '" aria-hidden="true">' + ICON[k] + '</svg>'; }
  function label(c) {
    if (typeof c === 'number') return String(c);
    if (SPECIAL[c]) return SPECIAL[c].name + ': ' + SPECIAL[c].tip;
    if (ACT[c]) return ACT[c].name + ': ' + ACT[c].tip;
    if (c === '/2') return 'Thorn Half: halves the numbers, round down';
    if (c.charAt(0) === '-') return 'Thorn minus ' + c.slice(1) + ' points';
    return 'Bonus ' + (c === 'x2' ? '\u00d72, doubles your numbers' : c + ' points') + ', never a bust';
  }
  // c: number | 's7'|'c12' | an ACT key | '+2'..'+6' | 'x2' | '-2'..'-8' | '/2' ; opts: {dup, back, cls, attrs}
  function cardHtml(c, opts) {
    opts = opts || {};
    var t = theme(), extra = (opts.cls ? ' ' + opts.cls : ''), at = opts.attrs || '';
    if (opts.back) return '<span class="pc back' + extra + '" aria-hidden="true"' + at + '><i></i></span>';
    if (typeof c === 'number' || SPECIAL[c]) {
      var v = SPECIAL[c] ? SPECIAL[c].v : c, col = BAND[t][band(v)], al = SPECIAL[c] ? label(c) : String(c);
      return '<span class="pc num' + (SPECIAL[c] ? ' sp ' + c : '') + (opts.dup ? ' dup' : '') + extra + '" style="--c:' + col + '" role="img" aria-label="' + al + (opts.dup ? ', a second one: bust' : '') + '"' + at + '>' +
        (SPECIAL[c] ? MARK[c] : '') + '<b aria-hidden="true">' + v + '</b>' + pipsSvg(v, col) + '</span>';
    }
    if (c === '/2' || /^-\d$/.test(c)) {
      return '<span class="pc mod thorn' + extra + '" role="img" aria-label="' + label(c) + '"' + at + '>' + THORN_SVG + '<b aria-hidden="true">' + (c === '/2' ? '\u00bd' : '\u2212' + c.slice(1)) + '</b></span>';
    }
    if (ACT[c]) {
      var a = ACT[c], ac = a.col[t];
      return '<span class="pc act' + extra + '" style="--c:' + ac + '" role="img" aria-label="' + label(c) + '"' + at + '>' + iconSvg(c, ac) + '<em aria-hidden="true">' + a.name + '</em></span>';
    }
    return '<span class="pc mod' + extra + '" role="img" aria-label="' + label(c) + '"' + at + '><b aria-hidden="true">' + (c === 'x2' ? '\u00d72' : c) + '</b></span>';
  }
  window.PF = { cardHtml: cardHtml, label: label, ACT: ACT, SPECIAL: SPECIAL, band: band, BAND: BAND };
})();
