// Bug Path rules, part 4: Elders, auras, light, hidden bugs, hits, stops, and the trees v2 helpers. No DOM.
(function (root) {
  'use strict';
  var priv = root.BugPathData._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var bps = priv.st;
  var AURAS = priv.AURAS, BASES = priv.BASES, BIG_X = priv.BIG_X, BUGS = priv.BUGS, COMBO = priv.COMBO,
      DATA = priv.DATA, ENVX = priv.ENVX, GLUE_MARK = priv.GLUE_MARK, LAMP_BIG = priv.LAMP_BIG,
      PIN_AIR = priv.PIN_AIR, PUSH_MAX = priv.PUSH_MAX, STATUS = priv.STATUS, STOP_CAP = priv.STOP_CAP,
      TIER_HP = priv.TIER_HP, TINTX = priv.TINTX, TOWERS = priv.TOWERS, WATER_BONUS = priv.WATER_BONUS,
      WATER_T = priv.WATER_T, WELL = priv.WELL, WELL_MAX = priv.WELL_MAX, baseAt = priv.baseAt, dist = priv.dist,
      gone = priv.gone, lensAt = priv.lensAt, lv = priv.lv, onWaterSq = priv.onWaterSq, placeX = priv.placeX,
      posAt = priv.posAt, pushTo = priv.pushTo, stats = priv.stats, towerPos = priv.towerPos, worldOf = priv.worldOf;
  priv.addBug = addBug; priv.addPool = addPool; priv.auraKind = auraKind; priv.auraR = auraR; priv.auras = auras;
  priv.beeGuard = beeGuard; priv.bugById = bugById; priv.bugTick2 = bugTick2; priv.burnIt = burnIt;
  priv.canStop = canStop; priv.candleOn = candleOn; priv.combo = combo; priv.crew = crew; priv.death2 = death2;
  priv.disNum = disNum; priv.dot = dot; priv.elderOn = elderOn; priv.feast = feast; priv.flies = flies;
  priv.glowAt = glowAt; priv.glows = glows; priv.hiddenNow = hiddenNow; priv.hit = hit; priv.holdCap = holdCap;
  priv.honeyPay = honeyPay; priv.inGrass = inGrass; priv.inkJump = inkJump; priv.landFlyers = landFlyers;
  priv.lightR = lightR; priv.lit = lit; priv.litAt = litAt; priv.mark = mark; priv.nStopped = nStopped;
  priv.oilCan = oilCan; priv.push2 = push2; priv.rearm = rearm; priv.runStats = runStats;
  priv.secondWind = secondWind; priv.seen = seen; priv.slowBy = slowBy; priv.snipeList = snipeList;
  priv.sparkReach = sparkReach; priv.spit = spit; priv.stinkAt = stinkAt; priv.stopCap = stopCap;
  priv.stopTower = stopTower; priv.sunGlass = sunGlass; priv.tick2 = tick2; priv.waveEnd2 = waveEnd2;
  priv.wetBug = wetBug;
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
  bps.SAVER_MAX = 15; var BOSS_SLOW_T = 5, WIND_AT = 5, STAMP_REST = 3, SPLINTER_R = 0.4, SPLINTER_T = 8, POOL_R = 0.6, FLASH_T = 2, SUN_NEAR = 2.5;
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


  priv.BOSS_SLOW_T = BOSS_SLOW_T; priv.CD_EPS = CD_EPS; priv.CUBE_GAP = CUBE_GAP; priv.FLASH_T = FLASH_T;
  priv.FLY_SP = FLY_SP; priv.FLY_T = FLY_T; priv.LAND_GAP = LAND_GAP; priv.LAND_T = LAND_T;
  priv.MIRROR_SEE = MIRROR_SEE; priv.POOL_R = POOL_R; priv.SPLINTER_T = SPLINTER_T; priv.STAMP_REST = STAMP_REST;
})(typeof window !== 'undefined' ? window : globalThis);
