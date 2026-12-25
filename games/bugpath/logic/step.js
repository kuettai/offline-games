// Bug Path rules, part 6 (the last): one tick of play (step), wave gold, and the BugPath object. No DOM.
(function (root) {
  'use strict';
  var priv = root.BugPathData._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var bps = priv.st;
  var AIMED = priv.AIMED, AURA = priv.AURA, AURAS = priv.AURAS, AURA_R = priv.AURA_R, BASES = priv.BASES,
      BASE_ORDER = priv.BASE_ORDER, BIG_X = priv.BIG_X, BOSS_SLOW_T = priv.BOSS_SLOW_T, BRANCHES = priv.BRANCHES,
      BSQ = priv.BSQ, BUGS = priv.BUGS, CD_EPS = priv.CD_EPS, COLS = priv.COLS, COMBO = priv.COMBO,
      CUBE_GAP = priv.CUBE_GAP, DARK_CUT = priv.DARK_CUT, DATA = priv.DATA, DIG_D = priv.DIG_D,
      DIG_END = priv.DIG_END, DIG_T = priv.DIG_T, DIS_AID = priv.DIS_AID, EARLY_MAX = priv.EARLY_MAX,
      EARLY_T = priv.EARLY_T, ENVX = priv.ENVX, FAC_BOSS = priv.FAC_BOSS, FAC_GAP = priv.FAC_GAP,
      FAC_MAX = priv.FAC_MAX, FAC_REACH = priv.FAC_REACH, FLASH_T = priv.FLASH_T, FLY_SP = priv.FLY_SP,
      FLY_T = priv.FLY_T, FORKS = priv.FORKS, FORK_TODAY = priv.FORK_TODAY, GLUE_MARK = priv.GLUE_MARK,
      GOLD = priv.GOLD, GRACE = priv.GRACE, HIDE_FROM = priv.HIDE_FROM, HOP_D = priv.HOP_D, HP_STEP = priv.HP_STEP,
      KIT = priv.KIT, KIT_AID = priv.KIT_AID, LAMP_BIG = priv.LAMP_BIG, LAND_GAP = priv.LAND_GAP,
      LAND_T = priv.LAND_T, LIVES = priv.LIVES, MAPS = priv.MAPS, MAP_IDS = priv.MAP_IDS,
      MARK_BEST_CR = priv.MARK_BEST_CR, MIRROR_MAX = priv.MIRROR_MAX, MIRROR_SEE = priv.MIRROR_SEE,
      MIXES = priv.MIXES, NEEDLE_AIR = priv.NEEDLE_AIR, NEEDLE_HIT = priv.NEEDLE_HIT, NEEDLE_RATE = priv.NEEDLE_RATE,
      ORDER = priv.ORDER, PACK_FROM = priv.PACK_FROM, PIN_AIR = priv.PIN_AIR, POOL_R = priv.POOL_R,
      PUSH_MAX = priv.PUSH_MAX, REQUIRED = priv.REQUIRED, RESPEC = priv.RESPEC, ROWS = priv.ROWS,
      ROW_COST = priv.ROW_COST, RUSH_R = priv.RUSH_R, SELL = priv.SELL, SPLINTER_T = priv.SPLINTER_T,
      STAMP_REST = priv.STAMP_REST, STARS_TO_OPEN = priv.STARS_TO_OPEN, STAR_CR = priv.STAR_CR, STATUS = priv.STATUS,
      STOP_CAP = priv.STOP_CAP, TIER_CR = priv.TIER_CR, TIER_GOLD = priv.TIER_GOLD, TIER_HP = priv.TIER_HP,
      TINTX = priv.TINTX, TOWERS = priv.TOWERS, TOWER_WORLD = priv.TOWER_WORLD, TREE = priv.TREE,
      WATER_BONUS = priv.WATER_BONUS, WATER_SLOW = priv.WATER_SLOW, WATER_T = priv.WATER_T, WEB_T = priv.WEB_T,
      WELL = priv.WELL, WELL_MAX = priv.WELL_MAX, WIN_T = priv.WIN_T, WIN_X = priv.WIN_X, WORLDS = priv.WORLDS,
      addBug = priv.addBug, addPool = priv.addPool, aimOk = priv.aimOk, atCap = priv.atCap, towerCount = priv.towerCount, auraKind = priv.auraKind,
      auraR = priv.auraR, auras = priv.auras, bansOf = priv.bansOf, baseAt = priv.baseAt, baseCost = priv.baseCost,
      baseSellValue = priv.baseSellValue, beeGuard = priv.beeGuard, branchSpent = priv.branchSpent,
      bugById = priv.bugById, bugTick2 = priv.bugTick2, build = priv.build, buildCost = priv.buildCost,
      burnIt = priv.burnIt, buyRow = priv.buyRow, callEarly = priv.callEarly, canBase = priv.canBase,
      canBuild = priv.canBuild, canBuyRow = priv.canBuyRow, canCall = priv.canCall, canFlag = priv.canFlag,
      canMove = priv.canMove, canStop = priv.canStop, candleOn = priv.candleOn, cloneRun = priv.cloneRun,
      combo = priv.combo, costOf = priv.costOf, crew = priv.crew, crumbsOf = priv.crumbsOf, cubeUp = priv.cubeUp,
      death2 = priv.death2, digHits = priv.digHits, disNum = priv.disNum, dist = priv.dist, dot = priv.dot,
      earlyGold = priv.earlyGold, earn = priv.earn, elderOn = priv.elderOn, facMove = priv.facMove,
      facTick = priv.facTick, feast = priv.feast, fillGaps = priv.fillGaps, flagSquares = priv.flagSquares,
      flies = priv.flies, glowAt = priv.glowAt, glows = priv.glows, gone = priv.gone, hasMark = priv.hasMark,
      heldWaves = priv.heldWaves, hiddenNow = priv.hiddenNow, hideAt = priv.hideAt, hit = priv.hit,
      holdCap = priv.holdCap, honeyPay = priv.honeyPay, inGrass = priv.inGrass, inKit = priv.inKit,
      inkJump = priv.inkJump, keepBanned = priv.keepBanned, keeperAt = priv.keeperAt, kitAid = priv.kitAid,
      kitOf = priv.kitOf, landFlyers = priv.landFlyers, lensAt = priv.lensAt, lightR = priv.lightR, lit = priv.lit,
      litAt = priv.litAt, lossTip = priv.lossTip, lv = priv.lv, mark = priv.mark, markBackPay = priv.markBackPay,
      markBest = priv.markBest, markCount = priv.markCount, markSize = priv.markSize, marksOpen = priv.marksOpen,
      moveFlag = priv.moveFlag, moveTower = priv.moveTower, nStopped = priv.nStopped, newGame = priv.newGame,
      newMarks = priv.newMarks, newStars = priv.newStars, nextHide = priv.nextHide, onWater = priv.onWater,
      onWaterSq = priv.onWaterSq, owned = priv.owned, ownedBases = priv.ownedBases, packList = priv.packList,
      packsOf = priv.packsOf, pickSide = priv.pickSide, placeBase = priv.placeBase, placeX = priv.placeX,
      posAt = priv.posAt, push2 = priv.push2, pushTo = priv.pushTo, quarterXY = priv.quarterXY,
      queueOf = priv.queueOf, rearm = priv.rearm, required = priv.required, respec = priv.respec,
      respecBranch = priv.respecBranch, ridesOf = priv.ridesOf, rowCost = priv.rowCost, runStats = priv.runStats,
      secondWind = priv.secondWind, seen = priv.seen, sell = priv.sell, sellBase = priv.sellBase,
      sellValue = priv.sellValue, setAim = priv.setAim, setMix = priv.setMix, slowBy = priv.slowBy,
      snipeList = priv.snipeList, sparkReach = priv.sparkReach, spit = priv.spit, sqOf = priv.sqOf,
      starBackPay = priv.starBackPay, starCr = priv.starCr, starsOf = priv.starsOf, startWave = priv.startWave,
      stats = priv.stats, stinkAt = priv.stinkAt, stopCap = priv.stopCap, stopTower = priv.stopTower,
      sunGlass = priv.sunGlass, themeAt = priv.themeAt, tick2 = priv.tick2, tierPlan = priv.tierPlan,
      tierUp = priv.tierUp, towerAt = priv.towerAt, towerPos = priv.towerPos, treeKey = priv.treeKey,
      treeMods = priv.treeMods, treeSideOk = priv.treeSideOk, treeSpent = priv.treeSpent, upCost = priv.upCost,
      upgrade = priv.upgrade, waterSq = priv.waterSq, waveBonus = priv.waveBonus, waveEnd2 = priv.waveEnd2,
      waveList = priv.waveList, wavePay = priv.wavePay, wetBug = priv.wetBug, worldOf = priv.worldOf,
      worldOpen = priv.worldOpen, worldStarCrLeft = priv.worldStarCrLeft, worldStars = priv.worldStars;
  priv.waveGold = waveGold; priv.wavesOf = wavesOf;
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
    gone: gone, hideAt: hideAt, auraKind: auraKind, auraR: auraR, auras: auras, elderOn: elderOn, AURAS: AURAS, ELDER: DATA.ELDER, sparkReach: sparkReach, upgrade: upgrade, atCap: atCap, towerCount: towerCount, sellValue: sellValue, sell: sell, startWave: startWave, cloneRun: cloneRun, queueOf: queueOf, packsOf: packsOf, packList: packList, PACK_FROM: PACK_FROM, GLUE_MARK: GLUE_MARK, waveList: waveList, step: step, posAt: posAt,
    dist: dist, seen: seen, waveBonus: waveBonus, bossOf: bossOf, newKinds: newKinds,
    wetBug: wetBug, TINTS: DATA.TINTS, TINT_BUGS: DATA.TINT_BUGS, THEMES: DATA.THEMES, THEME_INFO: DATA.THEME_INFO, themeAt: themeAt, tintX: TINTX,
    MARKS: DATA.MARKS, MARK_K: DATA.MARK_K, MARK_CR: DATA.MARK_CR, markCount: markCount, markSize: markSize, marksOpen: marksOpen, hasMark: hasMark, earn: earn, tierUp: tierUp
  };
  root.BugPath = BugPath;
  if (typeof module !== 'undefined' && module.exports) module.exports = BugPath;
  if (typeof module !== 'undefined' && module.exports) require('../save.js');   // Node: the save part adds itself to BugPath
  if (typeof module !== 'undefined' && module.exports) require('../data/words.js');   // v1.135.0 the short lines (BugPath.words)
  if (typeof module !== 'undefined' && module.exports) require('../challenge.js');   // v1.140.0 Challenge mode (after save.js: it wraps readSave)

})(typeof window !== 'undefined' ? window : globalThis);
