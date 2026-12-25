// Bug Path rules, part 2: a new game, tower stats, building, bases, kit aid, upgrades, aim, moving and selling. No DOM.
(function (root) {
  'use strict';
  var priv = root.BugPathData._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var bps = priv.st;
  var AIMED = priv.AIMED, BASES = priv.BASES, BASE_ORDER = priv.BASE_ORDER, BSQ = priv.BSQ, BUGS = priv.BUGS,
      COLS = priv.COLS, DATA = priv.DATA, ENVX = priv.ENVX, FORK_TODAY = priv.FORK_TODAY, GOLD = priv.GOLD,
      KIT = priv.KIT, LIVES = priv.LIVES, MAPS = priv.MAPS, ORDER = priv.ORDER, ROWS = priv.ROWS, SELL = priv.SELL,
      TOWERS = priv.TOWERS, WATER_T = priv.WATER_T, WIN_T = priv.WIN_T, WIN_X = priv.WIN_X, bansOf = priv.bansOf,
      buildLane = priv.buildLane, buildPath = priv.buildPath, crumbsOf = priv.crumbsOf, dist = priv.dist,
      lv = priv.lv, markSize = priv.markSize, owned = priv.owned, posAt = priv.posAt, required = priv.required,
      sideOk = priv.sideOk, towerPos = priv.towerPos, treeKey = priv.treeKey, treeMods = priv.treeMods,
      treeSideOk = priv.treeSideOk, upAt = priv.upAt, worldOf = priv.worldOf, worldOpen = priv.worldOpen;
  function facUp() { return priv.facUp.apply(this, arguments); }   // in a later part
  function queueOf() { return priv.queueOf.apply(this, arguments); }   // in a later part
  priv.aimOk = aimOk; priv.atCap = atCap; priv.towerCount = towerCount; priv.baseAt = baseAt; priv.baseCost = baseCost;
  priv.baseSellValue = baseSellValue; priv.build = build; priv.buildCost = buildCost; priv.canBase = canBase;
  priv.canBuild = canBuild; priv.canMove = canMove; priv.costOf = costOf; priv.cubeUp = cubeUp;
  priv.fillGaps = fillGaps; priv.inKit = inKit; priv.keeperAt = keeperAt; priv.kitAid = kitAid; priv.lensAt = lensAt;
  priv.lossTip = lossTip; priv.moveTower = moveTower; priv.newGame = newGame; priv.onWater = onWater;
  priv.onWaterSq = onWaterSq; priv.ownedBases = ownedBases; priv.placeBase = placeBase; priv.placeX = placeX;
  priv.sell = sell; priv.sellBase = sellBase; priv.sellValue = sellValue; priv.setAim = setAim; priv.sqOf = sqOf;
  priv.stats = stats; priv.towerAt = towerAt; priv.upCost = upCost; priv.upgrade = upgrade; priv.waterSq = waterSq;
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
  // v1.205.3 the towers that count: placed ones only. A Candy Press mini cube (t.mini) sits in s.towers mid-wave and
  // does not count; bases live in s.bases, never in s.towers.
  function towerCount(s) { var n = 0; for (var i = 0; i < s.towers.length; i++) if (!s.towers[i].mini) n++; return n; }
  function atCap(s) { return !!s.cap && towerCount(s) >= s.cap; }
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
  DATA.sideOk = sideOk; DATA.upAt = upAt; DATA.worldOf = worldOf; DATA.treeKey = treeKey; DATA.worldOpen = worldOpen; DATA.crumbsOf = crumbsOf; DATA.newGame = newGame; DATA.canBuild = canBuild; DATA.treeSideOk = treeSideOk;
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


  priv.DIS_AID = DIS_AID; priv.KIT_AID = KIT_AID;
})(typeof window !== 'undefined' ? window : globalThis);
