// Bug Path Library, part 4 of 4: the tower and bug mini animations, open, back, close (window.BugPathLib).
(function () {
  'use strict';
  var priv = window.BugPathLibParts;   // names shared between the Library parts (CODE-STRUCTURE.md)
  if (!window.BugPath || !window.BugPathArt) return;   // as part 1
  var lib = priv.st;
  var ART = priv.ART, BP = priv.BP, BUG_WORLD = priv.BUG_WORLD, H = priv.H, LOOP = priv.LOOP, PLACES = priv.PLACES,
      baseAnim = priv.baseAnim, beat = priv.beat, build = priv.build, card = priv.card, changes = priv.changes,
      comboAnim = priv.comboAnim, disWhy = priv.disWhy, hitsBox = priv.hitsBox, iconCanvas = priv.iconCanvas,
      list = priv.list, num = priv.num, placeAnim = priv.placeAnim, placeStages = priv.placeStages,
      placeWorld = priv.placeWorld;
  priv.bugObj = bugObj; priv.goBack = goBack; priv.scene = scene; priv.seg = seg; priv.start = start;
  priv.stop = stop;
  // ---- the mini animations: the game's own bug and effect drawing on a strip of road
  // A straight road at height y (tiles): a bug at x has d = x + 1, so it faces along the road.
  function line(W, y) { return { seg: [{ a: [-1, y], b: [W + 1, y], at: 0, l: W + 2 }], len: W + 2, tiles: {} }; }
  function scene(W, y) { return { paths: [line(W || 20, y || 0)], towers: [], bugs: [], split: {}, laneQ: {}, water: {}, mods: {} }; }
  // Scene units: x in ninths of the width (U px), y in V px; Z = the game's tile size for bug and effect sizes.
  lib.Z = 50; lib.ROAD = 2.2; lib.UW = 9; lib.U = 36; var V = H / 3.3;
  function bugObj(k, x, y, o) {
    var B = BP.BUGS[k], b = { t: k, pos: [x, y], d: x + 1, path: 0, hp: B.hp, max: B.hp, id: 3, slowT: 0, acidT: 0, leaf: B.leaf || 0, under: 0 };
    for (var j in o || {}) b[j] = o[j];
    return b;
  }
  function seg(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }
  // f(A, t, W): A = { bug(k, x, o), tower(k, x, y, lvl), fx(type, start, life, o) }; x, y in tiles; W = width in tiles.
  // still: the time drawn under reduced motion.
  function towerAnim(k) {
    var T = BP.TOWERS[k], kind = T.kind, R = lib.ROAD;
    if (kind === 'squad') return { still: 1.2, f: function (A, t) {   // v1.146.0 the Factory: an Ant walks to the flag, a soldier holds and jabs it
      var x = Math.min(2.6 + t * 1.6, 4.4), hp = t < 1.6 ? 3 : 0;
      A.tower(k, 1.1, 0.9); A.flag(4.9, R); A.soldier(4.75, R - 0.05, t >= 1.1 ? Math.sin(t * 14) : 0);
      if (t >= 1.1 && t < 1.6) A.fx('hit', 1.2, 0.3, { x: 4.4, y: R, col: '#2a5ea8', n: 3 });
      if (hp > 0) A.bug('ant', x, { hp: t < 1.3 ? 3 : 1, max: 3 }); else A.fx('pop', 1.6, 0.4, { x: 4.4, y: R });
    } };
    if (kind === 'point') return { still: 0.42, f: function (A, t) {
      var x = 3 + t * 1.0, hp = t < 0.48 ? 2 : t < 1.18 ? 1 : 0;
      A.tower(k, 1.1, 0.9);
      [0.2, 0.9].forEach(function (s0) { A.fx('shot', s0, 0.28, { x: x, y: R, from: [1.1, 0.9], text: '-' + T.dmg }); });
      if (hp > 0) A.bug('ant', x, { hp: hp, max: 2 }); else A.fx('pop', 1.18, 0.4, { x: x, y: R });
    } };
    if (kind === 'blast') return { still: 0.55, f: function (A, t) {
      var xs = [3.2, 4.0, 4.8].map(function (x) { return x + t * 0.8; });
      A.tower(k, 1.1, 0.9);
      A.fx('splash', 0.2, 1.2, { x: xs[1], y: R, r: lib.Z * T.splash * 0.45, from: [1.1, 0.9], seed: 4 });
      xs.forEach(function (x) { if (t < 0.58) A.bug('ant', x); else A.fx('pop', 0.58, 0.4, { x: x, y: R }); });
    } };
    if (kind === 'glue') return { still: 1.0, f: function (A, t) {
      var x = 3 + Math.min(t, 0.5) * 1.0 + Math.max(0, t - 0.5) * 0.5;
      A.tower(k, 1.1, 0.9);
      A.fx('glueHit', 0.35, 0.4, { x: x, y: R, seed: 5 });
      A.bug('ant', x, { slowT: t >= 0.5 ? 2 - (t - 0.5) : 0 });
    } };
    if (kind === 'spark') return { still: 0.42, f: function (A, t) {
      var xs = [3.0, 4.2, 5.4].map(function (x) { return x + t * 0.9; }), hp = t < 1.2 ? (t < 0.4 ? 2 : 1) : 0;
      A.tower(k, 1.1, 0.9);
      [0.3, 1.1].forEach(function (s0) { A.fx('chain', s0, 0.4, { pts: [[1.1, 0.9]].concat(xs.map(function (x) { return [x, R]; })) }); });
      xs.forEach(function (x) { if (hp) A.bug('ant', x, { hp: hp, max: 2 }); else A.fx('pop', 1.2, 0.4, { x: x, y: R }); });
    } };
    if (kind === 'crush') return { still: 0.72, f: function (A, t) {
      var x = 3 + t * 0.8;
      A.tower(k, 3.6, 0.9);
      A.fx('thump', 0.6, 0.5, { x: 3.48, y: R, r: lib.Z * 0.8 }); A.fx('hit', 0.6, 0.4, { x: 3.48, y: R - 0.3, text: '-' + T.dmg, col: 'spot' });
      if (t < 0.6) A.bug('beetle', x); else A.fx('shellBreak', 0.6, 0.35, { x: 3.48, y: R, z: lib.Z * 0.36 });
    } };
    if (kind === 'push') return { still: 0.95, f: function (A, t) {
      var x = 2.6 + t * 0.9 - T.push * seg(t, 0.8, 1.0);
      A.tower(k, 3.6, 0.9);
      A.fx('spray', 0.8, 0.5, { x: 3.6, y: 0.9, pts: [[x, R]] });
      A.bug('ant', x);
    } };
    if (kind === 'cloud') return { still: 1.0, f: function (A, t) {
      var xs = [3.3, 4.3].map(function (x) { return x + t * 0.6; }), hp = 2 - 1.2 * seg(t, 0.5, 2);
      A.tower(k, 1.1, 0.9);
      A.fx('splash', 0.2, 0.6, { x: 4.0, y: R, r: lib.Z * T.cloud * 0.4, from: [1.1, 0.9], seed: 2, col: '#8a6a4a' });
      if (t > 0.45) A.cloud(4.3, R, T.cloud, seg(t, 0.45, 0.8) * (1 - seg(t, 1.8, 2)));
      xs.forEach(function (x) { A.bug('ant', x, { hp: hp, max: 2 }); });
    } };
    if (kind === 'mirror') return { still: 0.5, f: function (A, t) {
      var xs = [2.4, 5.4, 6.6].map(function (x) { return x + t * 0.5; }), M = [4.3, 0.7];
      A.tower('lamp', 1.0, 0.9); A.tower(k, M[0], M[1]);
      A.fx('chain', 0.3, 0.4, { pts: [[1.0, 0.9], [xs[0], R]] });
      A.fx('hit', 0.42, 0.3, { x: M[0], y: M[1], col: '#e0a92a', n: 8 });
      A.fx('chain', 0.45, 0.4, { pts: [M, [xs[1], R], [xs[2], R]] });
      xs.forEach(function (x) { A.bug('ant', x); });
    } };
    if (kind === 'bolt') return { still: 0.6, f: function (A, t) {
      var xs = [3.2, 4.3, 5.4].map(function (x) { return x + t * 0.6; }), hp = t < 0.6 ? 2 : 1;
      A.tower(k, 1.1, 0.9);
      A.fx('bolt', 0.5, 0.25, { x: 0, y: 0, pts: [[1.1, 0.9]].concat(xs.map(function (x) { return [x, R]; })) });
      A.fx('mult', 0.5, 0.6, { x: xs[0], y: R - 0.6, v: 2 });
      xs.forEach(function (x) { A.bug('ant', x, { hp: hp, max: 2, wetT: 2 }); });
    } };
    if (kind === 'soak') return { still: 0.7, f: function (A, t) {
      var xs = [3.4, 4.2].map(function (x) { return x + t * 0.6; });
      A.tower(k, 1.1, 0.9);
      A.fx('soak', 0.5, 0.4, { x: xs[0] + 0.4, y: R, r: T.splash });
      xs.forEach(function (x) { A.bug('ant', x, { wetT: t > 0.55 ? 2 : 0 }); });
    } };
    if (kind === 'flame') return { still: 0.5, f: function (A, t) {
      var x = 3 + t * 0.8, hp = t < 0.45 ? 2 : t < 1.1 ? 1 : 0;
      A.tower(k, 2.6, 0.9);
      [0.3, 0.95].forEach(function (s0) { A.fx('flame', s0, 0.25, { x: x, y: R, from: [2.6, 0.9], r: T.splash }); });
      A.fx('mult', 0.95, 0.6, { x: x, y: R - 0.6, v: 2 });
      if (hp) A.bug('ant', x, { hp: hp, max: 2, oilT: t > 0.2 ? 2 : 0 }); else A.fx('pop', 1.1, 0.4, { x: x, y: R });
    } };
    if (kind === 'blow') return { still: 0.95, f: function (A, t) {
      var x = 2.6 + t * 1.1 - T.push * 1.6 * seg(t, 0.8, 1.0);
      A.tower(k, 3.8, 0.9);
      A.fx('wind', 0.8, 0.4, { x: 3.8, y: 0.9, pts: [[x, R - 0.4]] });
      A.bug('hfly', x, { y: R - 0.4 });
    } };
    if (kind === 'snipe') return { still: 0.9, f: function (A, t) {   // v1.124.0: a red aim line, then one shot across the strip
      var x = 4 + t * 0.6, hp = t < 0.9 ? 2 : 1;
      A.tower(k, 0.8, 0.9);
      A.fx('snipeShot', 0.9, 0.3, { x: x, y: R, from: [0.8, 0.9], pts: [[x, R]], line: 0 });
      A.bug('beetle', x, { hp: hp, max: 2 });
    } };
    if (kind === 'sling') return { still: 0.75, f: function (A, t) {   // v1.123.0: a pebble at a moth, a burst hits the moths near it
      var xs = [3.2, 3.8].map(function (x) { return x + t * 0.9; }), hp = t < 0.6 ? 2 : t < 1.4 ? 1 : 0;
      A.tower(k, 1.1, 0.9);
      [0.3, 1.1].forEach(function (s0) { A.fx('pebble', s0, 0.32, { x: xs[0] + s0 * 0.9, y: R - 0.4, from: [1.1, 0.9] }); A.fx('burst', s0 + 0.16, 0.3, { x: xs[0] + s0 * 0.9, y: R - 0.4, r: lib.Z * T.splash }); });
      xs.forEach(function (x) { if (hp) A.bug('moth', x, { hp: hp, max: 2, y: R - 0.4 }); else A.fx('pop', 1.4, 0.4, { x: x, y: R - 0.4 }); });
    } };
    if (kind === 'trap') return { still: 1.25, f: function (A, t) {
      var x = 3.2 + t * 1.0, snapAt = 1.2;
      A.tower(k, 4.5, R, t >= snapAt && t < 1.9 ? -1 : 0);
      A.fx('thump', snapAt, 0.4, { x: 4.5, y: R, r: lib.Z * 0.5 }); A.fx('hit', snapAt, 0.3, { x: 4.5, y: R - 0.2, col: 'spot', n: 6, text: 'SNAP' });
      if (t < snapAt) A.bug('ant', x); else A.fx('pop', snapAt + 0.05, 0.4, { x: 4.5, y: R });
    } };
    // v1.132.2 the 4 towers that had no loop (Sugar Cube, Candle, Flytrap, Honey Pot); numbers from TOWERS
    if (kind === 'sugar') return { still: 1.2, f: function (A, t) {   // Ants stop and chew; the cube's health drops; at 0 it crumbles
      var hp = Math.max(0, T.hp - 2 * T.chew * Math.max(0, t - 0.5) * (T.hp / 2.4)), gone = hp <= 0, xs = [Math.min(2.2 + t * 2, 4.05), Math.min(1.5 + t * 2, 3.55)];
      if (!gone) { A.tower(k, 4.6, R); A.label(4.6, R - 0.9, num(Math.ceil(hp)) + ' / ' + T.hp, '#8a3a00'); } else A.fx('pop', 1.7, 0.3, { x: 4.6, y: R });
      xs.forEach(function (x, i) { A.bug('ant', gone ? x + (t - 1.7) * 2 : x, { id: 20 + i }); });
      if (!gone && t > 0.5) A.label(3.8, R + 0.8, 'chewing', '#4a4a47');
    } };
    if (kind === 'candle') return { still: 0.9, f: function (A, t) {   // a Pin shot through the flame sets the bug burning
      var x = 3.6 + t * 0.8, lit = t > 0.6, hp = lit ? 4 - T.burn * Math.min(T.burnT, t - 0.6) : 4;
      A.tower('pin', 1.0, 0.9); A.tower(k, 2.3, 0.75); A.ring(2.3, 0.75, T.range, '#e8590c', 1, 0.5);
      A.fx('shot', 0.45, 0.2, { x: 3.6 + 0.6 * 0.8, y: R, from: [1.0, 0.9], text: '-1' });
      A.bug('ant', x, { hp: hp, max: 4, burnT: lit ? 2 : 0, burnF: T.burn, burnC: 1 });
      if (lit) A.label(x, R - 0.85, 'burns ' + num(T.burn) + '/s, ' + num(T.burnT) + ' s', '#c0392b');
    } };
    if (kind === 'chomp') return { still: 1.1, f: function (A, t) {   // eats an Ant whole, digests T.rate s; an Elite only gets a bite
      var ate = t > 0.5, dig = ate ? Math.min(1, (t - 0.5) / 1.4) : 0;
      A.tower(k, 4.2, 0.9);
      if (!ate) A.bug('ant', 2.6 + t * 2.4, {}); else A.fx('pop', 0.5, 0.3, { x: 3.8, y: R });
      if (ate) { A.ring(4.2, 0.9, 0.42, '#2f7a3a', 0, 0.9 * (1 - dig) + 0.1); A.label(4.2, 0.2, 'digests ' + num(T.rate) + ' s', '#2f7a3a'); }
      A.bug('beetle', 1.4 + t * 1.2, { tier: 2, id: 9, hp: t > 1.6 ? 0.6 : 1, max: 1 });
      if (t > 1.6) A.label(3.4, R + 0.8, 'Elite: bite ' + T.bite, '#8a3a00');
    } };
    if (kind === 'honey') return { still: 1.5, f: function (A, t) {   // fills over the wave, pays at the wave end until paid back
      var fill = Math.min(1, t / 1.3);
      A.tower(k, 3.0, 0.9); A.sq(3.0, 0.9 + 0.35 - 0.35 * fill, '#e0a800', 0.35, 0.6, 0.7 * fill);
      if (t > 1.3) { A.fx('hit', 1.3, 0.6, { x: 3.0, y: 0.6, text: '+' + T.pay, n: 6 }); A.label(5.6, 0.9, 'wave end: +' + T.pay + ' gold', '#8a5a00'); A.label(5.6, 1.5, 'until ' + T.hold + ' paid', '#4a4a47'); }
      A.bug('ant', 1 + t * 3.2, {});
    } };
    return { still: 0.5, f: function (A) { A.tower(k, 1.1, 0.9); } };
  }
  function bugAnim(k, W) {
    var B = BP.BUGS[k], R = lib.ROAD, mid = W / 2, x0 = mid - B.sp * 1.1;
    function walk(t) { return x0 + B.sp * 1.1 * t; }
    if (B.dig) return { still: 1.0, f: function (A, t) {
      var jump = B.digJump === 0 ? 0 : 1.2, x = walk(t) + jump * seg(t, 0.7, 1.3);
      A.fx('clods', 0.7, 0.4, { x: walk(0.7), y: R, small: !B.boss }); A.fx('clods', 1.3, 0.4, { x: x, y: R, up: true, small: !B.boss });
      A.bug(k, x, { under: t >= 0.7 && t < 1.3 ? 1 : 0 });
    } };
    if (B.hop) return { still: 1.2, f: function (A, t) {
      var q = seg(t, 1.0, 1.4), x = x0 + B.sp * t + 2 * q, y = R - 0.9 * Math.sin(q * Math.PI);
      A.fx('build', 1.4, 0.5, { x: x, y: R - 0.3, cost: 0 });
      A.bug(k, x, { y: y });
    } };
    if (B.web) return { still: 1.0, f: function (A, t) {
      var x = walk(t), tw = [x0 + 2.2, 0.8];
      A.tower('pin', tw[0], tw[1]);
      A.fx('webShot', 0.6, 0.6, { x: tw[0], y: tw[1], from: [walk(0.6), R] });
      if (t > 0.84) A.web(tw[0], tw[1], 1 - seg(t, 1.8, 2));
      A.bug(k, x);
    } };
    if (B.leaf) return { still: 0.8, f: function (A, t) {
      var x = walk(t);
      A.tower('pin', 1.1, 0.9);
      A.fx('shot', 0.5, 0.28, { x: walk(0.62), y: R, from: [1.1, 0.9], text: '' });
      A.fx('leafHit', 0.66, 0.4, { x: walk(0.66), y: R, seed: 3 });
      A.bug(k, x, { leaf: t < 0.66 ? 2 : 1 });
    } };
    if (B.hide) return { still: 1.0, lamp: [mid, 0.9], f: function (A, t) { A.tower('lamp', mid, 0.9); A.bug(k, walk(t)); } };
    if (B.shell && !B.boss) return { still: 0.72, f: function (A, t) {
      A.tower('pin', 1.1, 0.9);
      A.fx('shot', 0.5, 0.28, { x: walk(0.62), y: R, from: [1.1, 0.9], col: 'muted', n: 5, text: 'clink' });
      A.bug(k, walk(t));
    } };
    if (B.split) return { still: 1.5, f: function (A, t) {
      var at = 1.4, x = walk(Math.min(t, at));
      if (t < at && B.aura) { A.ring(x, R, BP.AURAS[B.aura].r, ART.auraCol(B.aura), 1, 0.8); A.bug('ant', x + 0.9, { id: 12, aur: (function () { var o = {}; o[B.aura] = 1; return o; })(), sh: B.aura === 'shield' ? 1 : 0 }); }   // v1.130.0 its aura ring and a bug in it
      if (t < at) A.bug(k, x);
      else {
        A.fx('pop', at, 0.4, { x: x, y: R, boss: B.boss });
        B.split.slice(0, 4).forEach(function (c, i) { A.bug(c, x - 0.35 * Math.min(4, B.split.length) + i * 0.7 + (t - at) * BP.BUGS[c].sp, { id: 10 + i }); });
      }
    } };
    return { still: 0.6, f: function (A, t) { A.bug(k, walk(t)); } };
  }
  function start(kind, k) {
    lib.cv = lib.el.querySelector('#lib-cv'); if (!lib.cv) return;
    lib.g = lib.cv.getContext('2d'); lib.dpr = Math.min(2, window.devicePixelRatio || 1);
    size();
    lib.Z = kind === 'bug' && BP.BUGS[k].boss ? 50 : kind === 'tiers' ? 46 : 64;   // the game's tile size here: bugs read at about 2x the board
    lib.anim = kind === 'tower' ? towerAnim(k) : kind === 'combo' ? comboAnim(k) || { still: 0.5, f: function () {} } : kind === 'place' ? placeAnim(k) : kind === 'base' ? baseAnim(k) : kind === 'tiers' ? { still: 1, f: function (A, t) { A.bug('ant', 2.4 + t * 0.6, { tier: 2, id: 4 }); A.bug('roach', 4.8 + t * 0.6, { tier: 3, id: 5 }); A.bug('ant', 6.1 + t * 0.66, { id: 6 }); } } : bugAnim(k, lib.UW);
    lib.t0 = 0; lib.frames = 0; lib.flat = 0;
    if (ART.reduced()) { paint(lib.anim.still); return; }
    lib.raf = requestAnimationFrame(tick);
  }
  function size() { lib.cw = Math.max(200, lib.cv.parentNode.clientWidth - 2); lib.U = lib.cw / lib.UW; lib.cv.width = Math.round(lib.cw * lib.dpr); lib.cv.height = Math.round(H * lib.dpr); lib.cv.style.width = lib.cw + 'px'; lib.cv.style.height = H + 'px'; }
  function tick(now) {
    if (!lib.t0) lib.t0 = now;
    paint(((now - lib.t0) / 1000) % LOOP);
    lib.raf = requestAnimationFrame(tick);
  }
  function stop() { if (lib.raf) cancelAnimationFrame(lib.raf); lib.raf = 0; lib.anim = null; }
  function paint(t) {
    var C = ART.colors(), W = lib.UW, st = scene(lib.cw / lib.Z, lib.ROAD * V / lib.Z), list = [], R = lib.ROAD;
    lib.frames++;
    if (lib.anim.gust) { st.cols = lib.cw / lib.Z; st.rows = H / lib.Z; }
    if (lib.anim.lamp) st.towers = [{ k: 'lamp', c: lib.anim.lamp[0] * lib.U / lib.Z - 0.5, r: lib.anim.lamp[1] * V / lib.Z - 0.5, lvl: 0 }];
    lib.g.setTransform(lib.dpr, 0, 0, lib.dpr, 0, 0);
    lib.g.fillStyle = '#f3f1ea'; lib.g.fillRect(0, 0, lib.cw, H);
    lib.g.fillStyle = '#e2d6bd'; lib.g.fillRect(0, (R - 0.5) * V, lib.cw, V);
    lib.g.fillStyle = C.line; lib.g.fillRect(0, (R - 0.5) * V, lib.cw, 1); lib.g.fillRect(0, (R + 0.5) * V - 1, lib.cw, 1);
    if (lib.anim.sq) lib.anim.sq.forEach(function (q) { lib.g.fillStyle = q[2]; lib.g.globalAlpha = 0.45; lib.g.fillRect(q[0] * lib.U - lib.U / 2, (q[1] - 0.5) * V, lib.U, V); lib.g.globalAlpha = 1; });   // v1.129.0 a place's square
    if (lib.anim.lamp) { lib.g.fillStyle = 'rgba(255,214,102,.22)'; lib.g.beginPath(); lib.g.arc(lib.anim.lamp[0] * lib.U, lib.anim.lamp[1] * V, BP.TOWERS.lamp.range * lib.Z, 0, 7); lib.g.fill(); }
    var A = {
      tower: function (k, x, y, lvl) { list.push(function () { ART.icon(lib.g, k, x * lib.U, y * V, 40, lvl || 0); }); },
      flag: function (x, y) { list.push(function () { lib.g.strokeStyle = '#1d1d1b'; lib.g.lineWidth = 2; lib.g.beginPath(); lib.g.moveTo(x * lib.U, y * V + lib.Z * 0.3); lib.g.lineTo(x * lib.U, y * V - lib.Z * 0.34); lib.g.stroke(); lib.g.fillStyle = '#c0261f'; lib.g.beginPath(); lib.g.moveTo(x * lib.U, y * V - lib.Z * 0.34); lib.g.lineTo(x * lib.U + lib.Z * 0.24, y * V - lib.Z * 0.26); lib.g.lineTo(x * lib.U, y * V - lib.Z * 0.16); lib.g.closePath(); lib.g.fill(); }); },   // v1.146.0
      soldier: function (x, y, ph) { list.push(function () { if (window.BugPathUI && BugPathUI.drawSoldier) BugPathUI.drawSoldier(lib.g, x * lib.U, y * V, lib.Z, { hp: 1 }, ph); }); },
      bug: function (k, x, o) { o = o || {}; var y = o.y != null ? o.y : R; delete o.y; list.push(function (D) { D.bug(bugObj(k, x * lib.U / lib.Z, y * V / lib.Z, o)); }); },
      fx: function (type, s0, life, o) {
        if (t < s0 || t >= s0 + life) return;
        var f = Object.assign({}, o), p = (t - s0) / life;
        f.x = o.x * lib.U; f.y = o.y * V;
        if (o.from) { f.fx = o.from[0] * lib.U; f.fy = o.from[1] * V; }
        if (o.pts) f.pts = o.pts.map(function (q) { return [q[0] * lib.U, q[1] * V]; });
        if (o.col === 'spot' || o.col === 'muted') f.col = C[o.col];
        list.push(function (D) { D.fx(type, f, p); });
      },
      // v1.130.0 helpers for the Places and combo loops: a coloured square, a ring (r in tiles), a label, a faded bug (where it
      // would be without the rule), a tunnel hole, bridge planks, a gate tag (shut: a red bar)
      sq: function (x, y, col, a, w, h) { lib.flat++; list.push(function () { lib.g.globalAlpha = a == null ? 0.45 : a; lib.g.fillStyle = col; lib.g.fillRect((x - (w || 1) / 2) * lib.U, (y - (h || 1) / 2) * V, (w || 1) * lib.U, (h || 1) * V); lib.g.globalAlpha = 1; }); },
      ring: function (x, y, r, col, dash, a) { list.push(function () { lib.g.globalAlpha = a == null ? 0.85 : a; lib.g.strokeStyle = col; lib.g.lineWidth = 2; if (dash) lib.g.setLineDash([6, 4]); lib.g.beginPath(); lib.g.arc(x * lib.U, y * V, r * lib.Z, 0, 7); lib.g.stroke(); lib.g.setLineDash([]); lib.g.globalAlpha = 1; }); },
      label: function (x, y, text, col) { if (!text) return; list.push(function () { lib.g.font = '700 11px ' + (C.font || 'sans-serif'); lib.g.textAlign = 'center'; lib.g.textBaseline = 'middle'; lib.g.lineWidth = 3; lib.g.strokeStyle = '#fff'; lib.g.lineJoin = 'round'; lib.g.strokeText(text, x * lib.U, y * V); lib.g.fillStyle = col || C.fg; lib.g.fillText(text, x * lib.U, y * V); }); },
      ghost: function (k, x, a, y) { list.push(function (D) { lib.g.globalAlpha = a; D.bug(bugObj(k, x * lib.U / lib.Z, (y != null ? y : R) * V / lib.Z, {})); lib.g.globalAlpha = 1; }); },
      // v1.140.1 a special square with the board's own art (ART.place), centred on (x, y), one road-row high
      place: function (kd, x, y, o) { var z = Math.min(lib.U, V); o = Object.assign({ T: t, rm: ART.reduced() }, o || {}); list.push(function () { ART.place(lib.g, kd, x * lib.U - z / 2, y * V - z / 2, z, o); }); },
      elder: function (x, y) { list.push(function () { ART.elder(lib.g, x * lib.U, y * V, 16); }); },
      base: function (k, x, y) { list.push(function () { if (ART.base) ART.base(lib.g, k, x * lib.U, y * V, 44); }); },   // v1.135.0 under the tower
      // v1.140.2 the board's own Pepper cloud, aura ring and rain zone (one drawer each in ui/board.js)
      cloud: function (x, y, w, a) { list.push(function () { ART.cloud(lib.g, x * lib.U, y * V, w * lib.Z, a, ART.reduced() ? 0 : t * 0.4, ART.reduced()); }); },
      aura: function (ak, x, y, r, elder) { list.push(function () { ART.aura(lib.g, ak, x * lib.U, y * V, r * lib.Z, elder, Math.max(6, lib.Z * 0.17)); }); },
      zone: function (kd, x0, y0, x1, y1) { list.push(function () { ART.place(lib.g, kd, x0 * lib.U, y0 * V, lib.Z, { w: (x1 - x0) * lib.U / lib.Z, h: (y1 - y0) * V / lib.Z }); }); },
      web: function (x, y, a) {
        list.push(function () {
          lib.g.strokeStyle = 'rgba(120,120,112,' + (0.8 * a) + ')'; lib.g.lineWidth = 1;
          for (var i = 0; i < 6; i++) { var an = i * Math.PI / 3; lib.g.beginPath(); lib.g.moveTo(x * lib.U, y * V); lib.g.lineTo(x * lib.U + Math.cos(an) * lib.Z * 0.45, y * V + Math.sin(an) * lib.Z * 0.45); lib.g.stroke(); }
          lib.g.beginPath(); lib.g.arc(x * lib.U, y * V, lib.Z * 0.28, 0, 7); lib.g.stroke();
        });
      }
    };
    lib.anim.f(A, t, W);
    ART.scene(lib.g, lib.Z, t, st, function (D) { list.forEach(function (fn) { lib.g.save(); fn(D); lib.g.restore(); }); });
  }

  // ---- open, back, close
  function onKey(e) {
    if (!lib.el || lib.el.hidden) return;
    e.stopPropagation();                  // the game's keys (P, Esc, Space, 2) stay off while the Library is open
    if (e.key === 'Escape') { e.preventDefault(); goBack(); }
  }
  function setInert(on) { ['header.bar', '#bp', '#home'].forEach(function (q) { var n = document.querySelector(q); if (n) n.inert = on; }); }
  function openLib(o) {
    o = o || {};
    if (!lib.el) build();
    lib.back0 = document.activeElement;
    lib.el.hidden = false; setInert(true); document.documentElement.classList.add('lib-open');
    lib.direct = !!(o.tower || o.bug || o.combo || o.place || o.base);
    if (o.tower) card('tower', o.tower); else if (o.bug) card('bug', o.bug); else if (o.combo) card('combo', o.combo); else if (o.place) card('place', o.place); else if (o.base) card('base', o.base); else { lib.tab = o.tab || lib.tab; list(); lib.el.querySelector('#lib-back').focus({ preventScroll: true }); }
  }
  function goBack() { if (lib.view && lib.view.card && !lib.direct) list(); else close(); }
  function close() {
    stop(); if (!lib.el) return;
    lib.el.hidden = true; setInert(false); document.documentElement.classList.remove('lib-open'); lib.view = null;
    var f = lib.back0 && document.contains(lib.back0) && !lib.back0.disabled && lib.back0.offsetParent !== null ? lib.back0 : document.getElementById('go');
    if (f && f.focus) f.focus({ preventScroll: true });
  }
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', function () { if (lib.anim && lib.cv) { size(); if (ART.reduced()) paint(lib.anim.still); } });
  window.BugPathLib = {
    open: openLib, close: close, back: goBack,
    get isOpen() { return !!(lib.el && !lib.el.hidden); }, get view() { return lib.view; }, get animating() { return !!lib.raf; }, get frames() { return lib.frames; }, get still() { return lib.anim ? lib.anim.still : null; }, get flat() { return lib.flat; },
    hasLoop: function (k) { return !!comboAnim(k); },   // v1.140.2 the drift e2e: every combo id has its own loop
    hitsBox: hitsBox, disWhy: disWhy, bugWorld: BUG_WORLD, places: PLACES, placeStages: placeStages, placeWorld: placeWorld, changes: changes, beat: beat, icon: iconCanvas,   // icon: the next-wave list's bug drawings (v1.116.0)
    paintAt: function (t) { if (!lib.anim) return false; var a = lib.anim; stop(); lib.anim = a; paint(t); return true; }   // tests and shots: one frame at t
  };
})();
