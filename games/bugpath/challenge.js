// Bug Path Challenge mode (v1.140.0, design offline-apps-design/bug-path-2/challenge, the user's rulings). A puzzle on
// each Desk stage: 6 set towers (no Pin, Stamp or Lamp) and a Magnifier base, tree off, 180 gold, 20 lives, no marks.
// Opens after 3 stars on the stage and owning every kit tower. A win: a silver flag (+20 Crumbs, once); a win with
// all 20 lives: a gold flag (+20 more, once). Hints: the proven plan's steps, 2 free, then 1 more after each lost try.
// Each plan is a test (tests/logic-bugpath.test.js): it must win with 20 lives, so a balance change that breaks a
// challenge fails. No DOM; adds itself to BugPath (loaded after save.js).
// save.chal = { map: { f: 0 none | 1 silver | 2 gold, l: lost tries } }. A challenge run is never saved (no Continue).
(function (root) {
  'use strict';
  var BP = root.BugPath, DATA = root.BugPathData;
  // A plan step: [wave, act, c, r, tower or base, side]. Done in build time, before that wave starts.
  // act: b build, u upgrade (side on the last one; none = the tower's usual side), s sell, m a base.
  // The plans: offline-apps-design/bug-path-2/challenge/proofs (found by the search, proven on v1.139.0).
  var CH = {
    1: { name: 'Burn line', kit: ['tack', 'sugar', 'candle', 'ink', 'sprinkler', 'sling'], bases: ['mag'],
         job: { tack: 'x1.5 on chewers', sugar: 'stops bugs', candle: 'shots burn', ink: 'splash', sprinkler: 'pushes back', sling: 'hits flyers' },
         plan: [[1, 'b', 4, 5, 'ink'], [2, 'b', 3, 4, 'sling'], [2, 'b', 0, 0, 'tack'], [3, 'b', 4, 4, 'candle'], [3, 'b', 5, 9, 'sugar'], [4, 'b', 0, 1, 'tack'], [5, 'u', 0, 0], [6, 'u', 0, 1], [6, 'b', 2, 5, 'sling'], [7, 'm', 2, 8, 'mag'], [7, 'b', 2, 8, 'ink'], [8, 'b', 1, 9, 'sugar'], [8, 'u', 2, 8], [8, 'u', 0, 1, 0, 'a'], [9, 'u', 2, 8, 0, 'b'], [10, 'b', 3, 8, 'sling'], [10, 'b', 3, 2, 'sling'], [11, 'b', 2, 1, 'sling'], [11, 'b', 2, 0, 'tack'], [11, 'u', 4, 5], [12, 'b', 2, 4, 'tack'], [12, 'b', 0, 2, 'candle'], [12, 'b', 2, 2, 'sling'], [13, 'b', 3, 5, 'sprinkler'], [13, 'b', 1, 4, 'sling'], [14, 'b', 3, 7, 'sling'], [15, 'u', 4, 4], [15, 'b', 0, 7, 'ink'], [15, 'b', 4, 8, 'sling'], [16, 'u', 4, 4, 0, 'b'], [16, 'u', 0, 7], [17, 'b', 1, 5, 'sling'], [17, 'b', 4, 10, 'sprinkler'], [17, 'b', 2, 10, 'ink'], [18, 'b', 4, 2, 'ink'], [18, 'u', 0, 7, 0, 'a'], [19, 'u', 4, 5, 0, 'b']] },
    2: { name: 'Soak and zap', kit: ['barrel', 'rod', 'glue', 'pepper', 'trap', 'honey'], bases: ['mag'],
         job: { barrel: 'makes Wet', rod: 'x2 on Wet', glue: 'holds', pepper: 'no heals', trap: 'hits hidden', honey: 'pays gold' },
         plan: [[1, 'b', 4, 3, 'rod'], [2, 'b', 4, 5, 'pepper'], [3, 'b', 2, 5, 'glue'], [4, 'b', 1, 6, 'trap'], [5, 'b', 6, 10, 'honey'], [6, 'b', 2, 8, 'barrel'], [6, 'b', 4, 4, 'glue'], [6, 'b', 4, 6, 'barrel'], [7, 'u', 4, 6], [8, 'm', 3, 7, 'mag'], [8, 'b', 3, 7, 'rod'], [9, 'b', 2, 4, 'trap'], [9, 'b', 4, 7, 'rod'], [10, 'u', 4, 4], [10, 'u', 3, 7], [11, 'b', 2, 3, 'rod'], [12, 'u', 3, 7, 0, 'b'], [13, 'u', 2, 5]] },
    3: { name: 'Fire at the fork', kit: ['torch', 'fan', 'flytrap', 'sling', 'pepper', 'ink'], bases: ['mag'],
         job: { torch: 'x2 on Oiled', fan: 'pushes flyers', flytrap: 'eats one', sling: 'hits flyers', pepper: 'no heals', ink: 'splash' },
         plan: [[1, 'b', 4, 6, 'torch'], [2, 'b', 2, 4, 'ink'], [3, 'b', 4, 7, 'fan'], [4, 'b', 2, 6, 'torch'], [5, 'b', 3, 3, 'sling'], [6, 'b', 4, 4, 'sling'], [7, 'm', 2, 7, 'mag'], [7, 'b', 2, 7, 'ink'], [8, 'u', 2, 7], [9, 'u', 2, 7, 0, 'b'], [10, 'u', 4, 4], [10, 'b', 3, 9, 'pepper'], [11, 'u', 4, 6], [11, 'b', 5, 7, 'flytrap'], [12, 'b', 4, 9, 'torch'], [12, 'b', 1, 7, 'sling'], [13, 'u', 4, 4, 0, 'b'], [13, 'b', 2, 8, 'sling'], [14, 'u', 4, 6, 0, 'a'], [15, 'b', 2, 3, 'sling'], [15, 'm', 3, 4, 'mag'], [16, 'b', 3, 4, 'torch'], [16, 'u', 2, 4], [16, 'b', 6, 9, 'pepper'], [17, 'b', 6, 7, 'torch'], [17, 'b', 5, 6, 'sling'], [18, 'u', 2, 6], [19, 'u', 4, 9], [19, 'u', 3, 4], [20, 'u', 3, 4, 0, 'b']] },
    4: { name: 'The keeper', kit: ['honey', 'tack', 'trap', 'sling', 'barrel', 'glue'], bases: ['mag'],
         job: { honey: 'pays gold', tack: 'cheap hits', trap: 'hits hidden', sling: 'hits flyers', barrel: 'makes Wet', glue: 'holds' },
         plan: [[1, 'b', 0, 10, 'honey'], [1, 'b', 2, 7, 'sling'], [1, 'b', 4, 2, 'tack'], [2, 'b', 1, 7, 'sling'], [3, 'b', 2, 8, 'glue'], [3, 'b', 1, 2, 'tack'], [4, 'b', 6, 8, 'trap'], [4, 'u', 1, 2], [5, 'm', 5, 2, 'mag'], [5, 'b', 5, 2, 'tack'], [5, 'u', 5, 2], [6, 'u', 2, 7], [6, 's', 4, 2], [6, 'b', 1, 4, 'barrel'], [7, 'u', 2, 8], [7, 'b', 1, 8, 'sling'], [8, 'u', 2, 8, 0, 'a'], [10, 'u', 1, 2, 0, 'a']] },
    5: { name: 'Hold the boss', kit: ['sugar', 'trap', 'ink', 'rod', 'pepper', 'flytrap'], bases: ['mag'],
         job: { sugar: 'stops bugs', trap: 'big bite', ink: 'splash', rod: 'big bolt', pepper: 'no heals', flytrap: 'eats one' },
         plan: [[1, 'b', 2, 1, 'ink'], [1, 'b', 4, 8, 'sugar'], [2, 'b', 5, 8, 'trap'], [3, 'b', 0, 3, 'flytrap'], [3, 's', 4, 8], [4, 's', 5, 8], [4, 'b', 2, 3, 'rod'], [5, 'u', 2, 1], [6, 'b', 3, 3, 'rod'], [7, 'm', 3, 4, 'mag'], [7, 'b', 3, 4, 'ink'], [8, 'b', 5, 7, 'sugar'], [8, 'u', 3, 4], [9, 'u', 2, 1, 0, 'a'], [10, 'b', 2, 4, 'rod'], [11, 'u', 2, 3], [11, 'b', 0, 4, 'pepper'], [12, 'b', 2, 0, 'flytrap'], [12, 'b', 2, 9, 'ink'], [13, 'u', 3, 4, 0, 'b'], [14, 'b', 3, 6, 'rod'], [14, 's', 0, 4], [14, 'b', 4, 7, 'rod'], [15, 'b', 3, 7, 'rod'], [16, 'b', 4, 9, 'rod'], [16, 'b', 4, 6, 'ink'], [17, 'b', 5, 8, 'trap'], [17, 'b', 1, 1, 'rod'], [17, 'b', 5, 5, 'sugar']] }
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
    s.ch = m; s.chBases = C.bases.slice(); return s;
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
    else if (st[1] === 's') h.text = when + 'sell this ' + DATA.TOWERS[cur.k].name + '. Its gold buys more.';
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
  BP.CHALLENGES = CH; BP.CH_CR = CH_CR; BP.CH_HINTS = CH_HINTS; BP.CH_GOLD = CH_GOLD;
  BP.challengeOf = challengeOf; BP.chState = chState; BP.chOpen = chOpen; BP.chNeed = chNeed; BP.chFlag = chFlag; BP.chCount = chCount;
  BP.newChallenge = newChallenge; BP.chHints = chHints; BP.chApply = chApply; BP.chPlay = chPlay; BP.chHint = chHint; BP.payChallenge = payChallenge;
})(typeof window !== 'undefined' ? window : globalThis);
