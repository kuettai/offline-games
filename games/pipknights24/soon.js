// Pip Knights24 Coming soon screen: the Round Oak with its 24 empty seats, and the line from status.js.
// K24Soon.text(status) is pure (tests/logic-pipknights24.test.js); the rest draws into #k24-oak on the page.
(function (root) {
  'use strict';
  var SEATS = 24, INK = '#3b2617';

  function text(st) {
    var n = st && +st.chapters > 0 ? Math.floor(+st.chapters) : 0;
    return { when: 'Chapter ' + (n + 1) + ' coming soon', seats: '0 of ' + SEATS + ' seats' };
  }

  // The table from above: 24 seats round a ring of oak, the Heartwood sapling in the middle. Our own SVG, no files.
  function oak() {
    var c = 120, s = '', i, a, x, y;
    for (i = 0; i < SEATS; i++) {
      a = (i / SEATS) * Math.PI * 2 - Math.PI / 2;
      x = (c + Math.cos(a) * 98).toFixed(1); y = (c + Math.sin(a) * 98).toFixed(1);
      s += '<circle class="k24-seat" cx="' + x + '" cy="' + y + '" r="9.5"/>';
    }
    var rays = '';
    for (i = 0; i < SEATS; i++) {
      a = (i / SEATS) * Math.PI * 2;
      var b = a + Math.PI / SEATS;
      rays += '<path d="M' + c + ' ' + c + 'L' + (c + Math.cos(a) * 80).toFixed(1) + ' ' + (c + Math.sin(a) * 80).toFixed(1) +
        'L' + (c + Math.cos(b) * 80).toFixed(1) + ' ' + (c + Math.sin(b) * 80).toFixed(1) + 'z"/>';
    }
    return '<svg viewBox="0 0 240 240" aria-hidden="true" focusable="false">' +
      '<circle cx="' + c + '" cy="' + c + '" r="84" fill="#c98f55" stroke="' + INK + '" stroke-width="3"/>' +
      '<g fill="#e4bf86">' + rays + '</g>' +
      '<circle cx="' + c + '" cy="' + c + '" r="80" fill="none" stroke="#8a5a32" stroke-width="2"/>' +
      '<circle class="k24-glow" cx="' + c + '" cy="' + c + '" r="34" fill="#d8a43a"/>' +
      '<circle cx="' + c + '" cy="' + c + '" r="28" fill="#f3e8cf" stroke="#b8392c" stroke-width="5"/>' +
      '<path d="M' + c + ' 134V118" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M' + c + ' 101c-9 0-13 7-11 13 2 5 7 6 11 4 4 2 9 1 11-4 2-6-2-13-11-13z" fill="#5f8a3a" stroke="' + INK + '" stroke-width="2.2"/>' +
      '<g>' + s + '</g></svg>';
  }

  function draw(doc) {
    var t = text(root.OGGameStatus && root.OGGameStatus.pipknights24), el = function (id) { return doc.getElementById(id); };
    if (el('k24-oak')) el('k24-oak').innerHTML = oak();
    if (el('k24-when')) el('k24-when').textContent = t.when;
    if (el('k24-seats')) el('k24-seats').textContent = t.seats;
  }

  var K = { text: text, oak: oak, SEATS: SEATS };
  root.K24Soon = K;
  if (typeof module !== 'undefined' && module.exports) module.exports = K;
  else if (root.document) draw(root.document);
})(typeof window !== 'undefined' ? window : globalThis);
