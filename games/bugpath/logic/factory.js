// Bug Path rules, part 5: the Factory (a squad of toy soldiers at a flag). No DOM.
(function (root) {
  'use strict';
  var priv = root.BugPathData._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var bps = priv.st;
  var CD_EPS = priv.CD_EPS, POOL_R = priv.POOL_R, WATER_SLOW = priv.WATER_SLOW, addPool = priv.addPool,
      cubeUp = priv.cubeUp, dist = priv.dist, flies = priv.flies, gone = priv.gone, hideAt = priv.hideAt,
      hit = priv.hit, lv = priv.lv, posAt = priv.posAt, rearm = priv.rearm, seen = priv.seen, stats = priv.stats,
      towerAt = priv.towerAt, towerPos = priv.towerPos;
  priv.canFlag = canFlag; priv.facFill = facFill; priv.facMove = facMove; priv.facTick = facTick; priv.facUp = facUp;
  priv.flagSquares = flagSquares; priv.moveFlag = moveFlag; priv.setMix = setMix;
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

  priv.FAC_BOSS = FAC_BOSS; priv.FAC_GAP = FAC_GAP; priv.FAC_MAX = FAC_MAX; priv.FAC_REACH = FAC_REACH;
  priv.MIXES = MIXES; priv.RUSH_R = RUSH_R;
})(typeof window !== 'undefined' ? window : globalThis);
