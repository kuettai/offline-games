// Shape Area engine, part 5 (the last): codes, the daily puzzle, the SVG, and the ShapeArea object. No DOM.
(function (root) {
  'use strict';
  var priv = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.ShapeAreaParts;   // names shared between the engine parts
  var CAP_H = priv.CAP_H, CHIPS = priv.CHIPS, FW = priv.FW, LEVELS = priv.LEVELS, LH = priv.LH, LV = priv.LV,
      MAX_SEED = priv.MAX_SEED, NEED = priv.NEED, TPL = priv.TPL, UNIT = priv.UNIT, chain = priv.chain,
      figOk = priv.figOk, fmt = priv.fmt, generate = priv.generate, givenSet = priv.givenSet, layout = priv.layout,
      lineText = priv.lineText, make = priv.make, matches = priv.matches, mulberry32 = priv.mulberry32,
      next = priv.next, plan = priv.plan, textOf = priv.textOf, tryChip = priv.tryChip, unitOf = priv.unitOf;
  // ======== codes + daily ========
  function formatCode(lv, seed) { return lv + '-' + String(seed).padStart(5, '0'); }
  function parseCode(text) {
    var m = /^\s*([456C])\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var lv = m[1].toUpperCase(), seed = parseInt(m[2], 10);
    return { level: lv, seed: seed, code: formatCode(lv, seed) };
  }
  function fromCode(text) {
    var c = parseCode(text);
    if (!c) return null;
    var p = null;
    for (var k = 0; !p && k < 50; k++) p = generate(c.level, (c.seed + k * 7919) % MAX_SEED);
    if (!p) return null;
    p.code = c.code; p.seed = c.seed;
    return p;
  }
  function randomCode(lv, rnd) { return formatCode(lv, Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function dateKey(date) {
    var d = date || new Date(), q = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + q(d.getMonth() + 1) + q(d.getDate());
  }
  // Same for everyone on that local date, no network (FNV-1a, like Letter Sums).
  function dailyCode(lv, date) {
    var s = dateKey(date) + 'A' + lv, h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(lv, h % MAX_SEED);
  }

  // ======== SVG ========
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function n1(x) { return Math.round(x * 10) / 10; }
  // view: { known: {part: true}, ring: part, sel: part, tap: true when parts can be tapped }
  function render(p, view) {
    view = view || {};
    var lay = layout(p), known = view.known || {};
    if (!lay) return '';
    var X = lay.X, Y = lay.Y, k = lay.k, fy = lay.fy, out = [];
    var pt = function (q) { return n1(X(q[0])) + ' ' + n1(Y(q[1])); };
    lay.prims.forEach(function (q) {
      var cls = q.cls || '';
      if (q.t === 'poly') out.push('<polygon class="ln ' + cls + '" points="' + q.pts.map(function (a) { return n1(X(a[0])) + ',' + n1(Y(a[1])); }).join(' ') + '"/>');
      else if (q.t === 'circle') out.push('<ellipse class="ln ' + cls + '" cx="' + n1(X(q.c[0])) + '" cy="' + n1(Y(q.c[1])) + '" rx="' + n1(q.r * k) + '" ry="' + n1(q.r * k * fy) + '"/>');
      else if (q.t === 'path') {
        var d = q.segs.map(function (s) {
          if (s[0] === 'Z') return 'Z';
          if (s[0] === 'A') return 'A' + n1(s[1] * k) + ' ' + n1(s[1] * k * fy) + ' 0 ' + s[2] + ' ' + s[3] + ' ' + n1(X(s[4])) + ' ' + n1(Y(s[5]));
          return s[0] + pt(s.slice(1));
        }).join(' ');
        out.push('<path class="ln ' + cls + '" fill-rule="evenodd" d="' + d + '"/>');
      } else if (q.t === 'line') out.push('<line class="' + cls + '" x1="' + n1(X(q.a[0])) + '" y1="' + n1(Y(q.a[1])) + '" x2="' + n1(X(q.b[0])) + '" y2="' + n1(Y(q.b[1])) + '"/>');
      else if (q.t === 'rt') {
        var o = [X(q.at[0]), Y(q.at[1])], m = 9;
        var u = [q.u[0], q.u[1] * (fy || 1)], w = [q.w[0], q.w[1] * (fy || 1)];
        var nu = Math.hypot(u[0], u[1]) || 1, nw = Math.hypot(w[0], w[1]) || 1;
        var a = [o[0] + u[0] / nu * m, o[1] + u[1] / nu * m], b = [o[0] + w[0] / nw * m, o[1] + w[1] / nw * m], c = [a[0] + b[0] - o[0], a[1] + b[1] - o[1]];
        out.push('<polyline class="rt" points="' + [a, c, b].map(function (z) { return n1(z[0]) + ',' + n1(z[1]); }).join(' ') + '"/>');
      } else if (q.t === 'dot') out.push('<circle class="dot" cx="' + n1(X(q.at[0])) + '" cy="' + n1(Y(q.at[1])) + '" r="2.4"/>');
    });
    lay.labs.forEach(function (l) {
      var q = l.q, b = l.box, cx = n1(b[0] + b[2] / 2);
      if (q.t === 'txt') { out.push('<text class="pt" x="' + cx + '" y="' + n1(b[1] + b[3] / 2) + '">' + esc(q.s) + '</text>'); return; }
      var tx = textOf(p, q.part, known), tap = view.tap && tx.state !== 'given';
      var cls = 'lb ' + (tx.state === 'given' ? 'lg' : tx.target ? (tx.state === 'known' ? 'lxv' : 'lx') : (tx.state === 'known' ? 'lf' : 'lh'));
      if (view.ring === q.part) cls += ' ring';
      if (view.sel === q.part) cls += ' sel';
      if (tap) cls += ' tap';
      var g = '<g class="' + cls + '" data-part="' + esc(q.part) + '"' + (tap ? ' role="button" tabindex="0" aria-label="' + esc(p.parts[q.part].label + ': ' + tx.s) + '"' : '') + '>';
      g += '<rect class="hitbox" x="' + n1(b[0] - 3) + '" y="' + n1(b[1] - 2) + '" width="' + n1(b[2] + 6) + '" height="' + n1(b[3] + 4) + '" rx="5"/>';
      var ty = b[1] + LH / 2;
      if (q.cap) { g += '<text class="cap" x="' + cx + '" y="' + n1(b[1] + CAP_H / 2) + '">' + esc(q.cap) + '</text>'; ty += CAP_H; }
      g += '<text class="tv" x="' + cx + '" y="' + n1(ty) + '">' + esc(tx.s) + '</text></g>';
      out.push(g);
    });
    out.push('<text class="nts" x="' + (FW - 6) + '" y="' + (lay.H - 5) + '">Not drawn to scale</text>');
    var aria = p.ask + ' ' + p.given.map(function (g) { return p.parts[g].label + ' ' + fmt(p.vals[g]) + ' ' + unitOf(p, g); }).join(', ') + '.';
    return '<svg class="fig" viewBox="0 0 ' + FW + ' ' + lay.H + '" role="img" aria-label="' + esc(aria) + '">' +
      '<defs><pattern id="sa-h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<rect width="7" height="7" class="shbg"/><line x1="0" y1="0" x2="0" y2="7" class="shl"/></pattern></defs>' + out.join('') + '</svg>';
  }

  var Area = {
    LEVELS: LEVELS, LV: LV, CHIPS: CHIPS, NEED: NEED, UNIT: UNIT, MAX_SEED: MAX_SEED,
    TEMPLATES: TPL.map(function (t) { return { id: t.id, lv: t.lv }; }),
    mulberry32: mulberry32, fmt: fmt, matches: matches,
    parseCode: parseCode, formatCode: formatCode, fromCode: fromCode, randomCode: randomCode, dateKey: dateKey, dailyCode: dailyCode,
    generate: generate, make: make, chain: chain, plan: plan, next: next, givenSet: givenSet, tryChip: tryChip,
    lineText: lineText, unitOf: unitOf, textOf: textOf, layout: layout, figOk: figOk, render: render
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Area;
  else root.ShapeArea = Area;
})(typeof window !== 'undefined' ? window : globalThis);
