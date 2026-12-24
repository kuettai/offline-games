// Bug Path rules (no DOM). Bugs walk a fixed path to your store; towers beside the path stop them.
// Hold every wave of a map to win it. Units: tiles and seconds. A tile centre is (c + 0.5, r + 0.5).
// The numbers live in data/ (towers, bugs, worlds, tree); the save in save.js. Used by ui/, tests/logic-bugpath.test.js
// and tools/bugpath-sim.js. In Node, requiring this file loads data/ and save.js too (the same BugPath object).
//
// Part 1 of the rules (games/bugpath/logic/, in load order; see CODE-STRUCTURE.md): sizes, tree rows, stars,
// marks, the kit, bans, the path and its geometry.
(function (root) {
  'use strict';
  var priv = {};   // names shared between the rule parts (CODE-STRUCTURE.md); BugPathData._p once part 1 has run
  var bps = priv.st = {};   // values more than one part reads and some part changes
  priv.bansOf = bansOf; priv.branchSpent = branchSpent; priv.buildLane = buildLane; priv.buildPath = buildPath;
  priv.buyRow = buyRow; priv.canBuyRow = canBuyRow; priv.crumbsOf = crumbsOf; priv.digHits = digHits;
  priv.dist = dist; priv.earn = earn; priv.gone = gone; priv.hasMark = hasMark; priv.heldWaves = heldWaves;
  priv.hideAt = hideAt; priv.keepBanned = keepBanned; priv.kitOf = kitOf; priv.lv = lv;
  priv.markBackPay = markBackPay; priv.markBest = markBest; priv.markCount = markCount; priv.markSize = markSize;
  priv.marksOpen = marksOpen; priv.newMarks = newMarks; priv.newStars = newStars; priv.nextHide = nextHide;
  priv.owned = owned; priv.pickSide = pickSide; priv.posAt = posAt; priv.pushTo = pushTo; priv.quarterXY = quarterXY;
  priv.required = required; priv.respec = respec; priv.respecBranch = respecBranch; priv.rowCost = rowCost;
  priv.sideOk = sideOk; priv.starBackPay = starBackPay; priv.starCr = starCr; priv.starsOf = starsOf;
  priv.towerPos = towerPos; priv.treeKey = treeKey; priv.treeMods = treeMods; priv.treeSideOk = treeSideOk;
  priv.treeSpent = treeSpent; priv.upAt = upAt; priv.waveBonus = waveBonus; priv.worldOf = worldOf;
  priv.worldOpen = worldOpen; priv.worldStarCrLeft = worldStarCrLeft; priv.worldStars = worldStars;
  // Node (tests, tools/bugpath-sim.js): the data files first; in the page index.html loads them before this file.
  if (typeof module !== 'undefined' && module.exports && !(root.BugPathData && root.BugPathData.TREE)) { require('../data/towers.js'); require('../data/effects.js'); require('../data/bugs.js'); require('../data/worlds.js'); require('../data/themes.js'); require('../data/tree.js'); }
  var DATA = root.BugPathData = root.BugPathData || {};
  var FORKS = DATA.FORKS, FORK_TODAY = DATA.FORK_TODAY, TOWERS = DATA.TOWERS, ORDER = DATA.ORDER, NEEDLE_HIT = DATA.NEEDLE_HIT, NEEDLE_RATE = DATA.NEEDLE_RATE, NEEDLE_AIR = DATA.NEEDLE_AIR, BUGS = DATA.BUGS, WORLDS = DATA.WORLDS, STARS_TO_OPEN = DATA.STARS_TO_OPEN, TOWER_WORLD = DATA.TOWER_WORLD, REQUIRED = DATA.REQUIRED, KIT = DATA.KIT, MAPS = DATA.MAPS, MAP_IDS = DATA.MAP_IDS, BRANCHES = DATA.BRANCHES, TREE = DATA.TREE, LAMP_BIG = DATA.LAMP_BIG, STATUS = DATA.STATUS, AIMED = DATA.AIMED, COMBO = DATA.COMBO, BIG_X = DATA.BIG_X, AURAS = DATA.AURAS, WATER_T = DATA.WATER_T, WATER_BONUS = DATA.WATER_BONUS, GLUE_MARK = DATA.GLUE_MARK, BASES = DATA.BASES, BASE_ORDER = DATA.BASE_ORDER, ROW_COST = DATA.ROW_COST, RESPEC = DATA.RESPEC;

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


  priv.AIMED = AIMED; priv.AURAS = AURAS; priv.BASES = BASES; priv.BASE_ORDER = BASE_ORDER; priv.BIG_X = BIG_X;
  priv.BRANCHES = BRANCHES; priv.BSQ = BSQ; priv.BUGS = BUGS; priv.COLS = COLS; priv.COMBO = COMBO;
  priv.DARK_CUT = DARK_CUT; priv.DATA = DATA; priv.DIG_D = DIG_D; priv.DIG_END = DIG_END; priv.DIG_T = DIG_T;
  priv.ENVX = ENVX; priv.FORKS = FORKS; priv.FORK_TODAY = FORK_TODAY; priv.GLUE_MARK = GLUE_MARK; priv.GOLD = GOLD;
  priv.GRACE = GRACE; priv.HIDE_BOSS = HIDE_BOSS; priv.HIDE_FROM = HIDE_FROM; priv.HOP_D = HOP_D;
  priv.HP_STEP = HP_STEP; priv.KIT = KIT; priv.LAMP_BIG = LAMP_BIG; priv.LIVES = LIVES; priv.MAPS = MAPS;
  priv.MAP_IDS = MAP_IDS; priv.MARK_BEST_CR = MARK_BEST_CR; priv.MIRROR_MAX = MIRROR_MAX;
  priv.NEEDLE_AIR = NEEDLE_AIR; priv.NEEDLE_HIT = NEEDLE_HIT; priv.NEEDLE_RATE = NEEDLE_RATE; priv.ORDER = ORDER;
  priv.PIN_AIR = PIN_AIR; priv.PUSH_MAX = PUSH_MAX; priv.REQUIRED = REQUIRED; priv.RESPEC = RESPEC; priv.ROWS = ROWS;
  priv.ROW_COST = ROW_COST; priv.SELL = SELL; priv.STARS_TO_OPEN = STARS_TO_OPEN; priv.STAR_CR = STAR_CR;
  priv.STATUS = STATUS; priv.STOP_CAP = STOP_CAP; priv.TOWERS = TOWERS; priv.TOWER_WORLD = TOWER_WORLD;
  priv.TREE = TREE; priv.WATER_BONUS = WATER_BONUS; priv.WATER_SLOW = WATER_SLOW; priv.WATER_T = WATER_T;
  priv.WEB_T = WEB_T; priv.WELL = WELL; priv.WELL_MAX = WELL_MAX; priv.WIN_T = WIN_T; priv.WIN_X = WIN_X;
  priv.WORLDS = WORLDS;

  Object.defineProperty(DATA, '_p', { value: priv });   // not enumerable: BugPathData's keys are as before
})(typeof window !== 'undefined' ? window : globalThis);
