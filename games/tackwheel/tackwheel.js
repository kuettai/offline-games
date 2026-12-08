// Tack Wheel rules, no DOM. A wheel turns in the middle; each tap fires one tack
// up from the bottom. It sticks in the wheel where it lands. If its head touches
// another tack, the try fails. Place every tack of the level to clear it.
// Angles are in radians, measured on the wheel (0 = the wheel's own mark), so a
// stuck tack keeps its angle while the wheel turns. The wheel's turn at time t
// (seconds of play) comes from the level's motion, in closed form, so the same
// level always turns the same way (tests and the UI share angleAt).
// Levels: 100 made once by a seeded generator (a fixed list, pinned in the tests),
// and a Daily level from the date. State is plain JSON (saved by the UI).
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;
  // Drawing sizes, in board units (the canvas is 300 x 400): wheel centre (150, 150).
  var GEO = { cx: 150, cy: 150, core: 44, reach: 118, head: 6.5, w: 300, h: 400, startY: 372 };
  // Two heads touch when their centres are closer than two head radii (a small gap kept).
  var MIN_GAP = 2 * Math.asin((GEO.head + 0.6) / GEO.reach);
  // A tack flies straight up and lands at the bottom of the wheel.
  var FIRE = Math.PI / 2;            // screen angle of the landing spot (y points down)
  var FLIGHT = 0.11;                 // seconds from tap to landing
  var COUNT = 100;
  var MOTIONS = ['steady', 'wobble', 'surge', 'flip'];

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function norm(a) { a %= TAU; return a < 0 ? a + TAU : a; }
  // Shortest distance between two angles, 0..PI.
  function gap(a, b) { var d = Math.abs(norm(a) - norm(b)); return d > Math.PI ? TAU - d : d; }
  function r3(x) { return Math.round(x * 1000) / 1000; }

  // How far the wheel has turned after t seconds.
  //   steady: one speed.  wobble: speeds up and slows down (never stops).
  //   surge: speeds up, slows, and turns back for a moment.  flip: sweeps one way, then the other.
  function angleAt(lv, t) {
    var m = lv.motion, w = m.w * m.dir;
    if (m.type === 'steady') return w * t;
    if (m.type === 'wobble' || m.type === 'surge') {
      var om = TAU / m.p;                  // speed = w * (1 + k sin(om t))
      return w * (t + m.k * (1 - Math.cos(om * t)) / om);
    }
    if (m.type === 'flip') {               // a triangle wave: w for p seconds, then -w for p seconds
      var c = t % (2 * m.p);
      return w * (c <= m.p ? c : 2 * m.p - c) + w * m.drift * t;
    }
    return 0;
  }
  // Screen speed sign at t (1 one way, -1 back), for the UI arrow.
  function turning(lv, t) {
    var d = angleAt(lv, t + 0.02) - angleAt(lv, t);
    return d > 0 ? 1 : d < 0 ? -1 : 0;
  }

  // How many more tacks fit between the tacks already in (each gap holds floor(g / MIN_GAP) - 1).
  function room(angles) {
    if (!angles.length) return Math.floor(TAU / MIN_GAP);
    var a = angles.map(norm).sort(function (x, y) { return x - y; }), n = 0;
    for (var i = 0; i < a.length; i++) {
      var g = i + 1 < a.length ? a[i + 1] - a[i] : a[0] + TAU - a[i];
      n += Math.max(0, Math.ceil(g / MIN_GAP - 1e-9) - 1);
    }
    return n;
  }

  // One level from a seed and a hardness d (0 = first level, 1 = last).
  function make(seed, d, num) {
    var r = mulberry32(seed), pick = function (lo, hi) { return lo + (hi - lo) * r(); };
    var n = 6 + Math.round(9 * d) + Math.floor(r() * 3);                   // tacks to place: 6..17
    var pre = num != null && num <= 3 ? 0 : Math.min(11, Math.round(8 * d) + Math.floor(r() * 3));
    var type = 'steady';
    if (num == null || num > 8) {
      var pool = d < 0.3 ? [0, 0, 1, 3] : d < 0.6 ? [0, 1, 2, 3] : [1, 2, 2, 3, 3];
      type = MOTIONS[pool[Math.floor(r() * pool.length)]];
    }
    var motion = { type: type, w: r3(pick(1.5, 1.8) + 1.8 * d), dir: r() < 0.5 ? 1 : -1, k: 0, p: 0, drift: 0 };
    if (type === 'wobble') { motion.k = r3(pick(0.45, 0.8)); motion.p = r3(pick(1.6, 3)); }
    if (type === 'surge') { motion.k = r3(pick(1.25, 1.7)); motion.p = r3(pick(2, 3.4)); }
    if (type === 'flip') { motion.p = r3(pick(0.9, 2.2 - 0.6 * d)); motion.drift = r3(pick(0.3, 0.6)); }
    // Pins already in: spread out (never closer than 2.5 gaps), and enough room left for n more, twice over.
    var angles = [];
    for (var tries = 0; angles.length < pre && tries < 4000; tries++) {
      var a = r3(r() * TAU);
      if (angles.every(function (b) { return gap(a, b) >= 2.5 * MIN_GAP; }) && room(angles.concat([a])) >= 2 * n) angles.push(a);
    }
    return { num: num == null ? 0 : num, n: n, pre: angles, motion: motion };
  }

  var BASE_SEED = 0x7ac1;
  var LEVELS = [];
  for (var i = 1; i <= COUNT; i++) LEVELS.push(make((BASE_SEED + i * 7919) >>> 0, (i - 1) / (COUNT - 1), i));
  function level(num) { return LEVELS[num - 1] || null; }

  // Daily: one level a day from the local date key 'yyyy-mm-dd', middle to hard.
  function dayKey(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  function daily(key) {
    var s = 0, k = String(key);
    for (var j = 0; j < k.length; j++) s = (Math.imul(s, 31) + k.charCodeAt(j)) >>> 0;
    var d = 0.4 + 0.4 * mulberry32(s ^ 0x9e37)();
    var lv = make((s ^ 0xda11) >>> 0, d, null);
    lv.day = k;
    return lv;
  }

  // A try at a level: the tacks in the wheel (angle on the wheel, pre = was there at the start).
  function create(lv) {
    return { pins: lv.pre.map(function (a) { return { a: a, pre: true }; }), left: lv.n, placed: 0, t: 0, over: null, hit: -1 };
  }
  // Where on the wheel a tack lands when the wheel has turned by `turn`.
  function landAt(turn) { return norm(FIRE - turn); }
  // The tack it would touch at wheel angle a, or -1.
  function clash(st, a) {
    for (var j = 0; j < st.pins.length; j++) if (gap(a, st.pins[j].a) < MIN_GAP) return j;
    return -1;
  }
  // A tack lands now (the wheel has turned by `turn`). Returns { ok, a, hit, over }.
  function stick(st, turn) {
    if (st.over) return null;
    var a = r3(landAt(turn)), h = clash(st, a);
    if (h >= 0) { st.over = 'fail'; st.hit = h; return { ok: false, a: a, hit: h, over: 'fail' }; }
    st.pins.push({ a: a });
    st.left--; st.placed++;
    if (st.left <= 0) st.over = 'win';
    return { ok: true, a: a, hit: -1, over: st.over };
  }
  // Stars by tries that failed before the win: none 3, one or two 2, more 1.
  function stars(fails) { return fails <= 0 ? 3 : fails <= 2 ? 2 : 1; }

  // ---- saving: og.tackwheel.v1 ----
  // { v: 1, best: { "<num>": stars }, days: { "<yyyy-mm-dd>": stars }, cur: null | { lv: num | 'daily',
  //   day, fails, pins: [wheel angles placed this try], t } }
  function blankSave() { return { v: 1, best: {}, days: {}, cur: null }; }
  function cleared(sv) { var n = 0; for (var k in sv.best) if (sv.best[k] > 0) n++; return n; }
  // Highest level you may play: one past the highest cleared (levels unlock in order).
  function unlocked(sv) {
    var top = 0;
    for (var k in sv.best) if (sv.best[k] > 0 && +k > top) top = +k;
    return Math.min(COUNT, top + 1);
  }
  function readSave(raw) {
    var sv = blankSave(), o = raw;
    if (typeof raw === 'string') { try { o = JSON.parse(raw); } catch (e) { o = null; } }
    if (!o || typeof o !== 'object' || o.v !== 1) return sv;
    if (o.best && typeof o.best === 'object') {
      for (var k in o.best) { var s = +o.best[k], nm = +k; if (nm >= 1 && nm <= COUNT && nm === Math.floor(nm) && s >= 1 && s <= 3) sv.best[nm] = Math.floor(s); }
    }
    if (o.days && typeof o.days === 'object') {
      for (var dk in o.days) { var ds = +o.days[dk]; if (/^\d{4}-\d\d-\d\d$/.test(dk) && ds >= 1 && ds <= 3) sv.days[dk] = Math.floor(ds); }
    }
    var c = o.cur;
    if (c && typeof c === 'object' && Array.isArray(c.pins) && (c.lv === 'daily' ? typeof c.day === 'string' : (+c.lv >= 1 && +c.lv <= unlocked(sv)))) {
      var lv = c.lv === 'daily' ? daily(c.day) : level(+c.lv);
      var st = create(lv), ok = c.pins.length < lv.n;
      c.pins.forEach(function (a) { if (!ok || typeof a !== 'number' || !isFinite(a) || clash(st, a) >= 0) { ok = false; return; } st.pins.push({ a: r3(norm(a)) }); });
      if (ok) sv.cur = { lv: c.lv === 'daily' ? 'daily' : +c.lv, day: c.lv === 'daily' ? c.day : undefined, fails: Math.max(0, Math.floor(+c.fails || 0)),
        pins: c.pins.map(function (a) { return r3(norm(a)); }), t: Math.max(0, +c.t || 0) };
    }
    return sv;
  }
  // Rebuild a try from a saved cur (null when there is none).
  function resume(cur) {
    if (!cur) return null;
    var lv = cur.lv === 'daily' ? daily(cur.day) : level(cur.lv), st = create(lv);
    cur.pins.forEach(function (a) { st.pins.push({ a: a }); st.left--; st.placed++; });
    st.t = cur.t;
    return { lv: lv, st: st };
  }
  // A level cleared: keep the best stars. Returns the stars for this clear.
  function clear(sv, lv, fails) {
    var s = stars(fails);
    if (lv.day) sv.days[lv.day] = Math.max(sv.days[lv.day] || 0, s);
    else sv.best[lv.num] = Math.max(sv.best[lv.num] || 0, s);
    return s;
  }

  // For the stats page (js/stats.js has the same entry). One record per level cleared (a miss is
  // not a loss: you just try again), so the streak counts days in a row with a clear.
  var STATS = {
    id: 'tackwheel', name: 'Tack Wheel', href: 'games/tackwheel/',
    fields: [{ id: 'played', label: 'Levels cleared' }, 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'all', label: 'Highest level cleared' }],
    sums: [{ key: 'tries', label: 'Tries' }, { key: 'tacks', label: 'Tacks placed' }, { key: 'daily', label: 'Daily clears' }],
    dist: { key: 'stars', max: 3, label: 'Stars' }
  };

  var TackWheel = {
    TAU: TAU, GEO: GEO, MIN_GAP: MIN_GAP, FIRE: FIRE, FLIGHT: FLIGHT, COUNT: COUNT, MOTIONS: MOTIONS, LEVELS: LEVELS, STATS: STATS,
    mulberry32: mulberry32, norm: norm, gap: gap, angleAt: angleAt, turning: turning, room: room, make: make,
    level: level, dayKey: dayKey, daily: daily, create: create, landAt: landAt, clash: clash, stick: stick, stars: stars,
    blankSave: blankSave, readSave: readSave, resume: resume, clear: clear, cleared: cleared, unlocked: unlocked
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = TackWheel;
  else root.TackWheel = TackWheel;
})(typeof window !== 'undefined' ? window : globalThis);
