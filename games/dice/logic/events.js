// Pip Climb rules, part 7: the ? event rooms. Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var CARDS = priv.CARDS, L = priv.L, P = priv.P, arms = priv.arms, cardOf = priv.cardOf, goldOffer = priv.goldOffer,
      mix = priv.mix, noGain = priv.noGain, noGainWhy = priv.noGainWhy, ouch = priv.ouch, stream = priv.stream,
      ward = priv.ward, youWeak = priv.youWeak;
  function addWeak() { return priv.addWeak.apply(this, arguments); }   // in a later part
  function heal() { return priv.heal.apply(this, arguments); }   // in a later part
  function indexOfGear() { return priv.indexOfGear.apply(this, arguments); }   // in a later part
  function leaveRoom() { return priv.leaveRoom.apply(this, arguments); }   // in a later part
  function startFight() { return priv.startFight.apply(this, arguments); }   // in a later part
  // ---- event rooms (v1.47.0) ----
  // A short scene and 2-3 choices. Data: { name, scene, lines(s) -> [{ say, sub, why }], pick(s, i, r) }.
  // pick returns the result line, or { step } to pick a card next (D.eventLines shows the cards, then Back).
  // r: the room's own draws (stream 17). Costs lean on gold, keys, block and the next fight, not health.
  // s.nx: what the next battle starts with (any battle, the boss too): hole (block below 0), hit (foe hits +),
  // swift (the foe is Swift: half dice on turn 1), weak (you are Weak), fweak (the foe is Weak), pack (fights left with 1 die
  // fewer on turn 1), pick (the next battle reward shows more picks).
  D.BONE = { win: 15, hole: 3 };
  D.GOBLIN = { gold: 12, hit: 1 };
  D.BRIDGE_HP = 4;
  D.MUSH_HP = 4;
  D.BURY_HP = 2;
  D.PRAY = 5;
  D.TOLL = { gold: 15, hp: 5 };
  D.SHOUT = 2;
  function evCards(s, test) { var out = []; D.gearOrder(s).forEach(function (i) { if (!D.locked(s, i) && test(s.gear[i], i)) out.push(i); }); return out; }
  function plain(g) { return !CARDS[g.id].quest; }
  function classPool(s) { return (s.cls === 'magician' ? [] : s.cls === 'archer' ? D.APOOL : s.cls === 'mage' ? D.MPOOL : s.cls === 'guardian' ? D.GPOOL : s.cls === 'druid' ? D.DPOOL : D.warPool(s)).filter(function (id) { return id !== 'herbs' && !(CARDS[id] && CARDS[id].item) && indexOfGear(s, id) < 0; }); }
  function nx(s) { s.nx = s.nx || {}; return s.nx; }
  // v1.86.0 ? lines that trade for XP (D.XP_EV) or quest steps (D.XP_QUEST; quests that count XP, held now).
  function evXp(s) { var m = D.xpAdd(s, D.XP_EV); s.xpUp = m; return ' +' + D.XP_EV + ' XP.' + (m ? ' Your ' + m.from + ' is now ' + m.to + '!' : ''); }
  function xpQuests(s) { return D.questsActive(s).filter(function (q) { return q.on.ev === 'win'; }); }
  D.xpQuests = xpQuests;
  function evQuest(s) {
    var names = xpQuests(s).map(function (q) { return q.name; }), done = D.questEvent(s, { ev: 'win', n: D.XP_QUEST });
    if (done.length) { s.evQuests = done; return ' ' + done.map(function (q) { return q.msg; }).join(' '); }
    return ' ' + names.map(function (nm) { var q = D.QUESTS.filter(function (x) { return x.name === nm; })[0]; return nm + ' ' + D.questState(s, q.id) + '/' + q.on.count; }).join(', ') + '.';
  }
  function xpWhy(s) { return D.xpNext(s) ? '' : 'Your weapon is as high as it goes.'; }
  // v1.70.0 the Magician's hands that can still be honed (KPOOL order).
  // v1.94.0 Temper (the Armsmaster): the forms that can still step (base -> + -> ++), in gear order; one step on g.
  function temperCan(s) { return D.gearOrder(s).filter(function (i) { var g = s.gear[i]; return g.box != null && (g.t || 0) < 2; }); }
  D.temperCan = temperCan;
  function temperStep(g) { g.t = Math.min(2, (g.t || 0) + 1); }   // g.t: the form's Temper (0, + 1, ++ 2)
  // The Temper screen (phase 'temper', s.tOffer { n, cost, from }): pick a form (gear index c). n 2: two steps.
  D.temperForm = function (s, c) {
    var t = s.tOffer;
    if (s.phase !== 'temper' || !t || temperCan(s).indexOf(c) < 0) return false;
    for (var k = 0; k < (t.n || 1); k++) temperStep(s.gear[c]);
    if (t.cost) { s.gold -= t.cost; if (s.ach) s.ach.buy = 1; }
    s.phase = t.from; s.tOffer = null; s.tempered = c;
    if (s.gc) { s.offer = goldOffer(s); return true; }
    leaveRoom(s);
    return true;
  };
  D.temperBack = function (s) { if (s.phase !== 'temper' || !s.tOffer) return false; s.phase = s.tOffer.from; s.tOffer = null; return true; };
  // What one Temper step does to form c: { name, now, next } (the card text, then +3 to its hits and blocks a step).
  D.temperText = function (s, c, n) {
    var g = s.gear[c], t = Math.min(2, (g.t || 0) + (n || 1));
    return { name: cardOf(g).name + (t === 2 ? '++' : '+'), now: D.armsName(g) + ': ' + (g.t && D.ARMS_UP[g.id] ? D.temperLine(g.id, g.t) : D.cardText(g, null, s) + (g.t ? '. ' + D.temperLine(g.id, g.t) : '')), next: D.temperLine(g.id, t) };
  };
  // What Temper t gives form id: Sap and Cold Hand +t Weak / Chill, the Fire Sword +t burn, the rest +3t to each hit and block.
  // v1.134.0: a form's + or ++ text (D.ARMS_UP); Sap: Weak +t.
  D.temperLine = function (id, t) { return id === 'usap' ? 'Dazed +' + t : D.ARMS_UP[id] ? D.ARMS_UP[id][t - 1].replace(/\{v\}/g, 'X') : ''; };
  D.armsName = function (g) { return cardOf(g).name + (g.t === 2 ? '++' : g.t ? '+' : ''); };
  function honeCan(s) { return D.KPOOL.filter(function (id) { return D.HONE[id] && D.honeLv(s, id) < D.HONE_MAX; }); }
  D.EVENTS = {
    bones: { name: 'Bone Dice Game', scene: 'Two skeletons rattle dice on a drum. \u201cOne roll, climber. High wins.\u201d',
      lines: function (s) { return [{ say: 'Roll a die', sub: '4\u20136: ' + D.BONE.win + ' gold \u00b7 1\u20133: next fight, block \u2212' + D.BONE.hole }, { say: 'Watch them play', sub: '+' + D.XP_EV + ' XP', why: xpWhy(s) }, { say: 'Walk on' }]; },
      pick: function (s, i, r) {
        if (i === 1) return 'You watch the old bones play. You learn a trick or two.' + evXp(s);   // v1.86.0
        if (i !== 0) return 'You walk on.';
        var v = 1 + Math.floor(r() * 6);
        if (v >= 4) { s.gold += D.BONE.win; return 'You rolled ' + v + '. You win ' + D.BONE.win + ' gold.'; }
        nx(s).hole = D.BONE.hole; return 'You rolled ' + v + '. Your next fight starts with block \u2212' + D.BONE.hole + '.';
      } },
    shrine: { name: 'Mossy Shrine', scene: 'A small stone shrine, green with moss. A bowl waits for a gift.',
      lines: function (s) {
        var kn = { say: 'Kneel and train', sub: '+' + D.XP_EV + ' XP', why: xpWhy(s) };   // v1.86.0
        if (arms(s)) return [{ say: 'Temper a form', sub: 'a random form, one step', why: temperCan(s).length ? '' : 'Every form is ++.' }, { say: 'Pray', sub: 'heal ' + D.PRAY }, kn];   // v1.94.0
        if (s.cls === 'magician') return [{ say: 'Hone a hand', sub: 'a random hand, +1', why: honeCan(s).length ? '' : 'Every hand is ++.' }, { say: 'Pray', sub: 'heal ' + D.PRAY }, kn];   // v1.70.0
        return [{ say: 'Swap a card', sub: 'a random card of its type, already +', why: evCards(s, plain).length ? '' : 'No card to swap.' }, { say: 'Pray', sub: 'heal ' + D.PRAY }, kn];
      },
      pick: function (s, i, r) {
        if (i === 2) return 'You kneel by the moss and practise until dark.' + evXp(s);   // v1.86.0
        if (i === 0 && arms(s)) { var tc = temperCan(s), tg = s.gear[tc[Math.floor(r() * tc.length)]]; temperStep(tg); return 'The moss glows. Your ' + cardOf(tg).name + ' is tempered: ' + D.armsName(tg) + '.'; }
        if (i === 0 && s.cls === 'magician') { var hc = honeCan(s), hid = hc[Math.floor(r() * hc.length)]; s.hone = s.hone || {}; s.hone[hid] = D.honeLv(s, hid) + 1; return 'The moss glows. Your ' + D.HAND_NAME[hid] + ' is honed: ' + D.HAND_NAME[hid] + (s.hone[hid] === 2 ? '++' : '+') + '.'; }
        if (i === 0) return { step: 'swap' }; return 'You pray. Healed ' + heal(s, D.PRAY) + '.';
      } },
    goblin: { name: 'Netted Goblin', scene: 'A goblin hangs in a net, a key on its belt. \u201cLet me down!\u201d',
      lines: function () { return [{ say: 'Free it', sub: '+1 key' }, { say: 'Rob it', sub: D.GOBLIN.gold + ' gold \u00b7 next foe hits +' + D.GOBLIN.hit }, { say: 'Walk on' }]; },
      pick: function (s, i) {
        if (i === 0) { s.keys++; return 'It thanks you with its key. +1 key.'; }
        if (i === 1) { s.gold += D.GOBLIN.gold; nx(s).hit = (nx(s).hit || 0) + D.GOBLIN.hit; return 'You take ' + D.GOBLIN.gold + ' gold. Its friends will hit harder: next foe hits +' + D.GOBLIN.hit + '.'; }
        return 'You walk on.';
      } },
    bridge: { name: 'Rope Bridge', scene: 'An old rope bridge sways over a deep gap.',
      lines: function (s) { return [{ say: 'Cross fast', sub: 'lose ' + D.BRIDGE_HP + ' health \u00b7 next reward: 1 more pick', why: s.hp > D.BRIDGE_HP ? '' : 'Too little health.' }, { say: 'Climb down', sub: 'the next foe is Swift: half your dice on turn 1' }]; },
      pick: function (s, i) {
        if (i === 0) { s.hp -= D.BRIDGE_HP; ouch(s, D.BRIDGE_HP); nx(s).pick = (nx(s).pick || 0) + 1; return 'You cross, cut by the ropes: \u2212' + D.BRIDGE_HP + ' health. Your next reward shows 1 more pick.'; }
        nx(s).swift = 1; return 'You climb down the long way. The next foe sees you first: it is Swift (half your dice on your first turn).';
      } },
    mush: { name: 'Blue Toadstools', scene: 'Fat blue toadstools glow by the path. They smell sweet.',
      lines: function (s) { return [{ say: 'Eat them', sub: '+' + D.MUSH_HP + ' max health \u00b7 Weak 1 at the next fight' }, { say: 'Pick them', sub: 'Herbs +1 use this floor', why: P(s, 'noHerb') ? 'Packrat: no Herbs this run.' : '' }]; },
      pick: function (s, i) {
        if (i === 0) { s.maxHp += D.MUSH_HP; heal(s, D.MUSH_HP); nx(s).weak = 1; return 'You feel big, and a bit dizzy. +' + D.MUSH_HP + ' max health; Weak 1 at the next fight.'; }
        s.herbs = D.herbLeft(s) + 1; return 'Into the bag they go. Herbs +1 this floor.';
      } },
    climber: { name: 'Fallen Climber', scene: 'A climber lies still under the cliff, a pack on their back.',
      lines: function (s) { return [{ say: 'Take the pack', sub: 'a random card \u00b7 next 2 fights: 1 die fewer on turn 1', why: s.cls === 'magician' ? 'The Magician has no cards.' : s.gear.length < D.MAX_GEAR ? (classPool(s).length ? '' : 'Nothing in it you need.') : 'Your gear is full (' + D.MAX_GEAR + ' cards).' }, { say: 'Bury them', sub: '+' + D.BURY_HP + ' max health' },
        { say: 'Read their notes', sub: 'your quest +' + D.XP_QUEST, why: xpQuests(s).length ? '' : 'No quest under way.' }]; },   // v1.86.0
      pick: function (s, i, r) {
        if (i === 2) return 'Their notes tell you where to look.' + evQuest(s);
        if (i === 0) {
          var pool = classPool(s), id = pool[Math.floor(r() * pool.length)];
          s.gear.push({ id: id, up: false }); s.order = D.gearOrder(s); D.questCheck(s);
          nx(s).pack = 2; return 'In the pack: ' + CARDS[id].name + '. It is heavy: your next 2 fights roll 1 die fewer on turn 1.';
        }
        s.maxHp += D.BURY_HP; heal(s, D.BURY_HP); return 'You bury them and rest a moment. +' + D.BURY_HP + ' max health.';
      } },
    mirror: { name: 'Still Pool', scene: 'A still pool shows your gear, but not quite as it is.',
      lines: function (s) { var a = evCards(s, function (g) { return g.up === true; }), b = evCards(s, function (g) { return !g.up && plain(g); }); return [{ say: 'Move a +', sub: 'from one card to another (not the weapon)', why: s.cls === 'magician' ? 'The Magician has no cards.' : !a.length ? 'No card with a + to move.' : !b.length ? 'No card to take it.' : '' }, { say: 'Walk on' }]; },
      pick: function (s, i) { return i === 0 ? { step: 'from' } : 'You walk on.'; } },
    toll: { name: 'Toll Gate', scene: 'A guard in rusty mail blocks the gate. \u201cPay up, or try me.\u201d',
      lines: function (s) { return [{ say: 'Pay ' + D.TOLL.gold + ' gold', why: s.gold >= D.TOLL.gold ? '' : 'You have ' + s.gold + ' gold.' }, { say: 'Pay ' + D.TOLL.hp + ' health', why: s.hp > D.TOLL.hp ? '' : 'Too little health.' }, { say: 'Fight the guard', sub: 'hits like an elite \u00b7 a fight\u2019s reward and a key' }]; },
      pick: function (s, i, r) {
        if (i === 0) { s.gold -= D.TOLL.gold; return 'You pay ' + D.TOLL.gold + ' gold. The guard waves you on.'; }
        if (i === 1) { s.hp -= D.TOLL.hp; ouch(s, D.TOLL.hp); return 'The guard takes a pound of you: \u2212' + D.TOLL.hp + ' health.'; }
        return { fight: true };
      } },
    // Cold Forge (needs notches, v1.62.0): pay 20% of your health now (round down; user 2026-12-08), on the cut.
    forge: { name: 'Cold Forge', scene: 'A cold anvil and a sharp chisel. The iron wants a little of you.',
      lines: function (s) { var hp = D.forgeHp(s); return [{ say: 'Cut a notch', sub: 'costs ' + hp + ' health (a fifth of yours)', why: D.forgeWhy(s) }, { say: 'Walk on' }]; },
      pick: function (s, i) {
        if (i !== 0) return 'You walk on.';
        s.nOffer = { list: D.notchDraw(s, 'rest'), from: 'event', cost: 0, hp: D.forgeHp(s) };
        s.phase = 'notch';
        return { step: 'notch' };
      } },
    echo: { name: 'Shouting Cave', scene: 'A dark cave. Every sound comes back, louder.',
      lines: function (s) { return [{ say: 'Drop a card for good', sub: '+1 die', why: s.cls === 'magician' ? 'The Magician has no cards.' : noGain(s) ? noGainWhy(s) : s.dice >= D.MAX_DICE ? 'You have ' + D.MAX_DICE + ' dice.' : evCards(s, function () { return true; }).length ? '' : 'No card to drop.' }, { say: 'Shout', sub: 'the next foe starts Dazed ' + D.SHOUT }, { say: 'Walk on' }]; },
      pick: function (s, i) {
        if (i === 0) return { step: 'drop' };
        if (i === 1) { nx(s).fweak = D.SHOUT; return 'Your shout rolls ahead of you. The next foe starts Dazed ' + D.SHOUT + '.'; }
        return 'You walk on.';
      } }
  };
  // The event ids a run draws from (D.eventRooms), in a fixed order.
  D.eventIds = function () { return Object.keys(D.EVENTS); };
  // Cold Forge: a fifth of your health now, round down (at least 1); '' or why it is shut.
  D.forgeHp = function (s) { return Math.max(1, Math.floor(s.hp * 0.2)); };
  D.forgeWhy = function (s) {
    if (s.cls === 'magician') return 'The Magician has no cards.';
    if (!D.notchOn(s)) return 'This code has no notches (codes with N).';
    if (!D.notchLeft(s)) return 'You have cut ' + D.NOTCH_MAX + ' notches this run (the most).';
    if (s.hp <= D.forgeHp(s)) return 'Too little health.';
    var list = D.notchDraw(s, 'rest');
    return list.some(function (id) { return !D.notchAny(s, id); }) ? '' : 'No card of yours takes these notches.';
  };
  D.eventOf = function (s) { return s && s.phase === 'event' && s.ev ? D.EVENTS[s.ev.id] : null; };
  // The buttons the event shows now: [{ say, sub, why, card }] (why: '' or why it is shut; card: a gear index).
  D.eventLines = function (s) {
    var e = D.eventOf(s); if (!e) return [];
    var st = s.ev.step, list;
    if (!st) return e.lines(s).map(function (l) { return { say: l.say, sub: l.sub || '', why: l.why || '' }; });
    if (st === 'swap') list = evCards(s, plain);
    else if (st === 'from') list = evCards(s, function (g) { return g.up === true; });
    else if (st === 'to') list = evCards(s, function (g, i) { return !g.up && plain(g) && i !== s.ev.from; });
    else list = evCards(s, function () { return true; });
    return list.map(function (c) { var g = s.gear[c]; return { say: cardOf(g).name, sub: D.typesText(g), why: '', card: c }; }).concat([{ say: 'Back', sub: '', why: '' }]);
  };
  // What the event asks now (the scene, or which card).
  D.eventAsk = function (s) {
    var e = D.eventOf(s); if (!e) return '';
    return { '': e.scene, swap: 'Which card goes in the bowl?', from: 'Which card gives its +?', to: 'Which card takes the +?', drop: 'Which card do you leave in the cave for good?' }[s.ev.step];
  };
  // Pick button i. Returns the result line ('' when the event goes on: a card step, Back) or false.
  D.eventPick = function (s, i) {
    var e = D.eventOf(s), lines = D.eventLines(s), l = lines[i];
    if (!e || !l || l.why) return false;
    var st = s.ev.step, r = stream(mix(s.seed, 17, s.floor, s.at, 1)), out;
    if (st) {
      if (l.card == null) { s.ev.step = st === 'to' ? 'from' : ''; return ''; }   // Back
      var g = s.gear[l.card];
      if (st === 'swap') {
        var ty = D.cardTypes(g)[0], pool = classPool(s).filter(function (id) { return D.cardTypes(id)[0] === ty && !CARDS[id].quest; });
        if (!pool.length) pool = classPool(s);
        var nid = pool[Math.floor(r() * pool.length)], was = cardOf(g).name;
        s.gear[l.card] = { id: nid, up: true }; D.questCheck(s);
        out = 'The moss takes your ' + was + ' and gives back ' + cardOf(s.gear[l.card]).name + '.';
      } else if (st === 'from') { s.ev.from = l.card; s.ev.step = 'to'; return ''; }
      else if (st === 'to') {
        var a = s.gear[s.ev.from]; if (!a || a.up !== true) return false;
        a.up = false; g.up = true;
        out = 'The pool shifts the +: ' + cardOf(a).name + ' and ' + cardOf(g).name + '.';
      } else {
        var dn = cardOf(g).name;
        s.order = D.gearOrder(s).filter(function (k) { return k !== l.card; }).map(function (k) { return k > l.card ? k - 1 : k; });
        s.gear.splice(l.card, 1); D.questCheck(s);
        D.addDie(s, D.sides(s)); if (s.ach) s.ach.die = 1;
        out = 'You leave your ' + dn + ' in the dark. The cave gives you a die: ' + D.diceWords(s) + '.';
      }
    } else {
      s.xpUp = null; s.evQuests = null;
      out = e.pick(s, i, r);
      if (out && out.step === 'notch') return '';   // Cold Forge: the notch screen (Back comes back here)
      if (out && out.step) { s.ev.step = out.step; return ''; }
      if (out && out.fight) { var ps = D.FLOOR_FOES[s.floor - 1], foe = ps[Math.floor(r() * ps.length)]; s.ev = null; startFight(s, foe, 0, false, true); s.fight.toll = true; s.fight.add += D.ELITE_HIT + (L(s) >= 3 ? D.L3_ELITE_HIT : 0); return 'The guard draws a blade.'; }
    }
    // The room is done: like a chest or camp (20 points), back on the map.
    s.rooms++; s.other++; s.evs = (s.evs || 0) + 1; s.cleared[s.floor - 1].push(s.at);
    s.ev = null; s.phase = 'map';
    if (s.xpUp && s.xpUp.pick) { s.phase = 'path'; s.pathTo = 'map'; }   // v1.86.0: a ? XP step to + on a path weapon: pick the path now
    s.said = out;
    return out;
  };
  // Bone Dice Game: the block hole still open now (block and Aura gained so far fill it).
  D.holeLeft = function (f) { return f && f.hole ? Math.max(0, f.hole - Math.max(0, f.pBlock || 0) - Math.max(0, f.aura || 0)) : 0; };
  // The next battle's start (s.nx, set by events).
  function nextFx(s, f, ev) {
    var x = s.nx; if (!x) return;
    if (x.hole) f.hole = x.hole;
    if (x.hit) f.add += x.hit;
    if (x.swift && f.traits.indexOf('swift') < 0) f.traits.push('swift');
    if (x.weak) { if (!ward(s, f, 'weak')) youWeak(f, x.weak); }
    if (x.fweak) addWeak(f, x.fweak);
    if (x.pack > 0) { f.pack = true; x.pack--; }
    if (x.pick) f.morePick = x.pick;
    s.nx = x.pack > 0 ? { pack: x.pack } : null;
  }


  priv.classPool = classPool; priv.honeCan = honeCan; priv.nextFx = nextFx; priv.temperCan = temperCan;
})(typeof window !== 'undefined' ? window : globalThis);
