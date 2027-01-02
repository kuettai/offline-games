// Pip Climb Library (v1.80.0): every class, weapon, card, artifact, gift, status, foe, foe die, pact, threat and
// hero tree box, built from the game's own tables (dice.js, dice-meta.js) so it never goes stale. UI only: it reads
// the rules, never changes them. Spoilers: what the player has not met yet (a class or weapon not opened, a card,
// artifact, gift or foe die never offered or held, a foe never fought) is a '?' row with no text, until Show all.
// 'seen' lives in the meta save (og.dice.meta.v1: seen, libAll; dice-meta.js M.clean keeps them).
// L.build(ctx) is pure (tests/logic-library.test.js); L.render draws it into #lib (dice-ui.js wires it).
(function (root) {
  'use strict';
  var D = root.Dice || (typeof require === 'function' ? require('./dice.js') : null);
  var M = root.DiceMeta || (typeof require === 'function' ? require('./dice-meta.js') : null);
  var L = {};
  L.TABS = [['basics', 'Basics'], ['classes', 'Classes'], ['cards', 'Cards'], ['arts', 'Artifacts & Gifts'], ['status', 'Statuses & tags'],
    ['foes', 'Foes'], ['pacts', 'Pacts & Threats'], ['tree', 'Tree']];
  // seen kinds: c cards (gear, belt items), a artifacts, g gifts, f foes, d foe dice.
  var KIND = { c: function () { return D.CARDS; }, a: function () { return D.ARTS; }, g: function () { return D.GIFTS; }, f: function () { return D.FOES; }, d: function () { return D.FDICE; } };
  L.cleanSeen = function (o) {
    var out = {};
    Object.keys(KIND).forEach(function (k) {
      out[k] = {}; var t = KIND[k](), src = o && typeof o === 'object' && o[k];
      if (src && typeof src === 'object') for (var id in src) if (src[id] && Object.prototype.hasOwnProperty.call(t, id)) out[k][id] = 1;
    });
    return out;
  };
  function add(seen, k, id) { if (!id || seen[k][id] || !Object.prototype.hasOwnProperty.call(KIND[k](), id)) return 0; seen[k][id] = 1; return 1; }
  // What run s shows the player now: gear and belt held, the offer on screen, artifacts, gifts (held and offered), the foe and its dice.
  L.mark = function (seen, s) {
    if (!s) return 0;
    var n = 0, f = s.fight;
    (s.gear || []).forEach(function (g) { n += add(seen, 'c', g && g.id); });
    (s.belt || []).forEach(function (b) { n += add(seen, 'c', b && b.id); });
    (s.offer || []).forEach(function (o) { if (!o) return; n += o.t === 'art' ? add(seen, 'a', o.id) : o.t === 'hone' ? 0 : add(seen, 'c', o.id); });
    (s.arts || []).forEach(function (id) { n += add(seen, 'a', id); });
    (s.gifts || []).concat(s.giftOffer || []).forEach(function (id) { n += add(seen, 'g', id); });
    if (f && f.foe !== 'dummy') { n += add(seen, 'f', f.foe); (f.fd || []).forEach(function (x) { n += add(seen, 'd', x && x.id); }); }
    return n;
  };
  // Back-fill from Record stats runs (deck 'id+', arts, picks offered 'gear:id+' style strings, foes fought).
  L.backfill = function (seen, rec) {
    var n = 0, bare = function (x) { return String(x || '').replace(/^\w+:/, '').replace(/\+*$/, ''); };
    ((rec && rec.runs) || []).forEach(function (r) {
      (r.deck || []).forEach(function (x) { n += add(seen, 'c', bare(x)); });
      (r.arts || []).forEach(function (x) { n += add(seen, 'a', x); });
      (r.picks || []).forEach(function (p) { (p.o || []).forEach(function (x) { var id = bare(x); n += add(seen, 'c', id) || add(seen, 'a', id); }); });
      (r.fx || []).forEach(function (x) { if (x.foe !== 'dummy') n += add(seen, 'f', x.foe); });
    });
    return n;
  };

  // ---- text helpers (the glossary's, tools/dice-glossary.js) ----
  var C = D.CARDS;
  function opens(n, by) { return n < 0 ? 'Open from the start' : (n === 0 ? 'Opens: win a run' : 'Opens: win level ' + n) + (by ? ' as the ' + by : ''); }
  function uses(c) {
    var t = [];
    if (c.once) t.push('once a fight');
    if (c.spell) { t.push(c.per === 1 ? 'tap to cast, once a turn' : c.per < 99 ? 'tap to cast, ' + c.per + '\u00d7 a turn' : 'tap to cast'); return t.join(', '); }
    if (c.well) return 'any number of dice a turn';
    if (c.many) t.push('1 to ' + c.per + ' dice');
    else if (c.per > 1) t.push(c.per + '\u00d7 a turn');
    if (c.two) t.push('1 or 2 dice');
    if (c.duo) t.push('2 dice: ' + D.duoWords(c.duo));
    if (c.cool) t.push('rests ' + c.rest + (c.rest === 1 ? ' turn' : ' turns'));
    return t.join(', ');
  }
  function cardLine(g) { var k = D.costText(g); return (k ? 'Takes ' + k + ': ' : '') + D.fullText(g); }   // v1.268.6 the whole rule (Magic Quiver's arrows)
  function types(id) { return D.cardTypes({ id: id }).map(function (x) { return D.TYPES[x].name; }); }
  var WEAPON = {};
  D.CLASSES.forEach(function (k) { k.weapons.forEach(function (w) { WEAPON[w.id] = w; }); });
  var hid = function (key) { return { key: key, hid: true }; };

  // ctx: { seen, all, clsOpen(k), wpOpen(w) }. Returns [{ id, name, groups: [{ h, note, rows: [{ key, name, icon, tags, lines } | { key, hid }] }] }].
  L.build = function (ctx) {
    var seen = L.cleanSeen(ctx.seen), all = !!ctx.all;
    var kOpen = function (k) { return all || ctx.clsOpen(k); }, wOpen = function (w) { return (all && !w.secret) || ctx.wpOpen(w); };   // v1.94.0: Show all keeps the secret subclass hidden
    var met = function (k, id) { return all || !!seen[k][id]; };
    var tabs = {};
    L.TABS.forEach(function (t) { tabs[t[0]] = { id: t[0], name: t[1], groups: [] }; });
    function group(tab, h, note) { var g = { h: h, note: note || '', rows: [] }; tabs[tab].groups.push(g); return g; }

    // 1. Basics
    var b = group('basics', 'A turn');
    var lv0 = D.LEVELS[0];
    [['Roll', 'Each turn you roll your dice: ' + D.START_DICE + ' at the start, ' + D.MAX_DICE + ' at most.'],
      ['Put dice on cards', 'Drag a die onto a card, or tap the die, then the card. The box on a card says which dice fit: any, 1\u20133, 2+, odd, even.'],
      ['The Next line', 'By the foe: its next move. Block the hit, or win first.'],
      ['Block', 'Block soaks up the foe\u2019s hits this turn. Then it is gone.'],
      ['End turn', 'Dice you did not use are lost. The foe moves. Then you roll again.'],
      ['Re-rolls', 'Tap Re-roll, pick the dice to roll again, then Roll. Normal: ' + lv0.rr + ' a fight, ' + D.MAX_REROLLS + ' at most.'],
      ['Dice', 'A d6 shows 1\u20136. The Small Die is a d4 (1\u20134). The Mage rolls d4s, the Magician ten d10s a turn.']
    ].forEach(function (r) { b.rows.push({ key: 'b:' + r[0], name: r[0], lines: [r[1]] }); });
    b = group('basics', 'After a battle');
    [['Rewards', 'A battle won: gold, +' + D.WIN_HP + ' max health, maybe a key, and one pick. Skip it: take gold.'],
      ['Healing', 'A fight heals nothing. An elite heals ' + D.ELITE_HEAL[0] + ' (level 3+: ' + D.ELITE_HEAL[1] + '). A boss heals you to ' + Math.round(D.BOSS_HEAL[0] * 100) + '% (level 3+: ' + Math.round(D.BOSS_HEAL[1] * 100) + '%).'],
      ['Herbs', 'A potion, not a card: heals ' + D.HERB.heal + ', ' + D.HERB.uses + ' uses a floor. Herbs+: ' + D.HERB.up + ' uses.'],
      ['Gold', 'Spend it at camps. Gold left at the end gives Pips.']
    ].forEach(function (r) { b.rows.push({ key: 'b:' + r[0], name: r[0], lines: [r[1]] }); });
    b = group('basics', 'The map');
    [['Floors', D.FLOORS + ' floors. Each has its own map, made by the code. Every way up is 6 rooms.'],
      ['Fight', 'A foe. Win for a reward.'],
      ['Elite', 'A skull: a tougher foe, more gold, rare gear.'],
      ['Chest', 'Needs a key. Gives a pick.'],
      ['Camp', 'Sleep to heal ' + Math.round(D.CAMP_HEAL[0] * 100) + '% (level 2+: ' + Math.round(D.CAMP_HEAL[1] * 100) + '%), or pay ' + D.UP_COST + ' gold to upgrade a card. No gold: train for +' + D.TRAIN_HP + ' max health.'],
      ['Event', 'A ? room: a short scene and 2 or 3 choices, no fight.'],
      ['Boss', 'The top room. Open any time (no door).'],
      ['XP', 'Each battle won: a fight ' + D.XP.fight + ' XP, an elite ' + D.XP.elite + ', a boss ' + D.XP.boss + '. At ' + D.XP_AT.join(' and ') + ' XP your weapon goes up a step.']
    ].forEach(function (r) { b.rows.push({ key: 'b:' + r[0], name: r[0], lines: [r[1]] }); });
    b = group('basics', 'Pips and levels');
    b.rows.push({ key: 'b:Pips', name: 'Pips', lines: ['Every run, win or lose: ' + M.EARN.fight + ' a fight, ' + M.EARN.elite + ' an elite, ' + M.EARN.boss + ' a boss, ' + M.EARN.win + ' a run won. Higher levels give more. Spend them in the hero tree.'] });
    D.LEVELS.forEach(function (l) { b.rows.push({ key: 'b:lv' + l.n, name: l.name, lines: [l.rule, 'Re-rolls: ' + l.rr + ' a fight.'] }); });

    // 2. Classes (and 8. Tree's class tabs share the gate)
    D.CLASSES.forEach(function (k) {
      var g = group('classes', k.name);
      if (!kOpen(k)) { g.h = '?'; g.rows.push(hid('k:' + k.id)); return; }
      var art = Object.keys(D.ARTS).filter(function (a) { return D.ARTS[a].cls === k.id; })[0];
      var kit = k.kit.length ? k.kit : [];
      var ql = D.QUESTS.filter(function (q) { var n = q.needs; return n.cls ? n.cls.indexOf(k.id) >= 0 : kit.indexOf(n.gear) >= 0 || k.weapons.some(function (w) { return (w.kit || []).indexOf(n.gear) >= 0; }); });
      var lines = [k.rule];
      if (kit.length) lines.push('Kit: ' + kit.map(function (id) { return C[id].name; }).join(', ') + '.');
      if (art) lines.push('Class artifact: ' + (met('a', art) ? D.ARTS[art].name + '. ' + D.ARTS[art].text : '?'));
      ql.forEach(function (q) { lines.push('Quest: ' + q.name + '. ' + q.goal); });
      if (k.id !== 'warrior') lines.push(k.open < 0 ? 'Open from the start.' : opens(k.open, k.openCls ? D.cls(k.openCls).name : '') + '.');
      g.rows.push({ key: 'k:' + k.id, name: k.name, icon: 'cls-' + k.id, tags: ['Class'], lines: lines });
      k.weapons.forEach(function (w) {
        if (!wOpen(w)) { g.rows.push(hid('w:' + w.id)); return; }
        if (w.id === 'arms') {   // v1.94.0 the Armsmaster (secret): no -, no paths
          g.rows.push({ key: 'w:arms', name: w.name, icon: C.arms.icon, tags: ['Subclass', 'Code A', 'Secret'], lines: [w.rule,
            D.ARMS_BOX.map(function (b, bx) { return D.ARMS_BOXN[bx] + ' box: ' + b.map(function (id) { return C[id].name; }).join(', '); }).join('. ') + '.',
            'A value a form does not take misfires: deal ' + D.ARMS.misfire + '. The form that ends a cycle (Finale): hits and blocks +' + D.ARMS.finale + '.',
            'Temper (a gear pick, a die, a camp): you pick a form; + then ++, each grows its own thing (more damage, block, burn, Weak, Chill or values; Sword+ is ready again once a cycle).',
            'Tower Guard, always on: block ' + D.ARMS.guard + ' and Thorns +' + D.ARMS.guardThorns + ' every turn.',
            'Opens with a won run with each of the 16 weapons of the Warrior, Archer, Guardian and Mage.'] });
          return;
        }
        var l = ['\u2212: ' + cardLine({ id: w.id, up: false, dn: true }) + ' (' + D.minusText(w.id) + ')', 'Base: ' + cardLine({ id: w.id })];
        ['A', 'B'].forEach(function (p) {
          var P = D.PATHS[w.id] && D.PATHS[w.id][p]; if (!P) return;
          var tx = function (up) { return D.cardText({ id: w.id, up: up, path: p }).slice(P.name.length + 2); };
          l.push('Path ' + p + ', ' + P.name + ' (' + M.branchName(w.id, p) + '). +: ' + tx(true) + '. ++: ' + tx(2) + '.');
        });
        if (w.kit) l.push('Kit: ' + w.kit.map(function (id) { return C[id].name; }).join(', ') + '.');
        l.push(opens(w.open, w.cls !== 'warrior' ? k.name : '') + '.');
        g.rows.push({ key: 'w:' + w.id, name: w.name, icon: C[w.id] && C[w.id].icon, tags: [k.id === 'druid' ? 'Beast' : k.id === 'magician' ? 'Subclass' : 'Weapon', 'Code ' + w.ch], lines: l });
      });
      // v1.82.0: each hand line shows an example as d10 dice (r.ex, L.d10).
      if (k.hands) g.rows.push({ key: 'k:hands', name: 'Poker hands', tags: ['Magician'], lines: ['Each turn: roll 10 d10, re-roll the ones not placed up to ' + D.HAND.rr + ' times (shared), then put exactly 5 in Zone A and 5 in Zone B. Each zone plays its hand. One zone may clear a foe die instead: it plays at half.'].concat(D.handRules().map(function (r) { return r[0] + ': ' + r[1]; })),
        ex: [null].concat(D.handRules().map(function (r) { return r[2]; })) });
      // v1.82.0 Full Deck's reward (the quest itself is a line of the class row).
      if (k.hands) g.rows.push({ key: 'k:showman', name: 'Showman', tags: ['Magician', 'Full Deck reward'], lines: ['For the rest of the run, the first time each hand is played in a fight it gets one bonus (the same on a restart): deal +' + D.SHOW_N.hit + ', block +' + D.SHOW_N.blk + ', heal ' + D.SHOW_N.heal + ', move one of your statuses to the foe (none: immune to the next status this fight), or a Magic die next turn.'] });
    });

    // 3. Cards: each gear card once, under its class; the pools it is in as tags. Belt items on their own.
    var POOLS = [['Warrior', 'POOL', 'RARE', 'warrior'], ['Fire Sword', 'FPOOL', null, 'warrior'], ['Archer', 'APOOL', 'ARARE', 'archer'], ['Mage', 'MPOOL', 'MRARE', 'mage'],
      ['Guardian', 'GPOOL', 'GRARE', 'guardian'], ['Druid', 'DPOOL', 'DRARE', 'druid']];
    var kitOf = {}, kitW = {}, pools = {};
    D.CLASSES.forEach(function (k) {
      k.kit.forEach(function (id) { kitOf[id] = kitOf[id] || k; });
      k.weapons.forEach(function (w) { (w.kit || []).forEach(function (id) { if (!kitOf[id]) { kitOf[id] = k; kitW[id] = w; } }); });
    });
    POOLS.forEach(function (p) {
      (D[p[1]] || []).forEach(function (id) { (pools[id] = pools[id] || []).push(p[0]); });
      if (p[2]) (D[p[2]] || []).forEach(function (id) { (pools[id] = pools[id] || []).push(p[0] + ' rare'); });
    });
    // v1.95.0 Shake Off and Slip Free join every class's rules 3 offers (D.FRESH): each common pool, each rare one.
    if (D.FRESH) POOLS.forEach(function (p) { (pools[D.FRESH.common] = pools[D.FRESH.common] || []).push(p[0]); if (p[2]) (pools[D.FRESH.rare] = pools[D.FRESH.rare] || []).push(p[0] + ' rare'); });
    var isItem = function (id) { return D.BELT.indexOf(id) >= 0; };
    var cardIds = Object.keys(C).filter(function (id) { return !WEAPON[id] && id !== 'herbs' && !isItem(id) && (kitOf[id] || pools[id]); });
    var cg = {};
    function cardRow(id) {
      var c = C[id], t = types(id), l = [cardLine({ id: id })];
      if (!c.quest && !c.item) { var u = cardLine({ id: id, up: true }); if (u !== l[0]) l.push('+: ' + u); }
      var us = uses(D.card({ id: id })); if (us) l.push('Use: ' + us + '.');
      var tags = t.concat(kitOf[id] ? [kitOf[id].name + ' kit'] : []).concat(pools[id] || []);
      return { key: 'c:' + id, name: c.name, icon: c.icon, tags: tags, lines: l };
    }
    // A kit card shows once its class (or its weapon: the Fire Sword's Ember Fan) is open; the rest once seen.
    function cardMet(id) { return met('c', id) || (kitW[id] ? wOpen(kitW[id]) : kitOf[id] ? kOpen(kitOf[id]) : false); }
    cardIds.forEach(function (id) {
      var who = {};
      (pools[id] || []).forEach(function (p) { who[p.replace(/ rare$/, '').replace('Fire Sword', 'Warrior')] = 1; });
      var ks = Object.keys(who), home = kitOf[id] ? kitOf[id].name : ks.length >= 3 ? 'Shared' : ks[0];
      var g = cg[home] || (cg[home] = group('cards', home === 'Shared' ? 'Shared (in most pools)' : home));
      g.rows.push(cardMet(id) ? cardRow(id) : hid('c:' + id));
    });
    var bg = group('cards', 'Belt items', 'No gear slot, no die: tap once a fight.');
    D.BELT.forEach(function (id) { bg.rows.push(met('c', id) ? cardRow(id) : hid('c:' + id)); });
    var kg = group('cards', 'Herbs');
    kg.rows.push({ key: 'c:herbs', name: C.herbs.name, icon: C.herbs.icon, tags: ['Potion'], lines: ['Heals ' + D.HERB.heal + ', ' + D.HERB.uses + ' uses a floor. Herbs+: ' + D.HERB.up + ' uses. Tap the leaf on the map or in a fight.'] });

    // 4. Artifacts and gifts. Tap to use: the kit row's use-now buttons (dice-ui.js useRow: Sly Die, Flip Coin).
    var TAP = { sly: 1, flip: 1 };
    var ag = group('arts', 'Artifacts', 'No gear slot. Hold ' + D.MAX_ARTS + ' at most. From elites, bosses and keyed chests.');
    D.ART_IDS.concat(Object.keys(D.ARTS).filter(function (id) { return D.ART_IDS.indexOf(id) < 0; })).forEach(function (id) {
      var a = D.ARTS[id], who = a.cls || (a.archer ? 'archer' : a.mage ? 'mage' : a.guardian ? 'guardian' : a.druid ? 'druid' : a.magician ? 'magician' : '');
      if (!met('a', id)) { ag.rows.push(hid('a:' + id)); return; }
      var tags = (TAP[id] ? ['Tap to use'] : []).concat(a.quest ? ['Quest'] : a.curse ? ['Curse'] : []).concat(who ? [D.cls(who).name + ' only'] : []).concat(a.cls ? ['Rare'] : []);
      ag.rows.push({ key: 'a:' + id, name: a.name, icon: 'art-' + id, tags: tags, lines: [a.text] });
    });
    var gg = group('arts', 'Trail Gifts', 'From the Trail Map box: floors 2 and 3 start with a pick of 3. Each lasts the run.');
    D.GIFT_IDS.forEach(function (id) {
      var x = D.GIFTS[id];
      if (!met('g', id)) { gg.rows.push(hid('g:' + id)); return; }
      gg.rows.push({ key: 'g:' + id, name: x.name, icon: x.icon, tags: (TAP[id] ? ['Tap to use'] : []).concat([x.kind.charAt(0).toUpperCase() + x.kind.slice(1)]),
        lines: [x.up + (x.up5 ? ' Level 3: ' + x.up5 : '')].concat(x.down ? ['But: ' + x.down] : []) });
    });

    // 5. Statuses: the names and caps from the tables; one line each and where they come from.
    var sg = group('status', 'On you');
    var G = D.cls('guardian');
    Object.keys(D.STATUS).forEach(function (k) { sg.rows.push({ key: 's:' + k, name: D.STATUS[k].name, icon: k, lines: [D.STATUS[k].text, 'From: foe moves (level 2+' + (k === 'mute' ? '; rules 3 and every elite\u2019s first hit' : '') + ').'] }); });
    [['hex', 'Hex', 'You roll one die less next turn.', 'Foe Hex moves.'],
      ['up', 'Fury', 'Each foe hit gives +1, up to ' + D.FURY_MAX + '. Your next attack deals that much more.', 'The Warrior.'],
      ['grudge', 'Grudge', '+1 for each foe hit, +2 past your block, ' + G.grudgeMax + ' at most. Some cards spend it.', 'The Guardian.'],
      ['thorn', 'Thorns', 'Each foe hit costs the foe your Thorns. ' + G.thornsMax + ' at most; drop ' + G.thornsFade + ' a turn.', 'The Guardian.'],
      ['mana', 'Mana', 'Dice in your well add their number. Stays between turns, ' + D.MANA_MAX + ' at most. Spells cost it.', 'The Mage.'],
      ['aura', 'Aura', 'The Mage\u2019s block: stays between turns, ' + D.AURA_MAX + ' at most.', 'The Mage.'],
      ['spark', 'Shock', 'Jolt and Arc add 1; Arc hits twice for it. Back to 0 at the end of your turn.', 'Mage spells.'],
      ['grove', 'Grove', 'Up to ' + D.GROVE_DICE + ' dice a turn add their pips. At ' + D.GROVE_NEED + ' you transform. Then it rests ' + D.GROVE_REST + ' turns.', 'The Druid.'],
      ['up', 'Boost', 'After a transform, each attack and block card gets your beast\u2019s boost, used the first time you use it.', 'The Druid\u2019s transform.']
    ].forEach(function (r) { sg.rows.push({ key: 's:' + r[1], name: r[1], icon: r[0], lines: [r[2], 'From: ' + r[3]] }); });
    // v1.107.1 the other chips by your health in a fight (dice-ui.js statusChips): card and artifact effects that wait.
    var cn = function (id) { return C[id].name; }, an = function (id) { return D.ARTS[id].name; };
    var wardBy = {}; Object.keys(D.WARDS).forEach(function (k) { var a = an(D.WARDS[k]); (wardBy[a] = wardBy[a] || []).push(k === 'hex' ? 'Hex' : D.STATUS[k].name); });
    [['hole', 'shield', 'Block \u2212N', 'A hole in your block: your first block fills it; the rest lands on the foe\u2019s first hit.', 'the Bone Dice Game event (a roll of 1\u20133: block \u2212' + D.BONE.hole + ').'],
      ['ward', 'shield', 'Blocked', 'Weak blocked, Mute blocked and the like: a charm stopped that status on the foe\u2019s last move.', Object.keys(wardBy).map(function (a) { return a + ' (' + wardBy[a].join(', ') + ')'; }).join(', ') + ', ' + an('knot') + ' (the first status a fight), Showman, some beasts.'],
      ['imm', 'shield', 'Immune', 'Immune: next, or a status: that status cannot land on you for the rest of the fight.', 'Showman (the Magician\u2019s Full Deck quest).'],
      ['shell', 'art-shell', 'Shell +N', D.ARTS.shell.text, an('shell') + '.'],
      ['nock', 'nock', 'Nock +N', 'Your next bow shot this turn deals N more.', cn('nock') + ': ' + D.cardText({ id: 'nock' }) + '.'],
      ['mark', 'mark', 'Mark \u00d72', D.cardText({ id: 'mark' }) + '.', cn('mark') + '.'],
      ['duck', 'dodge', 'Duck ready', 'One hit of the foe\u2019s next move misses.', cn('dodge') + '.'],
      ['mirror', 'mirror', 'Mirror', 'The foe\u2019s next hit goes back at it.', cn('mirror') + '.'],
      ['hold', 'hold', 'Hold', 'Block you do not lose stays for next turn.', cn('hold') + ': ' + D.cardText({ id: 'hold' }) + '.'],
      ['unb', 'unbreak', 'Unbreakable', D.cardText({ id: 'unbreak' }) + '.', cn('unbreak') + '.'],
      ['flame', 'fire', 'Flame +N', 'If the foe attacks, its burn goes up N.', cn('flame') + ': ' + D.cardText({ id: 'flame' }) + '.']
    ].forEach(function (r) { sg.rows.push({ key: 's:' + r[0], name: r[2], icon: r[1], tags: ['Fight chip'], lines: [r[3], 'From: ' + r[4]] }); });
    sg = group('status', 'On the foe');
    [['fire', 'Burn', 'Loses its burn at the end of your turn, then burn drops ' + D.BURN_FADE + '. ' + D.FIRE_MAX + ' at most.', 'Torch, fire cards and arrows.'],
      ['chill', 'Chill', 'Each foe attack uses 1: it hits once fewer. ' + D.CHILL_MAX + ' at most.', 'Mage cold spells.'],
      // v1.137.0 (the user's Q3): Weak on a foe is its own word, Dazed (the save keeps fweak).
      ['weak', 'Dazed', 'On a foe: each of its hits deals ' + D.FOE_WEAK + '% less (round to the nearest, 1 less at least on a hit of 2 or more); its number is the moves it lasts. It adds up, ' + D.WEAK_MAX + ' at most, and drops 1 after each foe move.', 'Trap and Archer cards, Sap, Hex and more.'],
      ['corrode', 'Corrode', 'Every hit it takes deals 1 more a stack, up to ' + D.CORRODE_MAX + '. Drops ' + D.CORRODE_FADE + ' at the end of each turn.', 'The Acid Bow and acid arrows.'],
      ['taunt', 'Taunted', 'Its next move is an attack.', 'The Guardian\u2019s Taunt.'],
      ['shield', 'Guard', 'It gets this much block back each turn.', 'Foes on later floors, elites, bosses.']
    ].forEach(function (r) { sg.rows.push({ key: 's:' + r[1], name: r[1], icon: r[0], lines: [r[2], 'From: ' + r[3]] }); });
    [['burr', 'weak', 'Burr', 'Its next attack hits once fewer.', cn('burr') + ': ' + D.cardText({ id: 'burr' }) + '.'],
      ['drink', 'heart', 'Drink', 'The damage you deal this turn splits in thirds (' + D.FDT.drinkCap + ' each at most): back at you, it heals, it blocks next turn. The rest gets through. The chip: damage so far \u2192 back / heal / block (+ through).', 'the ' + D.FOES.maw.name + '\u2019s Drink move.']
    ].forEach(function (r) { sg.rows.push({ key: 's:' + r[0], name: r[2], icon: r[1], tags: ['Fight chip'], lines: [r[3], 'From: ' + r[4]] }); });

    // v1.107.1 Foe traits live with the statuses now (Statuses & tags tab): every trait, where it shows, and the chip a
    // trait puts on the foe in a fight (Scorn +N, Shrug n/N, Fuse N, Slick N, Wind-Up n/N). Numbers from D.B3.
    var B3 = D.B3, CHIP = {
      scorn: 'In a fight: the chip Scorn +N on the foe, the block cards you played this turn (' + B3.scorn[0] + ' at most; an elite ' + B3.scorn[1] + ').',
      shrug: 'In a fight: the chip Shrug n/' + B3.shrug[0] + ' (an elite n/' + B3.shrug[1] + '), the hits left this turn that still hurt it.',
      fuse: 'In a fight: the chip Fuse N, what you take when it falls. It grows ' + B3.fuse[0] + ' at each of its moves (an elite ' + B3.fuse[1] + ').',
      slick: 'In a fight: the chip Slick N, its hits left that hurt it 1 at most (' + B3.slick + ' a fight, ' + B3.slickUp + ' more when it gets up).',
      windup: 'In a fight: the chip Wind-Up n/' + B3.windNeed + ', the damage you dealt this turn. At ' + B3.windNeed + ' it shows Stunned!: no Blow (' + B3.windX + '\u00d7 its biggest hit).',
      wane: 'In a fight: the chip Wane \u2212' + B3.wane + ' max on you; at 1 health, End ' + B3.end + ' next.'
    };
    var trg = group('status', 'Foe traits', 'Marks after a foe\u2019s name. Tap one in a fight for its tip.');
    D.TRAIT_IDS.forEach(function (id) {
      var x = D.TRAITS[id], el = [];
      for (var fl in D.ELITE_TR) if (D.ELITE_TR[fl].indexOf(id) >= 0) el.push(fl);
      var own = Object.keys(D.FOES).filter(function (k) { return D.FOES[k].tr && D.FOES[k].tr.indexOf(id) >= 0; }).map(function (k) { return D.FOES[k].name; });
      var where = x.stage === 9 ? (own.length ? own.join(', ') : id === 'waste' ? 'Grave Caller, Drain Maw' : '') : (x.boss ? 'Bosses' : 'Foes') + ', floor ' + (x.stages || [x.stage]).join(' and ') + (x.lv ? ', level ' + x.lv + '+' : '');
      if (el.length) where += (where ? '; ' : '') + 'elites, floor ' + el.join(' and ') + ', level 2+';
      trg.rows.push({ key: 'r:' + id, name: x.name, tags: [x.boss ? 'Boss trait' : 'Trait'], lines: [x.text].concat(CHIP[id] ? [CHIP[id]] : [], ['From: ' + (where || 'foes') + '.']) });
    });

    // v1.107.1 Notches (D.NOTCHES): the text, the cards each fits (D.notchWhy's rules) and where they come from.
    var NFIT = { deep: 'Any card with a hit, block, mana or heal number', wide: 'A card that takes a range of numbers, not all of them already, or a spell of 3 mana or more',
      twice: 'A card that takes 1 die a turn and does not rest; not your starting weapon', padded: 'Attack cards', spark: 'Defense and utility cards',
      ember: 'Most cards (not ones that take many dice, or the well)', lift: 'A card whose range starts at 1 and goes to 3 or more',
      again: 'Not your starting weapon, spells, once-a-fight or two-dice cards', echo: 'Attack cards (not spells, two-dice or even-only cards)' };
    var ng = group('status', 'Notches', 'One lasting change cut into one card for the run: one a card, ' + D.NOTCH_MAX + ' a run. Codes with N (rules 3), not the Magician. Never on a quest item. Drop the card and its notch goes too.');
    D.NOTCH_IDS.concat(D.TWIST_IDS).forEach(function (id) {
      var x = D.NOTCHES[id];
      ng.rows.push({ key: 'x:' + id, name: x.name, icon: x.tw ? 'notch2' : 'notch', tags: [x.tw ? 'Twisted notch' : 'Notch'],
        lines: [x.text + '.', 'Goes on: ' + (NFIT[id] || 'Attack cards') + '.', x.tw ? 'From: an elite\u2019s Notch a card pick (levels 0\u20132): 2 notches and 1 twisted (2 upsides, 1 downside).'
          : 'From: an elite\u2019s Notch a card pick (levels 0\u20132), the Cold Forge event (health), or a camp for ' + D.NOTCH_GOLD + ' gold with the ' + M.node('knife').name + ' box' + (id === 'twice' ? ' (camps: never Twice)' : '') + '.'] });
    });

    // v1.107.1 Quest tags: the chip on a quest item, and the weapon mods a quest leaves (the chip under your weapon).
    var qg = group('status', 'Quest tags', 'Quests come with a kit card. The chips on your cards show how they stand.');
    qg.rows.push({ key: 'q:open', name: 'Quest n/m', icon: 'quest', tags: ['Quest'], lines: ['The XP you earned holding the quest item, of the XP its quest needs. At the end the item is used up and you get the reward.', 'Quest failed: you let the item go before the quest was done. Quest done: you have the reward.', 'From: holding a quest item (each class\u2019s quests are in the Classes tab).'] });
    Object.keys(D.WMODS).forEach(function (id) {
      var x = D.WMODS[id], q = D.QUESTS.filter(function (y) { return y.reward.some(function (r) { return r.mod === id; }); })[0];
      var who = !q ? [] : q.needs.cls ? q.needs.cls.map(function (k) { return D.cls(k).name; }) : kitOf[q.needs.gear] ? [kitOf[q.needs.gear].name + (q.needs.notWeapon ? ', not the ' + q.needs.notWeapon.map(function (w) { return WEAPON[w].name; }).join(', ') : '')] : [];
      qg.rows.push({ key: 'm:' + id, name: x.name, icon: x.icon, tags: ['Weapon mod'].concat(who), lines: [x.text + '. It lasts the run; the chip sits under your weapon.',
        'From: ' + (q ? 'the ' + q.name + ' quest. ' + q.goal : 'a quest') ] });
    });
    // The other quest rewards: Bellows Mastery is an artifact (Artifacts tab), Showman the Magician's (Classes tab).
    D.QUESTS.forEach(function (q) {
      q.reward.forEach(function (r) {
        if (r.k === 'art') qg.rows.push({ key: 'q:' + q.id, name: q.name, icon: 'quest', tags: ['Quest reward', 'Artifact'], lines: ['Reward: ' + D.ARTS[r.id].name + '. ' + D.ARTS[r.id].text, 'From: ' + q.goal] });
      });
    });

    // v1.107.1 Card tags: the types and the words a fight card shows under its text.
    var yg = group('status', 'Card tags', 'The colour strip and mark on each card, and the small words under its text.');
    var TY = { atk: 'Hurts the foe. Some rules read it: Padded and the twisted notches go on attack cards; Fury adds to your next one.',
      def: 'Blocks or guards you. Scorn counts each block card you play (one that also deals damage does not).',
      util: 'Neither: statuses, dice, re-rolls and the like. A card can have 2 types.' };
    Object.keys(D.TYPES).forEach(function (t) { yg.rows.push({ key: 'y:' + t, name: D.TYPES[t].name, tags: ['Card type'], lines: [TY[t] || D.TYPES[t].name, 'From: every card has 1 or 2 types.'] }); });
    [['rest', 'Ready in N', 'The card rests: it takes no die for N more turns.', 'Cards that say \u2018rests\u2019.'],
      ['thrown', 'Thrown', 'Back in N: the card was thrown and comes back in N turns (' + D.THROW_BACK + ' at most). Gone this fight: it does not come back.', 'Throwing cards.'],
      ['burn', 'Needs burn', 'The card only works while the foe burns.', 'Cards that use burn.'],
      ['used', 'Used', 'Used up this turn (or this fight for a once-a-fight card).', 'Every card.']
    ].forEach(function (r) { yg.rows.push({ key: 'y:' + r[0], name: r[1], tags: ['Card tag'], lines: [r[2], 'From: ' + r[3]] }); });

    // v1.107.1 Armsmaster and Magician words (shown with their class or subclass; '?' until then).
    var aw = WEAPON.arms, mk = D.cls('magician'), xg = group('status', 'Armsmaster and Magician words');
    [['misfire', 'Misfire', 'A value a form does not take misfires: it deals ' + D.ARMS.misfire + '.'],
      ['finale', 'Finale', 'The form that ends a cycle: its hits and blocks +' + D.ARMS.finale + '.'],
      ['cycle', 'Cycle', 'Each box has 4 forms and takes one value a turn. Each form works once a cycle; the dots show the ones used. When all 4 are used, the box starts again.'],
      ['temper', 'Temper', 'From a gear pick, a die or a camp: pick a form; + then ++, each grows its own thing (the form list shows what).'],
      ['guard', 'Tower Guard', 'Always on: block ' + D.ARMS.guard + ' and Thorns +' + D.ARMS.guardThorns + ' every turn.']
    ].forEach(function (r) { xg.rows.push(aw && wOpen(aw) ? { key: 'z:' + r[0], name: r[1], tags: ['Armsmaster'], lines: [r[2], 'From: the Armsmaster.'] } : hid('z:' + r[0])); });
    [['magic', 'Magic die', 'A die you set to any number. Five of a Kind with one plays as Four of a Kind.', 'the Wild path, Showman.'],
      ['locked', 'Locked', 'A die that keeps its number this turn: it is never re-rolled, but you still place it.', 'Hex, Cobweb, Bone Splinter, Swift.'],
      ['zone', 'Zone A and B', 'Put exactly 5 dice in each zone. Each zone plays its poker hand. One zone may clear a foe die instead: it plays at half.', 'the Magician.']
    ].forEach(function (r) { xg.rows.push(kOpen(mk) ? { key: 'z:' + r[0], name: r[1], tags: ['Magician'], lines: [r[2], 'From: ' + r[3]] } : hid('z:' + r[0])); });
    // 6. Foes per floor (health at Normal, elite health, moves), then the foe dice.
    for (var f = 1; f <= D.FLOORS; f++) {
      var fg = group('foes', 'Floor ' + f);
      D.FLOOR_FOES[f - 1].concat(D.NEW_FOES.fight[f], D.NEW_FOES.elite[f], [D.BOSSES[f - 1]], D.NEW_FOES.boss[f], [D.B3_BOSS[f]]).forEach(function (id) {
        if (!met('f', id)) { fg.rows.push(hid('f:' + id)); return; }
        var fo = D.FOES[id], tags = [fo.boss ? 'Boss' : fo.elite ? 'Elite' : 'Fight'];
        if (D.NEW_LV[id]) tags.push('Level ' + D.NEW_LV[id] + '+');
        if (D.B3_LV[id]) tags.push('Level ' + D.B3_LV[id] + '+');   // v1.93.0 bosses-3
        if (fo.tr) fo.tr.forEach(function (t) { tags.push(D.TRAITS[t].name); });
        var hp = 'Health ' + D.foeHp(f, id, false, 0) + (fo.boss || fo.elite ? '' : ' (as an elite ' + D.foeHp(f, id, true, 0) + ')') + '.';
        var mv = fo.moves.map(function (m, i) { return D.intentText({ foe: id, step: i, rage: 0, add: D.HIT_ADD[f - 1], fx: false, stun: false, fdLv: D.NEW_LV[id] ? 5 : 0, elite: !!fo.elite }); });
        var more = id === 'cairn' ? ['Level 4+: Punch 5 \u00d7 2 becomes Plant: Punch 5 + a Time Bomb.'] : id === 'caller' ? ['Level 4+: Waste Not (dice you leave become Motes).'] : [];   // foe dice round 2
        if (fo.tr) fo.tr.forEach(function (t) { more.push(D.TRAITS[t].name + ': ' + D.TRAITS[t].text); });
        fg.rows.push({ key: 'f:' + id, name: fo.name, icon: fo.boss ? 'crown' : '', tags: tags, lines: [hp, 'Moves, in order: ' + mv.join('; ') + '.'].concat(more) });
      });
    }
    // Foe dice round 2: the secret floor 4 (level 3 with a threat; v1.89.0, was level 5).
    var f4 = group('foes', 'Floor 4 \u00b7 Secret', 'After the floor 3 boss at level 3 with any threat: Gold Camp, Camp, then the Drain Maw or The Pale Hour (half and half). The run is won already.');
    if (!met('f', 'maw')) f4.rows.push(hid('f:maw'));
    else {
      var mw = D.FOES.maw, mt = function (list, p2) { return list.map(function (m, i) { return D.intentText({ foe: 'maw', step: i, rage: 0, add: D.HIT_ADD[3], fx: false, stun: false, fdLv: 5, phase2: p2 }); }).join('; '); };
      f4.rows.push({ key: 'f:maw', name: mw.name, icon: 'crown', tags: ['Boss', 'Waste Not'], lines: ['Health ' + D.foeHp(4, 'maw', false, 0) + ' (level 3 and threats add, as every boss).', 'Moves, in order: ' + mt(mw.moves, false) + '.', 'After it gets up (level 5): ' + mt(mw.moves2, true) + '.', 'Drink: the damage you deal that turn splits in thirds (' + D.FDT.drinkCap + ' each at most): back at you, it heals, it blocks next turn. The rest gets through.', 'Win: +' + D.DEEP_PIPS + ' base Pips and a Deep mark. Lose: the run still counts as won.'] });
    }
    // v1.93.0 The Pale Hour (floor 4, half the runs).
    if (!met('f', 'doom')) f4.rows.push(hid('f:doom'));
    else {
      var dm = D.FOES.doom, dt = dm.moves.map(function (m, i) { return D.intentText({ foe: 'doom', step: i, rage: 0, add: D.HIT_ADD[3], fx: true, stun: false, fdLv: 5 }); }).join('; ');
      f4.rows.push({ key: 'f:doom', name: dm.name, icon: 'crown', tags: ['Boss', 'Wane'], lines: ['Health ' + D.foeHp(4, 'doom', false, 0) + ' (level 3 and threats add, as every boss).', 'Moves, in order: ' + dt + '.', 'Wane: ' + D.TRAITS.wane.text, 'Taunt makes it Touch ' + D.B3.touch + '. Duck, Mirror or a thrown Long Sword stop one End.', 'Win: +' + D.DEEP_PIPS + ' base Pips and a Deep mark. Lose: the run still counts as won.'] });
    }
    var dg = group('foes', 'Foe dice', 'Put one of your dice on it: a die \u2265 its number clears it; a lower die takes it down by the die. ' + D.FD_MAX + ' at most; all go when the fight ends.');
    D.FD_IDS.forEach(function (id) {
      if (!met('d', id)) { dg.rows.push(hid('d:' + id)); return; }
      var x = D.FDICE[id], from = [];
      for (var foe in D.FD_MOVES) for (var i in D.FD_MOVES[foe]) if (D.FD_MOVES[foe][i].id === id && met('f', foe)) from.push(D.FOES[foe].name + (D.FD_MOVES[foe][i].lv > 2 ? ' (level ' + D.FD_MOVES[foe][i].lv + ')' : ''));
      if (id === 'bomb' && met('f', 'maw')) from.push(D.FOES.maw.name);
      if (id === 'mote') ['caller', 'maw'].forEach(function (k) { if (met('f', k)) from.push(D.FOES[k].name + ' (Waste Not)'); });
      dg.rows.push({ key: 'd:' + id, name: x.name, tags: [x.k === 'curse' ? 'Curse die' : x.k === 'bomb' ? 'Time Bomb' : 'Summon die', 'd' + x.sz], lines: [x.text].concat(from.length ? ['From: ' + from.join(', ') + '.'] : []) });
    });

    // 7. Pacts and threats.
    var pg = group('pacts', 'Pacts', M.PACT_COST + ' Pips each, ' + M.PACT_MAX + ' on at a time (switch them on or off for free). Each opens with its challenge.');
    M.PACTS.forEach(function (x) {
      var fit = M.pactFor(x).replace(/\.$/, '');
      pg.rows.push({ key: 'p:' + x.id, name: x.name, tags: fit ? [fit] : ['Every class'], lines: ['Up: ' + x.up, 'But: ' + x.down, x.link ? M.ach(x.id).text : 'Challenge: ' + M.ach(x.id).text] });
    });
    var tg = group('pacts', 'Threats', 'Level 3 only, after a level 3 win. Foe numbers only.');
    M.THREATS.forEach(function (x) { tg.rows.push({ key: 't:' + x.id, name: x.name, tags: [x.ranks + (x.ranks === 1 ? ' rank' : ' ranks'), x.pts + ' pt a rank'], lines: [x.text] }); });

    // v1.85.0 the Pip shop (no spoilers: it is on the start screen).
    var sg = group('tree', 'Pip shop', 'Buy before a run with Pips. Carry ' + M.KIT_TYPES + ' kinds into the next run (Packrat: ' + (M.KIT_TYPES + 1) + '), up to ' + D.SHOP_MAX_N + ' of each. In a fight, tap one on the belt: it is used up. What a run does not use is gone at its end.');
    D.SHOP_IDS.forEach(function (id) { var x = D.SHOP[id]; sg.rows.push({ key: 's:' + id, name: x.name, icon: x.icon, tags: [x.cost + ' Pips', 'Every class'], lines: [x.text] }); });
    // 8. Hero tree: Common, each class, each weapon (the pacts are on tab 7).
    M.TREES.filter(function (t) { return t !== 'pact'; }).concat(M.WEAPON_IDS).forEach(function (t) {
      var w = WEAPON[t], k = w ? D.cls(w.cls) : t === 'common' ? null : D.cls(t);
      var open = t === 'common' || (w ? wOpen(w) : kOpen(k));
      var g = group('tree', t === 'common' ? 'Common' : w ? w.name + ' (' + k.name + ')' : k.name);
      M.treeNodes(t).forEach(function (n) {
        if (!open) { g.rows.push(hid('n:' + n.id)); return; }
        var after = n.req.map(function (r) { return M.node(r).name; }).concat(n.any ? [n.any.map(function (r) { return M.node(r).name; }).join(' or ')] : []).join(' + ');
        var tags = [n.cost + ' Pips'].concat(n.br ? [M.branchName(t, n.br) + (n.pick ? ', pick 1 of 2' : '')] : []);
        // v1.87.0 a signature box: locked or open, and its task (done as another class).
        if (n.sig) { var sd = !!(ctx.sigDone && ctx.sigDone(n.id)); tags.push(sd ? 'Open' : 'Locked'); g.rows.push({ key: 'n:' + n.id, name: n.name, icon: sd ? '' : 'lock', tags: tags, lines: [n.text, 'To open: ' + M.ach(n.id).text + (sd ? ' Done \u2713' : '')] }); return; }
        g.rows.push({ key: 'n:' + n.id, name: n.name, tags: tags, lines: [n.text].concat(after ? ['Needs: ' + after + '.'] : []) });
      });
      if (!open) g.h = '?';
    });
    return L.TABS.map(function (t) { return tabs[t[0]]; });
  };
  // Every row's search text (name, tags, lines), lower case; '' for a '?' row.
  L.text = function (r) { return r.hid ? '' : [r.name].concat(r.tags || [], r.lines || []).join(' ').toLowerCase(); };

  // ---- the page (#lib): tabs, search, Show all ----
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function ic(id) { return id && document.getElementById('i-' + id) ? '<svg class="ic" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-' + id + '"/></svg>' : ''; }
  // v1.82.0 a d10 as the Magician's dice are drawn everywhere: a pentagonal trapezohedron face-on (the kite face with
  // its side facets), the number in the kite. cls: more classes on the span.
  L.D10 = '<svg class="d10" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path class="d10-o" d="M50 3L97 46L93 68L50 97L7 68L3 46Z"/><path class="d10-k" d="M50 3L86 58L50 78L14 58Z"/><path class="d10-l" d="M86 58L93 68M50 78V97M14 58L7 68"/></svg>';
  L.d10 = function (v, cls) { return '<span class="kd10' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + L.D10 + '<b>' + v + '</b></span>'; };
  L.exHtml = function (vals) { return '<span class="kex" role="img" aria-label="' + esc('For example ' + vals.join(' ')) + '">' + vals.map(function (v) { return L.d10(v); }).join('') + '</span>'; };
  // v1.137.0 words(text): the icon line (or null), shown above the long lines it sums up.
  function rowHtml(r, brief, words) {
    if (r.hid) return '<span class="lb-q" data-key="' + esc(r.key) + '" aria-hidden="true">?</span>';
    return '<li class="lb-row" data-key="' + esc(r.key) + '"><div class="lb-nm">' + ic(r.icon) + '<b>' + esc(r.name) + '</b>' +
      (r.tags || []).map(function (t) { return ' <span class="lb-tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
      (words && r.lines && r.lines[0] && words(r.lines[0]) ? '<p class="lb-w">' + words(r.lines[0]) + '</p>' : '') +
      (r.lines || []).map(function (l, i) { return '<p>' + esc(brief(l)) + (r.ex && r.ex[i] ? ' ' + L.exHtml(r.ex[i]) : '') + '</p>'; }).join('') + '</li>';
  }
  // opt: { tab, q, brief(text) }. Draws into el (the #lib-body).
  L.render = function (el, tabs, opt) {
    var q = (opt.q || '').trim().toLowerCase(), brief = opt.brief || function (t) { return t; }, h = '', n = 0;
    tabs.forEach(function (t) {
      if (!q && t.id !== opt.tab) return;
      var th = '';
      t.groups.forEach(function (g) {
        var rows = q ? g.rows.filter(function (r) { return L.text(r).indexOf(q) >= 0; }) : g.rows;
        if (!rows.length) return;
        n += rows.length;
        // Unmet rows in a row share one line of small '?' tiles (read once: 'N not met yet').
        var li = [], qs = [];
        var flush = function () { if (qs.length) li.push('<li class="lb-qs"><span class="sr-only">' + qs.length + ' not met yet</span>' + qs.join('') + '</li>'); qs = []; };
        rows.forEach(function (r) { if (r.hid) qs.push(rowHtml(r, brief, opt.words)); else { flush(); li.push(rowHtml(r, brief, opt.words)); } });
        flush();
        th += '<h3 class="lb-h">' + esc(g.h) + '</h3>' + (g.note && !q ? '<p class="note">' + esc(g.note) + '</p>' : '') + '<ul class="lb-list">' + li.join('') + '</ul>';
      });
      if (th) h += (q ? '<h2 class="lb-t">' + esc(t.name) + '</h2>' : '') + '<section class="lb-sec" data-tab="' + t.id + '">' + th + '</section>';
    });
    el.innerHTML = h || '<p class="note lb-none">Nothing matches.</p>';
    return n;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else root.DiceLib = L;
})(typeof window !== 'undefined' ? window : globalThis);
