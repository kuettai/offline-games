// Pip Climb meta, part 4 (the last): foe threats, the player's saved state, wins, the Pip shop and a run's perks. Pure logic (no DOM).
(function (root) {
  'use strict';
  var M = typeof module !== 'undefined' && module.exports ? require('./trees.js') : root.DiceMeta;
  var priv = M._p;   // names shared between the meta parts (CODE-STRUCTURE.md)
  var D = priv.D;
  // ---- foe threats (level 3 only, shown as L3+N; v1.89.0, was level 5): foe numbers only ----
  M.THREATS = [
    { id: 'hp', name: 'Hardy Foes', ranks: 3, pts: 1, text: 'Foes have 10% more health a rank.' },
    { id: 'hit', name: 'Sharp Teeth', ranks: 2, pts: 2, text: 'Foe hits deal 1 more a rank.' },
    { id: 'eblock', name: 'Elite Guard', ranks: 1, pts: 1, text: 'Elites start each fight with 3 block.' },
    { id: 'boss', name: 'Stout Bosses', ranks: 2, pts: 2, text: 'Bosses have 20% more health a rank.' },
    { id: 'camp', name: 'Cold Camps', ranks: 1, pts: 1, text: 'Sleeping at a camp heals a quarter less.' },
    { id: 'gold', name: 'Thin Purse', ranks: 1, pts: 1, text: 'Battles give a quarter less gold.' },
    { id: 'weak', name: 'Tired Legs', ranks: 1, pts: 2, text: 'You start each fight Weak 1.' },
    // v1.31.0: guard (block a foe gets back each turn) and traits (dice.js D.TRAITS).
    { id: 'guard', name: 'Foe Guard', ranks: 2, pts: 1, text: 'Every foe has 1 more guard a rank.' },
    { id: 'trait', name: 'More Traits', ranks: 1, pts: 2, text: 'Every foe has 1 more trait.' },
    // v1.41.0 (design name Boss Curse: a Megabonk shrine and a Yu-Gi-Oh! Rogue Duelist curse): dice.js D.WARDS.
    { id: 'crown', name: 'Bitter Crown', ranks: 1, pts: 1, text: 'A boss\u2019s statuses get past your charms (Steady Charm, Warm Coal, Clang Bell, Catch Knot).' },
    // Foe dice (dice.js D.FDICE): each fight starts with a curse die of its floor; summon dice come in 1 higher.
    { id: 'fdice', name: 'Foe Dice', ranks: 1, pts: 2, text: 'Each fight starts with one curse die of its floor on you. Summon dice come in 1 higher.' }
  ];
  M.threat = function (id) { for (var i = 0; i < M.THREATS.length; i++) if (M.THREATS[i].id === id) return M.THREATS[i]; return null; };
  // A clean pick: { id: rank } with ranks in range only.
  M.cleanThreats = function (t) {
    var o = {};
    M.THREATS.forEach(function (x) { var r = t && t[x.id]; if (r === (r | 0) && r > 0) o[x.id] = Math.min(x.ranks, r); });
    return o;
  };
  M.threatPts = function (t) { t = M.cleanThreats(t); return M.THREATS.reduce(function (a, x) { return a + (t[x.id] || 0) * x.pts; }, 0); };
  M.MAX_PTS = M.THREATS.reduce(function (a, x) { return a + x.ranks * x.pts; }, 0);
  // What a run gets from a threat pick (dice.js reads these numbers), or null for none.
  M.threats = function (t) {
    t = M.cleanThreats(t);
    if (!M.threatPts(t)) return null;
    return { hp: 0.1 * (t.hp || 0), hit: t.hit || 0, eblock: t.eblock ? 3 : 0, boss: 0.2 * (t.boss || 0), camp: t.camp ? 0.25 : 0, gold: t.gold ? 0.25 : 0, weak: t.weak ? 1 : 0, guard: t.guard || 0, trait: t.trait ? 1 : 0, crown: t.crown ? 1 : 0, fdice: t.fdice ? 1 : 0 };
  };
  // 'L3+4' for a level 3 run with 4 threat points, else ''.
  M.threatLabel = function (s) { var p = s && s.level === D.TOP ? M.threatPts(s.thrPick) : 0; return p ? 'L' + D.TOP + '+' + p : ''; };

  // ---- the player's saved state ----
  // { pips: wallet, earned: all time, own: [node ids], played: { cls: true }, used: { weapon id: true } (v1.32.0), threats: { id: rank } }
  // v1.85.0: tv (tree version M.TV), paid: { node id: Pips paid } (a respec gives back M.REFUND of it), fw: { weapon id: 1 }
  // (the first win with it paid its bonus, M.FIRST_WIN), kit: { shop item id: units } (carried into the next run, M.kitAdd).
  M.blank = function () { return { pips: 0, earned: 0, own: [], played: {}, used: {}, threats: {}, ach: {}, tv: M.TV, paid: {}, fw: {}, kit: {}, off: {}, toff: {} }; };   // v1.38.0 ach: pact challenges
  // v1.74.0: the old class 'starts plain' boxes (now the Common box Honed): a save that owns one gets its Pips back.
  // Once: M.clean drops ids that are no longer nodes, so the next save no longer has them.
  M.OLD_WUP = { 'w-wup': 10, 'a-wup': 10, 'm-wup': 10, 'g-wup': 10, 'd-wup': 10, 'k-wup': 10 };
  M.clean = function (o) {
    var st = M.blank();
    if (!o || typeof o !== 'object') return st;
    st.pips = Math.max(0, o.pips | 0); st.earned = Math.max(st.pips, o.earned | 0);
    if (Array.isArray(o.own)) o.own.forEach(function (id, i, a) { if (M.OLD_WUP.hasOwnProperty(id) && a.indexOf(id) === i) { st.pips += M.OLD_WUP[id]; st.wupBack = (st.wupBack || 0) + M.OLD_WUP[id]; } });
    st.earned = Math.max(st.earned, st.pips);
    st.own = (Array.isArray(o.own) ? o.own : []).filter(function (id, i, a) { return M.node(id) && a.indexOf(id) === i; });
    if (o.played && typeof o.played === 'object') D.CLASSES.forEach(function (k) { if (o.played[k.id]) st.played[k.id] = true; });
    if (o.used && typeof o.used === 'object') M.WEAPON_IDS.forEach(function (w) { if (o.used[w]) st.used[w] = true; });
    // v1.32.0: one node of each exclusive pick (the first kept), so an edited save cannot hold both.
    st.own = st.own.filter(function (id, i, a) { var n = M.node(id); return !n.pick || !a.slice(0, i).some(function (x) { return M.node(x).pick === n.pick; }); });
    // v1.85.0: a save from before the split trees gets the new parts of its boxes free; what it paid is the old cost.
    var old = o.tv !== M.TV, paid = o.paid && typeof o.paid === 'object' ? o.paid : {};
    st.own.slice().forEach(function (id) {
      var n = M.node(id);
      st.paid[id] = n.tree === 'pact' || n.sig ? M.PACT_COST : !old ? Math.max(0, Math.min(n.cost, paid.hasOwnProperty(id) ? paid[id] | 0 : n.cost)) : M.V1_COST.hasOwnProperty(id) ? M.V1_COST[id] : M.WT[n.tree] ? M.V1_WT[n.tier - 1] : n.cost;
      if (old) (M.SPLIT[id] || []).forEach(function (x) { if (st.own.indexOf(x) < 0 && !M.takenBy(st, x)) { st.own.push(x); st.paid[x] = 0; } });
    });
    if (old && o.own && o.own.length) st.split = true;   // dice-ui says so once
    // v1.88.2 the pacts switched off: held pacts only; an old save has none (every held pact on, as before). At most
    // M.PACT_MAX on (an edited save): the later ones go off.
    var off = o.off && typeof o.off === 'object' ? o.off : {};
    M.pactsHeld(st).forEach(function (id) { if (off[id]) st.off[id] = 1; });
    M.pactsOn(st).slice(M.PACT_MAX).forEach(function (id) { st.off[id] = 1; });
    if (o.toff && typeof o.toff === 'object') Object.keys(o.toff).forEach(function (t) { if (o.toff[t] && M.treeKind(t)) st.toff[t] = 1; });   // v1.168.0; an old save: every tree on
    if (o.toffWins > 0) st.toffWins = o.toffWins | 0;
    if (o.fw && typeof o.fw === 'object') M.WEAPON_IDS.forEach(function (w) { if (o.fw[w]) st.fw[w] = 1; });
    st.kit = M.cleanKit(o.kit, st);
    if (o.won) st.won = M.cleanWon(o.won);   // v1.88.0 won before (M.winAdd)
    if (o.wonV) st.wonV = 1;
    st.threats = M.cleanThreats(o.threats);
    if (o.ach && typeof o.ach === 'object') M.ACH.forEach(function (a) { var n = o.ach[a.id] | 0; if (n > 0) st.ach[a.id] = Math.min(a.need, n); });
    // v1.80.0 the Library (dice-lib.js): what the player has met ({ c, a, g, f, d: { id: 1 } }) and Show all. Kept as is,
    // only known ids (the Library checks them again).
    if (o.seen && typeof o.seen === 'object') {
      var T = { c: D.CARDS, a: D.ARTS, g: D.GIFTS, f: D.FOES, d: D.FDICE }; st.seen = {};
      Object.keys(T).forEach(function (k) { var x = o.seen[k], y = st.seen[k] = {}; if (x && typeof x === 'object') for (var id in x) if (x[id] && T[k] && T[k].hasOwnProperty(id)) y[id] = 1; });
    }
    if (o.libAll) st.libAll = true;
    if (o.armsOpen) st.armsOpen = 1;   // v1.94.0 the Armsmaster opened (stays)
    M.armsCheck(st);   // an old save with the 16 wins opens it at once
    return st;
  };
  // The hero tree opens with a run won (any level, not Zen): lv is the page's level record ({ won }).
  M.treeOpen = function (lv) { return !!lv && lv.won >= 0; };
  // A class tree also needs a run played with that class (won or lost); a weapon tree (v1.32.0) a run with that weapon.
  M.tabOpen = function (st, lv, tree) { return M.treeOpen(lv) && (tree === 'common' || tree === 'pact' || (M.WT[tree] ? !!(st.used && st.used[tree]) : !!st.played[tree])); };
  // The node of n's exclusive pick that is owned (not n), or null.
  M.takenBy = function (st, id) {
    var n = M.node(id);
    if (!n || !n.pick) return null;
    for (var i = 0; i < st.own.length; i++) { var o = M.node(st.own[i]); if (o && o.id !== id && o.pick === n.pick) return o; }
    return null;
  };
  // Threats open with a level 3 win (v1.89.0; was level 5; an old best of 4 or 5 is 3).
  M.threatsOpen = function (lv) { return !!lv && lv.won >= D.TOP; };
  M.owns = function (st, id) { return st.own.indexOf(id) >= 0; };
  // '' or why node id cannot be bought now.
  M.cantBuy = function (st, lv, id) {
    var n = M.node(id);
    if (!n) return 'No such node.';
    if (M.owns(st, id)) return 'You have it.';
    if (!M.treeOpen(lv)) return 'Win a run to open the hero tree.';
    if (!M.tabOpen(st, lv, n.tree)) return M.WT[n.tree] ? 'Use the ' + D.weapon(n.tree).name + ' in a run to open this tree.' : 'Play a run as the ' + D.cls(n.tree).name + ' to open this tree.';
    if (n.tree === 'pact' && !M.achDone(st, id)) return 'Locked: ' + M.ach(id).text + ' ' + M.achProgress(st, id) + '.';
    if (n.sig && !M.achDone(st, id)) return 'Locked: ' + M.ach(id).text;
    if (n.tree === 'pact' && M.pactsOn(st).length >= M.PACT_MAX) return M.PACT_MAX + ' pacts are on. Switch one off first.';   // v1.88.2 (was: hold 2)
    var tk = M.takenBy(st, id);
    if (tk) return 'Taken: ' + tk.name + '. Respec to switch.';
    var need = n.req.filter(function (r) { return !M.owns(st, r); });
    if (need.length) return 'Get ' + need.map(function (r) { return M.node(r).name; }).join(' and ') + ' first.';
    if (n.any && !n.any.some(function (r) { return M.owns(st, r); })) return 'Get ' + n.any.map(function (r) { return M.node(r).name; }).join(' or ') + ' first.';
    if (st.pips < n.cost) return 'Needs ' + n.cost + ' Pips. You have ' + st.pips + '.';
    return '';
  };
  M.buy = function (st, lv, id) {
    if (M.cantBuy(st, lv, id)) return false;
    st.pips -= M.node(id).cost;
    st.own.push(id);
    st.paid = st.paid || {}; st.paid[id] = M.node(id).cost;
    return true;
  };
  // v1.85.0 respec (user): every box of the tab back, M.REFUND of the Pips paid for them back (round down; was free).
  // tree: one tab only, or all. spentOn: the Pips paid (st.paid; a free split part paid 0); refund: what comes back.
  M.REFUND = 0.7;
  M.spentOn = function (st, tree) { return st.own.reduce(function (a, id) { var n = M.node(id); return a + (!tree || n.tree === tree ? (st.paid && st.paid.hasOwnProperty(id) ? st.paid[id] : n.cost) : 0); }, 0); };
  M.refund = function (st, tree) { return Math.floor(M.spentOn(st, tree) * M.REFUND); };
  M.respec = function (st, tree) {
    var back = M.refund(st, tree);
    st.own = st.own.filter(function (id) { var keep = tree && M.node(id).tree !== tree; if (!keep && st.paid) delete st.paid[id]; if (!keep && st.off) delete st.off[id]; return keep; });
    st.pips += back;
    return back;
  };
  // The perks a run with weapon w gets from its weapon tree (v1.32.0), or null for none.
  M.wperks = function (own, w) {
    var p = {}, any = false;
    (own || []).forEach(function (id) {
      var n = M.node(id);
      if (!n || n.tree !== w) return;
      for (var k in n.fx) { p[k] = (p[k] || 0) + n.fx[k]; any = true; }
    });
    return any ? p : null;
  };
  // The perks a run of class cls gets from the nodes owned (Common + that class), or null for none.
  M.perks = function (own, cls) {
    var p = {}, any = false;
    (own || []).forEach(function (id) {
      var n = M.node(id);
      if (!n || n.sig || (n.tree !== 'common' && n.tree !== cls)) return;   // v1.87.0 a signature box: pact perks (M.pperks)
      for (var k in n.fx) { p[k] = (p[k] || 0) + n.fx[k]; any = true; }
    });
    return any ? p : null;
  };
  // v1.74.0 'Your perks': the boxes a run of class cls with weapon w gets from own, grouped Common / the class / that
  // weapon's tree / the pacts that fit (other weapons' trees and pacts that do not fit are left out), and the totals
  // of the numbers that add up. { groups: [{ tree, boxes: [node] }] (empty groups left out), sums: [[label, n]] }.
  M.PERK_SUMS = [['Max health', function (t, p) { return (t.hp || 0) - (p.hpCut || 0); }], ['Start gold', function (t) { return t.gold || 0; }],
    ['Re-rolls a fight', function (t, p) { return (t.rr || 0) + (p.rr || 0); }], ['Block on turn 1', function (t) { return t.block || 0; }],
    ['Camp sleep heals', function (t) { return t.camp || 0; }], ['Heal after a battle won', function (t) { return t.winHeal || 0; }]];
  M.perkList = function (own, cls, w) {
    own = own || [];
    var groups = ['common', cls, w, 'pact'].map(function (tree) {
      return { tree: tree, boxes: M.NODES.filter(function (n) { return n.tree === tree && own.indexOf(n.id) >= 0 && (tree !== 'pact' || M.pactFits(n, cls, w)); }) };
    }).filter(function (g) { return g.boxes.length; });
    var t = M.perks(own, cls) || {}, p = M.pperks(own, cls, w) || {};
    return { groups: groups, sums: M.PERK_SUMS.map(function (x) { return [x[0], x[1](t, p)]; }).filter(function (x) { return x[1]; }) };
  };
  // ---- v1.85.0 first win with a subclass (user): the first won run with each starting weapon (a beast, the hands),
  // any level (not Zen, not the tutorial), pays M.FIRST_WIN Pips once (st.fw). Pushes players to try the others.
  M.FIRST_WIN = 50;
  M.firstWin = function (st, s) {
    if (!s || s.tut || s.level === D.ZEN || !(s.over && s.over.won) || !M.WT[s.weapon] || (st.fw && st.fw[s.weapon])) return 0;
    st.fw = st.fw || {}; st.fw[s.weapon] = 1;
    return M.FIRST_WIN;
  };
  // ---- v1.88.0 won before (user): the start screen marks each class, subclass and level you have won ----
  // st.won = { c: { class id: { level key: pts } }, w: { weapon id: { level key: pts } } }. Level keys '0'-'3', 'z' (Zen),
  // '?' (won, level not known: a back-filled win). pts: the most threat points of a win at that level (L3 only, else 0).
  // v1.89.0: an old '4' or '5' key is read as '3' (the most points of the three).
  // st.wonV = 1 once old saves were read into it (M.winFill).
  M.WIN_KEYS = ['0', '1', '2', '3', 'z', '?'];
  var OLD_WIN = { '4': '3', '5': '3' };
  M.CLASS_IDS = D.CLASSES.map(function (k) { return k.id; });
  M.cleanWon = function (o) {
    var out = { c: {}, w: {} };
    if (!o || typeof o !== 'object') return out;
    [['c', M.CLASS_IDS], ['w', M.WEAPON_IDS]].forEach(function (p) {
      var src = o[p[0]] && typeof o[p[0]] === 'object' ? o[p[0]] : {};
      p[1].forEach(function (id) {
        var m = src[id];
        if (!m || typeof m !== 'object') return;
        M.WIN_KEYS.concat(Object.keys(OLD_WIN)).forEach(function (k) {
          if (!m.hasOwnProperty(k)) return;
          var to = OLD_WIN[k] || k, o2 = out[p[0]][id] = out[p[0]][id] || {}, v = Math.max(0, Math.min(M.MAX_PTS, m[k] | 0));
          o2[to] = Math.max(o2[to] || 0, v);
        });
        if (out[p[0]][id] && Object.keys(out[p[0]][id]).length > 1) delete out[p[0]][id]['?'];
      });
    });
    return out;
  };
  function winLv(l) { l = D.lvFix(l); return l === D.ZEN ? 'z' : l >= 0 && l <= D.TOP ? String(l) : null; }
  function winSet(map, id, k, pts) { var m = map[id] = map[id] || {}; m[k] = Math.max(m[k] || 0, pts | 0); if (k !== '?') delete m['?']; else if (Object.keys(m).length > 1) delete m['?']; }
  M.winPut = function (st, cls, w, level, pts) {
    var k = winLv(level);
    if (!k || M.CLASS_IDS.indexOf(cls) < 0) return false;
    st.won = st.won || { c: {}, w: {} };
    pts = D.lvFix(level) === D.TOP ? Math.max(0, pts | 0) : 0;
    winSet(st.won.c, cls, k, pts);
    if (M.WEAPON_IDS.indexOf(w) >= 0) winSet(st.won.w, w, k, pts);
    return true;
  };
  // A won run (not the tutorial): its class, weapon and level, with its threat points on level 3. Zen counts here.
  M.winAdd = function (st, s) {
    if (!s || s.tut || !(s.over && s.over.won)) return false;
    var ok = M.winPut(st, s.cls || 'warrior', s.weapon, s.level || 0, M.threatPts(s.thrPick));
    if (ok && s.toff && s.toff.length) st.toffWins = (st.toffWins || 0) + 1;   // v1.168.0 Your progress: wins with a tree off
    M.armsCheck(st);   // v1.94.0
    return ok;
  };
  // Old saves (once, st.wonV): lv = og.dice.level.v1 ({ won, wonA, wonM, wonG, wonD, wonK }), sums = Stats sums
  // (win_<class>, win_<weapon>), runs = Record stats runs ({ cls, weapon, level, end, threat }), st.fw (first wins).
  // Exact: Record runs; each class's best level (the Warrior's only when lv.won beats every other class);
  // a class with one known won subclass gives it the class's best level. Else a win with level '?'.
  M.WON_LV = { archer: 'wonA', mage: 'wonM', guardian: 'wonG', druid: 'wonD', magician: 'wonK' };
  M.winFill = function (st, src) {
    src = src || {};
    var lv = src.lv || {}, sums = src.sums || {}, runs = Array.isArray(src.runs) ? src.runs : [];
    st.won = M.cleanWon(st.won);
    runs.forEach(function (r) { if (r && r.end === 'won') M.winPut(st, r.cls || 'warrior', r.weapon, r.level | 0, r.threat); });
    var best = {}, other = -1;
    Object.keys(M.WON_LV).forEach(function (c) { var v = lv[M.WON_LV[c]]; if (typeof v === 'number' && v >= 0) { best[c] = Math.min(D.TOP, v); other = Math.max(other, v); } });
    if (typeof lv.won === 'number' && lv.won > other) best.warrior = Math.min(D.TOP, lv.won);
    D.CLASSES.forEach(function (k) {
      var ws = k.weapons.filter(function (w) { return !w.secret; }).map(function (w) { return w.id; });   // v1.94.0: the secret Armsmaster never takes an old win
      ws.forEach(function (w) { if ((sums['win_' + w] | 0) > 0 || (st.fw && st.fw[w])) { if (!st.won.w[w]) winSet(st.won.w, w, '?', 0); } });
      var known = ws.filter(function (w) { return st.won.w[w]; });
      known.forEach(function (w) { Object.keys(st.won.w[w]).forEach(function (x) { winSet(st.won.c, k.id, x, st.won.w[w][x]); }); });
      if (best.hasOwnProperty(k.id)) {
        winSet(st.won.c, k.id, String(best[k.id]), 0);
        if (ws.length === 1 && !known.length) known = ws;
        if (known.length === 1) winSet(st.won.w, known[0], String(best[k.id]), 0);
      }
      if (known.length || (sums['win_' + k.id] | 0) > 0) { if (!st.won.c[k.id]) winSet(st.won.c, k.id, '?', 0); }
      if (ws.length === 1 && st.won.c[k.id]) Object.keys(st.won.c[k.id]).forEach(function (x) { winSet(st.won.w, ws[0], x, st.won.c[k.id][x]); });
    });
    st.wonV = 1;
    return st;
  };
  // v1.94.0 the Armsmaster's secret unlock: a won run (any level, Zen too; never the tutorial) with each of these 16
  // weapons (st.won.w: v1.88.0 marks, old saves back-filled by M.winFill). Once met, st.armsOpen = 1 stays.
  M.ARMS_NEED = ['sword', 'dual', 'long', 'fire', 'short', 'longbow', 'cross', 'acid', 'tower', 'spiked', 'mace', 'bash', 'oak', 'firestaff', 'rune', 'storm'];
  M.armsMissing = function (st) { return M.ARMS_NEED.filter(function (w) { return !M.wonOf(st, 'w', w).any; }); };
  // true when open (writes st.armsOpen the first time the 16 are met; returns whether it changed in .now).
  M.armsCheck = function (st) {
    if (!st) return false;
    if (st.armsOpen) return true;
    if (M.armsMissing(st).length) return false;
    st.armsOpen = 1;
    return true;
  };
  // What a class or weapon has won: { any, best: highest level 0-3 (-1 none), zen, lv: { key: pts } }.
  M.wonOf = function (st, kind, id) {
    var m = (st && st.won && st.won[kind] && st.won[kind][id]) || {}, best = -1;
    for (var i = D.TOP; i >= 0 && best < 0; i--) if (m.hasOwnProperty(String(i))) best = i;
    return { any: Object.keys(m).length > 0, best: best, zen: m.hasOwnProperty('z'), lv: m };
  };

  // ---- v1.85.0 the Pip shop (user): one-run items (dice.js D.SHOP), bought before a run, carried into the next one ----
  // At most M.KIT_TYPES kinds (Packrat: one more) and D.SHOP_MAX_N of each. A run takes them all (M.carry); what is
  // left at its end is gone. Before a run you can take one back for its Pips.
  M.KIT_TYPES = 2;
  M.kitTypes = function (st) { return M.KIT_TYPES + (st && st.own && st.own.indexOf('p-pack') >= 0 && !(st.off && st.off['p-pack']) ? 1 : 0); };   // v1.88.2 Packrat switched off: 2
  M.cleanKit = function (k, st) {
    var o = {}, n = 0, max = M.kitTypes(st);
    if (k && typeof k === 'object') D.SHOP_IDS.forEach(function (id) { var u = Math.min(D.SHOP_MAX_N, k[id] | 0); if (u > 0 && n < max) { o[id] = u; n++; } });
    return o;
  };
  M.kitN = function (st) { return Object.keys(st.kit || {}).length; };
  // '' or why a unit of shop item id cannot be bought now.
  M.cantShop = function (st, id) {
    var it = D.SHOP[id], k = st.kit || {};
    if (!it) return 'No such item.';
    if ((k[id] || 0) >= D.SHOP_MAX_N) return 'You carry ' + D.SHOP_MAX_N + ' already (the most of one item).';
    if (!k[id] && M.kitN(st) >= M.kitTypes(st)) return 'You carry ' + M.kitTypes(st) + ' kinds already' + (M.kitTypes(st) > M.KIT_TYPES ? '.' : ' (Packrat: 3).');
    if (st.pips < it.cost) return 'Needs ' + it.cost + ' Pips. You have ' + st.pips + '.';
    return '';
  };
  M.shopBuy = function (st, id) {
    if (M.cantShop(st, id)) return false;
    st.kit = st.kit || {}; st.kit[id] = (st.kit[id] || 0) + 1; st.pips -= D.SHOP[id].cost;
    return true;
  };
  M.shopBack = function (st, id) {
    if (!st.kit || !st.kit[id]) return false;
    st.pips += D.SHOP[id].cost;
    if (--st.kit[id] <= 0) delete st.kit[id];
    return true;
  };
  // A new run takes the kit onto its belt (not the tutorial or Zen: the kit waits). Returns the units taken.
  M.carry = function (st, s) {
    if (!s || s.tut || s.level === D.ZEN || !M.kitN(st)) return 0;
    var n = 0, k = M.cleanKit(st.kit, st);
    s.belt = s.belt || [];
    Object.keys(k).forEach(function (id) { s.belt.push({ id: id, n: k[id], shop: true }); n += k[id]; });
    st.kit = {};
    return n;
  };
  // Pips for a finished run go in the wallet; the class counts as played. v1.85.0: + the first-win bonus (s.fwGot).
  M.earn = function (st, s) {
    var fw = M.firstWin(st, s), n = M.pips(s) + fw;
    if (s) s.fwGot = fw;
    st.pips += n; st.earned += n;
    if (s && s.cls) st.played[s.cls] = true;
    if (s && s.weapon && M.WT[s.weapon] && !s.tut) { st.used = st.used || {}; st.used[s.weapon] = true; }   // v1.32.0: opens its weapon tree
    return n;
  };

  // ---- a run ----
  // Give a new run (D.newRun) its perks and threats. Called once, before the first room.
  // own: node ids; thr: the threat pick (used on level 3 runs only). Nothing owned and no threats: no change.
  M.apply = function (s, own, thr) {
    if (!s) return s;
    var p = M.perks(own, s.cls), t = s.level === D.TOP ? M.cleanThreats(thr) : {};
    s.tree = p;
    // v1.32.0 weapon tree: perks for this run's weapon (s.wt). A curse node takes the weapon's curse away.
    var w = M.wperks(own, s.weapon);
    if (w) s.wt = w; else delete s.wt;
    if (w && s.arts) s.arts = s.arts.filter(function (a) { return !((a === 'crank' && w.nocrank) || (a === 'plate' && w.noplate) || (a === 'blood' && w.noBlood)); });
    s.thr = M.threats(t);
    s.thrPick = s.thr ? t : null;
    // v1.33.0 pacts that fit this run (s.pact): max health, Small Change's dice.
    var pp = M.pperks(own, s.cls, s.weapon);
    if (pp) s.pact = pp; else delete s.pact;
    if (pp && pp.hpCut) { s.maxHp = Math.max(1, s.maxHp - pp.hpCut); s.hp = Math.min(s.hp, s.maxHp); }
    if (pp && pp.small) {
      D.addDie(s, 6);
      var ds = D.diceSides(s), cut = 0;
      for (var i = 0; i < ds.length && cut < 2; i++) if (ds[i] === 6) { ds[i] = 4; cut++; }
    }
    if (p) {
      if (p.hp) { s.maxHp += p.hp; s.hp += p.hp; }
      if (p.gold) s.gold += p.gold;
      if (p.wup && D.locked(s, 0)) delete s.gear[0].dn;   // v1.33.0: 'starts +' boxes start at base (then + and ++)
    }
    return s;
  };

})(typeof window !== 'undefined' ? window : globalThis);
