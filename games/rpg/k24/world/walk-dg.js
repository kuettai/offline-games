// Pip Knights24 walk maps, dungeons (15.22): each room of a dungeon's room graph (world/dg-*.js) as one 10 x 9 tile
// screen. The graph stays the rules (world/dgmap.js); this file only lays out the floor. Doors sit where the graph says:
// a room to the north gets the N door, and so on (rooms on the graph are always side by side). The way in gets an exit
// to the board stop on a free side. Each dungeon has its own style (ground, motifs, props, bridges), so no two look
// alike, and each room picks its motifs by its own id, so no two rooms of a dungeon look alike either.
// Pure and node-testable: RPG.k24WalkMaps.dgRoom(D, dungeonId, roomId) -> map (cached).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./walk.js') : root.RPG;
  var W = RPG.k24WalkMaps, hash = W.hash;

  // ---- motifs: paint the inside of a room (x 1-8, y 1-7). r(i) is this room's own stable random in [0, 1) ----
  function pools(G, r, ch) { G.rect(1 + (r(1) * 2 | 0), 1, 2 + (r(2) * 2 | 0), 2, ch || '~'); G.rect(6 - (r(3) * 2 | 0), 6, 3, 2, ch || '~'); }
  function band(G, r, ch, across) { if (across || r(4) < 0.5) G.rect(1, 2 + (r(5) * 3 | 0), 8, 2, ch); else G.rect(2 + (r(5) * 4 | 0), 1, 2, 7, ch); }
  function flood(G, r) { G.rect(1, 1, 8, 7, '~'); G.rect(2 + (r(6) * 3 | 0), 3, 2, 2, '_'); }
  function scatter(G, r, ch, p) { for (var y = 1; y < 8; y++) for (var x = 1; x < 9; x++) if (r(100 + y * 10 + x) < p) G.set(x, y, ch); }
  function corners(G, r, ch) { G.rect(1, 1, 2, 2, ch).rect(7, 6, 2, 2, ch); if (r(7) < 0.5) G.rect(7, 1, 2, 1, ch); else G.rect(1, 7, 2, 1, ch); }
  function ring(G, ch) { G.rect(2, 2, 6, 5, ch).rect(3, 3, 4, 3, '_'); }
  function rail(G, r) { if (r(8) < 0.5) G.hl(1, 8, 4, ':'); else G.vl(5, 1, 7, ':'); }
  function wallIn(G, r, ch) { if (r(9) < 0.5) G.vl(3, 1, 3, ch).vl(6, 5, 7, ch); else G.hl(1, 3, 6, ch).hl(6, 8, 2, ch); }
  function jag(G, r) { for (var y = 1; y < 8; y++) { if (r(30 + y) < 0.55) G.set(1, y, 'c'); if (r(40 + y) < 0.55) G.set(8, y, 'c'); } for (var x = 2; x < 8; x++) { if (r(50 + x) < 0.4) G.set(x, 1, 'c'); if (r(60 + x) < 0.4) G.set(x, 7, 'c'); } }
  function carpet(G) { G.vl(5, 1, 7, '=').hl(1, 8, 4, '='); }
  function stripes(G, r) { for (var y = 1 + (r(11) * 2 | 0); y < 8; y += 3) G.hl(1, 8, y, '='); }

  // ---- one style per dungeon: motifs by room kind, the bridge tile a path lays over water, props, wall lights ----
  // kinds: mouth, hall, side, dead, secret, camp, boss
  var STYLE = {
    d_reedden: { bridge: 'w', light: 'torch', motif: function (G, r, kind) {
      if (kind === 'boss') { flood(G, r); G.rect(3, 1, 4, 3, '_'); return; }
      if (r(0) < 0.5) pools(G, r); else band(G, r, '~');
      scatter(G, r, 'r', 0.12); }, deco: ['lily', 'lily', 'net', 'crate', 'hay'] },
    d_ringmootruin: { bridge: 'w', light: 'torch', fog: true, motif: function (G, r, kind) {
      if (kind === 'boss' || kind === 'hall' && r(0) < 0.5) { flood(G, r); if (kind === 'boss') G.rect(3, 1, 4, 3, '_'); return; }
      if (r(0) < 0.5) corners(G, r, '~'); else band(G, r, '~', true);
      scatter(G, r, 'x', 0.06); }, deco: ['column', 'column', 'lily', 'statue'] },
    d_stepsmine: { bridge: '_', light: 'lamp', motif: function (G, r, kind) {
      rail(G, r); if (kind !== 'boss') { if (r(0) < 0.5) corners(G, r, 'o'); else wallIn(G, r, 'c'); }
      scatter(G, r, 'x', 0.05); }, deco: ['ore', 'cart', 'crate', 'pillar', 'barrel'] },
    d_millrace: { bridge: '+', light: 'lamp', motif: function (G, r, kind) {
      band(G, r, '~', kind === 'boss'); if (r(0) < 0.5) G.rect(7, 6, 2, 2, '+'); }, deco: ['gear', 'hay', 'hay', 'barrel', 'crate'] },
    d_undermarket: { bridge: '+', light: 'candles', motif: function (G, r, kind) {
      if (kind === 'boss') { ring(G, '~'); return; }
      band(G, r, '~'); if (r(0) < 0.4) corners(G, r, '#'); }, deco: ['vat', 'barrel', 'barrel', 'candles', 'crate'] },
    d_bindmines: { bridge: 'w', light: 'torch', motif: function (G, r, kind) {
      if (kind === 'boss') { G.rect(1, 1, 2, 7, 'o').rect(7, 1, 2, 7, 'o'); return; }
      if (r(0) < 0.5) { G.rect(1, 1, 3, 3, 'o'); G.rect(6, 5, 3, 3, '~'); } else { rail(G, r); corners(G, r, '~'); } }, deco: ['ore', 'ore', 'cart', 'barrel'] },
    d_ringmootwalls: { bridge: '+', light: 'brazier', motif: function (G, r, kind) {
      G.rect(1, 1, 8, 7, '+');
      if (kind !== 'boss') wallIn(G, r, '#'); scatter(G, r, 'x', 0.05); }, deco: ['banner', 'crate', 'crate', 'barrel', 'brazier'] },
    d_cragcaves: { bridge: '_', light: null, motif: function (G, r, kind) {
      jag(G, r); if (kind !== 'boss') { if (r(0) < 0.5) G.rect(6, 2, 2, 2, '~'); else scatter(G, r, 'o', 0.12); } }, deco: ['crystal', 'crystal', 'bush'] },
    d_gallowkeep: { bridge: '_', light: 'candles', motif: function (G, r, kind) {
      carpet(G); if (kind === 'boss') { G.rect(2, 1, 6, 1, '='); return; } if (r(0) < 0.5) wallIn(G, r, '#'); }, deco: ['cage', 'column', 'banner', 'grave', 'candles'] },
    d_voidedge: { bridge: '_', light: null, halftone: true, motif: function (G, r, kind) {
      stripes(G, r); if (kind !== 'boss') scatter(G, r, 'o', 0.07); }, deco: ['dots', 'dots', 'column'] }
  };
  W.DG_STYLE = STYLE;
  var PLAIN = { bridge: '_', light: 'torch', motif: function () {}, deco: ['crate'] };

  // which side of room a the room b is on
  function side(a, b) { return b[1] < a[1] ? 'n' : b[1] > a[1] ? 's' : b[0] > a[0] ? 'e' : 'w'; }
  // the doors of a room: [{ side, to, opt }]
  W.dgDoors = function (Mp, rid) {
    var R = Mp.rooms[rid];
    return Mp.doors.filter(function (d) { return d[0] === rid || d[1] === rid; }).map(function (d) {
      var to = d[0] === rid ? d[1] : d[0]; return { side: side(R.at, Mp.rooms[to].at), to: to, opt: d[2] || {} };
    });
  };
  // the way in's exit side: the first free one of s, w, e, n
  W.dgExitSide = function (Mp, rid) {
    var used = {}; W.dgDoors(Mp, rid).forEach(function (d) { used[d.side] = 1; });
    return ['s', 'w', 'e', 'n'].filter(function (s) { return !used[s]; })[0] || null;
  };

  // carve a path of floor from (x, y) to the room's middle (5, 4); over water it lays the style's bridge
  function carve(G, x, y, br) {
    var put = function (i, j) { var c = G.get(i, j); if (c === '~') G.set(i, j, br === '_' ? '_' : br); else if (c !== '_' && c !== '=' && c !== ':' && c !== '+' && c !== 'w') G.set(i, j, '_'); };
    var cx = x, cy = y; put(cx, cy);
    while (cx !== 5) { cx += cx < 5 ? 1 : -1; put(cx, cy); }
    while (cy !== 4) { cy += cy < 4 ? 1 : -1; put(cx, cy); }
  }
  // a tile is reached when you can stand on it or next to it (chests, levers and camps are acted on from beside)
  function near(R2, q) { return R2[q[0] + ',' + q[1]] || [[0, 1], [0, -1], [1, 0], [-1, 0]].some(function (d) { return R2[(q[0] + d[0]) + ',' + (q[1] + d[1])]; }); }
  W.dgNear = near;
  var SPOTS = [[2, 2], [7, 2], [2, 6], [7, 6], [3, 1], [6, 7], [1, 4], [8, 4], [3, 6], [6, 2]];
  var cache = {};
  W.dgRoom = function (D, id, rid) {
    var ck = id + '/' + rid; if (cache[ck] && cache[ck].D === D) return cache[ck].M;
    var Dg = D.dungeons[id], Mp = Dg.map, R = Mp.rooms[rid], S = STYLE[id] || PLAIN, sd = W.seed(ck);
    var r = function (i) { return hash(i, 17, sd); };
    var G = W.Grid(10, 9, '_'); G.hl(0, 9, 0, '#').hl(0, 9, 8, '#').vl(0, 0, 8, '#').vl(9, 0, 8, '#');
    S.motif(G, r, R.kind);
    var things = [], need = [[5, 4]];
    var doors = W.dgDoors(Mp, rid), exitSide = rid === Mp.start ? W.dgExitSide(Mp, rid) : null;
    doors.forEach(function (d) {
      var p = W.DOOR[d.side], a = W.arrive(d.side), o = d.opt;
      var t = { k: d.side === 'n' ? 'arch' : 'door', x: p[0], y: p[1], side: d.side, to: d.to, door: true, flag: 'open:' + d.to, name: Mp.rooms[d.to].name };
      if (o.secret) { t.k = 'crack'; t.hint = 'The wall is cracked here. Something in another room may open it.'; }
      else { G.set(p[0], p[1], '_'); if (o.lock || o.lever) { t.k = 'gate'; t.lock = o.lock ? 'key' : 'lever'; } }
      things.push(t); need.push([a.x, a.y]);
    });
    if (exitSide) {
      var ep = W.DOOR[exitSide], ea = W.arrive(exitSide); G.set(ep[0], ep[1], '_');
      things.push({ k: 'exit', x: ep[0], y: ep[1], side: exitSide, label: 'Out: ' + (Dg.name || 'the board'), dir: { s: 'down', n: 'up', w: 'left', e: 'right' }[exitSide] });
      need.push([ea.x, ea.y]);
    }
    // spots for the room's things, in a per-room order; a dead end puts its loot at the wall across from its door
    var lines = {}; doors.concat(exitSide ? [{ side: exitSide }] : []).forEach(function (d) { lines[d.side === 'n' || d.side === 's' ? 'x' : 'y'] = 1; });
    var order = SPOTS.filter(function (q) { return !(lines.x && q[0] === 5) && !(lines.y && q[1] === 4); }).sort(function (a, b) { return hash(a[0], a[1], sd) - hash(b[0], b[1], sd); }), used = {};
    function spot(pref) {
      var p = pref && !used[pref + ''] ? pref : order.filter(function (q) { return !used[q + '']; })[0];
      used[p + ''] = 1; G.set(p[0], p[1], G.get(p[0], p[1]) === '~' ? S.bridge === '_' ? '_' : S.bridge : '_'); need.push(p); return p;
    }
    var far = doors.length === 1 && !exitSide ? { n: [5, 7], s: [5, 1], w: [8, 4], e: [1, 4] }[doors[0].side] : null;
    if (R.boss) {   // the boss stands off every door's line, with one tile toward the middle to face it from
      var sides = {}; doors.forEach(function (d) { sides[d.side] = 1; });
      var BS = [['n', [5, 2], [5, 3]], ['s', [5, 6], [5, 5]], ['w', [2, 4], [3, 4]], ['e', [7, 4], [6, 4]]].filter(function (b) { return !sides[b[0]]; })[0] || ['n', [5, 2], [5, 3]];
      G.set(BS[1][0], BS[1][1], '_'); G.set(BS[2][0], BS[2][1], '_');
      things.push({ k: 'boss', x: BS[1][0], y: BS[1][1], id: 'boss', group: R.boss.group }); need.push(BS[2]); used[BS[1] + ''] = 1; used[BS[2] + ''] = 1;
    }
    used['5,4'] = 1;
    (R.foes || []).forEach(function (f, i) {
      var p = i === 0 ? [5, 4] : spot([5, 2]); if (i === 0) G.set(5, 4, '_');
      things.push({ k: 'foe', x: p[0], y: p[1], id: rid + '.' + f.id, group: f.group });
    });
    Object.keys(R.chests || {}).forEach(function (c, i) { var p = spot(i === 0 ? far : null); things.push({ k: 'chest', x: p[0], y: p[1], id: 'chest:' + c, secret: !!R.chests[c].secret }); });
    if (R.key) { var kp = spot(null); things.push({ k: 'keyitem', x: kp[0], y: kp[1], id: 'key', key: R.key, name: Mp.keys[R.key] || 'Key' }); }
    if (R.lever) {
      var L = Mp.levers[R.lever] || {}, verb = (typeof L === 'string' ? '' : L.verb) || 'Pull the lever', lp = spot(null);
      things.push({ k: 'lever', x: lp[0], y: lp[1], id: 'lever', flag: 'lever:' + R.lever, look: /valve/i.test(verb) ? 'valve' : /crack|search/i.test(verb) ? 'crackwall' : /winch/i.test(verb) ? 'winch' : 'lever', name: verb.replace(/^(Pull|Turn|Search) the /, '') });
    }
    if (R.camp) { var cp = spot([2, 6]); things.push({ k: 'camp', x: cp[0], y: cp[1], id: 'camp' }); }
    need.forEach(function (p) { carve(G, p[0], p[1], S.bridge); });
    // wall lights on the top wall, props on free floor; a prop that cuts a way is dropped again
    if (S.light) [[2, 0], [7, 0]].forEach(function (p, i) { if (r(70 + i) < 0.8 && p[0] !== 5) things.push({ k: S.light === 'brazier' || S.light === 'lamp' ? 'torch' : S.light, x: p[0], y: p[1], wall: true, style: S.light }); });
    var M = { id: ck, name: R.name, kind: 'dgroom', dungeon: id, room: rid, theme: id, w: 10, h: 9, halftone: !!S.halftone, fog: !!S.fog, tiles: G.rows(), things: things };
    var open = { flags: {} }; things.forEach(function (t) { if (t.flag) open.flags[t.flag] = 1; });
    var cand = []; for (var y = 1; y < 8; y++) for (var x = 1; x < 9; x++) if ((x === 1 || x === 8 || y === 1 || y === 7) && !used[x + ',' + y]) cand.push([x, y]);
    cand.sort(function (a, b) { return hash(a[0], a[1], sd + 5) - hash(b[0], b[1], sd + 5); });
    var n = 2 + (r(80) * 3 | 0), k = 0;
    for (var ci = 0; ci < cand.length && k < n; ci++) {
      var c0 = cand[ci]; if (!W.walkable(W.at(M, c0[0], c0[1])) || W.thingsAt(M, open, c0[0], c0[1]).length) continue;
      if (need.some(function (q) { return Math.abs(q[0] - c0[0]) + Math.abs(q[1] - c0[1]) <= 1; })) continue;
      var dp = { k: S.deco[(r(90 + k) * S.deco.length) | 0], x: c0[0], y: c0[1], deco: true };
      M.things.push(dp);
      var R2 = W.reach(M, open, { x: 5, y: 4 });
      if (W.SOLID[dp.k] && need.some(function (q) { return !near(R2, q); })) M.things.pop(); else k++;
    }
    cache[ck] = { D: D, M: M };
    return M;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
