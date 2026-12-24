// Pip Climb rules, part 8: a fight starts, a turn starts, restarts, the foe's intent, aim and re-rolls. Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var FOES = priv.FOES, L = priv.L, P = priv.P, T = priv.T, W = priv.W, X = priv.X, addFd = priv.addFd,
      addGrudge = priv.addGrudge, addThorns = priv.addThorns, arms = priv.arms, cardOf = priv.cardOf,
      d4Gain = priv.d4Gain, dsOf = priv.dsOf, fdFrost = priv.fdFrost, fdN = priv.fdN, fdOf = priv.fdOf,
      firstHit = priv.firstHit, has = priv.has, hit = priv.hit, mix = priv.mix, nextFx = priv.nextFx,
      noGain = priv.noGain, ouch = priv.ouch, stuckDice = priv.stuckDice, tr = priv.tr, wOn = priv.wOn,
      youWeak = priv.youWeak;
  function G() { return priv.G.apply(this, arguments); }   // in a later part
  function addAura() { return priv.addAura.apply(this, arguments); }   // in a later part
  function addChill() { return priv.addChill.apply(this, arguments); }   // in a later part
  function addMana() { return priv.addMana.apply(this, arguments); }   // in a later part
  function addWeak() { return priv.addWeak.apply(this, arguments); }   // in a later part
  function b3Start() { return priv.b3Start.apply(this, arguments); }   // in a later part
  function bigHit() { return priv.bigHit.apply(this, arguments); }   // in a later part
  function druidFight() { return priv.druidFight.apply(this, arguments); }   // in a later part
  function endRun() { return priv.endRun.apply(this, arguments); }   // in a later part
  function groveOpened() { return priv.groveOpened.apply(this, arguments); }   // in a later part
  function handDeal() { return priv.handDeal.apply(this, arguments); }   // in a later part
  function handStart() { return priv.handStart.apply(this, arguments); }   // in a later part
  function notchStop() { return priv.notchStop.apply(this, arguments); }   // in a later part
  function passiveBlock() { return priv.passiveBlock.apply(this, arguments); }   // in a later part
  function sdReroll() { return priv.sdReroll.apply(this, arguments); }   // in a later part
  function startFight(s, foeId, start, elite, key) {
    var hp = D.foeHpOf(s, foeId, elite);
    s.phase = 'fight';
    s.fight = { foe: foeId, hp: hp, max: hp, block: 0, burn: 0, rage: 0, stun: false, hex: 0, elite: !!elite, key: !!key,
      add: (FOES[foeId].tut ? 0 : D.HIT_ADD[s.floor - 1]) + (elite ? D.ELITE_HIT + (L(s) >= 3 ? D.L3_ELITE_HIT : 0) + (G(s, 'road') ? D.GIFT_ROAD_HIT : 0) : 0),   // v1.63.0 Bold Detour
      step: start || 0, turn: 0, dice: [], uses: {}, spent: {}, pBlock: 0, turnHp: hp, rr: 0, fixed: null,
      rrLeft: s.rerolls + P(s, 'rr') + (G(s, 'steady') && (L(s) < 3 || s.cls === 'magician') ? 1 : 0), rrN: 0,   // v1.63.0 Spare Throw   // v1.33.0 Paid Rolls; v1.39.0 the Spare Die gives none (it lifts re-rolls)
      fx: (s.rules || 1) >= 2, furyOk: D.hasFury(s), fury: 0, weak: 0, clumsy: 0, freeze: 0, frozen: -1, dodge: false, thrown: {},
      // v1.23.0 Archer: Aim (aimV: the die kept for next turn), Dodge (evade: the next hit misses),
      // Trap (fweak: foe hits -1, foe turns), Corrode (stacks: +1 on every hit the foe takes), Long Bow first die (lb).
      aimV: null, aimed: false, aimD: -1, evade: false, fweak: 0, corrode: 0, lb: {}, cd: {}, nock: null };
    // v1.26.0: rules 3 (Mute moves); the Mage's mana, Aura, Cold Hand (chill: attacks left), Mirror, last spell.
    var f = s.fight;
    f.r3 = (s.rules || 1) >= 3; f.mute = 0;
    f.pv = P(s, 'volley');   // v1.87.0 Volley (signature box)
    if (P(s, 'hit') || G(s, 'edge')) f.glass = P(s, 'hit') + (G(s, 'edge') ? 1 : 0);   // v1.33.0 Glass Heart; v1.63.0 Sharp Mood
    // v1.29.0 tree: Fury at the start (Hot Blood), a tree re-roll (Lucky Roll); threats: hits +1, elites 3 block, Weak 1.
    if (f.furyOk && D.skillStart(s)) f.fury = Math.min(D.furyMax(s), D.skillStart(s));
    if (T(s, 'rr')) { f.trr = T(s, 'rr'); f.trrN = 0; }
    if (T(s, 'startWeak') || W(s, 'uWeak')) addWeak(f, T(s, 'startWeak') + W(s, 'uWeak'));   // v1.37.0 First Snare (Archer tree): the foe starts Weak
    // v1.31.0: guard (its block back each turn, from the start) and traits.
    var ft = D.foeTraits(s, FOES[foeId].boss ? 'boss' : elite ? 'elite' : 'fight');
    f.guard = Math.max(0, ft.guard - (has(s, 'wedge') ? D.WEDGE : 0)); f.traits = ft.traits; f.block = f.guard; f.half = false;   // v1.41.0 Oak Wedge
    if (L(s) >= 2 && ((foeId === 'caller' && L(s) >= 3) || foeId === 'maw')) f.traits.push('waste');   // foe dice round 2: Waste Not (new bosses only)
    if (FOES[foeId].tr) FOES[foeId].tr.forEach(function (t) { if (f.traits.indexOf(t) < 0) f.traits.push(t); });   // v1.93.0 bosses-3: its own trait
    b3Start(s, f);
    if (has(s, 'breaker') && f.traits.length && !(FOES[foeId].tr && FOES[foeId].tr.indexOf(f.traits[0]) >= 0)) f.off = f.traits[0];   // v1.93.0: never a new boss's own trait   // v1.41.0 Trait Breaker
    if (X(s, 'crown') && FOES[foeId].boss) f.crown = true;           // v1.41.0 Bitter Crown (threat): a boss's statuses get past your charms
    if (s.thr) {
      f.add += X(s, 'hit');
      if (f.elite && X(s, 'eblock')) f.block += X(s, 'eblock');
      if (X(s, 'weak')) youWeak(f, X(s, 'weak'));
    }
    // v1.32.0 weapon tree caps for this fight (burn: Dry Wood, Blaze Up, Hot Coals; Corrode: Strong Acid); Embers.
    if (wOn(s)) {
      f.fireCap = D.FIRE_MAX + W(s, 'fireMax');
      f.corCap = D.CORRODE_MAX + W(s, 'corMax');
      if (s.embers) f.burn = Math.min(f.fireCap, s.embers);
    }
    // v1.156.0 the Wyvern's burn stops 2 lower (3; Hot Scales 4): full tree, level 3, every threat won 53% (review rank 8).
    // A fixed cut: never more with threats or marks.
    if (s.weapon === 'wyvern') { f.fireCap = Math.max(1, (f.fireCap || D.FIRE_MAX) - D.WYV_BURN_CUT); if (f.burn > f.fireCap) f.burn = f.fireCap; }
    s.embers = 0;
    if (s.cls === 'mage') {
      if (s.tree || wOn(s)) f.manaCap = D.skillMax(s) + W(s, 'manaMax');
      f.mana = Math.min(D.manaMax(f), (has(s, 'gem') ? Math.min(D.PEARL_KEEP, s.pearl || 0) : 0) + D.skillStart(s) + W(s, 'mstart'));
      f.aura = 0; f.chill = 0; f.mirror = false; f.last = null; f.inked = false; f.wellTop = 0; f.casts = 0;
      f.shock = 0; f.flame = 0; f.allT = 0;   // v1.30.0: Shock and Fire Coat casts (this turn), the turn of the last all-mana spell
      if (T(s, 'auraStart')) addAura(s, f, T(s, 'auraStart'));   // v1.32.0 Aura Start (class tree)
      if (D.wmod(s, 'aura')) addAura(s, f, D.wmod(s, 'aura') + W(s, 'wardAdd'));   // v1.43.0 Kept Ward (quest): under the cap; v1.56.0 + the tree's Ward Aura
      if (D.wmod(s, 'aura') && W(s, 'wardChill')) addChill(s, f, W(s, 'wardChill'));   // v1.56.0 Kept Ward carries Frost Skin's Chill
    }
    s.pearl = 0;
    // v1.28.0 Guardian: Grudge (class start, + what Old Scar carried), Thorns, Taunt, Hold Fast's kept block,
    // Unbreakable (unb: hits of the next move deal 1 at most), Heavy Plate (plate: attack cards 1 less a hit).
    if (D.hasGrudge(s)) {
      if (W(s, 'thornsMax')) f.thornsCap = D.cls('guardian').thornsMax + W(s, 'thornsMax');   // v1.32.0 Long Spikes
      f.grudge = 0; addGrudge(s, f, D.cls('guardian').grudgeStart + T(s, 'grudgeStart') + W(s, 'gstart') + D.wmod(s, 'grudge') + (has(s, 'heart') ? s.scar || 0 : 0));   // v1.29.0 tree: Old Grudge; v1.32.0 Rage Start; v1.43.0 Sore Pride
      f.thorns = 0; f.taunt = false; f.hold = false; f.keep = 0; f.unb = false;
    }
    if (has(s, 'plate')) f.plate = 1;
    s.scar = 0;
    if (s.cls === 'druid' && !s.tut && !FOES[foeId].tut) druidFight(s, f);   // v1.58.0
    s.acorn = 0;
    if (s.cls === 'magician' && !arms(s) && !FOES[foeId].tut) { f.hands = true; f.kinds = 0; f.hn = 0; }
    if (arms(s)) { f.ucyc = {}; f.thorns = 0; f.utrap = W(s, 'uTrap') ? 1 : 0; }   // v1.94.0 the Armsmaster: each box's cycle, Thorns, Trapdoor   // v1.70.0
    nextFx(s, f);   // v1.47.0: what an event left for this battle
    // Foe dice from level 2 (never the practice fight); the Foe Dice threat: a curse die of the floor from the start.
    if (L(s) >= 2 && !FOES[foeId].tut && !s.tut) {
      f.fdLv = L(s); f.fd = [];
      if (X(s, 'fdice')) { var fl = D.FD_FLOOR[s.floor]; f.fdStart = []; addFd(s, f, fl[mix(s.seed, 20, s.floor, s.at, 0, 0) % fl.length], f.fdStart); }
    }
    startTurn(s);
    if (!s.fight.fixed) s.snapFight = s.snapTurn;
  }
  D.startFight = startFight;

  // v1.33.0 sides: die i's own (s.ds; a turn-only extra die past them: the class's).
  function rollFor(s, turn, i, k, sides) {
    var f = s.fight;
    if (f.fixed) { var row = f.fixed[(turn - 1) % f.fixed.length]; return row[i % row.length]; }
    return D.roll(s.seed, s.floor, s.at, turn, i, k, sides || D.sides(s));
  }
  // A die's faces (v1.33.0: d4 or d6; dice made from a die keep its sides).
  function dieSides(s, x) { return (x && x.s) || D.sides(s); }
  D.dieSides = dieSides;
  function mkDie(v, sides, s, more) { var o = { v: v, on: -1 }; if (sides !== D.sides(s)) o.s = sides; for (var k in more) o[k] = more[k]; return o; }
  // v1.94.0 the Armsmaster's turn start: a box whose 4 forms are used resets (a thrown Long Sword is back); the turn's
  // hit perks (weapon tree, W); the Tower Guard: block 2, Thorns +1 (Mute: no Thorns).
  function armsTurn(s, f) {
    f.ubox = {}; f.uhn = 0; f.utmp = 0; f.umis = 0;
    for (var bx in f.ucyc) if (Object.keys(f.ucyc[bx]).length >= 4) { f.ucyc[bx] = {}; if (+bx === 0) f.usr = 0; s.gear.forEach(function (g, gc) { if (g.box === +bx && f.thrown) delete f.thrown[gc]; }); }
    f.uFirst = f.turn === 1 ? W(s, 'uOpen') : 0; f.uSec = W(s, 'uSec'); f.uHit = W(s, 'uHit'); f.uBlk = W(s, 'uBlk'); f.ublk1 = 0;
    passiveBlock(s, f, D.ARMS.guard);
    if (!(f.mute > 0)) addThorns(f, D.ARMS.guardThorns);
  }
  D.armsUsed = function (s, c) { var f = s.fight, g = s.gear[c]; return !!(f && f.ucyc && g && g.box != null && f.ucyc[g.box] && f.ucyc[g.box][g.id]); };
  D.armsBoxUsed = function (s, bx) { var f = s.fight; return !!(f && f.ubox && f.ubox[bx]); };
  // The forms of box bx (gear indexes) and how many of them are used this cycle.
  D.armsForms = function (s, bx) { var out = []; s.gear.forEach(function (g, i) { if (g.box === bx) out.push(i); }); return out; };
  D.armsLeft = function (s, bx) { var f = s.fight, n = 0; D.armsForms(s, bx).forEach(function (c) { if (!D.armsUsed(s, c)) n++; }); return f ? n : 4; };
  // v1.95.0 Slip Free and the Loose Knot: free 1 die a foe took or locked this turn. First a die a trait holds (Dice Thief,
  // Sticky, Doubles: the highest), else one Hex, Cobweb, Bone Splinter or Swift took: the die that was not rolled is rolled
  // now (its own roll, the next die of the turn; the Armsmaster: its value, so a Hex's 4 is back). The Magician: its lowest
  // die a foe locked is unlocked (it re-rolls again). Returns what it did ({ k: 'stuck' | 'took' | 'lock', v, why }) or null.
  var FREE_STUCK = { thief: 1, sticky: 1, pair: 1 };
  function freeDie(s, f) {
    var at = -1, key = f.hands ? 'lock' : 'stuck';
    f.dice.forEach(function (x, i) {
      if (!x[key] || !(f.hands ? D.LOCK[x[key]] : FREE_STUCK[x[key]])) return;
      if (at < 0 || (f.hands ? x.v < f.dice[at].v : x.v > f.dice[at].v)) at = i;
    });
    if (at >= 0) { var why = f.dice[at][key]; delete f.dice[at][key]; return { k: f.hands ? 'lock' : 'stuck', v: f.dice[at].v, why: why, d: at }; }
    if (!(f.took > 0)) return null;
    var i = f.rolled + f.freed, ds = D.diceSides(s), sd = i < ds.length ? ds[i] : d4Gain(s) ? 4 : 6;
    var v = arms(s) ? Math.min(4, i + 1) : rollFor(s, f.turn, i, 0, sd);
    if (P(s, 'heavy')) v = Math.min(sd, v + 1);
    f.took--; f.freed++;
    f.dice.push(mkDie(v, sd, s, { freed: true }));
    return { k: 'took', v: v, d: f.dice.length - 1 };
  }
  D._freeDie = freeDie;   // tests
  // v1.132.2: the Armsmaster's dice back to its rule (a run, or a snap of one): 4 dice; a fight's extra free dice go
  // (they come after the 1, 2, 3, 4, so no die index moves).
  function armsDice(o) {
    o.dice = D.ARMS_DICE; o.ds = dsOf(D.ARMS_DICE, 4);
    var f = o.phase === 'fight' && o.fight;
    if (f && Array.isArray(f.dice)) while (f.dice.length > D.ARMS_DICE && !(f.dice[f.dice.length - 1].on >= 0)) f.dice.pop();
  }
  function startTurn(s) {
    var f = s.fight;
    f.turn++;
    s.turns++;
    f.pBlock = (f.keep || 0) + (f.shell || 0);   // v1.28.0 Hold Fast: block not lost last turn stays (0 for everyone else); v1.41.0 Snail Shell
    if (f.keep != null) f.keep = 0;
    f.uses = {};
    f.rr = 0;
    f.turnHp = f.hp;
    f.scorn = 0; f.shrN = 0;   // v1.93.0 Scorn and Shrug count this turn
    if (arms(s) && f.ucyc) armsTurn(s, f);
    if (arms(s)) { f.uhurt = Math.max(0, (f.uhp == null ? s.hp : f.uhp) - s.hp); f.uhp = s.hp; }   // v1.134.0 Grudge Mace+: health lost since your last turn
    if (f.thorns != null && has(s, 'bark')) addThorns(f, 1);   // v1.28.0 Bark Plate
    if (f.thorns != null && W(s, 'bark')) addThorns(f, W(s, 'bark'));   // v1.32.0 Bark Grip (Spiked Shield tree)
    // Sling Stone: one more die this turn (never more than one, however many were used).
    // v1.33.0: each die rolls its own sides (s.ds); Heavy Dice (pact): 1 die fewer, each 1 higher; Early Die: a d6 on turn 1.
    var ds = f.fixed ? dsOf(s.dice, D.sides(s)) : D.diceSides(s);
    var n = Math.max(1, s.dice - f.hex - P(s, 'fewer')) + (f.sling ? 1 : 0);
    var took = Math.max(1, s.dice - P(s, 'fewer')) + (f.sling ? 1 : 0) - n, n1;   // v1.95.0 dice a foe took (Hex, Cobweb, Bone Splinter, Swift): freeDie
    if (f.turn === 1 && has(s, 'crank')) n = Math.max(1, n - 1);   // Slow Crank (curse, v1.23.1)
    if (f.turn === 1 && has(s, 'early')) n++;
    if (f.owl) n += D.boostOf(s).die || 0;   // v1.58.0 the Owl: more dice a turn
    if (f.grip) { n = Math.max(1, n - 1); f.grip = false; }   // v1.62.0 Lead Hilt (a twisted notch): 1 fewer die the turn after
    if (f.turn === 1 && G(s, 'steady') && L(s) >= 3 && !f.fixed && !arms(s)) n++;   // v1.63.0 Spare Throw at level 3 (v1.89.0; was 5); the Armsmaster: below
    if (f.turn === 1 && f.pack) n = Math.max(1, n - 1);   // v1.47.0 Fallen Climber's heavy pack
    if (noGain(s)) n = Math.min(n, s.dice);   // Sentry Oath (the Mage): you never gain a die (Sling Stone, Early Die, the Owl, Spare Throw); the others: as d4s
    var xsd = d4Gain(s) ? 4 : 6;
    // v1.82.0 the Magician: always 10 dice; Hex, Cobweb and Bone Splinter lock one each instead.
    var klock = [];
    if (f.hands) { for (var hx = 0; hx < f.hex; hx++) klock.push('hex'); for (hx = 0; hx < fdN(f, 'web'); hx++) klock.push('web'); for (hx = 0; hx < (f.splint || 0); hx++) klock.push('splint'); }
    if (f.fd) { n1 = n; n = Math.max(1, n - fdN(f, 'web') - (f.splint || 0)); took += n1 - n; f.splint = 0; f.rustU = 0; }   // foe dice: Cobweb, Bone Splinter
    // v1.91.1 Swift (issue #16; was a free foe move before turn 1): turn 1 rolls half the dice it would (round down, 1 at
    // least), counted after every other change. The last ones go: extra dice (gear, Early Die, Spare Throw) before your
    // own. The Magician keeps 10 dice: half of the ones not locked yet lock (round up), like Hex.
    var swiftT = f.turn === 1 && !f.fixed && tr(f, 'swift');
    if (swiftT && !f.hands) { n1 = n; n = Math.max(1, Math.floor(n / 2)); took += n1 - n; }
    f.took = f.hands || f.fixed ? 0 : took; f.rolled = n; f.freed = 0;
    if (swiftT && f.hands) { var kfree = Math.max(0, D.KDICE - klock.length); for (hx = 0; hx < kfree - Math.floor(kfree / 2); hx++) klock.push('swift'); }
    f.hex = 0; f.sling = false;
    f.dice = [];
    f.wait = {};   // v1.33.0 two-dice cards: the die waiting on each card
    if (f.hands) { f.smag = f.smagNext || 0; f.smagNext = 0; f.hn = 0; f.mag = 0; f.chainN = 0; f.chainHurt = 0; f.kt = null; f.ktj = -1; handDeal(s, f, klock); n = 0; }   // v1.82.0
    for (var i = 0; i < n; i++) {
      var sd = i < ds.length ? ds[i] : xsd, rv = arms(s) ? Math.min(4, i + 1) : rollFor(s, f.turn, i, 0, sd);   // v1.94.0 the Armsmaster: 1, 2, 3, 4 (a 5th: 4)
      if (P(s, 'heavy')) rv = Math.min(sd, rv + 1);
      f.dice.push(mkDie(rv, sd, s));
    }
    // v1.33.0 Chain Roll (pact): a die on its top face rolls 1 more die (P chain a turn at most); a turn with a 1 costs 1 health.
    if (P(s, 'chain') && !f.fixed && !f.hands && !noGain(s)) {
      var tops = f.dice.filter(function (x) { return x.v === dieSides(s, x); }).length, xn = Math.min(tops, P(s, 'chain'));
      for (var j = 0; j < xn; j++) { var xs = d4Gain(s) ? 4 : dieSides(s, f.dice[j]); f.dice.push(mkDie(rollFor(s, f.turn, 40 + j, 0, xs), xs, s, { chain: true })); }
      var ones = f.dice.filter(function (x) { return x.v === 1; }).length >= (P(s, 'chainOnes') || 1) ? 1 : 0, oh = Math.max(0, Math.min(ones, s.hp - 1));
      s.hp -= oh; f.chainHurt = oh; ouch(s, oh);
    }
    if (f.turn === 1 && arms(s) && G(s, 'steady') && L(s) >= 3 && !f.fixed && f.dice[0] && f.dice[0].v === 1) f.dice[0].v = 4;   // v1.132.2 Spare Throw, the Armsmaster (design 5): turn 1, the 1 is a 4 (was a 5th die)
    if (has(s, 'rabbit') && f.dice[0]) f.dice[0].v = Math.min(dieSides(s, f.dice[0]), f.dice[0].v + 1);
    if (f.fd && f.fd.length) fdFrost(s, f);   // foe dice: Hoarfrost (after the Rabbit Foot)
    if (f.traits && f.traits.length) stuckDice(s, f);   // v1.31.0 Dice Thief, Sticky, Doubles
    // v1.95.0 Loose Knot: once a fight, the first turn a foe takes or locks a die, it is yours again.
    if (has(s, 'loose') && !f.looseUsed && !f.fixed) { var lk = freeDie(s, f); if (lk) { f.looseUsed = true; f.looseT = f.turn; f.looseHow = lk; } }
    if (has(s, 'boots')) passiveBlock(s, f, 1);
    // v1.58.0 Druid: the Owl's free re-rolls a turn; Moult Charm (Grove resting); the Grove opens again (Rain Bowl).
    if (f.grove != null) {
      f.orr = f.owl ? D.boostOf(s).rr || 0 : 0;
      if (D.resting(f) && has(s, 'moult')) passiveBlock(s, f, D.MOULT_BLK);
      if (f.restTo && f.restTo + 1 === f.turn && !f.owl) { f.openEv = []; groveOpened(s, f, f.openEv); }
    }
    if (f.turn === 1 && has(s, 'iron')) passiveBlock(s, f, 3);
    if (f.turn === 1 && (T(s, 'block') || W(s, 'uGuard'))) passiveBlock(s, f, T(s, 'block') + W(s, 'uGuard'));   // v1.29.0 Guard Up
    if (f.mana != null && f.root) { f.rooted = addMana(f, f.root); f.root = 0; }   // v1.56.0 Slow Root: last turn's first die again
    if (f.mana != null) { f.wellTop = 0; f.shock = W(s, 'keepShock') ? Math.floor((f.shock || 0) / 3) : 0; f.flame = 0; f.blood = 0; }   // v1.32.0 Held Charge   // v1.26.0 Storm Well +: the highest die in the well this turn; v1.30.0 Shock
    // v1.23.0 Aim: the die kept last turn comes back after the rolled ones (rolls keep their index).
    f.lb = {}; f.vol = {};
    if (f.nock && f.nock.until < f.turn) f.nock = null;
    else if (f.nock && f.nock.drop) { f.nock.n -= f.nock.drop; delete f.nock.drop; }   // v1.33.0 Nock (even): +1 less next turn
    if (f.tcor && f.tcor.until <= f.turn) { f.corrode = Math.max(0, (f.corrode || 0) - f.tcor.n); f.tcor = null; }   // v1.33.0 Trap's Corrode goes
    if (T(s, 'aim2')) f.freeAimUsed = false;   // v1.32.0 Twin Aim: a 2nd Aim every turn
    if (T(s, 'aimUp')) { if (f.aimV != null) f.aimV = Math.min(D.sides(s), f.aimV + 1); if (f.aimF != null) f.aimF = Math.min(D.sides(s), f.aimF + 1); }   // v1.32.0 Sure Aim
    if (f.aimV != null) f.dice.push(f.aimS ? { v: f.aimV, on: -1, aim: true, s: f.aimS } : { v: f.aimV, on: -1, aim: true });
    if (f.aimV2 != null) f.dice.push({ v: f.aimV2, on: -1, aim: true });   // Big Quiver
    if (f.aimF != null) f.dice.push(f.aimFS ? { v: f.aimF, on: -1, aim: true, s: f.aimFS } : { v: f.aimF, on: -1, aim: true });     // v1.29.0 Quick Aim: the 2nd aimed die
    // v1.25.0 Prism Quiver: an aimed die remembers its number (v0) and can go 1 up or down (D.prismSet).
    if (has(s, 'prism')) f.dice.forEach(function (x) { if (x.aim) x.v0 = x.v; });
    f.aimV = null; f.aimV2 = null; f.aimed = false; f.aimD = -1; f.aimF = null; f.aimFD = -1;
    // v1.21.0: a dodge lasts the turn it was made; Freeze picks one usable card (seeded).
    f.dodge = false;
    f.leap = false;   // v1.32.1 Quick Return: a leap lasts the turn too
    f.frozen = -1; f.frz = false;
    if (fdN(f, 'splint') && !has(s, 'coal')) f.freeze = Math.max(f.freeze || 0, 1);   // foe dice: Bone Splinter (Warm Coal stops it)
    if (f.freeze > 0) {
      f.freeze--;
      if (f.hands) f.frz = true;   // v1.82.0 the Magician: 1 re-roll fewer this turn
      var can = [];
      // v1.30.1: never the locked slot-1 card (the weapon, the Mage's well): a frozen well left the Mage nothing to do.
      s.gear.forEach(function (g, c) { if (!D.locked(s, c) && !D.thrownLeft(f, c) && !(cardOf(g).once && f.spent[c])) can.push(c); });
      if (can.length) f.frozen = can[mix(s.seed, 9, s.floor, s.at, f.turn) % can.length];
    }
    if (f.hands) handStart(s, f);   // v1.82.0 the turn's free re-rolls, Chain Roll
    // Foe dice round 2: the Sentry Die (its own d4, stream 21), a Drink turn (D.intent).
    f.sd = f.fd && D.sentryOn(s) ? { v: sdRoll(s, f, 0), on: -1 } : null;
    f.drk = f.fd && D.intent(f).drink && !f.stun ? { x: 0 } : null;
    if (!f.fixed) s.snapTurn = snap(s);
  }
  D.sentryOn = function (s) { return !s.tut && ((s.cls === 'guardian' && T(s, 'sentry') > 0) || P(s, 'sentry') > 0); };
  function sdRoll(s, f, k) { return 1 + Math.floor(mix(s.seed, 21, s.floor, s.at, f.turn, k) / 4294967296 * 4); }
  // Damage the foe takes in your turn: on a Drink turn it goes into f.drk.x (the boss takes none now; endTurn splits it).
  function foeTake(f, n) { if (n <= 0) return; if (f.drk) f.drk.x += n; else f.hp -= n; }
  // Drink: X splits in thirds (each D.FDT.drinkCap at most): back at you, the boss's heal, its block next turn; the rest gets through.
  D.drinkSplit = function (x) { var t = Math.min(D.FDT.drinkCap, Math.floor(x / 3)); return { back: t, heal: t, guard: t, through: x - 3 * t }; };

  // ---- restart turn / restart battle (v1.21.0) ----
  // A snapshot of the whole run (as JSON) when your turn began and when the fight began.
  // Saved with the run, so a restart works after a reload. Rolls are seeded, so the same
  // dice come back. Only in a fight while you are alive; each restart is counted (s.restarts)
  // and shown on the run-over screen, the share text and On this code. Time keeps running.
  var KEEP = ['snapTurn', 'snapFight', 'restarts', 'elapsed', 'started', 'paused', 'recorded', 'lostSnap'];
  function snap(s) {
    var o = {};
    for (var k in s) if (KEEP.indexOf(k) < 0) o[k] = s[k];
    return JSON.stringify(o);
  }
  function restoreSnap(s, json) {
    var o = JSON.parse(json);
    for (var k in s) if (KEEP.indexOf(k) < 0 && !(k in o)) delete s[k];
    for (k in o) s[k] = o[k];
    s.restarts = (s.restarts || 0) + 1;
  }
  // '' or why it cannot restart now. what: 'turn' or 'fight'.
  D.cantRestart = function (s, what) {
    if (!s || s.phase !== 'fight' || !s.fight || s.fight.fixed) return 'Only in a fight.';
    if (s.hp <= 0) return 'You are out of health.';
    var j = what === 'turn' ? s.snapTurn : s.snapFight;
    if (!j) return 'Nothing to go back to.';
    if (j === snap(s)) return what === 'turn' ? 'Nothing done this turn yet.' : 'The fight just started.';
    return '';
  };
  // v1.33.0 Retry fight (the run-over screen after a lost fight): back to that fight's start, as Restart battle does.
  // No limit (Restart battle has none); each retry counts as a restart (shown on the result and On this code).
  // v1.33.0 Resign (the Pause screen): end the run now as a loss (s.over.cause 'resigned'); same end screen and Pips as a loss.
  D.cantResign = function (s) { return !s || s.tut || !s.code || s.phase === 'over' || s.phase === 'tutdone' ? 'No run to give up.' : ''; };
  D.resign = function (s) {
    if (D.cantResign(s)) return false;
    s.snapTurn = s.snapFight = null; delete s.lostSnap;
    endRun(s, false);
    s.over.cause = 'resigned';
    return true;
  };
  D.cantRetry = function (s) {
    if (!s || s.phase !== 'over' || !s.over || s.over.won) return 'Only after a lost fight.';
    if (!s.lostSnap) return 'Nothing to go back to.';
    return '';
  };
  D.retryFight = function (s) {
    if (D.cantRetry(s)) return false;
    var j = s.lostSnap;
    restoreSnap(s, j);
    delete s.lostSnap;
    s.snapFight = s.snapTurn = j;
    return true;
  };
  D.restartTurn = function (s) {
    if (D.cantRestart(s, 'turn')) return false;
    restoreSnap(s, s.snapTurn);
    return true;
  };
  D.restartFight = function (s) {
    if (D.cantRestart(s, 'fight')) return false;
    restoreSnap(s, s.snapFight);
    s.snapTurn = s.snapFight;
    return true;
  };

  D.intent = function (f) {
    var mvs = f.phase2 && FOES[f.foe].moves2 ? FOES[f.foe].moves2 : FOES[f.foe].moves, mv = mvs[f.step % mvs.length], taunted = false;   // foe dice round 2: the Drain Maw's get-up moves
    // v1.28.0 Taunt: a move that is not an attack turns into the foe's first attack (no status). The step still moves on by 1.
    // v1.93.0 Wind-Up: the wind-up move, then the Blow (double its biggest hit; a 20-damage turn stuns it). Taunt does not change them.
    var wu = tr(f, 'windup') ? (f.wind ? 'blow' : (f.wuN || 0) % D.B3.windEvery === D.B3.windEvery - 1 ? 'wind' : '') : '';
    if (wu === 'blow') mv = hit(D.B3.windX * bigHit(f.foe), 1, 'Blow');
    // v1.28.0 Taunt: a move that is not an attack turns into the foe's first attack (no status). The step still moves on by 1.
    // v1.93.0 The Pale Hour has no attack: Taunt makes it Touch (D.B3.touch).
    if (wu !== 'blow' && f.taunt && mv.k !== 'hit') { mv = firstHit(f.foe) < 0 ? hit(D.B3.touch, 1, 'Touch') : FOES[f.foe].moves[firstHit(f.foe)]; taunted = true; }
    if (f.doomEnd) { mv = hit(D.B3.end, 1, 'End'); wu = 'end'; }   // v1.93.0 Wane: you are at 1 health
    var o = { k: mv.k, name: mv.name, n: mv.n || 0, x: mv.x || 1, stun: f.stun || !!f.held };   // v1.56.0 Stall Shot: a held move counts as stuck
    if (wu === 'blow') { o.blow = true; o.need = D.B3.windNeed; o.got = Math.max(0, f.turnHp - f.hp); if (o.got >= o.need) o.stun = o.broke = true; }
    if (wu === 'end') o.end = true;
    if (wu === 'wind') o.wind = true;   // v1.93.0 Wind-Up: its normal move, and it winds up
    if (mv.g) o.g = mv.g;   // v1.93.0: block on a move that is not a guard (The Pale Hour)
    if (taunted) o.taunt = true;
    if (f.held && !f.stun) o.held = true;
    if (mv.k === 'hit' && !o.end) o.n += f.rage + (f.add || 0) + (tr(f, 'scorn') ? f.scorn || 0 : 0);   // v1.93.0 Scorn: + the block cards you played this turn
    if (mv.k === 'hit' && f.fweak > 0) { o.weak = D.foeWeakCut(o.n); o.n -= o.weak; }   // v1.92.0: foe Weak, each hit 30% less
    // v1.26.0 Cold Hand; v1.30.0 Chill: each attack uses 1 Chill: it hits once fewer, or a single hit deals 2 less. A guard waits.
    if (mv.k === 'hit' && f.chill > 0) { if (o.x >= 2) o.x--; else o.n = Math.max(0, o.n - 2); o.chill = true; }
    // v1.37.0 Burr Arrow (f.pin): the next attack hits once fewer, 1 hit at least (so it is no Duck twin).
    if (mv.k === 'hit' && f.pin && o.x >= 2) { o.x--; o.pin = true; }
    if (mv.k === 'hit' && f.numb > 0) { o.n = Math.max(0, o.n - f.numb); o.numb = true; }   // v1.56.0 Dull Sting
    if (wu && wu !== 'wind') return o;   // Blow, End: no status, no foe die
    var fx = taunted ? null : D.fxOf(f, f.step % FOES[f.foe].moves.length);
    if (fx) o.fx = fx;
    var fdm = taunted ? null : mv.fd && f.fdLv ? mv.fd : mvs === FOES[f.foe].moves ? fdOf(f, f.step % mvs.length) : null;   // foe dice: the die this move brings
    if (fdm) o.fd = fdm;
    var fdx = fdm && !mv.fd && D.FD_MOVES[f.foe][f.step % mvs.length].as;   // Cairn Mother's Plant (level 3): Punch 5, once
    if (fdx) { o.x = fdx.x; o.name = fdx.name; }
    if (mv.drink && !taunted && f.fdLv) o.drink = true;   // Drink: your damage this turn splits
    if (mv.rev) o.rev = f.fdGone && f.fdGone.length ? f.fdGone[f.fdGone.length - 1].id : '';   // foe dice: Revive brings back the last summon you cleared
    return o;
  };
  D.intentText = function (f) {
    var i = D.intent(f), t;
    if (i.k === 'hit' && !i.end && !i.blow) t = (i.drink ? 'Drink: your hits split + ' : i.fd === 'bomb' && i.name === 'Plant' ? 'Plant: Punch ' : '') + (i.fd === 'bomb' && i.name === 'Plant' ? '' : i.name + ' ') + i.n + (i.x > 1 ? ' \u00d7 ' + i.x : '');
    else if (i.end) t = 'End ' + i.n + ' (you are at 1 health)';
    else if (i.blow) t = 'Blow ' + i.n + ' (deal ' + i.need + ' this turn to stun it: ' + Math.min(i.got, i.need) + '/' + i.need + ')';
    else if (i.k === 'guard') t = (i.rev != null ? 'Revive: ' : i.name === 'Plant' ? 'Plant: ' : i.name !== 'Guard' ? i.name + ': ' : '') + 'Guard ' + i.n;
    else if (i.k === 'rage') t = i.name + ': hits +' + i.n;
    else if (i.k === 'heal') t = i.name + ': heal ' + i.n;
    else if (i.k === 'call') t = i.name + ': ' + D.FDICE[i.fd].name;
    else if (i.k === 'fester') t = i.name + ': your curse dice +' + i.n;
    else t = i.name + ': you roll 1 die less';
    if (i.g) t += ' + Guard ' + i.g;
    if (i.wind) t += ' + Wind-Up (next: a Blow)';
    if (i.fx) for (var k in i.fx) t += ' + ' + D.STATUS[k].name + (k === 'freeze' || k === 'mute' ? '' : ' ' + i.fx[k]);
    if (i.fd && i.k !== 'call') t += ' + ' + D.FDICE[i.fd].name;
    if (i.rev != null) t += i.rev ? ' + back: ' + D.FDICE[i.rev].name : ' (nothing to bring back)';
    if (i.chill) t += ' (Chill)';
    if (i.taunt) t += ' (Taunt)';
    if (i.pin) t += ' (Burr)';   // v1.37.0 Burr Arrow: one hit fewer
    return i.held ? 'Held (no ' + t + ' this turn)' : i.broke ? 'Stunned (no Blow ' + i.n + ')' : i.stun ? 'Stuck in the net (no ' + t + ')' : t;
  };
  // v1.137.2 the same move as an icon line (dice-icons.js grammar: 'Bite 3 × 2' -> '3 {fist} ×2'), or null: it shows long.
  // shortcut: the rare boss lines (End, Blow, Stunned) stay long; give them a line if players ask.
  var FX_IC = { weak: 'weak', clumsy: 'clumsy', freeze: 'frozen', mute: 'mute' };
  D.intentShort = function (f) {
    var i = D.intent(f), t;
    if (i.end || i.blow || i.broke) return null;
    var pre = function () { return i.rev != null ? 'Revive: ' : i.name === 'Plant' ? 'Plant: ' : ''; };
    // v1.153.0 the move's name stays in the line ('Slap 6 {fist}'; 'Guard 6 {guard}, blocks your hits'): a number alone said too little.
    if (i.k === 'hit') t = (i.drink ? 'Drink: your {fist} splits · ' : i.fd === 'bomb' && i.name === 'Plant' ? 'Plant: ' : '') + (i.fd === 'bomb' && i.name === 'Plant' ? 'Punch ' : i.name + ' ') + i.n + ' {fist}' + (i.x > 1 ? ' \u00d7' + i.x : '');
    else if (i.k === 'guard') t = (pre() || (i.name !== 'Guard' ? i.name + ': ' : '')) + 'Guard ' + i.n + ' {guard}, blocks your hits';
    else if (i.k === 'rage') t = i.name + ': each hit +' + i.n + ' {fist}';
    else if (i.k === 'heal') t = i.name + ': ' + i.n + ' {heart}';
    else if (i.k === 'call') t = i.name + ': ' + D.FDICE[i.fd].name;
    else if (i.k === 'fester') t = i.name + ': your curse dice +' + i.n;
    else t = i.name + ': roll 1 die fewer';
    if (i.g) t += ' + ' + i.g + ' {guard}';
    if (i.wind) t += ' + Wind-Up';
    if (i.fx) for (var k in i.fx) t += ' + {' + (FX_IC[k] || k) + '}' + (k === 'freeze' || k === 'mute' ? '' : i.fx[k]);
    if (i.fd && i.k !== 'call') t += ' + ' + D.FDICE[i.fd].name;
    if (i.rev != null) t += i.rev ? ' + back: ' + D.FDICE[i.rev].name : ' (none to bring back)';
    if (i.chill) t += ' ({chill})';
    if (i.taunt) t += ' (Taunt)';
    if (i.pin) t += ' (Burr)';
    return i.held ? 'Held (no ' + t + ')' : i.stun ? 'Netted (no ' + t + ')' : t;
  };
  // The move after next (Spyglass), as it reads now.
  D.intentAfterText = function (f) {
    var g = JSON.parse(JSON.stringify(f));
    g.step++; g.stun = false; if (g.taunt) g.taunt = false;
    return D.intentText(g);
  };
  // Damage the foe's next move would do to you after your block (0 for non-hits).
  D.incoming = function (f) {
    var i = D.intent(f);
    if (i.k === 'hit' && !i.stun && !f.dodge && f.leap) return Math.min(f.unb ? 1 : 99, D.leapHit(i.n)) * (i.x - (f.evade ? 1 : 0));   // v1.32.1
    return i.k === 'hit' && !i.stun && !f.dodge ? (f.unb ? Math.min(i.n, 1) : i.n) * (i.x - (f.evade ? 1 : 0)) : 0;
  };

  // ---- Aim (v1.23.0, the Archer): once a turn, set one unused die aside for next turn ----
  // '' or why die d cannot be aimed now.
  D.cantAim = function (s, d) {
    var f = s.fight, die = f && f.dice[d];
    if (!f || s.phase !== 'fight' || !D.cls(s.cls).aim) return 'Only the Archer can aim.';
    if (!die) return 'No such die.';
    if (f.aimed && !(T(s, 'freeAim') && !f.freeAimUsed)) return 'You aimed a die this turn already.';   // v1.29.0 Quick Aim: once a fight, a 2nd
    if (die.on >= 0) return 'That die is used.';
    if (die.aim) return 'This die was aimed last turn. Use it now.';
    if (die.stuck) return 'That die is ' + D.STUCK[die.stuck] + ' this turn.';
    if (f.mute > 0) return 'You are Mute this turn: no Aim.';
    return '';
  };
  D.aim = function (s, d) {
    if (D.cantAim(s, d)) return false;
    var f = s.fight;
    f.dice[d].on = D.AIM;
    if (f.aimed) { f.aimF = f.dice[d].v; f.aimFD = d; f.freeAimUsed = true; f.aimFS = f.dice[d].s; return true; }   // v1.29.0 Quick Aim
    f.aimV = f.dice[d].v; f.aimed = true; f.aimD = d; f.aimS = f.dice[d].s;   // v1.33.0: a d4 stays a d4
    if (f.aimT !== f.turn) { f.aimT = f.turn; f.aimN = (f.aimN || 0) + 1; }   // v1.87.0 turns you aimed (the Magician box task)
    return true;
  };
  // Take back the die aimed this turn.
  D.unaim = function (s) {
    var f = s.fight;
    if (f && f.aimF != null && f.aimFD >= 0 && f.dice[f.aimFD]) { f.dice[f.aimFD].on = -1; f.aimF = null; f.aimFD = -1; f.freeAimUsed = false; return true; }
    if (!f || !f.aimed || f.aimD < 0 || !f.dice[f.aimD]) return false;
    f.dice[f.aimD].on = -1;
    f.aimV = null; f.aimed = false; f.aimD = -1;
    if (f.aimT === f.turn) { f.aimT = null; f.aimN = Math.max(0, (f.aimN || 0) - 1); }
    return true;
  };

  // Can die d go on card c now? Returns '' or the reason it cannot.
  D.why = function (s, d, c) {
    var f = s.fight, die = f && f.dice[d], g = s.gear[c];
    if (!die || !g) return 'No such die or card.';
    if (die.on >= 0) return 'That die is used.';
    if (die.stuck) return 'That die is ' + D.STUCK[die.stuck] + ' this turn.';
    var cd = cardOf(g, s);
    if (cd.spell) return cd.name + ' is a spell: it takes no die. Tap it to cast.';
    if (cd.once && f.spent[c]) return cd.name + ' works once a fight.';
    var back = D.thrownLeft(f, c);
    if (back) return cd.name + ' is thrown. ' + (back > D.THROW_BACK ? 'It is gone for this fight.' : 'It is back in ' + back + (back === 1 ? ' turn.' : ' turns.'));
    if (f.frozen === c) return cd.name + ' is frozen this turn.';
    if (arms(s) && g.box != null) { if (f.ubox && f.ubox[g.box]) return 'The ' + D.ARMS_BOXN[g.box] + ' box has a value this turn.'; if (D.armsUsed(s, c)) return cd.name + ' is used this cycle.'; }
    var rest = D.coolLeft(f, c);
    if (rest) return cd.name + ' is ready again in ' + rest + (rest === 1 ? ' turn.' : ' turns.');
    if ((f.uses[c] || 0) >= cd.per) return cd.name + (cd.many ? ' has ' + cd.per + ' dice' : cd.per > 2 ? ' is used ' + cd.per + ' times' : cd.per > 1 ? ' is used twice' : ' is used') + ' this turn.';
    // v1.33.0 two-dice cards: a 2nd die must make the pair with the one waiting.
    var wt = cd.duo && f.wait ? f.wait[c] : null;
    if (wt != null && f.dice[wt]) {
      if (!D.duoFits(cd.duo, f.dice[wt].v, die.v)) return cd.name + ' needs ' + D.duoWords(cd.duo) + ': a ' + f.dice[wt].v + ' and a ' + die.v + ' do not make it.';
      return '';
    }
    if (g.id === 'fan' && !(f.burn > 0)) return cd.name + ' needs the foe burning.';   // v1.39.0
    // v1.58.0 Druid: the Grove shut (the Owl, its rest), cards that need it open, the Seed on turn 1, Green Mend's pips.
    if (f.grove != null && (cd.grove || cd.groveOpen || g.id === 'shiftstep')) {
      if (f.owl) return 'The Grove is shut: you are the Owl for this fight.';
      var rl = D.restLeft(f);
      if (rl && cd.grove && !(W(s, 'restDie') && (f.uses[c] || 0) < W(s, 'restDie'))) return 'The Grove rests ' + rl + (rl === 1 ? ' more turn.' : ' more turns.');
      if (rl && cd.groveOpen) return cd.name + ' needs the Grove open (it rests ' + rl + (rl === 1 ? ' more turn).' : ' more turns).');
      if (g.id === 'seed' && f.turn === 1) return 'The Seed works from turn 2.';
      if (g.id === 'greenmend' && f.grove < D.MEND_PIPS) return cd.name + ' needs ' + D.MEND_PIPS + ' pips in the Grove.';
    }
    if (f.grove == null && (cd.grove || cd.groveOpen)) return cd.name + ' needs the Grove.';
    var nw = notchStop(s, f, c, cd, die.v);   // v1.62.0 twisted notches: their downsides
    if (nw) return nw;
    var need = D.needOf(s, c);
    if (g.id === 'volley' && f.vol && f.vol[c] != null && die.v !== f.vol[c]) return cd.name + ' takes a 2nd ' + f.vol[c] + ' now.';
    if (!D.fits(need, die.v) && !arms(s)) return cd.name + ' takes ' + (need === 'odd' || need === 'even' ? 'an ' + need + ' die' : D.needText(need) === 'any' ? 'any die' : 'a ' + D.needText(need)) + '.';
    return '';
  };

  // Turns a throw puts the Long Sword away for (v1.32.1: Quick Return, for the run's weapon only).
  D.throwBack = function (s, c) { return D.THROW_BACK + (wOn(s) && D.locked(s, c) ? W(s, 'back') : 0); };
  // What one foe hit of n deals on a leap (Quick Return's throw turn): a quarter, round up, past any block.
  D.leapHit = function (n) { return Math.ceil(n * D.LEAP_TAKE); };
  // v1.33.0 All to Well (the Mage): the well's card index, and every unused die that fits it put in, in order.
  D.wellCard = function (s) { for (var c = 0; c < s.gear.length; c++) if (cardOf(s.gear[c]).well) return c; return -1; };
  D.canAllWell = function (s) {
    var f = s.fight, w = D.wellCard(s);
    if (!f || s.phase !== 'fight' || w < 0 || f.mana >= D.manaMax(f)) return false;   // at the mana cap a die would be lost
    for (var d = 0; d < f.dice.length; d++) if (f.dice[d].on < 0 && !D.why(s, d, w)) return true;
    return false;
  };
  D.allToWell = function (s) {
    var w = D.wellCard(s), ev = [], n = 0;
    if (!D.canAllWell(s)) return { ok: false, ev: ev, n: 0 };
    for (var d = 0; d < s.fight.dice.length && s.phase === 'fight'; d++) {
      if (s.fight.mana >= D.manaMax(s.fight)) break;
      if (s.fight.dice[d].on >= 0 || D.why(s, d, w)) continue;
      var r = D.place(s, d, w);
      if (r.ok) { n++; ev = ev.concat(r.ev); }
      if (!s.fight) break;
    }
    return { ok: n > 0, ev: ev, n: n };
  };
  // Turns until a thrown Long Sword is back (v1.26.0); 0 = in hand. A save from before v1.26.0 has true: gone for the fight (99).
  D.thrownLeft = function (f, c) {
    var t = f && f.thrown && f.thrown[c];
    if (!t) return 0;
    return t === true ? 99 : t > f.turn ? t - f.turn : 0;
  };
  // Turns until a resting card (Dodge, Trap) is ready again; 0 = ready.
  D.coolLeft = function (f, c) { return f && f.cd && f.cd[c] > f.turn ? f.cd[c] - f.turn : 0; };
  // Prism Quiver (v1.25.0): the numbers an aimed die can be (its own, 1 up, 1 down; 1-6), or [] if none.
  D.prismChoices = function (s, d) {
    var f = s.fight, x = f && f.dice[d];
    if (!x || !x.aim || x.on >= 0 || x.v0 == null || !has(s, 'prism')) return [];
    return [x.v0 - 1, x.v0, x.v0 + 1].filter(function (v) { return v >= 1 && v <= 6; });
  };
  D.prismSet = function (s, d, v) {
    if (D.prismChoices(s, d).indexOf(v) < 0) return false;
    s.fight.dice[d].v = v;
    return true;
  };

  // v1.41.0 Sly Die (artifact): once a fight, one unused die goes to its top face. '' or why die d cannot.
  D.cantSly = function (s, d) {
    var f = s.fight, x = f && f.dice[d];
    if (!f || s.phase !== 'fight' || !has(s, 'sly')) return 'You have no Sly Die.';
    if (f.slyUsed) return 'Sly Die: used this fight.';
    if (!x) return 'No such die.';
    if (x.on >= 0) return 'That die is used.';
    if (x.stuck) return 'That die is ' + D.STUCK[x.stuck] + ' this turn.';
    if (x.v >= dieSides(s, x)) return 'That die is on its top face already.';
    return '';
  };
  D.sly = function (s, d) {
    if (D.cantSly(s, d)) return false;
    var f = s.fight, x = f.dice[d];
    x.v = dieSides(s, x);
    if (x.v0 != null) x.v0 = x.v;   // Prism Quiver: it can go 1 down from there
    x.sly = true;
    f.slyUsed = true;
    return true;
  };

  // v1.30.1: can you do anything this turn but End turn? A die that fits a card, a spell to cast, a die to Aim
  // or a re-roll. False: the page points at End turn (End turn always works in a fight).
  D.canAct = function (s) {
    var f = s.fight;
    if (!f || s.phase !== 'fight') return false;
    if (f.hands) return f.hn < 2;   // v1.70.0
    for (var d = 0; d < f.dice.length; d++) {
      if (f.dice[d].on >= 0) continue;
      for (var c = 0; c < s.gear.length; c++) if (!D.why(s, d, c)) return true;
      if (D.cls(s.cls).aim && !D.cantAim(s, d)) return true;
      if (f.fd && f.fd.length && !D.cantFd(s, d, 0)) return true;   // foe dice
    }
    for (c = 0; c < s.gear.length; c++) if (cardOf(s.gear[c]).spell && !D.cantCast(s, c)) return true;
    return D.canReroll(s);
  };
  // Re-roll: roll the picked unused dice again, keep the rest. Uses one re-roll of the fight.
  // The new face is tied to (seed, floor, room, turn, die index, re-roll number).
  D.canReroll = function (s) {
    if (arms(s)) return false;   // v1.94.0 the Armsmaster: no re-roll
    var f = s.fight;
    return !!f && s.phase === 'fight' && (f.rrLeft > 0 || f.trr > 0 || f.orr > 0) && f.dice.some(function (x) { return x.on < 0 && !x.stuck; });
  };
  // v1.59.0 Restless Die: the face a re-rolled die lands on, drawn evenly from the faces lo..ss that are not old
  // (lo: the Spare Die's 3, Heavy Dice's 2). u: the roll's own draw (0 .. 2^32), so the same code makes the same face.
  // null: no face is left (none with a d4 or d6); the caller keeps the plain roll.
  D.restFace = function (u, ss, old, lo) {
    var ok = [];
    for (var v = Math.max(1, Math.min(lo || 1, ss)); v <= ss; v++) if (v !== old) ok.push(v);
    return ok.length ? ok[Math.floor(u / 4294967296 * ok.length)] : null;
  };
  function restless(s, u, ss, old, v, lo) { var r = has(s, 'restless') ? D.restFace(u, ss, old, lo) : null; return r == null ? v : r; }
  D.reroll = function (s, list) {
    var f = s.fight;
    if (!D.canReroll(s) || !list || !list.length) return null;
    list = list.slice().sort(function (a, b) { return a - b; }).filter(function (d, i, a) { return a.indexOf(d) === i; });
    for (var i = 0; i < list.length; i++) if (!f.dice[list[i]] || f.dice[list[i]].on >= 0 || f.dice[list[i]].stuck) return null;
    // v1.29.0 Lucky Roll: the fight's own re-rolls go first; the tree's comes after, on its own dice stream (D.rollT),
    // so the re-rolls a code makes are the same with or without the tree.
    var tr = !(f.rrLeft > 0) || f.orr > 0;   // v1.58.0 the Owl's free re-roll goes first (the tree's dice stream)
    if (f.orr > 0) { f.orr--; f.trrN = (f.trrN || 0) + 1; } else if (tr) { f.trr--; f.trrN = (f.trrN || 0) + 1; } else { f.rrLeft--; f.rrN++; }
    var out = list.map(function (d, j) {
      // u: the draw of D.rollT (stream 11) or D.roll (stream 7), kept for the Restless Die.
      var ss = dieSides(s, f.dice[d]), u = mix(s.seed, tr ? 11 : 7, s.floor, s.at, f.turn, d, tr ? f.trrN : 100 + f.rrN);
      var v = f.fixed ? f.fixedRe[j % f.fixedRe.length] : 1 + Math.floor(u / 4294967296 * ss);
      if (P(s, 'heavy') && !f.fixed) v = Math.min(ss, v + 1);
      if (has(s, 'spare')) v = Math.max(v, Math.min(ss, D.SPARE_MIN));   // v1.39.0 (#8) Spare Die
      var was = f.dice[d].v;
      if (!f.fixed) v = restless(s, u, ss, was, v, Math.max(P(s, 'heavy') ? 2 : 1, has(s, 'spare') ? D.SPARE_MIN : 1));   // v1.59.0
      f.dice[d].v = v;
      return { d: d, from: was, v: v };
    });
    if (P(s, 'rrHurt') && !f.fixed) { var ph = Math.max(0, Math.min(P(s, 'rrHurt'), s.hp - 1)); s.hp -= ph; ouch(s, ph); out.hurt = ph; }   // v1.33.0 Paid Rolls
    sdReroll(s, f, out);
    return out;
  };


  priv.armsDice = armsDice; priv.dieSides = dieSides; priv.foeTake = foeTake; priv.freeDie = freeDie;
  priv.mkDie = mkDie; priv.restless = restless; priv.rollFor = rollFor; priv.sdRoll = sdRoll; priv.snap = snap;
  priv.startFight = startFight; priv.startTurn = startTurn;
})(typeof window !== 'undefined' ? window : globalThis);
