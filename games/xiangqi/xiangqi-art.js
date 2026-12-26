// Chinese chess, Modern pieces (v1.214.0): each piece is a small unit seen from above, drawn as
// our own SVG (no images, no web fonts). One <symbol> per piece type in a hidden sprite; a disc
// shows it with <use>. Drawn facing up (forward); the UI turns the far side's units round.
// Colours: u = team colour, d = cut-outs in the disc colour, s = team stroke (see paint()).
// Also the setting: parseLook(raw) reads og.xiangqi.settings' look ('trad' | 'modern').
(function (root) {
  'use strict';
  function star(n, ro, ri, cy) {
    var p = [], i, a, r;
    for (i = 0; i < n * 2; i++) {
      a = -Math.PI / 2 + i * Math.PI / n; r = i % 2 ? ri : ro;
      p.push((Math.cos(a) * r).toFixed(1) + ',' + (cy + Math.sin(a) * r).toFixed(1));
    }
    return p.join(' ');
  }
  // viewBox -50 -50 100 100, forward is up.
  var ART = {
    // General: crowned helmet over a wide cape.
    k: '<ellipse class="u" cx="0" cy="12" rx="31" ry="18"/>' +
      '<path class="d" d="M-24 16Q0 30 24 16" fill="none" stroke-width="3"/>' +
      '<polygon class="u s" points="' + star(5, 25, 15, -4) + '" stroke-width="2"/>' +
      '<circle class="d" cy="-4" r="11"/><circle class="u" cy="-4" r="5"/>',
    // Advisor: round scholar's hat, a scroll held out in front.
    a: '<ellipse class="u" cx="0" cy="12" rx="27" ry="15"/>' +
      '<circle class="d s" cy="2" r="15" stroke-width="3"/><circle class="u" cy="2" r="8"/>' +
      '<rect class="d s" x="-15" y="-31" width="30" height="9" rx="4" stroke-width="3"/>' +
      '<circle class="u" cx="-17" cy="-26.5" r="5"/><circle class="u" cx="17" cy="-26.5" r="5"/>',
    // Elephant: big ears, trunk forward, two tusks.
    b: '<ellipse class="u" cx="0" cy="14" rx="23" ry="26"/>' +
      '<ellipse class="u" cx="-19" cy="-8" rx="15" ry="13"/><ellipse class="u" cx="19" cy="-8" rx="15" ry="13"/>' +
      '<ellipse class="d" cx="-20" cy="-8" rx="9" ry="8"/><ellipse class="d" cx="20" cy="-8" rx="9" ry="8"/>' +
      '<circle class="u" cy="-12" r="13"/>' +
      '<path class="s" d="M0-20Q-3-34 3-44" fill="none" stroke-width="8" stroke-linecap="round"/>' +
      '<path class="d" d="M-7-20L-11-33M7-20L11-33" fill="none" stroke-width="3.5" stroke-linecap="round"/>',
    // Horse: long body, neck and head forward, ears, mane, tail.
    n: '<path class="s" d="M0 34Q-6 41 0 47" fill="none" stroke-width="5" stroke-linecap="round"/>' +
      '<ellipse class="u" cx="0" cy="14" rx="16" ry="25"/>' +
      '<rect class="d" x="-10" y="6" width="20" height="14" rx="5"/>' +
      '<ellipse class="u" cx="0" cy="-20" rx="9" ry="17"/>' +
      '<path class="u" d="M-8-31L-11-43L-3-35ZM8-31L11-43L3-35Z"/>' +
      '<path class="d" d="M0-31V-6" fill="none" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 3"/>',
    // Chariot: a cart with two big wheels and a shaft forward.
    r: '<path class="s" d="M-6-14V-42M6-14V-42M-14-42H14" fill="none" stroke-width="4" stroke-linecap="round"/>' +
      '<rect class="u" x="-35" y="-4" width="10" height="32" rx="3"/><rect class="u" x="25" y="-4" width="10" height="32" rx="3"/>' +
      '<path class="s" d="M-27 12H27" stroke-width="4"/>' +
      '<rect class="u" x="-22" y="-14" width="44" height="40" rx="6"/>' +
      '<rect class="d" x="-15" y="-7" width="30" height="26" rx="3"/><circle class="u" cy="6" r="7"/>',
    // Cannon: a long barrel on a two-wheeled carriage.
    c: '<rect class="u" x="-31" y="4" width="9" height="26" rx="3"/><rect class="u" x="22" y="4" width="9" height="26" rx="3"/>' +
      '<rect class="u" x="-17" y="2" width="34" height="32" rx="5"/>' +
      '<rect class="u s" x="-8" y="-44" width="16" height="58" rx="5" stroke-width="2"/>' +
      '<path class="d" d="M-8-30H8M-8-20H8" stroke-width="3"/>' +
      '<circle class="d" cy="-40" r="3.5"/><circle class="d" cy="20" r="8"/><circle class="u" cy="20" r="4"/>',
    // Soldier: helmet, shield on one arm, spear up the other.
    p: '<ellipse class="u" cx="0" cy="10" rx="23" ry="13"/>' +
      '<path class="s" d="M17 24V-34" fill="none" stroke-width="4" stroke-linecap="round"/>' +
      '<path class="u" d="M17-46L11-32H23Z"/>' +
      '<circle class="d s" cy="2" r="12" stroke-width="3"/><circle class="u" cy="2" r="5"/>' +
      '<circle class="d s" cx="-20" cy="-4" r="10" stroke-width="3"/><circle class="u" cx="-20" cy="-4" r="3.5"/>'
  };
  var TYPES = 'kabnrcp';  // xiangqi.js letters: b elephant, n horse
  // Styles inside a <use> copy cannot be reached by page CSS, so the classes turn into inline
  // styles on custom properties the disc sets: --xu team colour, --xd cut-out colour.
  var U = 'var(--xu,currentColor)', DC = 'var(--xd,#fff)';
  function paint(t) {
    return ART[t].replace(/<(\w+) class="([uds ]+)"([^>]*)>/g, function (m, tag, c, rest) {
      var k = c.split(' '), st = '', open = rest.indexOf('fill="none"') >= 0;
      if (k.indexOf('u') >= 0 && !open) st += 'fill:' + U + ';';
      if (k.indexOf('d') >= 0) st += (open ? '' : 'fill:' + DC + ';') + 'stroke:' + DC + ';';
      if (k.indexOf('s') >= 0) st += 'stroke:' + U + ';';
      return '<' + tag + ' style="' + st + '"' + rest + '>';
    });
  }
  function sprite() {
    var s = '<svg class="xqm-sprite" width="0" height="0" aria-hidden="true" style="position:absolute">';
    TYPES.split('').forEach(function (t) { s += '<symbol id="xqm-' + t + '" viewBox="-50 -50 100 100">' + paint(t) + '</symbol>'; });
    return s + '</svg>';
  }
  function use(t) { return '<svg class="unit" viewBox="0 0 100 100" aria-hidden="true"><use href="#xqm-' + t + '" width="100" height="100"/></svg>'; }
  function inline(t) { return '<svg class="unit" viewBox="-50 -50 100 100" aria-hidden="true">' + paint(t) + '</svg>'; }
  // The saved setting: only 'modern' turns it on; anything else (old saves too) is Traditional.
  function parseLook(s) { return s && s.look === 'modern' ? 'modern' : 'trad'; }
  var api = { ART: ART, TYPES: TYPES, sprite: sprite, use: use, inline: inline, parseLook: parseLook };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.XiangqiArt = api;
})(this);
