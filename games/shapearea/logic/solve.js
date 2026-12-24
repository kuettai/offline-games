// Shape Area engine, part 4: the solver, the lines, the figure layout, build and check. No DOM.
(function (root) {
  'use strict';
  var priv = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.ShapeAreaParts;   // names shared between the engine parts
  var LEVELS = priv.LEVELS, LV = priv.LV, T = priv.T, TPL = priv.TPL, UNIT = priv.UNIT, dp2 = priv.dp2,
      fmt = priv.fmt, gen = priv.gen, isWhole = priv.isWhole, mix = priv.mix, mulberry32 = priv.mulberry32,
      r6 = priv.r6;
  priv.chain = chain; priv.figOk = figOk; priv.generate = generate; priv.givenSet = givenSet; priv.layout = layout;
  priv.lineText = lineText; priv.make = make; priv.matches = matches; priv.next = next; priv.plan = plan;
  priv.textOf = textOf; priv.tryChip = tryChip; priv.unitOf = unitOf;
  // ======== solver ========
  // Round by round, every rule whose inputs are known fills its part.
  function chain(rules, known) {
    var k = mix({}, known), prod = {}, more = true;
    while (more) {
      more = false;
      var add = {};
      for (var i = 0; i < rules.length; i++) {
        var ru = rules[i];
        if (k[ru.out] || add[ru.out] != null) continue;
        if (ru.ins.every(function (x) { return k[x]; })) add[ru.out] = i;
      }
      for (var o in add) { k[o] = true; prod[o] = add[o]; more = true; }
    }
    return { known: k, prod: prod };
  }
  // The rules still needed, in order, to fill every target from `known`; null if stuck.
  function plan(p, known) {
    var c = chain(p.rules, known), list = [], seen = {}, used = {};
    function need(part) {
      if (known[part]) { used[part] = true; return true; }
      var i = c.prod[part];
      if (i == null) return false;
      var ins = p.rules[i].ins;
      for (var j = 0; j < ins.length; j++) if (!need(ins[j])) return false;
      if (!seen[i]) { seen[i] = true; list.push(i); }
      return true;
    }
    for (var t = 0; t < p.targets.length; t++) if (!need(p.targets[t])) return null;
    return { list: list, used: used };
  }
  function givenSet(p) { var k = {}; p.given.forEach(function (g) { k[g] = true; }); return k; }
  // The next step to take from `known`: the first rule of the plan.
  function next(p, known) { var pl = plan(p, known); return pl && pl.list.length ? pl.list[0] : null; }
  // Steps mode: a chip (and maybe a tapped part) picks a rule, or says why not.
  function tryChip(p, known, chip, part) {
    var ok = function (r) { return r.chip === chip && !known[r.out] && r.ins.every(function (x) { return known[x]; }); };
    var i;
    if (part) {
      if (known[part]) return { err: 'known' };
      for (i = 0; i < p.rules.length; i++) if (p.rules[i].out === part && ok(p.rules[i])) return { i: i };
      var fits = p.rules.some(function (r) { return r.out === part && r.chip === chip; });
      return { err: fits ? 'wait' : 'chip' };
    }
    var pl = plan(p, known);
    if (pl) for (i = 0; i < pl.list.length; i++) if (ok(p.rules[pl.list[i]])) return { i: pl.list[i] };
    for (i = 0; i < p.rules.length; i++) if (ok(p.rules[i])) return { i: i };
    return { err: 'none' };
  }
  var NEED = {
    opp: 'Opposite sides needs the long side and the short side you know.',
    add: 'Add sides needs every side first.',
    rect: 'Rectangle needs two of: length, breadth, area.',
    sq: 'Square needs the side or the area.',
    tri: 'Triangle needs the base and the height, or the area.',
    take: 'Take away needs the big part and the small part first.',
    cut: 'Cut up needs each part first.',
    circ: 'Circle needs the radius or the diameter.',
    edge: 'Round edge needs the radius, the diameter or the length round.',
    part: 'Part circle needs the radius or the diameter.'
  };

  // ======== lines ========
  function unitOf(p, part) { return UNIT[p.parts[part].kind]; }
  function lineText(p, i, hide) {
    var r = p.rules[i], v = p.vals, lb = p.parts[r.out].label;
    var val = hide ? '?' : fmt(v[r.out]) + ' ' + unitOf(p, r.out);
    if (r.back) return lb + ' ' + T + ' ' + lb + ' = ' + fmt(v[r.ins[0]]) + ', so ' + lb + ' = ' + val;
    return lb + ' = ' + r.t(v) + ' = ' + val;
  }
  // A typed answer: a number within 0.005 of the value ("8", "8.0", "78.50").
  function matches(value, typed) {
    var s = String(typed == null ? '' : typed).trim();
    if (!/^\d+(\.\d*)?$|^\.\d+$/.test(s)) return false;
    return Math.abs(parseFloat(s) - value) < 0.005;
  }

  // ======== figure layout ========
  var FW = 340, NOTE_H = 16, CH = 8.6, CAP_CH = 6.4, LH = 19, CAP_H = 14;
  function eachPt(prims, fn) {
    prims.forEach(function (q) {
      if (q.t === 'poly') q.pts.forEach(fn);
      else if (q.t === 'line') { fn(q.a); fn(q.b); }
      else if (q.t === 'circle') { fn([q.c[0] - q.r, q.c[1] - q.r]); fn([q.c[0] + q.r, q.c[1] + q.r]); }
      else if (q.t === 'path') { q.segs.forEach(function (s) { if (s[0] !== 'Z') fn(s.slice(-2)); }); q.ext.forEach(fn); }
      else if (q.at) fn(q.at);
    });
  }
  function textOf(p, part, known) {
    var pt = p.parts[part], unit = UNIT[pt.kind], isT = p.targets.indexOf(part) >= 0;
    var val = fmt(p.vals[part]) + ' ' + unit;
    var unk = isT ? (pt.label.length === 1 ? pt.label : '? ' + unit) : (pt.label.length <= 2 ? pt.label : '?');
    var given = p.given.indexOf(part) >= 0;
    var state = given ? 'given' : known && known[part] ? 'known' : 'unknown';
    return { s: state === 'unknown' ? unk : val, state: state, target: isT, w: Math.max(val.length, unk.length) };
  }
  function boxAt(x, y, dir, w, h) {
    var g = 6;
    switch (dir) {
      case 'n': return [x - w / 2, y - g - h, w, h];
      case 's': return [x - w / 2, y + g, w, h];
      case 'e': return [x + g + 1, y - h / 2, w, h];
      case 'w': return [x - g - 1 - w, y - h / 2, w, h];
      case 'ne': return [x + 4, y - 4 - h, w, h];
      case 'nw': return [x - 4 - w, y - 4 - h, w, h];
      case 'se': return [x + 4, y + 4, w, h];
      case 'sw': return [x - 4 - w, y + 4, w, h];
      default: return [x - w / 2, y - h / 2, w, h];
    }
  }
  function hit(a, b) { return a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]; }
  function layout(p) {
    var prims = TPL_BY[p.tpl].fig(p.vals), fy = p.vals._fy || 1;
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    eachPt(prims, function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    var bw = Math.max(x1 - x0, 1e-6), bh = Math.max((y1 - y0) * fy, 1e-6), side = 64;
    var k = (FW - 2 * side) / bw;
    var Hh = Math.round(Math.min(300, Math.max(180, bh * k + 84)));
    k = Math.min(k, (Hh - 84) / bh);
    var out = null;
    for (var tries = 0; tries < 14; tries++) {
      var ox = FW / 2 - (x0 + x1) / 2 * k, oy = (Hh - NOTE_H) / 2 - (y0 + y1) / 2 * fy * k;
      var X = function (x) { return ox + x * k; }, Y = function (y) { return oy + y * fy * k; };
      var labs = [], fits = true;
      prims.forEach(function (q) {
        if (q.t !== 'lab' && q.t !== 'txt') return;
        var x = X(q.at[0]), y = Y(q.at[1]);
        if (q.t === 'txt') { labs.push({ q: q, box: boxAt(x, y, q.dir, q.s.length * 7 + 2, 14) }); return; }
        var tx = textOf(p, q.part, null), w = Math.max(tx.w * CH + 4, q.cap ? q.cap.length * CAP_CH + 2 : 0), h = LH + (q.cap ? CAP_H : 0);
        labs.push({ q: q, box: boxAt(x, y, q.dir, w, h) });
      });
      labs.forEach(function (l) { var b = l.box; if (b[0] < 2 || b[1] < 2 || b[0] + b[2] > FW - 2 || b[1] + b[3] > Hh - NOTE_H - 2) fits = false; });
      out = { prims: prims, k: k, fy: fy, X: X, Y: Y, H: Hh, labs: labs };
      if (fits) break;
      k *= 0.92;
      out = null;
    }
    return out;
  }
  // Drawing checks: labels apart, not too long and thin, no sharp triangle.
  function figOk(p) {
    var lay = layout(p);
    if (!lay) return 'labels out';
    var L2 = lay.labs;
    for (var i = 0; i < L2.length; i++) for (var j = i + 1; j < L2.length; j++) if (hit(L2[i].box, L2[j].box)) return 'labels touch';
    var bad = '';
    lay.prims.forEach(function (q) {
      if (q.t !== 'poly' || q.pts.length !== 3) return;
      var P = q.pts.map(function (pt) { return [lay.X(pt[0]), lay.Y(pt[1])]; });
      for (var a = 0; a < 3; a++) {
        var o = P[a], u = P[(a + 1) % 3], w = P[(a + 2) % 3];
        var ux = u[0] - o[0], uy = u[1] - o[1], wx = w[0] - o[0], wy = w[1] - o[1];
        var cos = (ux * wx + uy * wy) / Math.sqrt((ux * ux + uy * uy) * (wx * wx + wy * wy));
        if (Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI < 14) bad = 'thin triangle';
      }
    });
    if (bad) return bad;
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    eachPt(lay.prims.filter(function (q) { return q.t !== 'lab' && q.t !== 'txt'; }), function (q) {
      x0 = Math.min(x0, lay.X(q[0])); x1 = Math.max(x1, lay.X(q[0])); y0 = Math.min(y0, lay.Y(q[1])); y1 = Math.max(y1, lay.Y(q[1]));
    });
    var r = (x1 - x0) / Math.max(1, y1 - y0);
    if (r > 3.4 || r < 1 / 3.4) return 'too thin';
    if (y1 - y0 < 50 || x1 - x0 < 50) return 'too small';
    return '';
  }

  // ======== build + check ========
  var TPL_BY = {};
  TPL.forEach(function (t) { TPL_BY[t.id] = t; });
  function assemble(t, lv, v) {
    var vr = t.variant ? t.variant(v) : {}, chips = LEVELS[lv].chips;
    var all = t.rules.filter(function (r) { return r.chip !== vr.drop; });
    var p = { tpl: t.id, level: lv, ask: t.ask, note: t.note ? t.note(v) : '', parts: t.parts,
      given: vr.given || t.given, targets: vr.targets || t.targets,
      rules: all.filter(function (r) { return chips.indexOf(r.chip) >= 0; }), vals: mix({}, v), pis: v.pis || '' };
    var vals = p.vals, more = true;
    while (more) {
      more = false;
      all.forEach(function (r) {
        if (vals[r.out] == null && r.ins.every(function (x) { return vals[x] != null; })) { vals[r.out] = r6(r.f(vals)); more = true; }
      });
    }
    var pl = plan(p, givenSet(p));
    if (!pl) { p.bad = 'unsolved'; return p; }
    p.plan = pl.list; p.steps = pl.list.length;
    p.bad = check(p, pl);
    return p;
  }
  function check(p, pl) {
    var lv = LEVELS[p.level], i;
    if (p.steps < lv.band[0] || p.steps > lv.band[1]) return 'steps ' + p.steps;
    for (i = 0; i < p.given.length; i++) if (!pl.used[p.given[i]]) return 'unused ' + p.given[i];
    var seen = {};
    p.given.forEach(function (g) { seen[g] = 1; });
    pl.list.forEach(function (ri) { seen[p.rules[ri].out] = 1; });
    for (var k in seen) {
      var x = p.vals[k];
      if (typeof x !== 'number' || !isFinite(x) || x <= 0) return 'bad value ' + k;
      if (!(lv.dec ? dp2(x) : isWhole(x))) return 'decimals ' + k;
      if (p.parts[k].kind === 'len' && x < 2) return 'short ' + k;
    }
    for (i = 0; i < p.targets.length; i++) {
      var tv = p.vals[p.targets[i]];
      if (p.given.some(function (g) { return Math.abs(p.vals[g] - tv) < 1e-9; })) return 'target equals a given';
    }
    return figOk(p);
  }
  function generate(lv, seed) {
    var rng = mulberry32((seed * 8 + LV.indexOf(lv) + 1) >>> 0), g = gen(rng);
    var list = TPL.filter(function (t) { return t.lv === lv; });
    for (var tries = 0; tries < 3000; tries++) {
      var t = list[Math.floor(rng() * list.length)], v = t.pick(g);
      if (!v) continue;
      v._fy = t.round ? 1 : 0.9 + 0.2 * rng();
      var p = assemble(t, lv, v);
      if (!p.bad) return p;
    }
    return null;
  }
  // A puzzle from a template and its numbers (the README examples), drawn true to size.
  function make(id, lv, v) {
    var t = TPL_BY[id];
    if (!t) return null;
    return assemble(t, lv, mix({ _fy: 1 }, v));
  }


  priv.CAP_H = CAP_H; priv.FW = FW; priv.LH = LH; priv.NEED = NEED;
})(typeof window !== 'undefined' ? window : globalThis);
