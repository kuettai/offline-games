// Pip Climb rules, part 13: split cards, weapon-tree hooks, spells, bows and the hit preview. Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var L = priv.L, P = priv.P, T = priv.T, W = priv.W, addAura = priv.addAura, addBlock = priv.addBlock,
      addChill = priv.addChill, addGrudge = priv.addGrudge, addMana = priv.addMana, arms = priv.arms,
      arrowBurn = priv.arrowBurn, cardOf = priv.cardOf, corCap = priv.corCap, dieSides = priv.dieSides,
      dmgFoe = priv.dmgFoe, foeTake = priv.foeTake, grudgeUse = priv.grudgeUse, halfway = priv.halfway,
      has = priv.has, heal = priv.heal, hitFoe = priv.hitFoe, hitSize = priv.hitSize, isBow = priv.isBow,
      mastery = priv.mastery, mix = priv.mix, mkDie = priv.mkDie, ouch = priv.ouch, pierceFoe = priv.pierceFoe,
      restless = priv.restless, scornOf = priv.scornOf, sigDone = priv.sigDone, stream = priv.stream,
      thornsEv = priv.thornsEv, tr = priv.tr, traitHurt = priv.traitHurt, wOn = priv.wOn, wellLv = priv.wellLv,
      wolfOk = priv.wolfOk;
  function G() { return priv.G.apply(this, arguments); }   // in a later part
  function notchAfter() { return priv.notchAfter.apply(this, arguments); }   // in a later part
  function notchPre() { return priv.notchPre.apply(this, arguments); }   // in a later part
  function notchStop() { return priv.notchStop.apply(this, arguments); }   // in a later part
  function winFight() { return priv.winFight.apply(this, arguments); }   // in a later part
  priv.addWeak = addWeak; priv.afterHits = afterHits; priv.bowShot = bowShot; priv.cornered = cornered;
  priv.mirrorSkin = mirrorSkin; priv.splitFx = splitFx; priv.weakFoe = weakFoe; priv.wtAdd = wtAdd;
  priv.wtAfter = wtAfter;
  D.SPLIT = { trapWeak: 1, trapCor: 1, trapTo: 0, trapRest: 1, trapTurns: 2, hammerWeak: 2, spearBlock: 2, bowWeak: 1, focusAura: 1, holdHi: 5, holdKeepHi: 3, spiteHi: 2, spiteGrudge: 2 };
  function splitFx(s, f, c, cd, v, ev) {
    var id = cd.id, one = D.splitLine(id, v) === 0, X = D.SPLIT;
    if (id === 'hammer') { if (one) ev.push({ k: 'dmg', n: hitFoe(f, v + 3) }); else { ev.push({ k: 'dmg', n: hitFoe(f, 6) }); weakFoe(f, X.hammerWeak, ev); } }
    else if (id === 'spear' || id === 'bow') {
      if (one) ev.push({ k: 'dmg', n: hitFoe(f, v + 2 + cd.add) });
      else if (id === 'spear') ev.push({ k: 'block', n: addBlock(s, f, X.spearBlock + (cd.add ? 2 : 0)), total: f.pBlock });
      else weakFoe(f, X.bowWeak + (cd.add ? 1 : 0), ev);
    }
    else if (id === 'trap') {
      var tp = (one ? 2 : X.trapWeak) + T(s, 'trap');
      if (tp > 0) weakFoe(f, tp, ev);
      // trapCor: the Corrode it gives (trapTo: only up to this much, so it does not stack up a fight).
      // The 2 line's Corrode lasts X.trapTurns of your turns (f.tcor), then it goes (a whole fight of it was far too strong).
      if (!one) {
        var tc = f.corrode || 0; f.corrode = Math.max(tc, Math.min(corCap(f), X.trapTo || 99, tc + X.trapCor)); ev.push({ k: 'corrode', n: f.corrode - tc, total: f.corrode });
        if (X.trapTurns && f.corrode > tc) f.tcor = { n: (f.tcor ? f.tcor.n : 0) + f.corrode - tc, until: f.turn + X.trapTurns };
        f.cd[c] = (f.cd[c] || f.turn) + X.trapRest;
      }
    }
    else if (id === 'focus') {
      var fg = v + (one ? cd.sp : cd.sp - 1);
      ev.push({ k: 'mana', n: addMana(f, fg), got: fg, total: f.mana });
      if (!one && f.aura != null) ev.push({ k: 'aura', n: addAura(s, f, X.focusAura), total: f.aura });
    }
    else if (id === 'taunt') {
      f.taunt = true; ev.push({ k: 'taunt' });
      if (one || f.grudge == null) thornsEv(f, D.GTUNE.taunt + cd.add, ev);
      else if (!(f.mute > 0)) { var ga = addGrudge(s, f, 1 + cd.add); ev.push({ k: 'grudge', n: ga, total: f.grudge }); }
    }
    else if (id === 'hold') {
      f.hold = true; f.holdCap = one ? D.GTUNE.holdMax : X.holdKeepHi;
      ev.push({ k: 'block', n: addBlock(s, f, one ? D.GTUNE.hold : X.holdHi), total: f.pBlock }); ev.push({ k: 'hold', n: f.holdCap });
    }
    else if (id === 'spite') {
      if (one) { var gh = Math.floor(grudgeUse(f) / D.GTUNE.even); ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add + gh), grudge: gh }); }
      else {
        ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add + X.spiteHi) });
        if (f.grudge != null && !(f.mute > 0)) { var gs = addGrudge(s, f, X.spiteGrudge); ev.push({ k: 'grudge', n: gs, total: f.grudge }); }
      }
    }
    else if (id === 'bramble') {
      // v1.36.0: the 5-6 line: block it (+: +1), no Thorns, but your Thorns stop fading this fight (f.tkeep).
      // Bot check: 'Thorns +1, no block' (and block 2-5) lost 8-15 points; block it is within 2 of v1.35.0.
      ev.push({ k: 'block', n: addBlock(s, f, v + (one ? 0 : cd.add)), total: f.pBlock });
      if (one) thornsEv(f, D.GTUNE.bramble + cd.add, ev);
      if (!one) { f.tkeep = true; ev.push({ k: 'tkeep' }); }
    }
  }
  // v1.33.0 Cornered (pact): at half health or less your hits deal P corner more, above it 1 less (f.glass: with Glass Heart).
  function cornered(s, f) { if (P(s, 'corner')) f.glass = P(s, 'hit') + (G(s, 'edge') ? 1 : 0) + (s.hp * 2 <= s.maxHp ? P(s, 'corner') : -(P(s, 'cornerDown') || 1)); }
  // v1.37.0 (issue #7): foe Weak stacks in turns (it was: the longer of the two), D.WEAK_MAX at most. Every source adds
  // to it (Trap, the bows and their trees, Sap, Forked Arrow...). Event n: the Weak now; add: what this gave.
  function addWeak(f, n) { var a = Math.max(0, Math.min(n, D.WEAK_MAX - (f.fweak || 0))); f.fweak = (f.fweak || 0) + a; return a; }
  function weakFoe(f, n, ev) { var a = addWeak(f, n); ev.push({ k: 'trap', n: f.fweak, add: a }); }
  // v1.31.0 traits after your card or spell: Nettle Skin (the first a turn costs 1), Rage, Call Help, Two Phase.
  function mirrorSkin(s, f, ev) { if (tr(f, 'mskin') && f.mskin !== f.turn) { f.mskin = f.turn; traitHurt(s, 1, 'mskin', ev); } }
  function afterHits(s, f, ev, ev0) {
    scornOf(s, f, ev, ev0);   // v1.93.0 Scorn
    if (f.raged) { ev.push({ k: 'trait', id: 'rage', n: f.raged }); f.raged = 0; }
    halfway(s, f, ev);
  }

  // ---- v1.32.0 weapon trees (dice-meta.js M.WT): what the run's weapon gets on a use ----
  // The damage the tree adds to this use (f.uses[c] counts it already): Low Cut / Iron Cap (add), Keen Edge / Heavy
  // Bolt (a 6), Finisher / Last Bolt (a foe at half health or less), Quick Hands (later swings deal less, Even Pace
  // undoes it), Rising Shots (each shot before it this turn), Calm Shot / Steady Aim (an aimed die).
  function wtAdd(s, f, c, v, die) {
    var u = f.uses[c] || 1, base = cardOf(s.gear[c]).per;   // less: only the uses past the card's own a turn
    // at / atAdd: a die of `at` or more deals atAdd more (Rising Shots).
    return W(s, 'add') + (v === 6 ? W(s, 'six') : 0) + (W(s, 'at') && v >= W(s, 'at') ? W(s, 'atAdd') : 0) + (f.hp * 2 <= f.max ? W(s, 'low') : 0) - (u > base ? W(s, 'less') : 0) +
      (u - 1) * W(s, 'ramp') + (die.aim ? W(s, 'aim') : 0) - (u === 2 ? W(s, 'swing2') : 0);   // v1.56.0 Swing Again: the 2nd die a turn
  }
  // After the weapon's own effect: block (blk; blk1 on the 1st use a turn), foe Weak (weak, Pin Shot, Weakening Acid),
  // Corrode (cor; Barbs on a 1 or 2), Fury (Blood Up), Thorns, Sidestep (a 4: a chance to Duck), Fortress / Held Wall
  // (the block left stays, like Hold Fast), an extra hit (Flame Lick, Shield Edge; Grudge Wall / Grudge Shove: half the Grudge).
  // The block cards (Long Sword, Tower, Spiked, Shove) add blk to their own block; the Acid Bow its own Corrode.
  // it_84c2660a: a chance roll in a fight (0 to 1), seeded by the run code, the floor, the room and the fight's own count.
  function wRoll(s, f) { f.wr = (f.wr || 0) + 1; return stream(mix(s.seed, 27, s.floor, s.at, f.wr))(); }
  D._wRoll = wRoll;   // tests
  function wtAfter(s, f, c, id, v, ev) {
    var first = (f.uses[c] || 0) === 1, more = id === 'longbow' && f.lb[c] && f.lb[c].k > 1, b = 0;
    if (id !== 'long' && id !== 'tower' && id !== 'spiked' && id !== 'bash') b += W(s, 'blk');
    if (first && !(W(s, 'blk1Lo') && v > W(s, 'blk1Lo'))) b += W(s, 'blk1');   // v1.67.0 Hit and Run: a 1 or 2 only (blk1Lo)
    if (b) ev.push({ k: 'block', n: addBlock(s, f, b), total: f.pBlock });
    var wk = W(s, 'weak') + (first && v >= (W(s, 'pinAt') || 4) ? W(s, 'pin') : 0) + (f.corrode >= (W(s, 'weakCAt') || 3) ? W(s, 'weakC') : 0);   // Pin Shot: a 4 or more
    if (wk) weakFoe(f, wk, ev);
    var cr = (more || id === 'acid' ? 0 : W(s, 'cor')) + (W(s, 'cor12') && v <= W(s, 'cor12') ? 1 : 0);   // cor12: a die this low or lower
    // corTo: the most Corrode this tree adds up to (Deep Cuts, Bleeding Arrow, Barbed Bolt: 3).
    if (cr) { var was = f.corrode || 0; f.corrode = Math.max(was, Math.min(corCap(f), W(s, 'corTo') || 99, was + cr)); ev.push({ k: 'corrode', n: f.corrode - was, total: f.corrode }); }
    if (W(s, 'fury') && f.furyOk) { var fw = f.fury || 0; f.fury = Math.min(D.furyMax(s), fw + W(s, 'fury')); if (f.fury > fw) ev.push({ k: 'furyup', n: f.fury - fw, total: D.furyDmg(s) }); }
    if (W(s, 'thorns') && f.thorns != null && !(id === 'spiked' && f.spkLate)) thornsEv(f, W(s, 'thorns'), ev);   // v1.132.0: not on a later Spiked die
    // it_84c2660a (the user's numbers; it_98214902 Sidestep 30 -> 25%, user unlocked) Sidestep: each 4 shot has duck4 % to Duck one hit of the next move. Barbs: each 1-2
    // shot has barbs % to give the foe Corrode +1 (stacks, up to its cap). Each roll is its own, on the run's seed (wRoll).
    if (W(s, 'duck4') && v === 4 && wRoll(s, f) < W(s, 'duck4') / 100 && !f.evade) { f.evade = true; ev.push({ k: 'evade', side: true }); }
    if (W(s, 'barbs') && v <= 2 && wRoll(s, f) < W(s, 'barbs') / 100) { var bw0 = f.corrode || 0; f.corrode = Math.min(corCap(f), bw0 + 1); if (f.corrode > bw0) ev.push({ k: 'corrode', n: 1, total: f.corrode, barbs: true }); }
    if (W(s, 'keep') && f.thorns != null) { f.hold = true; f.holdCap = Math.max(f.holdCap || 0, W(s, 'keepMax') || D.GTUNE.holdMax); ev.push({ k: 'hold' }); }   // v1.299.0 keepMax: Fortress keeps up to this much (was GTUNE.holdMax 6)
    // ghalf: quarters of your Grudge (2: half, 1: a quarter), round down.
    var xh = W(s, 'hit') + (W(s, 'ghalf') ? Math.floor(grudgeUse(f) * W(s, 'ghalf') / 4) : 0);
    if (xh && f.hp > 0) ev.push({ k: 'dmg', n: hitFoe(f, xh) });
  }

  // ---- spells (v1.26.0, the Mage; v1.30.0 rework): tap a spell card to cast it; it costs mana and takes no die ----
  // What spell c costs now: the card's cost; the Storm Well: Jolt and Arc 1 less; Spell Ink 1 less on the first
  // spell of the fight. Never below 0. Overload and Fireball: all your mana. Recast: half the mana your last spell
  // cost (round down; +: 1 less).
  D.spellCost = function (s, c) {
    var f = s.fight, cd = cardOf(s.gear[c]), n = cd.cost;
    if (!cd.spell) return 0;
    if (cd.all) return f ? f.mana : 0;
    if (cd.half) n = f && f.last ? Math.floor((f.last.cost || 0) / 2) - (cd.lv ? 1 : 0) : 0;
    n = D.wideCost(cd, n);
    if (cd.bolt && wellLv(s, 'storm') >= 0 && !(s.gear[0].dn && cd.id === 'arc')) n--;   // v1.33.0 Storm Well-: Jolt only
    if (!cd.all) n -= P(s, 'spellCut');   // v1.33.0 Lean Spells
    if (has(s, 'ink') && f && !f.inked) n--;
    // v1.32.0 trees: a well tree's cheaper spell (Frost Bark, Storm Oak, Quick Jolt, Ember Coat, Cheap Ward);
    // Clear Mind (the first spell of a fight), First Word (the first spell of a turn).
    if (!cd.half && D.SPELL_CUT[cd.id]) n -= W(s, D.SPELL_CUT[cd.id]);
    if (f && !f.inked) n -= T(s, 'ink');
    if (f && T(s, 'turnInk') && f.tInk !== f.turn) n -= T(s, 'turnInk');
    if (f && P(s, 'firstCut') && f.tInk !== f.turn) n -= P(s, 'firstCut');   // v1.226.0 Spark Well (linked pact): the first spell of a turn
    return Math.max(0, n);
  };
  // it_7f2fd122 the Wide notch on a spell (cd: cardOf): 1 less than n when n is 3+ (never under 2; other cuts come after).
  // D.spellCost (in a fight) and D.costText (out of one) both use it.
  D.wideCost = function (cd, n) { return cd.notch === 'wide' && cd.spell && !cd.half && !cd.all && n >= 3 ? n - 1 : n; };
  D.SPELL_CUT = { lance: 'lanceCost', arc: 'arcCost', spark: 'joltCost', flame: 'coatCost', ward: 'wardCost' };
  // Fireball: the mana it needs (full mana; the Fire Well + 13, ++ 11). v1.32.0 Quick Fireball: 2 less.
  D.fireNeed = function (s) {
    var lv = wellLv(s, 'firestaff'), full = D.manaMax(s.fight);
    return Math.max(1, full - W(s, 'fbNeed'));   // v1.56.0: no Fire Well + / ++ Fireball at 13 / 11 (its paths); lv kept for the '-'
    void lv;
  };
  // The small box on a spell now (v1.30.0): '3 mana', 'all mana', 'full mana' (Fireball), 'half' (Recast before a spell).
  D.costBox = function (s, c) {
    var cd = cardOf(s.gear[c]), f = s.fight;
    if (cd.full) return D.fireNeed(s) >= D.manaMax(f) ? 'full mana' : D.fireNeed(s) + '+ mana';
    if (cd.all) return 'all mana';
    if (cd.half && !(f && f.last)) return 'half';
    return D.spellCost(s, c) + ' mana';
  };
  // Blood Price (the Storm Well's curse): 1 health a cast, but not on a turn the well took a 4
  // (Storm Well+) or a 3+ (Storm Well++). v1.30.0 tuning: D.BLOOD_MAX a turn at most (f.blood: paid this turn).
  D.BLOOD_MAX = 3;
  D.bloodCost = function (s) {
    var f = s.fight, sl = wellLv(s, 'storm');
    if (!has(s, 'blood')) return 0;
    if (f && sl >= 1 && W(s, 'bloodFree') && f.wellTop >= W(s, 'bloodFree')) return 0;   // v1.56.0 Blood Static++ (was the + / ++: a 4 / a 3+)
    if (f && (f.blood || 0) >= D.BLOOD_MAX - W(s, 'bloodMax')) return 0;   // v1.32.0 Thick Blood
    return 1;
  };
  // The card a cast acts as: Recast acts as your last spell.
  function castCard(s, c) {
    var cd = cardOf(s.gear[c], s), f = s.fight;
    return cd.half && f && f.last ? cardOf(f.last.g, s) : cd;
  }
  // '' or why spell c cannot be cast now.
  D.cantCast = function (s, c) {
    var f = s.fight, g = s.gear[c];
    if (!f || s.phase !== 'fight' || !g) return 'Only in a fight.';
    var cd = cardOf(g, s);   // v1.32.0: s for Coat of Flames (casts a turn)
    if (!cd.spell) return cd.name + ' is not a spell.';
    if (f.frozen === c) return cd.name + ' is frozen this turn.';
    if ((f.uses[c] || 0) >= cd.per) return cd.name + (cd.per === 1 ? ' is cast this turn already.' : ': ' + cd.per + ' casts a turn at most.');
    if (cd.half && !f.last) return cd.name + ': no spell cast yet this fight.';
    // v1.30.0 Recast counts as a cast of your last spell: its own limit holds.
    var as = castCard(s, c), lc = cd.half ? f.last.c : c;
    if (cd.half && (f.uses[lc] || 0) >= as.per) return cd.name + ': ' + as.name + (as.per === 1 ? ' is cast this turn already.' : ' is cast ' + as.per + ' times this turn already.');
    if (as.all && f.allT === f.turn) return cd.name + ': one all-mana spell a turn (Fireball or Overload).';
    var n = D.spellCost(s, c);
    if (cd.full && f.mana < D.fireNeed(s)) return cd.name + ' needs ' + (D.fireNeed(s) >= D.manaMax(f) ? 'full mana (' + D.fireNeed(s) + ')' : D.fireNeed(s) + ' mana') + '. You have ' + f.mana + '.';
    if (cd.all && f.mana < 1) return cd.name + ' needs mana. You have none.';
    if (f.mana < n) return cd.name + ' needs ' + n + ' mana. You have ' + f.mana + '.';
    if (as.id === 'shatter' && !(f.chill > 0)) return cd.name + ' needs Chill on the foe.';
    if (as.id === 'mirror' && f.mirror) return 'Mirror is up already (1 at a time).';
    if (as.id === 'mirror' && D.MIRROR_REST && f.mirT != null && f.turn - f.mirT <= D.MIRROR_REST) return 'Mirror rests ' + (D.MIRROR_REST - (f.turn - f.mirT) + 1) + ' more turn' + (D.MIRROR_REST - (f.turn - f.mirT) ? 's' : '') + ' after sending a hit back.';   // v1.67.0
   // v1.33.0: a 2nd cast wasted mana
    if (D.bloodCost(s) && s.hp <= 1) return 'Blood Price: a cast would take your last health.';
    return notchStop(s, f, c, cd, null);   // v1.62.0
  };
  // Cast spell c. Returns { ok, msg, ev } like D.place, and may end the fight.
  D.cast = function (s, c) {
    var why = D.cantCast(s, c);
    if (why) return { ok: false, msg: why };
    var f = s.fight, cd = cardOf(s.gear[c]), ev = [], n = D.spellCost(s, c), bc = D.bloodCost(s);
    f.uses[c] = (f.uses[c] || 0) + 1;
    f.mana -= n;
    f.inked = true; f.tInk = f.turn;
    f.casts = (f.casts || 0) + 1;
    if (f.tcT !== f.turn) { f.tcT = f.turn; f.tcN = 0; }   // v1.38.0: spells this turn (Lean Spells' challenge)
    f.tcN++;
    if (s.ach && f.tcN > (s.ach.spells || 0)) s.ach.spells = f.tcN;
    ev.push({ k: 'cast', name: cd.name, cost: n, total: f.mana });
    mirrorSkin(s, f, ev);
    cornered(s, f);
    if (bc) {
      ouch(s, Math.min(bc, s.hp - 1)); s.hp = Math.max(1, s.hp - bc); f.blood = (f.blood || 0) + bc; ev.push({ k: 'blood', n: bc });
      if (W(s, 'bloodAura')) ev.push({ k: 'aura', n: addAura(s, f, bc * W(s, 'bloodAura')), total: f.aura });   // v1.32.0 Blood Rite
      if (W(s, 'bloodMana')) addMana(f, bc * W(s, 'bloodMana'));   // v1.32.0 Blood Mana
      if (W(s, 'bloodHit')) ev.push({ k: 'dmg', n: hitFoe(f, bc * W(s, 'bloodHit')) });   // v1.32.0 Blood Debt
      if (W(s, 'bpHit') && f.bsT !== f.turn && f.hp > 0) { f.bsT = f.turn; ev.push({ k: 'dmg', n: pierceFoe(f, W(s, 'bpHit')), blood: true }); }   // v1.56.0 Blood Static: the 1st Blood Price a turn hits (through guard)
    }
    // v1.62.0 the spell's own notch (Recast: Recast's, not the last spell's).
    var nt = cd.notch ? D.NOTCHES[cd.notch] : null;
    if (nt) { if (nt.deep) f.cutA = -nt.deep; notchPre(f, nt); }
    if (cd.half) {
      var last = f.last, lc = cardOf(last.g);
      f.uses[last.c] = (f.uses[last.c] || 0) + 1;   // counts toward the spell's own casts a turn
      ev.push({ k: 'echo', name: lc.name });
      if (lc.all) f.allT = f.turn;
      var eh = ev.length; spellFx(s, f, lc, last.n, ev); mastery(s, f, ev, eh);
    } else {
      var all = cd.all ? n : 0;
      f.last = { g: { id: cd.id, up: s.gear[c].up }, n: all, cost: n, c: c };
      if (cd.all) f.allT = f.turn;
      var es = ev.length; spellFx(s, f, cd, all, ev); mastery(s, f, ev, es);
      // v1.56.0 Echo Jolt: the 1st Jolt each turn strikes again for half (round up), no Shock.
      if (cd.id === 'spark' && W(s, 'echo') && f.echoT !== f.turn && f.hp > 0) { f.echoT = f.turn; ev.push({ k: 'dmg', n: hitFoe(f, (W(s, 'echoUp') ? Math.ceil : Math.floor)((cd.sp + W(s, 'joltAdd')) / 2) + W(s, 'echoAdd')), echo: true }); }
    }
    if (nt) {
      notchAfter(s, f, c, nt, ev, null, -1, 0);
      if (f.furyOn) ev.push({ k: 'dmg', n: hitFoe(f, 0) });   // a spell with no hit of its own (Fire Coat): the notch's damage lands as a hit
      f.cutA = 0; f.gx = false;
    }
    // v1.87.0 the Volley task: spell hits this turn (each 'dmg': an Arc that hits twice is 2).
    if (f.shT !== f.turn) { f.shT = f.turn; f.shN = 0; }
    ev.forEach(function (e) { if (e.k === 'dmg') f.shN += e.hits || 1; });
    if (s.cls === 'mage' && L(s) >= 3 && f.shN >= D.SIG_TASK.spellHits) sigDone(s, 'p-volley');
    afterHits(s, f, ev);
    if (f.hp <= 0) winFight(s, ev);
    return { ok: true, ev: ev };
  };
  // What a spell does (cd: its card; all: the mana an Overload or Fireball spent).
  function spellFx(s, f, cd, all, ev) {
    var id = cd.id, sp = cd.sp;
    if (id === 'spark') { f.shock = (f.shock || 0) + 1; ev.push({ k: 'shock', n: f.shock }); ev.push({ k: 'dmg', n: hitFoe(f, sp + W(s, 'joltAdd')) }); }   // v1.32.0 Live Wire
    else if (id === 'arc') {
      // Shock +1, then two hits of your Shock (Arc+: +1 each). 1, 2, 3 Arcs in a turn: 2, 6, 12 in all.
      f.shock = (f.shock || 0) + 1; ev.push({ k: 'shock', n: f.shock });
      var ah = f.shock + (cd.lv ? 1 : 0), a1 = hitFoe(f, ah), a2 = hitFoe(f, ah), a3 = W(s, 'arcHits') && f.shock >= D.CHAIN_AT ? hitFoe(f, ah) : 0;   // v1.32.0 Chain Arc: from Shock D.CHAIN_AT
      ev.push({ k: 'dmg', n: a1 + a2 + a3, hits: a3 ? 3 : 2 });
    }
    else if (id === 'lance') {
      // v1.32.0 tree: Sharp Frost (1 more a Chill), Deep Frost (Chill +2), Static Lance (Shock +1).
      ev.push({ k: 'dmg', n: hitFoe(f, sp + W(s, 'lancePer') * (f.chill || 0)) }); ev.push({ k: 'chill', n: addChill(s, f, 1 + W(s, 'lanceChill')), total: f.chill });
      if (W(s, 'lanceShock')) { f.shock = (f.shock || 0) + W(s, 'lanceShock'); ev.push({ k: 'shock', n: f.shock }); }
    }
    else if (id === 'chill') ev.push({ k: 'chill', n: addChill(s, f, 1 + W(s, 'handChill')), total: f.chill });   // v1.32.0 Cold Grip
    else if (id === 'shatter') {
      var k = f.chill || 0;
      ev.push({ k: 'dmg', n: hitFoe(f, sp * k), chill: k });
      f.chill = 0;   // v1.56.0: the Rune Well++ 1 Chill left is gone (its paths)
      ev.push({ k: 'shatter', n: k, total: f.chill });
    }
    else if (id === 'fireball') { ev.push({ k: 'dmg', n: hitFoe(f, sp + W(s, 'fbAdd')) }); arrowBurn(f, D.FIREBALL_BURN, ev); }   // v1.32.0 Big Fireball
    else if (id === 'flame') {
      // Fire Coat: Aura; the foe burns now (then burn drops 1); burn +1 a cast this turn if the foe attacks (endTurn).
      ev.push({ k: 'aura', n: addAura(s, f, Math.max(0, sp + W(s, 'coatAura') - (f.clumsy > 0 ? 1 : 0))), total: f.aura });   // v1.32.0 Thick Coat
      if (f.burn > 0) {
        var bt = Math.min(f.burn, f.hp);
        foeTake(f, bt); if (!W(s, 'noFade')) f.burn = Math.max(0, f.burn - D.BURN_FADE); f.torchB = Math.min(f.torchB || 0, f.burn);   // v1.32.0 Undying Flame
        ev.push({ k: 'burned', n: bt, left: f.burn, now: true });
      }
      f.flame = (f.flame || 0) + 1;
      ev.push({ k: 'flame', n: f.flame * D.flameBurn(s) });
    }
    else if (id === 'siphon') { ev.push({ k: 'dmg', n: hitFoe(f, sp[0]) }); ev.push({ k: 'heal', n: heal(s, sp[1]) }); }
    else if (id === 'overload') ev.push({ k: 'dmg', n: hitFoe(f, Math.floor(all * 1.5) + sp) });
    else if (id === 'ward') {
      ev.push({ k: 'aura', n: addAura(s, f, Math.max(0, sp + W(s, 'wardAdd') - P(s, 'wardCut') - (f.clumsy > 0 ? 1 : 0))), total: f.aura });   // v1.32.0 Rune Ward
      if (W(s, 'wardChill')) ev.push({ k: 'chill', n: addChill(s, f, W(s, 'wardChill')), total: f.chill });   // v1.32.0 Frost Skin
    }
    else if (id === 'hex') { addWeak(f, sp); ev.push({ k: 'sap', n: f.fweak }); }   // v1.56.0: no Rune Well+ Sap +1 (its paths)
    else if (id === 'mirror') { f.mirror = true; ev.push({ k: 'mirror' }); }
  }
  // Fire Coat: the burn each cast this turn adds if the foe attacks (the Fire Well: 1 more).
  D.flameBurn = function (s) { return 1 + (wellLv(s, 'firestaff') >= 0 ? 1 : 0) + W(s, 'coatBurn'); };   // v1.32.0 Hot Coat
  // What spell c would do now, in short words ('Deal 10, burn +5'), or ''.
  D.castPreview = function (s, c) {
    if (D.cantCast(s, c)) return '';
    var t = JSON.parse(JSON.stringify(s)), weak = D.weakCut(t.fight.weak);
    t.fight.block = 0;
    var r = D.cast(t, c), dmg = 0, out = [];
    r.ev.forEach(function (e) {
      if (e.k === 'dmg') dmg += e.n;
      else if (e.k === 'burned') dmg += e.n;
      else if (e.k === 'aura') out.push('+' + e.n + ' Aura');
      else if (e.k === 'burn') out.push('burn +' + e.n);
      else if (e.k === 'heal') out.push('heal ' + e.n);
      else if (e.k === 'sap') out.push('foe Dazed ' + e.n + D.foeWeakSay);
      else if (e.k === 'chill') out.push('Chill ' + e.total);
      else if (e.k === 'shock') out.push('Shock ' + e.n);
      else if (e.k === 'flame') out.push('if it attacks: burn +' + e.n);
      else if (e.k === 'mirror') out.push('the next hit goes back');
      else if (e.k === 'blood') out.push('\u22121 health');
    });
    notchWords(r.ev, out);   // v1.62.0
    if (dmg || r.ev.some(function (e) { return e.k === 'dmg'; })) out.unshift('Deal ' + dmg + (weak ? ' (Weak \u2212' + weak + ')' : ''));
    return out.join(', ');
  };

  // v1.62.0 a notch's own words in a preview: Fever Edge's health, Again's die, Lead Hilt's next turn, Glass Bite breaking.
  function notchWords(ev, out) {
    ev.forEach(function (e) {
      if (e.k === 'nhurt' && e.n) out.push('\u2212' + e.n + ' health');
      else if (e.k === 'again') out.push('the ' + e.n + ' comes back');
      else if (e.k === 'grip') out.push('1 fewer die next turn');
      else if (e.k === 'broke') out.push('then it breaks');
    });
  }
  // The Archer's bows (v1.23.0). Oiled Edge +1 a shot, Wolf Tooth heals 1 on a 6+ shot.
  // Base damage added to every shot of a bow (tools/dice-sim.js tunes it).
  D.BOW_PLUS = { short: -2, longbow: -1, cross: -1, acid: -1 };   // it_e5eda82b longbow 0 -> -1 (full L3 91 -> 86.5, 200 codes)   // v1.132.0 short -2 (ruling it_337dc434); acid -1: an odd die deals half, round down   // v1.25.0: Short Bow back to 0 (v1.23.1 had +1)
  // v1.24.0 Long Bow: what each die after the first adds to the shot [Long Bow, Long Bow+].
  D.LB_MORE = [1, 2];
  // v1.56.0: what each more die adds to a Long Bow shot, in words ('1', 'half of it', 'half of it +1').
  D.lbMoreText = function (s, c) {
    var add = W(s, 'more');
    return W(s, 'moreHalf') && D.locked(s, c) ? 'half of it' + (add ? ' +' + add : '') : String(D.LB_MORE[0] + (D.locked(s, c) ? add : 0));
  };
  // v1.166.0 (UI only, F8 in offline-apps-design/pip-ux): the extras the next shot of bow card c gets, by name, read from
  // the same rules D.place / bowShot use (it changes nothing). v: the die (omit: the parts that do not depend on it).
  // Returns null for a card that is not a bow, a Long Bow's 2nd+ die (one shot), the Armsmaster, or a Spill Shot bounce.
  // { die, plus, parts: [[name, n, once]], add, n }: n = die + plus + add (before the foe's Guard, Weak, Corrode, Mark).
  // tests/logic-dicebowpv.test.js checks n against the damage D.place deals.
  D.bowParts = function (s, c, v) {
    var f = s.fight, g = s.gear && s.gear[c]; if (!f || !g) return null;
    var cd = cardOf(g), id = cd.id; if (!isBow(id) || arms(s) || (id === 'longbow' && f.lb[c] != null)) return null;
    var nt = cd.notch ? D.NOTCHES[cd.notch] : null, die = v;
    if (v != null && nt && nt.lift && v < nt.lift) v = nt.lift;
    var wo = !!(wOn(s) && D.locked(s, c)), parts = [], put = function (name, n, once) { if (n) parts.push([name, n, !!once]); };
    if (v != null && id === 'short' && wo && W(s, 'bounce') && v >= W(s, 'bounce')) return null;
    put('Oiled Edge', has(s, 'edge') ? 1 : 0);
    if (wo) {   // wtAdd with this card's next use counted (D.place adds the use first); die-only parts when v is known
      var u0 = f.uses[c]; f.uses[c] = (u0 || 0) + 1;
      var wa = W(s, 'add') + (f.hp * 2 <= f.max ? W(s, 'low') : 0) - ((f.uses[c] || 1) > cd.per ? W(s, 'less') : 0) + (f.uses[c] - 1) * W(s, 'ramp') - (f.uses[c] === 2 ? W(s, 'swing2') : 0);
      if (v != null) wa += (v === 6 ? W(s, 'six') : 0) + (W(s, 'at') && v >= W(s, 'at') ? W(s, 'atAdd') : 0);
      if (u0 == null) delete f.uses[c]; else f.uses[c] = u0;
      put('Tree', wa);
    }
    put('Fury', f.fury > 0 && !(f.mute > 0) && cd.types.indexOf('atk') >= 0 ? D.furyDmg(s) : 0, true);
    put('Opening Shot', T(s, 'first') && !f.shot1 ? T(s, 'first') : 0, true);
    put('Nock', f.nock && f.nock.until >= f.turn ? f.nock.n + (wo && id === 'longbow' ? W(s, 'nock') : 0) : 0, true);
    if (nt && nt.deep) put('Deep', nt.deep);
    if (v != null && id === 'short' && v === 5) put('Light Draw', -W(s, 'five'));
    if (v != null && id === 'longbow' && wo) put('Quick Draw', W(s, 'single'));
    var plus = (D.BOW_PLUS[id] || 0) + cd.add, add = parts.reduce(function (a, p) { return a + p[1]; }, 0);
    var base = v == null ? null : id === 'acid' ? (cd.low ? Math.floor(v / 2) : Math.ceil(v / 2)) : v;   // the Acid Bow: half the die
    var raw = base == null ? null : base + plus + add, lo = id === 'short' ? 1 : 0;   // it_f091cdc6: the Short Bow's own number is 1 at least
    return { die: die, v: base, acid: id === 'acid', plus: plus, parts: parts, add: add, n: raw == null ? null : Math.max(lo, raw), floor: raw != null && lo && raw < lo };
  };
  // '3 \u22122 +2 Opening Shot +2 Nock' (no die: '\u22122 +2 Opening Shot +2 Nock'; the Acid Bow: 'half 3 ...').
  D.bowSum = function (bp, names) {
    var sg = function (n) { return (n < 0 ? '\u2212' : '+') + Math.abs(n); };
    return [bp.v == null ? '' : (bp.acid ? 'half ' : '') + bp.v].concat(bp.plus ? [sg(bp.plus)] : [], bp.parts.map(function (p) { return sg(p[1]) + (names === false ? '' : ' ' + p[0]); })).filter(Boolean).join(' ') + (bp.floor ? ', at least 1' : '');
  };
  function bowShot(s, f, c, cd, v, edge, ev, wo, d) {
    var id = cd.id, n, pin = wo && W(s, 'pierce');   // v1.32.0 Through Shot, Eat Through: through the foe's guard
    // v1.32.0 Opening Shot (Archer tree): the first bow shot of a fight (a Long Bow's first die) deals more.
    if (T(s, 'first') && !f.shot1 && !(id === 'longbow' && f.lb[c] != null)) edge += T(s, 'first');
    f.shot1 = true;
    // Nock: the next shot (this turn or next) deals more; the Long Bow's 2nd die keeps the same shot's bonus.
    if (!(id === 'longbow' && f.lb[c] != null) && f.nock && f.nock.until >= f.turn) { f.nockOn = f.nock.n + (wo && id === 'longbow' ? W(s, 'nock') : 0); f.nock = null; ev.push({ k: 'nocked', n: f.nockOn }); }   // v1.32.0 Ready Nock
    else if (!(id === 'longbow' && f.lb[c] != null)) f.nockOn = 0;
    edge += (f.nockOn || 0) + ((arms(s) ? D.ARMS_KEEP[id] : D.BOW_PLUS[id]) || 0) + cd.add;   // cd.add: a bow's ++ (v1.25.0)
    if (id === 'short' && wo && W(s, 'bounce') && v >= W(s, 'bounce')) {
      // v1.56.0 Spill Shot: a high die bounces, two hits of half (round up); the 1st takes the shot's extras.
      var bh = (W(s, 'bounceUp') ? Math.ceil(v / 2) : Math.floor(v / 2)) + W(s, 'bounceAdd'), b1 = hitFoe(f, Math.max(1, bh + edge)), b2 = hitFoe(f, bh);   // it_84c2660a: the 1st hit 1 at least, as a shot
      n = bh * 2 + edge; ev.push({ k: 'dmg', n: b1 + b2, hits: 2, bounce: true });
    }
    else if (id === 'short') { n = Math.max(1, v + edge - (v === 5 ? W(s, 'five') : 0)); ev.push({ k: 'dmg', n: hitFoe(f, n) }); }   // v1.32.0 Light Draw: a 5 deals `five` less; it_f091cdc6: the bow's own number is 1 at least (Weak, guard and the foe cut after)
    else if (id === 'cross') {
      n = v + edge; ev.push({ k: 'dmg', n: pierceFoe(f, n), pierce: true });
      // v1.56.0 Spare Bolt: a 6 gives a new die (once a turn). Nick Bolt: Bleed on the foe (it takes it each attack).
      if (wo && W(s, 'reload') && v === 6 && f.rlT !== f.turn && f.hp > 0) { var rs = dieSides(s, f.dice[d]), rn = Math.min(rs, W(s, 'reload')); f.rlT = f.turn; f.dice.push(mkDie(rn, rs, s, { from: d })); ev.push({ k: 'reload', n: rn }); }
      if (wo && W(s, 'bleed') && f.hp > 0) { var bw = f.bleed || 0; f.bleed = Math.min(W(s, 'bleedMax'), bw + W(s, 'bleed')); if (f.bleed > bw) ev.push({ k: 'bleed', n: f.bleed - bw, total: f.bleed }); }
    }
    else if (id === 'acid') {
      // v1.56.0 Etch Drip: an even die deals nothing, Corrode +drip. Dull Sting: a die of `numb`+ numbs the next attack.
      var drip = wo && W(s, 'drip') && v % 2 === 0;
      n = drip ? 0 : (cd.low ? Math.floor(v / 2) : Math.ceil(v / 2)) + edge;   // v1.33.0 Acid Bow-: round down
      if (!drip) ev.push({ k: 'dmg', n: (pin ? pierceFoe : hitFoe)(f, n) });
      if (wo && W(s, 'numb') && v >= W(s, 'numb') && v % 2 === 1 && f.hp > 0) { f.numb = D.NUMB; ev.push({ k: 'numb', n: D.NUMB }); }
      // The hit lands first, then the new stacks.
      var add = drip ? W(s, 'drip') : 1, was = f.corrode || 0;   // v1.56.0: the + (odd 2, even 1) is gone: the paths   // v1.56.0: the + (odd 2, even 1) is gone: the paths
      f.corrode = Math.min(corCap(f), was + add + (W(s, 'corFirst') && (f.uses[c] || 0) > 1 ? 0 : W(s, 'cor')));   // v1.32.0 Dissolve (Acid Bow tree); v1.132.0 corFirst: the 1st shot a turn only
      ev.push({ k: 'corrode', n: f.corrode - was, total: f.corrode });
    } else if (id === 'longbow') {
      // v1.24.0: one shot from any number of dice the same turn. The first die deals itself
      // (+ Oiled Edge, Nock); each more die adds D.LB_MORE (+: the second number) and is not a
      // new hit: Weak, Corrode, Mark and Nock count once a shot, on the first die. f.lb[c]:
      // { k: dice in the shot, shot: its size, raw: before Weak / Corrode / Mark (Wolf Tooth) }.
      var sh = f.lb[c];
      if (typeof sh === 'number') sh = { k: 1, shot: Math.max(0, sh), raw: Math.max(0, sh) };   // shortcut: a v1.23 save mid-shot; the shot size shown starts from its first die
      // v1.32.0 tree: Quick Draw (the 1st die more), Heavy String (each more die more), Full Draw (a 3rd die: more),
      // Through Shot (all of the shot through guard), Pinning Arrow (a shot of 10+: foe Weak, once a shot).
      if (!sh) {
        n = v + edge + (wo ? W(s, 'single') : 0);
        var size = (hitSize(f, n) + (f.mark || 0)) * (f.markX ? 2 : 1);   // v1.36.0 Mark: double
        f.lb[c] = { k: 1, shot: size, raw: n };
        var sho = f.shrOff || 0; f.slid = false;
        ev.push({ k: 'dmg', n: (pin ? pierceFoe : hitFoe)(f, n), shot: size, lb: 1, plus: 0 });
        sh = f.lb[c]; if ((f.shrOff || 0) > sho || f.slid) sh.dead = true;   // v1.93.0 Shrug, Slick Hide: the shot is one hit
      } else {
        var more = (wo && W(s, 'moreHalf') ? Math.max(1, W(s, 'moreUp') ? Math.ceil(v / 2) : Math.floor(v / 2)) : D.LB_MORE[0]) + (wo ? W(s, 'more') + (sh.k === 2 ? W(s, 'full') : 0) : 0), was = sh.raw;   // v1.56.0 Weighted Draw: half the die (was + : LB_MORE[1])
        sh.k++; sh.shot += more; sh.raw += more;
        f.lb[c] = sh;
        ev.push({ k: 'dmg', n: sh.dead ? 0 : dmgFoe(f, more), shot: sh.shot, lb: sh.k, plus: more });   // v1.32.0 Through Shot: the 1st die only
        n = was < 6 ? sh.raw : 0;   // Wolf Tooth: once a shot, when it reaches 6
      }
      if (wo && W(s, 'weak10') && sh.shot >= 8 && !sh.pinned) { sh.pinned = true; weakFoe(f, W(s, 'weak10'), ev); }
      // v1.56.0 Stall Shot: once a fight, a shot of `snare` or more holds the foe's next move a turn (not on a netted foe).
      if (wo && W(s, 'snare') && sh.shot >= W(s, 'snare') && !f.snared && !f.stun && f.hp > 0) { f.snared = true; f.held = true; ev.push({ k: 'held' }); }
    }
    // v1.43.0 Knotted Arrow (the Trap quest): the first bow shot each turn (a Long Bow shot: its first die) also gives
    // the foe Weak (D.WEAK_MAX at most), after the hit.
    if (D.wmod(s, 'bweak') && f.knotT !== f.turn && f.hp > 0) { f.knotT = f.turn; weakFoe(f, D.wmod(s, 'bweak'), ev); ev[ev.length - 1].knotted = true; }
    // v1.56.0 Fresh Pull: a 1 or 2 shot gives its die back, rolled again (back12 times a turn).
    if (id === 'short' && wo && W(s, 'back12') && v <= 2 && f.hp > 0) {
      if (f.bkT !== f.turn) { f.bkT = f.turn; f.bkN = 0; }
      if (f.bkN < W(s, 'back12')) {
        f.bkN++; f.rr++;
        var bs = dieSides(s, f.dice[d]), bu = mix(s.seed, 7, s.floor, s.at, f.turn, 60 + f.rr, f.rr);   // = D.roll; v1.59.0 Restless Die
        var bv = f.fixed ? ((v % bs) + 1) : restless(s, bu, bs, v, 1 + Math.floor(bu / 4294967296 * bs), 1);
        f.dice.push(mkDie(bv, bs, s, { from: d })); ev.push({ k: 'stepback', n: bv });
      }
    }
    if (n >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1) });
  }

  // What die d on card c would do now, in short words ('4 \u00d72, Weak \u22121 each = 6'), or ''.
  // v1.268.3 Dull cut this die (a 1): the same place with no Dull, and what it took, in the preview ('heal 1 − 1 Dull = 0').
  // A line that says the number already gets ' (Dull −1)'.
  function dullWords(s, d, c, ev, out) {
    function sum(es) {
      var o = { Deal: 0, block: 0, heal: 0, Mana: 0 };
      es.forEach(function (e) { if (e.k === 'dmg') o.Deal += e.n; else if (e.k === 'block') o.block += e.n; else if (e.k === 'heal') o.heal += e.n; else if (e.k === 'mana') o.Mana += e.n; });
      return o;
    }
    var u = JSON.parse(JSON.stringify(s));
    u.fight.block = 0; u.fight.traits = u.fight.traits.filter(function (id) { return id !== 'dull'; });
    var a = sum(ev), b = sum(D.place(u, d, c).ev);
    Object.keys(a).forEach(function (k) {
      var cut = b[k] - a[k], pre = k === 'Mana' ? 'Mana +' : k + ' ';
      if (cut <= 0) return;
      for (var i = 0; i < out.length; i++) if (out[i].indexOf(pre + a[k]) === 0) { out[i] += ' (Dull \u2212' + cut + ')'; return; }
      out.push(pre + b[k] + ' \u2212 ' + cut + ' Dull = ' + a[k]);
    });
  }
  D.preview = function (s, d, c) {
    if (D.why(s, d, c)) return '';
    if (arms(s) && s.gear[c].box != null && !D.fits(D.needOf(s, c), s.fight.dice[d].v)) return 'Misfire: deal ' + D.ARMS.misfire;   // v1.94.0
    var t = JSON.parse(JSON.stringify(s)), f = t.fight, v = f.dice[d].v, id = t.gear[c].id, weak = D.weakCut(f.weak), clumsy = f.clumsy > 0;
    f.block = 0;   // the raw numbers, before the foe's guard
    var c0 = f.corrode || 0, vol0 = f.vol ? f.vol[c] : null, pc = D.card(t.gear[c], t);   // pc: read before the place (a quest done splices gear)
    var r = D.place(t, d, c), dmg = 0, blk = 0, burn = 0, thrown = null, shot = null, cor = 0, nk = 0, fy = 0, out0 = [], spill = 0;
    r.ev.forEach(function (e) {
      if (e.k === 'dmg') { dmg += e.n; if (e.lb) shot = e; if (e.spill) spill = e.spill; }
      else if (e.k === 'block') blk += e.n; else if (e.k === 'burn') burn += e.n; else if (e.k === 'throw') thrown = e;
      else if (e.k === 'corrode') cor = e.n;
      else if (e.k === 'nocked') nk = e.n;
      else if (e.k === 'fury') fy = e.n;
      else if (e.k === 'mana') out0.push('Mana +' + e.n + (e.mute ? ' (Mute: half)' : '') + (e.n < e.got ? ' (15 at most)' : ''));
    });
    var out = out0, cr = c0 > 0 ? ' (Corrode +' + c0 + ')' : '';
    // v1.56.1 (#13): Dual Swords and Quick Shot show each real hit ('1 \u00d73 = 3', '2 +1, 2, 2 = 7'): the die (Quick: +3)
    // and what each hit adds (Edge, Keen, Corrode, Fury...; Weak is said once), then any extra hit, then the total.
    var multi = null;
    r.ev.forEach(function (e) { if (!multi && e.k === 'dmg' && e.parts) multi = e; });
    if (multi && (id === 'dual' || id === 'quick')) {
      var base = v + (id === 'quick' ? D.TUNE.quick : 0), hs = multi.parts.map(function (n) {
        var k = n - base + weak;
        return k ? base + (k > 0 ? ' +' : ' \u2212') + Math.abs(k) : String(base);
      }), sx = hs.every(function (h) { return h === hs[0]; }) ? (hs[0].indexOf(' ') > 0 ? '(' + hs[0] + ')' : hs[0]) + ' \u00d7' + hs.length : hs.join(', ');
      r.ev.forEach(function (e) { if (e.k === 'dmg' && e !== multi && e.n) sx += ' +' + e.n; });
      out.push(sx + (weak ? ', Weak \u2212' + weak + ' each' : '') + ' = ' + dmg);
    }
    else if (shot && shot.lb > 1) {
      // '6 +1 +1 = 8': the first die's hit, then +1 (+: +2) for each more die.
      var head = shot.shot - (shot.lb - 1) * shot.plus, parts = [String(head)];
      for (var x = 1; x < shot.lb; x++) parts.push('+' + shot.plus);
      out.push(parts.join(' ') + ' = ' + shot.shot + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr);
    }
    else if (shot) out.push('Deal ' + shot.shot + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr + '; each more die +' + D.lbMoreText(s, c));
    else if (id === 'cross') out.push('Deal ' + dmg + ' through Guard' + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr);
    else if (id === 'dodge') out.push('Dodge the next hit');
    else if (id === 'smoke') out.push('Dodge every hit of the next move');
    else if (id === 'split') out.push('Get ' + v + ' and ' + Math.min(6, v + D.card(t.gear[c]).add));
    else if (id === 'shake') r.ev.forEach(function (e) { if (e.k === 'slate') out.push(e.n ? 'Clear your statuses' : 'No statuses'); else if (e.k === 'heal') out.push('heal ' + e.n); });
    else if (id === 'quiver') out.push('Keep ' + Math.min(6, v + D.card(t.gear[c]).add) + ' for next turn');
    else if (id === 'mark') out.push('Next hit deals double');
    else if (id === 'magic') out.push(D.MAGIC[D.magicRow(v)].name + ': deal ' + dmg + (r.ev.some(function (e) { return e.pierce; }) ? ' through Guard' : '') + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr);
    else if (id === 'volley' && vol0 != null && vol0 >= 0) out.push('Deal ' + dmg + ' (' + v + ' +' + (D.TUNE.volley + D.card(t.gear[c]).add) + ')' + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr);
    else if (id === 'volley') out.push('Deal ' + dmg + '; 2nd ' + v + ': +' + (v + D.TUNE.volley + D.card(t.gear[c]).add));
    else if (id === 'trap') out.push('Foe Dazed ' + f.fweak + D.foeWeakSay);
    else if (id === 'fire' && spill) out.push((burn ? 'Burn +' + burn + ', then hit ' : 'Burn is full: hit ') + dmg + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr);
    else if (dmg && cr) out.push('Deal ' + dmg + (weak ? ' (Weak \u2212' + weak + ')' : '') + cr);
    else if (thrown) out.push('Throw: ' + dmg + (thrown.leap ? ', leap: take \u00bc of each hit, no block' : ', dodge all') + ', back in ' + (thrown.back || D.THROW_BACK));
    else if (dmg) out.push('Deal ' + dmg + (weak ? ' (Weak \u2212' + weak + ')' : ''));
    if (blk || (clumsy && r.ev.some(function (e) { return e.k === 'block'; }))) out.push('block ' + blk + (clumsy ? ' (Clumsy \u22121)' : ''));
    r.ev.forEach(function (e) { if (e.k === 'aura') out.push('Aura +' + e.n); });
    // v1.28.0 Guardian
    r.ev.forEach(function (e) {
      if (e.k === 'thorns') out.push('Thorns +' + e.n);
      else if (e.k === 'taunt') out.push('the foe must attack');
      else if (e.k === 'hold') out.push('the block left stays');
      else if (e.k === 'unbreak') out.push('hits deal 1 at most');
      else if (e.k === 'dmg' && e.grudge && out.length) out[0] += ' (Grudge ' + e.grudge + ')';
    });
    if (f.mute > 0 && (id === 'mace' || id === 'spite' || id === 'retaliate' || id === 'sstrike') && f.grudge > 0) out.push('Mute: no Grudge');
    if (burn && !spill) out.push('burn +' + burn);
    if (cor) out.push('Corrode +' + cor);
    if (nk) out.push('Nock +' + nk);
    // v1.93.0 bosses-3: Scorn (a block card), Shrug (hits past the turn's count do nothing), Slick Hide (hits deal 1).
    if (r.ev.some(function (e) { return e.k === 'trait' && e.id === 'scorn'; })) out.push('Scorn +1: its hits +1');
    if ((f.shrOff || 0) > (s.fight.shrOff || 0)) out.push('Shrugged: ' + ((f.shrOff || 0) - (s.fight.shrOff || 0) > 1 ? 'those hits do 0' : 'that hit does 0'));
    if ((s.fight.slick || 0) > (f.slick || 0)) out.push('Slick Hide: 1 a hit');
    if (id === 'nock') out.push('next shot this turn +' + (f.nock ? f.nock.n : 1));
    if (id === 'sling') out.push('+1 die next turn');
    if (id === 'slip') r.ev.forEach(function (e) { if (e.k === 'freed') out.push(e.how.k === 'lock' ? 'unlock a ' + e.how.v : e.how.k === 'stuck' ? 'free your ' + e.how.v : 'get a die back'); else if (e.k === 'reroll') out.push('this die rolls again'); });
    // v1.36.0: Hide Coat's Grudge, Cloak's Weak, Twin Daggers' Fury, Bramble Wall's no fading.
    r.ev.forEach(function (e) {
      if (e.k === 'grudge' && e.n > 0 && id === 'hide') out.push('Grudge +' + e.n);
      else if (e.k === 'trap' && id === 'cloak') out.push('foe Dazed ' + e.n + D.foeWeakSay);
      else if (e.k === 'trap' && e.knotted) out.push('foe Dazed +' + e.add);   // v1.43.0 Knotted Arrow
      else if (e.k === 'furyup' && id === 'daggers') out.push('Fury +' + e.n);
      else if (e.k === 'tkeep') out.push('Thorns stop fading');
    });
    // v1.166.0 (F8): a bow shot says where its number comes from ('Deal 5: 3 \u22122 +2 Opening Shot +2 Nock'), when the
    // parts add up to what the shot deals (Weak and Corrode are said as before); Nock and Fury are then in the sum.
    var bp = D.bowParts(s, c, v);
    if (bp && bp.parts.length && out.length && /^Deal \d+/.test(out[0]) && Math.max(0, bp.n - weak) + c0 === dmg) {
      out[0] = out[0].replace(/^Deal (\d+)/, 'Deal $1: ' + D.bowSum(bp)); fy = 0;
      if (bp.parts.some(function (p) { return p[0] === 'Nock'; })) out = out.filter(function (o) { return !/^Nock \+/.test(o); });
    }
    if (fy && out.length) out[0] += ' (Fury +' + fy + ')';
    // v1.75.0 a Grove die: what it adds (Ripe Grove, Early Owl: the die x2) and, when it fills, the beast.
    if (pc.grove) {
      var gx = null, gr = null, tf = null;
      r.ev.forEach(function (e) { if (e.k === 'ripe') gx = e; else if (e.k === 'grove' && !gr) gr = e; else if (e.k === 'transform') tf = e; });
      if (gr) out.unshift('Grove: add ' + v + (gx ? ' \u00d72 = ' + gr.n : '') + (tf ? '. At ' + gr.need + ': the ' + D.weapon(t.weapon).name : gr.rest ? ' (it opens soon)' : ', ' + gr.total + ' of ' + gr.need));
    }
    if (r.ev.some(function (e) { return e.k === 'trait' && e.id === 'dull'; })) dullWords(s, d, c, r.ev, out);   // v1.268.3
    notchWords(r.ev, out);   // v1.62.0
    if (pc.cool && pc.duo && !r.wait && out.length) out.push('then rests ' + pc.rest + (pc.rest === 1 ? ' turn' : ' turns'));   // v1.73.0 (#15) Dead Eight
    return out.join(', ');
  };

})(typeof window !== 'undefined' ? window : globalThis);
