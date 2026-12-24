// Bug Path Library, part 3 of 4: bases, the base / combo / place animations, the list and the card.
(function () {
  'use strict';
  var priv = window.BugPathLibParts;   // names shared between the Library parts (CODE-STRUCTURE.md)
  if (!window.BugPath || !window.BugPathArt) return;   // as part 1
  var lib = priv.st;
  var ABOUT = priv.ABOUT, ART = priv.ART, BP = priv.BP, BUG_WORLD = priv.BUG_WORLD, LOOP = priv.LOOP, SI = priv.SI,
      STAT_IC = priv.STAT_IC, WD = priv.WD, ability = priv.ability, aboutBox = priv.aboutBox, bTag = priv.bTag,
      beat = priv.beat, bugKeys = priv.bugKeys, changes = priv.changes, comboList = priv.comboList,
      comboOf = priv.comboOf, comboOpen = priv.comboOpen, disWhy = priv.disWhy, esc = priv.esc, forks = priv.forks,
      goodBad = priv.goodBad, hitsBox = priv.hitsBox, ic = priv.ic, icLines = priv.icLines,
      iconCanvas = priv.iconCanvas, lockTile = priv.lockTile, markOf = priv.markOf, num = priv.num, open = priv.open,
      placeCard = priv.placeCard, placeList = priv.placeList, placeOf = priv.placeOf, role = priv.role,
      stats4 = priv.stats4, tTag = priv.tTag, tabs = priv.tabs, tile = priv.tile, towerKeys = priv.towerKeys,
      towerWorld = priv.towerWorld;
  function seg() { return priv.seg.apply(this, arguments); }   // in a later part
  function start() { return priv.start.apply(this, arguments); }   // in a later part
  function stop() { return priv.stop.apply(this, arguments); }   // in a later part
  priv.animBox = animBox; priv.baseAnim = baseAnim; priv.baseOpen = baseOpen; priv.card = card;
  priv.comboAnim = comboAnim; priv.list = list; priv.placeAnim = placeAnim; priv.wire = wire;
  // ---- v1.135.0 Bases (design bug-path-2/stat-icons section 3): a tile a base, a card with a 2 s loop; a world not open: a '?' tile
  var BASE_SQ = { cap: 'Water squares (Garden puddles, the Roof gutter)', cork: 'Any free land square', mag: 'Any free land square', coin: 'Any free land square', heat: 'Any free land square' };
  function baseOpen(k) { return open(BP.BASES[k].world); }
  function baseTile(k) {
    var B = BP.BASES[k], W = BP.WORLDS[B.world - 1];
    return '<button class="btn ti cti" type="button" data-kind="base" data-k="' + k + '" aria-label="' + esc(B.name + ', ' + B.cost + ' gold. ' + B.text) + '"><canvas width="60" height="60" data-icon="base:' + k + '"></canvas><span><b>' + esc(B.name) + '</b><small>' + (WD ? ic(WD.BASES[k]) : esc(W.name)) + '</small></span></button>';
  }
  function baseLock(k) {
    var B = BP.BASES[k], W = BP.WORLDS[B.world - 1], note = window.BugPathUI && BugPathUI.openNote ? BugPathUI.openNote(W) : W.name;
    return '<div class="ti lock" role="img" aria-label="Locked: ' + esc(B.name) + ', ' + esc(W.name) + ', ' + esc(note) + '"><span class="q" aria-hidden="true">?</span><span aria-hidden="true"><b>? ' + esc(B.name) + '</b><small>' + esc(W.name + ' \u00b7 ' + note) + '</small></span></div>';
  }
  function baseList() {
    var ks = BP.BASE_ORDER;
    lib.body.innerHTML = '<p class="forkh">A base goes on a square first, then a tower on top. Selling the tower keeps it.</p><div class="tl">' +
      ks.filter(baseOpen).map(baseTile).concat(ks.filter(function (k) { return !baseOpen(k); }).map(baseLock)).join('') + '</div>';
    wire();
  }
  function baseCard(k) {
    var B = BP.BASES[k];
    return '<h3 class="lh">' + esc(B.name) + ' <small>\u00b7 ' + esc(BP.WORLDS[B.world - 1].name) + ' \u00b7 ' + ic(B.cost + ' {coin}') + '</small></h3>' + animBox() +
      (WD ? '<p class="forkh">' + ic(WD.BASES[k]) + '</p>' : '') +
      '<div class="gb"><div class="g wide"><b>The rule</b>' + esc(B.text) + ' Squares: ' + esc(BASE_SQ[k] || 'Any free land square') + '. A special square (stove top, shelf, vent, window) takes no base.</div></div>';
  }
  // the loops: a Pin on the base, an Ant (a Shade for the Magnifier) on the road; numbers from BASES and TOWERS
  function baseAnim(k) {
    var R = lib.ROAD, B = BP.BASES[k], P = BP.TOWERS.pin;
    function on(A, x) { A.base(k, x, 0.9); A.tower('pin', x, 0.9); }
    if (k === 'cap') return { still: 1.0, f: function (A, t) {
      var x = 2.6 + t * 1.2; A.place('water', 1.3, 0.9); on(A, 1.3);
      [0.3, 1.0].forEach(function (s0) { A.fx('shot', s0, 0.28, { x: 2.6 + (s0 + 0.28) * 1.2, y: R, from: [1.3, 0.9], text: '-' + P.dmg }); });
      A.bug('ant', x, { hp: t < 0.58 ? 2 : t < 1.28 ? 1 : 0 }); A.label(3.2, 0.5, 'on water', '#2463b0');
    } };
    if (k === 'cork') return { still: 1.0, f: function (A, t) {
      A.ring(1.3, 0.9, P.range, '#4a4a47', 1, 0.7); A.ring(1.3, 0.9, P.range + B.range, '#8a5a00', 0, 0.9); on(A, 1.3);
      var x = 4.6 + t * 0.6; A.fx('shot', 0.8, 0.28, { x: 4.6 + 1.08 * 0.6, y: R, from: [1.3, 0.9], text: '-' + P.dmg });
      A.bug('ant', x, {}); A.label(5.4, 0.5, '+' + B.range + ' range', '#8a5a00');
    } };
    if (k === 'mag') return { still: 1.2, f: function (A, t) {
      var x = 1.6 + t * 1.4; on(A, 4.2);
      [0.6, 1.2].forEach(function (s0) { A.fx('shot', s0, 0.28, { x: 1.6 + (s0 + 0.28) * 1.4, y: R, from: [4.2, 0.9], text: '-' + P.dmg }); });
      A.bug('shade', x, { hp: t < 0.88 ? 3 : t < 1.48 ? 2 : 1, max: 3 }); if (t > 0.6) A.label(x, R - 0.85, 'seen', '#5a3d8a');
    } };
    if (k === 'coin') return { still: 1.4, f: function (A, t) {
      var x = 2.6 + Math.min(t, 1.18) * 1.0; on(A, 1.3);
      [0.2, 0.9].forEach(function (s0) { A.fx('shot', s0, 0.28, { x: 2.6 + (s0 + 0.28), y: R, from: [1.3, 0.9], text: '-' + P.dmg }); });
      if (t < 1.18) A.bug('ant', x, { hp: t < 0.48 ? 2 : 1 }); else { A.fx('pop', 1.18, 0.4, { x: x, y: R }); A.label(x, R - 0.8, '+' + BP.BUGS.ant.gold + ' kill', '#2f7a3a'); A.label(x + 1.6, R - 0.8, '+' + B.gold + ' dish', '#8a5a00'); }
    } };
    if (k === 'heat') return { still: 1.0, f: function (A, t) {
      var r0 = P.rate, r1 = Math.round(P.rate / (1 + B.fast) * 100) / 100, x = 2.8 + t * 0.4;
      on(A, 1.3);
      for (var s = 0.1; s < LOOP; s += r1) A.fx('shot', s, 0.22, { x: x + 0.1, y: R, from: [1.3, 0.9], text: '' });
      A.bug('roach', x, {}); A.label(5.6, 0.5, 'every ' + r1 + ' s, not ' + r0, '#8a3a00');
    } };
    return null;
  }
  // v1.130.0 the 7 new combos' loops (design bug-path-2/boss-combos 1a); numbers from COMBO, STATUS and TOWERS
  function comboAnim2(id) {
    var R = lib.ROAD, k = lib.Z / lib.U, CO = BP.COMBO;
    if (id === 'inkLamp') return { still: 1.1, f: function (A, t) {
      var x0 = 2.3 + t * 0.3, xs = [x0, x0 + CO.inkLamp * k, x0 + 2 * CO.inkLamp * k];
      A.tower('ink', 1.0, 0.9); A.tower('lamp', 8.2, 0.9);
      A.fx('splash', 0.2, 0.8, { x: xs[1], y: R, r: lib.Z * 0.9, from: [1.0, 0.9], seed: 4 });
      A.fx('chain', 0.95, 0.5, { pts: [[8.2, 0.9], [xs[2], R], [xs[1], R], [xs[0], R]] });
      if (t > 0.95) { A.label((xs[0] + xs[1]) / 2, R - 0.75, String(CO.inkLamp), '#1b2a6b'); A.label((xs[1] + xs[2]) / 2, R - 0.75, String(CO.inkLamp), '#1b2a6b'); }
      xs.forEach(function (x) { A.bug('ant', x, { inkT: t > 0.45 ? 2 : 0 }); });
    } };
    if (id === 'downTrap') return { still: 1.15, f: function (A, t) {
      var x = 2.2 + Math.min(t, 1.0) * 2.0, T = BP.TOWERS.flytrap;
      A.tower('sling', 1.0, 0.9); A.tower('flytrap', 5.0, 0.9);
      A.fx('pebble', 0.15, 0.3, { x: 2.5, y: R - 0.4, from: [1.0, 0.9] }); A.fx('net', 0.4, 0.6, { x: 2.8, y: R });
      if (t < 1.0) A.bug('moth', x, { netT: t > 0.4 ? 1 : 0, y: t > 0.4 ? R : R - 0.4 }); else A.fx('pop', 1.0, 0.4, { x: x, y: R });
      if (t >= 1.0) { A.label(5.0, 0.25, 'digest ' + num(T.rate * CO.downTrap) + ' s', '#8a3a00'); A.label(5.0, R + 0.75, 'not ' + T.rate + ' s', '#4a4a47'); }
    } };
    if (id === 'sugarTack') return { still: 1.0, f: function (A, t) {
      var x = Math.min(2.2 + t * 2, 4.15), hp = t < 0.9 ? 2 : t < 1.5 ? 1 : 0.5, d = BP.TOWERS.tack.dmg;
      A.tower('sugar', 4.6, R); A.tower('tack', 3.4, 0.9);
      [0.9, 1.5].forEach(function (s0) { A.fx('shot', s0, 0.25, { x: 4.15, y: R, from: [3.4, 0.9], text: '-' + num(d * CO.sugarTack) }); A.fx('mult', s0, 0.6, { x: 4.15, y: R - 0.65, v: CO.sugarTack }); });
      A.bug('ant', x, { hp: hp, max: 2 });
      if (x >= 4.15) A.label(4.15, R + 0.75, 'chewing', '#8a3a00');
    } };
    if (id === 'burnGlow') return { still: 1.3, f: function (A, t) {
      var x = 2.4 + t * 1.6, lit = t > 0.7;
      A.tower('candle', 3.3, 0.8); A.tower('pin', 1.6, 0.9); A.tower('pin', 6.6, 0.9);
      A.fx('shot', 0.55, 0.25, { x: 3.3, y: R, from: [1.6, 0.9], text: '' });
      if (lit) [1.2, 1.7].forEach(function (s0) { A.fx('shot', s0, 0.25, { x: 2.4 + s0 * 1.6, y: R, from: [6.6, 0.9], text: '-1' }); });
      A.bug('shade', x, { burnT: lit ? 2 : 0, burnF: 1.5, burnC: 1 });
      if (lit) A.label(x, R - 0.85, 'seen', '#8a3a00');
    } };
    if (id === 'oilFan') return { still: 1.2, f: function (A, t) {
      var push = CO.oilFan * k, x = 2.6 + t * 1.2 - push * seg(t, 1.0, 1.2);
      A.place('oil', 4.0, R); A.tower('fan', 5.6, 0.9);
      A.fx('wind', 1.0, 0.4, { x: 5.6, y: 0.9, pts: [[x, R]] });
      A.bug('ant', x, { oilT: x > 3.6 || t > 1 ? 2 : 0 });
      if (t > 1.0) { A.ghost('ant', 2.6 + t * 1.2, 0.3); A.label(x, R - 0.75, 'slide -' + CO.oilFan, '#8a3a00'); }
    } };
    if (id === 'wetDrop') return { still: 1.3, f: function (A, t) {
      var x = 2.4 + t * 1.3, down = t > 1.0 && t < 1.0 + CO.wetDrop + 0.4;
      A.tower('barrel', 1.4, 0.9); A.tower('sling', 6.4, 0.9);
      A.fx('soak', 0.3, 0.4, { x: 3.0, y: R - 0.4, r: BP.TOWERS.barrel.splash });
      A.fx('pebble', 0.8, 0.25, { x: 2.4 + 1.0 * 1.3, y: R - 0.4, from: [6.4, 0.9] });
      A.bug('moth', x, { wetT: t > 0.4 ? 2 : 0, landT: down ? 1 : 0, y: down ? R : R - 0.4 });
      if (down) A.label(x, R - 0.8, 'drop ' + CO.wetDrop + ' s', '#8a3a00');
    } };
    // v1.140.2 the Roof's own rain zone (the board's drawer) and the board's aura ring: dry, the Ant behind is in the
    // ring (its March badge); in the rain the Queen is Wet, the ring is half and the Ant drops out of it
    if (id === 'rainAura') return { still: 1.8, f: function (A, t) {
      var x = 2.0 + t * 1.6, wet = x > 4.2, r0 = BP.AURAS.march.r, r = r0 * (wet ? CO.rainAura : 1), xa = x - 1.1 * k, inR = 1.1 <= r;
      A.zone('rain', 4.2, 0, lib.UW + 0.2, 3.3);
      A.aura('march', x, R, r);
      A.bug('ant', xa, { id: 9, aur: inR ? { march: 1 } : {} });
      A.bug('queen', x, { wetT: wet ? 2 : 0 });
      A.label(x, 0.35, wet ? 'Wet: ring ' + num(r) + ' (not ' + num(r0) + ')' : 'ring ' + num(r0), wet ? '#8a3a00' : '#4a4a47');
      if (!inR) A.label(xa, R - 0.9, 'out of the ring', '#4a4a47');
    } };
    return null;
  }
  // v1.130.0 Places: a loop for each place showing its rule with its tower (the user: "show the effect with the tower").
  // Reduced motion: `still` is the frame that tells the same story.
  function placeAnim(id) {
    var R = lib.ROAD, k = lib.Z / lib.U, E0 = BP.ENVX, ST = BP.STATUS;
    if (id === 'ink') return { still: 1.3, f: function (A, t) {
      var x = 1.6 + t * 1.6, ink = x > 3.6;
      A.place('ink', 4.0, R); A.tower('ink', 5.6, 0.9);
      if (t > 1.2) { A.ring(x, R, BP.TOWERS.ink.splash, '#4a4a47', 1, 0.6); A.ring(x, R, BP.TOWERS.ink.splash + E0.inkSplash, '#24305e', 0, 0.9); A.label(x, R - 1.05, '+' + E0.inkSplash + ' splash', '#24305e'); }
      A.fx('splash', 1.2, 0.7, { x: x, y: R, r: lib.Z * (BP.TOWERS.ink.splash + E0.inkSplash) * 0.45, from: [5.6, 0.9], seed: 5 });
      A.bug('ant', x, { inkT: ink ? ST.ink : 0 });
    } };
    if (id === 'water') return { still: 1.0, f: function (A, t) {
      var push = (BP.TOWERS.sprinkler.push + BP.WATER_BONUS.push) * k, x = 3.0 + t * 1.2 - push * seg(t, 0.9, 1.1);
      A.place('water', 5.2, 0.9); A.tower('sprinkler', 5.2, 0.9);
      A.fx('spray', 0.9, 0.5, { x: 5.2, y: 0.9, pts: [[x, R]] });
      if (t > 0.9) { A.ghost('ant', 3.0 + t * 1.2 - BP.TOWERS.sprinkler.push * k, 0.3); A.label(x, R - 0.8, 'push ' + num(BP.TOWERS.sprinkler.push + BP.WATER_BONUS.push), '#24548a'); }
      A.label(5.2, 0.25, 'on water', '#24548a');
      A.bug('ant', x, { wetT: t > 0.9 ? 2 : 0 });
    } };
    if (id === 'grass') return { still: 1.5, lamp: [7.6, 0.9], f: function (A, t) {
      var x = 2.0 + t * 2.0, inG = x > 2.6 && x < 5.4;
      A.place('grass', 3.4, R); A.place('grass', 4.6, R, { c: 2 }); A.tower('lamp', 7.6, 0.9); A.tower('pin', 5.6, 0.9);
      if (t > 1.3) A.fx('shot', 1.3, 0.25, { x: 2.0 + 1.4 * 2.0, y: R, from: [5.6, 0.9], text: '-1' });
      A.bug('ant', x, { hid: inG ? 1 : 0, hp: t > 1.45 ? 1 : 2, max: 2 });
      A.place('grass', 3.4, R, { front: 1 }); A.place('grass', 4.6, R, { c: 2, front: 1 });
      A.label(3.0, R + 0.75, inG && t < 1.1 ? 'hidden' : '', '#3f8f3a');
    } };
    if (id === 'ring') return { still: 1.4, f: function (A, t) {
      var x = 1.8 + t * 1.4, burn = x > 3.0, hp = 4 - (burn ? E0.ringDps * Math.min(E0.ringT, (x - 3.0) / 1.4) : 0) - (t > 1.3 ? (t - 1.3) * E0.ringPep : 0);
      A.place('ring', 3.4, R); A.tower('pepper', 5.2, 0.9);
      if (t > 1.1) A.cloud(1.8 + 1.4 * 1.4 + 0.2, R, BP.TOWERS.pepper.cloud, seg(t, 1.1, 1.4));
      A.bug('ant', x, { burnT: burn ? 2 : 0, hp: hp, max: 4 });
      if (burn) A.label(x, R - 0.8, '-' + E0.ringDps + '/s', '#c0392b');
      if (t > 1.3) A.label(x + 0.2, R + 0.8, '+' + E0.ringPep + ' pepper', '#8a3a00');
    } };
    if (id === 'top') return { still: 1.0, f: function (A, t) {
      var r0 = BP.TOWERS.torch.rate, r1 = r0 * E0.topX, xs = [2.2 + t * 0.6, 6.2 + t * 0.6];
      A.place('top', 6.6, 0.9); A.tower('torch', 2.6, 0.9); A.tower('torch', 6.6, 0.9);
      for (var a = 0.1; a < LOOP; a += r0) A.fx('flame', a, 0.2, { x: xs[0], y: R, from: [2.6, 0.9], r: 0.5 });
      for (var b = 0.1; b < LOOP; b += r1) A.fx('flame', b, 0.2, { x: xs[1], y: R, from: [6.6, 0.9], r: 0.5 });
      A.label(2.6, 0.25, 'every ' + num(r0) + ' s', '#4a4a47'); A.label(6.6, 0.25, 'every ' + num(Math.round(r1 * 100) / 100) + ' s', '#8a3b1f');
      xs.forEach(function (x) { A.bug('ant', x); });
    } };
    if (id === 'shelf') return { still: 1.0, f: function (A, t) {
      var r0 = BP.TOWERS.pin.range, x = 7.0 + t * 0.6;
      A.place('shelf', 4.4, 0.9); A.tower('pin', 1.6, 0.9); A.tower('pin', 4.4, 0.9);
      A.ring(1.6, 0.9, r0, '#4a4a47', 1, 0.55); A.ring(4.4, 0.9, r0 + E0.shelfR, '#7a5a2a', 0, 0.9);
      [0.5, 1.0, 1.5].forEach(function (s0) { A.fx('shot', s0, 0.25, { x: 7.0 + s0 * 0.6, y: R, from: [4.4, 0.9], text: '-1' }); });
      A.label(4.4, 0.25, '+' + E0.shelfR + ' range \u00b7 +' + E0.shelfCost + ' gold', '#7a5a2a');
      A.bug('ant', x, { hp: t < 1.0 ? 2 : 1, max: 2 });
    } };
    if (id === 'vent') return { still: 1.3, f: function (A, t) {
      var p0 = BP.TOWERS.fan.push, p1 = p0 + E0.ventPush, x = 2.6 + t * 1.4 - p1 * k * seg(t, 1.0, 1.2);
      A.place('vent', 5.4, 0.9); A.tower('fan', 5.4, 0.9);
      A.fx('wind', 1.0, 0.4, { x: 5.4, y: 0.9, pts: [[x, R - 0.4]] });
      if (t > 1.0) { A.ghost('moth', 2.6 + t * 1.4 - p0 * k, 0.3, R - 0.4); A.label(x, R + 0.7, 'push ' + num(p1) + ' (not ' + p0 + ')', '#5f7f99'); }
      A.bug('moth', x, { y: R - 0.4 });
    } };
    if (id === 'wind') return { still: 0.7, gust: 1, f: function (A, t) {
      var wp = E0.windPush * k, back = seg(t, 0.5, 0.7) - seg(t, 1.5, 1.7);
      [[2.4, 'moth', 1], [4.0, 'moth', 1], [6.2, 'mother', 0.5]].forEach(function (q) { A.bug(q[1], q[0] + t * 0.5 - wp * q[2] * back, { y: R - 0.45 }); });
      A.fx('gust', 0.4, 0.6, { x: 0, y: 0, dir: 1 }); A.fx('gust', 1.4, 0.6, { x: 0, y: 0, dir: -1 });
      A.label(4.5, 0.3, t < 1.5 ? 'gust: back ' + E0.windPush + ' (boss ' + E0.windPush / 2 + ')' : 'next: on ' + E0.windPush, '#3d6f8f');
    } };
    if (id === 'win') return { still: 1.3, lamp: [4.4, 0.9], f: function (A, t) {
      var r0 = BP.TOWERS.lamp.range;
      A.place('win', 4.4, 0.9); A.tower('lamp', 4.4, 0.9);
      A.ring(4.4, 0.9, r0, '#4a4a47', 1, 0.5); A.ring(4.4, 0.9, Math.round(r0 * BP.WIN_X * 100) / 100, '#d39b18', 0, 0.9);
      A.label(4.4, 0.25, 'window: +' + Math.round((BP.WIN_X - 1) * 100) + '% light', '#8a5a00');
      A.bug('shade', 0.6 + t * 2.4, {});
    } };
    // v1.158.1 Roof rain (the board's own rain drawer): dry, a spark does 1; in the rain the Ant is Wet (its drop)
    // and the same Lamp spark does x2 (the board's blue mark)
    if (id === 'rain') return { still: 1.5, f: function (A, t) {
      var x = 1.0 + t * 1.6, wet = x > 2.8, d = BP.TOWERS.lamp.dmg, X2 = BP.COMBO.wetSpark, hx = 1.0 + 1.4 * 1.6;
      A.zone('rain', 2.8, 0, 5.8, 3.3); A.tower('lamp', 3.6, 0.9);
      A.fx('chain', 0.5, 0.4, { pts: [[3.6, 0.9], [1.0 + 0.5 * 1.6, R]] });
      A.fx('chain', 1.4, 0.4, { pts: [[3.6, 0.9], [hx, R]] }); A.fx('mult', 1.4, 0.6, { x: hx, y: R - 0.6, v: X2, wet: 1 });
      A.bug('ant', x, { wetT: wet ? ST.wet : 0, hp: 4 - (t >= 0.5 ? d : 0) - (t >= 1.4 ? d * X2 : 0), max: 4 });
      A.label(4.3, 0.3, wet ? 'Wet: spark x' + X2 : 'dry: spark ' + d, wet ? '#24548a' : '#4a4a47');
    } };
    if (id === 'tunnel') return { still: 1.0, f: function (A, t) {
      var x = 1.4 + t * 3.0, under = x > 3.0 && x < 6.0;
      A.place('hole', 3.0, R, { col: '#2f8f4e', n: 1, into: 1 }); A.place('hole', 6.0, R, { col: '#2f8f4e', n: 1 }); A.tower('pin', 4.5, 0.9);
      if (t > 1.3) A.fx('shot', 1.3, 0.25, { x: 1.4 + 1.45 * 3.0, y: R, from: [4.5, 0.9], text: '-1' });
      A.bug('ant', x, { under: under ? 1 : 0 });
      A.bug('moth', 1.0 + t * 3.6, { y: 0.55 });
      A.label(4.5, R + 0.8, under ? 'under: no hit' : '', '#5b4a3a');
    } };
    if (id === 'bridge') return { still: 0.9, f: function (A, t) {
      var x = 1.4 + t * 3.0, under = x > 4.0 && x < 5.0, y2 = -0.3 + t * 1.9;
      A.sq(4.5, 1.2, '#e2d6bd', 1, 1, 2.6);
      A.tower('pin', 6.8, 0.9);
      if (!under) A.bug('ant', x, {});
      A.place('bridge', 4.5, R, { vert: 1 });
      A.bug('ant', 4.5, { y: y2, id: 7 });
      if (y2 > R - 0.6 && y2 < R + 0.4) A.fx('shot', 1.1, 0.25, { x: 4.5, y: R, from: [6.8, 0.9], text: '-1' });
      A.label(3.0, R + 0.8, under ? 'under the planks: no hit' : 'over: hit', '#8b6b45');
    } };
    if (id === 'swap') return { still: 1.4, f: function (A, t) {
      var w2 = t >= 1.0, x = 0.8 + (t % 1) * 3.0;
      A.sq(4.5, 0.75, '#e2d6bd', 1, 9, 0.9);
      A.place('gate', 0.5, 0.75, { txt: 'A', shut: w2 }); A.place('gate', 0.5, R, { txt: 'B', shut: !w2 });
      A.bug('ant', x, { y: w2 ? R : 0.75 }); A.bug('ant', x - 0.9, { y: w2 ? R : 0.75, id: 8 });
      A.label(6.5, 1.5, (w2 ? 'wave 2: gate B' : 'wave 1: gate A'), '#56606b');
    } };
    return { still: 0.5, f: function () {} };
  }
  // The hit table row of a tower as chips: only what is not a plain hit (and any note). v1.145.1: a 0 reads "can't hit".
  // v1.146.0 the Factory card: what it does, and its 5 tree rows (design lib-390.png)
  function squadMore(k) {
    var T = BP.TOWERS[k], R = BP.TREE[k]; if (T.kind !== 'squad') return '';
    return '<div class="gb"><div class="g wide"><b>What it does</b>A squad of toy soldiers on the road. Each one holds a ground bug and hits it for ' + num(T.dmg / T.rate) + ' a second, so your towers get more shots. Bugs hit back (a boss ' + BP.FAC_BOSS + ' a second). A fallen soldier comes back in ' + num(T.respawn) + ' s; all come back at each wave start. Tap the Factory, then Move flag, to put the flag on another road square in its ring. ' + esc(ABOUT[k] || '') + '</div></div>' +
      (R ? '<p class="forkh">Tree</p><div class="vsrow ltree">' + R.rows.map(function (row, i) { return '<span class="vsc"><b>' + (i + 1) + '</b> ' + row.map(function (bx) { return esc(bx.name) + ' <small>' + esc(bx.text) + '</small>'; }).join(' \u00b7 ') + '</span>'; }).join('') + '</div>' : '');
  }
  function vsChips(k) {
    var row = BP.HITS && BP.HITS[k]; if (!row) return '';
    var ch = (BP.TRAITS || []).filter(function (t) { return row[t] !== 1 || row.notes[t]; }).map(function (t) {
      var v = row[t], m = v === 0 ? 'can\u2019t hit' : v === 0.5 ? 'x\u00bd' : 'x' + v, cls = v === 0 ? 'no' : v > 1 ? 'up' : v < 1 ? 'dn' : '';
      return '<span class="vsc ' + cls + '"><b>' + esc(BP.TRAIT_NAME[t]) + '</b> ' + m + (row.notes[t] ? ' <small>' + esc(row.notes[t]) + '</small>' : '') + '</span>';
    });
    return ch.length ? '<p class="forkh">Hit table</p><div class="vsrow">' + ch.join('') + '</div>' : '';
  }
  function combosFor(pred) { return (BP.COMBOS || []).filter(function (c) { return comboOpen(c.id) && pred(c); }); }
  function comboLine(cs) { return cs.length ? '<p class="forkh">Combos</p><div class="vsrow">' + cs.map(function (c) { return '<button class="btn vsc combo" type="button" data-k="' + c.id + '"><b>' + esc(c.name) + '</b> ' + esc(markOf(c)) + '</button>'; }).join('') + '</div>' : ''; }
  function bugCombos(B) { return combosFor(function (c) { return c.id === 'inkStamp' ? !!B.shell : c.id === 'gluePep' || c.id === 'sugarTack' || c.id === 'oilFan' ? !B.fly : c.id === 'downTrap' ? !!B.fly && !B.boss : c.id === 'wetDrop' ? !!B.fly && !B.boss && !B.noWet : c.id === 'rainAura' ? !!B.aura : c.id === 'burnGlow' ? !B.fly : c.status === 'wet' ? !B.noWet : !B.fly; }); }   // v1.130.0 the new combos
  // v1.140.2 every combo has its own loop (an e2e fails for a combo without one); null = none
  function comboAnim(id) {
    var R = lib.ROAD, CO = BP.COMBO, TT = BP.TOWERS.torch;
    // Oil + fire: a Roach walks over a Garage oil square (the oil dot), a Torch flame hits it and a dry Roach ahead
    if (id === 'oilFire') return { still: 1.3, f: function (A, t) {
      var xo = 1.8 + t * 1.0, xp = 4.9 + t * 1.0, oil = xo > 2.0, hit = t >= 1.1, d = TT.dmg;
      A.place('oil', 2.3, R); A.tower('torch', 4.6, 0.9);
      A.fx('flame', 1.1, 0.3, { x: 1.8 + 1.1, y: R, from: [4.6, 0.9], r: TT.splash }); A.fx('flame', 1.1, 0.3, { x: 4.9 + 1.1, y: R, from: [4.6, 0.9], r: TT.splash });
      A.fx('mult', 1.1, 0.8, { x: 1.8 + 1.1, y: R - 0.95, v: CO.oilFire });
      A.bug('roach', xo, { oilT: oil ? 2 : 0, hp: hit ? 5 - d * CO.oilFire : 5, max: 5, id: 4 });
      A.bug('roach', xp, { hp: hit ? 5 - d : 5, max: 5, id: 5 });
      if (hit) { A.label(xo, R + 0.85, '-' + num(d * CO.oilFire) + ' oiled', '#8a3a00'); A.label(xp, R + 0.85, '-' + num(d) + ' dry', '#4a4a47'); }
    } };
    // Wet + fire: an Oiled Roach gets sprayed (Wet washes the oil off), then a Torch flame only does half
    if (id === 'wetFire') return { still: 1.5, f: function (A, t) {
      var x = 1.2 + t * 1.5, wet = t >= 0.8, oil = x > 1.9 && !wet, hit = t >= 1.35, d = TT.dmg;
      A.place('oil', 2.2, R); A.tower('sprinkler', 3.6, 0.9); A.tower('torch', 6.4, 0.9);
      A.fx('spray', 0.8, 0.4, { x: 3.6, y: 0.9, pts: [[1.2 + 0.8 * 1.5, R]] });
      if (t >= 0.8 && t < 1.35) A.label(x, R + 0.85, 'oil washed off', '#24548a');
      A.fx('flame', 1.35, 0.3, { x: 1.2 + 1.35 * 1.5, y: R, from: [6.4, 0.9], r: TT.splash });
      A.fx('mult', 1.35, 0.65, { x: 1.2 + 1.35 * 1.5, y: R - 0.95, v: CO.wetFire });
      A.bug('roach', x, { oilT: oil ? 2 : 0, wetT: wet ? 2 : 0, hp: hit ? 5 - d * CO.wetFire : 5, max: 5 });
      if (hit) A.label(x, R + 0.85, '-' + num(d * CO.wetFire) + ' (not ' + num(d) + ')', '#24548a');
    } };
    if (id === 'wetSpark') return { still: 1.05, f: function (A, t) {
      var x = 3.2 + t * 0.7;
      A.tower('sprinkler', 1.1, 0.9); A.tower('lamp', 6.2, 0.9);
      A.fx('spray', 0.3, 0.5, { x: 1.1, y: 0.9, pts: [[3.2 + 0.3 * 0.7, R]] });
      A.fx('chain', 1.0, 0.4, { pts: [[6.2, 0.9], [3.2 + 0.7, R]] }); A.fx('mult', 1.0, 0.6, { x: 3.2 + 0.7, y: R - 0.55, v: 2 });
      A.bug('ant', x, { wetT: t > 0.35 ? 2 : 0 });
    } };
    if (id === 'inkStamp') return { still: 1.05, f: function (A, t) {
      var x = 2.6 + t * 0.5;
      A.tower('ink', 1.1, 0.9); A.tower('stamp', 3.1, 0.9);
      A.fx('splash', 0.3, 0.8, { x: 2.75, y: R, r: lib.Z * 0.4, from: [1.1, 0.9], seed: 4 });
      A.fx('thump', 1.0, 0.5, { x: 3.1, y: R, r: lib.Z * 0.8 }); A.fx('mult', 1.0, 0.6, { x: 3.1, y: R - 0.6, v: 1.5 });
      if (t < 1.0) A.bug('beetle', x, { inkT: t > 0.35 ? 2 : 0 }); else A.fx('shellBreak', 1.0, 0.4, { x: 3.1, y: R, z: lib.Z * 0.36 });
    } };
    if (id === 'gluePep') return { still: 1.2, f: function (A, t) {
      var x = 3.4 + Math.min(t, 0.35) * 0.9 + Math.max(0, t - 0.35) * 0.25;
      A.tower('glue', 1.1, 0.9); A.tower('pepper', 5.6, 0.9);
      A.fx('glueHit', 0.3, 0.4, { x: 3.7, y: R, seed: 5 });
      if (t > 0.6) A.cloud(3.9, R, 0.8, seg(t, 0.6, 0.9) * (1 - seg(t, 1.8, 2)));
      A.fx('mult', 1.1, 0.6, { x: 3.9, y: R - 0.6, v: '+1' });
      A.bug('ant', x, { slowT: t >= 0.35 ? 2 - (t - 0.35) : 0, hp: 2 - 0.8 * seg(t, 0.7, 2), max: 2 });
    } };
    return comboAnim2(id);
  }
  function list() {
    stop(); lib.view = { list: lib.tab }; tabs();
    if (lib.tab === 'combos') { comboList(); return; }
    if (lib.tab === 'places') { placeList(); return; }
    if (lib.tab === 'bases') { baseList(); return; }
    if (lib.tab === 'icons') { lib.body.innerHTML = '<h3 class="wl">What each icon means</h3>' + SI.keyHTML(); return; }   // v1.151.0 the icon key (ui/icons.js), as in How to play
    var keys = lib.tab === 'towers' ? towerKeys() : bugKeys(), wOf = lib.tab === 'towers' ? towerWorld : function (k) { return BUG_WORLD[k]; };
    lib.body.innerHTML = BP.WORLDS.map(function (W) {
      var ks = keys.filter(function (k) { return wOf(k) === W.id; }); if (!ks.length) return '';
      var on = open(W.id);
      var extra = lib.tab === 'bugs' && W.id === 2 && on ? '<button class="btn ti" type="button" data-kind="tints" data-k="tints" aria-label="Red, yellow and blue bugs"><span class="cmark tints" aria-hidden="true">' + ['r', 'y', 'b'].map(function (c) { return UI0().tintChip(c); }).join('') + '</span><span><b>Coloured bugs</b><small>fire / lightning x\u00bc, never Wet</small></span></button>' : '';   // combo-balance
      extra += lib.tab === 'bugs' && W.id === 3 && on ? '<button class="btn ti" type="button" data-kind="tiers" data-k="tiers" aria-label="Elite and Leader"><span class="cmark" aria-hidden="true">\u2605</span><span><b>Elite and Leader</b><small>2x / 3x health</small></span></button>' : '';
      return '<h3 class="wl">' + esc(W.name) + (on ? '' : ' · open it to see') + '</h3><div class="tl">' +
        ks.map(function (k) { return on ? tile(lib.tab === 'towers' ? 'tower' : 'bug', k) : lockTile(W); }).join('') + extra + '</div>';
    }).join('');
    wire();
  }
  function wire() {
    lib.body.querySelectorAll('canvas[data-icon]').forEach(function (c) { var p = c.dataset.icon.split(':'); iconCanvas(c, p[0], p[1]); });
    lib.body.querySelectorAll('button.ti').forEach(function (b) {
      b.onclick = function () { var k = b.dataset.k.split(':')[0]; if (b.dataset.kind === 'tower') { lib.tab = 'towers'; card('tower', k); } else card(b.dataset.kind === 'combo' ? 'combo' : b.dataset.kind === 'place' ? 'place' : b.dataset.kind === 'base' ? 'base' : b.dataset.kind === 'tiers' ? 'tiers' : b.dataset.kind === 'tints' ? 'tints' : 'bug', k); };
    });
    lib.body.querySelectorAll('button.combo').forEach(function (b) { b.onclick = function () { card('combo', b.dataset.k); }; });
  }
  // combo-balance: the UI part with the next-wave chips (ui/screens.js); the stages a colour comes on (stage names)
  function UI0() { return window.BugPathUI; }
  function tintStages(c) { return BP.MAP_IDS.filter(function (m) { return (BP.THEMES[m] || []).some(function (P) { return P.k === c; }); }).map(function (m) { return BP.MAPS[m].name; }); }
  function statBoxes(a) { return '<div class="lstats">' + a.map(function (x) { return '<div><small>' + (SI && STAT_IC[x[0]] ? '<span aria-hidden="true">' + SI.icon(STAT_IC[x[0]], 14) + '</span> ' : '') + x[0] + '</small><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div>'; }
  function card(kind, k) {
    stop(); lib.view = { card: kind, k: k }; lib.tab = kind === 'tower' ? 'towers' : kind === 'combo' ? 'combos' : kind === 'place' ? 'places' : kind === 'base' ? 'bases' : 'bugs'; tabs();   // (kind 'tiers' sits in Bugs)
    var h;
    if (kind === 'tints') {   // combo-balance (design bug-path-2/combo-balance): the 3 colours, where they come, the stage themes
      h = '<h3 class="lh">Coloured bugs <small>\u00b7 From the Garden \u00b7 themed stages</small></h3>' +
        '<div class="gb"><div class="g wide"><b>What they do</b>Plain bugs (Ants, Mites, Beetles, Moths, Roaches, Grubs, Nurse Ants, Snails, Wasps) can come in a colour. A split keeps it: a red Roach breaks into red Ants. The next-wave list shows it with a badge.</div></div>' +
        ['r', 'y', 'b'].map(function (c) { var T = BP.TINTS[c], st = tintStages(c); return '<div class="gb tint" data-c="' + c + '"><div class="g wide"><b>' + UI0().tintChip(c) + ' ' + esc(T.name) + '</b> ' + esc(T.text) + (st.length ? ' <small>Stages: ' + esc(st.join(', ')) + '.</small>' : '') + '</div></div>'; }).join('') +
        '<p class="forkh">Stage themes</p><div class="gb"><div class="g wide">Some stages lean on one kind of bug, and their late waves bring Elites of that kind: ' + Object.keys(BP.THEME_INFO).filter(function (k) { return !BP.TINTS[k]; }).map(function (k) { return '<b>' + esc(BP.THEME_INFO[k].name) + '</b> (' + esc(BP.THEME_INFO[k].text) + ')'; }).join(' ') + ' The stage card says the theme.</div></div>';
    } else if (kind === 'tiers') {
      h = '<h3 class="lh">Elite and Leader <small>· From the Kitchen · stages 3-5</small></h3>' + animBox() +
        statBoxes([['Elite health', 'x' + BP.TIER_HP[2]], ['Elite gold', 'x' + BP.TIER_GOLD[2]], ['Leader health', 'x' + BP.TIER_HP[3]], ['Leader gold', 'x' + BP.TIER_GOLD[3]]]) +
        '<div class="gb"><div class="g wide"><b>What they do</b>Any bug but a boss can come as an Elite (a gold ring and a star) or a Leader (a thick red ring and a crown). Bugs within ' + BP.AURA_R + ' squares of a Leader walk ' + Math.round(BP.AURA * 100) + '% faster until it dies (no stacking, not bosses). They pay +' + BP.TIER_CR[2] + ' / +' + BP.TIER_CR[3] + ' Crumbs a kill. Set a tower to Leader to shoot them first.</div><div class="g wide"><b>Where</b>Stages 3-5 of each world from the Kitchen on. The Kitchen: a few Elites from wave 8. The Attic: more Elites from wave 7. The Garage: Elites and Leaders from wave 6 (Paint Shelf: wave 11). The Roof: the most, from wave 6.</div></div>';
    } else if (kind === 'place') {
      h = placeCard(k);
    } else if (kind === 'base') {
      h = baseCard(k);
    } else if (kind === 'combo') {
      var cb = comboOf(k);
      h = '<h3 class="lh">' + esc(cb.name) + ' <small>· ' + esc(markOf(cb)) + '</small></h3>' + animBox() +
        '<div class="gb"><div class="g wide"><b>The rule</b>' + esc(cb.text) + '</div></div>' +
        (cb.towers.length ? '<p class="forkh">Towers</p><div class="tl">' + cb.towers.filter(function (t) { return open(towerWorld(t)); }).map(function (t) {
          return '<button class="btn ti" type="button" data-kind="tower" data-k="' + t + '" aria-label="' + esc(BP.TOWERS[t].name) + '"><canvas width="60" height="60" data-icon="tower:' + t + '"></canvas><span><b>' + esc(BP.TOWERS[t].name) + '</b><small>' + esc(role(t)) + '</small></span></button>';
        }).join('') + '</div>' : '');
    } else if (kind === 'tower') {
      var T = BP.TOWERS[k], gb = goodBad(k), u1 = T.ups[0], u2 = T.ups[1], F = forks(), fk = F && F[k];
      var u1s = changes(u1).replace(/\.$/, '').toLowerCase(), rb = window.BugPathUI && BugPathUI.rangeBox ? BugPathUI.rangeBox(k) : '';
      h = '<h3 class="lh">' + esc(T.name) + ' <small>· ' + esc(BP.WORLDS[towerWorld(k) - 1].name) + ' · ' + tTag(k) + '</small></h3>' + animBox() + statBoxes(stats4(k)) +
        aboutBox(k) + (rb ? '<p class="forkh">Range</p>' + rb : '') +   // v1.135.0 the range preview
        '<div class="gb"><div class="g"><b>Good vs</b>' + esc(gb[0].join('; ') || '-') + '</div><div class="b"><b>Bad vs</b>' + esc(gb[1].join('; ') || '-') + '</div></div>' +
        (WD ? '<p class="forkh lv2" data-long="' + esc('Level 2: ' + u1.name + ', ' + u1.cost + ' gold: ' + u1s) + '">Level 2: <b>' + esc(u1.name) + '</b> ' + ic(u1.cost + ' {coin}') + ' <span class="icl">' + ic(WD.upLine(k, 1)) + '</span><span class="sr-only"> (' + esc(u1s) + ')</span></p>'
          : '<p class="forkh">Level 2: ' + esc(u1.name) + ' (' + u1.cost + ') · ' + esc(u1s) + '</p>') +
        vsChips(k) + comboLine(combosFor(function (c) { return c.towers.indexOf(k) >= 0; })) + squadMore(k);
      if (fk && fk.a && fk.b) {
        h += '<p class="forkh">Final upgrade, pick one</p><div class="forks">' + ['a', 'b'].map(function (sd) {
          var u = fk[sd];
          var say = ART.forkSay ? ART.forkSay(k, sd) : changes(u);
          return '<div class="lfk" data-side="' + sd + '" data-long="' + esc(u.name + ': ' + say) + '"><p class="t"><b class="s" aria-label="Side ' + sd.toUpperCase() + '">' + sd.toUpperCase() + '</b> ' + esc(u.name) + '</p>' +
            (WD ? '<p class="sls">' + icLines(WD.upLine(k, 2, sd)) + '<span class="sr-only"> ' + esc(say) + '</span></p>' : '<p>' + esc(say) + '</p>') +
            (u.vs ? '<p class="vs">vs ' + esc(u.vs) + '</p>' : '') + '<p class="c">' + ic(u.cost + ' {coin}') + '</p></div>';
        }).join('') + '</div>';
      } else if (u2) h += '<p class="forkh">Level 3: ' + esc(u2.name) + ' (' + u2.cost + ') · ' + esc(changes(u2).replace(/\.$/, '').toLowerCase()) + '</p>';
    } else {
      var B = BP.BUGS[k];
      h = '<h3 class="lh">' + esc(B.name) + ' <small>· ' + esc(BP.WORLDS[BUG_WORLD[k] - 1].name) + ' · ' + bTag(B) + '</small></h3>' + animBox() +
        statBoxes([['Health', num(B.hp)], ['Speed', num(B.sp)], ['Bite', num(B.bite)], ['Gold', num(B.gold)]]) +
        '<div class="gb"><div class="g wide"><b>What it does</b>' + esc(ability(k)) + (!B.boss && open(3) ? ' Can come as an Elite or a Leader.' : '') + '</div></div>' + hitsBox(k) + auraLines(k) + '<p class="forkh">Beat it with</p><div class="tl">' +
        beat(k).map(function (x) {
          var p = x.split(':'), T = BP.TOWERS[p[0]], u = p[1] && forks()[p[0]][p[1]];
          var why = !u && disWhy(k, p[0]), nm = u ? u.name : T.name, sub = u ? T.name + ', final ' + p[1].toUpperCase() : why || role(p[0]);   // v1.149.0 a trouble bug's answer: its reason
          return '<button class="btn ti" type="button" data-kind="tower" data-k="' + x + '" aria-label="' + esc(nm + ', ' + sub) + '"><canvas width="60" height="60" data-icon="tower:' + p[0] + '"></canvas><span><b>' + esc(nm) + '</b><small>' + esc(sub) + '</small></span></button>';
        }).join('') + '</div>' + comboLine(bugCombos(B));
    }
    lib.body.innerHTML = '<article class="lcard" aria-label="' + esc(kind === 'tower' ? BP.TOWERS[k].name : kind === 'combo' ? comboOf(k).name : kind === 'place' ? placeOf(k).name : kind === 'base' ? BP.BASES[k].name : kind === 'tiers' ? 'Elite and Leader' : kind === 'tints' ? 'Coloured bugs' : BP.BUGS[k].name) + '">' + h + '</article>';
    wire();
    if (window.BugPathUI && BugPathUI.drawRange) BugPathUI.drawRange(lib.body);
    start(kind, k);
    var hh = lib.body.querySelector('.lh'); if (hh) { hh.tabIndex = -1; hh.focus({ preventScroll: true }); }
    lib.el.scrollTop = 0;
  }
  // v1.130.0 a boss's aura line, and an Elder's (Stag, Moth Mother, Roach King): from the Attic, and on the Kitchen's boss map
  function auraLines(k) {
    var B = BP.BUGS[k]; if (!B.aura) return '';
    var A0 = BP.AURAS[B.aura], h = '<div class="gb aura" data-aura="' + B.aura + '"><div class="g wide"><b>Aura: ' + esc(A0.name) + '</b> ' + esc(A0.text) + ' Radius ' + num(A0.r) + '. Other bosses get it too.</div></div>';
    if (BP.ELDER && BP.ELDER[k]) {
      var EA = B.elderAura ? BP.AURAS[B.elderAura] : A0, et = B.elderAura ? EA.name + ': ' + EA.text : EA.elderText;
      h += '<div class="gb aura elder" data-elder="' + k + '"><div class="g wide"><b>Elder ' + esc(B.name) + '</b> ' + (open(3) ? '(from the Attic, and on Big Kitchen; a gold crown with a red gem, a double ring) ' + esc(et) : 'From the Attic.') + '</div></div>';
    }
    return h;
  }
  function animBox() { return '<div class="lanim"><canvas id="lib-cv" aria-hidden="true"></canvas><span class="loop">' + (ART.reduced() ? 'still · reduced motion' : 'loops · 2 s') + '</span></div>'; }

})();
