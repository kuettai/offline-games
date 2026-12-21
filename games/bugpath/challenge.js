// Bug Path Challenge mode (v1.140.0, design offline-apps-design/bug-path-2/challenge, the user's rulings). A puzzle on
// each Desk stage: 6 set towers (no Pin, Stamp or Lamp) and a Magnifier base, tree off, 180 gold, 20 lives, no marks.
// Opens after 3 stars on the stage and owning every kit tower. A win: a silver flag (+20 Crumbs, once); a win with
// all 20 lives: a gold flag (+20 more, once). Hints: the proven plan's steps, 2 free, then 1 more after each lost try.
// Each plan is a test (tests/logic-bugpath.test.js): it must win with 20 lives, so a balance change that breaks a
// challenge fails. No DOM; adds itself to BugPath (loaded after save.js).
// v1.144.1 a tower limit a challenge (C.cap: towers on the board at once; bases do not count; a sell frees a slot).
// save.chal = { map: { f: 0 none | 1 silver | 2 gold, l: lost tries } }. A challenge run is never saved (no Continue).
(function (root) {
  'use strict';
  var BP = root.BugPath, DATA = root.BugPathData;
  // A plan step: [wave, act, c, r, tower or base, side]. Done in build time, before that wave starts.
  // act: b build, u upgrade (side on the last one; none = the tower's usual side), s sell, m a base.
  // The plans: offline-apps-design/bug-path-2/challenge/limit (v1.144.1: found by the search under each stage's tower
  // limit, cap; proven at gold on v1.144.0: the exact run and 200 late runs). v1.145.1 (thrown shots land later): Margin
  // adds [8,'u',1,8] (a beetle got out at 1 health on wave 8), proven again at gold; the other 4 still win at gold.
  // v1.147.1 (Inked bugs do not heal): Burn line adds [20,'u',4,8] (the Hive Queen split sooner, 6 lives out), proven at gold.
  var CH = {
    1: { name: 'Burn line', kit: ['tack', 'sugar', 'candle', 'ink', 'sprinkler', 'sling'], bases: ['mag'],
         job: { tack: 'x1.5 on chewers', sugar: 'stops bugs', candle: 'shots burn', ink: 'splash', sprinkler: 'pushes back', sling: 'hits flyers' },
         lean: [2, 0.9], cap: 13, plan: [[1,'b',1,9,'sugar'], [1,'b',3,5,'sling'], [2,'b',4,4,'ink'], [2,'b',2,2,'tack'], [4,'b',3,4,'sling'], [6,'b',2,7,'candle'], [6,'b',0,2,'sprinkler'], [7,'m',3,7,'mag'], [7,'b',3,7,'ink'], [8,'u',4,4], [9,'u',4,4,0,'b'], [9,'b',0,0,'tack'], [10,'b',2,4,'ink'], [11,'u',3,7], [11,'u',3,4], [11,'u',2,4], [12,'b',3,2,'ink'], [13,'u',3,4,0,'b'], [13,'b',4,8,'sling'], [14,'b',2,8,'sprinkler'], [14,'u',3,7,0,'a'], [15,'u',0,2], [15,'u',2,4,0,'b'], [16,'s',1,9], [16,'u',0,2,0,'a'], [16,'u',3,2], [16,'u',2,8], [16,'u',0,0], [17,'u',2,8,0,'a'], [17,'b',4,5,'tack'], [17,'u',3,2,0,'a'], [18,'u',0,0,0,'b'], [18,'u',3,5], [19,'u',4,5], [19,'u',3,5,0,'a'], [19,'u',4,5,0,'a'], [20,'s',2,2], [20,'b',2,1,'ink'], [20,'u',2,1], [20,'u',2,1,0,'a'], [20,'u',4,8]] },
    2: { name: 'Soak and zap', kit: ['barrel', 'rod', 'glue', 'pepper', 'trap', 'honey'], bases: ['mag'],
         job: { barrel: 'makes Wet', rod: 'x2 on Wet', glue: 'holds', pepper: 'no heals', trap: 'hits hidden', honey: 'pays gold' },
         lean: [12, 0.2], cap: 5, plan: [[1,'b',4,3,'rod'], [2,'b',4,2,'barrel'], [3,'u',4,2], [3,'u',4,2,0,'a'], [4,'b',4,5,'glue'], [5,'b',3,3,'rod'], [6,'b',2,5,'glue'], [6,'m',3,2,'mag'], [6,'s',4,5], [6,'b',0,3,'honey'], [7,'s',2,5], [7,'b',3,2,'rod'], [8,'u',3,2], [9,'u',4,3], [10,'u',3,3], [11,'u',3,3,0,'b'], [12,'s',4,2], [12,'b',2,4,'trap'], [12,'u',4,3,0,'b'], [12,'u',3,2,0,'b'], [13,'s',2,4], [13,'b',2,8,'pepper'], [14,'s',2,8], [14,'b',3,7,'rod'], [15,'u',3,7], [15,'u',3,7,0,'a'], [19,'s',0,3], [19,'b',4,4,'glue'], [20,'u',4,4], [20,'u',4,4,0,'b']] },
    3: { name: 'Fire at the fork', kit: ['torch', 'fan', 'flytrap', 'sling', 'pepper', 'ink'], bases: ['mag'],
         job: { torch: 'x2 on Oiled', fan: 'pushes flyers', flytrap: 'eats one', sling: 'hits flyers', pepper: 'no heals', ink: 'splash' },
         lean: [12, 0.3], cap: 7, plan: [[1,'b',4,6,'ink'], [2,'b',2,6,'torch'], [3,'b',3,4,'sling'], [4,'b',2,4,'sling'], [5,'b',4,9,'flytrap'], [5,'s',4,9], [5,'b',2,7,'fan'], [6,'b',4,9,'pepper'], [6,'m',4,7,'mag'], [7,'s',4,9], [7,'b',4,7,'torch'], [8,'b',4,4,'pepper'], [9,'u',4,7], [10,'u',2,6], [10,'u',4,6], [11,'u',4,7,0,'a'], [12,'u',3,4], [12,'u',2,6,0,'a'], [13,'u',4,6,0,'b'], [14,'u',3,4,0,'b'], [15,'s',2,7], [15,'b',5,6,'sling'], [16,'s',3,4], [16,'b',4,9,'flytrap'], [18,'s',4,9], [18,'b',2,7,'torch'], [18,'u',2,7], [18,'u',2,7,0,'b'], [19,'s',4,4], [19,'b',4,9,'fan'], [20,'u',4,9]] },
    4: { name: 'The keeper', kit: ['honey', 'tack', 'trap', 'sling', 'barrel', 'glue'], bases: ['mag'],
         job: { honey: 'pays gold', tack: 'cheap hits', trap: 'hits hidden', sling: 'hits flyers', barrel: 'makes Wet', glue: 'holds' },
         lean: [5, 0.4], cap: 6, plan: [[1,'b',0,10,'honey'], [1,'b',2,7,'sling'], [1,'b',4,2,'tack'], [2,'b',1,8,'sling'], [3,'b',1,0,'tack'], [3,'b',1,2,'tack'], [4,'m',1,1,'mag'], [4,'u',4,2], [5,'s',0,10], [5,'b',1,1,'tack'], [6,'s',1,0], [6,'b',6,5,'trap'], [6,'s',6,5], [6,'b',1,3,'barrel'], [6,'u',4,2,0,'b'], [6,'u',1,1], [6,'u',1,1,0,'a'], [7,'s',1,3], [7,'b',2,8,'glue'], [8,'u',2,7], [8,'u',1,8], [9,'u',2,8], [9,'u',2,8,0,'a'], [10,'s',4,2], [10,'b',1,7,'sling'], [11,'s',1,2]] },
    5: { name: 'Hold the boss', kit: ['sugar', 'trap', 'ink', 'rod', 'pepper', 'flytrap'], bases: ['mag'],
         job: { sugar: 'stops bugs', trap: 'big bite', ink: 'splash', rod: 'big bolt', pepper: 'no heals', flytrap: 'eats one' },
         lean: [15, 0.2], cap: 6, plan: [[1,'b',2,1,'ink'], [2,'b',2,3,'rod'], [3,'b',5,7,'sugar'], [4,'u',2,1], [4,'u',5,7], [5,'b',4,8,'trap'], [6,'b',2,4,'rod'], [7,'u',5,7,0,'b'], [8,'b',0,4,'pepper'], [9,'u',2,1,0,'a'], [10,'u',2,4], [11,'u',2,4,0,'b'], [11,'m',4,7,'mag'], [12,'s',0,4], [12,'b',4,7,'ink'], [13,'m',3,3,'mag'], [13,'u',2,3], [13,'u',2,3,0,'a'], [13,'u',4,7], [14,'s',4,7], [14,'b',3,3,'rod'], [14,'s',4,8], [14,'b',4,6,'flytrap'], [15,'u',3,3], [15,'u',3,3,0,'b'], [15,'u',4,6], [15,'u',4,6,0,'b'], [16,'s',5,7], [16,'b',5,6,'trap'], [17,'s',5,6], [17,'b',3,7,'rod'], [19,'s',2,1], [19,'b',5,7,'sugar'], [20,'u',5,7], [20,'u',5,7,0,'a']] }
  };
  var CH_CR = 20, CH_HINTS = 2, CH_GOLD = 180, CH_LIVES = 20;

  function challengeOf(m) { return CH[m] || null; }
  function chSave(save, m) { return (save.chal && save.chal[m]) || { f: 0, l: 0 }; }
  function chFlag(save, m) { return chSave(save, m).f || 0; }
  // The kit towers (and bases) the save does not own yet.
  function chNeed(save, m) {
    var C = CH[m], own = BP.owned(save), ob = BP.ownedBases(save);
    return C.kit.filter(function (k) { return own.indexOf(k) < 0; }).concat(C.bases.filter(function (b) { return ob.indexOf(b) < 0; }));
  }
  // gold | silver | open | stars (3 stars first) | towers (own the kit first); null: no challenge on this stage.
  function chState(save, m) {
    if (!CH[m]) return null;
    var f = chFlag(save, m);
    if (f) return f >= 2 ? 'gold' : 'silver';
    if (!BP.unlocked(save, m) || BP.starsOf(save.best[m]) < 3) return 'stars';
    return chNeed(save, m).length ? 'towers' : 'open';
  }
  function chOpen(save, m) { var st = chState(save, m); return st === 'open' || st === 'silver' || st === 'gold'; }
  // A challenge run: tree off, the set kit, 180 gold, 20 lives, no marks. s.ch = the stage; s.chBases = the bases it may use.
  function newChallenge(m) {
    var C = CH[m], s = BP.newGame(m, { tree: {}, kit: C.kit.slice(), gold: CH_GOLD, lives: CH_LIVES, mk: 0 });
    s.ch = m; s.chBases = C.bases.slice(); s.cap = C.cap; if (C.lean) s.lean = C.lean.slice(); return s;
  }
  // Hints open: 2, and 1 more for each lost try, up to the plan's length.
  function chHints(save, m) { return Math.min(CH[m].plan.length, CH_HINTS + (chSave(save, m).l || 0)); }
  // Do plan step st on run s (in build time). True when it worked.
  function chApply(s, st) {
    var a = st[1], c = st[2], r = st[3];
    if (a === 'b') return !!BP.build(s, st[4], c, r);
    if (a === 'm') return !!BP.placeBase(s, st[4], c, r);
    var t = s.towers.filter(function (x) { return x.c === c && x.r === r && x.q == null; })[0];
    if (!t) return false;
    if (a === 'u') return !!BP.upgrade(s, t, st[5] || undefined);
    if (a === 's') { BP.sell(s, t); return true; }
    return false;
  }
  // Play a whole plan from the start (the logic test; the plan's proof). Returns the finished run.
  function chPlay(m, plan) {
    var s = newChallenge(m), steps = (plan || CH[m].plan).slice(), guard = 0;
    while (!s.over && guard++ < 100) {
      while (steps.length && steps[0][0] <= s.wave + 1) { if (!chApply(s, steps.shift())) { s.chFail = 1; return s; } }
      BP.startWave(s);
      while (s.running && !s.over && s.time < 5000) BP.step(s, 0.05);
      if (s.time >= 5000) break;
    }
    return s;
  }
  // Hint n (0-based) in words and where: { w, a, c, r, k, text, up, side }. The tower at a square is read from the plan
  // itself (not the run), so the words stay right when the player built something else.
  var AN = /^[AEIOU]/;
  function an(nm) { return (AN.test(nm) ? 'an ' : 'a ') + nm; }
  function chHint(m, n) {
    var P = CH[m].plan, at = {}, i;
    if (!P[n]) return null;
    for (i = 0; i < n; i++) {
      var p = P[i], q = p[2] + ',' + p[3];
      if (p[1] === 'b') at[q] = { k: p[4], lvl: 0 }; else if (p[1] === 'u' && at[q]) at[q].lvl++; else if (p[1] === 's') delete at[q];
    }
    var st = P[n]; if (!st) return null;
    var key = st[2] + ',' + st[3], cur = at[key], when = 'Before wave ' + st[0] + ': ', h = { w: st[0], a: st[1], c: st[2], r: st[3], k: st[1] === 'b' || st[1] === 'm' ? st[4] : cur && cur.k };
    if (st[1] === 'b') h.text = when + an(DATA.TOWERS[st[4]].name) + ' here.';
    else if (st[1] === 'm') h.text = when + an(DATA.BASES[st[4]].name) + ' base here. It sees hidden bugs.';
    else if (st[1] === 's') h.text = when + 'sell this ' + DATA.TOWERS[cur.k].name + '. That frees a slot and gold.';   // v1.144.1 (the tower limit)
    else { var T = DATA.TOWERS[cur.k], u = cur.lvl === 1 ? DATA.FORKS[cur.k][st[5] || DATA.FORK_TODAY[cur.k]] : T.ups[0]; h.up = cur.lvl + 1; h.side = cur.lvl === 1 ? st[5] || DATA.FORK_TODAY[cur.k] : null; h.text = when + 'upgrade this ' + T.name + ': ' + u.name + '.'; }
    return h;
  }
  // A finished challenge run pays once (s.chPaid): a win sets the flag (silver, or gold with all 20 lives) and pays
  // 20 Crumbs for each new flag tier; a loss adds a lost try (1 more hint). Returns { tier, old, crumbs, hint }.
  function payChallenge(save, s) {
    if (!s.ch || s.chPaid || !s.over) return null;
    s.chPaid = 1;
    var m = s.ch, cur = chSave(save, m), out = { tier: 0, old: cur.f || 0, crumbs: 0, hint: false };
    save.chal = save.chal || {};
    var rec = save.chal[m] = { f: cur.f || 0, l: cur.l || 0 };
    if (s.won) {
      out.tier = s.lives >= CH_LIVES ? 2 : 1;
      if (out.tier > rec.f) { out.crumbs = CH_CR * (out.tier - rec.f); rec.f = out.tier; save.crumbs += out.crumbs; }
    } else {
      var before = chHints(save, m); rec.l = Math.min(99, rec.l + 1); out.hint = chHints(save, m) > before;
    }
    return out;
  }
  function chCount(save) { var n = { gold: 0, silver: 0, open: 0 }; Object.keys(CH).forEach(function (m) { var st = chState(save, +m); if (n[st] != null) n[st]++; }); return n; }
  // save.chal from any stored value: Desk challenge stages only, f 0-2, l 0-99.
  function cleanChal(o) {
    var out = null; if (!o || typeof o !== 'object') return out;
    Object.keys(CH).forEach(function (m) {
      var v = o[m]; if (!v || typeof v !== 'object') return;
      var f = Math.floor(+v.f), l = Math.floor(+v.l); f = f >= 0 && f <= 2 ? f : 0; l = l >= 0 && l <= 99 ? l : 0;
      if (f || l) { out = out || {}; out[m] = { f: f, l: l }; }
    });
    return out;
  }
  var rs = BP.readSave;
  BP.readSave = function (raw) {
    var out = rs(raw), o = raw;
    if (typeof raw === 'string') { try { o = JSON.parse(raw); } catch (e) { o = null; } }
    var c = o && o.v === 2 ? cleanChal(o.chal) : null; if (c) out.chal = c;
    return out;
  };
  // 'From wave 12: 20% gold' (the sheet, the run's toast)
  function chLeanSay(C) { return C.lean ? 'From wave ' + C.lean[0] + ': ' + Math.round(C.lean[1] * 100) + '% gold' : ''; }
  BP.chLeanSay = chLeanSay;
  BP.CHALLENGES = CH; BP.CH_CR = CH_CR; BP.CH_HINTS = CH_HINTS; BP.CH_GOLD = CH_GOLD;
  BP.challengeOf = challengeOf; BP.chState = chState; BP.chOpen = chOpen; BP.chNeed = chNeed; BP.chFlag = chFlag; BP.chCount = chCount;
  BP.newChallenge = newChallenge; BP.chHints = chHints; BP.chApply = chApply; BP.chPlay = chPlay; BP.chHint = chHint; BP.payChallenge = payChallenge;
})(typeof window !== 'undefined' ? window : globalThis);
