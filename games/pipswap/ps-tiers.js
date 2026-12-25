// Pip Swap worlds, tiers, what is open, and the save (v1.198.0, offline-apps-design/match3-game/tiers). Rules only;
// runs in the page (before pipswap.js, waiting in window.PSTypes) and in Node.
// levels.js lists the levels in play order, 22 a world: 1-10 easy (each brings one new thing; winning 10 opens the
// next world), 11-15 medium (odd board shapes), 16-20 hard (2-3 goals, moves set kindly), then Boss 1 and Boss 2
// (boss: 1 | 2), which open when 15 is won. A level's n is its id: the save keys stars by it, so a level keeps its
// stars wherever it moves. Shown numbers come from the play order: world w (0-6), place p (1-20) is level 20w + p.
(function (root) {
  'use strict';
  var PER = 22, TIERS = ['easy', 'medium', 'hard', 'boss'];
  function T(E) {
    var LEVELS = E.LEVELS;
    var WORLDS = [
      { name: 'The Sewing Tin', about: 'Lines of 3, Zips, Snaps, Spools and felt.', teaches: ['Zip', 'Snap', 'Spool', 'felt', 'thick felt', 'holes'] },
      { name: 'The Quilt Basket', about: '6 kinds. Thimbles, lint, knots and combos.', teaches: ['6 kinds', 'thimbles', 'lint', 'combos', 'knots', 'thick lint'] },
      { name: 'The Button Jar', about: 'Orders, double knots and mildew that grows.', teaches: ['orders', 'double knots', 'mildew'] },
      { name: 'The Tailor\u2019s Bench', about: 'Bobbins that count down and needle eyes.', teaches: ['bobbins', 'needle eyes'] },
      { name: 'The Embroidery Hoop', about: 'Run the thread from the pin to the gold form.', teaches: ['thread paths', 'mildew on a path', 'two threads'] },
      { name: 'The Pincushion', about: 'Walk the needle to the pincushion.', teaches: ['needles', 'two needles'] },
      { name: 'The Dye Pot', about: 'Indigo cloth and combo orders.', teaches: ['indigo cloth', 'combo orders'] }
    ];
    var POS = {};   // id -> { w, p } (p 1-22; 21 and 22 are the bosses)
    WORLDS.forEach(function (W, w) {
      W.ids = LEVELS.slice(w * PER, w * PER + PER).map(function (l) { return l.n; });
      W.ids.forEach(function (n, j) { POS[n] = { w: w, p: j + 1 }; });
      W.main = W.ids.slice(0, 20); W.boss = W.ids.slice(20);
    });
    function pos(n) { return POS[n] || null; }
    function worldOf(n) { return POS[n] ? POS[n].w : 0; }
    function tierOf(n) { var p = POS[n] ? POS[n].p : 1; return TIERS[p <= 10 ? 0 : p <= 15 ? 1 : p <= 20 ? 2 : 3]; }
    function isBoss(n) { return !!POS[n] && POS[n].p > 20; }
    // the number a person sees: 1-140 in play order, or Boss 1 / Boss 2
    function label(n) { var q = POS[n]; if (!q) return String(n); return q.p > 20 ? 'Boss ' + (q.p - 20) : String(q.w * 20 + q.p); }
    function idAt(w, p) { return WORLDS[w] ? WORLDS[w].ids[p - 1] : 0; }
    function won(sv, n) { return !!(n && sv.best[n]); }
    // World w is open once level 10 of the world before is won (or one of its own levels was opened before).
    function worldOpen(sv, w) {
      if (!w) return true;
      if (won(sv, idAt(w - 1, 10))) return true;
      return WORLDS[w].ids.some(function (n) { return won(sv, n) || (sv.open && sv.open[n]); });
    }
    // A level: its world is open and the one before it in play order is won (1 is always open); a boss once 15 is won.
    // A level won before, or one an old save had open (sv.open), stays open.
    function levelOpen(sv, n) {
      var q = POS[n]; if (!q) return false;
      if (won(sv, n) || (sv.open && sv.open[n])) return true;
      if (!worldOpen(sv, q.w)) return false;
      if (q.p > 20) return won(sv, idAt(q.w, 15));
      return q.p === 1 || won(sv, idAt(q.w, q.p - 1));
    }
    // The next level to play: the first open one not yet won, in play order (main levels first, then bosses).
    function nextUp(sv, w) {
      var ws = w == null ? WORLDS.map(function (x, i) { return i; }) : [w], k, out = 0;
      ws.some(function (wi) { var W = WORLDS[wi]; for (k = 0; k < W.ids.length; k++) if (!won(sv, W.ids[k]) && levelOpen(sv, W.ids[k])) { out = W.ids[k]; return true; } return false; });
      return out;
    }
    // After a win on n: the next main level; after 20 or a boss, an open boss not yet won, else the next world.
    function after(sv, n) {
      var q = POS[n]; if (!q) return 0;
      if (q.p < 20) return idAt(q.w, q.p + 1);
      var b = WORLDS[q.w].boss.filter(function (x) { return x !== n && !won(sv, x) && levelOpen(sv, x); })[0];
      if (b) return b;
      return WORLDS[q.w + 1] && worldOpen(sv, q.w + 1) ? nextUp(sv, q.w + 1) || idAt(q.w + 1, 1) : 0;
    }

    // ---- save: og.pipswap.v1 ----
    // { v: 2, best: { "<id>": { st, sc, lf } }, open: { "<id>": 1 }, days: { "<yyyy-mm-dd>": { st, sc } }, cur: <game> | null,
    //   hint: bool, tries: n, items: { "<item id>": n } (items.js PipSwapItems.readBag reads and checks them),
    //   map: { at: { "<world>": <id Pip stands on> }, gate: { "<world>": 1 once its boss gate was seen open } } (v1.20x map v2) }
    // v 1 (before v1.198.0) kept 20 levels a world in id order, each world open when the one before was all won. Its
    // stars move with the ids; every level that save had open stays open (open), and a world whose level 15 was won
    // gets its bosses.
    var KEY = 'og.pipswap.v1';
    function blankSave() { return { v: 2, best: {}, open: {}, days: {}, cur: null, hint: true, tries: 0, items: {}, map: { at: {}, gate: {} } }; }
    function okGame(g) {
      return g && g.v === 1 && Array.isArray(g.p) && g.p.length === 64 && Array.isArray(g.mask) && g.mask.length === 64 &&
        Array.isArray(g.felt) && Array.isArray(g.lint) && Array.isArray(g.goals) && typeof g.moves === 'number' &&
        (g.id === 'daily' ? /^\d{4}-\d\d-\d\d$/.test(g.day) : typeof g.id === 'number' && !!E.level(g.id));
    }
    // What a v1 save had open: world w (ids 20w+1 to 20w+20) when every level of the one before was won; a level when
    // the one before it by id was won.
    function oldOpen(best) {
      var open = {}, w, n, prev = true;
      for (w = 0; w < 7; w++) {
        var a = 20 * w + 1, all = true;
        for (n = a; n < a + 20; n++) { if (prev && (n === a || best[n - 1])) open[n] = 1; if (!best[n]) all = false; }
        if (prev && best[a + 14]) WORLDS[w].boss.forEach(function (b) { open[b] = 1; });
        prev = all;
      }
      return open;
    }
    function readSave(raw) {
      var s = null;
      try { s = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { s = null; }
      var b = blankSave();
      if (!s || typeof s !== 'object' || (s.v !== 1 && s.v !== 2)) return b;
      if (s.best && typeof s.best === 'object') for (var k in s.best) { var x = s.best[k]; if (E.level(+k) && x && x.st >= 1 && x.st <= 3) { b.best[k] = { st: x.st | 0, sc: +x.sc || 0 }; if (x.lf >= 0) b.best[k].lf = x.lf | 0; } }
      if (s.days && typeof s.days === 'object') for (var d in s.days) { var y = s.days[d]; if (/^\d{4}-\d\d-\d\d$/.test(d) && y && y.st >= 1 && y.st <= 3) b.days[d] = { st: y.st | 0, sc: +y.sc || 0 }; }
      var op = s.v === 1 ? oldOpen(b.best) : s.open && typeof s.open === 'object' ? s.open : {};
      for (var o in op) if (op[o] && E.level(+o) && !b.best[o]) b.open[o] = 1;
      if (okGame(s.cur) && !s.cur.over) { b.cur = E.upgradeGame(s.cur, s.cur.id === 'daily' ? null : E.level(s.cur.id)); if (b.cur.id !== 'daily') b.open[b.cur.id] = 1; }
      b.hint = s.hint !== false;
      b.tries = s.tries | 0;
      var m = s.map && typeof s.map === 'object' ? s.map : {};
      for (var w = 0; w < WORLDS.length; w++) {
        var at = m.at && typeof m.at === 'object' ? +m.at[w] : 0;
        if (at && POS[at] && POS[at].w === w) b.map.at[w] = at;
        if (m.gate && typeof m.gate === 'object' && m.gate[w]) b.map.gate[w] = 1;
      }
      return b;
    }
    function totalStars(sv) { var t = 0; for (var k in sv.best) t += sv.best[k].st; return t; }
    function worldStars(sv, w) { return WORLDS[w].ids.reduce(function (t, n) { return t + (sv.best[n] ? sv.best[n].st : 0); }, 0); }
    function worldWon(sv, w, list) { return (list || WORLDS[w].ids).filter(function (n) { return won(sv, n); }).length; }
    // Days in a row with the Daily won, ending today or yesterday.
    function dailyStreak(sv, today) {
      var n = 0, d = today || E.dayKey();
      if (!sv.days[d]) d = dayBefore(d);
      while (sv.days[d]) { n++; d = dayBefore(d); }
      return n;
    }
    function dayBefore(key) { var p = key.split('-'); return E.dayKey(new Date(+p[0], +p[1] - 1, +p[2] - 1)); }

    var add = { WORLDS: WORLDS, PER: PER, TIERS: TIERS, KEY: KEY, pos: pos, worldOf: worldOf, tierOf: tierOf, isBoss: isBoss, label: label, idAt: idAt,
      worldOpen: worldOpen, levelOpen: levelOpen, nextUp: nextUp, after: after, blankSave: blankSave, readSave: readSave, oldOpen: oldOpen,
      totalStars: totalStars, worldStars: worldStars, worldWon: worldWon, dailyStreak: dailyStreak };
    for (var k in add) E[k] = add[k];
  }
  if (typeof module === 'object' && module.exports) module.exports = T;
  else (root.PSTypes = root.PSTypes || []).push(T);
})(typeof window !== 'undefined' ? window : this);
