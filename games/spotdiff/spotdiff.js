// Spot the Difference logic (no DOM). A level is a theme and a seed: its code is "kitchen-0042".
// makeLevel(theme, seed) places objects in the theme's rows (zones) from a seeded random stream,
// then picks the differences (remove, move, recolour, resize, flip) with these rules: only big
// enough objects change, no two circles overlap, nothing leaves the picture, at least 4 kinds.
// If a try fails, the next try number is used. The drawing is in spotdiff-art.js (Rough.js); this
// file only knows each object's box, so it runs in Node for the tests.
// Two styles: Ink Sketch (colour, 5-7 differences) and Halftone Line (one ink and dot tones,
// 5-6 differences that are a bit smaller: resize x1.3 / x0.68, recolour = a tone step of 2).
(function (root) {
  'use strict';

  var W = 400, H = 300, MIN_SIDE = 24, SEEDS = 9999;

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function fnv(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }
  function pick(rnd, arr) { return arr[Math.floor(rnd() * arr.length)]; }
  function shuffle(rnd, arr) {
    arr = arr.slice();
    for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }

  var INK_COLS = ['red', 'yellow', 'green', 'blue', 'teal', 'pink'];
  var TONES = ['p', 'l', 'm', 'k'];
  // diffs: [fewest, most]; area: the smallest object (square units) that may change; grow / shrink: resize.
  var STYLES = {
    ink: { id: 'ink', name: 'Ink Sketch', palette: INK_COLS, diffs: [5, 7], area: 650, grow: 1.42, shrink: 0.6, par: 20,
      recolour: function (c, rnd, pal) { return pick(rnd, (pal || INK_COLS).filter(function (x) { return x !== c; })); } },
    ht: { id: 'ht', name: 'Halftone Line', palette: TONES, diffs: [5, 6], area: 560, grow: 1.3, shrink: 0.68, par: 25,
      recolour: function (c, rnd) { var i = TONES.indexOf(c); return pick(rnd, TONES.filter(function (x, j) { return Math.abs(j - i) >= 2; })); } }
  };

  // Object kinds: w, h = box (origin bottom centre); col: takes a colour; asym: a flip shows; pal: own colours.
  var K = {
    jar: { w: 30, h: 40, col: 1 }, mug: { w: 36, h: 28, col: 1, asym: 1 }, kettle: { w: 56, h: 50, col: 1, asym: 1 },
    plant: { w: 34, h: 52, col: 1 }, bottle: { w: 20, h: 52, col: 1 }, bowl: { w: 48, h: 32, col: 1 },
    toaster: { w: 58, h: 40, col: 1, asym: 1 }, clock: { w: 42, h: 42, col: 1, asym: 1 }, pan: { w: 62, h: 32, col: 1, asym: 1 },
    frame: { w: 48, h: 40, col: 1, asym: 1 }, cat: { w: 66, h: 48, col: 1, asym: 1 }, stool: { w: 42, h: 56, col: 1 },
    bin: { w: 34, h: 46, col: 1 }, tree: { w: 72, h: 110, col: 1, pal: { ink: ['green', 'teal', 'yellow', 'red'] } },
    bush: { w: 54, h: 32, col: 1 }, lamp: { w: 24, h: 100, col: 1 }, sign: { w: 42, h: 54, col: 1, asym: 1 },
    bench: { w: 86, h: 38, col: 1 }, duck: { w: 40, h: 32, col: 1, asym: 1 }, ball: { w: 26, h: 26, col: 1 },
    flowers: { w: 30, h: 34, col: 1 }, kite: { w: 36, h: 56, col: 1, asym: 1 }, cloud: { w: 72, h: 30 },
    sun: { w: 46, h: 46 }, bird: { w: 28, h: 14, asym: 1 }, umbrella: { w: 80, h: 84, col: 1, asym: 1 },
    castle: { w: 58, h: 48, col: 1 }, chair: { w: 48, h: 42, col: 1, asym: 1 }, palm: { w: 76, h: 122, col: 1, asym: 1 },
    boat: { w: 62, h: 46, col: 1, asym: 1 }, gull: { w: 30, h: 14, asym: 1 }, bucket: { w: 34, h: 34, col: 1, asym: 1 },
    crab: { w: 46, h: 28, col: 1 }, shell: { w: 28, h: 22, col: 1, asym: 1 }, star: { w: 32, h: 30, col: 1 },
    lantern: { w: 26, h: 50, col: 1 }, pennant: { w: 40, h: 50, col: 1, asym: 1 }, crate: { w: 56, h: 40, col: 1 },
    basket: { w: 48, h: 36, col: 1, asym: 1 }, melon: { w: 42, h: 30, col: 1 }, fish: { w: 52, h: 22, col: 1, asym: 1 },
    scale: { w: 46, h: 56, col: 1, asym: 1 }, sack: { w: 46, h: 50, col: 1 },
    // v1.60.0: for Garden, Playroom, Harbour and Cafe
    sunflower: { w: 34, h: 70, col: 1, asym: 1, pal: { ink: ['yellow', 'red', 'pink', 'blue'] } }, birdhouse: { w: 36, h: 72, col: 1 },
    can: { w: 52, h: 36, col: 1, asym: 1 }, snail: { w: 40, h: 26, col: 1, asym: 1 },
    books: { w: 46, h: 36, col: 1, asym: 1 }, teddy: { w: 40, h: 46, col: 1 }, blocks: { w: 50, h: 40, col: 1, asym: 1 },
    drum: { w: 40, h: 36, col: 1 }, buoy: { w: 26, h: 40, col: 1 }, anchor: { w: 38, h: 46, col: 1 },
    teacup: { w: 40, h: 24, col: 1, asym: 1 }, cake: { w: 44, h: 40, col: 1 }
  };

  // Themes: style, label, salt (keeps theme streams apart), zones (rows of objects).
  // A zone: y = the row's floor line (+ up to dy), x0..x1 = where centres may go, n = [fewest, most],
  // hang: things hang from a line (never resized), kinds: what may stand there (a name twice = more often).
  var THEMES = {
    kitchen: { style: 'ink', label: 'Kitchen', salt: 11, zones: [
      { y: 62, dy: 4, x0: 30, x1: 370, n: [2, 3], kinds: ['clock', 'pan', 'frame'] },
      { y: 110, dy: 0, x0: 40, x1: 360, n: [4, 5], kinds: ['jar', 'mug', 'plant', 'bottle', 'bowl'] },
      { y: 200, dy: 0, x0: 24, x1: 376, n: [4, 5], kinds: ['kettle', 'toaster', 'jar', 'plant', 'bottle', 'bowl', 'mug'] },
      { y: 292, dy: 0, x0: 36, x1: 364, n: [2, 3], kinds: ['cat', 'stool', 'bin'] }] },
    park: { style: 'ink', label: 'Park', salt: 23, zones: [
      { y: 72, dy: 12, x0: 30, x1: 370, n: [2, 3], kinds: ['cloud', 'sun', 'kite', 'bird', 'kite'] },
      { y: 192, dy: 8, x0: 34, x1: 366, n: [3, 5], kinds: ['tree', 'tree', 'bush', 'lamp', 'sign'] },
      { y: 288, dy: 6, x0: 30, x1: 370, n: [4, 5], kinds: ['bench', 'duck', 'ball', 'flowers', 'bin', 'bush', 'duck'] }] },
    garden: { style: 'ink', label: 'Garden', salt: 67, zones: [
      { y: 70, dy: 14, x0: 30, x1: 370, n: [2, 3], kinds: ['sun', 'cloud', 'bird', 'bird', 'cloud'] },
      { y: 196, dy: 6, x0: 34, x1: 366, n: [3, 4], kinds: ['sunflower', 'birdhouse', 'tree', 'bush', 'sunflower'] },
      { y: 290, dy: 4, x0: 30, x1: 370, n: [4, 5], kinds: ['can', 'snail', 'flowers', 'cat', 'bucket', 'ball', 'plant'] }] },
    playroom: { style: 'ink', label: 'Playroom', salt: 79, zones: [
      { y: 84, dy: 6, x0: 30, x1: 370, n: [2, 3], kinds: ['clock', 'frame', 'kite'] },
      { y: 160, dy: 0, x0: 40, x1: 360, n: [4, 5], kinds: ['books', 'teddy', 'ball', 'plant', 'drum', 'jar'] },
      { y: 290, dy: 4, x0: 30, x1: 370, n: [4, 5], kinds: ['teddy', 'blocks', 'drum', 'duck', 'cat', 'ball', 'stool', 'books'] }] },
    beach: { style: 'ht', label: 'Beach', salt: 37, zones: [
      { y: 64, dy: 16, x0: 30, x1: 370, n: [2, 3], kinds: ['gull', 'cloud', 'sun', 'gull'] },
      { y: 150, dy: 12, x0: 40, x1: 360, n: [1, 2], kinds: ['boat'] },
      { y: 228, dy: 10, x0: 34, x1: 366, n: [3, 4], kinds: ['umbrella', 'castle', 'chair', 'palm'] },
      { y: 290, dy: 4, x0: 30, x1: 370, n: [4, 5], kinds: ['bucket', 'crab', 'shell', 'star', 'ball'] }] },
    market: { style: 'ht', label: 'Market', salt: 53, zones: [
      { y: 84, dy: 0, x0: 40, x1: 360, n: [2, 3], hang: 1, kinds: ['lantern', 'pennant'] },
      { y: 180, dy: 0, x0: 40, x1: 360, n: [4, 5], kinds: ['crate', 'basket', 'melon', 'fish', 'scale', 'jar', 'bottle'] },
      { y: 292, dy: 0, x0: 34, x1: 366, n: [3, 4], kinds: ['sack', 'crate', 'basket', 'cat'] }] },
    harbour: { style: 'ht', label: 'Harbour', salt: 89, zones: [
      { y: 62, dy: 16, x0: 30, x1: 370, n: [2, 3], kinds: ['gull', 'cloud', 'gull', 'sun'] },
      { y: 172, dy: 10, x0: 40, x1: 360, n: [2, 3], kinds: ['boat', 'boat', 'buoy'] },
      { y: 292, dy: 2, x0: 30, x1: 370, n: [4, 5], kinds: ['crate', 'sack', 'anchor', 'fish', 'bucket', 'crab', 'lantern'] }] },
    cafe: { style: 'ht', label: 'Caf\u00e9', salt: 97, zones: [
      { y: 74, dy: 4, x0: 30, x1: 370, n: [2, 3], kinds: ['clock', 'frame', 'pennant'] },
      { y: 182, dy: 0, x0: 36, x1: 364, n: [4, 5], kinds: ['mug', 'teacup', 'cake', 'jar', 'bottle', 'plant', 'teacup'] },
      { y: 292, dy: 0, x0: 34, x1: 366, n: [3, 4], kinds: ['chair', 'stool', 'cat', 'plant', 'sign'] }] }
  };
  // Picker order: the Ink Sketch themes, then the Halftone ones.
  var THEME_LIST = ['kitchen', 'park', 'garden', 'playroom', 'beach', 'market', 'harbour', 'cafe'];

  // ---- boxes and circles ----
  function box(it) { var d = K[it.kind]; return { x: it.x - d.w * it.s / 2, y: it.y - d.h * it.s, w: d.w * it.s, h: d.h * it.s }; }
  function pad(b, p) { return { x: b.x - p, y: b.y - p, w: b.w + 2 * p, h: b.h + 2 * p }; }
  function overlap(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }
  function ring(b) { return { cx: b.x + b.w / 2, cy: b.y + b.h / 2, rx: Math.max(16, b.w / 2 * 1.28 + 5), ry: Math.max(16, b.h / 2 * 1.28 + 5) }; }
  function ringBox(r) { return { x: r.cx - r.rx, y: r.cy - r.ry, w: 2 * r.rx, h: 2 * r.ry }; }
  function union(a, b) { var x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x: x, y: y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; }
  function inside(b) { return b.x >= 4 && b.x + b.w <= W - 4 && b.y >= 2; }

  function place(th, rnd) {
    var items = [], style = STYLES[th.style], count = {};
    th.zones.forEach(function (z, zi) {
      var n = z.n[0] + Math.floor(rnd() * (z.n[1] - z.n[0] + 1)), got = 0;
      for (var t = 0; t < n * 40 && got < n; t++) {
        var kind = pick(rnd, z.kinds), d = K[kind];
        if ((count[kind] || 0) >= 2) continue;
        var it = { id: items.length, kind: kind, zone: zi, s: 0.92 + rnd() * 0.16, x: z.x0 + rnd() * (z.x1 - z.x0), y: z.y + rnd() * z.dy,
          col: d.col ? pick(rnd, (d.pal && d.pal[th.style]) || style.palette) : null, flip: !!d.asym && rnd() < 0.5, seed: 1 + Math.floor(rnd() * 1e6) };
        var b = box(it);
        if (b.x < 4 || b.x + b.w > W - 4 || b.y < 2) continue;
        if (items.some(function (o) { return overlap(pad(b, 5), box(o)); })) continue;
        items.push(it); got++; count[kind] = (count[kind] || 0) + 1;
      }
    });
    return items;
  }

  var TYPES = ['remove', 'move', 'recolour', 'resize', 'flip'];
  function pickDiffs(th, items, rnd) {
    var style = STYLES[th.style], n = style.diffs[0] + Math.floor(rnd() * (style.diffs[1] - style.diffs[0] + 1));
    var order = shuffle(rnd, TYPES).slice(0, n);
    while (order.length < n) order.push(pick(rnd, TYPES));
    var used = {}, rings = [], diffs = [];
    function big(b) { return b.w * b.h >= style.area && Math.max(b.w, b.h) >= MIN_SIDE + 8 && Math.min(b.w, b.h) >= 12; }
    function freeRing(rs) {
      return rs.every(function (r) {
        var rb = ringBox(r);
        return rings.every(function (q) { return !overlap(pad(rb, 3), ringBox(q)); }) && rb.x > -6 && rb.x + rb.w < W + 6;
      });
    }
    function clearOf(b, self) { return inside(b) && items.every(function (o) { return o === self || !overlap(pad(b, 5), box(o)); }); }
    function tryType(type) {
      var cand = shuffle(rnd, items.filter(function (it) { return !used[it.id] && big(box(it)); }));
      for (var i = 0; i < cand.length; i++) {
        var it = cand[i], d = K[it.kind], b = box(it), df = { type: type, id: it.id }, rs;
        if (type === 'flip' && !d.asym) continue;
        if (type === 'recolour' && !d.col) continue;
        if (type === 'remove' || type === 'flip' || type === 'recolour') {
          rs = [ring(b)];
          if (type === 'recolour') df.col = style.recolour(it.col, rnd, d.pal && d.pal[th.style]);
        } else if (type === 'resize') {
          if (th.zones[it.zone].hang) continue;   // hung things keep their string length
          var ub = box({ x: it.x, y: it.y, s: it.s * style.grow, kind: it.kind });
          if (clearOf(ub, it)) { df.f = style.grow; rs = [ring(union(b, ub))]; }
          else {
            var dn = box({ x: it.x, y: it.y, s: it.s * style.shrink, kind: it.kind });
            if (Math.min(dn.w, dn.h) < 11) continue;
            df.f = style.shrink; rs = [ring(b)];
          }
        } else {   // move: same row, far enough that the old and new spots do not touch
          var z = th.zones[it.zone], ok = false;
          for (var t = 0; t < 30 && !ok; t++) {
            var nx = z.x0 + rnd() * (z.x1 - z.x0);
            if (Math.abs(nx - it.x) < b.w + 24) continue;
            var nb = box({ x: nx, y: it.y, s: it.s, kind: it.kind }), r2 = [ring(b), ring(nb)];
            if (clearOf(nb, it) && !overlap(pad(ringBox(r2[0]), 3), ringBox(r2[1])) && freeRing(r2)) { df.x = nx; rs = r2; ok = true; }
          }
          if (!ok) continue;
        }
        if (!freeRing(rs)) continue;
        used[it.id] = 1;
        rs.forEach(function (r) { rings.push(r); });
        df.rings = rs; diffs.push(df);
        return true;
      }
      return false;
    }
    for (var k = 0; k < order.length; k++) {
      if (!tryType(order[k]) && !shuffle(rnd, TYPES).some(tryType)) return null;
    }
    var kinds = {};
    diffs.forEach(function (d) { kinds[d.type] = 1; });
    return Object.keys(kinds).length >= 4 ? diffs : null;
  }

  // The level for a theme and seed (1-9999), or null. Same theme + seed = the same level.
  function makeLevel(theme, seed) {
    var th = THEMES[theme];
    if (!th || !(seed >= 1 && seed <= SEEDS && seed === Math.floor(seed))) return null;
    for (var attempt = 0; attempt < 60; attempt++) {
      var rnd = mulberry32((seed * 2654435761 + attempt * 40503 + th.salt) >>> 0);
      var items = place(th, rnd), diffs = pickDiffs(th, items, rnd);
      if (!diffs) continue;
      var right = items.map(function (it) { return Object.assign({}, it); })
        .filter(function (it) { return !diffs.some(function (d) { return d.id === it.id && d.type === 'remove'; }); });
      diffs.forEach(function (d) {
        var it = right.find(function (r) { return r.id === d.id; });
        if (!it) return;
        if (d.type === 'move') it.x = d.x;
        if (d.type === 'recolour') it.col = d.col;
        if (d.type === 'resize') it.s *= d.f;
        if (d.type === 'flip') it.flip = !it.flip;
      });
      return { theme: theme, style: th.style, seed: seed, code: code(theme, seed), attempt: attempt, left: items, right: right, diffs: diffs,
        par: STYLES[th.style].par * diffs.length };
    }
    return null;
  }

  // ---- codes ----
  function code(theme, seed) { return theme + '-' + ('000' + seed).slice(-4); }
  function parseCode(s) {
    var m = /^\s*([a-z]+)[\s-]*0*(\d{1,4})\s*$/i.exec(String(s || '').replace('\u00e9', 'e'));
    if (!m) return null;
    var t = m[1].toLowerCase(), n = +m[2];
    if (!THEMES[t] || n < 1 || n > SEEDS) return null;
    return { theme: t, seed: n, code: code(t, n) };
  }

  // ---- taps ----
  // Which difference (index) a tap at (x, y) in picture units is on, or -1. Ellipse test, a little slack.
  function hitTest(level, x, y) {
    for (var i = 0; i < level.diffs.length; i++) {
      var rs = level.diffs[i].rings;
      for (var j = 0; j < rs.length; j++) {
        var r = rs[j], q = Math.pow((x - r.cx) / r.rx, 2) + Math.pow((y - r.cy) / r.ry, 2);
        if (q <= 1.15) return i;
      }
    }
    return -1;
  }
  var WRONG_MS = 5000, HINT_MS = 20000;
  // Stars from the time with penalties: par or less 3, up to twice par 2, else 1.
  function stars(ms, par) { var s = ms / 1000; return s <= par ? 3 : s <= par * 2 ? 2 : 1; }

  // ---- Daily ----
  function dayKey(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  function daily(key) {
    var h = fnv('spotdiff ' + key);
    return { theme: THEME_LIST[h % THEME_LIST.length], seed: 1 + (Math.floor(h / 8) % SEEDS) };
  }

  // ---- saving: og.spotdiff.v1 ----
  // { v: 1, best: { "<code>": stars }, next: { "<theme>": seed }, days: { "<yyyy-mm-dd>": stars },
  //   cur: null | { code, day, found: [diff index...], t: ms (penalties in), wrong, hints }, paused }
  function blankSave() { return { v: 1, best: {}, next: {}, days: {}, cur: null }; }
  function readSave(raw) {
    var sv = blankSave(), o = raw, k;
    if (typeof raw === 'string') { try { o = JSON.parse(raw); } catch (e) { o = null; } }
    if (!o || typeof o !== 'object' || o.v !== 1) return sv;
    if (o.best && typeof o.best === 'object') for (k in o.best) { var s = +o.best[k], p = parseCode(k); if (p && p.code === k && s >= 1 && s <= 3) sv.best[k] = Math.floor(s); }
    if (o.next && typeof o.next === 'object') for (k in o.next) { var n = +o.next[k]; if (THEMES[k] && n >= 1 && n <= SEEDS) sv.next[k] = Math.floor(n); }
    if (o.days && typeof o.days === 'object') for (k in o.days) { var d = +o.days[k]; if (/^\d{4}-\d\d-\d\d$/.test(k) && d >= 1 && d <= 3) sv.days[k] = Math.floor(d); }
    var c = o.cur, pc = c && typeof c === 'object' ? parseCode(c.code) : null;
    if (pc && pc.code === c.code && Array.isArray(c.found) && (c.day == null || /^\d{4}-\d\d-\d\d$/.test(c.day))) {
      var lv = makeLevel(pc.theme, pc.seed), seen = {};
      var found = c.found.filter(function (i) { var ok = i === Math.floor(i) && i >= 0 && i < lv.diffs.length && !seen[i]; seen[i] = 1; return ok; });
      if (found.length < lv.diffs.length) {
        sv.cur = { code: pc.code, day: c.day || null, found: found, t: Math.max(0, Math.min(864e5, +c.t || 0)),
          wrong: Math.max(0, Math.floor(+c.wrong || 0)), hints: Math.max(0, Math.floor(+c.hints || 0)) };
      }
    }
    return sv;
  }
  // A level cleared: keep the best stars, move that theme on. Returns the stars.
  function clear(sv, level, ms, day) {
    var s = stars(ms, level.par);
    if (day) sv.days[day] = Math.max(sv.days[day] || 0, s);
    sv.best[level.code] = Math.max(sv.best[level.code] || 0, s);
    if (!day && (sv.next[level.theme] || 1) <= level.seed) sv.next[level.theme] = Math.min(SEEDS, level.seed + 1);
    return s;
  }
  function cleared(sv, theme) { var n = 0; for (var k in sv.best) if (!theme || k.indexOf(theme + '-') === 0) n++; return n; }

  var STATS = {
    id: 'spotdiff', name: 'Spot the Difference', href: 'games/spotdiff/',
    fields: [{ id: 'played', label: 'Pictures cleared' }, 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'ink', label: 'Ink Sketch' }, { id: 'ht', label: 'Halftone Line' }, { id: 'daily', label: 'Daily' }],
    sums: [{ key: 'found', label: 'Differences found' }, { key: 'wrong', label: 'Wrong taps' }, { key: 'hints', label: 'Hints used' }, { key: 'daily', label: 'Daily clears' }],
    dist: { key: 'stars', max: 3, label: 'Stars' }
  };

  var SpotDiff = {
    W: W, H: H, SEEDS: SEEDS, STYLES: STYLES, K: K, THEMES: THEMES, THEME_LIST: THEME_LIST, TYPES: TYPES, STATS: STATS,
    WRONG_MS: WRONG_MS, HINT_MS: HINT_MS,
    mulberry32: mulberry32, fnv: fnv, box: box, ring: ring, ringBox: ringBox, overlap: overlap,
    makeLevel: makeLevel, code: code, parseCode: parseCode, hitTest: hitTest, stars: stars,
    dayKey: dayKey, daily: daily, blankSave: blankSave, readSave: readSave, clear: clear, cleared: cleared
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SpotDiff;
  else root.SpotDiff = SpotDiff;
})(this);
