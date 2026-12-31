// Cat Naps: drawings only (our own art). A curled-up sleeping cat, the X and the dot, in a 10 x 10 cell.
// Colours come from css/catnaps.css (patch fills --cn-0 .. --cn-8, ink and pencil tokens).
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  var A = { el: el };
  // A sleeping cat curled into a loaf, head on its paws, tail round the front, eyes shut.
  A.cat = function (x, y) {
    var g = el('g', { 'class': 'cat', transform: 'translate(' + x + ' ' + y + ')' });
    g.appendChild(el('path', { 'class': 'cat-body', d: 'M1.6 7.6C1.2 5.2 2.6 3.6 4.6 3.5c1.2-.1 2.4.4 3.1 1.4.8 1 .9 2.1.7 2.7z' }));
    g.appendChild(el('path', { 'class': 'cat-tail', d: 'M8.4 7.4c.7.4.6 1.2-.2 1.3H2.6c-.8 0-1.2-.6-1-1.1' }));
    g.appendChild(el('path', { 'class': 'cat-head', d: 'M1.3 7.8c-.5-1.3-.1-2.6 1-3.2l-.1-1.7 1.2 1c.4-.1.9-.1 1.3 0l1-1.1v1.6c.9.6 1.2 1.9.7 3.4z' }));
    g.appendChild(el('path', { 'class': 'cat-eye', d: 'M2.2 6.2q.4.4.8 0M4.2 6.2q.4.4.8 0' }));
    g.appendChild(el('path', { 'class': 'cat-zz', d: 'M7 1.4h1.3L7 2.8h1.3' }));
    return g;
  };
  A.x = function (x, y) {
    return el('path', { 'class': 'mark-x', d: 'M' + (x + 3.2) + ' ' + (y + 3.2) + 'l3.6 3.6M' + (x + 6.8) + ' ' + (y + 3.2) + 'l-3.6 3.6' });
  };
  A.dot = function (x, y) { return el('circle', { 'class': 'mark-dot', cx: x + 5, cy: y + 5, r: 0.7 }); };
  A.heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
  root.CatNapsArt = A;
})(window);
