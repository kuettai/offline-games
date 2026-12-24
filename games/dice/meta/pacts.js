// Pip Climb meta, part 3: pacts, signature boxes and pact challenges. Pure logic (no DOM).
(function (root) {
  'use strict';
  var M = typeof module !== 'undefined' && module.exports ? require('./trees.js') : root.DiceMeta;
  var priv = M._p;   // names shared between the meta parts (CODE-STRUCTURE.md)
  var D = priv.D;
  // ---- pacts (v1.33.0): strong, each with a downside. The Pacts tab of the hero tree; hold M.PACT_MAX at most ----
  // A pact you hold is on in every run it fits (fits: classes / weapons; none = every class). A pact whose downside
  // only costs some builds fits only them (Small Change: big-dice weapons). fx: the run's s.pact (dice.js P(s, key)):
  //   hit: every hit +n (f.glass); hpCut: max health less; chain: top-face dice roll more (a turn at most), 1s cost 1;
  //   heavy / fewer: each die 1 higher / dice fewer; rr / rrHurt: re-rolls a fight / health a re-roll; corner: hits at half
  //   health or less +n, above it -1 (gold / camp: gold x(1 + n), camp sleep less: no pact uses them now); bond / bondCut: two-dice cards +n / one-die attacks -n; small: +1 die,
  //   two d6 become d4; spellCut / wellPer: spells cost less / the well's dice a turn; thornsX / blockCut: Thorns x(1 + n) /
  //   block less; fury: each Fury stack +n.
  M.PACT_COST = 30;
  M.PACT_MAX = 2;
  M.BIG_DICE = ['sword', 'fire', 'longbow', 'cross', 'tower', 'mace'];
  M.PACTS = [
    { id: 'p-glass', name: 'Glass Heart', fx: { hit: 1, hpCut: 12 }, up: 'Every hit you deal is 1 more.', down: 'Max health \u221212.' },
    { id: 'p-chain', name: 'Chain Roll', fx: { chain: 2, chainOnes: 2 }, up: 'A die on its top face (6; a d4: 4) rolls 1 more die (2 a turn at most). The Magician: a 10 in the turn\u2019s roll gives 1 more re-roll.', down: 'A turn you roll two or more 1s costs 1 health (the Magician: three or more 1s in the turn\u2019s roll).' },
    { id: 'p-heavy', name: 'Heavy Dice', fx: { heavy: 1, fewer: 1 }, up: 'Each die rolls 1 higher (the top face stays top).', down: 'You roll 1 die fewer each turn (the Magician: 1 re-roll a turn, not 2).' },
    { id: 'p-paid', name: 'Paid Rolls', fx: { rr: 3, rrHurt: 1 }, up: '3 more re-rolls in every fight (level 3 too).', down: 'Each re-roll costs 1 health.' },
    { id: 'p-corner', name: 'Cornered', fx: { corner: 1, cornerDown: 2 }, up: 'At half health or less, every hit you deal is 1 more.', down: 'Above half health, every hit you deal is 2 less.' },
    { id: 'p-bond', name: 'Twin Bond', cls: ['warrior', 'archer', 'guardian', 'druid'], fx: { bond: 2, bondCut: 1 }, up: 'Two-dice cards count 2 more.', down: 'One-die attack cards (not your weapon) deal 1 less.' },
    { id: 'p-small', name: 'Small Change', weapons: M.BIG_DICE, fx: { small: 1 }, up: '+1 die.', down: 'Two of your d6 become d4 (1\u20134).' },
    // v1.70.0 the Magician's pact (dice.js D.HAND.wager, D.handRR).
    { id: 'p-wager', name: 'Heavy Wager', cls: ['magician'], fx: { wager: 1 }, up: 'Three of a Kind or better deals half again.', down: '1 re-roll a turn, not 2.' },
    // Foe dice round 2: locked until you own the Guardian's Sentry Die box (needBox; no run challenge).
    // v1.85.0 the shop's pact (user pick): 3 item types into a run, at full strength; no Herbs (dice.js D.herbMax).
    { id: 'p-pack', name: 'Packrat', fx: { pack: 1, noHerb: 1 }, up: 'Carry 3 shop item types into a run, not 2 (still 2 of each).', down: 'No Herbs in a run: none to start, none to find. A Herbs reward is +5 max health instead.' },
    { id: 'p-sentry', name: 'Sentry Oath', cls: ['warrior', 'archer', 'mage', 'druid', 'magician'], fx: { sentry: 1, noDie: 1 }, up: 'From level 2: the Sentry Die in every fight (1 more d4 each turn, foe dice only).', down: 'Dice you gain are d4s (the Mage and the Magician: you never gain a die).' }
  ];
  // ---- v1.87.0 signature boxes (pacts round 2, design offline-apps-design/research-pacts/ROUND2.md c2): each class tree has
  // one locked box, its Great power (Wild Fury, Thorn Oath, Lean Spells and Feral Oath moved out of the pact list; Volley
  // and the Magician's box are new). It opens with a task done as a DIFFERENT class (by), then costs Pips like a box and
  // takes no pact slot. Ids kept from the pacts, so a save that held or opened one owns or opens the box (no loss).
  // fx: read by dice.js as pact perks (P(s, key), M.pperks). Tasks: s.ach.sig[id], set in the run by dice.js (D.sigDone).
  M.SIG_COST = 30;
  M.OATH_X = 3;   // v1.132.0 (default x3 until the user picks; x4 or x2 is this one line) Thorn Oath: Thorns hit this many times as hard (pact fx thornsX = M.OATH_X - 1)
  M.SIGS = [
    { id: 'p-wild', cls: 'warrior', by: 'guardian', name: 'Wild Fury', fx: { fury: 4, hpCut: 6 }, up: 'Each Fury stack deals 4 more.', down: 'Max health \u22126.',
      task: 'As the Guardian, fill your Grudge to 10 or more 3 times in one run.' },
    { id: 'p-volley', cls: 'archer', by: 'mage', name: 'Volley', fx: { volley: 4, hpCut: 4 }, up: 'Each hit after your first in a turn deals 4 more.', down: 'Max health \u22124.',
      task: 'As the Mage, land 5 spell hits in one turn (level 3 or up; an Arc that hits twice counts 2).' },
    { id: 'p-lean', cls: 'mage', by: 'druid', name: 'Lean Spells', fx: { spellCut: 1, wellPer: 2 }, up: 'Spells cost 1 less (not all-mana spells).', down: 'Your well takes 2 dice a turn at most.',
      task: 'As the Druid, fill the Grove twice in one fight (transform twice).' },
    // v1.132.0 Thorn Oath: Thorns xM.OATH_X (the user's pact number; x3 or x2 is a one-line change of M.OATH_X).
    { id: 'p-oath', cls: 'guardian', by: 'warrior', name: 'Thorn Oath', fx: { thornsX: M.OATH_X - 1, blockCut: 1 }, up: 'Thorns hit ' + M.OATH_X + ' times as hard.', down: 'Every block you gain is 1 less.',
      task: 'As the Warrior, win a fight after taking 8 or more hits in it (level 3 or up).' },
    { id: 'p-feral', cls: 'druid', by: 'magician', name: 'Feral Oath', fx: { formHeal: 3, grove: 4 }, up: 'Each transform heals 3.', down: 'The Grove needs 16 pips, not 12.',
      task: 'As the Magician, heal 10 or more in one fight (level 2 or up).' },
    { id: 'p-billing', cls: 'magician', by: 'archer', name: 'Top Billing', fx: { kRank: 1.5 }, up: 'Bigger hands hit more: Pair +1, Two Pair +3, Three of a Kind +4, Flush +6, Straight +7, Full House +9, Four of a Kind +10.', down: 'None.',
      task: 'As the Archer, Aim on every turn of a boss fight but the last (level 3 or up).' }
  ];
  M.SIG_BOX = {};
  M.SIGS.forEach(function (x) { M.SIG_BOX[x.cls] = x.id; });
  // ---- pact challenges (v1.38.0): each pact is locked until its challenge is done; then it still costs Pips to hold ----
  // st.ach: { pact id: count }; done at count >= need. A run counts once, when it ends (M.achRun), and only a run from
  // v1.38.0 on (s.ach: what it did, kept by dice.js); Zen and the tutorial count for none. A pact held from before stays held.
  // s.ach keys: die (an extra die taken: Big / Small Die, Pebble Pouch, Early Die), hurt (health lost on floor 1 or 2),
  // sleep (a camp sleep), chest (a chest room taken), buy (gold paid at a camp), spells (most spells in one turn),
  // bossT (fewest turns a boss took), low (a boss beaten at 3 health or less).
  M.CHAIN_TURNS = 1;   // Chain Roll: a boss in this many turns. 1 is in reach: the bot (Storm Well, full legal tree, L3) does it on floor 1
  function won(s) { return !!(s.over && s.over.won); }
  function l5t(s) { return s.level === D.TOP && M.threatPts(s.thrPick) >= 2; }   // v1.89.0: level 3 (was 5)
  M.ACH = [
    { id: 'p-heavy', need: 1, lbl: 'Done', text: 'Win level 3 as the Warrior with 2+ threat points, and never take an extra die (no Big or Small Die, Pebble Pouch or Early Die).', test: function (s, a) { return won(s) && s.cls === 'warrior' && l5t(s) && !a.die; } },
    { id: 'p-bond', need: 8, lbl: 'Archer L3+ wins', text: 'Win level 3 or up as the Archer, 8 times.', test: function (s, a) { return won(s) && s.cls === 'archer' && s.level >= 3; } },
    { id: 'p-chain', need: 1, lbl: 'Done', text: 'Beat a floor boss in ' + (M.CHAIN_TURNS === 1 ? 'one turn' : M.CHAIN_TURNS + ' turns') + ' (level 3 or up).', test: function (s, a) { return s.level >= 3 && (a.bossT || 99) <= M.CHAIN_TURNS; } },
    { id: 'p-corner', need: 1, lbl: 'Done', text: 'Beat a boss with 3 health or less left.', test: function (s, a) { return !!a.low; } },
    { id: 'p-glass', need: 1, lbl: 'Done', text: 'Win level 3 with no camp sleep and no chest room.', test: function (s, a) { return won(s) && s.level >= 3 && s.level !== D.ZEN && !a.sleep && !a.chest; } },
    { id: 'p-paid', need: 1, lbl: 'Done', text: 'Win a run without paying gold for a camp upgrade.', test: function (s, a) { return won(s) && !a.buy; } },
    { id: 'p-wager', need: 1, lbl: 'Done', text: 'As the Magician, play a Straight, a Flush, a Full House and a Four of a Kind in one fight (level 2 or up).', test: function (s, a) { return s.cls === 'magician' && s.level >= 2 && (a.hands || 0) >= 4; } },
    // Foe dice round 2: Sentry Oath opens with a tree box, not a run (box: owned in st.own).
    { id: 'p-sentry', need: 1, lbl: 'Sentry Die box', box: 'g-sentry', text: 'Own the Guardian\u2019s Sentry Die box (Guardian tree, Firm Footing side).', test: function () { return false; } },
    // v1.85.0 Packrat suits the Guardian best (block and Thorns, few heals); its challenge is the Mage's.
    { id: 'p-pack', need: 1, lbl: 'Done', text: 'As the Mage, win level 2 or up and use 3 shop items in that run.', test: function (s, a) { return won(s) && s.cls === 'mage' && s.level >= 2 && (a.items || 0) >= 3; } },
    { id: 'p-small', need: 3, lbl: 'Runs ended with 100+ gold', text: 'End 3 runs (won or lost) with 100 gold or more.', test: function (s, a) { return (s.gold || 0) >= 100; } }
  ].concat(M.SIGS.map(function (x) { return { id: x.id, need: 1, lbl: 'Task', sig: true, text: x.task, test: function (s, a) { return !!(a.sig && a.sig[x.id]); } }; }));
  M.ach = function (id) { for (var i = 0; i < M.ACH.length; i++) if (M.ACH[i].id === id) return M.ACH[i]; return null; };
  M.achN = function (st, id) { var a = M.ach(id); if (a.box) return st.own && st.own.indexOf(a.box) >= 0 ? 1 : 0; return Math.min(a.need, (st.ach && st.ach[id]) || 0); };
  M.achDone = function (st, id) { var a = M.ach(id); return !a || M.achN(st, id) >= a.need; };
  // 'Archer L3+ wins: 5/8'
  M.achProgress = function (st, id) { var a = M.ach(id); return a.lbl + ': ' + M.achN(st, id) + '/' + a.need; };
  // A run that ended: count it for each challenge it meets (not done yet). Returns { got: [ids counted], done: [ids now done] }.
  M.achRun = function (st, s) {
    var out = { got: [], done: [] };
    if (!s || !s.ach || typeof s.ach !== 'object' || s.tut || s.level === D.ZEN || !s.over) return out;
    st.ach = st.ach || {};
    M.ACH.forEach(function (a) {
      if (a.box || M.achDone(st, a.id) || !a.test(s, s.ach)) return;
      st.ach[a.id] = M.achN(st, a.id) + 1;
      out.got.push(a.id);
      if (M.achDone(st, a.id)) out.done.push(a.id);
    });
    return out;
  };
  // Retry fight (the run is back on): take back what achRun counted, except a challenge it finished (that stays done).
  M.achUndo = function (st, ids) {
    (ids || []).forEach(function (id) { if (M.ach(id) && !M.achDone(st, id) && st.ach[id] > 0) st.ach[id]--; });
  };
  M.PACTS.forEach(function (p) {
    p.tree = 'pact'; p.cost = M.PACT_COST; p.req = [];
    p.text = p.up + ' But: ' + p.down.charAt(0).toLowerCase() + p.down.slice(1);
    M.NODES.push(p);
  });
  // The signature boxes: one per class tree, its own branch 'S' (the tree screen: under A and B).
  M.SIGS.forEach(function (x) {
    M.NODES.push({ id: x.id, tree: x.cls, br: 'S', sig: true, by: x.by, row: 0, name: x.name, cost: M.SIG_COST, req: [], fx: x.fx, up: x.up, down: x.down,
      text: x.up + (x.down === 'None.' ? '' : ' But: ' + x.down.charAt(0).toLowerCase() + x.down.slice(1)) });
  });
  M.isSig = function (n) { return !!(n && n.sig); };
  // 'Signature boxes open: 2/6' (Stats, the tree).
  M.sigOpen = function (st) { return M.SIGS.filter(function (x) { return M.achDone(st, x.id); }).length; };
  // Does pact p fit a run of class cls with weapon w?
  M.pactFits = function (p, cls, w) {
    if (p.cls && p.cls.indexOf(cls) < 0) return false;
    if (p.weapons && p.weapons.indexOf(w) < 0) return false;
    return true;
  };
  // Who a pact fits, in words ('' = everyone).
  M.pactFor = function (p) {
    if (p.weapons) return 'Only: ' + p.weapons.map(function (w) { return D.weapon(w).name; }).join(', ') + '.';
    if (p.cls) return 'Only the ' + p.cls.map(function (c) { return D.cls(c).name; }).join(', the ') + '.';
    return '';
  };
  M.pactsHeld = function (st) { return st.own.filter(function (id) { var n = M.node(id); return n && n.tree === 'pact'; }); };
  // v1.88.2 the pact switch (user: 'no way to disable Pacts'): st.off = { pact id: 1 } for a held pact switched off.
  // Off: held, no effect, no slot. Free, any time; a run keeps the pacts it started with (dice-ui s.perkOwn). The slots
  // (M.PACT_MAX) count the pacts on. Signature boxes are class tree boxes (n.sig, no slot): they have no switch.
  M.pactOn = function (st, id) { return M.owns(st, id) && M.node(id).tree === 'pact' && !(st.off && st.off[id]); };
  M.pactsOn = function (st) { return M.pactsHeld(st).filter(function (id) { return !(st.off && st.off[id]); }); };
  // What a new run gets: st.own without the pacts switched off.
  M.activeOwn = function (st) { return st.own.filter(function (id) { return !(st.off && st.off[id]); }); };
  // v1.168.0 a hero tree switched off (user: 'disable common or class or subclass tree, instead of refund, to simulate
  // a run'): st.toff = { tree id: 1 } ('common', a class id, a weapon id). Off: its boxes stay bought (no refund) and
  // a new run starts without them, the class's signature box too (it sits in that tree). Free, any time, kept for the
  // next runs. Pips, XP, quests and records are the same as a run with the tree on (never more).
  M.treeKind = function (tree) { return tree === 'common' ? 'common' : M.WT[tree] ? 'sub' : M.CLASS_IDS.indexOf(tree) >= 0 ? 'class' : null; };
  M.treeOn = function (st, tree) { return !(st && st.toff && st.toff[tree]); };
  M.treeSwitch = function (st, tree, on) {
    if (!M.treeKind(tree)) return false;
    st.toff = st.toff || {};
    if (on) delete st.toff[tree]; else st.toff[tree] = 1;
    return true;
  };
  // own without the boxes of the trees off (off: { tree id: 1 }) or of the kinds off (kinds: ['common', 'class', 'sub']).
  M.dropTrees = function (own, off, kinds) {
    return (own || []).filter(function (id) { var n = M.node(id), k = n && M.treeKind(n.tree); return !n || !k || !((off && off[n.tree]) || (kinds && kinds.indexOf(k) >= 0)); });
  };
  // What a new run gets: st.own without the pacts and the trees switched off.
  M.runOwn = function (st) { return M.dropTrees(M.activeOwn(st), st.toff); };
  // The kinds a run of class cls with weapon w loses boxes from, in order: [] when none.
  M.offKinds = function (st, cls, w) {
    var a = M.activeOwn(st), out = [];
    [['common', 'common'], [cls, 'class'], [w, 'sub']].forEach(function (x) { if (!M.treeOn(st, x[0]) && a.some(function (id) { return M.node(id).tree === x[0]; })) out.push(x[1]); });
    return out;
  };
  // '' or why held pact id cannot be switched on (on: true) or off now.
  M.cantSwitch = function (st, id, on) {
    var n = M.node(id);
    if (!n || n.tree !== 'pact' || !M.owns(st, id)) return 'You do not hold that pact.';
    if (on === M.pactOn(st, id)) return '';
    if (on && M.pactsOn(st).length >= M.PACT_MAX) return M.PACT_MAX + ' pacts are on. Switch one off first.';
    if (!on && id === 'p-pack' && M.kitN(st) > M.KIT_TYPES) return 'You carry ' + M.kitN(st) + ' shop item kinds. Take one back first.';
    return '';
  };
  M.pactSwitch = function (st, id, on) {
    if (M.cantSwitch(st, id, on)) return false;
    st.off = st.off || {};
    if (on) delete st.off[id]; else st.off[id] = 1;
    return true;
  };
  // The pact perks a run gets (the held pacts that fit it), or null.
  M.pperks = function (own, cls, w) {
    var p = {}, any = false;
    (own || []).forEach(function (id) {
      var n = M.node(id);
      if (!n || !(n.sig ? n.tree === cls : n.tree === 'pact' && M.pactFits(n, cls, w))) return;   // v1.87.0 + the class's signature box
      for (var k in n.fx) { p[k] = (p[k] || 0) + n.fx[k]; any = true; }
    });
    return any ? p : null;
  };
  M.WEAPON_IDS = [];
  Object.keys(M.WT).forEach(function (w) {
    M.WEAPON_IDS.push(w);
    M.WT[w].forEach(function (b, bi) {
      var br = bi ? 'B' : 'A', p = w + '-' + br.toLowerCase(), two = b[5], pr = two ? p + '2' : p + '1', C = two ? M.WT_COST : [M.WT_COST4[0], 0, M.WT_COST4[1], M.WT_COST4[2]];
      var t = [[b[1], '1', 1, [], null, 0, C[0]]].concat(two ? [[two, '2', 1, [p + '1'], null, 1, C[1]]] : [], [[b[2], 'x', 2, [pr], null, two ? 2 : 1, C[2]], [b[3], 'y', 2, [pr], null, two ? 2 : 1, C[2]], [b[4], '3', 3, [], [p + 'x', p + 'y'], two ? 3 : 2, C[3]]]);
      if (two) M.SPLIT[p + two[3]] = (M.SPLIT[p + two[3]] || []).concat(p + '2');
      t.forEach(function (x) {
        var n = { id: p + x[1], tree: w, br: br, tier: x[2], row: x[5], name: x[0][0], cost: x[6], req: x[3], fx: x[0][1], text: x[0][2] };
        if (x[2] === 2) n.pick = p;
        if (x[4]) n.any = x[4];
        M.NODES.push(n);
      });
    });
  });
  M.branchName = function (tree, br) {
    if (M.BRANCHES[tree]) return M.BRANCHES[tree][br];
    var b = M.WT[tree];
    return b ? b[br === 'B' ? 1 : 0][0] : '';
  };
  M.isWeaponTree = function (tree) { return !!M.WT[tree]; };
  // The weapon trees of a class, in the class's weapon order.
  M.weaponTrees = function (cls) { return D.cls(cls).weapons.map(function (w) { return w.id; }).filter(function (id) { return !!M.WT[id]; }); };
  M.node = function (id) { for (var i = 0; i < M.NODES.length; i++) if (M.NODES[i].id === id) return M.NODES[i]; return null; };
  M.treeNodes = function (tree) { return M.NODES.filter(function (n) { return n.tree === tree; }); };
  M.treeCost = function (tree) { return M.treeNodes(tree).reduce(function (a, n) { return a + n.cost; }, 0); };

})(typeof window !== 'undefined' ? window : globalThis);
