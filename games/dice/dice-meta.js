// Pip Climb meta-progression (v1.29.0): Pips, the hero trees and foe threats.
// Pure logic (no DOM), loaded after dice.js by the page and by tests/logic-dice.test.js.
//
// Pips (dots on a die) are earned every run, win or lose. They buy nodes in the hero trees: one
// Common tree for every class, and one tree per class. Bought nodes give a run "perks" (s.tree);
// foe threats (level 5 only) give it "threats" (s.thr). Both are the player's, never in the code:
// a code makes the same maps, foes, offers and dice with or without them. Perks and threats only
// change numbers (health, block, gold, caps), or add their own draws on their own seeded streams
// (the tree re-roll, the extra reward card, the class artifact). No nodes and no threats: s.tree
// and s.thr are null, and a run plays exactly as before.
(function (root) {
  'use strict';
  var D = root.Dice || (typeof require === 'function' ? require('./dice.js') : null);
  var M = {};
  M.KEY = 'og.dice.meta.v1';

  // ---- Pips ----
  // Each battle won, and a run won; times the level (x10, so the math stays whole: L0 x0.5 .. L5 x1.5);
  // on level 5, +10% a threat point. Round down. Zen earns none (you cannot lose there).
  M.EARN = { fight: 1, elite: 2, boss: 5, win: 10 };
  M.MULT10 = [5, 7, 9, 11, 13, 15];
  M.THREAT_PCT = 10;
  M.pipsBase = function (s) { return (s.fights || 0) * M.EARN.fight + (s.elites || 0) * M.EARN.elite + (s.bosses || 0) * M.EARN.boss + (s.over && s.over.won ? M.EARN.win : 0); };
  M.pips = function (s) {
    if (!s || s.tut || s.level === D.ZEN) return 0;
    var lv = s.level || 0, pts = lv >= 5 ? M.threatPts(s.thrPick) : 0;
    return Math.floor(M.pipsBase(s) * M.MULT10[lv] * (100 + M.THREAT_PCT * pts) / 1000);
  };

  // ---- the hero trees ----
  // tree: 'common' or a class id. req: nodes to own first. fx: what the node adds to the perks.
  // Perk keys (dice.js reads them as numbers; 0 / missing = off):
  //   hp: max health; camp: camp sleep heals more; block: block (Mage: Aura) on turn 1 of each fight;
  //   gold: start gold; shop: camp upgrades cost this share less; rr: tree re-rolls a fight (own dice stream);
  //   cards: battle rewards show this many more gear cards (drawn after the code's own picks);
  //   wind: once a run, at 0 health come back at this share of max health;
  //   skillStart / skillMax: the class skill (Fury, mana) at the start of a fight / its cap (class defs:
  //   D.CLASSES[].skillStart, .skillMax); auraMax: the Mage's Aura cap; wup: the starting weapon begins +;
  //   art: the class artifact also shows up as an extra pick (own stream, odds M.ART_ODDS);
  //   torch: Torch burns more; freeAim: once a fight, Aim a 2nd die the same turn; duck: Duck blocks more;
  //   trap: Trap lasts longer. Guardian: grudgeStart, grudgeMax (class def + tree), thornsSlow (Thorns drop every 2nd turn).
  M.ART_ODDS = 0.4;
  // v1.31.0 tuning (the game got harder, so the tree matters more): Coin Purse 15 -> 20 gold, Warm Fire 3 -> 5, Guard Up
  // 2 -> 3, Lucky Roll 1 -> 2 re-rolls, Up Again 30% -> 50%; the Mage and Guardian trees were too strong with them:
  // Spark Start 2 -> 1 mana, Deep Well +2 -> +1, Thick Aura +2 -> +1, Old Grudge 2 -> 1.
  // Costs (v1.29.0 tuning, tools/dice-sim.js): Common 210, a class 120-130; about 15-20 Pips a run, so the
  // trees fill in about 30-45 runs (REPORT-v1.29.0.md).
  M.NODES = [
    { id: 'tough1', tree: 'common', name: 'Tough I', cost: 5, req: [], fx: { hp: 2 }, text: '+2 max health.' },
    { id: 'tough2', tree: 'common', name: 'Tough II', cost: 10, req: ['tough1'], fx: { hp: 2 }, text: '+2 max health more.' },
    { id: 'tough3', tree: 'common', name: 'Tough III', cost: 20, req: ['tough2'], fx: { hp: 2 }, text: '+2 max health more.' },
    { id: 'purse', tree: 'common', name: 'Coin Purse', cost: 5, req: [], fx: { gold: 20 }, text: 'Start each run with 20 gold.' },
    { id: 'haggle', tree: 'common', name: 'Haggle', cost: 10, req: ['purse'], fx: { shop: 0.1 }, text: 'Camp upgrades cost 10% less (18 gold).' },
    { id: 'fire', tree: 'common', name: 'Warm Fire', cost: 15, req: ['tough1'], fx: { camp: 5 }, text: 'Sleeping at a camp heals 5 more.' },
    { id: 'guard', tree: 'common', name: 'Guard Up', cost: 25, req: ['fire'], fx: { block: 3 }, text: 'Start each fight with 3 block (the Mage: 3 Aura).' },
    { id: 'roll', tree: 'common', name: 'Lucky Roll', cost: 25, req: ['haggle'], fx: { rr: 2 }, text: '2 more re-rolls in every fight (level 5 too). They roll their own dice.' },
    { id: 'look', tree: 'common', name: 'Second Look', cost: 35, req: ['roll'], fx: { cards: 1 }, text: 'Battle rewards show 1 more card.' },
    { id: 'up', tree: 'common', name: 'Up Again', cost: 60, req: ['tough3', 'guard'], fx: { wind: 0.5 }, text: 'Once a run, at 0 health you get up with 50% health.' },
    // Warrior
    { id: 'w-start', tree: 'warrior', name: 'Hot Blood', cost: 20, req: [], fx: { skillStart: 1 }, text: 'Start each fight with Fury 1 (new runs: codes with a weapon letter).' },
    { id: 'w-max', tree: 'warrior', name: 'Deep Rage', cost: 25, req: ['w-start'], fx: { skillMax: 1 }, text: 'Fury goes up to 4, not 3.' },
    { id: 'w-torch', tree: 'warrior', name: 'Hot Torch', cost: 15, req: [], fx: { torch: 1 }, text: 'Torch burns 3, not 2.' },
    { id: 'w-wup', tree: 'warrior', name: 'Honed Edge', cost: 35, req: ['w-torch'], fx: { wup: 1 }, text: 'Your starting weapon begins +. It still goes ++ after the floor 2 boss.' },
    { id: 'w-art', tree: 'warrior', name: 'Drum Call', cost: 25, req: ['w-max'], fx: { art: 1 }, text: 'Battle Drum shows up more often (an extra pick).' },
    // Archer
    { id: 'a-aim', tree: 'archer', name: 'Quick Aim', cost: 20, req: [], fx: { freeAim: 1 }, text: 'Once a fight, you may Aim a 2nd die in the same turn.' },
    { id: 'a-duck', tree: 'archer', name: 'Low Duck', cost: 15, req: [], fx: { duck: 1 }, text: 'Duck also blocks 1 more.' },
    { id: 'a-trap', tree: 'archer', name: 'Long Trap', cost: 25, req: ['a-duck'], fx: { trap: 1 }, text: 'Trap: the foe is Weak 1 turn longer.' },
    { id: 'a-wup', tree: 'archer', name: 'Strung Bow', cost: 35, req: ['a-aim'], fx: { wup: 1 }, text: 'Your bow begins +. It still goes ++ after the floor 2 boss.' },
    { id: 'a-art', tree: 'archer', name: 'Prism Call', cost: 25, req: ['a-trap'], fx: { art: 1 }, text: 'Prism Quiver shows up more often (an extra pick).' },
    // Mage
    { id: 'm-start', tree: 'mage', name: 'Spark Start', cost: 20, req: [], fx: { skillStart: 1 }, text: 'Start each fight with 1 mana.' },
    { id: 'm-max', tree: 'mage', name: 'Deep Well', cost: 25, req: ['m-start'], fx: { skillMax: 1 }, text: 'Mana goes up to 16, not 15.' },
    { id: 'm-aura', tree: 'mage', name: 'Thick Aura', cost: 25, req: [], fx: { auraMax: 1 }, text: 'Aura goes up to 13, not 12 (Still Mind: 19).' },
    { id: 'm-wup', tree: 'mage', name: 'Tuned Well', cost: 35, req: ['m-aura'], fx: { wup: 1 }, text: 'Your well begins +. It still goes ++ after the floor 2 boss.' },
    { id: 'm-art', tree: 'mage', name: 'Pearl Dive', cost: 25, req: ['m-max'], fx: { art: 1 }, text: 'Mana Pearl shows up more often (an extra pick).' },
    // Guardian (v1.29.0): the class numbers are on D.CLASSES guardian (grudgeStart 0, grudgeMax 10, thornsFade 1).
    { id: 'g-start', tree: 'guardian', name: 'Old Grudge', cost: 20, req: [], fx: { grudgeStart: 1 }, text: 'Start each fight with Grudge 1.' },
    { id: 'g-max', tree: 'guardian', name: 'Long Memory', cost: 25, req: ['g-start'], fx: { grudgeMax: 2 }, text: 'Grudge goes up to 12, not 10 (Old Scar: 17).' },
    { id: 'g-thorns', tree: 'guardian', name: 'Slow Thorns', cost: 25, req: [], fx: { thornsSlow: 1 }, text: 'Thorns drop by 1 only every 2nd turn, not every turn.' },
    { id: 'g-wup', tree: 'guardian', name: 'Braced Shield', cost: 35, req: ['g-thorns'], fx: { wup: 1 }, text: 'Your shield begins +. It still goes ++ after the floor 2 boss.' },
    { id: 'g-art', tree: 'guardian', name: 'Scar Call', cost: 25, req: ['g-max'], fx: { art: 1 }, text: 'Old Scar shows up more often (an extra pick).' }
  ];
  M.TREES = ['common'].concat(D.CLASSES.map(function (k) { return k.id; }));
  M.node = function (id) { for (var i = 0; i < M.NODES.length; i++) if (M.NODES[i].id === id) return M.NODES[i]; return null; };
  M.treeNodes = function (tree) { return M.NODES.filter(function (n) { return n.tree === tree; }); };
  M.treeCost = function (tree) { return M.treeNodes(tree).reduce(function (a, n) { return a + n.cost; }, 0); };

  // ---- foe threats (level 5 only, shown as L5+N): foe numbers only ----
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
    { id: 'trait', name: 'More Traits', ranks: 1, pts: 2, text: 'Every foe has 1 more trait.' }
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
    return { hp: 0.1 * (t.hp || 0), hit: t.hit || 0, eblock: t.eblock ? 3 : 0, boss: 0.2 * (t.boss || 0), camp: t.camp ? 0.25 : 0, gold: t.gold ? 0.25 : 0, weak: t.weak ? 1 : 0, guard: t.guard || 0, trait: t.trait ? 1 : 0 };
  };
  // 'L5+4' for a level 5 run with 4 threat points, else ''.
  M.threatLabel = function (s) { var p = s && s.level === 5 ? M.threatPts(s.thrPick) : 0; return p ? 'L5+' + p : ''; };

  // ---- the player's saved state ----
  // { pips: wallet, earned: all time, own: [node ids], played: { cls: true }, threats: { id: rank } }
  M.blank = function () { return { pips: 0, earned: 0, own: [], played: {}, threats: {} }; };
  M.clean = function (o) {
    var st = M.blank();
    if (!o || typeof o !== 'object') return st;
    st.pips = Math.max(0, o.pips | 0); st.earned = Math.max(st.pips, o.earned | 0);
    st.own = (Array.isArray(o.own) ? o.own : []).filter(function (id, i, a) { return M.node(id) && a.indexOf(id) === i; });
    if (o.played && typeof o.played === 'object') D.CLASSES.forEach(function (k) { if (o.played[k.id]) st.played[k.id] = true; });
    st.threats = M.cleanThreats(o.threats);
    return st;
  };
  // The hero tree opens with a run won (any level, not Zen): lv is the page's level record ({ won }).
  M.treeOpen = function (lv) { return !!lv && lv.won >= 0; };
  // A class tree also needs a run played with that class (won or lost).
  M.tabOpen = function (st, lv, tree) { return M.treeOpen(lv) && (tree === 'common' || !!st.played[tree]); };
  // Threats open with a level 5 win.
  M.threatsOpen = function (lv) { return !!lv && lv.won >= 5; };
  M.owns = function (st, id) { return st.own.indexOf(id) >= 0; };
  // '' or why node id cannot be bought now.
  M.cantBuy = function (st, lv, id) {
    var n = M.node(id);
    if (!n) return 'No such node.';
    if (M.owns(st, id)) return 'You have it.';
    if (!M.treeOpen(lv)) return 'Win a run to open the hero tree.';
    if (!M.tabOpen(st, lv, n.tree)) return 'Play a run as the ' + D.cls(n.tree).name + ' to open this tree.';
    var need = n.req.filter(function (r) { return !M.owns(st, r); });
    if (need.length) return 'Get ' + need.map(function (r) { return M.node(r).name; }).join(' and ') + ' first.';
    if (st.pips < n.cost) return 'Needs ' + n.cost + ' Pips. You have ' + st.pips + '.';
    return '';
  };
  M.buy = function (st, lv, id) {
    if (M.cantBuy(st, lv, id)) return false;
    st.pips -= M.node(id).cost;
    st.own.push(id);
    return true;
  };
  // Free respec: every node back, every Pip spent back. tree: one tab only, or all.
  M.spentOn = function (st, tree) { return st.own.reduce(function (a, id) { var n = M.node(id); return a + (!tree || n.tree === tree ? n.cost : 0); }, 0); };
  M.respec = function (st, tree) {
    var back = M.spentOn(st, tree);
    st.own = st.own.filter(function (id) { return tree && M.node(id).tree !== tree; });
    st.pips += back;
    return back;
  };
  // The perks a run of class cls gets from the nodes owned (Common + that class), or null for none.
  M.perks = function (own, cls) {
    var p = {}, any = false;
    (own || []).forEach(function (id) {
      var n = M.node(id);
      if (!n || (n.tree !== 'common' && n.tree !== cls)) return;
      for (var k in n.fx) { p[k] = (p[k] || 0) + n.fx[k]; any = true; }
    });
    return any ? p : null;
  };
  // Pips for a finished run go in the wallet; the class counts as played.
  M.earn = function (st, s) {
    var n = M.pips(s);
    st.pips += n; st.earned += n;
    if (s && s.cls) st.played[s.cls] = true;
    return n;
  };

  // ---- a run ----
  // Give a new run (D.newRun) its perks and threats. Called once, before the first room.
  // own: node ids; thr: the threat pick (used on level 5 runs only). Nothing owned and no threats: no change.
  M.apply = function (s, own, thr) {
    if (!s) return s;
    var p = M.perks(own, s.cls), t = s.level === 5 ? M.cleanThreats(thr) : {};
    s.tree = p;
    s.thr = M.threats(t);
    s.thrPick = s.thr ? t : null;
    if (p) {
      if (p.hp) { s.maxHp += p.hp; s.hp += p.hp; }
      if (p.gold) s.gold += p.gold;
      if (p.wup && D.locked(s, 0) && !s.gear[0].up) s.gear[0].up = true;
    }
    return s;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else root.DiceMeta = M;
})(typeof window !== 'undefined' ? window : globalThis);
