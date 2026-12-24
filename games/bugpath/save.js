// Bug Path save: og.bugpath.v2 (and the old v1) in and out: blankSave, snap / restore a run, readSave (cleans any
// stored value), Crumbs, open stages, best results. No DOM; adds itself to BugPath (loaded after bugpath.js).
(function (root) {
  'use strict';
  var DATA = root.BugPathData = root.BugPathData || {};
  var TOWERS = DATA.TOWERS, AIMED = DATA.AIMED, FORK_TODAY = DATA.FORK_TODAY, MAPS = DATA.MAPS, KIT = DATA.KIT, MAP_IDS = DATA.MAP_IDS, BRANCHES = DATA.BRANCHES, TREE = DATA.TREE, treeKey = DATA.treeKey, newGame = DATA.newGame, sideOk = DATA.sideOk, canBuild = DATA.canBuild, upAt = DATA.upAt, crumbsOf = DATA.crumbsOf, worldOf = DATA.worldOf, worldOpen = DATA.worldOpen;

  // ---- save: og.bugpath.v2 = { v: 2, best: { map: { won, lives, wave } }, crumbs, tree: { 'branch:row': 'a'|'b' }, starBack?: 1, mkBack?: 1 (review fix 6),
  //   run: null | { map, wave, lives, gold, towers: [[k, c, r, lvl, spent, fresh]], leaked, kills, tree, kit, pf, uf, ka, mk?, ga? },
//   mk?: { map: best marks in a win }, mkOn?: { world: last marks used, bits } (v1.129.0), hs?: the house map spot, a map (v1.169.0) }.
  // og.bugpath.v1 (v1.90.0-v1.96.0: { v: 1, best, run }) is read by the same readSave: its best and run are kept,
  // crumbs 0, no tree. Stars come from best (starsOf), so old wins are stars at once.
  // A run is saved between waves only: reopening mid-wave starts that wave again. It keeps the tree it began
  // with, so changing the tree changes the next run only.
  function blankSave() { return { v: 2, best: {}, run: null, crumbs: 0, tree: {} }; }
  function snap(s) {
    return { map: s.map, wave: s.wave, lives: s.lives, gold: s.gold, leaked: s.leaked, kills: s.kills, bi: s.bites || {},   // review fix 4: the bite log
             tree: s.tree || {}, kit: s.kit, pf: s.pinFree ? 1 : 0, uf: s.upFree ? 1 : 0, ka: s.killAcc || 0, mv: s.moved ? 1 : 0, wu: s.windUsed ? 1 : 0,   // v1.144.0 Free Move used, Second Wind used
             mk: s.mk || 0, ga: s.gAcc || 0,   // v1.129.0 the run's marks (bits) and Lean Purse's part gold
             ex: s.towers.map(function (t, i) { return t.k === 'sugar' ? [i, Math.round(t.hp * 100) / 100, 0] : t.k === 'honey' ? [i, 0, t.paid || 0] : null; }).filter(Boolean),   // v1.128.0 cube health, pot paid
             bases: Object.keys(s.bases || {}).map(function (q) { var b = s.bases[q]; return [b.k, b.c, b.r, b.spent]; }),   // v1.124.0
             towers: s.towers.map(function (t) {
               var a = [t.k, t.c, t.r, t.lvl, t.spent, t.fresh ? 1 : 0], fk = t.lvl >= 2 && t.fork, aim = t.aim === 's' || t.aim === 'l';
               if (t.q != null || fk || aim) a.push(t.q != null ? t.q : -1);
               if (fk || aim) a.push(fk ? t.fork : null);        // slot 8: null = no fork (v1.106.0, when slot 9 is written)
               if (aim) a.push(t.aim);                            // slot 9: the target mode 's' | 'l' (First: left out)
               return a;
             }) };
  }
  function int(v, lo, hi) { v = Math.floor(+v); return v >= lo && v <= hi ? v : null; }
  function cleanTree(o) {
    var out = {};
    if (!o || typeof o !== 'object') return out;
    BRANCHES.forEach(function (br) {
      for (var i = 0; i < TREE[br].rows.length; i++) {
        var v = o[treeKey(br, i)]; if (!DATA.treeSideOk(br, i, v)) break;   // rows open in order: a gap ends the branch (v1.144.0: side c on a 3-pick row)
        out[treeKey(br, i)] = v;
      }
    });
    return out;
  }
  function restore(run) {
    if (!run || !MAPS[run.map]) return null;
    var kit = Array.isArray(run.kit) ? run.kit.filter(function (k) { return !!TOWERS[k]; }).slice(0, KIT) : null;
    var s = newGame(run.map, { tree: cleanTree(run.tree), kit: kit && kit.length ? kit : null, mk: int(run.mk, 0, 31) || 0 }), w = int(run.wave, 0, s.waves - 1), lives = int(run.lives, 1, 999), gold = int(run.gold, 0, 1e7);
    if (w == null || lives == null || gold == null || !Array.isArray(run.towers)) return null;
    s.wave = w; s.lives = lives; s.gold = gold; s.leaked = int(run.leaked, 0, 1e6) || 0; s.kills = int(run.kills, 0, 1e7) || 0;
    if (run.bi && typeof run.bi === 'object') Object.keys(run.bi).forEach(function (k) { var v = int(run.bi[k], 1, 1e6); if (DATA.BUGS[k] && v) s.bites[k] = v; });
    if (run.pf != null) s.pinFree = s.pinFree && run.pf ? 1 : 0;
    if (run.mv) s.moved = 1; if (run.wu) s.windUsed = 1;   // v1.144.0
    if (run.uf != null) s.upFree = s.upFree && run.uf ? 1 : 0;
    s.killAcc = +run.ka >= 0 && +run.ka < 1 ? +run.ka : 0;
    if (s.mkGold) s.gAcc = +run.ga >= 0 && +run.ga < 1 ? +run.ga : 0;
    // v1.124.0 bases first (a tower on a Bottle Cap needs its cap to be there); a bad one is dropped
    (Array.isArray(run.bases) ? run.bases : []).forEach(function (a) {
      if (!Array.isArray(a) || !DATA.BASES[a[0]]) return;
      var bc = int(a[1], 0, s.cols - 1), br = int(a[2], 0, s.rows - 1);
      if (bc == null || br == null || !BugPath.canBase(s, a[0], bc, br)) return;
      var sp = int(a[3], 0, DATA.BASES[a[0]].cost); s.bases[bc + ',' + br] = { k: a[0], c: bc, r: br, spent: sp == null ? DATA.BASES[a[0]].cost : sp };
    });
    for (var i = 0; i < run.towers.length; i++) {
      var a = run.towers[i];
      if (!Array.isArray(a) || !TOWERS[a[0]]) continue;
      var c = int(a[1], 0, s.cols - 1), r = int(a[2], 0, s.rows - 1), lvl = int(a[3], 0, 2);
      var q = a.length > 6 && a[6] !== -1 ? int(a[6], 0, 3) : null;   // a 7th slot: a quarter (v1.99.0); none or -1: the whole square
      if (a.length > 6 && a[6] !== -1 && q == null) continue;
      var fork = lvl === 2 ? (a.length > 7 && a[7] != null ? a[7] : FORK_TODAY[a[0]]) : null;   // an 8th slot: the fork side (v1.101.0); old level 3 or null: 'today'
      if (lvl === 2 && !sideOk(fork)) continue;
      if (c == null || r == null || lvl == null) continue;
      if (!canBuild(s, c, r, q, a[0])) { s.gold += int(a[4], 0, 1e6) || 0; continue; }   // (a Snap Trap: a road square) combo-balance: a tower whose square is road now (a split stage's new roads) pays back what it cost
      var min = 0;   // tree discounts and the free Pin can make spent less than the list price
      var full = TOWERS[a[0]].cost;
      for (var u = 0; u < lvl; u++) full += upAt({ k: a[0], fork: fork }, u).cost;
      var spent = int(a[4], min, 1e6);
      var nt = { k: a[0], c: c, r: r, lvl: lvl, cd: 0, spent: spent == null ? full : Math.min(spent, full), id: s.nextId++, fresh: !!a[5], mods: s.mods, n: 0 };
      if (q != null) nt.q = q;
      if (q == null && s.win && s.win[c + ',' + r]) nt.win = 1;   // v1.126.0 a window light square
      if (q == null && s.bsq && s.bsq[c + ',' + r]) nt.sq = s.bsq[c + ',' + r];   // v1.127.0 a top, shelf or vent
      if (fork) nt.fork = fork;
      if ((a[8] === 's' || a[8] === 'l') && BugPath.aimOk(nt)) nt.aim = a[8];   // a 9th slot: the target mode (v1.106.0); none: First (v1.144.0 Aim All: any shooter)
      s.towers.push(nt);
    }
    // v1.128.0 a Sugar Cube's health and a Honey Pot's gold paid (by the tower's place in the saved list)
    var idx = []; for (var ti = 0, kept = 0; ti < run.towers.length; ti++) { var aa = run.towers[ti]; if (Array.isArray(aa) && kept < s.towers.length && s.towers[kept].k === aa[0] && s.towers[kept].c === aa[1] && s.towers[kept].r === aa[2]) { idx[ti] = s.towers[kept]; kept++; } }
    s.towers.forEach(function (t) { if (t.k === 'sugar') BugPath.cubeUp(s, t); });
    (Array.isArray(run.ex) ? run.ex : []).forEach(function (e) { var t = Array.isArray(e) ? idx[e[0]] : null; if (!t) return; if (t.k === 'sugar') { var h = +e[1]; if (h > 0 && h <= t.hp) t.hp = h; } if (t.k === 'honey') t.paid = Math.max(0, Math.min(+e[2] || 0, BugPath.stats(t).hold)); });
    return s;
  }
  // Any stored value (a v1 or a v2 save) -> a clean v2 save (bad parts dropped, never thrown).
  function readSave(raw) {
    var o = raw;
    if (typeof raw === 'string') { try { o = JSON.parse(raw); } catch (e) { o = null; } }
    var out = blankSave();
    if (!o || typeof o !== 'object') return out;
    if (o.best && typeof o.best === 'object') {
      MAP_IDS.forEach(function (m) {
        var b = o.best[m];
        if (!b || typeof b !== 'object') return;
        var wave = int(b.wave, 0, 999), lives = int(b.lives, 0, 999);
        if (wave == null) return;
        wave = Math.min(wave, MAPS[m].waves.length);   // review fix 10: Switchback went from 20 waves to 12 (an old win keeps)
        out.best[m] = { won: !!b.won && wave === MAPS[m].waves.length, wave: wave, lives: b.won ? (lives || 0) : 0 };
      });
    }
    if (o.v === 2) {
      out.crumbs = int(o.crumbs, 0, 1e7) || 0; out.tree = cleanTree(o.tree);
      if (o.starBack) out.starBack = 1;
      if (o.mkBack) out.mkBack = 1;   // review fix 6: the old-save best-marks back pay is done (BugPath.markBackPay)   // v1.123.0: the old-save star back pay is done (BugPath.starBackPay)
      if (Array.isArray(o.kit)) out.kit = o.kit.filter(function (k) { return typeof k === 'string'; }).slice(0, KIT);   // towers of later worlds stay
      // v1.129.0 Swarm marks: mk = the most marks on in a win, a map; mkOn = the marks last used, a world (bits)
      if (o.mk && typeof o.mk === 'object') MAP_IDS.forEach(function (m) { var v = int(o.mk[m], 0, 5); if (v && out.best[m] && out.best[m].won) { out.mk = out.mk || {}; out.mk[m] = v; } });
      if (o.cb != null) { var cb = int(o.cb, 0, 1 << 20); if (cb) out.cb = cb; }   // v1.130.0 combos whose first-time banner was shown (bits)
      if (o.el) out.el = 1;   // elites-mid: the first-Elite toast was shown
      if (o.pt != null) { var pt = int(o.pt, 0, 1 << 20); if (pt) out.pt = pt; }   // v1.148.0 place kinds whose first-time card was shown (bits, data/places.js order)
      if (MAP_IDS.indexOf(+o.hs) >= 0) out.hs = +o.hs;   // v1.169.0 the house map: the stage spot the walker last stood on
      if (o.mkOn && typeof o.mkOn === 'object') root.BugPath.WORLDS.forEach(function (w) { var v = int(o.mkOn[w.id], 0, 31); if (v) { out.mkOn = out.mkOn || {}; out.mkOn[w.id] = v; } });
    }
    if (o.run && restore(o.run) && unlocked(out, o.run.map)) out.run = snap(restore(o.run));
    return out;
  }
  // Pay a finished or left run's Crumbs into the save (once: s.paid).
  function payCrumbs(save, s) { if (s.paid) return 0; var n = crumbsOf(s); s.paid = 1; save.crumbs += n; return n; }
  // v1.123.0 a won run's NEW stars pay BugPath.starCr once (call it before noteBest: it reads the old best).
  function payStars(save, s) {
    if (s.starPaid) return { n: 0, crumbs: 0 };
    var BP = root.BugPath, n = BP.newStars(save, s), cr = n ? BP.starCr(s.map, n) : 0;
    s.starPaid = 1; save.crumbs += cr; return { n: n, crumbs: cr };
  }
  // Review fix 6: a won run's NEW best mark levels pay BugPath.markBest once (call it before noteBest: it reads save.mk).
  function payMarks(save, s) {
    if (s.markPaid) return { n: 0, crumbs: 0 };
    var BP = root.BugPath, n = BP.newMarks(save, s), cr = n ? BP.markBest(s.map, n) : 0;
    s.markPaid = 1; save.crumbs += cr; return { n: n, crumbs: cr, to: BP.markCount(s.mk) };
  }
  // Map 1 is open; each map after it opens when the one before is won.
  function unlocked(save, m) {
    var w = worldOf(m);
    if (!MAPS[m] || !worldOpen(save, w.id)) return false;
    var i = w.stages.indexOf(m);
    return i === 0 || !!(save.best[w.stages[i - 1]] && save.best[w.stages[i - 1]].won);
  }
  // Keep the best result of a finished (or abandoned) run: a win beats a loss, then more lives, then more waves.
  function noteBest(save, s) {
    var held = s.won ? s.waves : Math.max(0, s.wave - (s.over ? 1 : 0));
    var b = save.best[s.map], now = { won: !!s.won, wave: held, lives: s.won ? s.lives : 0 };
    var better = !b || (now.won && !b.won) || (now.won && b.won && now.lives > b.lives) || (!now.won && !b.won && now.wave > b.wave);
    if (better) save.best[s.map] = now;
    var n = root.BugPath.markCount(s.mk);   // v1.129.0 a win sets the stage's best marks
    if (s.won && n > ((save.mk && save.mk[s.map]) || 0)) { save.mk = save.mk || {}; save.mk[s.map] = n; }
    return better;
  }

  var BugPath = root.BugPath;
  BugPath.payCrumbs = payCrumbs; BugPath.payStars = payStars; BugPath.payMarks = payMarks; BugPath.blankSave = blankSave; BugPath.snap = snap; BugPath.restore = restore;
  BugPath.readSave = readSave; BugPath.unlocked = unlocked; BugPath.noteBest = noteBest;

})(typeof window !== 'undefined' ? window : globalThis);
