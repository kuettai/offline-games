// Bug Path rules (no DOM). Bugs walk a fixed path to your store; towers beside the path stop them.
// Hold every wave of a map to win it. Units: tiles and seconds. A tile centre is (c + 0.5, r + 0.5).
// The numbers live in data/ (towers, bugs, worlds, tree); the save in save.js. Used by ui/, tests/logic-bugpath.test.js
// and tools/bugpath-sim.js. In Node, requiring this file loads data/ and save.js too (the same BugPath object).
(function (root) {
  'use strict';
  // Node (tests, tools/bugpath-sim.js): the data files first; in the page index.html loads them before this file.
  if (typeof module !== 'undefined' && module.exports && !(root.BugPathData && root.BugPathData.TREE)) { require('./data/towers.js'); require('./data/effects.js'); require('./data/bugs.js'); require('./data/worlds.js'); require('./data/themes.js'); require('./data/tree.js'); }
  var DATA = root.BugPathData = root.BugPathData || {};
  var FORKS = DATA.FORKS, FORK_TODAY = DATA.FORK_TODAY, TOWERS = DATA.TOWERS, ORDER = DATA.ORDER, NEEDLE_HIT = DATA.NEEDLE_HIT, NEEDLE_RATE = DATA.NEEDLE_RATE, NEEDLE_AIR = DATA.NEEDLE_AIR, BUGS = DATA.BUGS, WORLDS = DATA.WORLDS, STARS_TO_OPEN = DATA.STARS_TO_OPEN, TOWER_WORLD = DATA.TOWER_WORLD, REQUIRED = DATA.REQUIRED, KIT = DATA.KIT, MAPS = DATA.MAPS, MAP_IDS = DATA.MAP_IDS, BRANCHES = DATA.BRANCHES, TREE = DATA.TREE, LAMP_BIG = DATA.LAMP_BIG, STATUS = DATA.STATUS, AIMED = DATA.AIMED, COMBO = DATA.COMBO, BIG_X = DATA.BIG_X, AURAS = DATA.AURAS, WATER_T = DATA.WATER_T, WATER_BONUS = DATA.WATER_BONUS, GLUE_MARK = DATA.GLUE_MARK, BASES = DATA.BASES, BASE_ORDER = DATA.BASE_ORDER, ROW_COST = DATA.ROW_COST, RESPEC = DATA.RESPEC;
  DATA.sideOk = sideOk; DATA.upAt = upAt; DATA.worldOf = worldOf; DATA.treeKey = treeKey; DATA.worldOpen = worldOpen; DATA.crumbsOf = crumbsOf; DATA.newGame = newGame; DATA.canBuild = canBuild; DATA.treeSideOk = treeSideOk;

  'use strict';
  var COLS = 7, ROWS = 11, LIVES = 20, GOLD = 180;
  function sideOk(v) { return v === 'a' || v === 'b'; }
  // v1.144.0 trees v2: a tree side is 'a', 'b', or 'c' on a 3-pick row (a row of 3 boxes).
  var SIDES = 'abc';
  function treeSideOk(br, row, v) { var R0 = TREE[br] && TREE[br].rows[row]; return !!R0 && SIDES.indexOf(v) >= 0 && SIDES.indexOf(v) < R0.length; }
  function rowCost(br, i) { var C = DATA.ROW_COSTS; return C ? C[br === 'common' ? 'common' : 'tower'][i] : ROW_COST[i]; }
  // The upgrade a tower takes at step i; step 1 (the last) is its fork side (side: the one to price before a pick).
  function upAt(t, i, side) { if (i === 1 && FORKS[t.k]) return FORKS[t.k][sideOk(side) ? side : t.fork || FORK_TODAY[t.k]]; return TOWERS[t.k].ups[i]; }
  var DARK_CUT = 0.3, WEB_T = 3, MIRROR_MAX = 2;   // the Attic's dark: -30% range outside Lamp light; a web stops a tower 3 s
  // v1.149.0 trouble bugs (design bug-path-2/disruptors, fairness rules F1-F3): a stopped tower (t.webT > 0; t.stopK:
  // 'web', 'click' or 'spray') stops; at most STOP_CAP of your towers (at least 1) are stopped at once; a freed tower
  // is safe from any stop for GRACE s (t.graceT). A gnawed tower (t.gnawT > 0) works one level lower (stats()).
  var STOP_CAP = 1 / 3, GRACE = 2;
  var SELL = 0.7;
  var HOP_D = 2, DIG_T = 1.5, DIG_D = 2, DIG_END = 4, WATER_SLOW = 0.3, PUSH_MAX = 3;   // DIG_END (v1.115.4): no Mole pop-up in the last 4 squares
  // v1.126.0 hidden tags (design bug-path-2/hidden-lamp section 2): from wave HIDE_FROM[world][0], every
  // HIDE_FROM[world][1]-th non-boss bug of a wave comes hidden, and every 2nd Elite or Leader. The Spider Mother is
  // hidden. Bugs a hidden bug splits into stay hidden. The Desk and the Garden have Shades only (and tall grass).
  // v1.127.0 env-effects (design bug-path-2/env-effects, the user's picks). Road squares: spilled ink (the Desk),
  // a hot stove ring (the Kitchen). Build squares (BSQ): stove top, high shelf, wind vent. The Roof's turning wind.
  var ENVX = { inkSplash: 0.3, ringDps: 0.5, ringT: 3, ringPep: 1, ringFire: 1.5, topX: 0.8, shelfR: 0.5, shelfCost: 40, ventPush: 0.2, ventBel: 0.5, windEvery: 10, windPush: 0.5 };
  var BSQ = ['top', 'shelf', 'vent'];
  var WELL = 1, WELL_MAX = 4;   // v1.155.0 (anti-air, review #9): Ink Well adds 100% of each hit, at most 4 (was +2 flat: a 1-hit needle x3, now x2)
  var PIN_AIR = 0.67;   // v1.155.0 a Pin (not Big Needle) on a flyer
  var WIN_X = 1.3, WIN_T = { lamp: 1, mirror: 1 };   // v1.126.0 window light (env-effects): a Lamp or Mirror there +30% range
  var HIDE_FROM = { 3: [5, 10], 4: [1, 6], 5: [5, 10], 6: [4, 8] }, HIDE_BOSS = { smother: 1 };
  function worldOf(m) { for (var i = 0; i < WORLDS.length; i++) if (WORLDS[i].stages.indexOf(m) >= 0) return WORLDS[i]; return WORLDS[0]; }
  var HP_STEP = 0.05; // bug health grows 5% a wave (bosses too)

  function waveBonus(w) { return 25 + 5 * w; } // w = 1-based wave just cleared
  function treeKey(br, row) { return br + ':' + row; }
  // The run's boxes: { id: v } for every bought row's picked side.
  function treeMods(tree) {
    var m = {};
    if (!tree) return m;
    BRANCHES.forEach(function (br) { TREE[br].rows.forEach(function (row, i) {
      var side = tree[treeKey(br, i)], box = side && SIDES.indexOf(side) >= 0 ? row[SIDES.indexOf(side)] : null; if (!box) return;
      m[box.id] = box.v == null ? 1 : box.v;
    }); });
    return m;
  }
  function treeSpent(tree) {
    var n = 0;
    BRANCHES.forEach(function (br) { TREE[br].rows.forEach(function (row, i) { if (tree && tree[treeKey(br, i)]) n += rowCost(br, i); }); });
    return n;
  }
  function canBuyRow(save, br, row) {
    return !!(TREE[br] && TREE[br].rows[row]) && !save.tree[treeKey(br, row)] && (row === 0 || !!save.tree[treeKey(br, row - 1)]) && save.crumbs >= rowCost(br, row);
  }
  function buyRow(save, br, row, side) {
    if (!canBuyRow(save, br, row)) return false;
    save.crumbs -= rowCost(br, row); save.tree[treeKey(br, row)] = treeSideOk(br, row, side) ? side : 'a'; return true;
  }
  function pickSide(save, br, row, side) {
    var k = treeKey(br, row); if (!save.tree[k] || !treeSideOk(br, row, side)) return false;
    save.tree[k] = side; return true;
  }
  // Respec: every row back, 70% of the Crumbs spent (rounded down).
  function respec(save) { var back = Math.floor(treeSpent(save.tree) * RESPEC); save.crumbs += back; save.tree = {}; return back; }
  // v1.133.1 one branch back (a tower's, or Common): its rows only, 70% of what that branch cost (floor)
  function branchSpent(tree, br) { var n = 0; if (TREE[br]) TREE[br].rows.forEach(function (row, i) { if (tree && tree[treeKey(br, i)]) n += rowCost(br, i); }); return n; }
  function respecBranch(save, br) {
    var spent = branchSpent(save.tree, br); if (!spent) return 0;
    var back = Math.floor(spent * RESPEC); save.crumbs += back;
    TREE[br].rows.forEach(function (row, i) { delete save.tree[treeKey(br, i)]; });
    return back;
  }

  // Stars of a stage best: won 1, won with 10+ lives 2, with all 20 lives (or more) 3.
  function starsOf(b) { return !b || !b.won ? 0 : b.lives >= LIVES ? 3 : b.lives >= 10 ? 2 : 1; }
  function worldStars(save, w) { return w.stages.reduce(function (n, m) { return n + starsOf(save.best[m]); }, 0); }
  // A world opens when it has stages and the world before it has 10 stars.
  function worldOpen(save, wid) {
    var i = wid - 1, w = WORLDS[i];
    if (!w || !w.stages.length) return false;
    return i === 0 || worldStars(save, WORLDS[i - 1]) >= STARS_TO_OPEN;
  }
  // Crumbs for a run, win or lose: 1 a wave held, +10 for a win, times the world.
  function heldWaves(s) { return s.won ? s.waves : Math.max(0, s.wave - (s.over || s.running ? 1 : 0)); }
  function crumbsOf(s) { return Math.round((heldWaves(s) + (s.won ? 10 : 0) + (s.tierCr || 0)) * worldOf(s.map).mult * (1 + DATA.MARK_CR * markCount(s.mk))); }   // v1.129.0 x (1 + 0.2 a mark)
  // v1.129.0 Swarm marks (data/worlds.js MARKS): the count of marks in a bitmask; a world's mark sizes; marks open
  // in a world once its stage 5 is won (the user's pick A).
  function markCount(mk) { var n = 0; mk = (mk | 0) & 31; while (mk) { n += mk & 1; mk >>= 1; } return n; }
  function markSize(wid) {
    var K = DATA.MARK_K[wid] || 1, M = {}; DATA.MARKS.forEach(function (x) { M[x.k] = x; });
    return { hp: Math.round(M.hide.hp * K * 1000) / 1000, more: Math.round(M.swarm.more * K * 1000) / 1000, e: Math.max(1, Math.round(M.call.e * K)), l: Math.round(M.call.l * K),
             sp: Math.round(M.feet.sp * K * 1000) / 1000, gold: Math.round(M.purse.gold * K * 1000) / 1000 };
  }
  function marksOpen(save, wid) { var w = WORLDS.filter(function (x) { return x.id === wid; })[0], b = w && save && save.best && save.best[w.stages[w.stages.length - 1]]; return !!(b && b.won); }
  function hasMark(s, k) { var x = DATA.MARKS.filter(function (m) { return m.k === k; })[0]; return !!(s.mk && x && (s.mk & x.bit)); }
  // gold from bugs and waves (Lean Purse: x (1 - gold), whole gold, the rest kept for the next pay)
  function earn(s, v) { if (!s.mkGold) { s.gold += v; return; } s.gAcc = (s.gAcc || 0) + v * (1 - s.mkGold); var n = Math.floor(s.gAcc + 1e-9); s.gold += n; s.gAcc -= n; }   // + tier Crumbs (v1.106.0)
  // v1.123.0 star Crumbs (design bug-path-2/stars-air section 1): each NEW star pays STAR_CR x the world, once ever.
  // A new star = the run's stars over the stage's old best (read before noteBest). It sits outside crumbsOf, so no
  // later run multiplier (Swarm marks) touches it. starCr(m, n): n stars on stage m (or a world's mult: w).
  var STAR_CR = 5;
  function starCr(m, n) { return Math.round(STAR_CR * n * worldOf(m).mult); }
  function newStars(save, s) { return s.won ? Math.max(0, starsOf({ won: true, lives: s.lives }) - starsOf(save.best[s.map])) : 0; }
  // Bug Path review fix 6: each NEW best mark level on a stage (marks on in a win, over save.mk) pays MARK_BEST_CR x the
  // world, once ever, outside crumbsOf like the star Crumbs. markBest(m, n): n new levels on stage m.
  var MARK_BEST_CR = 5;
  function markBest(m, n) { return Math.round(MARK_BEST_CR * n * worldOf(m).mult); }
  function newMarks(save, s) { return s.won && !s.ch ? Math.max(0, markCount(s.mk) - ((save.mk && save.mk[s.map]) || 0)) : 0; }
  // Old saves (no save.mkBack): the best marks they already have pay once (a stage each, rounded once a stage).
  function markBackPay(save) {
    if (save.mkBack) return null;
    var cr = 0, n = 0;
    Object.keys(save.mk || {}).forEach(function (m) { var k = save.mk[m] | 0; if (MAPS[m] && k > 0) { n += k; cr += markBest(+m, k); } });
    save.crumbs += cr; save.mkBack = 1;
    return { crumbs: cr, marks: n };
  }
  // The Crumbs a world's stars still have to give (3 a stage, minus the stars it has).
  function worldStarCrLeft(save, w) { var n = 0; w.stages.forEach(function (m) { n += 3 - starsOf(save.best[m]); }); return Math.round(STAR_CR * n * w.mult); }
  // Old saves (no save.starBack): every star already earned pays once, per world (rounded once a world).
  function starBackPay(save) {
    if (save.starBack) return null;
    var cr = 0, n = 0;
    WORLDS.forEach(function (w) { var k = worldStars(save, w); n += k; cr += Math.round(STAR_CR * k * w.mult); });
    save.crumbs += cr; save.starBack = 1;
    return { crumbs: cr, stars: n };
  }
  // The towers you own (their world is open), and a stage's kit: KIT of them (all when you own KIT or fewer).
  function owned(save) { return ORDER.filter(function (k) { return worldOpen(save, TOWER_WORLD[k] || 1); }); }
  function required(wid, own) { return (REQUIRED[wid] || []).filter(function (k) { return !own || own.indexOf(k) >= 0; }); }
  // wid: the stage's world (its required towers go first; extra picks drop off the end).
  // v1.143.0 bans (bans: bansOf's list): a banned tower is not owned for this stage; a saved pick with one in it
  // takes its "Try" tower instead (when owned, not banned and not picked already).
  function kitOf(own, pick, wid, bans) {
    var bk = (bans || []).map(function (b) { return b.k; });
    if (bk.length) {
      own = own.filter(function (x) { return bk.indexOf(x) < 0; });
      if (Array.isArray(pick)) pick = pick.map(function (x) { var b = bans[bk.indexOf(x)]; return b ? (b.t && own.indexOf(b.t) >= 0 && pick.indexOf(b.t) < 0 ? b.t : null) : x; });
    }
    var req = required(wid, own);
    if (own.length <= KIT) return own.slice();   // no pick: all come, in their order
    var rest = own.filter(function (x) { return req.indexOf(x) < 0; });
    var k = Array.isArray(pick) ? rest.filter(function (x) { return pick.indexOf(x) >= 0; }) : [];
    if (!Array.isArray(pick) || (!req.length && !k.length)) k = rest;
    return req.concat(k).slice(0, KIT);
  }

  // v1.143.0 tower bans (data/worlds.js BANS; design bug-path-2/bans): the stage's bans for this save, as
  // [{ k, t, why }] (t: the "Try" tower, null when there is no hint or it is not owned yet). Relax: the first n bans
  // with owned - n >= KIT (a Desk player with 5 towers: none; with 7: the first). No save: all towers owned.
  function bansOf(save, mapId) {
    var own = save ? owned(save) : ORDER, out = [];
    (DATA.BANS[mapId] || []).forEach(function (b) {
      if (own.indexOf(b[0]) < 0 || own.length - (out.length + 1) < KIT) return;
      out.push({ k: b[0], t: b[1] && own.indexOf(b[1]) >= 0 ? b[1] : null, why: b[2] || '' });
    });
    return out;
  }

  // The pick to save after a banned stage: a banned tower the old pick had comes back in place of its Try tower (when
  // the Try was filled for it), or in a free slot, so one ban does not drop it from later stages.
  function keepBanned(kit, old, bans) {
    var out = kit.slice(); old = Array.isArray(old) ? old : [];
    (bans || []).forEach(function (b) {
      if (old.indexOf(b.k) < 0 || out.indexOf(b.k) >= 0) return;
      var i = b.t && old.indexOf(b.t) < 0 ? out.indexOf(b.t) : -1;
      if (i >= 0) out[i] = b.k; else if (out.length < KIT) out.push(b.k);
    });
    return out;
  }

  // ---- geometry
  // Routes v2 (design bug-path-2/routes-v2): a tunnel joins 2 points next to each other in a path (m.tunnels
  // [{ a, b, len }]): a ground bug walks `len` inside, out of reach (path.hide), and it adds no road squares. The
  // flyers' copy (air) flies straight from a to b instead. A bridge square (m.bridges): its first pass is a 1-tile hide.
  function buildPath(wps, cols, rows, m, air) {
    cols = cols || COLS; rows = rows || ROWS;
    var pts = wps.map(function (p) { return [p[0] + 0.5, p[1] + 0.5]; }), tun = (m && m.tunnels) || [];
    var seg = [], len = 0, tiles = {}, hide = [];
    for (var i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1], l = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
      var T = tun.filter(function (t) { return t.a[0] === wps[i][0] && t.a[1] === wps[i][1] && t.b[0] === wps[i + 1][0] && t.b[1] === wps[i + 1][1]; })[0];
      if (T) {
        l = air ? dist(a, b) : T.len;
        seg.push({ a: a, b: b, at: len, l: l, tun: 1 }); if (!air) hide.push([len, len + l]); len += l; continue;
      }
      seg.push({ a: a, b: b, at: len, l: l }); len += l;
      var dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
      for (var k = 0; k <= l; k++) {
        var c = Math.floor(a[0] + dx * k), r = Math.floor(a[1] + dy * k);
        if (c >= 0 && c < cols && r >= 0 && r < rows) tiles[c + ',' + r] = 1;
      }
    }
    if (!air) ((m && m.bridges) || []).forEach(function (q) {
      var x = q[0] + 0.5, y = q[1] + 0.5;
      for (var j = 0; j < seg.length; j++) {
        var sg = seg[j]; if (sg.tun) continue;
        if (Math.min(sg.a[0], sg.b[0]) <= x && x <= Math.max(sg.a[0], sg.b[0]) && Math.min(sg.a[1], sg.b[1]) <= y && y <= Math.max(sg.a[1], sg.b[1])) {
          var d = sg.at + Math.abs(x - sg.a[0]) + Math.abs(y - sg.a[1]); hide.push([d - 0.5, d + 0.5]); return;
        }
      }
    });
    var out = { seg: seg, len: len, tiles: tiles };
    if (hide.length) out.hide = hide;
    if (air) out.air = 1;
    return out;
  }
  // Inside a tunnel or under a bridge: the hide range d is in, or null.
  function hideAt(p, d) { if (p.hide) for (var i = 0; i < p.hide.length; i++) if (d > p.hide[i][0] && d < p.hide[i][1]) return p.hide[i]; return null; }
  // The next hide range at or after d; a dig of `ahead` from d that would touch one; a push from d0 back to d1 stops at
  // the exit of a tunnel it would go back into.
  function nextHide(p, d) { var best = null; if (p.hide) p.hide.forEach(function (h) { if (h[1] > d && (!best || h[0] < best[0])) best = h; }); return best; }
  function digHits(p, d, ahead) { return !!(p.hide && p.hide.some(function (h) { return h[1] > d && h[0] < d + ahead; })); }
  function pushTo(p, d0, d1) { if (p.hide) p.hide.forEach(function (h) { if (d0 >= h[1] && d1 < h[1]) d1 = h[1]; }); return d1; }
  // Out of reach: under ground (a digger) or in a tunnel.
  function gone(b) { return b.under > 0 || !!b.tun; }
  // A short cut lane, in board units: its quarters on split squares ('c,r,q', q = 0 top left, 1 top right,
  // 2 bottom left, 3 bottom right) are path, the rest of a split square is free for small towers.
  function buildLane(pts, split) {
    var seg = [], len = 0, quarters = {};
    for (var i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1], l = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
      seg.push({ a: a, b: b, at: len, l: l }); len += l;
      for (var k = 0; k <= l * 8; k++) {
        var x = a[0] + (b[0] - a[0]) * k / (l * 8 || 1), y = a[1] + (b[1] - a[1]) * k / (l * 8 || 1), c = Math.floor(x), r = Math.floor(y);
        if (split[c + ',' + r]) quarters[c + ',' + r + ',' + ((x - c >= 0.5 ? 1 : 0) + (y - r >= 0.5 ? 2 : 0))] = 1;
      }
    }
    return { seg: seg, len: len, tiles: {}, quarters: quarters, lane: 1 };
  }
  function quarterXY(c, r, q) { return [c + (q & 1 ? 0.75 : 0.25), r + (q & 2 ? 0.75 : 0.25)]; }
  // v1.149.0 a tower's working level: one lower while a Termite's gnaw lasts (level 1 stays level 1)
  function lv(t) { return t.lvl - (t.gnawT > 0 && t.lvl > 0 ? 1 : 0); }
  function towerPos(t) { return t.q == null ? [t.c + 0.5, t.r + 0.5] : quarterXY(t.c, t.r, t.q); }
  function posAt(path, d) {
    for (var i = 0; i < path.seg.length; i++) {
      var s = path.seg[i];
      if (d <= s.at + s.l || i === path.seg.length - 1) {
        var t = Math.max(0, Math.min(1, (d - s.at) / s.l));
        return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
      }
    }
  }
  function dist(a, b) { var x = a[0] - b[0], y = a[1] - b[1]; return Math.sqrt(x * x + y * y); }

  // ---- game
  function newGame(mapId, opts) {
    opts = opts || {};
    var m = opts.ch && MAPS[mapId].chOld ? Object.assign({}, MAPS[mapId], MAPS[mapId].chOld) : MAPS[mapId], cols = m.cols || COLS, rows = m.rows || ROWS, tiles = {}, water = {};   // combo-balance: a Challenge on a split stage plays its old roads (chOld)
    var paths = m.paths.map(function (p) { return buildPath(p, cols, rows, m); });
    (m.water || []).forEach(function (q) { water[q[0] + ',' + q[1]] = 1; });
    var split = {}, laneQ = {}, lanes = [];
    (m.split || []).forEach(function (q) { split[q[0] + ',' + q[1]] = 1; });
    (m.lanes || []).forEach(function (L, i) { if (!L) return; var lp = buildLane(L, split); lp.road = i; lanes[i] = paths.length; paths.push(lp); for (var k in lp.quarters) laneQ[k] = 1; });
    paths.forEach(function (p) { for (var k in p.tiles) tiles[k] = 1; });
    var air = [];   // flyers on a tunnel map: their own copy of each road (no tunnel, no bridge)
    if (m.tunnels) m.paths.forEach(function (p, i) { var ap = buildPath(p, cols, rows, m, 1); ap.road = i; ap.air = 1; air[i] = paths.length; paths.push(ap); });
    var oil = {}; (m.oil || []).forEach(function (q) { var k = q[0] + ',' + q[1]; if (tiles[k]) oil[k] = 1; });   // oil only on the road
    // the Roof (v1.106.0): rain squares, and road squares next to the gutter row, are wet; the gutter takes no tower
    var wetSq = {}, gutter = {};
    (m.rain || []).forEach(function (q) { for (var x0 = q[0]; x0 < q[0] + q[2]; x0++) for (var y0 = q[1]; y0 < q[1] + q[3]; y0++) wetSq[x0 + ',' + y0] = 1; });
    if (m.gutter != null) for (var gx = 0; gx < cols; gx++) { gutter[gx + ',' + m.gutter] = 1; [[gx, m.gutter], [gx, m.gutter - 1]].forEach(function (q) { if (tiles[q[0] + ',' + q[1]]) wetSq[q[0] + ',' + q[1]] = 1; }); }
    var grass = {}; (m.grass || []).forEach(function (q) { var k = q[0] + ',' + q[1]; if (tiles[k]) grass[k] = 1; });   // v1.126.0 tall grass: road squares
    var win = {}; (m.win || []).forEach(function (q) { var k = q[0] + ',' + q[1]; if (!tiles[k]) win[k] = 1; });     // window light: build squares
    var ink = {}, ring = {}, bsq = {};   // v1.127.0
    (m.ink || []).forEach(function (q) { var k = q[0] + ',' + q[1]; if (tiles[k]) ink[k] = 1; });
    (m.ring || []).forEach(function (q) { var k = q[0] + ',' + q[1]; if (tiles[k]) ring[k] = 1; });
    BSQ.forEach(function (kd) { (m[kd] || []).forEach(function (q) { var k = q[0] + ',' + q[1]; if (!tiles[k]) bsq[k] = kd; }); });
    var tree = {}, x; for (x in (opts.tree || {})) tree[x] = opts.tree[x];
    var mods = treeMods(tree);
    var g = newState();
    var mk = (opts.mk | 0) & 31;
    if (mk) { var MS = markSize(worldOf(mapId).id); g.mk = mk; g.mkS = MS; if (mk & 8) g.mkSp = 1 + MS.sp; if (mk & 16) g.mkGold = MS.gold; g.gAcc = 0; }
    return g;
    function newState() { return { map: mapId, dark: !!m.dark, oil: oil, wetSq: wetSq, gutter: gutter, tiers: m.tiers || null, theme: (DATA.THEMES && DATA.THEMES[mapId]) || [], rain: m.rain || null, tierCr: 0, routes: m.routes || null, paths: paths, pathTiles: tiles, water: water, split: split, laneQ: laneQ, lanes: lanes, air: m.tunnels ? air : null, swap: !!m.swap, roads: m.paths.length, cols: cols, rows: rows, waves: opts.waves || m.waves.length,
             gold: opts.gold != null ? opts.gold : GOLD + (mods.startGold || 0), lives: opts.lives != null ? opts.lives : LIVES + (mods.startLives || 0),
             wave: 0, running: false, over: false, won: false, time: 0, waveTime: 0,
             towers: [], bugs: [], queue: [], fx: [], nextId: 1, leaked: 0, bites: {}, kills: 0, bases: {}, grass: grass, win: win, ink: ink, ring: ring, bsq: bsq, wind: m.wind ? { t: ENVX.windEvery / 2, n: 0 } : null,
             tree: tree, mods: mods, kit: Array.isArray(opts.kit) ? opts.kit.slice() : ORDER.slice(0, KIT),
             pinFree: mods.freePin ? 1 : 0, upFree: mods.freeUp ? 1 : 0, killAcc: 0, mk: 0 }; }
  }
  // A tower's stats: its base, its upgrades, then the run's tree boxes for its kind (t.mods).
  function stats(t) {
    if (t.gnawT > 0 && t.lvl > 0) { var tg = {}; for (var tk in t) tg[tk] = t[tk]; tg.lvl = t.lvl - 1; tg.gnawT = 0; return stats(tg); }   // v1.149.0 gnawed: a level lower (its pick comes back after)
    var base = TOWERS[t.k], s = {}, m = t.mods || {};
    for (var k in base) if (k !== 'ups') s[k] = base[k];
    for (var i = 0; i < t.lvl; i++) { var uu = upAt(t, i); for (var j in uu) if (j !== 'name' && j !== 'cost') s[j] = uu[j]; }
    if (t.k === 'pin') { if (m.pinRange) s.range += m.pinRange; if (m.pinSee && lv(t) >= 1) s.see = 1; if (m.pinTriR && s.shots) s.range += m.pinTriR; if (m.pinFour && s.shots && t.fork === 'b') s.shots = m.pinFour; }   // v1.144.0 Four Shot
    else if (t.k === 'ink') { if (m.inkSplash) s.splash += m.inkSplash; if (m.inkHit) s.dmg += m.inkHit; }
    else if (t.k === 'glue') {
      if (m.glueLong) s.slowT += m.glueLong; if (m.glueMulti) s.multi += m.glueMulti; if (m.glueRange) s.range += m.glueRange;
      if (m.glueAcid && lv(t) >= 1) s.acid = Math.max(s.acid || 0, m.glueAcid);
    } else if (t.k === 'lamp') {
      if (m.lampRange) s.range += m.lampRange; if (m.lampChain) s.chain += m.lampChain;
      if (m.lampFar && s.far) s.range += m.lampFar; if (m.lampGlow && s.glow) s.glow = Math.round(s.glow * (1 + m.lampGlow) * 1000) / 1000;   // Farther Light (See Far +0.2, v1.126.0), Warmer Glow (+20% glow)
      if (m.lampStorm && lv(t) >= 2) { s.chain += m.lampStorm; s.lightX = 0.5; if (s.glow) s.glow = Math.round(s.glow * 500) / 1000; }   // v1.144.0 Storm Lamp: more jumps, half light and Glow
    }
    else if (t.k === 'tack') {
      if (m.tackMat && lv(t) >= 2 && t.fork === 'a' && !s.shots) s.shots = m.tackMat;   // v1.144.0 Tack Mat
      if (m.tackRange) s.range += m.tackRange; if (m.tackHit) s.dmg *= 1 + m.tackHit; if (m.tackAir) s.air = 1;
      if (m.tackFast) s.rate = Math.round((s.rate - m.tackFast) * 100) / 100;
    } else if (t.k === 'pepper') {
      if (m.pepStay && t.fork === 'b' && lv(t) >= 2) s.stay = m.pepStay;   // v1.144.0 Lingering
      if (m.pepLong) s.last += m.pepLong; if (m.pepWide) s.cloud += m.pepWide; if (m.pepHot) s.dps += m.pepHot;
      if (m.pepFast) s.rate = Math.round((s.rate - m.pepFast) * 100) / 100;
    } else if (t.k === 'mirror') {
      if (m.mirReach) s.reach += m.mirReach; if (m.mirRange) s.range += m.mirRange;
      if (s.lens && m.mirLens) s.lensR = Math.round((s.lensR + m.mirLens) * 100) / 100;   // v1.133.0 Wide Lens (was Bright Bounce, a Focus Glass box)
    } else if (t.k === 'trap') {
      if (m.trapHit) s.dmg += m.trapHit; if (m.trapFast) s.rate = Math.round((s.rate - m.trapFast) * 100) / 100;
    } else if (t.k === 'sprinkler') {
      if (m.sprRange) s.range += m.sprRange; if (m.sprPush) s.push += m.sprPush; if (m.sprMulti) s.multi += m.sprMulti;
      if (m.sprFast) s.rate = Math.round((s.rate - m.sprFast) * 100) / 100;
    } else if (t.k === 'torch') {
      if (m.torRange) s.range = Math.round((s.range + m.torRange) * 100) / 100;
    } else if (t.k === 'sling') {
      if (m.slRange) s.range = Math.round((s.range + m.slRange) * 100) / 100; if (m.slSplash && t.lvl >= 2 && t.fork === 'a') s.splash = Math.round((s.splash + m.slSplash) * 100) / 100;
    } else if (t.k === 'rod') {
      if (m.rodRange) s.range = Math.round((s.range + m.rodRange) * 100) / 100; if (m.rodSee) s.see = 1;
    } else if (t.k === 'barrel') {
      if (m.barSplash) s.splash = Math.round((s.splash + m.barSplash) * 100) / 100; if (m.barFast) s.rate = Math.round((s.rate - m.barFast) * 100) / 100;
    } else if (t.k === 'fan') {
      if (s.bellows && m.fanBel) s.bellowsX = m.fanBel;
    } else if (t.k === 'sugar') {                                    // v1.128.0 the new towers' tree boxes
      if (m.sugHp) s.hp += m.sugHp; if (m.sugSour && s.sour) s.sour = m.sugSour; if (m.sugBoss && t.fork === 'a' && lv(t) >= 2) s.bossChew = m.sugBoss;
    } else if (t.k === 'candle') {
      if (m.canR) s.range = Math.round((s.range + m.canR) * 100) / 100; if (m.canHot && t.fork === 'a' && lv(t) >= 2) s.burn += m.canHot;
      if (m.canWax && s.wax) s.wax = m.canWax; if (m.canLong) s.burnT += m.canLong; if (m.canLight) s.light = m.canLight;
    } else if (t.k === 'honey') {
      if (s.keeper && m.honLid) s.keeperR = Math.round((s.keeperR + m.honLid) * 100) / 100; if (s.keeper && m.honTrail) s.keeper = m.honTrail;   // v1.133.0 Bee Keeper (was Honey Trail)
      if (m.honHive && t.fork === 'a' && lv(t) >= 2) s.pay = m.honHive;
    } else if (t.k === 'flytrap') {
      if (m.ftRange) s.range = Math.round((s.range + m.ftRange) * 100) / 100; if (m.ftGut && t.fork === 'a' && lv(t) >= 2) s.rate -= m.ftGut;
      if (m.ftBig && s.big) s.bite += m.ftBig; if (m.ftSee) s.see = 1;
      if (m.ftHydra && t.fork === 'a' && lv(t) >= 2) { s.eat = m.ftHydra; s.rate += 1; }   // v1.144.0 Hydra
    } else if (t.k === 'factory') {   // v1.146.0
      if (m.facHp) s.manHp += m.facHp; if (m.facResp) s.respawn -= m.facResp; if (m.facHit) s.dmg = m.facHit; if (m.facFour) s.men += m.facFour;
      if (s.mix && m.facLife) s.life += m.facLife; if (s.mini && m.facMini) s.mini += m.facMini;
    } else if (t.k === 'stamp') {
      if (m.stampHit) s.dmg += m.stampHit; if (m.stampFast) s.rate = Math.round((s.rate - m.stampFast) * 100) / 100;
      if (m.stampQuake && lv(t) >= 1 && !s.splash) s.splash = m.stampQuake;
    }
    if (t.win && WIN_T[t.k]) { var wx = 1 + (WIN_X - 1) * placeX(m); s.range = Math.round(s.range * wx * 100) / 100; if (s.reach) s.reach = Math.round(s.reach * wx * 100) / 100; s.win = 1; }   // window light: +30%
    return s;
  }
  // v1.144.0 Map Smart: places help 25% more (window, shelf, vent, ink spill)
  function placeX(m) { return 1 + ((m && m.cPlace) || 0); }
  // What a tower costs in this run (tree discounts; the first Pin free with that box).
  function costOf(s, k) {
    var m = s.mods || {}, c = TOWERS[k].cost;
    if (k === 'pin' && s.pinFree) c -= m.freePin;
    c -= (k === 'pin' && m.pinCost) || (k === 'ink' && m.inkCost) || (k === 'stamp' && m.stampCost) || (k === 'sprinkler' && m.sprCost) || (k === 'tack' && m.tackCost) || (k === 'pepper' && m.pepCost) || (k === 'mirror' && m.mirCost) || (k === 'trap' && m.trapCost) || (k === 'torch' && m.torCost) || (k === 'fan' && m.fanCost) || (k === 'rod' && m.rodCost) || (k === 'barrel' && m.barCost) || (k === 'sling' && m.slCost) || (k === 'sniper' && m.snCost) || (k === 'sugar' && m.sugCost) || (k === 'candle' && m.canCost) || (k === 'honey' && m.honCost) || (k === 'flytrap' && m.ftCost) || (k === 'factory' && m.facCost) || 0;
    if (m.cBuild) c = Math.round(c * (1 - m.cBuild));   // v1.144.0 Builder
    return Math.max(0, c);   // (review fix 11: First Pin 40 off and Cheap Pin)
  }
  // The tower on a square (any quarter of it when q is left out), or on one quarter.
  function towerAt(s, c, r, q) {
    for (var i = 0; i < s.towers.length; i++) { var t = s.towers[i]; if (t.c === c && t.r === r && (q == null || t.q == null || t.q === q)) return t; }
    return null;
  }
  // Not on the path, not on water (a puddle), not on a tower, inside the map's grid. A split square takes no
  // whole tower; its free quarters (not short cut lane) take small towers, one each (q 0-3).
  // v1.124.0 a water square: a Garden puddle or a Roof gutter square that is not road.
  function waterSq(s, c, r) { var key = c + ',' + r; return !s.pathTiles[key] && !!((s.water && s.water[key]) || (s.gutter && s.gutter[key])); }
  function baseAt(s, c, r) { return (s.bases && s.bases[c + ',' + r]) || null; }
  // A tower stands on water: on a water square (a water tower, or any tower on a Bottle Cap there).
  function onWaterSq(s, t) { return t.q == null && waterSq(s, t.c, t.r); }
  function canBuild(s, c, r, q, k) {
    var key = c + ',' + r, cols = s.cols || COLS, rows = s.rows || ROWS;
    if (k && TOWERS[k].rooms && TOWERS[k].rooms.indexOf(worldOf(s.map).id) < 0) return false;   // the Sniper: the Garage and the Roof only
    if (k && TOWERS[k].one && s.towers.some(function (t) { return t.k === k; })) return false;      // one a map
    if (q == null && c >= 0 && c < cols && r >= 0 && r < rows && waterSq(s, c, r)) {
      var bw = baseAt(s, c, r); return !towerAt(s, c, r) && !!((bw && BASES[bw.k].water) || (k && WATER_T[k]));
    }
    if (k && TOWERS[k].road) return q == null && c >= 0 && c < cols && r >= 0 && r < rows && !!s.pathTiles[key] && !(s.water && s.water[key]) && !(s.split && s.split[key]) && !towerAt(s, c, r);
    if (!(c >= 0 && c < cols && r >= 0 && r < rows) || s.pathTiles[key] || (s.water && s.water[key]) || (s.gutter && s.gutter[key])) return false;   // (the Roof's gutter: no tower)
    if (q == null) return !(s.split && s.split[key]) && !towerAt(s, c, r);
    return !!(s.split && s.split[key]) && q >= 0 && q <= 3 && !s.laneQ[key + ',' + q] && !towerAt(s, c, r, q) && (!k || !!TOWERS[k].small);
  }
  function onGutter(s, c, r) { return !!(s.gutter && s.gutter[c + ',' + r]); }
  function onWater(s, b) { return !!(s.water && s.water[Math.floor(b.pos[0]) + ',' + Math.floor(b.pos[1])]); }
  function inKit(s, k) { return !s.kit || s.kit.indexOf(k) >= 0; }
  // A tower built between waves is fresh: it sells for all its gold until the next wave starts.
  // v1.128.0 a Sugar Cube: full health, and where it sits on each road through its square (d)
  function cubeUp(s, t) {
    t.hp = stats(t).hp; t.cube = [];
    s.paths.forEach(function (p, pi) { if (p.air) return; for (var d = 0; d <= p.len; d += 0.05) { var pp = posAt(p, d); if (Math.floor(pp[0]) === t.c && Math.floor(pp[1]) === t.r) { t.cube.push([pi, d]); break; } } });
  }
  // v1.127.0 what a tower costs on a square: a high shelf adds ENVX.shelfCost.
  function sqOf(s, c, r) { return (s.bsq && s.bsq[c + ',' + r]) || ''; }
  function buildCost(s, k, c, r, q) { return costOf(s, k) + (q == null && sqOf(s, c, r) === 'shelf' ? ENVX.shelfCost : 0); }
  // v1.144.1 a Challenge's tower limit (s.cap): at most that many towers on the board at once (bases do not count;
  // a sold tower or an eaten Sugar Cube frees its slot). 0 or none: no limit.
  function atCap(s) { return !!s.cap && s.towers.length >= s.cap; }
  function build(s, k, c, r, q) {
    if (!TOWERS[k] || !inKit(s, k)) return null;
    var cost = buildCost(s, k, c, r, q);
    if (s.over || atCap(s) || !canBuild(s, c, r, q, k) || s.gold < cost) return null;
    s.gold -= cost;
    if (k === 'pin' && s.pinFree) s.pinFree = 0;
    var t = { k: k, c: c, r: r, lvl: 0, cd: 0, spent: cost, id: s.nextId++, fresh: !s.running, mods: s.mods, n: 0 };
    if (q != null) t.q = q;
    if (TOWERS[k].aim0) t.aim = TOWERS[k].aim0;
    if (q == null && s.win && s.win[c + ',' + r]) t.win = 1;   // v1.126.0 on a window light square
    if (q == null && sqOf(s, c, r)) t.sq = sqOf(s, c, r);       // v1.127.0 a stove top, high shelf or wind vent
    if (k === 'sugar') cubeUp(s, t);   // the Sniper starts on Strongest
    if (k === 'factory') facUp(s, t);
    s.towers.push(t); return t;
  }
  // ---- bases (v1.124.0): one a square, under a tower. A base goes on an empty build square (a water base on a
  // water square only); never on the road or a split square. Selling the tower keeps it; it sells from an empty square.
  function canBase(s, k, c, r) {
    var B = BASES[k], key = c + ',' + r, cols = s.cols || COLS, rows = s.rows || ROWS;
    if (!B || s.over || !(c >= 0 && c < cols && r >= 0 && r < rows) || baseAt(s, c, r) || towerAt(s, c, r) || s.pathTiles[key] || (s.split && s.split[key])) return false;
    if (sqOf(s, c, r) || (s.win && s.win[key])) return false;   // v1.127.0 a special square is a base already
    return B.water ? waterSq(s, c, r) : !waterSq(s, c, r);
  }
  function placeBase(s, k, c, r) {
    var bc = baseCost(s, k); if (!canBase(s, k, c, r) || s.gold < bc) return null;
    s.gold -= bc; var b = { k: k, c: c, r: r, spent: bc }; s.bases[c + ',' + r] = b; return b;
  }
  function baseCost(s, k) { var m = (s && s.mods) || {}; return m.cBase ? Math.round(BASES[k].cost * (1 - m.cBase)) : BASES[k].cost; }   // v1.144.0 Cheap Bases
  function baseSellValue(b) { return Math.floor(b.spent * SELL); }
  function sellBase(s, c, r) {
    var b = baseAt(s, c, r); if (!b || s.over || towerAt(s, c, r)) return 0;
    delete s.bases[c + ',' + r]; var v = baseSellValue(b); s.gold += v; return v;
  }
  // The bases you own: their world is open.
  function ownedBases(save) { return BASE_ORDER.filter(function (k) { return worldOpen(save, BASES[k].world); }); }
  // v1.136.0 kit aid (design bug-path-2/kit-aid, the user's rulings): the loadout's threat chips. For each threat:
  // n = how many such bugs the stage sends (its real queue, marks on), who = the picks (and owned bases) that answer it.
  // st: 'off' (none here), 'ok' (answered) or 'no'. Hidden: a Lamp or the Magnifier base only (seeing upgrades do not count).
  var KIT_SLOW = { glue: 1, sprinkler: 1, fan: 1, sugar: 1, barrel: 1, factory: 1 };   // slow, push back or stop (v1.146.0 the Factory holds)
  var KIT_AID = [
    // v1.147.1 (counters, the picks): Flyers and Flyer boss need a hit (not the Fan's push, not the Rain Barrel's Wet)
    { k: 'fly', name: 'Flyers', has: function (B) { return B.fly; }, ok: airHit },
    { k: 'shell', name: 'Shells', has: function (B) { return B.shell; }, ok: function (t) { var H = DATA.HITS[t]; return H.shell >= 1 && (TOWERS[t].dmg > 0 || t === 'flytrap') && t !== 'factory' && !/no damage|not through|stops/.test(H.notes.shell || ''); } },   // (v1.146.0 the Factory: a stall, not a shell answer)
    // v1.147.1 Hidden: + the Pin (Big Needle sees), + on the Roof the Rain Barrel and Sprinkler (rain shows a Wet bug)
    { k: 'hide', name: 'Hidden', has: function (B, q) { return B.hide || q.hid; }, ok: function (t, x) { return t === 'lamp' || t === 'pin' || (x.roof && (t === 'barrel' || t === 'sprinkler')); }, base: 'mag' },
    { k: 'fast', name: 'Fast', has: function (B, q, s) { return B.sp * (s.mkSp || 1) >= 1.5; }, ok: function (t, x) { return !!KIT_SLOW[t] || (t === 'honey' && x.smell); } },   // v1.147.1 the Honey Pot with Sweet Smell only
    { k: 'heal', name: 'Healers', has: function (B) { return B.heal; }, ok: function (t) { return t === 'pepper' || t === 'factory' || t === 'flytrap' || t === 'ink'; } },   // v1.146.0 a held Nurse heals no one; v1.147.1 + Flytrap (eats Nurses), Ink (Inked: no healing)
    // v1.143.0 (bans): Glue counts for Bosses (the Glue Mark: a glued boss takes +55%), not on Mole Hill (the Mole digs out).
    // v1.147.1 one chip each for ground bosses and flyer bosses (Stamp, Glue and Snap Trap cannot touch a Moth Mother)
    { k: 'boss', name: 'Ground boss', has: function (B) { return B.boss && !B.fly; }, ok: function (t, x) { return (DATA.HITS[t].boss >= 1 && TOWERS[t].dmg >= 6) || (t === 'glue' && !x.dig); } },
    { k: 'fboss', name: 'Flyer boss', has: function (B) { return B.boss && B.fly; }, ok: airHit },
    // v1.149.0 trouble bugs (design bug-path-2/disruptors section 4): a chip each, green with a tower that has an engine
    // reason (DIS_AID: the reasons the Library shows too)
    { k: 'web', name: 'Webs', dis: 1, has: function (B) { return B.web; }, ok: function (t) { return !!DIS_AID.web[t]; } },
    { k: 'stink', name: 'Stink', dis: 1, has: function (B) { return B.stink; }, ok: function (t) { return !!DIS_AID.stink[t]; } },
    { k: 'click', name: 'Clicks', dis: 1, has: function (B) { return B.click; }, ok: function (t) { return !!DIS_AID.click[t]; } },
    { k: 'gnaw', name: 'Gnaws', dis: 1, has: function (B) { return B.gnaw; }, ok: function (t) { return !!DIS_AID.gnaw[t]; } },
    { k: 'spray', name: 'Spray', dis: 1, has: function (B) { return B.spray; }, ok: function (t) { return !!DIS_AID.spray[t]; } }
  ];
  function airHit(t) { return DATA.HITS[t].fly >= 1 && t !== 'fan' && t !== 'barrel'; }
  // v1.149.0 the towers that answer each trouble bug, with the engine reason (level 1 or 2; tree boxes are not counted)
  var DIS_AID = {
    web: { sugar: 'a decoy: it takes the web, and still blocks', trap: '30 kills a Spider before its first web', sling: 'Strong Band 2.8: build back out of reach', sniper: 'shoots from anywhere', rod: 'Tall Rod 2.9: build back out of reach' },
    stink: { sprinkler: 'its spray wets it: a Wet bug cannot puff', sling: 'range 2.5: build 2 back, out of the cloud', flytrap: 'eats it whole before it puffs', sniper: 'a cloud cannot cut a whole-map shot', barrel: 'Wet: no puff' },
    click: { stamp: 'one big hit: dead, no click', pepper: 'its cloud is not a hit: no click', flytrap: 'eats it whole: no click', trap: '30 kills it: no click' },
    gnaw: { torch: 'Hot Torch 1.7: build 1.6 back, out of its reach', sugar: 'a decoy on the road: level 1 loses nothing', trap: 'a decoy on the road: level 1 loses nothing', sniper: 'build it far from the road' },
    spray: { rod: 'kill it far: Tall Rod 2.9', barrel: 'Wet: it fizzles', sniper: 'kill it far from your towers', flytrap: 'eaten whole: no spray', sprinkler: 'its spray wets it: it fizzles' }
  };
  DATA.DIS_AID = DIS_AID;
  function kitAid(save, mapId, kit, mk) {
    var s = newGame(mapId, { mk: mk }), n = {}, bases = save ? ownedBases(save) : [], x = { dig: mapId === 10, roof: worldOf(mapId).id === 6, smell: !!(save && treeMods(save.tree).honSmell) };
    for (var w = 1; w <= s.waves; w++) queueOf(s, w).forEach(function (q) { var B = BUGS[q.t]; KIT_AID.forEach(function (c) { if (c.has(B, q, s)) n[c.k] = (n[c.k] || 0) + 1; }); });
    return KIT_AID.map(function (c) {
      var who = kit.filter(function (t) { return TOWERS[t] && c.ok(t, x); });
      if (c.base && bases.indexOf(c.base) >= 0) who.push('base:' + c.base);
      // v1.136.0 'none': no owned tower or base could answer it at all yet (Healers in the Garden: no Pepper Shaker yet),
      // so it is not a dead end to warn about. 'no' only when an owned one could, but none is picked. (No save: all owned.)
      var cnt = n[c.k] || 0, can = (save ? owned(save) : ORDER).some(function (t) { return c.ok(t, x); });
      return { k: c.k, name: c.name, n: cnt, who: who, st: !cnt ? 'off' : who.length ? 'ok' : can ? 'no' : 'none' };
    });
  }
  // Bug Path review fix 13 (and bug 9): the loadout's Fill gaps button. From a pick (the towers past the must-takes),
  // swap in owned, unbanned towers until no red chip ('no' in kitAid: an owned tower could answer it, none picked) is
  // left that a swap can turn green. Each step takes the move with the fewest red chips, then the most chips answered,
  // then an add before a swap. Returns { pick, added, dropped } or null when nothing changes.
  function fillGaps(save, mapId, pick, mk) {
    var own = save ? owned(save) : ORDER, bk = bansOf(save, mapId).map(function (b) { return b.k; }), req = required(worldOf(mapId).id, own);
    var pool = own.filter(function (t) { return bk.indexOf(t) < 0 && req.indexOf(t) < 0; }), free = KIT - req.length;
    var x = { dig: mapId === 10, roof: worldOf(mapId).id === 6, smell: !!(save && treeMods(save.tree || {}).honSmell) };
    var rows = kitAid(save, mapId, [], mk), bases = save ? ownedBases(save) : BASE_ORDER;
    var chips = KIT_AID.filter(function (c, i) { return rows[i].n && !(c.base && bases.indexOf(c.base) >= 0) && own.some(function (t) { return c.ok(t, x); }); });
    function score(p) { var k = req.concat(p), red = 0, ok = 0; chips.forEach(function (c) { if (k.some(function (t) { return c.ok(t, x); })) ok++; else red++; }); return [red, -ok]; }
    var cur = (pick || []).filter(function (t) { return pool.indexOf(t) >= 0; }).slice(0, free), start = cur.slice(), now = score(cur);
    for (var step = 0; step < free && now[0] > 0; step++) {
      var best = null;
      pool.forEach(function (t) {
        if (cur.indexOf(t) >= 0) return;
        var tries = cur.length < free ? [cur.concat([t])] : cur.map(function (u, i) { var p = cur.slice(); p[i] = t; return p; });
        tries.forEach(function (p, j) { var sc = score(p), key = [sc[0], sc[1], cur.length < free ? 0 : 1, -j]; if (!best || lexLess(key, best.key)) best = { p: p, key: key, sc: sc }; });
      });
      if (!best || best.sc[0] >= now[0]) break;
      cur = best.p; now = best.sc;
    }
    var added = cur.filter(function (t) { return start.indexOf(t) < 0; }), dropped = start.filter(function (t) { return cur.indexOf(t) < 0; });
    return added.length ? { pick: cur, added: added, dropped: dropped } : null;
  }
  function lexLess(a, b) { for (var i = 0; i < a.length; i++) { if (a[i] !== b[i]) return a[i] < b[i]; } return false; }
  // Bug Path review fix 4: the loss card, from the run's bite log (s.bites: lives bitten by each bug kind). The kind
  // that bit most, its first threat chip (KIT_AID order), and the towers you own (not banned here) that answer it:
  // had = in this run's kit, more = not in it (never the Mirror: it only bounces a Lamp's sparks; never a tower this world cannot hold, the Sniper off the Garage and Roof); base: an owned base that answers it (the Magnifier for Hidden).
  function lossTip(save, s) {
    var by = s.bites || {}, ks = Object.keys(by).filter(function (k) { return BUGS[k] && by[k] > 0; });
    if (!ks.length) return null;
    ks.sort(function (a, b) { return by[b] - by[a] || (a < b ? -1 : 1); });
    var k = ks[0], B = BUGS[k], x = { dig: s.map === 10, roof: worldOf(s.map).id === 6, smell: !!(save && treeMods(save.tree || {}).honSmell) };
    var c = KIT_AID.filter(function (c) { return c.has(B, {}, s); })[0];
    var out = { k: k, n: by[k], threat: c ? c.k : null, name: c ? c.name : null, had: [], more: [], base: null };
    if (!c) return out;
    var bk = bansOf(save, s.map).map(function (b) { return b.k; }), kit = s.kit || [];
    (save ? owned(save) : ORDER).forEach(function (t) { if (bk.indexOf(t) < 0 && c.ok(t, x) && TOWERS[t].kind !== 'mirror' && !(TOWERS[t].rooms && TOWERS[t].rooms.indexOf(worldOf(s.map).id) < 0)) out[kit.indexOf(t) >= 0 ? 'had' : 'more'].push(t); });
    if (c.base && (save ? ownedBases(save) : BASE_ORDER).indexOf(c.base) >= 0) out.base = c.base;
    return out;
  }
  // The next upgrade's price; with s, the run's free upgrade counts (0).
  // side: at level 2, the fork side to price (none: the tower's side, or its 'today' side).
  function upCost(t, s, side) {
    if (t.mini) return null;   // v1.146.0 a Candy Press mini cube: no upgrade
    var u = upAt(t, t.lvl, side); if (!u) return null;
    var sd = side || t.fork || FORK_TODAY[t.k];
    return Math.max(0, Math.round(u.cost * (1 - keeperAt(s, t)) * (1 - ((s && s.mods && s.mods.cUp) || 0))) - (s && s.upFree ? s.mods.freeUp : 0));   // v1.144.0 Upgrader   // (never below 0)
  }
  // v1.133.0 support forks (side b): a Bee Keeper Honey Pot: towers within keeperR pay `keeper` less for upgrades; a Lens
  // Mirror: towers within lensR (not Mirrors, not itself) get +lens range. The best one counts, never added up; webbed: none.
  function keeperAt(s, t) {
    var best = 0; if (!s || !s.towers || t.c == null) return 0;
    s.towers.forEach(function (H) { if (H === t || H.k !== 'honey' || lv(H) < 2 || H.fork !== 'b' || H.webT > 0) return; var hs = stats(H); if (hs.keeper > best && dist(towerPos(H), towerPos(t)) <= hs.keeperR) best = hs.keeper; });
    return best;
  }
  function lensAt(s, t) {
    var best = 0; if (t.k === 'mirror') return 0;
    s.towers.forEach(function (L) { if (L === t || L.k !== 'mirror' || lv(L) < 2 || L.fork !== 'b' || L.webT > 0) return; var ls = stats(L); if (ls.lens > best && dist(towerPos(L), towerPos(t)) <= ls.lensR) best = ls.lens; });
    return best;
  }
  // The last upgrade takes a side ('a' | 'b'; none: the 'today' side). It is kept: sell to choose again.
  function upgrade(s, t, side) {
    var sd = t.lvl === 1 ? (sideOk(side) ? side : FORK_TODAY[t.k]) : null;
    var c = upCost(t, s, sd);
    if (s.over || c == null || s.gold < c) return false;
    s.upFree = 0;
    if (sd) t.fork = sd;
    s.gold -= c; t.spent += c; t.lvl++;
    if (t.k === 'sugar') t.hp = stats(t).hp;   // v1.128.0 an upgrade refills the cube
    if (t.k === 'factory') { var fs = stats(t), up = fs.manHp - stats({ k: t.k, lvl: t.lvl - 1, fork: t.fork, mods: t.mods }).manHp; t.men.forEach(function (u) { if (u.hp > 0) u.hp += up; }); while (t.men.length < fs.men) t.men.push({ hp: fs.manHp, rt: 0, dn: 0, cd: 0, hold: null }); }   // v1.146.0 Drill Yard: a 3rd soldier, +2 health each
    return true;
  }
  // Target mode (v1.106.0): 'f' First (kept as none), 's' Strongest, 'l' Leader; only towers in AIMED.
  // v1.144.0 Aim All: every tower that shoots can aim (not a Mirror, Sugar Cube, Candle, Honey Pot or Snap Trap)
  var NO_AIM = { mirror: 1, sugar: 1, candle: 1, honey: 1, trap: 1 };
  function aimOk(t) { return !!AIMED[t.k] || !!(t.mods && t.mods.cAim && !NO_AIM[t.k]); }
  function setAim(t, m) { if (!aimOk(t)) return false; if (m === 's' || m === 'l') t.aim = m; else delete t.aim; return true; }
  // v1.144.0 Free Move: once a run, move a tower to a free square it could be built on (no gold). A base stays where it is.
  function canMove(s, t) { return !!(s.mods && s.mods.cMove) && !s.moved && !s.over && s.towers.indexOf(t) >= 0; }
  function moveTower(s, t, c, r, q) {
    if (!canMove(s, t)) return false;
    var i = s.towers.indexOf(t); s.towers.splice(i, 1); var ok = canBuild(s, c, r, q, t.k); s.towers.splice(i, 0, t);
    if (!ok) return false;
    t.c = c; t.r = r; if (q != null) t.q = q; else delete t.q;
    delete t.win; delete t.sq; if (q == null && s.win && s.win[c + ',' + r]) t.win = 1; if (q == null && sqOf(s, c, r)) t.sq = sqOf(s, c, r);
    if (t.k === 'sugar') { var hp = t.hp; cubeUp(s, t); t.hp = hp; }
    if (t.k === 'factory') facUp(s, t);   // v1.146.0 its flag: the nearest road in the new ring
    s.moved = 1; return true;
  }
  function sellValue(t) { if (t.k === 'honey' && !t.fresh) return Math.floor(t.spent * 0.5); if (t.k === 'sugar' && !t.fresh) return Math.floor(t.spent * SELL * Math.max(0, t.hp) / stats(t).hp); return t.fresh ? t.spent : Math.floor(t.spent * ((t.mods && t.mods.sell85) || SELL)); }
  function sell(s, t) { var i = s.towers.indexOf(t); if (i < 0 || s.over) return 0; s.towers.splice(i, 1); var v = sellValue(t); s.gold += v; return v; }

  // v1.140.2 Restart wave: a deep copy of a run (taken as Start is pressed). Shared parts stay shared in the copy
  // (each tower's mods is the run's mods), so the engine, which is deterministic, plays the wave the same again.
  function cloneRun(s) {
    var seen = new Map();
    function c(v) {
      if (v === null || typeof v !== 'object') return v;
      if (seen.has(v)) return seen.get(v);
      var o = Array.isArray(v) ? [] : {}; seen.set(v, o);
      for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) o[k] = c(v[k]);
      return o;
    }
    return c(s);
  }
  function startWave(s) {
    if (s.running || s.over || s.wave >= s.waves) return false;
    s.wave++; s.running = true; s.waveTime = 0; s.outAt = null;
    if (s.lean && s.wave >= s.lean[0] && !s.mkGold) { s.mkGold = 1 - s.lean[1]; s.gAcc = s.gAcc || 0; }   // v1.148.1 a challenge's lean waves: bugs and waves pay lean[1] (earn())
    s.towers.forEach(function (t) { if (t.k === 'factory') facFill(s, t); });   // v1.146.0 every soldier back and healed
    s.towers.forEach(function (t) {
      if (t.fresh && t.k === 'honey' && s.mods && s.mods.honFirst && !t.paid) { var hf = Math.min(s.mods.honFirst, stats(t).hold); t.paid = hf; s.gold += hf; }   // v1.128.0 Head Start (from what it holds)
      t.fresh = false;
    });
    Array.prototype.push.apply(s.queue, queueOf(s, s.wave));
    if (s.mods && s.mods.torCan) oilCan(s);   // v1.144.0 Oil Can
    return true;
  }
  // A held wave's pay: its wave gold, the Saver, Honey Pots, Sugar Cube refills. At the wave's end, or when the next
  // wave is called early (review fix 12: then the board-clear pays only the last wave called).
  function wavePay(s) {
    earn(s, waveGold(s, s.wave)); if (s.mods && s.mods.cSave) earn(s, Math.min(SAVER_MAX, Math.floor(s.gold * s.mods.cSave))); s.gold += honeyPay(s);   // v1.144.0 Saver   // (Lean Purse: not the Honey Pot)   // v1.128.0 + Honey Pot gold
    if (s.mods && s.mods.sugRefill) s.towers.forEach(function (t) { if (t.k === 'sugar') { var mx = stats(t).hp; t.hp = Math.min(mx, t.hp + mx * s.mods.sugRefill); } });
  }
  // Bug Path review fix 12: call the next wave early. Once a wave's last bug is out (s.outAt), the next wave may start
  // while bugs are still on the board: the held wave pays now, plus EARLY_GOLD a second of the EARLY_T s window left
  // (at most EARLY_MAX; Lean Purse and lean waves cut it like other gold). Not on the last wave.
  var EARLY_T = 10, EARLY_GOLD = 1, EARLY_MAX = 10;
  function canCall(s) { return !!(s.running && !s.over && !s.queue.length && s.outAt != null && s.wave < s.waves); }
  function earlyGold(s) { return canCall(s) ? Math.min(EARLY_MAX, Math.max(0, Math.ceil(EARLY_GOLD * (EARLY_T - (s.waveTime - s.outAt)) - 1e-6))) : 0; }
  function callEarly(s) {
    if (!canCall(s)) return false;
    var g = earlyGold(s), t0 = s.waveTime, g0 = s.gold;
    wavePay(s); if (g) earn(s, g);
    s.early = (s.early || 0) + g;   // (sims: the early gold a run got)
    s.earlyN = (s.earlyN || 0) + 1;
    s.towers.forEach(function (t) { (t.drops || []).forEach(function (x) { if (x.end != null) x.end -= t0; }); });   // the clock starts again for the new wave
    s.running = false; startWave(s);
    return { gold: g, pay: s.gold - g0 };
  }
  // The queue of wave w (kinds, times, roads, Elites and Leaders): startWave's, and the next-wave list's (v1.116.0).
  function queueOf(s, w) {
    var m = MAPS[s.map], at = 0, groups = wavesOf(s)[w - 1] || [], scale = (s.ch && m.chHp || m.hp) * (1 + HP_STEP * (w - 1)), np = s.roads || s.paths.length, n = 0, Q = [];
    var MS = s.mk ? s.mkS : null, acc = 0, last = null;
    if (MS && (s.mk & 1)) scale = Math.round(scale * (1 + MS.hp) * 10000) / 10000;   // Thick Hide (bosses too)
    var pick = s.routes ? turns(s.routes, s.swap ? w - 1 : null) : null;
    // v1.130.0 boss escorts (boss-combos 2a, pick A): a boss goes out first, at the start of the group listed just before
    // it; that group (its escort) follows 1 s later on the boss's road. A 2nd boss right after joins in the middle of the
    // same escort. Other groups run one after another, 1.5 s apart, as before.
    var el = elderOn(s.map);
    var pk = packsOf(s.map, w);
    function put(g, n0, road0, pid) {   // one group's bugs from time `at`: Swarm extras, roads (road0: all on that road)
      var extra = 0; if (MS && (s.mk & 2) && !BUGS[g[0]].boss) { acc += g[1] * MS.more; extra = Math.max(0, Math.round(acc)); acc -= extra; }   // (rounded, the rest carried to the next group)   // Swarm: +more of each group (not bosses)
      var tf = BUGS[g[0]].fly && !BUGS[g[0]].boss && themeAt(s, w, 'fly') ? Math.round(g[1] * DATA.THEME_FLY) - g[1] : 0;   // combo-balance: a Flyers theme, x1.3 flyers
      var cnt = g[1] + tf + extra, ev = extra ? cnt / extra : 0, pu = 0, out = [];
      for (var i = 0; i < cnt; i++) {
        var nog = extra && pu < extra && Math.floor((i + 1) / ev) > pu; if (nog) pu++;   // a Swarm extra: no gold, and it takes the road of the bug before it,
        var road = road0 != null ? road0 : nog && last != null ? last : pick ? pick() : n++ % np;   // so the other bugs keep their roads
        last = road;
        var lane = BUGS[g[0]].small && s.lanes ? s.lanes[road] : null;
        if (lane == null && BUGS[g[0]].fly && s.air && s.air[road] != null) lane = s.air[road];   // flyers skip the tunnel
        var q0 = { t: g[0], at: at, scale: scale, path: lane != null ? lane : road, road: road };
        if (nog) q0.nog = 1;
        if (el && DATA.ELDER[g[0]]) q0.elder = 1;
        if (pid != null) q0.pk = pid + 1;   // v1.139.0 in pack pid + 1 (the first group's index + 1)
        Q.push(q0); out.push(q0); at += g[2];
      }
      return out;
    }
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi], nx = groups[gi + 1];
      if (!BUGS[g[0]].boss && nx && BUGS[nx[0]].boss) {
        var t0 = at, b1 = put(nx, 0)[0]; at = t0 + 1;
        var esc = put(g, 0, m.escortAny ? null : b1.road), mid = t0 + 1 + (esc.length - 1) * g[2] / 2, after = at;   // v1.131.1 escortAny (Big Garage): the escort keeps its own gate turns
        gi++;
        while (groups[gi + 1] && BUGS[groups[gi + 1][0]].boss) { at = mid; put(groups[++gi], 0, b1.road); }
        var rd = ridesOf(s.map); if (rd.length) { at = t0 + 1.5; rd.forEach(function (k) { put([k, DATA.RIDE_N, 1.1], 0, b1.road); }); after = Math.max(after, at); }   // v1.149.0 trouble bugs ride with the boss
        at = after + 1.5;
        continue;
      }
      if (pk[gi + 1]) {   // v1.139.0 a pack: this group and the next start at the same time, each with its own gaps
        var c0 = at, e0, e1; put(g, 0, null, gi); e0 = at; at = c0; put(groups[++gi], 0, null, gi - 1); e1 = at;
        at = Math.max(e0, e1) + 1.5; continue;
      }
      put(g, 0); at += 1.5;
    }
    Q.sort(function (a, b) { return a.at - b.at; });
    Q.forEach(function (q) { delete q.road; });
    if (s.tiers && w >= s.tiers.from) tierUp(s, Q, w, s.tiers.per20);
    if (MS && (s.mk & 4) && w >= 6) tierUp(s, Q, w, [MS.e, MS.l], 1);   // Elite Call: more, at plain gold, from wave 6 (its sheet line; the stage's own tiers may start later)
    hideUp(s, Q, w);
    themeUp(s, Q, w);
    return Q;
  }
  // v1.149.0 the trouble bugs that walk with a stage's bosses (DATA.RIDE_N each): every one whose world is this one or before
  function ridesOf(mapId) { var w = worldOf(mapId).id, D = DATA.DIS_WORLD || {}; return Object.keys(D).filter(function (k) { return D[k] <= w; }).sort(function (a, b) { return D[a] - D[b]; }); }
  // v1.139.0 packs (design bug-path-2/support-clusters, the picks): from 40% of a stage (wave 6 of 12, 9 of 20), not on
  // the Desk, groups pair up in 2s (1+2, 3+4, ...): a pair starts at one time. A boss, and the escort just before a boss,
  // never pairs. pk[j] = 1: group j joins group j - 1. Swarm extras join their own group as before.
  var PACK_FROM = 0.4;
  function packsOf(mapId, w) {
    var m = MAPS[mapId], G = m.waves[w - 1] || [], pk = [];
    if (worldOf(mapId).id === 1 || w - 1 < Math.ceil(PACK_FROM * m.waves.length)) return pk;
    var ok = function (j) { return G[j] && !BUGS[G[j][0]].boss && !(G[j + 1] && BUGS[G[j + 1][0]].boss); };
    for (var j = 1; j < G.length; j++) if (!pk[j - 1] && ok(j) && ok(j - 1)) pk[j] = 1;
    return pk;
  }
  // The packs of wave w as [[group a, group b], ...] (the next-wave tip).
  function packList(mapId, w) { var pk = packsOf(mapId, w), G = MAPS[mapId].waves[w - 1] || [], out = []; for (var j = 1; j < G.length; j++) if (pk[j]) out.push([G[j - 1], G[j]]); return out; }
  function hideUp(s, Q, w) {
    var R = HIDE_FROM[worldOf(s.map).id]; if (!R || w < R[0]) return;
    var k = 0, e = 0;
    Q.forEach(function (q) {
      if (BUGS[q.t].boss) { if (HIDE_BOSS[q.t]) q.hid = 1; return; }
      if (BUGS[q.t].hide) return;   // a Shade hides anyway
      if (q.tier) { if (e++ % 2 === 0) q.hid = 1; return; }
      if (k++ % R[1] === R[1] - 1) q.hid = 1;
    });
  }
  // combo-balance (design bug-path-2/combo-balance, data/themes.js): a stage's theme parts (a Challenge: its own, CH[m].theme).
  // themeAt: the part of kind k on at wave w. themeUp: every `every`-th plain bug of the wave's queue takes the part's
  // mark (a colour, a shield, hidden); from the part's `el` wave, THEME_EL Elites per 20 of the theme's own bugs.
  function themesOf(s) { return s.theme || []; }
  function partAt(P, w) { return w >= P.from && (P.to == null || w <= P.to); }
  function themeAt(s, w, k) { var T = themesOf(s); for (var i = 0; i < T.length; i++) if (T[i].k === k && partAt(T[i], w)) return T[i]; return null; }
  function TINTX(col, kind) { var T = DATA.TINTS[col]; if (!T || !T.x) return 1; return (T.el === 'fire' && kind === 'fire') || (T.el === 'zap' && (kind === 'spark' || kind === 'bolt')) ? T.x : 1; }
  function themeUp(s, Q, w) {
    var DW = DATA.DIS_WORLD || {};
    themesOf(s).forEach(function (P) {
      if (!partAt(P, w)) return;
      var mine = [];
      if (P.k === 'fly') mine = Q.filter(function (q) { return BUGS[q.t].fly && !BUGS[q.t].boss; });
      else {
        // seeded by stage and wave, 1 in `every` (not every n-th: bugs take gates and forks in turns, so an n-th pick
        // would put all of them on one road)
        var ev = P.every || 1, seed = (s.map * 7177 + w * 389 + P.from * 31) >>> 0, rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        Q.forEach(function (q) {
          var B = BUGS[q.t]; if (B.boss || DW[q.t] || q.col || q.sh) return;
          if (DATA.TINTS[P.k] ? !DATA.TINT_BUGS[q.t] : P.k === 'hide' && (B.hide || q.hid)) return;
          if (ev > 1 && rnd() >= 1 / ev) return;
          if (DATA.TINTS[P.k]) q.col = P.k; else if (P.k === 'shield') q.sh = 1; else if (P.k === 'hide') q.hid = 1;
          mine.push(q);
        });
      }
      if (P.el && w >= P.el && mine.length) { var fresh = mine.filter(function (q) { return !q.tier; }); tierUp(s, fresh, w, [DATA.THEME_EL, 0]); fresh.forEach(function (q) { if (q.tier) q.thEl = 1; }); }   // (real Elites: Elite gold and Crumbs; thEl: the theme's, not in tierPlan)
    });
  }
  // The next-wave list (v1.116.0, design bug-path-2/next-wave option A): a row a bug kind, boss rows last, each with
  // its count, Elites (e) and Leaders (l); gates [{ g, n }] when bugs come in at 2 or more gates. Before a wave: the
  // next wave's whole queue; during it: what is still to come (s.queue). Bugs a split or a call makes are not in it.
  function waveList(s) {
    var live = !!s.running, Q = live ? s.queue : s.wave < s.waves ? queueOf(s, s.wave + 1) : [];
    var by = {}, rows = [], gn = {}, gates = [];
    Q.forEach(function (q) {
      var hk = q.t + (q.hid ? ':h' : '') + (q.elder ? ':e' : '') + (q.col ? ':' + q.col : '') + (q.sh ? ':s' : ''), r = by[hk]; if (!r) { r = by[hk] = { k: q.t, n: 0, e: 0, l: 0, boss: !!BUGS[q.t].boss, fly: !!BUGS[q.t].fly, hid: q.hid || BUGS[q.t].hide ? 1 : 0 }; if (q.elder) r.elder = 1; if (q.col) r.col = q.col; if (q.sh) r.sh = 1; rows.push(r); }   // v1.130.0 an Elder: its own row   // v1.126.0 hidden ones: a row of their own
      r.n++; if (q.tier === 2) r.e++; if (q.tier === 3) r.l++;
      if (q.pk && !r.pk) r.pk = q.pk;   // v1.139.0 a pack's rows
      var g = s.routes && s.routes[q.path] ? s.routes[q.path].gate : '';
      if (g) { if (!(g in gn)) { gn[g] = 0; gates.push(g); } gn[g]++; }
    });
    rows.sort(function (a, b) { return a.boss - b.boss; });
    // v1.139.0 a pack (2 groups at one time): its rows sit together, the first with pack 'top', the last 'end'. A pack
    // with only one kind still to come (during the wave) is a plain row.
    var pn = {}; rows.forEach(function (r) { if (r.pk) pn[r.pk] = (pn[r.pk] || 0) + 1; });
    rows.forEach(function (r) { if (r.pk && pn[r.pk] < 2) delete r.pk; });
    var out = []; rows.forEach(function (r) { if (out.indexOf(r) >= 0) return; out.push(r); if (r.pk) rows.forEach(function (o) { if (o !== r && o.pk === r.pk && out.indexOf(o) < 0) out.push(o); }); });
    rows = out; rows.forEach(function (r, i) { if (!r.pk) return; r.pack = rows[i - 1] && rows[i - 1].pk === r.pk ? (rows[i + 1] && rows[i + 1].pk === r.pk ? 'mid' : 'end') : 'top'; });
    gates.sort();
    return { w: live ? s.wave : s.wave + 1, live: live, n: Q.length, rows: rows, gates: gates.length > 1 || (s.swap && gates.length) ? gates.map(function (g) { return { g: g, n: gn[g] }; }) : [] };
  }
  // Route-graph maps (v1.105.0, elites-routes section 4): bug n takes gate n mod G, and each gate sends its bugs to
  // its stores in turn (a crossroads: A->X, B->X, A->Y, B->Y). Counted again each wave.
  // Routes v2 door switch (m.swap): `only` = the wave index; every bug of the wave takes gate (only mod G).
  function turns(routes, only) {
    var gates = [], by = {}, cnt = {}, n = 0;
    routes.forEach(function (r, i) { if (!by[r.gate]) { by[r.gate] = []; cnt[r.gate] = 0; gates.push(r.gate); } by[r.gate].push(i); });
    gates.sort();
    return function () { var g = only != null ? gates[only % gates.length] : gates[n++ % gates.length], L = by[g]; return L[cnt[g]++ % L.length]; };
  }
  // Elites and Leaders (v1.106.0): per 20 non-boss bugs `per20` = [elites, leaders]; slot k of n at index
  // floor((k + 0.5 + jitter) x N / n), jitter in [-0.3, 0.3] seeded by map and wave; Leaders take every (n / leaders)th slot.
  var TIER_HP = { 2: 2, 3: 3 }, TIER_GOLD = { 2: 1.5, 3: 2 }, TIER_CR = { 2: 0.2, 3: 0.4 }, AURA_R = 1.5, AURA = 0.1;
  function tierUp(s, queue, w, per20, plain) {
    var Q = queue.filter(function (q) { return !BUGS[q.t].boss && !q.tier; }), N = Q.length, e = per20[0], l = per20[1];
    var n = Math.min(N, Math.max(plain ? 1 : 0, Math.round(N * (e + l) / 20))); if (!n) return;   // Elite Call: at least 1 a wave
    var seed = (s.map * 977 + w * 131 + (plain ? 7919 : 0)) >>> 0, rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    var nl = Math.min(n, Math.round(n * l / (e + l))), step = nl ? n / nl : 0, used = {}, put = 0;
    for (var k = 0; k < n; k++) {
      var i = Math.max(0, Math.min(N - 1, Math.floor((k + 0.5 + (rnd() * 0.6 - 0.3)) * N / n)));
      while (used[i] && i < N - 1) i++;
      used[i] = 1;
      var lead = nl && put < nl && Math.floor((k + 1) / step) > put;
      if (lead) put++;
      Q[i].tier = lead ? 3 : 2; if (plain) Q[i].plain = 1;
    }
  }
  // How many Elites and Leaders a wave will have (the next-wave list): the same counts as tierUp.
  function tierPlan(mapId, w) {
    var m = MAPS[mapId], T = m.tiers; if (!T || w < T.from) return [0, 0];
    var N = 0, G = m.waves[w - 1] || []; G.forEach(function (g, i) { if (!BUGS[g[0]].boss) { N += g[1]; if (G[i + 1] && BUGS[G[i + 1][0]].boss) N += DATA.RIDE_N * ridesOf(mapId).length; } });   // (v1.149.0 + the trouble bugs riding with a boss)
    var e = T.per20[0], l = T.per20[1], n = Math.round(N * (e + l) / 20), nl = Math.min(n, Math.round(n * l / (e + l)));
    return [n - nl, nl];
  }
  // v1.130.0 Elders (boss-combos ANSWERS 2-4): every stage from the Attic on, and a stage 5 boss map from the Kitchen on.
  function elderOn(mapId) { var W = worldOf(mapId); return W.id >= DATA.ELDER_FROM || (W.id >= DATA.ELDER_BOSS5 && W.stages[4] === mapId); }
  // v1.130.0 boss auras (boss-combos 2b-2d). auraKind: a boss's aura (an Elder's own when it has one). auraR: its radius,
  // half on the Roof while Wet (the Rain + aura combo). auras(): once a step, b.aur = { kind: 1 } for every bug in a ring
  // (bosses too, not the boss itself; one of each kind), the shield refills, War Cry marks. A boss under ground, in a
  // tunnel or dead has no ring. Dig Crew and Stampede act when the boss digs or charges (crew()).
  function auraKind(b) { var B = BUGS[b.t]; return b.elder && B.elderAura || B.aura || null; }
  function auraR(s, b) { var k = auraKind(b); if (!k) return 0; var r = AURAS[k].r; if (b.wetT > 0 && worldOf(s.map).id === 6) { combo(s, 'rainAura'); return r * COMBO.rainAura; } return r; }
  // v1.130.0 a new combo happened (once a run each): an fx event the UI turns into the first-time banner
  // a spark's jump: 1.1, or 1.6 between two Inked bugs (Ink + Lamp)
  function sparkReach(a, b) { return a.inkT > 0 && b.inkT > 0 ? COMBO.inkLamp : COMBO.sparkReach; }
  function inkJump(s, b) { combo(s, 'inkLamp'); mark(s, b, '1.6'); }
  function combo(s, id) { if (!s.fx) return; var c = s.cmb || (s.cmb = {}); if (c[id]) return; c[id] = 1; s.fx.push({ k: 'combo', id: id, t: 0.05 }); }
  function auraOk(k, o) { var A = AURAS[k]; return !(A.ground && flies(o)) && !(A.fly && !flies(o)); }
  function auras(s, dt) {
    var src = s.bugs.filter(function (b) { return b.hp > 0 && !gone(b) && auraKind(b); });
    s.bugs.forEach(function (o) {
      if (o.shCd > 0) o.shCd -= dt;
      var au = null;
      if (!gone(o) && o.hp > 0) for (var i = 0; i < src.length; i++) {
        var S = src[i], k = auraKind(S); if (S === o || !auraOk(k, o) || dist(S.pos, o.pos) > auraR(s, S)) continue;
        au = au || {}; if (!au[k]) au[k] = S.elder ? 2 : 1;
      }
      o.aur = au;
      if (!au) return;
      if (au.shield && !o.sh && (au.shield === 2 ? !(o.shCd > 0) : !o.shGot)) { o.sh = 1; o.shGot = 1; }   // easy: once only; Elder: back after 3 s
      if (au.war) o.war = 1;
    });
    if (src.length && !s.auraSeen) s.auraSeen = 1;
  }
  function crew(s, S, k) { var r = auraR(s, S); return s.bugs.filter(function (o) { return o !== S && o.hp > 0 && !gone(o) && auraOk(k, o) && dist(o.pos, S.pos) <= r; }); }
  function feast(s, d) {
    s.bugs.forEach(function (K) {
      if (K.hp <= 0 || gone(K) || K.inkT > 0 || auraKind(K) !== 'feast' || (K.feastCd || 0) > s.time + 1e-9 || dist(K.pos, d.pos) > auraR(s, K)) return;
      K.hp = Math.min(K.max, K.hp + K.max * AURAS.feast.x); K.feastCd = s.time + (K.elder ? AURAS.feast.elderCd : AURAS.feast.cd);
      s.fx.push({ k: 'feast', x: K.pos[0], y: K.pos[1], t: 0.5 });
    });
  }
  // a hit on the Spider Mother: 30% of it goes to the nearest bug in her ring (Silk Link); returns the part she keeps
  function silk(s, bug, dmg) {
    if (auraKind(bug) !== 'silk') return dmg;
    var r = auraR(s, bug), o = null, od = 1e9;
    s.bugs.forEach(function (c) { if (c !== bug && c.hp > 0 && !gone(c)) { var dd = dist(c.pos, bug.pos); if (dd <= r && dd < od) { od = dd; o = c; } } });
    if (!o) return dmg;
    var part = dmg * AURAS.silk.x; dot(o, part, s.curT); s.fx.push({ k: 'silk', x: bug.pos[0], y: bug.pos[1], tx: o.pos[0], ty: o.pos[1], t: 0.3 });
    return dmg - part;
  }
  function addBug(s, type, d, scale, path, tier, hid) {
    var b = BUGS[type], hp = Math.round(b.hp * scale * (TIER_HP[tier] || 1) * 10) / 10;
    var bug = { id: s.nextId++, t: type, hp: hp, max: hp, d: d, path: path, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: scale, stunT: 0, brT: 0 };
    if (hid) bug.hid = 1;
    if (b.hop) bug.hopT = b.hop;
    if (b.leaf) bug.leaf = b.leaf;
    if (b.dig) { bug.digT = b.dig; bug.under = 0; }
    if (b.charge) bug.chargeCd = b.charge;
    if (b.call) { bug.callCd = b.call; bug.called = 0; }
    if (tier && !b.boss) bug.tier = tier;
    bug.pos = posAt(s.paths[path], Math.max(0, d));
    s.bugs.push(bug); return bug;
  }

  // The Attic's dark: a square is lit inside any Lamp's range (and, with Lit Glass, 1.0 round a Mirror).
  function litAt(s, p) {
    if (s.lampsNow) { for (var j = 0; j < s.lampsNow.length; j++) if (dist(p, s.lampsNow[j][0]) <= s.lampsNow[j][1]) return true; return false; }
    for (var i = 0; i < s.towers.length; i++) {
      var t = s.towers[i];
      if (t.k === 'lamp' && dist(p, towerPos(t)) <= lightR(t)) return true;
      if (t.k === 'mirror' && s.mods && s.mods.mirLit && dist(p, towerPos(t)) <= s.mods.mirLit) return true;
    }
    return false;
  }
  // Warm Glow (v1.102.3): a level 3 Lamp on side b, not webbed, makes every other tower whose square is in its light
  // fire faster (the highest glow, never added up). The lights are worked out once a step (s.glowsNow) or here.
  function glows(s) {
    var out = [];
    s.towers.forEach(function (L) { if (L.k === 'lamp' && lv(L) >= 2 && L.fork === 'b' && !(L.webT > 0)) { var ls = stats(L); out.push([towerPos(L), ls.range * (ls.lightX || 1), ls.glow, L]); } });
    return out;
  }
  function glowAt(s, t) {
    var G = s.running && s.glowsNow ? s.glowsNow : glows(s), best = 0, p = towerPos(t);
    for (var i = 0; i < G.length; i++) if (G[i][3] !== t && G[i][2] > best && dist(p, G[i][0]) <= G[i][1]) best = G[i][2];
    return best;
  }
  // v1.144.0 a Lamp's light (what it shows and lights): its range, half for a Storm Lamp
  function lightR(t) { var st = stats(t); return st.range * (st.lightX || 1); }
  function lit(s, t) { return !s.dark || t.k === 'lamp' || litAt(s, towerPos(t)); }
  // A tower's stats in this run: in the dark, outside Lamp light, 30% less range and no sight of hidden bugs.
  function runStats(s, t) {
    var st = stats(t), m0 = s.mods || {};
    if (WATER_T[t.k] && onWaterSq(s, t)) {   // v1.124.0 on water: Sprinkler push +0.3 (the 3-push cap holds), Barrel splash +0.3, Rod +1 jump
      st.onWater = 1;
      if (t.k === 'sprinkler' && st.push) st.push = Math.round((st.push + WATER_BONUS.push) * 100) / 100;
      if (t.k === 'barrel') st.splash = Math.round((st.splash + WATER_BONUS.splash) * 100) / 100;
      if (t.k === 'rod') st.jumps += WATER_BONUS.jumps;
    }
    if (t.k === 'sniper') { if (m0.snFast) st.rate = Math.round((st.rate - m0.snFast) * 100) / 100; if (m0.snSee) st.see = 1; if (st.line && m0.snLine) st.line = Math.round((st.line + m0.snLine) * 100) / 100; }
    // v1.126.0 the Attic's dark is merged into hidden bugs (hidden-lamp section 2): no range cut in the dark any more.
    // A Magnifier base: the tower sees hidden bugs in its range.
    var bz = t.q == null ? baseAt(s, t.c, t.r) : null; if (bz && BASES[bz.k].see) { st.see = 1; st.mag = 1; }
    if (t.sq === 'top' && (t.k === 'pepper' || t.k === 'torch')) { st.rate = Math.round(st.rate * ENVX.topX * 1000) / 1000; st.onSq = 'top'; }   // v1.127.0 a stove top: 25% more often
    if (t.sq === 'shelf') { st.range = Math.round((st.range + ENVX.shelfR * placeX(m0)) * 100) / 100; st.onSq = 'shelf'; }                               // a high shelf: +0.5 range
    if (t.sq === 'vent' && t.k === 'fan') { if (st.push) st.push = Math.round((st.push + ENVX.ventPush * placeX(m0)) * 100) / 100; if (st.bellows) st.bellows = Math.round((st.bellows + ENVX.ventBel * placeX(m0)) * 100) / 100; st.onSq = 'vent'; }   // a wind vent
    if (bz && bz.k === 'cork' && st.range && st.range < 50) { st.range = Math.round((st.range + BASES.cork.range) * 100) / 100; st.cork = 1; }   // v1.128.0 a Cork Coaster
    var lx = st.range && st.range < 50 ? lensAt(s, t) : 0; if (lx) { st.range = Math.round((st.range + lx) * 100) / 100; st.lens = lx; }   // v1.133.0 near a Lens Mirror
    var hx = bz && bz.k === 'heat' ? BASES.heat.fast : 0; if (hx) st.heat = 1;                                                              // a Heat Pad: adds to a Warm Glow
    if (t.k === 'pin' && (m0.pinPack || m0.pinLone)) {   // v1.144.0 Pin Pack (a Pin near) / Lone Pin (no tower near)
      var tp0 = towerPos(t), nearPin = false, nearAny = false;
      s.towers.forEach(function (o) { if (o === t) return; var dd = dist(towerPos(o), tp0); if (o.k === 'pin' && dd <= 1.2) nearPin = true; if (dd <= 1.5) nearAny = true; });
      if (m0.pinPack && nearPin && st.rate) { st.rate = Math.round(st.rate * (1 - m0.pinPack) * 1000) / 1000; st.pack = 1; }
      if (m0.pinLone && !nearAny) { st.dmg *= 1 + m0.pinLone; st.lone = 1; }   // v1.155.0 a share of the hit
    }
    if (m0.lampBeacon && t.k !== 'lamp' && st.range && st.range < 50) for (var bi = 0; bi < s.towers.length; bi++) { var BL = s.towers[bi]; if (BL.k === 'lamp' && lv(BL) >= 2 && BL.fork === 'a' && !(BL.webT > 0) && dist(towerPos(BL), towerPos(t)) <= lightR(BL)) { st.range = Math.round((st.range + m0.lampBeacon) * 100) / 100; st.beacon = 1; break; } }   // v1.144.0 Beacon
    if (lx && m0.mirLensEye) st.see = 1;   // v1.144.0 Clear Lens
    var g = glowAt(s, t); if ((g || hx) && st.rate) { st.rate = st.rate / (1 + g + hx); if (g) st.warm = g; }   // in a Warm Glow: fires faster
    if (t.k === 'torch') {                                         // a Bellows (Fan fork B) near: hotter, longer flame
      for (var i = 0; i < s.towers.length; i++) {
        var F = s.towers[i]; if (F.k !== 'fan' || lv(F) < 2 || F.fork !== 'b' || F.webT > 0) continue;
        var fs = stats(F), fbr = fs.bellows + (F.sq === 'vent' ? ENVX.ventBel * placeX(m0) : 0); if (dist(towerPos(F), towerPos(t)) > fbr) continue;
        st.dmg = Math.round(st.dmg * ((s.mods && s.mods.fanBel) || fs.bellowsX) * 100) / 100; st.range = Math.round((st.range + fs.bellowsR) * 100) / 100; st.bel = 1;
        if (m0.fanForge && st.rate) st.rate = Math.round(st.rate * (1 - m0.fanForge) * 1000) / 1000;   // v1.144.0 Forge
        break;
      }
    }
    var sk = stinkAt(s, t); if (sk && st.range && st.range < 50) { st.range = Math.round(st.range * (1 - sk.cut) * 100) / 100; st.stunk = sk.cut; }   // v1.149.0 in a Stink cloud (the Sniper's whole map stays)
    return st;
  }
  // A hidden bug is seen by a tower that sees (Lamp, a level 3 Pin), or inside any Lamp's light.
  // v1.126.0 hidden now: a hidden tag, a Shade, or a ground bug (not a boss) in tall grass.
  // v1.149.0 the Stink cloud a tower stands in (clouds never add up: the first), or null
  function stinkAt(s, t) { if (!s.stinks || !s.stinks.length) return null; var p = towerPos(t); for (var i = 0; i < s.stinks.length; i++) if (dist(p, [s.stinks[i].x, s.stinks[i].y]) <= s.stinks[i].r) return s.stinks[i]; return null; }
  function inGrass(s, b) { return !!(s.grass && s.grass[Math.floor(b.pos[0]) + ',' + Math.floor(b.pos[1])]) && !BUGS[b.t].boss && !flies(b); }
  function hiddenNow(s, b) { return !!(b.hid || BUGS[b.t].hide || inGrass(s, b) || (b.aur && b.aur.dust)); }   // v1.130.0 + an Elder Moth Mother's Dust
  // A hidden bug is seen by a tower that sees (Big Needle, Sharp Eye Quick Pins, Rod Sight, Night Scope, a Magnifier),
  // inside any Lamp's light, within MIRROR_SEE of a Mirror that sits in a Lamp's light, or (the Roof) while Wet.
  var MIRROR_SEE = 1.0;
  function seen(s, bug, see) {
    if (see || !hiddenNow(s, bug)) return true;
    if (bug.spotT > 0) return true;   // v1.144.0 Spotter: a hidden bug a tower saw stays seen 1 s
    if (s.flashes && s.flashes.length) for (var fi = 0; fi < s.flashes.length; fi++) if (dist(bug.pos, s.flashes[fi].p) <= s.flashes[fi].r) return true;   // v1.144.0 a Lamp Flash
    if (bug.burnT > 0) { combo(s, 'burnGlow'); mark(s, bug, 'seen'); return true; }   // v1.130.0 Burn glows: a burning bug is seen
    if (bug.wetT > 0 && worldOf(s.map).id === 6) return true;   // Roof rain shows a Wet hidden bug
    for (var i = 0; i < s.towers.length; i++) {
      var t = s.towers[i]; if (t.k !== 'lamp') continue;
      if (dist(bug.pos, towerPos(t)) <= lightR(t) + ((s.mods && s.mods.lampSee) || 0)) return true;
    }
    for (var ci = 0; ci < s.towers.length; ci++) { var Cn = s.towers[ci]; if (Cn.k === 'candle' && s.mods && s.mods.canLight && dist(bug.pos, towerPos(Cn)) <= s.mods.canLight) return true; }   // v1.128.0 Night Light
    for (var j = 0; j < s.towers.length; j++) {
      var M = s.towers[j]; if (M.k !== 'mirror' || dist(bug.pos, towerPos(M)) > MIRROR_SEE) continue;
      var mp = towerPos(M); for (var k = 0; k < s.towers.length; k++) { var L = s.towers[k]; if (L.k === 'lamp' && dist(mp, towerPos(L)) <= lightR(L)) return true; }
    }
    return false;
  }
  // A tree box's slow (Sticky Ink, Dent): it never weakens a stronger slow already on the bug.
  function slowBy(b, f, t) { if (b.slowT > 0 && b.slowF > f) return; b.slowF = f; b.slowT = Math.max(b.slowT, t); }
  // A hit mark ('x2', 'x1.5', 'x\u00bd', '+1') over a bug: once a bug every 0.5 s, 8 on the board at most.
  var MARK_GAP = 0.5, MARK_MAX = 8;
  // v1.158.1 wet: the factor is a spark or bolt on a Wet bug (the board draws it blue, a small pop)
  function mark(s, bug, v, wet) {
    if (bug.markT > 0 || !s.fx) return;   // (no fx list: a Library scene)
    var n = 0; for (var i = 0; i < s.fx.length; i++) if (s.fx[i].k === 'mult') n++;
    if (n >= MARK_MAX) return;
    bug.markT = MARK_GAP; var f = { k: 'mult', x: bug.pos[0], y: bug.pos[1], v: v, t: 0.6 }; if (wet) f.wet = 1; s.fx.push(f);
  }
  function flies(b) { var B = BUGS[b.t]; return !!B.fly && !(B.landWet && b.wetT > 0) && !(b.netT > 0) && !(b.landT > 0); }   // v1.106.0: a Wet Crane Fly walks; v1.123.0: so does a netted flyer
  // v1.124.0 a Sprinkler spray slot not used on a ground bug wets a flyer: a Wet small flyer drops and walks LAND_T s,
  // once a bug every LAND_GAP s. Bosses never fall (and are not picked).
  var LAND_T = 1, LAND_GAP = 4;
  // v1.147.1 (counters) the hold cap: no bug is held (stunned) more than HOLD_MAX s in any HOLD_WIN s. Past it, a stun
  // does nothing until older held time drops out of the window (4 Super Glues and no damage tower held a Grub forever).
  // b.hw: held seconds in HOLD_SLOT slots (a ring, slot b.hk now). b.noCap: no cap (tests that pin a bug).
  var HOLD_MAX = 5, HOLD_WIN = 10, HOLD_SLOT = 0.25, HOLD_N = HOLD_WIN / HOLD_SLOT;
  function holdCap(s, b, dt) {
    if (!(b.stunT > 0) || b.noCap) return;
    var k = Math.floor(s.time / HOLD_SLOT + 1e-9), i, sum = 0;
    if (!b.hw || k - b.hk >= HOLD_N) { b.hw = []; for (i = 0; i < HOLD_N; i++) b.hw.push(0); b.hk = k; }
    while (b.hk < k) { b.hk++; b.hw[b.hk % HOLD_N] = 0; }
    for (i = 0; i < HOLD_N; i++) sum += b.hw[i];
    if (sum + dt > HOLD_MAX + 1e-9) { b.stunT = 0; if (!b.freed) { b.freed = 1; mark(s, b, 'free'); } return; }
    b.hw[k % HOLD_N] += dt;
  }
  function landFlyers(s, cands, n) {
    if (n <= 0) return [];
    var fl = cands.filter(function (b) { return flies(b) && !BUGS[b.t].boss && !(b.landCd > 0); }).slice(0, n);
    fl.forEach(function (b) { wetBug(b, STATUS.sprWet); b.landT = LAND_T; b.landCd = LAND_GAP; s.fx.push({ k: 'land', x: b.pos[0], y: b.pos[1], t: 0.4 }); });
    return fl;
  }
  // v1.149.0 trouble bugs: stopping a tower (F1-F3). stopRoom: how many more may stop now (a third of your towers, 1 at
  // least, minus the stopped ones). canStop: not stopped, not in its grace. stopTower: stops it T s; false when it may not.
  function nStopped(s) { var n = 0; for (var i = 0; i < s.towers.length; i++) if (s.towers[i].webT > 0) n++; return n; }
  function stopCap(s) { return Math.max(1, Math.floor(s.towers.length * STOP_CAP + 1e-9)); }
  function canStop(s, t) { return !(t.webT > 0) && !(t.graceT > 0) && s.towers.indexOf(t) >= 0; }
  function stopTower(s, t, T, k, b) {
    if (!canStop(s, t) || nStopped(s) >= stopCap(s)) return false;
    t.webT = T; t.stopT = T; t.stopK = k; t.stopBy = b ? b.t : null; return true;
  }
  // an Elite's or Leader's trouble number (DATA.ELITE_DIS), else the bug's own
  function disNum(b, k) { return b.tier && DATA.ELITE_DIS && DATA.ELITE_DIS[k] != null ? DATA.ELITE_DIS[k] : BUGS[b.t][k]; }
  function wetBug(b, t) { if (BUGS[b.t].noWet || b.col === 'b') return; b.wetT = Math.max(b.wetT || 0, t); b.oilT = 0; }   // Wet washes oil off (combo-balance: a blue bug is never Wet)
  function hit(s, bug, dmg, kind, lvl, small, pierce, fork) {
    if (dmg <= 0 || bug.hp <= 0) return 0;
    var B = BUGS[bug.t], m = s.mods || {}, shell = (B.shell || bug.curlT > 0) && !bug.cracked;   // a curled Pill Bug has a shell   // v1.144.0 Crack: gone for good
    var by = s.curT;
    if (shell && m.glueMelt && bug.acidT > 0 && bug.acidBy && bug.acidBy.k === 'glue' && bug.acidBy.fork === 'a' && lv(bug.acidBy) >= 2) shell = false;   // v1.144.0 Melt: no shell while Acid Glue burns it
    if (gone(bug) && !(kind === 'snipe' && m.snUnder && bug.tun && !(bug.under > 0))) return 0;   // a digging Mole Cricket, a bug in a tunnel (v1.144.0 Long Shot: a Sniper hits under bridges and in tunnels)
    if (bug.sh) { bug.sh = 0; bug.shCd = AURAS.shield.back; s.fx.push({ k: 'shield', x: bug.pos[0], y: bug.pos[1], t: 0.35 }); return 0; }   // v1.130.0 Shield Wall
    if (bug.leaf > 0) { bug.leaf--; s.fx.push({ k: 'leaf', x: bug.pos[0], y: bug.pos[1], t: 0.35, left: bug.leaf }); return 0; }
    if (kind === 'point') {
      // v1.155.0 (design bug-path-2/anti-air): a Pin hits flyers for PIN_AIR (2/3), not Big Needle (it keeps its x1.5);
      // the tree's point boxes are a share of the hit (they were flat adds, so they grew a 1-hit needle most).
      if (by && by.k === 'pin' && flies(bug) && !(by.lvl >= 2 && by.fork === 'a')) dmg *= PIN_AIR;
      if (m.lampStatic && bug.staticT > 0 && by && (by.k === 'pin' || by.k === 'tack')) dmg *= 1 + m.lampStatic;   // v1.144.0 Static
      if (m.pinAir && flies(bug) && !small) dmg *= 1 + m.pinAir;   // Sky Pin
      if (m.gluePin && bug.slowT > 0 && !small) dmg *= 1 + m.gluePin;   // Pinned
      if (shell && pierce) dmg *= pierce;
      if (shell && !pierce) {
        if (!(m.tackShell && small)) { s.fx.push({ k: 'clink', x: bug.pos[0], y: bug.pos[1], t: 0.3 }); return 0; }   // v1.102.3: no Pin hurts a shell
        dmg = m.tackShell;
      }
    }
    if (kind === 'crush' && m.stampBoss && B.boss) dmg = Math.round(dmg * (1 + m.stampBoss));
    if (kind === 'crush' && m.stampSwat && flies(bug)) dmg *= m.stampSwat;   // v1.144.0 Swatter: half on flyers
    if (kind === 'crush' && m.stampCrack && shell && by && by.k === 'stamp' && lv(by) >= 2 && by.fork === 'b') bug.cracked = 1;   // v1.144.0 Crack (Big Boot)
    if (bug.brT > 0 && shell) dmg *= 1 + m.inkBrittle;
    // v1.104.0 the hit table + combos (data/effects.js): one factor, one mark
    var x = 1;
    if (B.big) x *= kind === 'spark' ? (flies(bug) ? 1 : LAMP_BIG) : BIG_X[kind] || 1;   // the Lamp is support: half on big bugs (Mirror bounces too); v1.147.1 full on big flyers
    var wx = (kind === 'spark' || kind === 'bolt') && bug.wetT > 0;   // v1.158.1 the mark says it was the rain
    if (wx) x *= COMBO.wetSpark;
    if (bug.col && TINTX(bug.col, kind) < 1 && !(kind === 'fire' && m.torWhite)) x *= TINTX(bug.col, kind);   // combo-balance: a red bug x0.25 from fire (White Heat: full), a yellow one from lightning
    if (kind === 'bolt' && m.rodDry && !(bug.wetT > 0)) x *= m.rodDry;   // combo-balance Dry Bolt
    if (kind === 'fire') x *= bug.wetT > 0 && !m.torRain ? COMBO.wetFire : bug.oilT > 0 ? m.torHot || COMBO.oilFire : 1;
    if (kind === 'fire' && s.ring && s.ring[Math.floor(bug.pos[0]) + ',' + Math.floor(bug.pos[1])]) x *= ENVX.ringFire;   // v1.127.0 fire on a stove ring
    if (kind === 'crush' && shell && bug.inkT > 0) x *= COMBO.inkStamp;
    if (kind === 'point' && bug.chew) { x *= COMBO.sugarTack; combo(s, 'sugarTack'); }   // v1.130.0 Sugar + Tack: a chewing bug
    if (bug.snMarkT > 0) x *= 1 + bug.snMarkX;   // v1.124.0 a Sniper Marker: +25% from every tower
    if (B.boss && bug.glueT > 0) x *= 1 + GLUE_MARK;   // v1.139.0 Glue Mark: a glued boss takes +GLUE_MARK from every hit (v1.155.0 +55%, was +75%)
    if (kind === 'point' && m.pinLast && by && by.k === 'pin' && s.paths[bug.path] && s.paths[bug.path].len - bug.d <= m.pinLast) x *= 2;   // v1.144.0 Last Guard
    if (x !== 1) { dmg *= x; mark(s, bug, x, wx && x >= COMBO.wetSpark); }
    if (bug.wellT > 0) { var wl = Math.min(WELL_MAX, dmg * WELL); dmg += wl; mark(s, bug, '+' + Math.round(wl * 100) / 100); }   // v1.133.0 Ink Well (anti-air build: +100% of the hit, at most +4; was +2): an Inked bug takes more from each hit (ticks skip hit(), so no burn grows)
    dmg = silk(s, bug, dmg);   // v1.130.0 Silk Link
    bug.hp -= dmg;
    if (B.click && bug.hp > 0 && dmg > 0 && by && !(bug.clickCd > 0) && s.fx && stopTower(s, by, disNum(bug, 'clickT'), 'click', bug)) { bug.clickCd = B.click; var cq = towerPos(by); s.fx.push({ k: 'click', x: bug.pos[0], y: bug.pos[1], tx: cq[0], ty: cq[1], tn: TOWERS[by.k].name, st: by.webT, t: 0.4 }); }   // v1.149.0 a Click Beetle jams the tower whose hit did not kill it
    if (bug.hp <= 0 && !bug.killer && s.curT) bug.killer = s.curT;   // v1.128.0 for a Coin Dish: the tower whose hit killed it
    if (B.curl && !bug.curled && bug.hp > 0 && bug.hp <= bug.max / 2) { bug.curled = 1; bug.curlT = B.curl; s.fx.push({ k: 'curl', x: bug.pos[0], y: bug.pos[1], t: 0.3 }); }   // Pill Bug
    if (B.dash && dmg > 0 && bug.hp > 0 && !(bug.dashT > 0) && !(m.glueSlick && bug.glueT > 0)) {   /* (v1.144.0 Slick: a glued bug does not dash) */ var d0 = bug.pos; bug.d += B.dash; bug.dashT = B.dashCd; s.fx.push({ k: 'dash', x: d0[0], y: d0[1], t: 0.25 }); }   // Horsefly
    return dmg;
  }

  // Fire timing. The game steps 0.05 s, so a gap must not end a step late: a cooldown a hair over 0 counts as done,
  // and a tower that came due this step keeps the part of the step it overran (a 0.32 s Warm Glow gap fires every
  // 0.32 s on average, not every 0.35). A tower that sat idle (cd far below 0) starts its gap fresh from the shot.
  var CD_EPS = 1e-9;
  // v1.145.1 thrown shots: tiles a second by kind, FLY_T s at most (the Ink Pot's 2-square throw takes 0.25 s; a pebble
  // 0.16 s at most, as it was drawn).
  var FLY_SP = { blast: 8, point: 14, sling: 16, cloud: 10 }, FLY_T = 0.25;
  function bugById(s, id) { for (var i = 0; i < s.bugs.length; i++) if (s.bugs[i].id === id && s.bugs[i].hp > 0) return s.bugs[i]; return null; }
  function rearm(t, rate, dt) { t.cd = rate + (t.cd > -dt ? Math.min(t.cd, 0) : 0); }

  // v1.124.0 the Sniper's targets, its pick first: live bugs it sees anywhere (v1.145.1: flyers too), by its target mode (First = the
  // same order as other towers). The UI draws its aim line at [0] between shots.
  function snipeList(s, t, st) {
    st = st || runStats(s, t);
    var L = s.bugs.filter(function (b) { return b.hp > 0 && b.d >= 0 && !(b.under > 0) && (!b.tun || (s.mods && s.mods.snUnder)) && seen(s, b, st.see); });
    if (s.routes) L.sort(function (a, b) { return (s.paths[a.path].len - a.d) - (s.paths[b.path].len - b.d); }); else L.sort(function (a, b) { return b.d - a.d; });
    if (t.aim === 's') L.sort(function (a, b) { return b.hp - a.hp; }); else if (t.aim === 'l') L.sort(function (a, b) { return (b.tier || 0) - (a.tier || 0); });
    return L;
  }
  // v1.128.0 helpers. A shot from a to b is lit when its line passes within a Candle's flame (not the shooter's own).
  var CUBE_GAP = 0.4;
  function segDist(p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, u = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return dist(p, [a[0] + u * dx, a[1] + u * dy]); }
  // v1.132.2 damage over time (acid, a burn, a pepper cloud, a Sour Cube, a Silk Link share): a kill is `by`'s (a Coin Dish pays)
  function dot(b, dmg, by) { if (b.col && TINTX(b.col, 'fire') < 1) dmg *= TINTX(b.col, 'fire'); b.hp -= dmg; if (b.hp <= 0 && !b.killer && by) b.killer = by; }
  function candleOn(s, t, a, b) { if (!s.candles || !s.candles.length) return null; for (var i = 0; i < s.candles.length; i++) if (s.candles[i][3] !== t && segDist(s.candles[i][0], a, b) <= s.candles[i][1]) return s.candles[i][2]; return null; }
  // A Candle burn: burn a second for burnT s (bosses half); a new one resets it, never adds; Wet halves it as it burns.
  function burnIt(s, b, cs) {
    b.burnF = Math.max(b.burnC ? b.burnF || 0 : 0, cs.burn * (BUGS[b.t].boss ? 0.5 : 1)); b.burnT = Math.max(b.burnT || 0, cs.burnT); b.burnC = 1; b.burnBy = cs.by || null;   // v1.132.2 the Candle gets the kill
    if (cs.wax) slowBy(b, cs.wax * (BUGS[b.t].boss ? 0.5 : 1), cs.burnT + ((s.mods && s.mods.canCold) || 0));   // v1.144.0 Cold Wax: +2 s
    s.fx.push({ k: 'catch', x: b.pos[0], y: b.pos[1], t: 0.3 });
  }
  // The Honey Pot (one a map) pays `pay` at each wave held until it has paid `hold`.
  function honeyPay(s) {
    var n = 0;
    s.towers.forEach(function (t) { if (t.k !== 'honey') return; var st = stats(t), v = Math.max(0, Math.min(st.pay, st.hold - (t.paid || 0))); t.paid = (t.paid || 0) + v; n += v; if (s.mods && s.mods.honJelly && v > 0 && t.paid >= st.hold) { t.jelly = 1; s.lives += s.mods.honJelly; s.fx.push({ k: 'jelly', x: t.c + 0.5, y: t.r + 0.5, t: 0.8 }); } /* v1.144.0 Royal Jelly */ if (v) s.fx.push({ k: 'honey', x: t.c + 0.5, y: t.r + 0.5, v: v, t: 0.8 }); if (v && t.paid >= st.hold && t.outAt !== st.hold) { t.outAt = st.hold; s.fx.push({ k: 'honeyOut', x: t.c + 0.5, y: t.r + 0.5, t: 0.8 }); } });   // v1.159.0 paid out: the board asks once a level
    return n;
  }
  // ---- v1.144.0 trees v2 (design bug-path-2/trees-v2): helpers for the new rows' rules.
  // Sun Glass: a Mirror with no Lamp within SUN_NEAR sparks on its own every mirSun s (1 hit, 2 jumps)
  function sunGlass(s, t, dt) {
    if (t.webT > 0) return; t.sunT = (t.sunT || 0) + dt; if (t.sunT < s.mods.mirSun - CD_EPS) return;
    var mp = towerPos(t); if (s.towers.some(function (L) { return L.k === 'lamp' && dist(towerPos(L), mp) <= SUN_NEAR; })) { t.sunT = s.mods.mirSun; return; }
    var ms = stats(t), first = null, fd = ms.range; s.bugs.forEach(function (b) { if (b.hp > 0 && !gone(b) && b.d >= 0 && seen(s, b, 0)) { var dd = dist(b.pos, mp); if (dd <= fd) { fd = dd; first = b; } } });
    if (!first) return; t.sunT = 0; s.curT = t;
    var hl = [first], last = first, pts = [mp, first.pos.slice()]; hit(s, first, 1, 'spark');
    for (var j = 0; j < 2; j++) { var nx = null, nd = 1e9; s.bugs.forEach(function (b) { if (b.hp > 0 && !gone(b) && hl.indexOf(b) < 0 && seen(s, b, 0)) { var dd = dist(b.pos, last.pos); if (dd <= sparkReach(last, b) && dd < nd) { nd = dd; nx = b; } } }); if (!nx) break; hit(s, nx, 1, 'spark'); hl.push(nx); pts.push(nx.pos.slice()); last = nx; }
    s.curT = null; s.fx.push({ k: 'spark', pts: pts, t: 0.2 });
  }
  // Bee Guard: a Honey Pot's bees sting 1 a second on the nearest bug within 1.2
  function beeGuard(s, t, dt) {
    if (t.webT > 0) return; t.beeT = (t.beeT || 0) + dt; if (t.beeT < 1 - CD_EPS) return;
    var hp = towerPos(t), tg = null, td = 1.2; s.bugs.forEach(function (b) { if (b.hp > 0 && !gone(b) && b.d >= 0) { var dd = dist(b.pos, hp); if (dd <= td) { td = dd; tg = b; } } });
    if (!tg) return; t.beeT = 0; s.curT = t; hit(s, tg, s.mods.honGuard, 'sting'); s.curT = null; s.fx.push({ k: 'sting', x: tg.pos[0], y: tg.pos[1], fx: hp[0], fy: hp[1], t: 0.25 });
  }
  // Spit: while a Flytrap digests, 2 hit a second (1 every 0.5 s) at the first bug in reach
  function spit(s, t, dt) {
    t.spitT = (t.spitT || 0) + dt; if (t.spitT < 0.5 - CD_EPS) return;
    var st = runStats(s, t), tp = towerPos(t), tg = s.bugs.filter(function (b) { return b.hp > 0 && b.d >= 0 && !gone(b) && !flies(b) && dist(b.pos, tp) <= st.range && seen(s, b, st.see); }).sort(function (a, b) { return b.d - a.d; })[0];
    if (!tg) return; t.spitT = 0; s.curT = t; hit(s, tg, s.mods.ftSpit / 2, 'chomp'); s.curT = null; s.fx.push({ k: 'pebble', x: tg.pos[0], y: tg.pos[1], fx: tp[0], fy: tp[1], t: 0.2 });
  }
  // Oil Can: at each wave start, each Torch pours oil on the road square in its range nearest to it (dries at wave end)
  function oilCan(s) {
    s.canOil = s.canOil || [];
    s.towers.forEach(function (t) {
      if (t.k !== 'torch') return; var tp = towerPos(t), r = stats(t).range, best = null, bd = 1e9;
      Object.keys(s.pathTiles).forEach(function (q) { if (s.oil[q] || (s.water && s.water[q])) return; var a = q.split(','), dd = dist([+a[0] + 0.5, +a[1] + 0.5], tp); if (dd <= r && dd < bd) { bd = dd; best = q; } });
      if (best) { s.oil[best] = 1; s.canOil.push(best); }
    });
  }
  var SAVER_MAX = 15, BOSS_SLOW_T = 5, WIND_AT = 5, STAMP_REST = 3, SPLINTER_R = 0.4, SPLINTER_T = 8, POOL_R = 0.6, FLASH_T = 2, SUN_NEAR = 2.5;
  // Second Wind: the first time lives drop below WIND_AT, + its lives (once a run)
  function secondWind(s) { var m = s.mods || {}; if (m.cWind && !s.windUsed && s.lives > 0 && s.lives < WIND_AT) { s.windUsed = 1; s.lives += m.cWind; s.fx.push({ k: 'wind2', t: 0.8 }); } }
  // Short-lived road zones: pools (slow + Wet: Puddle, Rain Pool; Crumble: slow only), ink and oil on the road
  // (Ink Trail, Fire Trail), splinters (Splinter), Lamp Flashes, Aftershocks. All end with the wave.
  function addPool(s, x, y, r, t, slow, wet) { s.pools = s.pools || []; s.pools.push({ x: x, y: y, r: r, t: t, life: t, slow: slow, wet: wet ? 1 : 0 }); }
  function tick2(s, dt) {
    ['pools', 'flashes', 'splinters'].forEach(function (k) { var A = s[k]; if (A) for (var i = A.length - 1; i >= 0; i--) if ((A[i].t -= dt) <= 0) A.splice(i, 1); });   // flashes: { p, r, t }
    ['tmpInk', 'tmpOil'].forEach(function (k) { var O = s[k]; if (!O) return; for (var q in O) if ((O[q] -= dt) <= 0) delete O[q]; });
    if (s.after && s.after.length) for (var af = s.after.length - 1; af >= 0; af--) {   // Aftershock: the Quake's spot again 1 s later
      var A0 = s.after[af]; if ((A0.t -= dt) > CD_EPS) continue; s.after.splice(af, 1); var keep = s.curT; s.curT = s.towers.indexOf(A0.by) >= 0 ? A0.by : null;
      s.bugs.forEach(function (o) { if (o.hp > 0 && !gone(o) && !flies(o) && dist(o.pos, A0.p) <= A0.r) hit(s, o, A0.dmg, 'crush'); });
      s.fx.push({ k: 'crush', x: A0.p[0], y: A0.p[1], r: A0.r, t: 0.3, fx: A0.p[0], fy: A0.p[1], after: 1 }); s.curT = keep;
    }
  }
  // per bug, each step (in the move loop): timers, zones it stands in; returns the speed factor
  function bugTick2(s, b, B, dt, sq) {
    var f = 1, m = s.mods || {};
    if (b.spotT > 0) b.spotT -= dt; if (b.staticT > 0) b.staticT -= dt;
    if (s.pools && s.pools.length && !flies(b) && !gone(b)) for (var i = 0; i < s.pools.length; i++) { var P = s.pools[i]; if (dist(b.pos, [P.x, P.y]) <= P.r) { f *= 1 - P.slow * (B.boss ? 0.5 : 1); if (P.wet) wetBug(b, 1); break; } }
    if (!flies(b) && !gone(b)) {
      if (s.tmpInk && s.tmpInk[sq] > 0) b.inkT = Math.max(b.inkT || 0, STATUS.ink);
      if (s.tmpOil && s.tmpOil[sq] > 0) b.oilT = Math.max(b.oilT || 0, STATUS.oil + (m.torOil || 0));
      if (b.dripOil > 0 && b.oilT > 0) { s.tmpOil = s.tmpOil || {}; if (!s.oil[sq] && s.pathTiles[sq]) s.tmpOil[sq] = Math.max(s.tmpOil[sq] || 0, m.torTrail); }   // Fire Trail
      if (b.dripOil > 0) b.dripOil -= dt;
      if (s.splinters && s.splinters.length) for (var j = s.splinters.length - 1; j >= 0; j--) { var Z = s.splinters[j]; if (dist(b.pos, [Z.x, Z.y]) <= SPLINTER_R && b.id !== Z.from) { s.splinters.splice(j, 1); var kp = s.curT; s.curT = s.towers.indexOf(Z.by) >= 0 ? Z.by : null; hit(s, b, Z.dmg, 'point', 1, true); s.curT = kp; } }
      if (s.fireLine && s.fireLine.length && !(b.burnT > 0)) for (var k = 0; k < s.fireLine.length; k++) if (dist(b.pos, s.fireLine[k][0]) <= s.fireLine[k][1]) { burnIt(s, b, s.fireLine[k][2]); break; }   // Fire Line
    }
    if (b.coldT > 0) { b.coldT -= dt; b.coldAcc = (b.coldAcc || 0) + dt; if (m.barFreeze && !b.frozen && b.coldAcc >= 3 - CD_EPS) { b.frozen = 1; b.stunT = Math.max(b.stunT, m.barFreeze * (B.boss ? 0.5 : 1)); s.fx.push({ k: 'freeze', x: b.pos[0], y: b.pos[1], t: 0.4 }); } }
    else b.coldAcc = 0;
    if (b.snzIn > 0 && m.pepSneeze) { b.snzT = (b.snzT || 0) + dt; if (b.snzT >= 2 - CD_EPS) { b.snzT = 0; push2(s, b, m.pepSneeze); } }   // Sneeze Push
    b.snzIn = 0;
    return f;
  }
  // a small push back along the road (Kick, Spring Toss, Sneeze Push, Flash Flood, Water Wall): bosses half, the push cap holds
  function push2(s, b, v, noCap) {
    if (!noCap && (b.pushed || 0) >= PUSH_MAX) return false;
    if (!noCap) b.pushed = (b.pushed || 0) + 1;
    v *= BUGS[b.t].boss ? 0.5 : 1; var P = s.paths[b.path]; b.d = pushTo(P, b.d, Math.max(0, b.d - v)); b.pos = posAt(P, b.d); return true;
  }
  // wave end: zones go; Oil Can squares dry up
  // (v1.146.0 the Candy Press mini cubes go too)
  function waveEnd2(s) { s.towers = s.towers.filter(function (t) { return !t.mini; }); s.pools = []; s.flashes = []; s.splinters = []; s.tmpInk = {}; s.tmpOil = {}; s.after = []; if (s.canOil) { s.canOil.forEach(function (q) { delete s.oil[q]; }); s.canOil = []; } }
  // on a death: Deep Well passes its Ink Well
  function death2(s, d) {
    var m = s.mods || {}, K = d.killer;
    if (m.lampHearth && K && K.k !== 'lamp' && s.towers.indexOf(K) >= 0 && K.cd > CD_EPS && glowAt(s, K) > 0) K.cd = 0;   // Hearth: a kill in the Warm Glow fires again at once
    if (m.inkPass && d.wellT > 0 && d.wellB) s.bugs.forEach(function (o) { if (o !== d && o.hp > 0 && !gone(o) && dist(o.pos, d.pos) <= m.inkPass) { o.wellT = Math.max(o.wellT || 0, d.wellT); o.wellB = 1; } });
  }

  // ---- v1.146.0 the Factory (design bug-path-2/factory, all picks): a squad of toy soldiers at a flag on the road.
  // t.flag: the flag point { x, y } and its square { c, r }; t.rd: [path, d] where each ground road passes it; t.men:
  // { hp, rt (back in, s), dn (Brace: down, s), cd, hold (the bug it holds) }; t.drops: what its fork dropped ({ end }
  // a mix, { id } a mini cube). FAC_GAP: a held bug stops this far before the flag; FAC_REACH: a free soldier hits a
  // ground bug this near the flag; FAC_BOSS: a boss's bite on its soldier, a second; FAC_ON: a drop only with a ground
  // bug this near the flag; FAC_MAX: drops at once.
  var FAC_GAP = 0.3, FAC_REACH = 0.7, FAC_BOSS = 5, FAC_ON = 3, FAC_MAX = 2, RUSH_R = 1.5, MIXES = ['water', 'ink', 'oil'];
  // The road squares a flag may go on: road (not in a tunnel) whose middle is in the ring.
  function flagSquares(s, t) {
    var tp = towerPos(t), r = stats(t).range, out = [];
    for (var k in s.pathTiles) { var a = k.split(','), c = +a[0], q = +a[1]; if (dist([c + 0.5, q + 0.5], tp) <= r + 1e-9 && flagPoint(s, c, q)) out.push([c, q]); }
    return out;
  }
  // The road point in square (c, r) nearest its middle (a ground road, not in a tunnel); null: none.
  function flagPoint(s, c, r) {
    var best = null, bd = 1e9, mid = [c + 0.5, r + 0.5];
    s.paths.forEach(function (p) { if (p.air) return; for (var d = 0; d <= p.len; d += 0.05) { if (hideAt(p, d)) continue; var pp = posAt(p, d); if (Math.floor(pp[0]) !== c || Math.floor(pp[1]) !== r) continue; var dd = dist(pp, mid); if (dd < bd) { bd = dd; best = pp; } } });
    return best;
  }
  function setFlag(s, t, c, r) {
    var pt = flagPoint(s, c, r); t.flag = pt ? { x: pt[0], y: pt[1], c: c, r: r } : null; t.rd = [];
    if (pt) s.paths.forEach(function (p, pi) { if (p.air) return; var bd = 0.35, bdd = null; for (var d = 0; d <= p.len; d += 0.05) { var dd = dist(posAt(p, d), pt); if (dd <= bd) { bd = dd; bdd = d; } } if (bdd != null) t.rd.push([pi, bdd]); });
    (t.men || []).forEach(function (u) { u.hold = null; });
  }
  // A new (or moved) Factory: its flag on the road square in its ring nearest the tower.
  function facUp(s, t) {
    var tp = towerPos(t), sq = flagSquares(s, t).sort(function (a, b) { return dist([a[0] + 0.5, a[1] + 0.5], tp) - dist([b[0] + 0.5, b[1] + 0.5], tp) || a[1] - b[1] || a[0] - b[0]; })[0];
    if (sq) setFlag(s, t, sq[0], sq[1]); else { t.flag = null; t.rd = []; }
    if (!t.mix) t.mix = 'water';
    if (!t.men) facFill(s, t);
  }
  // Move flag: to a road square in the ring (between waves or in a wave); the soldiers let go and walk there.
  function canFlag(s, t, c, r) { return !!t && t.k === 'factory' && !s.over && s.towers.indexOf(t) >= 0 && flagSquares(s, t).some(function (q) { return q[0] === c && q[1] === r; }); }
  function moveFlag(s, t, c, r) { if (!canFlag(s, t, c, r)) return false; setFlag(s, t, c, r); return true; }
  function setMix(t, m) { if (!t || t.k !== 'factory' || MIXES.indexOf(m) < 0) return false; t.mix = m; return true; }
  // every soldier back, healed (a wave start, a new Factory)
  function facFill(s, t) { var st = stats(t); t.men = []; for (var i = 0; i < st.men; i++) t.men.push({ hp: st.manHp, rt: 0, dn: 0, cd: 0, hold: null }); t.drops = []; t.dropT = 0; }
  function manUp(u) { return u.hp > 0 && !(u.dn > 0); }
  function facOut(s, t, u, st) { u.hp = 0; u.rt = st.respawn; u.hold = null; s.fx.push({ k: 'fall', x: t.flag.x, y: t.flag.y, t: 0.5, id: t.id }); }
  // In the move loop: a ground bug that reaches a flag stops while a soldier holds it (sp 0); a charge tramples one.
  function facMove(s, b, B, sp, dt) {
    if (!s.facs.length || flies(b) || gone(b)) return sp;
    for (var i = 0; i < s.facs.length; i++) {
      var t = s.facs[i], rd = null; for (var j = 0; j < t.rd.length; j++) if (t.rd[j][0] === b.path) rd = t.rd[j][1];
      if (rd == null || (b.passed && b.passed[t.id])) continue;
      var stop = rd - FAC_GAP; if (b.d > stop + 0.05 || b.d + sp * dt < stop) continue;
      var man = null, k; for (k = 0; k < t.men.length; k++) if (t.men[k].hold === b && manUp(t.men[k])) man = t.men[k];
      var charging = b.chargeT > 0 || b.stampT > 0, st = stats(t);
      if (!man) for (k = 0; k < t.men.length; k++) if (manUp(t.men[k]) && !t.men[k].hold) { man = t.men[k]; break; }
      if (!man && charging) for (k = 0; k < t.men.length; k++) if (manUp(t.men[k])) { man = t.men[k]; break; }   // a charge tramples a busy one too
      if (!man) continue;   // the squad is busy: it walks past
      if (charging) {   // one soldier out (Brace: down 2 s), and it runs on
        (b.passed = b.passed || {})[t.id] = 1;
        if (s.mods && s.mods.facBrace) { man.dn = s.mods.facBrace; man.hold = null; } else facOut(s, t, man, st);
        s.fx.push({ k: 'tramp', x: b.pos[0], y: b.pos[1], t: 0.4 }); continue;
      }
      man.hold = b; b.d = Math.max(b.d, stop); b.held = t;
      man.hp -= (B.boss ? FAC_BOSS : B.bite) * dt;
      if (man.hp <= 0) facOut(s, t, man, st);
      return 0;
    }
    return sp;
  }
  // The Factory's turn: soldiers come back, hit, and its fork drops.
  function facTick(s, t, dt) {
    var st = stats(t), M = s.mods || {};
    t.men.forEach(function (u) {
      if (u.hp <= 0) { if ((u.rt -= dt) <= CD_EPS) { u.hp = st.manHp; u.rt = 0; u.hold = null; u.cd = 0; s.fx.push({ k: 'back', x: t.flag ? t.flag.x : t.c + 0.5, y: t.flag ? t.flag.y : t.r + 0.5, t: 0.4, id: t.id }); } return; }
      if (u.dn > 0) { u.dn -= dt; return; }
      if (u.hold && (u.hold.hp <= 0 || s.bugs.indexOf(u.hold) < 0 || u.hold.held !== t)) u.hold = null;
      u.cd -= dt; if (u.cd > CD_EPS || !t.flag) return;
      var tg = u.hold, fp = [t.flag.x, t.flag.y];
      if (!tg) { var bd = 1e9; s.bugs.forEach(function (b) { if (b.hp <= 0 || flies(b) || gone(b) || b.d < 0 || !seen(s, b, 0)) return; var dd = dist(b.pos, fp), R = M.facRush && b.chew ? RUSH_R : FAC_REACH; if (dd <= R && dd < bd) { bd = dd; tg = b; } }); }
      if (!tg) { u.cd = 0; return; }
      s.curT = t; hit(s, tg, st.dmg * (M.facRush && tg.chew ? M.facRush : 1), 'melee'); s.curT = null;
      s.fx.push({ k: 'jab', x: tg.pos[0], y: tg.pos[1], fx: fp[0], fy: fp[1], t: 0.2, id: t.id });
      rearm(u, st.rate, dt);
    });
    if (lv(t) < 2 || !st.drop || !t.flag || !t.rd.length) return;
    t.drops = t.drops.filter(function (x) { return x.id != null ? s.towers.some(function (c) { return c.id === x.id && c.hp > 0; }) : x.end > s.waveTime; });
    t.dropT += dt; if (t.dropT < st.drop - CD_EPS) return;
    if (t.drops.length >= FAC_MAX || !s.bugs.some(function (b) { return b.hp > 0 && !flies(b) && !gone(b) && b.d >= 0 && dist(b.pos, [t.flag.x, t.flag.y]) <= FAC_ON; })) return;
    var P = s.paths[t.rd[0][0]], d0 = t.rd[0][1];
    if (st.mix) {   // Mixer: at the flag, then 1 square before it (Wide Spill: and the square before each)
      var at = t.drops.some(function (x) { return x.at === 0; }) ? 1 : 0, dq0 = Math.max(0, d0 - at);
      if (t.drops.some(function (x) { return x.at === at; })) return;
      var spots = [dq0]; if (M.facWide) spots.push(Math.max(0, dq0 - 1));
      spots.forEach(function (dq) {
        var pp = posAt(P, dq), sq = Math.floor(pp[0]) + ',' + Math.floor(pp[1]);
        if (t.mix === 'water') addPool(s, pp[0], pp[1], POOL_R, st.life, WATER_SLOW, 1);
        else { var key = t.mix === 'oil' ? 'tmpOil' : 'tmpInk'; s[key] = s[key] || {}; s[key][sq] = Math.max(s[key][sq] || 0, st.life); }
        s.fx.push({ k: 'spill', mix: t.mix, x: pp[0], y: pp[1], t: 0.5, id: t.id });
      });
      t.drops.push({ end: s.waveTime + st.life, at: at }); t.dropT = 0;
    } else if (st.mini) {   // Candy Press: a mini Sugar Cube on the road square 1 before the flag (else the flag's own, else 2 before)
      var cq = null; [1, 0, 2].some(function (back) { var pp = posAt(P, Math.max(0, d0 - back)), c = Math.floor(pp[0]), r = Math.floor(pp[1]); if (s.pathTiles[c + ',' + r] && !towerAt(s, c, r) && !(s.split && s.split[c + ',' + r]) && !(s.water && s.water[c + ',' + r])) { cq = [c, r]; return true; } return false; });
      if (!cq) return;
      var cube = { k: 'sugar', c: cq[0], r: cq[1], lvl: 0, cd: 0, spent: 0, id: s.nextId++, fresh: false, mods: s.mods, n: 0, mini: t.id };
      cubeUp(s, cube); cube.hp = cube.max = st.mini; s.towers.push(cube); t.drops.push({ id: cube.id }); t.dropT = 0;
      s.fx.push({ k: 'press', x: cq[0] + 0.5, y: cq[1] + 0.5, fx: towerPos(t)[0], fy: towerPos(t)[1], t: 0.4, id: t.id });
    }
  }
  // One step of dt seconds. Returns nothing; the UI reads s (wave end: running goes false).
  function step(s, dt) {
    if (s.over) return;
    s.time += dt;
    for (var f = s.fx.length - 1; f >= 0; f--) { s.fx[f].t -= dt; if (s.fx[f].t <= 0) s.fx.splice(f, 1); }
    if (!s.running) return;
    s.waveTime += dt;
    // v1.128.0 Sugar Cubes on the road, Candle flames, honey trails (worked out once a step)
    s.cubes = []; s.candles = []; s.trails = []; s.fireLine = []; s.facs = s.towers.filter(function (t) { return t.k === 'factory' && t.flag && !(t.webT > 0); });   // v1.146.0 the Factories that hold this step
    s.towers.forEach(function (t) {
      if (t.k === 'sugar' && t.hp > 0) t.cube.forEach(function (q) { s.cubes.push([t, q[0], q[1]]); });
      else if (t.k === 'candle' && !(t.webT > 0)) { var cs = stats(t); cs.by = t; s.candles.push([towerPos(t), cs.range, cs, t]); if (s.mods && s.mods.canLine && lv(t) >= 2 && t.fork === 'a') s.fireLine.push([towerPos(t), cs.range, cs]); }   // v1.144.0 Fire Line
      else if (t.k === 'honey' && !(t.webT > 0)) { var hs = stats(t); if (hs.trail) s.trails.push([towerPos(t), hs.trailR, hs.trail]); if (s.mods && s.mods.honSmell) s.trails.push([towerPos(t), 1.2, s.mods.honSmell]); }
      else if (t.k === 'flytrap' && s.mods && s.mods.ftSlow) s.trails.push([towerPos(t), runStats(s, t).range, s.mods.ftSlow]);
    });
    // v1.127.0 the Roof's turning wind: every 10 s, every flyer 0.5 back, the next time 0.5 forward (bosses half)
    if (s.wind && (s.wind.t -= dt) <= CD_EPS) {   // (float noise: a hair over 0 counts, as for towers)
      s.wind.t += ENVX.windEvery; s.wind.n++; var wd = s.wind.n % 2 ? 1 : -1;
      s.bugs.forEach(function (b) { if (b.hp <= 0 || !flies(b) || gone(b)) return; b.d = Math.max(0, b.d - wd * ENVX.windPush * (BUGS[b.t].boss ? 0.5 : 1)); b.pos = posAt(s.paths[b.path], b.d); });
      s.fx.push({ k: 'gust', dir: wd, t: 0.8 });
    }
    // spawn
    while (s.queue.length && s.queue[0].at <= s.waveTime) { var q = s.queue.shift(), nb = addBug(s, q.t, 0, q.scale, q.path, q.tier, q.hid); if (q.nog) nb.nog = 1; if (q.plain) nb.plain = 1; if (q.elder) nb.elder = 1; if (q.col) nb.col = q.col; if (q.sh) { nb.sh = 1; nb.shGot = 1; } }
    if (!s.queue.length && s.outAt == null) s.outAt = s.waveTime;   // review fix 12: the wave's last bug is out (call early from now)
    auras(s, dt);   // v1.130.0 boss auras: which bugs are in which ring this step
    // Leader auras (worked out once a step): live Leaders not under ground (Rinse: not while Wet)
    var leads = s.bugs.filter(function (b) { return b.tier === 3 && b.hp > 0 && !gone(b) && !(s.mods && s.mods.barRinse && b.wetT > 0); });
    // v1.144.2 (issue #74): only a Lamp with a lure slows flyers. See Far (side A since v1.126.0) has none: an undefined
    // lure made a flyer's speed NaN, so it froze off the board (drawn top left) where no tower could reach it.
    s.lures = []; s.towers.forEach(function (t) { if (t.k === 'lamp' && t.fork === 'a' && lv(t) >= 2 && !(t.webT > 0)) { var ls = runStats(s, t); if (ls.lure > 0) s.lures.push([towerPos(t), ls.range, ls.lure]); } });
    // move, acid, leak
    var dtC = dt / (1 + ((s.mods && s.mods.cCombo) || 0));   // v1.144.0 Long Combos: Wet and Oiled last 20% longer
    tick2(s, dt);
    for (var i = s.bugs.length - 1; i >= 0; i--) {
      var b = s.bugs[i], B = BUGS[b.t];
      var sf = b.slowT > 0 ? ((B.boss && !(s.mods && s.mods.glueBoss)) || B.halfGlue ? b.slowF / 2 : b.slowF) : 0; // bosses (and Silverfish) feel half the glue
      holdCap(s, b, dt);   // v1.147.1 no endless hold
      var sp = b.stunT > 0 ? 0 : B.sp * (1 - sf) * (s.mkSp || 1);   // v1.129.0 Quick Feet
      b.age = (b.age || 0) + dt; if (B.boss && s.mods && s.mods.cBossSlow && b.age <= BOSS_SLOW_T) sp *= 1 - s.mods.cBossSlow;   // v1.144.0 Slow Start
      if (b.curlT > 0) { sp *= B.curlSp; b.curlT -= dt; }
      var sq = Math.floor(b.pos[0]) + ',' + Math.floor(b.pos[1]);
      if (s.wetSq[sq] && !b.tun) { if (B.rainSp) sp *= B.rainSp; wetBug(b, STATUS.wet); }      // the Roof: rain and the gutter
      var lead = 0; if (leads.length && !B.boss) for (var lk = 0; lk < leads.length; lk++) if (leads[lk] !== b && dist(leads[lk].pos, b.pos) <= AURA_R) { lead = AURA; break; }   // a Leader's aura (no stacking)
      var au = b.aur || {}, mx = au.march || au.flyMarch ? AURAS.march.sp : 0; sp *= 1 + Math.max(lead, mx);   // v1.130.0 March: the bigger of it and a Leader's
      if (B.call && b.called < B.callMax && (b.callCd -= dt) <= 0) {                // Hornet Queen: calls Wasps
        b.callCd = B.call; for (var ck = 0; ck < B.calls && b.called < B.callMax; ck++) { b.called++; addBug(s, 'wasp', Math.max(0, b.d - 0.2 * ck), b.scale, b.path); }
        s.fx.push({ k: 'call', x: b.pos[0], y: b.pos[1], t: 0.4 });
      }
      if (B.charge) {                                                 // Rhino Beetle: a charge no slow holds
        if (b.chargeT > 0) { b.chargeT -= dt; sp = b.stunT > 0 ? 0 : B.sp * B.chargeSp * (s.mkSp || 1); }
        else if ((b.chargeCd -= dt) <= 0) { b.chargeCd = B.charge; b.chargeT = B.chargeT; s.fx.push({ k: 'charge', x: b.pos[0], y: b.pos[1], t: 0.4 }); if (B.aura === 'stampede') crew(s, b, 'stampede').forEach(function (o) { o.stampT = B.chargeT; }); }
      } else if (b.stampT > 0) { b.stampT -= dt; sp = b.stunT > 0 ? 0 : B.sp * AURAS.stampede.x * (s.mkSp || 1); }   // v1.130.0 Stampede: no slow holds it
      if (b.dashT > 0) b.dashT -= dt;
      if (!flies(b) && !b.tun && s.oil && s.oil[Math.floor(b.pos[0]) + ',' + Math.floor(b.pos[1])]) b.oilT = Math.max(b.oilT || 0, STATUS.oil + ((s.mods && s.mods.torOil) || 0));   // a Garage oil square
      if (!flies(b) && !b.tun && s.water && onWater(s, b)) { sp *= 1 - WATER_SLOW; wetBug(b, STATUS.pudWet); }  // a puddle: slow, and Wet 2 s (v1.115.4)
      if (s.trails.length && !flies(b) && !gone(b)) for (var ti = 0; ti < s.trails.length; ti++) if (dist(b.pos, s.trails[ti][0]) <= s.trails[ti][1]) { sp *= 1 - s.trails[ti][2] * (B.boss ? 0.5 : 1); break; }   // v1.128.0 Honey Trail, Sticky Leaves
      sp *= bugTick2(s, b, B, dt, sq);   // v1.144.0 trees v2: zones, timers
      if (flies(b) && s.lures) for (var li = 0; li < s.lures.length; li++) if (dist(b.pos, s.lures[li][0]) <= s.lures[li][1]) { sp *= 1 - s.lures[li][2] * (B.boss ? 0.5 : 1); break; }
      if (b.slowT > 0) b.slowT -= dt;
      if (b.stunT > 0) b.stunT -= dt;
      if (b.brT > 0) b.brT -= dt;
      if (b.wellT > 0) b.wellT -= dt;
      if (b.netT > 0) b.netT -= dt; if (b.landT > 0) b.landT -= dt; if (b.landCd > 0) b.landCd -= dt; if (b.snMarkT > 0) b.snMarkT -= dt; if (b.inkT > 0) b.inkT -= dt; if (b.wetT > 0) b.wetT -= dtC; if (b.oilT > 0) b.oilT -= dtC; if (b.glueT > 0) b.glueT -= dt; if (b.markT > 0) b.markT -= dt; if (b.clickCd > 0) b.clickCd -= dt;
      if (b.acidT > 0) { b.acidT -= dt; dot(b, b.acid * dt, b.acidBy); }   // v1.132.2 dot(): a kill by a tower's status is that tower's
      if (!flies(b) && !gone(b)) {   // v1.127.0 spilled ink: Inked 2 s; a stove ring: burns 0.5 a second for 3 s (one burn at a time; Wet bugs do not catch)
        if (s.ink[sq]) b.inkT = Math.max(b.inkT || 0, STATUS.ink);
        if (s.ring[sq] && !(b.wetT > 0) && !(b.burnT > 0)) { b.burnT = ENVX.ringT; b.burnF = ENVX.ringDps; b.burnBy = null; s.fx.push({ k: 'catch', x: b.pos[0], y: b.pos[1], t: 0.3 }); }
      }
      if (b.burnT > 0) { b.burnT -= dt; dot(b, (b.burnF || ENVX.ringDps) * dt * (b.burnC && b.wetT > 0 ? COMBO.wetFire : 1), b.burnC ? b.burnBy : null); if (b.burnT <= 0) b.burnC = 0; }   // a stove ring burn or a Candle burn (Wet halves a Candle burn)
      b.chew = null;
      if (s.cubes.length && (!flies(b) || (s.mods && s.mods.sugDecoy && !B.boss)) && !gone(b)) {   // (v1.144.0 Decoy: flyers chew too)                 // v1.128.0 a Sugar Cube: ground bugs stop at it and chew
        var cb = null; for (var cu = 0; cu < s.cubes.length; cu++) { var C3 = s.cubes[cu]; if (C3[1] === b.path && C3[0].hp > 0 && C3[2] - CUBE_GAP >= b.d - 0.01 && (!cb || C3[2] < cb[2])) cb = C3; }
        if (cb && b.d + sp * dt >= cb[2] - CUBE_GAP) {
          var T3 = cb[0], ts = stats(T3); b.d = Math.max(b.d, cb[2] - CUBE_GAP); sp = 0; b.chew = T3;
          T3.hp -= (B.boss ? ts.bossChew : ts.chew) * dt;
          if (ts.sour) dot(b, ts.sour * dt, T3);
          if (s.mods && s.mods.sugSlow) slowBy(b, s.mods.sugSlow, 1);
        }
      }
      b.held = null; sp = facMove(s, b, B, sp, dt);   // v1.146.0 a Factory soldier holds it
      b.d += sp * dt;
      if (B.hop && b.stunT <= 0 && !b.tun && !(b.under > 0) && !(s.mods && s.mods.glueSlick && b.glueT > 0)) {   // (v1.144.0 Slick: no hop while glued)                          // Hopper: a jump, out of any glue (none in a tunnel)
        b.hopT -= dt;
        if (b.hopT <= 0) {
          var hp0 = b.pos, hn = nextHide(s.paths[b.path], b.d); b.hopT = B.hop; b.d += HOP_D; b.slowT = 0;
          if (hn && b.d > hn[0]) b.d = hn[0];                         // a hop stops at a tunnel's hole
          var hp1 = posAt(s.paths[b.path], Math.min(s.paths[b.path].len, b.d));
          s.fx.push({ k: 'hop', x: hp0[0], y: hp0[1], tx: hp1[0], ty: hp1[1], t: 0.4 });
        }
      }
      if (B.dig) {                                                    // Mole Cricket (up DIG_D = 2 on, v1.132.2; never up in the last DIG_END), Weevil (up where it is)
        if (b.under > 0) {
          b.under -= dt;
          if (b.under <= 0) { b.d += B.digJump != null ? B.digJump : DIG_D; var up = posAt(s.paths[b.path], Math.min(s.paths[b.path].len, b.d)); s.fx.push({ k: 'popup', x: up[0], y: up[1], t: 0.5, boss: B.boss }); }
        } else if ((b.digT -= dt) <= 0 && !b.tun && !(s.mods && s.mods.glueSlick && b.glueT > 0) &&   /* (v1.144.0 Slick: no dig while glued) */ !digHits(s.paths[b.path], b.d, (B.digJump != null ? B.digJump : DIG_D) + B.sp * (B.digFor || DIG_T) + 0.5) && !(B.digJump !== 0 && b.d + DIG_D + B.sp * DIG_T > s.paths[b.path].len - DIG_END)) {
          b.digT = B.dig; b.under = B.digFor || DIG_T; s.fx.push({ k: 'dig', x: b.pos[0], y: b.pos[1], t: 0.5, boss: B.boss });
          if (B.aura === 'dig') crew(s, b, 'dig').filter(function (o) { var P2 = s.paths[o.path]; return !BUGS[o.t].dig && !digHits(P2, o.d, DIG_D + BUGS[o.t].sp * DIG_T + 0.5) && o.d + DIG_D + BUGS[o.t].sp * DIG_T <= P2.len - DIG_END; })
            .slice(0, AURAS.dig.n).forEach(function (o) { o.under = DIG_T; o.crewUp = DIG_D; s.fx.push({ k: 'dig', x: o.pos[0], y: o.pos[1], t: 0.5 }); });   // v1.130.0 Dig Crew
        }
      } else if (b.under > 0) {                                       // v1.130.0 a Dig Crew bug: under with the Mole, up DIG_D on (2, v1.132.2)
        b.under -= dt;
        if (b.under <= 0) { b.d += b.crewUp || 0; b.crewUp = 0; var up2 = posAt(s.paths[b.path], Math.min(s.paths[b.path].len, b.d)); s.fx.push({ k: 'popup', x: up2[0], y: up2[1], t: 0.5 }); }
      }
      var p = s.paths[b.path];
      if (b.d >= p.len) { var bt = B.bite + (b.war ? 1 : 0); if (B.boss && s.mods && s.mods.cSkin) bt = Math.max(1, bt - s.mods.cSkin); s.lives -= bt; secondWind(s); s.leaked += bt; s.bites[b.t] = (s.bites[b.t] || 0) + bt; s.bugs.splice(i, 1); s.fx.push({ k: 'bite', t: 0.5 }); continue; }
      b.pos = posAt(p, Math.max(0, b.d));
      b.tun = p.hide && !(b.under > 0) ? !!hideAt(p, b.d) : false;
    }
    // webs: a Spider (and the Spider Mother) webs its nearest towers every `web` s; they stop for WEB_T s
    // (v1.149.0: through stopTower: the cap, the 2 s grace; Smoke still keeps webs off)
    s.bugs.forEach(function (b) {
      var B = BUGS[b.t]; if (!B.web || b.hp <= 0 || gone(b)) return;
      b.webT = (b.webT == null ? B.web * 0.5 : b.webT) - dt;
      if (b.webT > 0) return;
      b.webT = B.web;
      var near = s.towers.filter(function (t) { return canStop(s, t) && dist(b.pos, towerPos(t)) <= B.webR && !(s.mods && s.mods.canSmoke && s.candles.some(function (C) { return C[3] !== t && dist(C[0], towerPos(t)) <= C[1]; })); })   // (v1.144.0 Smoke)
        .sort(function (a, c) { return dist(b.pos, towerPos(a)) - dist(b.pos, towerPos(c)); }).slice(0, B.webs);
      near.forEach(function (t) { if (stopTower(s, t, WEB_T, 'web', b)) { var tq = towerPos(t); s.fx.push({ k: 'web', x: tq[0], y: tq[1], fx: b.pos[0], fy: b.pos[1], tn: TOWERS[t.k].name, st: WEB_T, t: 0.5 }); } });
    });
    // v1.149.0 Stink Bugs puff a cloud where they stand (not while Wet); Termites gnaw the nearest tower
    s.stinks = (s.stinks || []).filter(function (c) { c.t -= dt; return c.t > 0; });
    s.bugs.forEach(function (b) {
      var B = BUGS[b.t]; if (b.hp <= 0 || gone(b)) return;
      if (B.stink) {
        b.stkT = (b.stkT == null ? B.stink * 0.5 : b.stkT) - dt;
        if (b.stkT <= 0) {
          b.stkT = B.stink;
          if (b.wetT > 0) s.fx.push({ k: 'fizzle', x: b.pos[0], y: b.pos[1], t: 0.4 });
          else { var sr = disNum(b, 'stinkR'); s.stinks.push({ x: b.pos[0], y: b.pos[1], r: sr, t: B.stinkT, T: B.stinkT, cut: B.stinkX }); s.fx.push({ k: 'stink', x: b.pos[0], y: b.pos[1], r: sr, t: 0.6 }); }
        }
      }
      if (B.gnaw) {
        b.gnT = (b.gnT == null ? B.gnaw * 0.5 : b.gnT) - dt;
        if (b.gnT <= 0) {
          var gt = null, gd = B.gnawR + 1e-9;
          s.towers.forEach(function (t) { if (t.gnawT > 0) return; var dd = dist(b.pos, towerPos(t)); if (dd <= gd) { gd = dd; gt = t; } });
          if (gt) { b.gnT = B.gnaw; gt.gnawT = disNum(b, 'gnawT'); gt.gnawK = b.t; var gq = towerPos(gt); s.fx.push({ k: 'gnaw', x: gq[0], y: gq[1], fx: b.pos[0], fy: b.pos[1], lost: gt.lvl > 0 ? 1 : 0, tn: TOWERS[gt.k].name, st: gt.gnawT, t: 0.5 }); }
          else b.gnT = 0;   // nothing near: it gnaws the first tower it comes to
        }
      }
    });
    s.towers.forEach(function (t) { if (t.gnawT > 0) { t.gnawT -= dt; if (t.gnawT <= 0) { t.gnawT = 0; delete t.gnawK; } } });
    // pepper clouds: dps to ground bugs inside (not under ground), and no healing there
    if (s.clouds && s.clouds.length) {
      for (var ci = s.clouds.length - 1; ci >= 0; ci--) { var cl = s.clouds[ci]; cl.t -= dt; if (cl.t <= 0) { s.clouds.splice(ci, 1); continue; } if (cl.drift && s.mods && s.mods.pepDrift) { cl.drift[1] += s.mods.pepDrift * dt; var dp = posAt(s.paths[cl.drift[0]], Math.min(s.paths[cl.drift[0]].len, cl.drift[1])); cl.x = dp[0]; cl.y = dp[1]; } }   // v1.144.0 Drift
      s.bugs.forEach(function (b) {
        b.peppered = false;
        if (gone(b) || b.hp <= 0) return;
        var hot = 0; for (var cj = 0; cj < s.clouds.length; cj++) { var c2 = s.clouds[cj]; if ((!flies(b) || c2.air) && dist(b.pos, [c2.x, c2.y]) <= c2.r) { if (c2.dps > 0) b.snzIn = 1; if (c2.slow) slowBy(b, c2.slow, 0.2); if (c2.dps > 0 && !hot) { hot = 1; var stuck = b.glueT > 0; dot(b, (c2.dps + (stuck ? COMBO.gluePep : 0) + (c2.dps > 0 && s.ring[Math.floor(b.pos[0]) + ',' + Math.floor(b.pos[1])] ? ENVX.ringPep : 0)) * dt, c2.by); b.peppered = true; if (stuck) mark(s, b, '+' + COMBO.gluePep); } } }
      });
    } else s.bugs.forEach(function (b) { b.peppered = false; });
    // healers (not inside a pepper cloud, and they mend no bug inside one; v1.146.0 a held bug is not healed, and a held healer heals no one)
    s.bugs.forEach(function (h) {
      var H = BUGS[h.t]; if (!H.heal || h.hp <= 0 || h.peppered || h.inkT > 0 || gone(h) || h.held) return;   // v1.147.1 an Inked bug neither heals nor is healed
      s.bugs.forEach(function (o) { if (o !== h && o.hp > 0 && !o.peppered && !(o.inkT > 0) && !gone(o) && !o.held && dist(o.pos, h.pos) <= (H.healR || 1.2)) o.hp = Math.min(o.max, o.hp + H.heal * dt); });
    });
    // towers (in the dark: this step's lights, worked out once)
    s.lampsNow = null; s.glowsNow = glows(s);
    if (s.dark) {
      var L0 = [];
      s.towers.forEach(function (t) {
        if (t.k === 'lamp') L0.push([towerPos(t), lightR(t)]);
        else if (t.k === 'mirror' && s.mods && s.mods.mirLit) L0.push([towerPos(t), s.mods.mirLit]);
      });
      s.lampsNow = L0;
    }
    // v1.145.1 shots in flight land first (they follow their bug; a dead bug's blot or cloud lands where it was)
    if (s.shots && s.shots.length) {
      var due = [];
      s.shots = s.shots.filter(function (sh) {
        var lb = bugById(s, sh.b); if (lb) { sh.p = lb.pos.slice(); sh.path = lb.path; sh.d = lb.d; }
        sh.t -= dt; if (sh.t <= CD_EPS) { due.push(sh); return false; } return true;
      });
      due.forEach(function (sh) { var tw = null; for (var ti = 0; ti < s.towers.length; ti++) if (s.towers[ti].id === sh.tw) tw = s.towers[ti]; if (!tw) return; var f0 = s.fx.length; act(tw, sh); for (var fi = f0; fi < s.fx.length; fi++) s.fx[fi].land = 1; });
      s.curT = null;
    }
    s.towers.forEach(function (t) { act(t, null); });
    // One tower's turn (sh null), or the landing of its shot sh (v1.145.1): the same hit code, on sh's bug.
    function act(t, sh) {
      if (sh) return land(t, sh);
      if (t.fire > 0) t.fire -= dt;
      if (t.graceT > 0) t.graceT -= dt;
      if (t.webT > 0) { t.webT -= dt; if (t.webT <= 0) { t.webT = 0; t.graceT = GRACE; delete t.stopK; delete t.stopBy; } else if (!(t.k === 'trap' && t.stopK === 'web' && s.mods && s.mods.trapWeb)) return; }   // stopped (webbed, jammed, sprayed): it stops (Clean Spring: a web does not stop a trap); v1.149.0 then 2 s safe
      if (t.k === 'mirror' && s.mods && s.mods.mirSun) sunGlass(s, t, dt);   // v1.144.0 Sun Glass
      if (t.k === 'honey' && s.mods && s.mods.honGuard) beeGuard(s, t, dt);   // v1.144.0 Bee Guard
      if (t.k === 'factory') { facTick(s, t, dt); return; }
      if (t.k === 'mirror' || t.k === 'sugar' || t.k === 'candle' || t.k === 'honey') return;   // a Mirror only bounces Lamp sparks (v1.128.0: a cube, a candle, a pot: no shot)
      t.cd -= dt;
      if (t.k === 'flytrap' && t.ate && s.mods && s.mods.ftSpit) { if (t.cd > CD_EPS) spit(s, t, dt); else t.ate = 0; }   // v1.144.0 Spit while it digests
      if (t.flying) return;                    // v1.145.1 its shot is on the way: it rearms when the shot lands
      var thrown = !s.instant && FLY_SP[TOWERS[t.k].kind];
      if (t.cd > (thrown ? FLY_T : 0) + CD_EPS) return;               // a hair over 0 is float noise, not time left
      var st = runStats(s, t), tp = towerPos(t), M = s.mods || {};
      var air = st.air || st.kind === 'push' || (st.kind === 'blast' && M.inkAir && (t.n + 1) % M.inkAir === 0) || (st.kind === 'glue' && M.glueSky) || (t.k === 'stamp' && M.stampSwat);   // v1.144.0 Sky Glue, Swatter (v1.145.1 the Sniper: st.air)   // v1.124.0 a Sprinkler sees flyers (spare slots wet them)
      var cands = s.bugs.filter(function (b) {
        var B = BUGS[b.t];
        return b.hp > 0 && b.d >= 0 && !gone(b) && (!flies(b) || air) && dist(b.pos, tp) <= st.range && seen(s, b, st.see);
      });
      if (!cands.length) return;
      if (M.cSpot) cands.forEach(function (b) { if (hiddenNow(s, b)) b.spotT = M.cSpot; });   // v1.144.0 Spotter
      if (s.routes) cands.sort(function (a, b) { return (s.paths[a.path].len - a.d) - (s.paths[b.path].len - b.d); });   // First = least road left (routes differ in length)
      else cands.sort(function (a, b) { return b.d - a.d; }); // first along the path
      if (t.aim === 's' && aimOk(t)) cands.sort(function (a, b) { return b.hp - a.hp; });
      else if (t.aim === 'l' && aimOk(t)) cands.sort(function (a, b) { return (b.tier || 0) - (a.tier || 0); });
      if (st.lure) cands.sort(function (a, b) { return (flies(b) ? 1 : 0) - (flies(a) ? 1 : 0); });
      var tg = cands[0];
      if (st.kind === 'sling') tg = cands.slice().sort(function (a, b) { return (flies(b) ? 1 : 0) - (flies(a) ? 1 : 0); })[0];   // (its own pick: flyers first)
      if (st.kind === 'blast' && M.inkAim && (t.n + 1) % M.inkAim === 0) { var bb = cands.filter(function (b) { return BUGS[b.t].boss; })[0] || cands.slice().sort(function (a, b) { return b.hp - a.hp; })[0]; if (bb) { tg = bb; mark(s, bb, 'aim'); } }   // v1.144.0 Boss Blot
      if (t.k === 'stamp' && M.stampWind && s.time - (t.lastAt != null ? t.lastAt : -1e9) >= STAMP_REST) { st.dmg *= M.stampWind; mark(s, tg, 'x' + M.stampWind); }   // v1.144.0 Wind Up
      if (t.k === 'stamp') t.lastAt = s.time;
      // v1.145.1 (user report: "the bug is damaged, then the ink flies out"): a thrown shot (Ink Pot, Pin, Tack,
      // Slingshot, Pepper Shaker) hits when it lands, FLY_T s later at most; the shot follows its bug.
      // It throws its flight time before it is ready, so the shot lands (and hits) when the old instant shot did and
      // the tower keeps its rate; an idle tower (ready, no bug till now) waits the flight.
      if (thrown && FLY_SP[st.kind]) {
        var ft0 = Math.min(FLY_T, dist(tp, tg.pos) / FLY_SP[st.kind]);
        if (t.cd > ft0 + CD_EPS) return;
        var left = t.cd > CD_EPS ? t.cd : ft0;
        s.shots = s.shots || []; s.shots.push({ t: left, tw: t.id, b: tg.id, bt: tg.t, p: tg.pos.slice(), path: tg.path, d: tg.d });
        s.fx.push({ k: 'fly', kind: t.k, x: tg.pos[0], y: tg.pos[1], fx: tp[0], fy: tp[1], id: tg.id, t: left });
        t.flying = 1; return;
      }
      return fire(t, st, tp, M, air, cands, tg, null);
    }
    // The landing: the bug if it lives (out of range or not), else (a blot, a cloud) a stand-in where it was.
    function land(t, sh) {
      var st = runStats(s, t), tp = towerPos(t), M = s.mods || {};
      var air = st.air || st.kind === 'push' || (st.kind === 'blast' && M.inkAir && (t.n + 1) % M.inkAir === 0);
      var tg = bugById(s, sh.b);
      if (!tg && (st.kind === 'point' || st.kind === 'sling')) {   // its bug died on the way: the live bug nearest that spot (within 1) takes it
        var nd0 = 1; s.bugs.forEach(function (b) { if (b.hp > 0 && b.d >= 0 && !gone(b) && (!flies(b) || air) && seen(s, b, st.see) && dist(b.pos, sh.p) <= nd0) { nd0 = dist(b.pos, sh.p); tg = b; } });
        if (!tg) { t.flying = 0; return; }   // lost: it throws again at once
      }
      if (!tg) tg = { id: -1, t: sh.bt, pos: sh.p, path: sh.path, d: sh.d, hp: 0, max: 1 };
      var cands = [tg].concat(s.bugs.filter(function (b) { return b !== tg && b.hp > 0 && b.d >= 0 && !gone(b) && (!flies(b) || air) && dist(b.pos, tp) <= st.range && seen(s, b, st.see); }));
      fire(t, st, tp, M, air, cands, tg, sh);
      // (a landing comes before the tower's own turn in this step: rearm as if that turn's dt had passed)
      t.flying = 0; t.n = (t.n || 0) + 1; t.fire = 0.12; t.cd -= dt; rearm(t, st.rate, dt); t.cd += dt;
    }
    function fire(t, st, tp, M, air, cands, tg, sh) {
      if (st.kind === 'chomp') {                                      // v1.128.0 Flytrap: eats non-boss ground bugs whole, then digests
        var eat = cands.filter(function (b) { return !flies(b) && !BUGS[b.t].boss && (!b.tier || (M.ftElite && b.tier === 2)); }).slice(0, st.eat);   // v1.144.0 Big Mouth: Elites (2) too
        if (!eat.length) {
          var big = cands.filter(function (b) { return !flies(b) && ((b.tier && !BUGS[b.t].boss) || (st.big && BUGS[b.t].boss)); })[0];
          if (!big) { t.cd = 0; return; }
          s.curT = t; hit(s, big, st.bite, 'chomp'); s.curT = null; if (M.ftLock && st.big && BUGS[big.t].boss && big.hp > 0) big.stunT = Math.max(big.stunT, M.ftLock);   /* v1.144.0 Lockjaw */ s.fx.push({ k: 'chomp', x: big.pos[0], y: big.pos[1], fx: tp[0], fy: tp[1], t: 0.3, bite: 1 });
        } else eat.forEach(function (b) { b.hp = 0; b.killer = t; b.eaten = 1; s.fx.push({ k: 'chomp', x: b.pos[0], y: b.pos[1], fx: tp[0], fy: tp[1], t: 0.3 }); });
        var down = eat.length && eat.every(function (b) { return BUGS[b.t].fly; });   // v1.130.0 Down + Flytrap: a downed flyer, half the digest
        if (down) { combo(s, 'downTrap'); mark(s, eat[0], 'x\u00bd'); }
        t.fire = 0.12; rearm(t, st.rate * (down ? COMBO.downTrap : 1), dt); t.n = (t.n || 0) + 1; if (eat.length) { t.ate = 1; t.spitT = 0; } return;
      }
      s.curT = t;   // v1.128.0 the shooter, for a Coin Dish (cleared after the tower loop)
      if (st.kind === 'trap') {                                       // Snap Trap: the first ground bug on its square
        var on = s.bugs.filter(function (b) { return b.hp > 0 && !flies(b) && !gone(b) && dist(b.pos, tp) <= st.range; });
        if (!on.length) { t.cd = 0; return; }
        var killed = false;
        on.slice(0, M.trapTwin || 1).forEach(function (v) {   // v1.144.0 Twin Snap: 2 bugs
          hit(s, v, BUGS[v.t].boss && M.trapBoss ? Math.round(st.dmg * (1 + M.trapBoss)) : st.dmg, 'trap');
          if (v.hp <= 0) killed = true;
          if (M.trapStun) v.stunT = Math.max(v.stunT, M.trapStun);
          if (st.hold) v.stunT = Math.max(v.stunT, BUGS[v.t].boss && M.trapGrip && t.fork === 'b' ? M.trapGrip : st.hold);   // v1.144.0 Iron Grip
          if (M.trapToss && v.hp > 0 && !BUGS[v.t].boss) push2(s, v, M.trapToss, true);   // v1.144.0 Spring Toss
        });
        s.fx.push({ k: 'snap', x: tp[0], y: tp[1], t: 0.35 }); t.fire = 0.12; rearm(t, st.rate, dt); t.n = (t.n || 0) + 1;
        if (killed && M.trapHair && lv(t) >= 2 && t.fork === 'a') t.cd = 0;   // v1.144.0 Hair Trigger
        return;
      }
      if (st.kind === 'snipe') {                                      // Sniper (v1.124.0): one bug anywhere (Pierce: all on its line; v1.145.1 flyers too)
        var sn = snipeList(s, t, st); if (!sn.length) return;
        var stg = sn[0], hx = M.snHead && (t.n + 1) % M.snHead === 0 ? 2 : 1, shot = [stg];
        if (M.snSteady && t.waveShot !== s.wave) { t.waveShot = s.wave; hx *= M.snSteady; }   // v1.144.0 Steady Aim
        if (st.line) s.bugs.forEach(function (b) {
          if (b === stg || b.hp <= 0 || b.under > 0 || !seen(s, b, st.see)) return;   // (v1.145.1 flyers too)
          var ax = stg.pos[0] - tp[0], ay = stg.pos[1] - tp[1], L2 = ax * ax + ay * ay || 1, u = ((b.pos[0] - tp[0]) * ax + (b.pos[1] - tp[1]) * ay) / L2;
          if (u < 0 || u > 1.15) return; var px = tp[0] + u * ax - b.pos[0], py = tp[1] + u * ay - b.pos[1]; if (px * px + py * py <= st.line * st.line) shot.push(b);
        });
        shot.forEach(function (b) { hit(s, b, st.dmg * hx * (M.snSky && st.line && flies(b) ? M.snSky : 1), 'snipe'); });   // v1.145.1 Sky Line: Pierce Shot x1.5 on flyers
        if (st.markS) sn.slice(0, M.snTwoMark || 1).forEach(function (mb2) { mb2.snMarkT = st.markS + (M.snMarkL || 0); mb2.snMarkX = st.markX; });   // v1.144.0 Two Marks
        s.fx.push({ k: 'snipe', x: stg.pos[0], y: stg.pos[1], fx: tp[0], fy: tp[1], pts: shot.map(function (b) { return b.pos.slice(); }), line: st.line || 0, t: 0.3 });
      } else if (st.kind === 'bolt') {                                       // Storm Rod: one bug, then Wet bugs near it (Chain Rod: any)
        var bl = [tg], lastB = tg, reach = M.rodReach || st.reach;
        hit(s, tg, st.dmg, 'bolt');
        if (M.rodRain) wetBug(tg, M.rodRain);   // v1.144.0 Rain Call
        if (st.stun) tg.stunT = Math.max(tg.stunT, (M.rodStun || st.stun) * (BUGS[tg.t].boss ? 0.5 : 1));
        if (st.stun && M.rodClap) s.bugs.forEach(function (b) { if (b !== tg && b.hp > 0 && !gone(b) && dist(b.pos, tg.pos) <= M.rodClap) b.stunT = Math.max(b.stunT, (M.rodStun || st.stun) * 0.5 * (BUGS[b.t].boss ? 0.5 : 1)); });   // v1.144.0 Thunderclap
        for (var jn = 0; jn < st.jumps + (M.rodChain || 0); jn++) {
          var nxB = null, ndB = 1e9;
          s.bugs.forEach(function (b) { if (b.hp <= 0 || gone(b) || bl.indexOf(b) >= 0 || !(st.any || b.wetT > 0)) return; var dd = dist(b.pos, lastB.pos); if (dd <= (b.wetT > 0 ? reach : st.reach) && dd < ndB) { ndB = dd; nxB = b; } });
          if (!nxB) break; bl.push(nxB); hit(s, nxB, st.dmg, 'bolt'); lastB = nxB;
        }
        if (M.rodOver && st.any && bl.length > 1 && lastB.hp > 0) { hit(s, lastB, st.dmg * (M.rodOver - 1), 'bolt'); mark(s, lastB, 'x' + M.rodOver); }   // v1.144.0 Overload (Chain Rod)
        s.fx.push({ k: 'bolt', pts: [tp].concat(bl.map(function (b) { return b.pos.slice(); })), t: 0.2 });
      } else if (st.kind === 'soak') {                                // Rain Barrel: Wet for `wet` s round the first bug
        var sk = cands[0], wt = st.wet + (M.barSoak || 0), drum = M.barDrum && (t.n + 1) % M.barDrum === 0;   // v1.144.0 Storm Drum: every 4th pour, all in range
        s.bugs.forEach(function (b) {
          if (b.hp <= 0 || gone(b) || dist(b.pos, drum ? tp : sk.pos) > (drum ? st.range : st.splash)) return;
          wetBug(b, wt);
          if (st.cold && b.wetT > 0) { slowBy(b, (M.barIce || st.cold) * (BUGS[b.t].boss ? 0.5 : 1), 2); b.coldT = 2; }   // (Freeze counts the time in Cold Water)
          if (M.barFlash && lv(t) >= 2 && t.fork === 'a' && !flies(b)) push2(s, b, M.barFlash);   // v1.144.0 Flash Flood
        });
        if (M.barPuddle) addPool(s, sk.pos[0], sk.pos[1], POOL_R, M.barPuddle, WATER_SLOW, 1);   // v1.144.0 Rain Pool
        s.fx.push({ k: 'soak', x: sk.pos[0], y: sk.pos[1], fx: tp[0], fy: tp[1], r: st.splash, t: 0.4 });
      } else if (st.kind === 'flame') {                                      // Torch: fire on the first bug and the ground bugs near it
        if (M.torHaze) s.bugs.forEach(function (b) { if (b.hp > 0 && flies(b) && dist(b.pos, tp) <= st.range) slowBy(b, M.torHaze * (BUGS[b.t].boss ? 0.5 : 1), 1); });   // v1.144.0 Heat Haze
        var ft = cands[0];
        if (M.torFocus && lv(t) >= 2 && t.fork === 'a') { if (t.focusB === ft.id) t.focusN = Math.min(3, (t.focusN || 0) + 1); else { t.focusB = ft.id; t.focusN = 0; } st.rate = st.rate * (1 - M.torFocus * t.focusN); }   // v1.144.0 Focus Flame
        var hitF = st.splash ? cands.filter(function (b) { return b === ft || dist(b.pos, ft.pos) <= st.splash; }) : [ft];
        hitF.forEach(function (b) {
          hit(s, b, st.dmg, 'fire');
          if (st.drip) { b.oilT = Math.max(b.oilT || 0, STATUS.oil + (M.torOil || 0)); if (M.torTrail) b.dripOil = b.oilT; }   // v1.144.0 Fire Trail                                          // Drip Torch
          if (M.torBurn && !st.splash && lv(t) >= 2) { b.acidBy = t; b.acid = Math.max(b.acid || 0, M.torBurn); b.acidT = Math.max(b.acidT || 0, 2); }   // Slow Burn (Blowtorch)
        });
        s.fx.push({ k: 'flame', x: ft.pos[0], y: ft.pos[1], fx: tp[0], fy: tp[1], r: st.splash, t: 0.25 });
      } else if (st.kind === 'sling') {                               // Slingshot (v1.123.0): flyers first; ground bugs take gnd
        if (!sh) cands.sort(function (a, b) { return (flies(b) ? 1 : 0) - (flies(a) ? 1 : 0); });
        var sg = sh ? tg : cands[0];
        if (flies(sg)) {
          var sfd = st.dmg + (M.slAir || 0), sl = st.splash ? cands.filter(function (b) { return flies(b) && (b === sg || dist(b.pos, sg.pos) <= st.splash); }) : [sg];
          var sg2 = M.slTwin ? cands.filter(function (b) { return flies(b) && sl.indexOf(b) < 0; })[0] : null;   // v1.144.0 Twin Band: 2 flyers, 60% each
          if (sg2) { sl.push(sg2); sfd *= M.slTwin; }
          if (M.slShrap && t.lvl >= 2 && t.fork === 'a') cands.forEach(function (b) { if (!flies(b) && dist(b.pos, sg.pos) <= st.splash) hit(s, b, sfd * M.slShrap, 'sling'); });   // v1.144.0 Shrapnel
          sl.forEach(function (b) {
            hit(s, b, sfd, 'sling');
            if (b.wetT > 0 && b.hp > 0 && !BUGS[b.t].boss && flies(b) && !(b.landCd > 0)) { b.landT = COMBO.wetDrop; b.landCd = LAND_GAP; combo(s, 'wetDrop'); mark(s, b, 'drop'); s.fx.push({ k: 'land', x: b.pos[0], y: b.pos[1], t: 0.4 }); }   // v1.130.0 Wet + pebble
          });
          if (st.net) {
            var nets = [sg]; if (M.slBigNet) cands.filter(function (b) { return b !== sg && flies(b) && dist(b.pos, sg.pos) <= 1; }).slice(0, M.slBigNet).forEach(function (b) { nets.push(b); });   // v1.144.0 Big Net
            nets.forEach(function (nb) { nb.netT = Math.max(nb.netT || 0, (st.net + (M.slNet || 0)) * (BUGS[nb.t].boss ? 0.5 : 1)); s.fx.push({ k: 'net', x: nb.pos[0], y: nb.pos[1], t: 0.4 }); });
          }
          if (t.lvl >= 2 && t.fork === 'a') s.fx.push({ k: 'burst', x: sg.pos[0], y: sg.pos[1], r: st.splash, t: 0.3 });
        } else hit(s, sg, M.slGround ? st.dmg : st.gnd, 'sling');
        if (M.slBounce && sg.hp <= 0) { var rb = cands.filter(function (b) { return b !== sg && b.hp > 0 && dist(b.pos, sg.pos) <= 1.5; })[0]; if (rb) { hit(s, rb, flies(rb) ? st.dmg + (M.slAir || 0) : M.slGround ? st.dmg : st.gnd, 'sling'); s.fx.push({ k: 'pebble', x: rb.pos[0], y: rb.pos[1], fx: sg.pos[0], fy: sg.pos[1], t: 0.2 }); } }   // v1.144.0 Ricochet
        s.fx.push({ k: 'pebble', x: sg.pos[0], y: sg.pos[1], fx: tp[0], fy: tp[1], t: 0.2 });
      } else if (st.kind === 'blow') {                                // Fan: pushes flyers back (Bellows: no push)
        if (!st.push) { rearm(t, st.rate, dt); return; }
        var gust = M.fanGust && (t.n + 1) % M.fanGust === 0 ? 2 : 1;
        var blown = cands.filter(function (b) { return (flies(b) || M.fanGround || b.oilT > 0) && (b.pushed || 0) < PUSH_MAX + (M.fanWall && lv(t) >= 2 && t.fork === 'a' ? M.fanWall : 0); }).slice(0, st.multi);   // v1.130.0 Oil + Fan   // v1.144.0 Wind Wall
        if (!blown.length) return;
        blown.forEach(function (b) {
          var oil = !flies(b) && b.oilT > 0, B2 = BUGS[b.t], pu = (flies(b) ? st.push + (M.fanPush || 0) : oil ? Math.max(COMBO.oilFan, M.fanGround || 0) : M.fanGround) * gust * (B2.boss ? 0.5 : 1);
          if (oil) { combo(s, 'oilFan'); mark(s, b, 'slide'); }
          b.pushed = (b.pushed || 0) + 1; b.d = pushTo(s.paths[b.path], b.d, Math.max(0, b.d - pu)); b.pos = posAt(s.paths[b.path], b.d);
          if (M.fanDizzy && flies(b)) slowBy(b, M.fanDizzy, 1);
          if (M.fanDrop && flies(b) && !B2.boss && b.pushed >= 3 && !b.dropped) { b.dropped = 1; b.landT = M.fanDrop; s.fx.push({ k: 'land', x: b.pos[0], y: b.pos[1], t: 0.4 }); }   // v1.144.0 Updraft
          if (M.fanCross && flies(b)) s.bugs.forEach(function (o) { if (o !== b && o.hp > 0 && flies(o) && blown.indexOf(o) < 0 && dist(o.pos, b.pos) <= M.fanCross && (o.pushed || 0) < PUSH_MAX) { o.pushed = (o.pushed || 0) + 1; o.d = pushTo(s.paths[o.path], o.d, Math.max(0, o.d - pu)); o.pos = posAt(s.paths[o.path], o.d); } });   // v1.144.0 Cross Wind
        });
        s.fx.push({ k: 'wind', x: tp[0], y: tp[1], pts: blown.map(function (b) { return b.pos.slice(); }), t: 0.4 });
      } else if (st.kind === 'cloud') {                                      // Pepper Shaker: a cloud on the first bug
        var gr = cands.filter(function (b) { return !flies(b); });
        if (!gr.length) return;
        s.clouds = s.clouds || [];
        if (st.stay) s.clouds = s.clouds.filter(function (c0) { return c0.by !== t; });   // v1.144.0 Lingering: one at a time, twice as long
        var lastC = st.last * (st.stay || 1);
        s.clouds.push({ by: t, x: gr[0].pos[0], y: gr[0].pos[1], r: st.cloud, dps: st.dps, t: lastC, life: lastC, slow: M.pepSlow || 0, air: M.pepDust && lv(t) >= 2 && t.fork === 'a' ? 1 : 0, drift: M.pepDrift ? [gr[0].path, gr[0].d] : null });   // v1.144.0 Dust Storm, Drift
        s.fx.push({ k: 'cloud', x: gr[0].pos[0], y: gr[0].pos[1], fx: tp[0], fy: tp[1], r: st.cloud, t: 0.4 });
      } else if (st.kind === 'push' && st.flood) {
        var soak = cands.filter(function (b) { return !flies(b); }).slice(0, st.multi), dropF = landFlyers(s, cands, st.multi - soak.length);
        if (!soak.length && !dropF.length) return;
        soak.forEach(function (b) {
          slowBy(b, st.flood, 2); wetBug(b, STATUS.sprWet);
          if (M.sprSwamp && !b.swamped && (b.inkT > 0 || b.glueT > 0)) { b.swamped = 1; b.stunT = Math.max(b.stunT, M.sprSwamp * (BUGS[b.t].boss ? 0.5 : 1)); mark(s, b, 'stop'); }   // v1.144.0 Swamp (once)
        });
        if (M.sprPuddle && soak.length) addPool(s, soak[0].pos[0], soak[0].pos[1], POOL_R, M.sprPuddle, WATER_SLOW, 1);   // v1.144.0 Puddle
        s.fx.push({ k: 'spray', x: tp[0], y: tp[1], pts: soak.map(function (b) { return b.pos.slice(); }), t: 0.5 });
      } else if (st.kind === 'push') {                                       // Sprinkler: ground bugs back along the path
        // A bug is pushed PUSH_MAX times at most (all Sprinklers together), so a wave always ends.
        var wet = cands.filter(function (b) { return !flies(b) && (b.pushed || 0) < PUSH_MAX; }).slice(0, st.multi), dropN = landFlyers(s, cands, st.multi - wet.length);
        if (!wet.length && !dropN.length) return;
        wet.forEach(function (b) {
          var d0 = b.d;
          b.pushed = (b.pushed || 0) + 1;
          b.d = pushTo(s.paths[b.path], b.d, Math.max(0, b.d - st.push * (BUGS[b.t].boss ? 0.5 : 1))); b.pos = posAt(s.paths[b.path], b.d);
          if (M.sprSoak) slowBy(b, M.sprSoak, 1);
          wetBug(b, STATUS.sprWet);
          if (M.sprPile || (M.sprWall && lv(t) >= 2 && t.fork === 'a')) {   // v1.144.0 Pile Up (pushed into a bug: both stop), Water Wall (the bug behind it too)
            var bh = null, bhd = 1e9, pl = null, pld = 1e9;
            s.bugs.forEach(function (o) { if (o === b || o.hp <= 0 || flies(o) || gone(o) || o.path !== b.path || wet.indexOf(o) >= 0) return; var dd = Math.abs(o.d - b.d); if (dd < pld) { pld = dd; pl = o; } if (o.d < d0 && d0 - o.d < bhd) { bhd = d0 - o.d; bh = o; } });   // behind: before the push
            if (pl && M.sprPile && pld <= 0.3) { b.stunT = Math.max(b.stunT, M.sprPile * (BUGS[b.t].boss ? 0.5 : 1)); pl.stunT = Math.max(pl.stunT, M.sprPile * (BUGS[pl.t].boss ? 0.5 : 1)); }
            if (bh && M.sprWall && lv(t) >= 2 && t.fork === 'a' && bhd <= 1) push2(s, bh, M.sprWall);
          }
        });
        if (M.sprPuddle && wet.length) addPool(s, wet[0].pos[0], wet[0].pos[1], POOL_R, M.sprPuddle, WATER_SLOW, 1);   // v1.144.0 Puddle
        s.fx.push({ k: 'spray', x: tp[0], y: tp[1], pts: wet.map(function (b) { return b.pos.slice(); }), t: 0.5 });
      } else if (st.kind === 'glue') {
        var fresh = cands.filter(function (b) { return b.slowT <= 0.3; });
        var pick = (fresh.length ? fresh : cands);
        if (M.glueSky) { var nf = 0; pick = pick.filter(function (b) { return !flies(b) || (!BUGS[b.t].boss && nf++ < 1); }); } else pick = pick.filter(function (b) { return !flies(b); });   // v1.144.0 Sky Glue: 1 flyer a shot
        var lockB = M.glueLock ? cands.filter(function (b) { return BUGS[b.t].boss; })[0] : null;   // v1.144.0 Boss Lock
        pick = lockB ? [lockB] : pick.slice(0, st.multi);
        pick.forEach(function (b) {
          b.slowT = st.slowT; b.slowF = st.slow * (M.glueSky && flies(b) ? 0.5 : 1); b.glueT = st.slowT;
          if (M.glueSet && st.freeze) { b.glueN = (b.glueN || 0) + 1; if (b.glueN % 3 === 0) { b.stunT = Math.max(b.stunT, M.glueSet * (BUGS[b.t].boss ? 0.5 : 1)); mark(s, b, 'stop'); } }   // v1.144.0 Hard Set (Super Glue)
          if (st.acid) { b.acid = st.acid; b.acidT = st.slowT; b.acidBy = t; }
          if (st.freeze) b.stunT = Math.max(b.stunT, st.freeze * (BUGS[b.t].boss && !M.glueBoss ? 0.5 : 1));
          s.fx.push({ k: 'glue', x: b.pos[0], y: b.pos[1], t: 0.4 });
        });
      } else if (st.kind === 'blast' || (st.kind === 'crush' && st.splash)) {
        var litB = st.kind === 'blast' ? candleOn(s, t, tp, tg.pos) : null, splat = [];   // v1.128.0 an Ink blot through a Candle's flame
        s.bugs.forEach(function (b) {
          if (b.hp > 0 && !gone(b) && (!flies(b) || air) && dist(b.pos, tg.pos) <= st.splash + (st.kind === 'blast' && s.ink[Math.floor(tg.pos[0]) + ',' + Math.floor(tg.pos[1])] ? ENVX.inkSplash * placeX(M) : 0)) {   // v1.127.0 a blot on spilled ink spreads
            var hv = hit(s, b, st.dmg, st.kind); if (hv > 0 && litB) burnIt(s, b, litB);
            if (hv > 0 && b.hp <= 0 && M.inkSplat && t.k === 'ink' && lv(t) >= 2 && t.fork === 'a') splat.push(b.pos.slice());   // v1.144.0 Splat
            if (st.kind === 'crush' && M.stampKick && b === tg && b.hp > 0 && !BUGS[b.t].boss) push2(s, b, M.stampKick);   // v1.144.0 Kick (a Quake: its main bug)
            if (st.kind === 'blast') b.inkT = STATUS.ink + (M.inkLong || 0);   // v1.144.0 Thick Ink
            if (st.well) { b.wellT = STATUS.ink + (M.inkLong || 0); b.wellB = 1; }   // v1.133.0 an Ink Well blot
            if (st.kind === 'blast' && M.inkSlow) slowBy(b, M.inkSlow, 0.5);
            if (st.kind === 'blast' && M.inkBrittle && BUGS[b.t].shell) b.brT = 2;
            if (st.kind === 'crush' && M.stampSlow) slowBy(b, M.stampSlow, 0.5);
          }
        });
        splat.forEach(function (sp0) { s.bugs.forEach(function (o) { if (o.hp > 0 && !gone(o) && !flies(o) && dist(o.pos, sp0) <= 0.8) hit(s, o, M.inkSplat, 'blast'); }); s.fx.push({ k: 'blast', x: sp0[0], y: sp0[1], r: 0.8, t: 0.3, fx: sp0[0], fy: sp0[1] }); });
        if (st.kind === 'blast' && M.inkTrail) { var iq = Math.floor(tg.pos[0]) + ',' + Math.floor(tg.pos[1]); if (s.pathTiles[iq]) { s.tmpInk = s.tmpInk || {}; s.tmpInk[iq] = M.inkTrail; } }   // v1.144.0 Ink Trail
        if (st.kind === 'crush' && M.stampAfter && lv(t) >= 2 && t.fork === 'a') { s.after = s.after || []; s.after.push({ p: tg.pos.slice(), r: st.splash, dmg: st.dmg * M.stampAfter, t: 1, by: t }); }   // v1.144.0 Aftershock
        if (st.pool) { s.clouds = s.clouds || []; s.clouds.push({ x: tg.pos[0], y: tg.pos[1], r: st.splash, dps: 0, t: st.poolT, life: st.poolT, slow: st.pool, ink: 1 }); }
        s.fx.push({ k: st.kind, x: tg.pos[0], y: tg.pos[1], r: st.splash, t: 0.35, fx: tp[0], fy: tp[1] });
      } else if (st.kind === 'spark') {
        var hitList = [tg], last = tg;
        hit(s, tg, st.dmg, 'spark');
        for (var n = 1; n < st.chain; n++) {
          var nx = null, nd = 1e9;
          s.bugs.forEach(function (b) { if (b.hp > 0 && !gone(b) && hitList.indexOf(b) < 0 && seen(s, b, st.see)) { var dd = dist(b.pos, last.pos); if (dd <= sparkReach(last, b) && dd < nd) { nd = dd; nx = b; } } });   // v1.126.0 jumps to seen bugs only
          if (!nx) break; if (nd > COMBO.sparkReach) inkJump(s, nx); hit(s, nx, st.dmg, 'spark'); hitList.push(nx); last = nx;
        }
        if (M.rodLight && s.towers.some(function (R2) { return R2.k === 'rod' && dist(towerPos(R2), last.pos) <= 1.5; })) for (var rl = 0; rl < M.rodLight; rl++) {   // v1.144.0 Lightning Rod: +2 jumps near a Rod
          var nx3 = null, nd3 = 1e9;
          s.bugs.forEach(function (b) { if (b.hp > 0 && !gone(b) && hitList.indexOf(b) < 0 && seen(s, b, st.see)) { var dd = dist(b.pos, last.pos); if (dd <= sparkReach(last, b) && dd < nd3) { nd3 = dd; nx3 = b; } } });
          if (!nx3) break; hit(s, nx3, st.dmg, 'spark'); hitList.push(nx3); last = nx3;
        }
        if (M.lampStun && (t.n + 1) % 4 === 0) hitList.forEach(function (b) { b.stunT = M.lampStun; });
        if (M.lampStatic) hitList.forEach(function (b) { b.staticT = 1; });   // v1.144.0 Static
        if (M.lampFlash && (t.n + 1) % M.lampFlash === 0) { s.flashes = s.flashes || []; s.flashes.push({ p: tp, r: lightR(t), t: FLASH_T }); s.fx.push({ k: 'flash', x: tp[0], y: tp[1], r: lightR(t), t: 0.5 }); }   // v1.144.0 Flash
        if (M.canSpark && s.candles.length) { var pv = tp; hitList.forEach(function (b) { var cs2 = candleOn(s, t, pv, b.pos); if (cs2 && b.hp > 0) burnIt(s, b, cs2); pv = b.pos; }); }   // v1.144.0 Flicker
        var pts = [tp].concat(hitList.map(function (b) { return b.pos.slice(); })), used = [];
        // Mirrors: a spark that ends within a Mirror's reach jumps to it, then on as a fresh chain at full power.
        for (var mb = 0; mb < MIRROR_MAX + (M.mirMaze && used.some(function (u) { return lv(u) >= 2 && u.fork === 'a'; }) ? M.mirMaze : 0); mb++) {   // v1.144.0 Mirror Maze
          var end = last.pos, mi = null, md = 1e9;
          s.towers.forEach(function (m2) {
            if (m2.k !== 'mirror' || used.indexOf(m2) >= 0 || m2.webT > 0) return;
            var ms = stats(m2), dd = dist(end, towerPos(m2)); if (dd <= ms.reach && dd < md) { md = dd; mi = m2; }
          });
          if (!mi) break;
          used.push(mi); var mp = towerPos(mi), mst = stats(mi); pts.push(mp); s.fx.push({ k: 'mirror', x: mp[0], y: mp[1], t: 0.3 });
          var first = null, fd = mst.range;
          s.bugs.forEach(function (b) { if (b.hp > 0 && !gone(b) && hitList.indexOf(b) < 0 && seen(s, b, 0)) { var dd = dist(b.pos, mp); if (dd <= fd) { fd = dd; first = b; } } });
          if (!first) break;
          var bdmg = (st.dmg + (M.mirHit || 0)) * (mst.focus || 1), blen = mst.focus ? 1 : st.chain + (mst.bonus || 0) + (M.mirChain || 0);
          if (M.mirPrism) {   // v1.144.0 Prism: a 2nd chain from the Mirror, both at half
            bdmg *= M.mirPrism;
            var sec = null, sd2 = mst.range; s.bugs.forEach(function (b) { if (b !== first && b.hp > 0 && !gone(b) && hitList.indexOf(b) < 0 && seen(s, b, 0)) { var dd = dist(b.pos, mp); if (dd <= sd2) { sd2 = dd; sec = b; } } });
            if (sec) { s.curT = mi; var l2 = sec; hit(s, sec, bdmg, 'spark'); hitList.push(sec); var ppts = [mp, sec.pos.slice()];
              for (var pn = 1; pn < blen; pn++) { var nx4 = null, nd4 = 1e9; s.bugs.forEach(function (b) { if (b.hp > 0 && !gone(b) && hitList.indexOf(b) < 0 && seen(s, b, 0)) { var dd = dist(b.pos, l2.pos); if (dd <= sparkReach(l2, b) && dd < nd4) { nd4 = dd; nx4 = b; } } }); if (!nx4) break; hit(s, nx4, bdmg, 'spark'); hitList.push(nx4); ppts.push(nx4.pos.slice()); l2 = nx4; }
              s.fx.push({ k: 'spark', pts: ppts, t: 0.2 }); }
          }
          s.curT = mi;   // v1.132.2 a bounce's kills are the Mirror's (a Coin Dish under it pays)
          hit(s, first, bdmg, 'spark'); hitList.push(first); pts.push(first.pos.slice()); last = first;
          for (var bn = 1; bn < blen; bn++) {
            var nx2 = null, nd2 = 1e9;
            s.bugs.forEach(function (b) { if (b.hp > 0 && !gone(b) && hitList.indexOf(b) < 0 && seen(s, b, 0)) { var dd = dist(b.pos, last.pos); if (dd <= sparkReach(last, b) && dd < nd2) { nd2 = dd; nx2 = b; } } });
            if (!nx2) break; if (nd2 > COMBO.sparkReach) inkJump(s, nx2); hit(s, nx2, bdmg, 'spark'); hitList.push(nx2); pts.push(nx2.pos.slice()); last = nx2;
          }
          s.curT = t;
        }
        s.fx.push({ k: 'spark', pts: pts, t: 0.2 });
      } else {
        if (st.shots) for (var si = 1; si < st.shots && si < cands.length; si++) { var litS = st.kind === 'point' ? candleOn(s, t, tp, cands[si].pos) : null; if (hit(s, cands[si], st.dmg, st.kind, t.lvl, t.k === 'tack', 0, t.fork) > 0 && litS) burnIt(s, cands[si], litS); s.fx.push({ k: st.kind, x: cands[si].pos[0], y: cands[si].pos[1], fx: tp[0], fy: tp[1], t: 0.15 }); }
        var litP = st.kind === 'point' ? candleOn(s, t, tp, tg.pos) : null;   // v1.128.0 a needle through a Candle's flame (not one a shell stops)
        if (hit(s, tg, st.kind === 'crush' && st.bossX && BUGS[tg.t].boss ? Math.round(st.dmg * (1 + st.bossX)) : st.airX && flies(tg) ? st.dmg * st.airX : st.dmg, st.kind, t.lvl, t.k === 'tack', st.pierce, t.fork) > 0 && litP) burnIt(s, tg, litP);
        if (st.kind === 'point' && t.k === 'pin' && M.pinDouble && (t.n + 1) % M.pinDouble === 0) hit(s, tg, st.dmg, st.kind, t.lvl, false, 0, t.fork);
        if (st.kind === 'crush' && M.stampSlow) slowBy(tg, M.stampSlow, 0.5);
        if (t.k === 'pin' && M.pinDown && lv(t) >= 2 && t.fork === 'a' && tg.hp > 0) tg.stunT = Math.max(tg.stunT, M.pinDown * (BUGS[tg.t].boss ? 0.5 : 1));   // v1.144.0 Pin Down (Big Needle)
        if (st.kind === 'crush' && M.stampKick && tg.hp > 0 && !BUGS[tg.t].boss) push2(s, tg, M.stampKick);   // v1.144.0 Kick
        if (t.k === 'tack') {
          if (M.tackSpray && (t.n + 1) % M.tackSpray === 0) s.bugs.forEach(function (b) { if (b !== tg && b.hp > 0 && !gone(b) && (!flies(b) || air) && dist(b.pos, tg.pos) <= 0.5) hit(s, b, st.dmg, st.kind, t.lvl, true, 0, t.fork); });   // v1.144.0 Spray
          if (M.tackDrill && lv(t) >= 2 && t.fork === 'b') { var dr = null, drd = 1e9; s.bugs.forEach(function (b) { if (b !== tg && b.hp > 0 && !gone(b) && !flies(b) && b.path === tg.path && b.d < tg.d && tg.d - b.d <= 0.8 && tg.d - b.d < drd) { drd = tg.d - b.d; dr = b; } }); if (dr) hit(s, dr, st.dmg, st.kind, t.lvl, true, st.pierce, t.fork); }   // v1.144.0 Drill
          if (M.tackSplinter && tg.hp <= 0 && !flies(tg)) { s.splinters = s.splinters || []; s.splinters.push({ x: tg.pos[0], y: tg.pos[1], t: SPLINTER_T, dmg: M.tackSplinter, by: t, from: tg.id }); }   // v1.144.0 Splinter
        }
        s.fx.push({ k: st.kind, x: tg.pos[0], y: tg.pos[1], fx: tp[0], fy: tp[1], t: 0.15 });
      }
      if (sh) return;   // a landing: land() rearms the tower
      t.n = (t.n || 0) + 1;
      t.fire = 0.12;
      rearm(t, st.rate, dt);
    }
    s.curT = null;
    for (var cz = s.towers.length - 1; cz >= 0; cz--) { var CZ = s.towers[cz]; if (CZ.k === 'sugar' && CZ.hp <= 0) { s.towers.splice(cz, 1); var cp = towerPos(CZ); s.fx.push({ k: 'crumble', x: cp[0], y: cp[1], t: 0.5 }); if (s.mods && s.mods.sugCrumb) addPool(s, cp[0], cp[1], POOL_R, 3, s.mods.sugCrumb, 0); } }   // v1.144.0 Crumble   // an eaten cube is gone
    // deaths and splits
    for (var j = s.bugs.length - 1; j >= 0; j--) {
      var d = s.bugs[j]; if (d.hp > 0) continue;
      var D = BUGS[d.t]; s.bugs.splice(j, 1); s.kills++;
      if (!d.eaten && !d.peppered) feast(s, d);   // v1.130.0 the Roach King's Feast (an eaten bug, or one in pepper, feeds nothing)
      if (!d.nog) earn(s, d.tier && !d.plain ? Math.round(D.gold * TIER_GOLD[d.tier]) : D.gold);   // v1.129.0 a Swarm extra pays nothing; an Elite Call one plain gold
      if (d.tier && !d.plain) s.tierCr += TIER_CR[d.tier];
      if (!d.nog && s.mods && s.mods.killGold) { s.killAcc += D.gold * s.mods.killGold; var kg = Math.floor(s.killAcc); earn(s, kg); s.killAcc -= kg; }
      if (D.boss && s.mods && s.mods.bossLife) s.lives += s.mods.bossLife;
      if (D.boss && s.mods && s.mods.cBossGold) earn(s, s.mods.cBossGold);   // v1.144.0 Boss Bounty
      death2(s, d);
      if (D.spray) spray(s, d);   // v1.149.0 a Bombardier sprays as it dies (not Wet, not eaten)
      s.fx.push({ k: 'pop', x: d.pos[0], y: d.pos[1], t: 0.3, boss: D.boss });
      if (d.killer && s.towers.indexOf(d.killer) >= 0) { var kb = d.killer.q == null ? baseAt(s, d.killer.c, d.killer.r) : null; if (kb && kb.k === 'coin' && !d.nog) { earn(s, BASES.coin.gold); s.fx.push({ k: 'coinPlus', x: d.pos[0], y: d.pos[1], v: BASES.coin.gold, t: 0.6 }); } }   // v1.128.0 a Coin Dish (v1.132.2: a +1 pop)
      (d.eaten ? [] : D.split || []).forEach(function (c, ci) { var kid = addBug(s, c, d.d - 0.18 * ci, d.scale, d.path, 0, d.hid); if (d.nog) kid.nog = 1; if (d.col && DATA.TINT_BUGS[c]) kid.col = d.col; });   // a Swarm extra's kids pay nothing too   // (an eaten bug leaves no kids)   // hidden kids stay hidden
    }
    if (s.lives <= 0) { s.lives = 0; s.over = true; s.running = false; return; }
    if (!s.queue.length && !s.bugs.length) {
      s.running = false; s.shots = []; s.stinks = []; s.towers.forEach(function (t) { t.flying = 0; t.webT = 0; t.gnawT = 0; t.graceT = 0; delete t.stopK; delete t.stopBy; delete t.gnawK; });   /* v1.149.0 a wave end frees every tower */ wavePay(s); waveEnd2(s);
      if (s.wave >= s.waves) { s.over = true; s.won = true; }
    }
  }

  // v1.149.0 a dying Bombardier: the `sprays` nearest towers within its spray stop (the cap and grace hold). Wet: it fizzles.
  function spray(s, d) {
    var D = BUGS[d.t]; if (d.eaten) return;
    if (d.wetT > 0) { s.fx.push({ k: 'fizzle', x: d.pos[0], y: d.pos[1], t: 0.4 }); return; }
    var R = disNum(d, 'sprayR'), hitT = [], nm = [];
    s.towers.filter(function (t) { return dist(towerPos(t), d.pos) <= R + 1e-9; }).sort(function (a, c) { return dist(towerPos(a), d.pos) - dist(towerPos(c), d.pos); })
      .slice(0, D.sprays).forEach(function (t) { if (stopTower(s, t, D.sprayT, 'spray', d)) { hitT.push(towerPos(t)); nm.push(TOWERS[t.k].name); } });
    s.fx.push({ k: 'bspray', x: d.pos[0], y: d.pos[1], r: R, pts: hitT, tn: nm.join(' and '), st: D.sprayT, t: 0.5 });
  }
  function waveGold(s, w) { return waveBonus(w) + ((s.mods && s.mods.waveGold) || 0); }
  // The boss of a wave (1-based), or null.
  // Bug Path review fix 10: a run's wave list (a Challenge on a stage with chWaves keeps its own list and health).
  function wavesOf(s) { var m = MAPS[s.map]; return (s.ch && m.chWaves) || m.waves; }
  function bossOf(mapId, w) {   // mapId: a stage, or a run (its own list)
    var g = ((typeof mapId === 'object' ? wavesOf(mapId) : MAPS[mapId].waves)[w - 1] || []).filter(function (x) { return BUGS[x[0]].boss; })[0];
    return g ? g[0] : null;
  }
  // Bug kinds that are new in wave w of a map (for the "New" note before a wave).
  function newKinds(mapId, w) {
    var seenK = {}, ws = typeof mapId === 'object' ? wavesOf(mapId) : MAPS[mapId].waves;
    for (var i = 0; i < Math.min(w - 1, ws.length); i++) ws[i].forEach(function (g) { seenK[g[0]] = 1; });
    return (ws[w - 1] || []).map(function (g) { return g[0]; }).filter(function (k) { return !seenK[k]; });
  }

  var BugPath = {
    FLY_SP: FLY_SP, PIN_AIR: PIN_AIR, STOP_CAP: STOP_CAP, GRACE: GRACE, stopTower: stopTower, canStop: canStop, stopCap: stopCap, nStopped: nStopped, stinkAt: stinkAt, ridesOf: ridesOf, lv: lv, disNum: disNum, ELITE_DIS: DATA.ELITE_DIS, DIS_AID: DIS_AID, DIS_WORLD: DATA.DIS_WORLD, RIDE_N: DATA.RIDE_N, FLY_T: FLY_T, WELL: WELL, WELL_MAX: WELL_MAX, keeperAt: keeperAt, lensAt: lensAt, quarterXY: quarterXY, towerPos: towerPos, runStats: runStats, lit: lit, litAt: litAt, DARK_CUT: DARK_CUT, WEB_T: WEB_T, COLS: COLS, ROWS: ROWS, HOP_D: HOP_D, PUSH_MAX: PUSH_MAX, DIG_T: DIG_T, DIG_D: DIG_D, DIG_END: DIG_END, WATER_SLOW: WATER_SLOW, canBuildOn: canBuild, onWater: onWater, LIVES: LIVES, GOLD: GOLD, TOWERS: TOWERS, FORKS: FORKS, FORK_TODAY: FORK_TODAY, LAMP_BIG: LAMP_BIG, glowAt: glowAt, hit: hit, addBug: addBug, tierPlan: tierPlan, roadsOf: DATA.roadsOf, flies: flies, AIMED: AIMED, setAim: setAim, TIER_HP: TIER_HP, TIER_GOLD: TIER_GOLD, TIER_CR: TIER_CR, AURA: AURA, AURA_R: AURA_R, STATUS: STATUS, COMBO: COMBO, COMBOS: DATA.COMBOS, HITS: DATA.HITS, TRAITS: DATA.TRAITS, TRAIT_NAME: DATA.TRAIT_NAME, BIG_X: BIG_X, NEEDLE_HIT: NEEDLE_HIT, NEEDLE_RATE: NEEDLE_RATE, NEEDLE_AIR: NEEDLE_AIR, ORDER: ORDER, BUGS: BUGS, MAPS: MAPS, MAP_IDS: MAP_IDS,
    SELL: SELL, HP_STEP: HP_STEP,
    WORLDS: WORLDS, TREE: TREE, BRANCHES: BRANCHES, ROW_COST: ROW_COST, ROW_COSTS: DATA.ROW_COSTS, rowCost: rowCost, treeSideOk: treeSideOk, RESPEC: RESPEC, STARS_TO_OPEN: STARS_TO_OPEN,
    TOWER_WORLD: TOWER_WORLD, KIT: KIT, REQUIRED: REQUIRED, required: required,
    wavesOf: wavesOf, canCall: canCall, earlyGold: earlyGold, callEarly: callEarly, EARLY_T: EARLY_T, EARLY_MAX: EARLY_MAX, worldOf: worldOf, worldOpen: worldOpen, worldStars: worldStars, starsOf: starsOf, crumbsOf: crumbsOf, heldWaves: heldWaves,
    STAR_CR: STAR_CR, starCr: starCr, newStars: newStars, worldStarCrLeft: worldStarCrLeft, starBackPay: starBackPay, MARK_BEST_CR: MARK_BEST_CR, markBest: markBest, newMarks: newMarks, markBackPay: markBackPay,
    treeMods: treeMods, treeSpent: treeSpent, treeKey: treeKey, canBuyRow: canBuyRow, buyRow: buyRow,
    flagSquares: flagSquares, canFlag: canFlag, moveFlag: moveFlag, setMix: setMix, MIXES: MIXES, FAC_BOSS: FAC_BOSS, FAC_REACH: FAC_REACH, FAC_GAP: FAC_GAP, FAC_MAX: FAC_MAX, RUSH_R: RUSH_R,
    pickSide: pickSide, aimOk: aimOk, canMove: canMove, moveTower: moveTower, lightR: lightR, baseCost: baseCost, placeX: placeX, respec: respec, respecBranch: respecBranch, branchSpent: branchSpent, owned: owned, kitOf: kitOf, bansOf: bansOf, keepBanned: keepBanned, BANS: DATA.BANS, costOf: costOf, inKit: inKit, waveGold: waveGold,
    hiddenNow: hiddenNow, inGrass: inGrass, MIRROR_SEE: MIRROR_SEE, HIDE_FROM: HIDE_FROM, WIN_X: WIN_X, WIN_T: WIN_T,
    honeyPay: honeyPay, candleOn: candleOn, burnIt: burnIt, cubeUp: cubeUp, CUBE_GAP: CUBE_GAP,
    ENVX: ENVX, BSQ: BSQ, sqOf: sqOf, buildCost: buildCost,
    waterSq: waterSq, onWaterSq: onWaterSq, baseAt: baseAt, canBase: canBase, placeBase: placeBase, sellBase: sellBase, baseSellValue: baseSellValue, ownedBases: ownedBases, kitAid: kitAid, lossTip: lossTip, fillGaps: fillGaps, KIT_AID: KIT_AID, snipeList: snipeList, BASES: BASES, BASE_ORDER: BASE_ORDER, WATER_T: WATER_T, WATER_BONUS: WATER_BONUS, LAND_T: LAND_T, LAND_GAP: LAND_GAP,
    newGame: newGame, stats: stats, towerAt: towerAt, canBuild: canBuild, build: build, upCost: upCost,
    gone: gone, hideAt: hideAt, auraKind: auraKind, auraR: auraR, auras: auras, elderOn: elderOn, AURAS: AURAS, ELDER: DATA.ELDER, sparkReach: sparkReach, upgrade: upgrade, atCap: atCap, sellValue: sellValue, sell: sell, startWave: startWave, cloneRun: cloneRun, queueOf: queueOf, packsOf: packsOf, packList: packList, PACK_FROM: PACK_FROM, GLUE_MARK: GLUE_MARK, waveList: waveList, step: step, posAt: posAt,
    dist: dist, seen: seen, waveBonus: waveBonus, bossOf: bossOf, newKinds: newKinds,
    wetBug: wetBug, TINTS: DATA.TINTS, TINT_BUGS: DATA.TINT_BUGS, THEMES: DATA.THEMES, THEME_INFO: DATA.THEME_INFO, themeAt: themeAt, tintX: TINTX,
    MARKS: DATA.MARKS, MARK_K: DATA.MARK_K, MARK_CR: DATA.MARK_CR, markCount: markCount, markSize: markSize, marksOpen: marksOpen, hasMark: hasMark, earn: earn, tierUp: tierUp
  };
  root.BugPath = BugPath;
  if (typeof module !== 'undefined' && module.exports) module.exports = BugPath;
  if (typeof module !== 'undefined' && module.exports) require('./save.js');   // Node: the save part adds itself to BugPath
  if (typeof module !== 'undefined' && module.exports) require('./data/words.js');   // v1.135.0 the short lines (BugPath.words)
  if (typeof module !== 'undefined' && module.exports) require('./challenge.js');   // v1.140.0 Challenge mode (after save.js: it wraps readSave)

})(typeof window !== 'undefined' ? window : globalThis);
