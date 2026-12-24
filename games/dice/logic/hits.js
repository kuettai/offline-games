// Pip Climb rules, part 10: hits, block, aura, mana, chill and the Druid's grove. Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var FOES = priv.FOES, P = priv.P, T = priv.T, W = priv.W, cardOf = priv.cardOf, dmgFoe = priv.dmgFoe,
      fdN = priv.fdN, foeTake = priv.foeTake, has = priv.has, heal = priv.heal, isBeast = priv.isBeast,
      mkDie = priv.mkDie, ouch = priv.ouch, rollFor = priv.rollFor, sigDone = priv.sigDone, thornsEv = priv.thornsEv,
      tr = priv.tr, upLv = priv.upLv;
  function lost() { return priv.lost.apply(this, arguments); }   // in a later part
  function weakFoe() { return priv.weakFoe.apply(this, arguments); }   // in a later part
  // One hit from your card: Weak takes 1 off each hit, Corrode adds its stacks. Returns the damage past the foe's guard.
  // v1.28.0 Heavy Plate (f.plate): 1 less a hit too.
  // v1.31.0 traits: Dull (cutA: a die showing 1, the first hit, block, mana or heal it makes) and Odd or Even (cutD:
  // an even die on an even turn deals 1 less; cutB: an odd die on an odd turn blocks 1 less). Set by D.place, used once.
  // v1.33.0 pacts: Glass Heart (f.glass: every hit +1), Twin Bond (f.bcut: a one-die attack card 1 less, set by D.place).
  function hitSize(f, n) { return Math.max(0, n - D.weakCut(f.weak) - (f.fd && fdN(f, 'weight') ? D.FDT.weight : 0) - (f.plate || 0) - (f.cutA || 0) - (f.cutD || 0) - (f.bcut || 0) + (f.glass || 0)) + (f.corrode || 0) + (f.lens && f.fweak > 0 ? f.lens : 0) + (f.immAtk && f.immTo >= f.turn ? f.immAtk : 0); }   // v1.37.0 + Scout's Lens; v1.58.0 Run Down++
  function cutAny(f) { var c = f.cutA || 0; f.cutA = 0; return c; }
  // Rage (a boss trait): a hit of D.RAGE_AT or more makes its hits 1 harder (f.raged: for the event).
  function dealt(f, n) { f.cutA = 0; f.cutD = 0; if (n >= D.RAGE_AT && tr(f, 'rage')) { f.rage++; f.raged = (f.raged || 0) + 1; } return n; }
  // Mark (v1.23.0): the next hit deals more, then the mark is gone.
  // v1.33.0 Mark (even): f.mark2, its bonus on each of the next k hits.
  function markOf(f) { var m = f.mark || 0; f.mark = 0; if (f.mark2 && f.mark2.k > 0) { m += f.mark2.n; if (--f.mark2.k <= 0) f.mark2 = null; } return m; }
  // Fury (v1.25.0, Warrior rules 2): set by D.place on an attack card, added to its first hit only.
  function furyOf(f) { var u = f.furyOn || 0; f.furyOn = 0; return u; }
  // v1.58.0 Druid boost on the card being used (f.bst, set by D.place): atk on its first hit; x2: each of its hits twice.
  // v1.62.0 Glass Bite (f.gx, a notch): each hit of this use deals double, through the foe's guard (as a Crossbow bolt).
  function boostHit(f, n) { var b = f.bst; if (b && b.atk) { n += b.atk; b.atk = 0; } return n; }
  // v1.87.0 Volley (the Archer's signature box, f.pv): each hit after your first in a turn deals f.pv more.
  function volleyOf(f) { if (!f.pv) return 0; if (f.vt !== f.turn) { f.vt = f.turn; f.vn = 0; } return f.vn++ ? f.pv : 0; }
  // v1.93.0 bosses-3. Shrug: only the first f.shrugN hits a turn land (each hit of a multi-hit counts); a later hit does
  // nothing, its block stays (f.shrOff: hits shrugged this fight, for the page). Slick Hide: its first f.slick hits a fight
  // hurt it 1 at most, after its block.
  function shrugged(f) {
    if (!tr(f, 'shrug')) return false;
    if ((f.shrN || 0) >= f.shrugN) { f.shrOff = (f.shrOff || 0) + 1; f.shrT = f.turn; return true; }
    f.shrN = (f.shrN || 0) + 1; return false;
  }
  function slickOn(f) { if (!(f.slick > 0) || !tr(f, 'slick')) return false; f.slick--; return true; }
  function hitDmg(f, n) {
    if (!slickOn(f)) return dmgFoe(f, n);
    var b = Math.min(f.block, n); f.block -= b;
    var p = Math.min(1, n - b, f.hp); foeTake(f, p); f.slid = true; return p;
  }
  function hitFoe(f, n) {
    // v1.94.0 the Armsmaster (f.uhn: hits this turn): the fight's first hit (Opening Act), the 2nd hit a turn (Encore Hit),
    // every hit (Sharp Hands), the form's Temper and Finale (f.utmp). A misfire (f.umis) stays 1.
    n = armsHit(f, n);
    if (f.gx) return pierceRaw(f, n);
    if (shrugged(f)) { furyOf(f); return 0; }
    n = boostHit(f, n);
    var d = dealt(f, hitDmg(f, markX(f, hitSize(f, n + volleyOf(f)) + markOf(f) + furyOf(f))));
    if (f.bst && f.bst.x2 && f.hp > 0 && !shrugged(f)) d += dealt(f, hitDmg(f, hitSize(f, n + volleyOf(f))));
    return d;
  }
  // A Crossbow bolt: the same hit, past the foe's guard and block (they stay).
  // v1.115.3: the Armsmaster's hit bonuses (hitFoe above), for a hit through Guard too (the Crossbow, was none).
  function armsHit(f, n) {
    if (f.umis) f.umis = 0;
    else if (f.uhn != null) { if (f.uFirst) { n += f.uFirst; f.uFirst = 0; } if (f.uhn === 1) n += f.uSec || 0; n += (f.uHit || 0) + (f.utmp || 0); f.uhn++; }
    return n;
  }
  function pierceFoe(f, n) { return pierceRaw(f, armsHit(f, n)); }
  // v1.134.0 the Armsmaster: a tempered form's own + / ++ (D.ARMS_UP; t 1 or 2). false: not one of these (Sap).
  function armsForm(s, f, c, id, v, ev, edge) {
    var t = s.gear[c].t, k, n;
    function hit(x) { ev.push({ k: 'dmg', n: hitFoe(f, x) }); }
    function blk(x) { ev.push({ k: 'block', n: addBlock(s, f, x), total: f.pBlock }); }
    if (id === 'sword') hit(v + edge + (t === 1 ? 3 : 5));
    else if (id === 'dual') { n = t === 2 && v <= 2 ? 4 : 3; var tot = 0; for (k = 0; k < n; k++) tot += hitFoe(f, v + 1 + (k ? 0 : edge)); ev.push({ k: 'dmg', n: tot, hits: n }); }
    else if (id === 'long') {
      if (v <= t) { f.thrown = f.thrown || {}; f.thrown[c] = f.turn + D.throwBack(s, c); f.dodge = true; hit(6 + 2 * t + edge); ev.push({ k: 'throw' }); }
      else { hit(v + t + edge); var lb = [5, 8, 10][t] - v; if (lb > 0) blk(lb); }
    }
    else if (id === 'fire') {
      var fw = t === 1 ? Math.ceil(v / 2) + 1 : v + 1, bn = Math.max(0, Math.min(fw, fireCap(f) + (f.torchB || 0) - f.burn)), sp = (fw - bn) * t;
      f.burn += bn; ev.push({ k: 'burn', n: bn, total: f.burn }); if (sp > 0) hit(sp);
    }
    else if (id === 'short') { hit(v + (t === 1 ? 1 : 3) + edge); weakFoe(f, 1, ev); }
    else if (id === 'longbow') { var op = Object.keys(f.ucyc[1] || {}).length === 1; hit(v + t + 1 + edge + (op ? [0, 3, 5][t] : 0)); }
    else if (id === 'cross') ev.push({ k: 'dmg', n: pierceFoe(f, 2 * v + edge), pierce: true });
    else if (id === 'acid') { hit(Math.ceil(v / 2) + (t === 2 ? 1 : 0) + edge); var cw = f.corrode || 0; f.corrode = Math.min(corCap(f), cw + t); ev.push({ k: 'corrode', n: f.corrode - cw, total: f.corrode }); }
    else if (id === 'tower') { blk(v + t); thornsEv(f, 1, ev); }
    else if (id === 'spiked') { blk(t === 1 ? 3 : 4); thornsEv(f, v + 2, ev); if (t === 2 && !f.tkeep) { f.tkeep = true; ev.push({ k: 'tkeep' }); } }
    else if (id === 'mace') hit(v + t + edge + (t === 1 ? Math.ceil((f.uhurt || 0) / 2) : (f.uhurt || 0)));
    else if (id === 'bash') { blk(v + 2 * t); hit(f.pBlock + (t === 2 ? 2 : 0)); }
    else if (id === 'ujolt') { ev.push({ k: 'dmg', n: pierceFoe(f, v + 1 + edge + (t === 1 ? 1 : 3)), pierce: true }); if (t === 2 && v === 4 && !f.ustun && f.hp > 0) { f.ustun = 1; f.stun = true; ev.push({ k: 'stun' }); } }
    else if (id === 'uward') { blk(v + 2 + t); f.hold = true; f.holdCap = 3 * t; ev.push({ k: 'hold', n: f.holdCap }); }
    else if (id === 'ucold') { if (t === 2) f.uchc = 1; ev.push({ k: 'chill', n: addChill(s, f, (v === 4 ? 2 : 1) + t), total: f.chill }); }
    else return false;
    return true;
  }
  function pierceRaw(f, n) {
    if (shrugged(f)) { furyOf(f); return 0; }
    var b0 = boostHit(f, n), m = Math.min(f.hp, markX(f, (hitSize(f, b0 + volleyOf(f)) + markOf(f) + furyOf(f)) * (f.gx ? 2 : 1)));
    if (slickOn(f)) { m = Math.min(m, 1); f.slid = true; }
    foeTake(f, m); m = dealt(f, m);
    if (f.bst && f.bst.x2 && f.hp > 0 && !shrugged(f)) { var m2 = Math.min(f.hp, hitSize(f, b0 + volleyOf(f))); if (slickOn(f)) m2 = Math.min(m2, 1); foeTake(f, m2); m += dealt(f, m2); }
    return m;
  }
  // v1.93.0: a fight's bosses-3 numbers (boss or elite) and counters.
  function b3Start(s, f) {
    var e = FOES[f.foe].boss && !f.elite ? 0 : 1;
    f.scorn = 0; f.shrN = 0;
    if (tr(f, 'scorn')) f.scornCap = D.B3.scorn[e];
    if (tr(f, 'shrug')) f.shrugN = D.B3.shrug[e];
    if (tr(f, 'fuse')) { f.fuse = 0; f.fuseN = D.B3.fuse[e]; }
    if (tr(f, 'slick')) f.slick = D.B3.slick;
    if (tr(f, 'windup')) f.wuN = 0;
  }
  // Wind-Up's Blow: its biggest hit (before rage), doubled.
  function bigHit(id) { var b = 0; FOES[id].moves.forEach(function (m) { if (m.k === 'hit') b = Math.max(b, m.n); }); return b; }
  // Scorn: a play that blocked (or gave Aura) and dealt nothing (events from ev0 on): +1 to its hits this turn, up to the cap.
  function scornOf(s, f, ev, ev0) {
    if (!tr(f, 'scorn') || f.hp <= 0) return;
    var blk = false, dmg = false;
    for (var i = ev0 || 0; i < ev.length; i++) { var k = ev[i].k; if (k === 'block' || k === 'aura') blk = true; if (k === 'dmg' || k === 'burn' || k === 'zap') dmg = true; }
    if (blk && !dmg && (f.scorn || 0) < f.scornCap) { f.scorn = (f.scorn || 0) + 1; ev.push({ k: 'trait', id: 'scorn', n: f.scorn }); }
  }
  D.scornOf = scornOf;
  D._b3Start = b3Start;   // for tests
  // Fuse: you take it (past block; it can kill), then it is 0. true: the run is lost.
  function fuseBlow(s, f, ev, keep) {
    var n = f.fuse || 0; if (!keep) f.fuse = 0;   // keep: the get-up blow leaves the fuse burning (D.B3.fuseKeep)
    if (!n || f.fixed) return false;
    var h = Math.min(n, s.hp); s.hp -= h; ouch(s, h); ev.push({ k: 'trait', id: 'fuse', n: n });
    return s.hp <= 0 && lost(s, f, ev);
  }
  // v1.36.0 Mark: the next hit deals double (f.markX), then it is gone.
  function markX(f, n) { if (!f.markX) return n; f.markX = false; return n * 2; }
  // Fire Arrow burn: lifts burn to D.FIRE_MAX at most, like the Fire Sword.
  // v1.32.0: the cap is the fight's (f.fireCap: a weapon tree), else D.FIRE_MAX.
  function fireCap(f) { return f.fireCap || D.FIRE_MAX; }
  function corCap(f) { return f.corCap || D.CORRODE_MAX; }
  function arrowBurn(f, n, ev) { var b = Math.max(0, Math.min(n, fireCap(f) + (f.torchB || 0) - f.burn)); f.burn += b; ev.push({ k: 'burn', n: b, total: f.burn }); }
  // v1.33.0 Thorn Oath (pact): every block you gain is 2 less.
  // v1.39.0 Bellows Mastery (artifact, the Ember Fan's quest): a card that adds burn (a 'burn' event since ev0: the Fire
  // Sword, even at its cap; Torch, Fire Arrow, Fireball...) deals D.MASTERY more on each of its hits; with no hit, one hit.
  function mastery(s, f, ev, ev0, atk) {
    oilBurn(f, ev, ev0, atk);
    if (!has(s, 'mastery') || f.hp <= 0) return;
    var burnt = false, h = 0;
    for (var i = ev0; i < ev.length; i++) { if (ev[i].k === 'burn') burnt = true; else if (ev[i].k === 'dmg' && !ev[i].mastery) h += ev[i].hits || 1; }
    if (burnt) ev.push({ k: 'dmg', n: dmgFoe(f, Math.max(1, h) * D.MASTERY), mastery: true });
  }
  // v1.85.0 Ember Oil (a shop item): this turn (f.oil), an attack card, or a spell or hand that hits, also burns 1.
  function oilBurn(f, ev, ev0, atk) {
    if (f.oil !== f.turn || f.hp <= 0) return;
    if (atk || ev.slice(ev0).some(function (e) { return e.k === 'dmg' && e.n > 0; })) arrowBurn(f, D.SHOP_N.oil, ev);
  }
  function gain(s, n) { return Math.max(0, n - P(s, 'blockCut')); }
  // Block from a card: Clumsy takes 1 off each use. Returns the block added.
  // v1.26.0: the Mage has no block. Block from a shared card is half as much Aura (round down).
  // v1.31.0: Thick (a trait) 1 less; Dull and Odd or Even (see hitSize).
  function addBlock(s, f, n) {
    if (f.bst && f.bst.blk) { n += f.bst.blk; f.bst.blk = 0; }   // v1.58.0 Druid boost: the card's first block
    if (f.uhn != null) n += (f.utmp || 0) + (f.uBlk && !f.ublk1 ? f.uBlk : 0), f.ublk1 = 1;   // v1.94.0 the Armsmaster: Temper / Finale, Smoke Puff (first block a turn)
    n = gain(s, Math.max(0, n - (f.clumsy > 0 ? 1 : 0) - (tr(f, 'thick') ? 1 : 0) - cutAny(f) - (f.cutB || 0) - (f.fd && fdN(f, 'ooze') ? D.FDT.ooze : 0)));
    f.cutB = 0;
    if (f.fd) { var rc = Math.min(n, fdN(f, 'rust') * D.FDT.rust - (f.rustU || 0)); if (rc > 0) { n -= rc; f.rustU = (f.rustU || 0) + rc; } }   // foe dice: Rust Flake, from all cards a turn
    if (f.aura != null) return addAura(s, f, Math.floor(n / 2));
    f.pBlock += n; return n;
  }
  // Aura (v1.26.0, the Mage): like block, but it stays between turns; 12 at most (Still Mind 18). Returns what was added.
  D.auraMax = function (s) { return (has(s, 'calm') ? D.AURA_CALM : D.AURA_MAX) + T(s, 'auraMax'); };
  function addAura(s, f, n) { var a = Math.max(0, Math.min(n, D.auraMax(s) - f.aura)); f.aura += a; return a; }
  // Thick Boots, Iron Skin: block, or as much Aura for the Mage (an artifact, not a card: not halved).
  function passiveBlock(s, f, n) { if (f.aura != null) addAura(s, f, n); else f.pBlock += gain(s, n); }
  // Mana (v1.26.0): 15 at most. Returns what was added.
  // v1.29.0: the cap is the fight's (f.manaCap, Deep Well), else D.MANA_MAX.
  D.manaMax = function (f) { return (f && f.manaCap) || D.MANA_MAX; };
  function addMana(f, n) { var a = Math.max(0, Math.min(n, D.manaMax(f) - f.mana)); f.mana += a; return a; }
  // What a die in the well gives (v1.30.0): the die; the Oak Well +1 (+: a 4 gives +2; ++: a 4 gives +3).
  // Mute: half (v1.33.0: round up, so a 1 still gives 1).
  D.wellGain = function (s, c, v) {
    var f = s.fight, n = v, g = s.gear[c], lv = g && g.id === 'oak' ? upLv(g) : -1;
    if (lv >= 0 && !g.dn) n += 1;   // v1.33.0 Oak Well-: no +1 (v1.56.0: no + / ++ rule: its paths)
    if (g && g.id === s.weapon && v <= 2) n += W(s, 'low12');   // v1.32.0 Sap Flow (Oak Well tree)
    return f && f.mute > 0 ? Math.ceil(n / 2) : n;
  };
  // v1.30.0: the run's well (its first card) and its level (-1: none), for the well's spell rules.
  // v1.33.0: a well at '-' has no side effect (-1), but the Storm Well keeps Blood Price and Jolt's cut (see D.spellCost).
  function wellLv(s, id) { var g = s.gear[0]; return g && g.id === id && !(g.dn && id !== 'storm') ? upLv(g) : -1; }
  D.wellLv = wellLv;
  // Chill on a foe: 3 at most (the Rune Well: 4).
  D.chillMax = function (s) { return D.CHILL_MAX + (wellLv(s, 'rune') >= 0 ? 1 : 0) + W(s, 'chillMax') + (s.fight && s.fight.uchc ? 1 : 0); };   // v1.134.0 Cold Hand++: 1 more this fight   // v1.32.0 Deep Cold
  function addChill(s, f, n) { var a = Math.max(0, Math.min(n, D.chillMax(s) - (f.chill || 0))); f.chill = (f.chill || 0) + a; return a; }

  // Put die d on card c. Returns { ok, msg, ev: [{ k, n }] } and may end the fight.
  // A kill from any card ends the fight here (winFight sets s.fight = null), so an event
  // carries all the page needs (block: total) and the page must not read s.fight after it.
  // ---- v1.58.0 Druid: the Grove, transforms, boosts, the Owl (round3.md) ----
  // f.grove: pips in the Grove (null: not a Druid fight); f.gdice: dice put in since it opened; f.restTo: the last turn
  // it rests (shut); f.boost[c]: uses of the beast's boost left on card c; f.owl: the Owl (rest of the fight).
  D.groveNeed = function (s) { return D.GROVE_NEED + P(s, 'grove'); };
  D.groveRest = function (s) { return Math.max(1, D.GROVE_REST - T(s, 'rest1') - W(s, 'rest1')); };
  D.groveOpen = function (f) { return !!f && f.grove != null && !f.owl && !(f.restTo >= f.turn); };
  // Turns the Grove still rests, this one included (the transform's own turn shows the full rest).
  D.restLeft = function (f) { return f && f.grove != null && !f.owl && f.restTo >= f.turn ? f.restTo - f.turn + (f.formT === f.turn ? 0 : 1) : 0; };
  D.resting = function (f) { return D.restLeft(f) > 0; };
  function beastLv(s) { var g = s.gear && s.gear[0]; return g && isBeast(g.id) && g.dn ? 0 : 1; }
  // The boost a transform puts on each attack / block card now ('-' or base, + the beast tree's numbers).
  D.boostOf = function (s) {
    var b = D.BOOST[s.weapon]; if (!b) return null;
    var o = {}, x = b[beastLv(s)], k; for (k in x) o[k] = x[k];
    if (W(s, 'bAtk')) o.atk = (o.atk || 0) + W(s, 'bAtk');
    if (W(s, 'bBlk')) o.blk = (o.blk || 0) + W(s, 'bBlk');
    if (W(s, 'owlRR')) o.rr = (o.rr || 0) + W(s, 'owlRR');
    if (W(s, 'owlDie')) o.die = (o.die || 0) + W(s, 'owlDie');
    if (W(s, 'owlPer')) o.per = (o.per || 0) + W(s, 'owlPer');
    if (W(s, 'missFull') && o.miss) o.miss = 1;   // Glide (Wyvern tree)
    if (s.weapon === 'owl' && T(s, 'boost2')) o.rr = (o.rr || 0) + 1;   // Long Shape: the Owl's 1 more free re-roll
    return o;
  };
  function boostable(cd) { return !cd.grove && (cd.types.indexOf('atk') >= 0 || cd.types.indexOf('def') >= 0); }
  D.boostable = boostable;
  // The Grove opens again (after its rest, or sooner: Den Rest, Shift Step): Rain Bowl heals.
  function groveOpened(s, f, ev) {
    if (f.openedT === f.turn) return;
    f.openedT = f.turn; f.gdice = 0;
    ev.push({ k: 'groveopen' });
    if (has(s, 'rainbowl')) ev.push({ k: 'heal', n: heal(s, D.RAIN_HEAL), why: 'rainbowl' });
    if (f.grove >= D.groveNeed(s)) transform(s, f, ev);   // Den / Sky Grove: pips put in while it rested
  }
  function addGrove(s, f, n, ev) {
    if (!D.groveOpen(f) || n <= 0) return;
    f.grove += n;
    ev.push({ k: 'grove', n: n, total: f.grove, need: D.groveNeed(s) });
    if (f.grove >= D.groveNeed(s)) transform(s, f, ev);
  }
  D.addGrove = addGrove;
  // v1.75.0 (UI): what makes a Grove die count double once a fight: 'ripe' (Ripe Grove), 'first' (Early Owl, Lunge), or ''.
  D.groveX2 = function (s) { return D.wmod(s, 'ripe') ? 'ripe' : W(s, 'firstX2') ? 'first' : ''; };
  function transform(s, f, ev) {
    var over = f.grove - D.groveNeed(s), gd = f.gdice || 0, owl = s.weapon === 'owl', u = 1 + T(s, 'boost2'), nb = 0;
    f.grove = 0; f.gdice = 0; f.forms = (f.forms || 0) + 1;
    if (s.ach) s.ach.forms = Math.max(s.ach.forms || 0, f.forms);   // transforms in one fight
    if (f.forms >= D.SIG_TASK.forms && s.cls === 'druid') sigDone(s, 'p-lean');   // v1.87.0 the Lean Spells task
    if (owl) {
      f.owl = true;
      // v1.65.0 (user): the cards used this turn are fresh again, and every harmful status on you is gone
      // (Weak, Clumsy, Frozen, Mute, the Witch's Hex). New ones can still land later.
      f.uses = {}; f.weak = 0; f.clumsy = 0; f.freeze = 0; f.frozen = -1; f.mute = 0; f.hex = 0;
      if (W(s, 'owlDice')) for (var q = 0; q < W(s, 'owlDice'); q++) f.dice.push(mkDie(rollFor(s, f.turn, 60 + q, 0), D.sides(s), s));   // Quick Owl
    } else {
      f.restTo = f.turn + D.groveRest(s); f.formT = f.turn;
      s.gear.forEach(function (g, c) { if (boostable(cardOf(g, s)) && !(f.boost[c] > 0)) { f.boost[c] = u; nb++; } });
    }
    ev.push({ k: 'transform', beast: s.weapon, n: f.forms, boosts: nb, owl: owl });
    // on-transform effects: the path (W, + the beast tree), the class tree, the pact
    var od = W(s, 'otDie');
    if (od && gd) ev.push({ k: 'block', n: addBlock(s, f, Math.min(D.OT_DIE_MAX * od, gd * od)), total: f.pBlock, why: 'otdie' });
    if (T(s, 'brim') && over > 0) ev.push({ k: 'block', n: addBlock(s, f, over), total: f.pBlock, why: 'brim' });
    if (W(s, 'otBlk')) ev.push({ k: 'block', n: addBlock(s, f, W(s, 'otBlk')), total: f.pBlock, why: 'otblk' });
    if (W(s, 'otCor')) { var cw = f.corrode || 0; f.corrode = Math.min(corCap(f), cw + W(s, 'otCor')); ev.push({ k: 'corrode', n: f.corrode - cw, total: f.corrode }); }
    if (W(s, 'otWeak')) weakFoe(f, W(s, 'otWeak'), ev);
    if (W(s, 'otBurn')) arrowBurn(f, W(s, 'otBurn'), ev);
    if (W(s, 'otImm') || W(s, 'otImmAtk') || W(s, 'otCoal')) { f.immTo = owl || W(s, 'otImm') >= 2 ? 999 : f.restTo; f.immAtk = W(s, 'otImmAtk'); f.noFreeze = !!W(s, 'otCoal'); ev.push({ k: 'immune', until: f.immTo }); }
    if (P(s, 'formHeal')) ev.push({ k: 'heal', n: heal(s, P(s, 'formHeal')), why: 'feral' });
    if (W(s, 'otHeal')) ev.push({ k: 'heal', n: heal(s, W(s, 'otHeal')), why: 'beast' });
  }
  D.transform = transform;
  function druidFight(s, f) {
    f.grove = has(s, 'acorn') ? Math.min(D.ACORN_KEEP, s.acorn || 0) : 0;
    f.gdice = 0; f.boost = {}; f.restTo = 0; f.forms = 0; f.owl = false; f.immTo = 0; f.seedN = 0;
  }

  priv.addAura = addAura; priv.addBlock = addBlock; priv.addChill = addChill; priv.addGrove = addGrove;
  priv.addMana = addMana; priv.armsForm = armsForm; priv.arrowBurn = arrowBurn; priv.b3Start = b3Start;
  priv.bigHit = bigHit; priv.boostable = boostable; priv.corCap = corCap; priv.cutAny = cutAny;
  priv.druidFight = druidFight; priv.fireCap = fireCap; priv.fuseBlow = fuseBlow; priv.gain = gain;
  priv.groveOpened = groveOpened; priv.hitFoe = hitFoe; priv.hitSize = hitSize; priv.mastery = mastery;
  priv.oilBurn = oilBurn; priv.passiveBlock = passiveBlock; priv.pierceFoe = pierceFoe; priv.scornOf = scornOf;
  priv.wellLv = wellLv;
})(typeof window !== 'undefined' ? window : globalThis);
