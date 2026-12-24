// Pip Climb rules, part 12: putting a die on a card (D.place). Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var CARDS = priv.CARDS, P = priv.P, T = priv.T, W = priv.W, addAura = priv.addAura, addBlock = priv.addBlock,
      addChill = priv.addChill, addGrove = priv.addGrove, addGrudge = priv.addGrudge, addMana = priv.addMana,
      arms = priv.arms, armsForm = priv.armsForm, arrowBurn = priv.arrowBurn, boostable = priv.boostable,
      cardOf = priv.cardOf, corCap = priv.corCap, cutAny = priv.cutAny, dieSides = priv.dieSides,
      fireCap = priv.fireCap, freeDie = priv.freeDie, groveOpened = priv.groveOpened, grudgeUse = priv.grudgeUse,
      has = priv.has, heal = priv.heal, hitFoe = priv.hitFoe, isBlade = priv.isBlade, isBow = priv.isBow,
      mastery = priv.mastery, mix = priv.mix, mkDie = priv.mkDie, pierceFoe = priv.pierceFoe,
      restless = priv.restless, thornsEv = priv.thornsEv, tr = priv.tr, traitHurt = priv.traitHurt, upLv = priv.upLv,
      wOn = priv.wOn, wolfOk = priv.wolfOk;
  function afterHits() { return priv.afterHits.apply(this, arguments); }   // in a later part
  function bowShot() { return priv.bowShot.apply(this, arguments); }   // in a later part
  function cornered() { return priv.cornered.apply(this, arguments); }   // in a later part
  function mirrorSkin() { return priv.mirrorSkin.apply(this, arguments); }   // in a later part
  function notchAfter() { return priv.notchAfter.apply(this, arguments); }   // in a later part
  function notchPre() { return priv.notchPre.apply(this, arguments); }   // in a later part
  function splitFx() { return priv.splitFx.apply(this, arguments); }   // in a later part
  function weakFoe() { return priv.weakFoe.apply(this, arguments); }   // in a later part
  function winFight() { return priv.winFight.apply(this, arguments); }   // in a later part
  function wtAdd() { return priv.wtAdd.apply(this, arguments); }   // in a later part
  function wtAfter() { return priv.wtAfter.apply(this, arguments); }   // in a later part
  D.place = function (s, d, c) {
    var why = D.why(s, d, c);
    if (why) return { ok: false, msg: why };
    var f = s.fight, die = f.dice[d], v = die.v, cd = cardOf(s.gear[c], s), ev = [], id = cd.id;
    // v1.33.0 two-dice cards: the 1st die waits on the card (no effect yet); the 2nd makes it work (duoA: the 1st die).
    if (cd.duo && !(f.wait && f.wait[c] != null)) { die.on = c; f.wait = f.wait || {}; f.wait[c] = d; return { ok: true, wait: true, ev: [{ k: 'wait', v: v, name: cd.name }] }; }
    var duoA = null;
    if (cd.duo) { duoA = f.dice[f.wait[c]].v; delete f.wait[c]; }
    var bond = cd.duo ? P(s, 'bond') : 0, tot2 = cd.duo ? duoA + v + bond : 0;
    if (!cd.duo && P(s, 'bondCut') && cd.types.indexOf('atk') >= 0 && id !== s.weapon) f.bcut = P(s, 'bondCut');   // v1.33.0 Twin Bond: one-die attacks 1 less (not your weapon)
    die.on = c;
    f.uses[c] = (f.uses[c] || 0) + 1;
    // v1.94.0 the Armsmaster: the box takes no other value this turn; the form is used this cycle. Temper: +3 a step to
    // the form's hits and blocks (f.utmp); the Finale (the 4th form of a cycle) +3. A value out of range misfires: 1.
    if (arms(s) && s.gear[c].box != null) {
      var ub = s.gear[c].box; f.ubox[ub] = 1; f.ucyc[ub] = f.ucyc[ub] || {};
      if (id === 'sword' && s.gear[c].t && !f.usr) f.usr = 1; else f.ucyc[ub][id] = 1;   // v1.134.0 Sword+: its 1st use a cycle leaves it ready
      var fin = Object.keys(f.ucyc[ub]).length >= 4;
      // v1.115.3: the Fire Sword's Temper is burn +1 a step (its card), not +3 on the hit past the burn cap too.
      f.utmp = fin ? D.ARMS.finale + W(s, 'uFin') : 0;   // v1.134.0: Temper is the form's own + / ++ (armsForm); the Finale stays
      if (fin) ev.push({ k: 'finale', box: ub });
      if (!D.fits(D.needOf(s, c), v)) { f.umis = 1; ev.push({ k: 'dmg', n: hitFoe(f, D.ARMS.misfire), misfire: true }); afterHits(s, f, ev); return { ok: true, ev: ev, misfire: true }; }
    }
    if (cd.once) f.spent[c] = true;
    if (id === 'seed' && T(s, 'seed2') && !(f.seedN > 0)) { f.seedN = 1; f.spent[c] = false; }   // v1.58.0 Spare Seed: twice a fight
    // v1.58.0 Druid boost: this card's first use since the transform (attack / block cards). Spent now.
    f.bst = null;
    if (f.boost && f.boost[c] > 0 && boostable(cd)) { f.boost[c]--; f.bst = D.boostOf(s); f.bstC = c; ev.push({ k: 'boosted', name: cd.name, beast: s.weapon, left: f.boost[c] }); }
    var rst = D.resting(f);
    // v1.62.0 notch (D.NOTCHES): Lift makes a 1 or 2 count as 3 (before the traits read the die); v0: the die as rolled.
    var nt = cd.notch ? D.NOTCHES[cd.notch] : null, v0 = v;
    if (nt && nt.lift && v < nt.lift) v = nt.lift;
    // v1.31.0 traits on this die (used once, by the first hit / block it makes) and Nettle Skin.
    var oe = tr(f, 'oddeven'), odd = v % 2 === 1, oddT = f.turn % 2 === 1;
    f.cutA = tr(f, 'dull') && v === 1 ? 1 : 0;
    f.cutD = oe && !oddT && !odd ? 1 : 0;
    f.cutB = oe && oddT && odd ? 1 : 0;
    if (nt && nt.deep) f.cutA -= nt.deep;   // v1.62.0 Deep: the first hit, block, mana or heal +1 (Dull's cut, the other way)
    mirrorSkin(s, f, ev);
    cornered(s, f);
    if (cd.cool) { f.cd = f.cd || {}; f.cd[c] = f.turn + cd.cool; }
    var edge = has(s, 'edge') ? 1 : 0;
    // v1.32.0 weapon tree: wo, this die is on the run's weapon (slot 1) and it has a tree; wa, the damage it adds now.
    // wb: the block it adds now (the block cards: Long Sword, Tower, Spiked, Shove; a 2nd use a turn blocks `less` less).
    var wo = !!(wOn(s) && D.locked(s, c)), wa = wo ? wtAdd(s, f, c, v, die) : 0, wolfDeal = -1;
    var wb = wo ? W(s, 'blk') - ((f.uses[c] || 1) > cardOf(s.gear[c]).per ? W(s, 'less') : 0) : 0;
    if (wo && (isBlade(id) || isBow(id))) edge += wa;
    // Fury: the next attack card (any card with the Attack type) adds it to its damage, then it is 0.
    var fu = f.fury > 0 && !(f.mute > 0) && cd.types.indexOf('atk') >= 0 ? D.furyDmg(s) : 0;   // v1.26.0: none while Mute
    if (fu) {
      var stk = f.fury;
      if (wo && id === 'sword' && W(s, 'furyX')) fu += Math.floor(fu * W(s, 'furyX'));   // v1.32.0 Great Blow (v1.132.0: furyX 0.5, half again; 1 was x2)
      f.fury = Math.floor(stk * Math.min(2, T(s, 'furyKeep')) / 4); f.furyOn = fu; ev.push({ k: 'fury', n: fu });   // v1.32.0 Simmer: half stays (v1.85.0: Simmer I a quarter, II half)
      if (T(s, 'furyBlk')) ev.push({ k: 'block', n: addBlock(s, f, stk * T(s, 'furyBlk')), total: f.pBlock });   // v1.32.0 Rage Guard
    }
    // v1.37.0 Scout's Lens (Archer): the bow and Archer attack cards deal 1 more on each hit to a Weak foe (hitSize).
    f.lens = has(s, 'lens') && s.cls === 'archer' && cd.types.indexOf('atk') >= 0 && D.cardCls(id) === 'archer' ? D.TUNE.lens : 0;
    if (nt) notchPre(f, nt);   // v1.62.0
    // v1.42.0 Lit (Kindle Steel): each use of your weapon first breaks up to D.LIT_BREAK of the foe's block (its guard
    // and any Guard move this turn), once a use (Dual Swords: once, not each hit). No block: nothing. Nothing carries over.
    if (s.wmod && D.locked(s, c) && D.wmod(s, 'brk') && f.block > 0) { var lk = Math.min(D.wmod(s, 'brk'), f.block); f.block -= lk; ev.push({ k: 'lit', n: lk, left: f.block }); }
    var ev0 = ev.length;   // v1.39.0 Bellows Mastery: the events this card makes
    if (arms(s) && s.gear[c].box != null && s.gear[c].t && armsForm(s, f, c, id, v, ev, edge)) { }   // v1.134.0 a tempered form
    else if (cd.lines && D.SPLIT_OLD.indexOf(id) >= 0) splitFx(s, f, c, cd, v, ev);   // v1.33.0 cards converted to split cards
    else if (isBow(id)) bowShot(s, f, c, cd, v, edge, ev, wo, d);
    else if (cd.well) {
      var wg = Math.max(0, D.wellGain(s, c, v) - cutAny(f)), wad;
      f.wellTop = Math.max(f.wellTop || 0, v);
      ev.push({ k: 'mana', n: (wad = addMana(f, wg)), got: wg, total: f.mana, mute: f.mute > 0 });
      if (T(s, 'overflow') && wg > wad + 1) ev.push({ k: 'aura', n: addAura(s, f, Math.floor((wg - wad) / 2)), total: f.aura });   // v1.32.0 Overflow: half the mana past the cap
      if (wo && v === 1 && W(s, 'bark1')) ev.push({ k: 'aura', n: addAura(s, f, W(s, 'bark1')), total: f.aura });   // v1.32.0 Oak Hide
      // v1.56.0 well paths: Slow Root (the 1st die a turn: its mana again next turn), Ice Sprout (a 4: Chill +1, seed4 a turn),
      // Low Embers (a die of `kindle` or less burns the foe 1).
      if (wo && W(s, 'root') && f.rootT !== f.turn) { f.rootT = f.turn; f.root = v + W(s, 'rootAdd'); ev.push({ k: 'root', n: f.root }); }
      if (wo && W(s, 'seed4') && v === 4) { if (f.sdT !== f.turn) { f.sdT = f.turn; f.sdN = 0; } if (f.sdN < W(s, 'seed4')) { f.sdN++; ev.push({ k: 'chill', n: addChill(s, f, 1), total: f.chill, seed: true }); } }
      if (wo && W(s, 'kindle') && v <= W(s, 'kindle')) arrowBurn(f, 1, ev);
    }
    else if (id === 'focus') { var fg = v + cd.sp; ev.push({ k: 'mana', n: addMana(f, fg), got: fg, total: f.mana }); }
    else if (id === 'dodge') {
      f.evade = true; ev.push({ k: 'evade' });
      var dk = (cd.up ? 1 : 0) + T(s, 'duck');   // v1.29.0 Low Duck: 1 more
      if (dk) ev.push({ k: 'block', n: addBlock(s, f, dk), total: f.pBlock });
    }
    else if (id === 'trap') weakFoe(f, 2 + T(s, 'trap'), ev);
    else if (id === 'step') { var sb = addBlock(s, f, v); ev.push({ k: 'block', n: sb, total: f.pBlock }); }
    else if (id === 'nock') {
      var nb = D.nockOf(v) + cd.add;   // v1.173.0 the user: half the die, round up (+: +1), this turn only (it_84c2660a: the die)
      if (!f.nock || f.nock.n <= nb) f.nock = { n: nb, until: f.turn };
      ev.push({ k: 'nock', n: f.nock.n });
    }
    else if (id === 'ujolt') ev.push({ k: 'dmg', n: hitFoe(f, v + 1 + edge) });
    else if (id === 'usap') weakFoe(f, (v <= 2 ? 1 : 2) + (s.gear[c].t || 0), ev);
    else if (id === 'uward') ev.push({ k: 'block', n: addBlock(s, f, v + 2), total: f.pBlock });
    else if (id === 'ucold') ev.push({ k: 'chill', n: addChill(s, f, (v === 4 ? 2 : 1) + (s.gear[c].t || 0)), total: f.chill });
    else if (id === 'sword') {
      var sw = v + cd.add + edge;
      ev.push({ k: 'dmg', n: (wo && W(s, 'pierce') && v >= W(s, 'pierce') ? pierceFoe : hitFoe)(f, sw) });   // v1.32.0 Guard Break
      if (sw >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1) });
    }
    else if (id === 'dual') {
      // Two hits for the die (Oiled Edge adds 1 to the first); Weak takes 1 off each.
      // v1.32.0 Triple Cut (tree): a low die hits three times.
      var x3 = wo && v <= W(s, 'tri') ? 3 : 2, d1 = hitFoe(f, v + edge), d2 = hitFoe(f, v + (wo && W(s, 'keen') && v <= W(s, 'keen') ? 1 : 0) - (wo && W(s, 'hi') && v >= 5 ? 1 : 0)),   /* v1.65.0 Wide Grip: a 5 or 6, the 2nd hit 1 less */ d3 = x3 > 2 ? hitFoe(f, v) : 0;   // ++ only widens the need (1-5)
      ev.push({ k: 'dmg', n: d1 + d2 + d3, hits: x3, parts: x3 > 2 ? [d1, d2, d3] : [d1, d2] });   // v1.56.1 parts: each hit, for D.preview (#13)
      if (x3 * v + edge >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1) });
      if (wo && W(s, 'dlowBlk') && v <= W(s, 'dlowAt')) ev.push({ k: 'block', n: addBlock(s, f, W(s, 'dlowBlk')), total: f.pBlock });   // v1.56.0 Low Guard (was the + : a 1-3 blocks D.DUAL_BLK)
    }
    else if (id === 'long') {
      if (v <= Math.max(1, wo ? W(s, 'throwAt') : 0)) {
        // A 1 (v1.25.0: on every Long Sword, was the + only): thrown like a javelin. 6 damage, no hit lands this turn.
        // v1.26.0 tuning: back D.THROW_BACK turns later (thrown on turn t: usable on turn t + 3; was gone for the fight).
        // v1.32.0 tree: Low Throw (a 2 too), Quick Return (back sooner), Long Throw (more), Daze (foe Weak).
        // v1.32.1 Quick Return: back 1 turn sooner, but the turn is a leap (f.leap): each hit still deals a quarter, unblocked.
        f.thrown = f.thrown || {};
        f.thrown[c] = f.turn + D.throwBack(s, c);
        if (wo && W(s, 'leap')) f.leap = true; else f.dodge = true;
        var lt = 6 + edge + (wo ? W(s, 'throw') + W(s, 'pthrow') : 0);   // v1.56.0 Long Toss: pthrow
        ev.push({ k: 'dmg', n: hitFoe(f, lt) });
        ev.push(f.leap ? { k: 'throw', back: D.throwBack(s, c), leap: true } : { k: 'throw' });   // v1.32.1: back and leap only with Quick Return
        if (lt >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1) });
        if (wo && W(s, 'tweak')) weakFoe(f, W(s, 'tweak'), ev);   // Daze (tree); v1.61.0 Long Toss lost its Weak 1 (issue #14)
      } else {
        // v1.25.0: deal the die, block the rest of cd.tot (5; +: 6; ++: 7). A 5 on the base sword blocks 0.
        // v1.32.0 tree: Wide Stance (tot +1), High Guard (block more).
        var ls = v + edge + cd.add, lb = cd.tot + W(s, 'tot') - v;   // v1.56.0 Square Stance++: cd.add
        ev.push({ k: 'dmg', n: hitFoe(f, ls) });
        if (ls >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1) });
        if (lb + wb > 0) ev.push({ k: 'block', n: addBlock(s, f, lb + wb), total: f.pBlock });
      }
    }
    else if (id === 'fire') {
      // Burn stacks, but the Fire Sword never lifts it past D.FIRE_MAX (balance; the Torch's 2 can go on top).
      // v1.26.0 tuning: the burn past the cap is a hit at once (block, Weak, Corrode, Mark and Fury as any hit).
      // v1.32.0 tree: the cap is the fight's (Dry Wood, Blaze Up); Flash Point doubles the hit past it.
      var fw = (W(s, 'fireUp') ? Math.ceil(v / 2) : Math.floor(v / 2)) + cd.add + edge + (arms(s) ? s.gear[c].t || 0 : 0),   // v1.94.0 Temper: burn +1 a step   // v1.56.0 Wide Flame (round up, ++ +1); was + cd.lv
          bn = Math.max(0, Math.min(fw, fireCap(f) + (f.torchB || 0) - f.burn)), sp = Math.floor((fw - bn) * (1 + W(s, 'spillX')));
      f.burn += bn; ev.push({ k: 'burn', n: bn, total: f.burn });
      if (fw > bn) ev.push({ k: 'dmg', n: hitFoe(f, sp), spill: sp });
      wolfDeal = bn + (fw > bn ? sp : 0) + W(s, 'hit');   // v1.32.0 Wolf Tooth: the burn it adds + the hits count as its deal
    }
    else if (id === 'shield' || id === 'buckler') { var bk = addBlock(s, f, v + (id === 'buckler' ? 1 : 0)); ev.push({ k: 'block', n: bk, total: f.pBlock }); }
    else if (id === 'cleaver') {
      var a = Math.floor(v / 2), b = v - a;
      if (T(s, 'cleave')) { a = Math.min(6, a + T(s, 'cleave')); b = Math.min(6, b + T(s, 'cleave')); }   // v1.32.0 Sharp Cleaver
      f.dice.push(mkDie(a, dieSides(s, die), s, { from: d }), mkDie(b, dieSides(s, die), s, { from: d }));
      ev.push({ k: 'split', a: a, b: b });
    } else if (id === 'fan') ev.push({ k: 'dmg', n: pierceFoe(f, D.FAN_HIT) });   // v1.39.0 Ember Fan: through block and guard
    else if (id === 'torch') { var tb2 = D.TORCH_BURN + T(s, 'torch') + (has(s, 'lantern') ? 1 : 0); f.burn += tb2; f.torchB = (f.torchB || 0) + tb2; ev.push({ k: 'burn', n: tb2, total: f.burn }); }
    else if (id === 'daggers') {
      ev.push({ k: 'dmg', n: hitFoe(f, v + D.TUNE.dagger) });
      if (f.furyOk) { var df = f.fury || 0; f.fury = Math.min(D.furyMax(s), df + 1); if (f.fury > df) ev.push({ k: 'furyup', n: f.fury - df, total: D.furyDmg(s) }); }
    }
    else if (id === 'hammer') ev.push({ k: 'dmg', n: hitFoe(f, v + 3) });
    else if (id === 'spear' || id === 'bow') ev.push({ k: 'dmg', n: hitFoe(f, v + 2 + cd.add) });
    else if (id === 'herbs') ev.push({ k: 'heal', n: heal(s, Math.max(0, D.herbsHeal(cd, v, f.uses[c]) + T(s, 'herb') - cutAny(f))) });   // v1.32.0 Herbal (Mage tree)
    else if (id === 'shake') {   // v1.95.0 Shake Off
      var sh = (f.weak || 0) + (f.clumsy || 0) + (f.freeze || 0) + (f.mute || 0) + (f.frozen >= 0 ? 1 : 0);
      f.weak = 0; f.clumsy = 0; f.freeze = 0; f.mute = 0; f.frozen = -1;
      ev.push({ k: 'slate', n: sh });
      ev.push({ k: 'heal', n: heal(s, Math.max(0, D.FREE.heal + cd.add - cutAny(f))) });
    } else if (id === 'slip') {   // v1.95.0 Slip Free
      var sb = addBlock(s, f, D.FREE.blk + cd.add);
      ev.push(f.aura != null ? { k: 'aura', n: sb, total: f.aura } : { k: 'block', n: sb, total: f.pBlock });
      var fr = freeDie(s, f);
      if (fr) ev.push({ k: 'freed', how: fr });
      else {
        f.rr++;
        var ss = dieSides(s, die), su = mix(s.seed, 7, s.floor, s.at, f.turn, 80 + f.rr, f.rr);
        f.dice.push(mkDie(f.fixed ? ((v % 6) + 1) : restless(s, su, ss, v, 1 + Math.floor(su / 4294967296 * ss), 1), ss, s, { from: d }));
        ev.push({ k: 'reroll', n: f.dice[f.dice.length - 1].v });
      }
    }
    else if (id === 'coin') {
      f.rr++;
      var cs = dieSides(s, die), cu = mix(s.seed, 7, s.floor, s.at, f.turn, 50 + f.rr, f.rr);   // = D.roll; v1.59.0 Restless Die
      f.dice.push(mkDie(f.fixed ? ((v % 6) + 1) : restless(s, cu, cs, v, 1 + Math.floor(cu / 4294967296 * cs), 1), cs, s, { from: d }));
      ev.push({ k: 'reroll', n: f.dice[f.dice.length - 1].v });
    } else if (id === 'stone') {
      f.dice.push(mkDie(Math.min(6, v + 2 + cd.add), dieSides(s, die), s, { from: d }));
      ev.push({ k: 'grow', n: f.dice[f.dice.length - 1].v });
    } else if (id === 'net') { f.stun = true; ev.push({ k: 'stun' }); }
    else if (id === 'bomb') ev.push({ k: 'dmg', n: hitFoe(f, 15) });
    else if (id === 'fang') { ev.push({ k: 'dmg', n: hitFoe(f, v) }); ev.push({ k: 'heal', n: heal(s, 1 + cd.add) }); }
    else if (id === 'quick') { var q1 = hitFoe(f, v + D.TUNE.quick), q2 = hitFoe(f, v + D.TUNE.quick); ev.push({ k: 'dmg', n: q1 + q2, hits: 2, parts: [q1, q2] }); }
    else if (id === 'cloak') { var ck = addBlock(s, f, v + D.TUNE.cloak); ev.push({ k: 'block', n: ck, total: f.pBlock }); weakFoe(f, 1, ev); }
    else if (id === 'firearrow') { ev.push({ k: 'dmg', n: hitFoe(f, Math.ceil(v / 2) + D.TUNE.fire) }); arrowBurn(f, 2 + cd.add, ev); }
    else if (id === 'mark') { f.markX = true; ev.push({ k: 'mark', x: true }); }
    else if (id === 'split') {
      f.dice.push(mkDie(v, dieSides(s, die), s, { from: d }), mkDie(Math.min(6, v + cd.add), dieSides(s, die), s, { from: d }));
      ev.push({ k: 'copy', a: v, b: Math.min(6, v + cd.add) });
    }
    else if (id === 'sling') { ev.push({ k: 'dmg', n: hitFoe(f, D.TUNE.sling + cd.add) }); f.sling = true; ev.push({ k: 'sling' }); }
    else if (id === 'volley') {
      // The 1st die hits for itself; a 2nd die of the same number hits for itself +2 (+: +3).
      f.vol = f.vol || {};
      if (f.vol[c] == null) { f.vol[c] = v; ev.push({ k: 'dmg', n: hitFoe(f, v), vol: 1 }); }
      else { f.vol[c] = -1; ev.push({ k: 'dmg', n: hitFoe(f, v + D.TUNE.volley + cd.add), vol: 2 }); }
    }
    else if (id === 'smoke') { f.dodge = true; ev.push({ k: 'smoke' }); }
    else if (id === 'quiver') { f.aimV2 = Math.min(6, v + cd.add); ev.push({ k: 'keep', n: f.aimV2 }); }
    else if (id === 'magic') {
      var ar = D.MAGIC[D.magicRow(v)], an = (ar.dmg == null ? Math.ceil(v / 2) + (ar.plus || 0) : ar.dmg) + cd.add;
      ev.push({ k: 'arrow', name: ar.name });
      if (ar.lo === 1) ev.push({ k: 'dmg', n: pierceFoe(f, an), pierce: true });
      else ev.push({ k: 'dmg', n: hitFoe(f, an) });
      if (ar.burn) arrowBurn(f, ar.burn, ev);
      if (ar.corrode) { var cw = f.corrode || 0; f.corrode = Math.min(corCap(f), cw + ar.corrode); ev.push({ k: 'corrode', n: f.corrode - cw, total: f.corrode }); }
    }
    // ---- v1.33.0 two-dice cards (duoA: the 1st die, v: the 2nd; tot2: their total + Twin Bond) ----
    else if (id === 'blow2') ev.push({ k: 'dmg', n: hitFoe(f, tot2 + 1 + cd.add) });
    else if (id === 'luck2') { ev.push({ k: 'block', n: addBlock(s, f, tot2 + cd.add), total: f.pBlock }); if (D.DUO.luckHeal + cd.add > 0) ev.push({ k: 'heal', n: heal(s, D.DUO.luckHeal + cd.add) }); }
    else if (id === 'eight') ev.push({ k: 'dmg', n: hitFoe(f, D.DUO.eight + bond) });
    else if (id === 'stair') { var st1 = hitFoe(f, Math.max(duoA, v) + 1 + cd.add + bond), st2 = hitFoe(f, Math.max(duoA, v) + 1 + cd.add); ev.push({ k: 'dmg', n: st1 + st2, hits: 2 }); }
    else if (id === 'ladder') ev.push({ k: 'dmg', n: pierceFoe(f, tot2 + 2 + cd.add), pierce: true });
    else if (id === 'higharrow') { var ha = hitFoe(f, D.DUO.high + bond), hb = hitFoe(f, D.DUO.high), hc = hitFoe(f, D.DUO.high); ev.push({ k: 'dmg', n: ha + hb + hc, hits: 3 }); }
    else if (id === 'sigil') {
      var sg = (duoA + v) * 2 + bond;
      if (f.mana != null) ev.push({ k: 'mana', n: addMana(f, sg), got: sg, total: f.mana });
      else ev.push({ k: 'block', n: addBlock(s, f, sg), total: f.pBlock });
      if (f.aura != null) ev.push({ k: 'aura', n: addAura(s, f, 2 + cd.add), total: f.aura });
    }
    else if (id === 'lowwall') { ev.push({ k: 'block', n: addBlock(s, f, D.DUO.lowwall + bond), total: f.pBlock }); thornsEv(f, 2, ev); }
    // ---- v1.33.0 split cards: odd / even, or a 4 / 1-3 ----
    else if (id === 'forkaxe') { if (odd) ev.push({ k: 'dmg', n: hitFoe(f, v + 2 + cd.add) }); else ev.push({ k: 'block', n: addBlock(s, f, v + 2 + cd.add), total: f.pBlock }); }
    // v1.71.0 Fire Sword burn cards (D.FTUNE): + adds 1 burn (Coal Spill), 1 damage (Flare Cut), 1 block (Hot Guard).
    else if (id === 'coalspill') { arrowBurn(f, D.FTUNE.coal + cd.add, ev); ev.push({ k: 'dmg', n: hitFoe(f, D.FTUNE.coalHit) }); }
    else if (id === 'flarecut') { ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add) }); if (f.hp > 0) arrowBurn(f, D.FTUNE.flare, ev); }
    else if (id === 'hotguard') { arrowBurn(f, D.FTUNE.gburn, ev); ev.push({ k: 'block', n: addBlock(s, f, v + D.FTUNE.gblk + cd.add), total: f.pBlock }); }
    else if (id === 'horn') {
      if (v === 4) { if (f.furyOk) { var hf = f.fury || 0; f.fury = Math.min(D.furyMax(s), hf + 2 + cd.add); ev.push({ k: 'furyup', n: f.fury - hf, total: D.furyDmg(s) }); } }
      else ev.push({ k: 'block', n: addBlock(s, f, 3 + cd.add), total: f.pBlock });
    }
    else if (id === 'forked') {
      if (odd) ev.push({ k: 'dmg', n: pierceFoe(f, v + 3 + cd.add), pierce: true });
      else { ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add) }); weakFoe(f, 1, ev); }
    }
    else if (id === 'moon') {
      // v1.36.0: the Mage's one die hit; Shock +1 feeds Arc this turn.
      ev.push({ k: 'dmg', n: hitFoe(f, v + D.TUNE.moon + cd.add) });
      if (f.mana != null) { f.shock = (f.shock || 0) + 1; ev.push({ k: 'shock', n: f.shock }); }
    }
    else if (id === 'spikebash') { if (v === 4) ev.push({ k: 'dmg', n: hitFoe(f, 4 + cd.add + (f.thorns || 0)) }); else thornsEv(f, v + 1 + cd.add, ev); }
    else if (id === 'fieldkit') { if (odd) ev.push({ k: 'heal', n: heal(s, Math.max(0, Math.ceil(v / 2) + cd.add - cutAny(f))) }); else ev.push({ k: 'block', n: addBlock(s, f, v + 1 + cd.add), total: f.pBlock }); }
    else if (id === 'thorns') { var tb = addBlock(s, f, v); ev.push({ k: 'block', n: tb, total: f.pBlock }); ev.push({ k: 'dmg', n: hitFoe(f, v) }); }
    // ---- Guardian (v1.28.0) ----
    else if (id === 'tower') { var tw = addBlock(s, f, Math.max(1, v + (arms(s) ? D.ARMS_KEEP.tower : D.GTUNE.tower) + cd.add) + wb); ev.push({ k: 'block', n: tw, total: f.pBlock }); if (D.GTUNE.towerThorns && (arms(s) || v >= D.GTUNE.towerThornsAt)) thornsEv(f, D.GTUNE.towerThorns, ev); }   // v1.132.0 towerThornsAt: Thorns from a die this high or more   // v1.132.0 towerThornsAt: Thorns from a die this high or more
    else if (id === 'hide') {   // v1.36.0: odd, block it +1, Grudge +1
      ev.push({ k: 'block', n: addBlock(s, f, v + D.GTUNE.hide + cd.add), total: f.pBlock });
      if (f.grudge != null && !(f.mute > 0)) { var hg = addGrudge(s, f, 1); ev.push({ k: 'grudge', n: hg, total: f.grudge }); }
    }
    else if (id === 'spiked' || id === 'bramble') {
      // v1.30.1 Spiked Shield: block spikedBlock, Thorns the die + spiked (+ cd.add).
      // v1.56.0 Set Shield: a die of `brace` or less blocks braceBlk instead (no Thorns).
      var brc = id === 'spiked' && wo && W(s, 'brace') && v <= W(s, 'brace');
      // v1.132.0 (user: try): only the first Spiked Shield die a turn that gives Thorns gives them (its tree's Thorns too);
      // later ones give only their block. The Armsmaster's Spiked form keeps the old rule (D.ARMS_KEEP.spikedEvery).
      var spkLate = id === 'spiked' && !brc && D.SPIKED_ONCE && !(arms(s) && D.ARMS_KEEP.spikedEvery) && f.spkT === f.turn;
      f.spkLate = spkLate;
      ev.push({ k: 'block', n: addBlock(s, f, (brc ? W(s, 'braceBlk') : id === 'spiked' ? (arms(s) ? D.ARMS_KEEP.spikedBlock : spkLate ? D.GTUNE.spikedLate : D.GTUNE.spikedBlock) : v) + wb), total: f.pBlock });   // v1.137.0: a later Spiked die a turn blocks 1
      if (!brc && !spkLate) {
        if (id === 'spiked') f.spkT = f.turn;
        var tn = (id === 'spiked' ? v : 0) + (id === 'spiked' && arms(s) ? D.ARMS_KEEP.spiked : D.GTUNE[id]) + cd.add, t0 = f.thorns || 0;
        thornsEv(f, tn, ev);
        // v1.56.0 Thorn Store: Thorns past the cap become block (++: and Grudge).
        var tov = tn - ((f.thorns || 0) - t0);
        if (id === 'spiked' && wo && W(s, 'tstore') && tov > 0) {
          var tsb = Math.ceil(tov / 2); ev.push({ k: 'block', n: addBlock(s, f, tsb), total: f.pBlock, store: true });
          if (W(s, 'tstoreG') && f.grudge != null && !(f.mute > 0)) { var tg = addGrudge(s, f, tsb); if (tg) ev.push({ k: 'grudge', n: tg, total: f.grudge }); }
        }
      }
    }
    else if (id === 'taunt') {
      f.taunt = true; ev.push({ k: 'taunt' });
      thornsEv(f, D.GTUNE.taunt + cd.add, ev);
    }
    else if (id === 'mace') {
      // v1.32.0 tree: Keep Some (half stays), Heavy Head (1 more a 2 Grudge), Stun Blow (12+: foe Weak 2).
      var gm = grudgeUse(f), gk = W(s, 'keepHalf') ? Math.floor(gm / 2) : 0, mh = v + cd.add + gm + wa + (W(s, 'gX') ? Math.floor(gm / 2) : 0) + Math.floor(gm * ((arms(s) ? D.ARMS_KEEP.maceX : D.GTUNE.maceX) || 0));
      if (gm) { f.grudge = gk; ev.push({ k: 'grudge', n: gk - gm, total: gk }); }
      ev.push({ k: 'dmg', n: hitFoe(f, mh), grudge: gm });
      wolfDeal = mh;
      if (wo && W(s, 'weak12') && mh >= 10) weakFoe(f, W(s, 'weak12'), ev);
      // v1.56.0 Spite Mend (heal 1 a gheal Grudge spent), Grudge Guard (block 1 a gblk Grudge spent).
      if (wo && gm && W(s, 'gheal') && Math.floor(gm / W(s, 'gheal'))) ev.push({ k: 'heal', n: heal(s, Math.floor(gm / W(s, 'gheal'))) });
      if (wo && gm && W(s, 'gblk') && f.hp > 0) ev.push({ k: 'block', n: addBlock(s, f, Math.floor(gm / W(s, 'gblk'))), total: f.pBlock });
    }
    else if (id === 'bash') {
      // v1.28.0 tuning: half the block (round up) is used up by the shove (keeping it all won 85-91%).
      // v1.32.0 tree: Stack Up (block more), Firm Grip (a third used up), Hard Shove (wa).
      ev.push({ k: 'block', n: addBlock(s, f, v + (wo ? W(s, 'blk') : 0)), total: f.pBlock });
      var sb2 = f.pBlock, spd = D.GTUNE.shoveSpend - W(s, 'spend');   // Firm Grip: a smaller share used up
      if (spd) { f.pBlock = Math.floor(sb2 * (1 - spd)); ev.push({ k: 'block', n: f.pBlock - sb2, total: f.pBlock }); }
      var sv = sb2 + cd.add + wa + (sb2 >= 6 ? W(s, 'shove6') : 0) + (wo ? f.stack || 0 : 0);   // Hard Shove: a shove of 6+ deals more; v1.56.0 Shove Stack
      ev.push({ k: 'dmg', n: hitFoe(f, sv), bash: sb2 });
      // v1.56.0 Spike Shove: the block used up gives Thorns (1 a shoveT); Shove Stack: later shoves this fight deal more.
      if (wo && W(s, 'shoveT') && f.thorns != null && sb2 - f.pBlock >= W(s, 'shoveT')) thornsEv(f, Math.floor((sb2 - f.pBlock) / W(s, 'shoveT')), ev);
      if (wo && W(s, 'stack')) { var sk0 = f.stack || 0; f.stack = Math.min(D.STACK_MAX[upLv(s.gear[c])], sk0 + W(s, 'stack')); if (f.stack > sk0) ev.push({ k: 'stack', n: f.stack }); }
      wolfDeal = sv;
    }
    else if (id === 'hold') { f.hold = true; ev.push({ k: 'block', n: addBlock(s, f, D.GTUNE.hold), total: f.pBlock }); ev.push({ k: 'hold' }); }
    else if (id === 'spite') { var gh = Math.floor(grudgeUse(f) / D.GTUNE.even); ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add + gh), grudge: gh }); }
    else if (id === 'retaliate' || id === 'sstrike') {
      var gr = grudgeUse(f);
      if (gr) { f.grudge = 0; ev.push({ k: 'grudge', n: -gr, total: 0 }); }
      ev.push({ k: 'dmg', n: hitFoe(f, D.GTUNE[id === 'sstrike' ? 'sstrike' : 'hitback'] * gr), grudge: gr });
    }
    else if (id === 'unbreak') { f.unb = true; ev.push({ k: 'unbreak' }); }
    // ---- v1.58.0 Druid ----
    else if (cd.grove) {
      var gv = v;
      if (!f.ripeUsed && (D.wmod(s, 'ripe') || (W(s, 'firstX2') && !f.gdAll))) { gv = v * 2; f.ripeUsed = true; ev.push({ k: 'ripe', n: gv }); }   // Ripe Grove, Early Owl
      f.gdice = (f.gdice || 0) + 1; f.gdAll = (f.gdAll || 0) + 1;
      if (T(s, 'bud') && f.budT !== f.turn) { f.budT = f.turn; ev.push({ k: 'block', n: addBlock(s, f, Math.min(v, T(s, 'bud'))), total: f.pBlock, why: 'bud' }); }   // First Bud
      if (W(s, 'emberG')) arrowBurn(f, W(s, 'emberG'), ev);   // Ember Grove
      if (rst) { f.grove += gv; ev.push({ k: 'grove', n: gv, total: f.grove, need: D.groveNeed(s), rest: true }); }   // Den / Sky Grove: pips wait for it to open
      else addGrove(s, f, gv, ev);
    }
    else if (id === 'claw') ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add) });
    else if (id === 'twig') ev.push({ k: 'block', n: addBlock(s, f, v + T(s, 'twig')), total: f.pBlock });
    else if (id === 'seed') addGrove(s, f, D.SEED_ADD, ev);
    else if (id === 'roottap') { ev.push({ k: 'dmg', n: hitFoe(f, v + 1 + cd.add) }); if (D.groveOpen(f)) addGrove(s, f, v, ev); }
    else if (id === 'stagram') ev.push({ k: 'dmg', n: hitFoe(f, v + 2 + cd.add + (rst ? 2 : 0)) });
    else if (id === 'fernwrap') ev.push({ k: 'block', n: addBlock(s, f, v + 1 + cd.add + (rst ? 2 : 0)), total: f.pBlock });
    else if (id === 'denrest') { ev.push({ k: 'block', n: addBlock(s, f, v + 2 + cd.add), total: f.pBlock }); if (rst) { f.restTo--; ev.push({ k: 'groverest', left: D.restLeft(f) }); if (!D.resting(f)) groveOpened(s, f, ev); } }
    else if (id === 'seedpod') addGrove(s, f, duoA + v + 1 + cd.add, ev);
    else if (id === 'nettle') { ev.push({ k: 'dmg', n: hitFoe(f, v + cd.add) }); arrowBurn(f, rst ? 2 : 1, ev); }
    else if (id === 'greenmend') { f.grove -= D.MEND_PIPS; ev.push({ k: 'grove', n: -D.MEND_PIPS, total: f.grove, need: D.groveNeed(s) }); ev.push({ k: 'heal', n: heal(s, 3 + cd.add) }); }
    else if (id === 'thistle') weakFoe(f, 2 + cd.add, ev);
    // A card from a save before v1.77.0, held through its fight (D.beltFix): the item's effect.
    else if (CARDS[id].item) { var bf = f.bu; f.bu = {}; var sv = s.belt; s.belt = [{ id: id, up: !!cd.up }]; var ir = D.useItem(s, id); s.belt = sv; f.bu = bf; if (ir.ok) ev.push.apply(ev, ir.ev); }
    else if (id === 'hoofstorm') ev.push({ k: 'dmg', n: hitFoe(f, duoA + v + 2 + cd.add) });
    else if (id === 'shapestrike') { if (D.groveOpen(f)) addGrove(s, f, v + cd.add, ev); else ev.push({ k: 'dmg', n: hitFoe(f, v + 2 + cd.add) }); }
    else if (id === 'burlguard') { ev.push({ k: 'block', n: addBlock(s, f, v + 1 + cd.add), total: f.pBlock }); if (rst) f.burl = true; }
    // ---- Archer Weak cards (v1.37.0, issue #7) ----
    else if (id === 'snag') { ev.push({ k: 'dmg', n: hitFoe(f, v + D.TUNE.snagAdd) }); weakFoe(f, D.TUNE.snag + cd.add, ev); }
    else if (id === 'prey') ev.push({ k: 'dmg', n: hitFoe(f, v + D.TUNE.preyAdd + (f.fweak > 0 ? D.TUNE.prey : 0)) });
    else if (id === 'wear') { ev.push({ k: 'dmg', n: hitFoe(f, v + (f.fweak || 0) * D.TUNE.wear + cd.add) }); var wk0 = f.fweak || 0; f.fweak = Math.max(0, wk0 - D.TUNE.wearCut); ev.push({ k: 'trap', n: f.fweak, add: f.fweak - wk0 }); }
    else if (id === 'burr') { ev.push({ k: 'dmg', n: hitFoe(f, v + D.TUNE.burrAdd) }); weakFoe(f, 1, ev); f.pin = 1; ev.push({ k: 'pin' }); }
    if (wo) wtAfter(s, f, c, id, v, ev);
    if (nt) notchAfter(s, f, c, nt, ev, die, d, v0);   // v1.62.0
    // v1.58.0 Druid boost, after the card: the Wyvern's burn (attacks) and miss (blocks); then the boost is used.
    if (f.bst) {
      if (f.bst.burn && cd.types.indexOf('atk') >= 0 && f.hp > 0) arrowBurn(f, f.bst.burn, ev);
      if (f.bst.miss && cd.types.indexOf('def') >= 0) { if (f.bst.miss >= 1) f.evade = true; else f.halfE = true; ev.push({ k: 'evade', beast: true, half: f.bst.miss < 1 }); }
      f.bst = null;
    }
    if (cd.types.indexOf('atk') >= 0) mastery(s, f, ev, ev0, true);
    // v1.32.0 Wolf Tooth: the Fire Sword's burn + hits, the Grudge Mace and the Shove Shield count as a deal too.
    if (wolfDeal >= 6 && wolfOk(s)) ev.push({ k: 'heal', n: heal(s, 1) });
    // An attack card with no hit of its own (the Fire Sword): the Fury lands as a hit.
    if (f.furyOn) ev.push({ k: 'dmg', n: hitFoe(f, 0) });
    f.cutA = f.cutB = f.cutD = 0; f.bcut = 0; f.lens = 0; f.gx = false;
    // v1.31.0 Spiked: a 6 on an attack card costs you 1.
    if (v === 6 && tr(f, 'spiked') && cd.types.indexOf('atk') >= 0) traitHurt(s, 1, 'spiked', ev);
    afterHits(s, f, ev);
    if (f.hp <= 0) winFight(s, ev);
    return { ok: true, ev: ev };
  };
  // ---- v1.33.0: existing cards turned into split cards (SPLIT-REVIEW.md top 10). The die picks the line (D.splitLine). ----
  // Numbers: D.SPLIT (tools/dice-sim.js tunes them). A card with no lines plays the old way (the bot's old-card check).
  D.SPLIT_OLD = ['hammer', 'spear', 'bow', 'trap', 'focus', 'taunt', 'hold', 'spite', 'bramble'];   // v1.36.0: Mark is one line again
})(typeof window !== 'undefined' ? window : globalThis);
