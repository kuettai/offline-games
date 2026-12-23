// Pip Climb balance: a simple greedy bot plays many seeds (not shipped).
// Run: node tools/dice-sim.js [runs] [level(s) 0,1,3] [weapon letter S/D/L/F, AS/AL/AX/AA for the Archer's bows, MO/MF/MR/MS for the Mage's wells; add N for rules 3: SN] [tree: full | fullx] [threats: all]   (tests/logic-dice.test.js uses bot() and sim())
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');

// The bot's look-ahead copies: a plain deep copy (the state is JSON data; strings are shared, never changed in place).
// v1.32.0: a hand copy, about 4x faster than a JSON round trip (the sims are long); undefined keys stay out, as in JSON.
function deep(o) {
  if (o === null || typeof o !== 'object') return o;
  if (Array.isArray(o)) { const a = new Array(o.length); for (let i = 0; i < o.length; i++) { const v = o[i]; a[i] = v === undefined ? null : deep(v); } return a; }
  const c = {};
  for (const k in o) { const v = o[k]; if (v !== undefined && typeof v !== 'function') c[k] = deep(v); }
  return c;
}
const clone = deep;

// Burn still to come, worth at most 0.9 of the foe's health (v1.32.0): with burn 5+ (a weapon tree's cap 15) the old
// burn x min(3, health / 5) fell faster than the health, so the bot stopped hitting a burning foe. Same number up to burn 4.
// Corrode (archer below) has the same cap, for Corrode 6+.
// v1.92.0 foe Weak: what foe Weak N still takes off its hits: N moves, each hit D.FOE_WEAK % less (D.foeWeakCut of the
// foe's mean hit, its hits +rage now). Was the bands (N/2 round up a hit).
function weakV(n, f) {
  if (n <= 0) return 0;
  const mv = D.FOES[f.foe].moves.filter((m) => m.k === 'hit');
  const per = mv.length ? mv.reduce((a, m) => a + D.foeWeakCut((m.n || 0) + (f.rage || 0) + (f.add || 0)), 0) / mv.length : 1;
  return Math.min(n, D.WEAK_MAX) * per;
}
function burnV(f) { return Math.min(f.burn * Math.min(3, f.hp / 5), f.hp * 0.9); }
// Foe dice (curse and summon dice): what the ones on you will cost over the turns the fight has left (about one turn
// for each 10 foe health, 1 to 4), each a little less when chipped down. The bot clears one when that beats a card.
const FDC = { ves: 0.9, frost: 1, rust: 1.4, web: 2.6, ooze: 0.9, weight: 1.6, splint: 2, hatch: 0.8, imp: 1.6, bugler: 2.5, mote: 1.6 };
function fdCost(s) {
  const f = s.fight;
  if (!f || !f.fd || !f.fd.length) return 0;
  const t = Math.max(1, Math.min(4, f.hp / 10));
  let c = 0;
  f.fd.forEach((o) => {
    // Foe dice round 2: a Time Bomb costs its blast (health is worth 0.8), more as it nears 0; a Damp Bomb only its slot.
    if (o.id === 'bomb') { c += o.damp ? 0.3 : D.FDT.bombX * o.v * 0.8 * (o.t <= 1 ? 1.2 : 1); return; }
    const per = o.id === 'leech' ? o.v : o.id === 'pup' ? 3 / Math.max(1, D.pupAt(s) - o.v) : FDC[o.id];
    c += per * t * (0.75 + 0.25 * o.v / o.c) * (o.id === 'weight' && o.hit ? 0.8 : 1);
  });
  return c;
}
// v1.95.0 Shake Off: what your statuses still cost (Weak: its cut on each hit for the turns left, Clumsy and Frozen
// turns, Mute, a card Frozen now). Only Shake Off (and the Clean Slate) change them in your turn, so other moves rank as before.
function statusV(f) {
  return (f.weak > 0 ? D.weakCut(f.weak) * 1.5 * Math.min(f.weak, 3) : 0) + (f.clumsy || 0) * 0.8 + (f.mute || 0) * 2 + (f.freeze || 0) * 1.5 + (f.frozen >= 0 ? 1.5 : 0);
}
// How good a fight state looks for you right now.
function value(s) {
  if (s.phase !== 'fight') return s.phase === 'over' && !(s.over && s.over.won) ? -1e6 : 1e6;
  const f = s.fight, inc = D.incoming(f), it = D.intent(f);
  // A dodge (Long Sword+ thrown) is worth the whole hit it stops.
  // v1.32.1 Quick Return leap: worth the part of each hit it stops; block does not help that turn.
  const dodged = f.dodge && it.k === 'hit' && !it.stun ? it.n * it.x * 1.1 : f.leap && it.k === 'hit' && !it.stun ? (it.n - D.leapHit(it.n)) * it.x * 1.1 : 0;
  return -f.hp * 1 + (f.leap ? 0 : Math.min(f.pBlock, inc)) * 1.1 + dodged + s.hp * 0.8 + burnV(f) + (f.stun ? D.intent(f).n * D.intent(f).x : 0) + archer(f, it, s) +
    (f.furyOk && f.fury > 0 ? D.furyDmg(s) * 0.7 : 0) +   // v1.33.0: Fury banked (Rally Horn)
    (f.aura == null && D.has(s, 'shell') && !f.leap ? Math.min(D.SHELL, Math.max(0, f.pBlock - inc)) * 0.7 : 0) +   // v1.41.0 Snail Shell: block kept
    (f.grudge != null ? guardian(s, f, it) : 0) +
    (f.ucyc ? armsThorns(f, it) + armsChill(f, it) : 0) +   // v1.94.0 the Armsmaster: Thorns count (it has no Grudge); v1.115.3 Chill
    (f.grove != null ? druid(s, f, it) : 0) +
    -fdCost(s) + roundTwo(s, f) + bosses3(f, it) - statusV(f) +
    (f.phase2 ? (Math.ceil(f.max * D.PHASE2.hp) >= 60 ? Math.ceil(f.max * D.PHASE2.hp) + 30 : 60) : 0);   // v1.93.0: a boss that gets 60+ health back (The Pale Hour): that + 30, else the bot left it at 1 (other bosses as before)   // v1.48.0: every class (was Mage and Druid only), level 3 (was 5): knocking the boss down once is progress (the bot left it at 1 health)
}
// v1.93.0 bosses-3: a Blow it will not land (Wind-Up: 20 damage this turn) is worth the hit; Scorn's +1s are hits to come.
const SLICK_V = 5;
function bosses3(f, it) {
  let v = 0;
  if (it.broke) v += it.n * 1.1;
  else if (it.blow) v += Math.min(1, it.got / it.need) * it.n * 0.3;
  if (f.scorn && it.k === 'hit' && !it.stun) v -= f.scorn * it.x;
  if (f.slick > 0 && D.hasTrait(f, 'slick')) v -= f.slick * SLICK_V;   // Slick Hide: each hit still to strip costs about a hit (else the bot never hits it)
  return v;
}
// Foe dice round 2: a Drink turn (the damage so far splits: what gets through counts, the three thirds cost) and
// Waste Not (each die left that could be used now becomes a Mote).
function drinkV(f) { if (!f.drk || !f.drk.x) return 0; const k = D.drinkSplit(f.drk.x); return k.through - k.back * 0.8 - k.heal - k.guard * 0.6; }
function roundTwo(s, f) { return drinkV(f) - (D.hasTrait(f, 'waste') ? D.wasted(s) * FDC.mote * 1.5 : 0); }
// v1.58.0 Druid states (only in Druid runs): pips in an open Grove (worth part of the transform they lead to), the boosts
// still on cards (each worth about what it adds), the Owl (its dice and re-rolls for the rest of the fight), the immunity.
const DRUID = { pip: 0.7, owlPip: 0.9, boost: { bear: 2.6, wolf: 3, wyvern: 2.6 }, owl: 10 };
function druid(s, f, it) {
  const need = D.groveNeed(s);
  let v = 0;
  if (D.groveOpen(f)) v += Math.min(f.grove, need) * (s.weapon === 'owl' ? DRUID.owlPip : DRUID.pip);
  else if (f.grove > 0) v += Math.min(f.grove, need) * 0.5;   // Den / Sky Grove: pips that wait for it to open
  if (f.boost) { const bv = (DRUID.boost[s.weapon] || 0) + (D.wperk(s, 'bAtk') + D.wperk(s, 'bBlk')) * 0.5; for (const c in f.boost) v += (f.boost[c] || 0) * bv; }
  if (f.owl) v += DRUID.owl;
  if (f.halfE && it.k === 'hit' && !it.stun && !f.dodge) v += Math.floor(it.n / 2) * 1.1;   // Wyvern: the next hit deals half
  return v;   // v1.48.0: the level 5 phase2 credit moved to value() (every class)
}
// v1.28.0 Guardian states (only in Guardian runs, so other runs are unchanged): Grudge (worth more with a card
// that spends it), Thorns (the hits they will meet), a Taunt that turns a Guard, Brew or Roar into a hit,
// Hold Fast (the block that will stay), Unbreakable (the damage it stops).
function guardian(s, f, it) {
  const hit = it.k === 'hit' && !it.stun && !f.dodge;
  const spend = s.gear.some((g) => g.id === 'mace' || g.id === 'retaliate') ? 0.7 : s.gear.some((g) => g.id === 'sstrike') ? 0.5 : s.gear.some((g) => g.id === 'spite') ? 0.35 : 0;   // v1.37.0 Spite Strike (2 a Grudge)
  const hits = hit ? it.x : 0, thornsNow = Math.min(f.hp, (f.thorns || 0) * hits);
  // Thorns left after this move still count a little (they fade by 1).
  // v1.36.0 Bramble Wall: Thorns that stop fading are worth a few more moves.
  const later = f.tkeep ? (f.thorns || 0) * 0.9 : Math.max(0, (f.thorns || 0) - 1) * 0.6;
  let taunt = 0;
  if (f.taunt && it.taunt) {
    const g = D.intent(Object.assign({}, f, { taunt: false }));
    taunt = g.k === 'guard' ? Math.min(g.n, f.hp) * 0.8 : g.k === 'heal' ? g.n : g.k === 'rage' ? g.n * 3 : g.k === 'hex' ? 3 : 0;
    taunt -= Math.max(0, D.incoming(f) - f.pBlock) * 0.9;   // the hit it brings, past your block
  }
  const keep = f.hold ? Math.max(0, f.pBlock - (hit ? it.n * it.x : 0)) * 0.8 : 0;
  const unb = f.unb && hit ? Math.max(0, it.n - 1) * it.x * 0.9 : 0;
  // v1.56.0 Wall Back: the block left after this move hits the foe.
  const wall = D.wperk(s, 'wallBack') ? Math.floor(Math.max(0, f.pBlock - (hit ? D.incoming(f) : 0)) / D.wperk(s, 'wallBack')) * 0.9 : 0;
  return f.grudge * spend + thornsNow + later + taunt + keep + unb + wall;
}
// v1.115.3: the Armsmaster's Chill (Cold Hand) counts, 2 a stack left after this move (the Mage's value), so the bot plays
// Cold Hand and the Spell box resets (it was played about once in 180 turns: the box stopped after Jolt, Sap and Ward).
function armsChill(f, it) { return Math.max(0, (f.chill || 0) - (it.chill ? 1 : 0)) * 2; }
function armsThorns(f, it) { const t = f.thorns || 0; if (!t) return 0; const hits = it.k === 'hit' && !it.stun && !f.dodge ? it.x : 0; return Math.min(f.hp, t * hits) + Math.max(0, t - 1) * 0.6; }
// v1.94.0 the Armsmaster's turn (one value per box): G[d][c] = the gain of value d on form c now; q[c] = the best gain form
// c could make now. A plan gives each value a different box (or none), scored by the sum of G - ARMS_LAM * q (a form spent
// on a poor value costs what it could have done). The top plans are played on copies (Shove last); the best final value
// less ARMS_LAM * q of the forms spent is played. Then what is left (foe dice) as usual.
const ARMS_LAM = 0.5;
function armsPlay(t, plan) { plan.slice().sort((a, b) => (t.gear[a[1]].id === 'bash') - (t.gear[b[1]].id === 'bash')).forEach(([d, c]) => { if (t.phase === 'fight' && !D.why(t, d, c)) D.place(t, d, c); }); }
function armsTurn(s) {
  const f = s.fight, base = value(s), dice = [], G = {}, q = {};
  f.dice.forEach((x, d) => { if (x.on < 0 && !x.stuck) dice.push(d); });
  for (const d of dice) for (let c = 0; c < s.gear.length; c++) {
    if (D.why(s, d, c)) continue;
    const t = clone(s); D.place(t, d, c); const g = value(t) - base;
    (G[d] = G[d] || {})[c] = g; q[c] = Math.max(q[c] == null ? -1e9 : q[c], g);
  }
  const plans = [];
  (function rec(i, used, plan, sc) {
    if (i === dice.length) { plans.push({ plan: plan.slice(), sc }); return; }
    const d = dice[i];
    rec(i + 1, used, plan, sc);
    for (const c in (G[d] || {})) { const b = s.gear[c].box; if (used[b]) continue; used[b] = 1; plan.push([d, +c]); rec(i + 1, used, plan, sc + G[d][c] - ARMS_LAM * Math.max(0, q[c])); plan.pop(); used[b] = 0; }
  })(0, {}, [], 0);
  plans.sort((a, b) => b.sc - a.sc);
  let top = null;
  for (const p of plans.slice(0, 4)) {
    const t = clone(s); armsPlay(t, p.plan);
    const v = value(t) - ARMS_LAM * p.plan.reduce((a, [, c]) => a + Math.max(0, q[c]), 0);
    if (!top || v > top.v) top = { v, plan: p.plan };
  }
  if (top) armsPlay(s, top.plan);
  if (s.phase === 'fight') placeAll(s);
}
// The bot's Temper pick: the first form in this order that can still step (forms that hit or block twice first).
const TEMPER_RANK = ['dual', 'long', 'sword', 'short', 'longbow', 'bash', 'mace', 'cross', 'ujolt', 'uward', 'tower', 'spiked', 'acid', 'fire', 'usap', 'ucold'];
function temperPick(s) { const can = D.temperCan(s); let best = can[0]; can.forEach((c) => { if (TEMPER_RANK.indexOf(s.gear[c].id) < TEMPER_RANK.indexOf(s.gear[best].id)) best = c; }); return best; }
// Shove Shield deals your block: the bot places it after the other cards.
const LAST = { bash: 1 };
// v1.23.0 Archer states (all 0 for the Warrior, so Warrior runs are unchanged):
// a Dodge is worth one hit it stops, a Trap 1 a hit on two moves, Corrode the hits still to come.
// it_84c2660a: a Nock lasts this turn only, so it counts while a bow can still start a shot with a die left (a Long Bow
// mid-shot cannot: the Nock waits for its next shot).
function nockLive(s, f) {
  if (!f.nock) return false;
  if (f.nock.until > f.turn) return true;
  return f.dice.some((d, i) => !(d.on >= 0) && s.gear.some((g, c) => D.isBow(g.id) && !(g.id === 'longbow' && f.lb[c] != null) && !D.why(s, i, c)));
}
function archer(f, it, s) {
  const hit = it.k === 'hit' && !it.stun;
  return (f.evade ? (hit ? (it.n + 1) * 1.1 : D.DODGE_KEEP ? 2 : 0) : 0) + (f.fweak > 0 ? weakV(f.fweak, f) * (hit ? it.x : 1) * 0.9 : 0) + Math.min((f.corrode || 0) * Math.min(4, f.hp / 6), f.hp * 0.9) + (nockLive(s, f) ? f.nock.n * 0.9 : 0) +
    // Archer rewards: a Sling die next turn, a Mark on the next hit, a Big Quiver die kept.
    (f.pin && hit && it.x >= 2 ? it.n * 0.9 : 0) +   // v1.37.0 Burr Arrow: a hit it stops
    (f.bleed ? Math.min(f.bleed * Math.min(3, f.hp / 6), f.hp * 0.9) : 0) +   // v1.56.0 Nick Bolt: the attacks still to come
    (f.sling ? 3 : 0) + (f.mark || 0) * 0.9 + (f.markX ? 4 : 0) +   // v1.36.0 Mark: the next hit doubled (about 4)
 (f.mark2 ? f.mark2.n * f.mark2.k * 0.9 : 0) + (f.aimV2 != null ? f.aimV2 * 0.7 : 0);   // v1.33.0 Mark (even): 2 hits
}
// Aim: keep the unused die that fits your cards best (the highest one that fits any card).
function aimLeft(s) {
  const f = s.fight;
  let top = -1, tv = 0;
  f.dice.forEach((x, d) => {
    if (D.cantAim(s, d)) return;
    const fit = s.gear.some((g, c) => D.fits(D.needOf(s, c), x.v));
    const v = fit ? x.v : 0;
    if (v > tv) { tv = v; top = d; }
  });
  if (top >= 0) D.aim(s, top);
}
const UTIL = { cleaver: 1, coin: 1, stone: 1, split: 1 };
const UTIL2 = { slip: 1 };   // v1.95.0 Slip Free: its block, plus the best move with the die it frees or rolls again (none: 0)

// Best single move (die, card) and its gain; utility moves look one move further.
function best(s, depth, skip) {
  let top = null;
  const base = value(s);
  for (let d = 0; d < s.fight.dice.length; d++) {
    for (let c = 0; c < s.gear.length; c++) {
      if (D.why(s, d, c)) continue;
      if (skip && LAST[s.gear[c].id]) continue;
      // v1.33.0 two-dice cards: try each 2nd die with this one (the pair is one move).
      if (D.CARDS[s.gear[c].id].duo && D.waiting(s.fight, c) < 0) {
        const t1 = clone(s);
        D.place(t1, d, c);
        for (let d2 = 0; d2 < t1.fight.dice.length; d2++) {
          if (d2 === d || D.why(t1, d2, c)) continue;
          const t = clone(t1);
          D.place(t, d2, c);
          const v = value(t) - base;
          if (!top || v > top.gain) top = { d, c, d2, gain: v };
        }
        continue;
      }
      const t = clone(s);
      D.place(t, d, c);
      let v = value(t) - base;
      if (UTIL[s.gear[c].id] && t.phase === 'fight') {
        const nx = depth > 0 ? best(t, depth - 1) : null;
        v = nx ? v + nx.gain - 0.01 : -1;
      } else if (UTIL2[s.gear[c].id] && t.phase === 'fight' && depth > 0) {
        const nx = best(t, depth - 1);
        v += nx && nx.gain > 0 ? nx.gain - 0.01 : 0;
      }
      if (!top || v > top.gain) top = { d, c, gain: v };
    }
  }
  // Foe dice: a die on a foe die (one try for each number).
  const f = s.fight;
  if (f.fd && f.fd.length && depth > 0) {
    const seen = {};
    const ids = f.dice.map((_, d) => d).concat(f.sd ? [D.SD] : []);   // the Sentry Die too
    for (const d of ids) {
      const x = d === D.SD ? f.sd : f.dice[d];
      if (x.on >= 0 || seen[(d === D.SD ? 's' : '') + x.v]) continue;
      seen[(d === D.SD ? 's' : '') + x.v] = 1;
      for (let j = 0; j < f.fd.length; j++) {
        if (D.cantFd(s, d, j)) continue;
        const t = clone(s);
        D.fdHit(t, d, j);
        const v = value(t) - base;
        if (!top || v > top.gain) top = { d, j, gain: v };
      }
    }
  }
  return top;
}

// v1.39.0 the bot's gear swaps: what each card it holds did for it (the gain of its moves, the fights it was there for),
// keyed by the gear object. A card that did little (D_SWAP a fight) goes for a new gear pick when the gear is full.
// it_84c2660a: damage the bot's own run deals with D.place, by floor (1-3): the starting weapon's (gear 0 at its id) and all
// cards'. Only the real run is counted (look-ahead clones are not in DMG). Burn, Corrode, Thorns and other end-of-turn
// damage are not placed, so they are in neither.
const DMG = new WeakMap();
const place0 = D.place;
D.place = function (s, d, c) {
  const k = DMG.get(s), g = s.gear && s.gear[c], r = place0(s, d, c);
  if (k && g && r && r.ev && s.floor >= 1 && s.floor <= 3) {
    const n = r.ev.reduce((a, e) => a + (e.k === 'dmg' ? e.n || 0 : 0), 0);
    k.a[s.floor - 1] += n; if (g.id === s.weapon) k.w[s.floor - 1] += n;
  }
  return r;
};
const TALLY = new WeakMap();
const tally = (g) => { let t = TALLY.get(g); if (!t) { t = { gain: 0, fights: 0 }; TALLY.set(g, t); } return t; };
const D_SWAP = 1.5;
function placeAll(s) {
  for (let guard = 0; guard < 40 && s.phase === 'fight'; guard++) {
    let m = best(s, 1, true);
    if (!m || m.gain <= 0) m = best(s, 1);   // v1.28.0: Shove Shield last (no other card helps)
    if (!m || m.gain <= 0) break;
    if (m.j != null) { D.fdHit(s, m.d, m.j); continue; }   // foe dice
    tally(s.gear[m.c]).gain += m.gain;
    D.place(s, m.d, m.c);
    if (m.d2 != null && s.phase === 'fight') D.place(s, m.d2, m.c);
  }
}
// Place what helps; then, with a re-roll left and a card still free, roll the
// unused dice again and place again. The bot never peeks at a re-roll first.
// v1.25.0 Prism Quiver: set each aimed die to the number whose best move gains most.
function prism(s) {
  s.fight.dice.forEach((x, d) => {
    const ch = D.prismChoices(s, d);
    if (ch.length < 2) return;
    let top = x.v, tg = -1e9;
    ch.forEach((v) => { const t = clone(s); D.prismSet(t, d, v); const m = best(t, 0); const g = m ? m.gain : 0; if (g > tg) { tg = g; top = v; } });
    D.prismSet(s, d, top);
  });
}
// ---- the Mage (v1.26.0; v1.30.0 rework: d4 dice, the well is card 1) ----
// Dice: re-roll 1s once (a re-roll left), Focus takes the top die, Herbs a fitting die when hurt
// by more than it heals, the rest go in the well. Then cast, greedy one spell at a time: a kill first; Aura, Chill,
// Mirror when the hit past your Aura is big; Sap on a hitting foe; damage spells, but bank mana for Fireball when
// the next hit is small (safe).
function mageHit(s) {
  const f = s.fight, it = D.intent(f);
  if (it.k !== 'hit' || it.stun) return 0;
  return Math.max(0, it.n * it.x - (f.aura || 0));
}
function mageDice(s) {
  const f = s.fight;
  const ci = (id) => s.gear.findIndex((g) => g.id === id);
  if (D.canReroll(s)) {
    const lowV = D.has(s, 'restless') ? 2 : 1;   // v1.59.0 Restless Die: a 2 re-rolls to 1, 3 or 4 (2.7 on average)
    const low = f.dice.map((x, i) => (x.on < 0 && !x.stuck && x.v <= lowV ? i : -1)).filter((i) => i >= 0);
    if (low.length) D.reroll(s, low);
  }
  for (let guard = 0; guard < 20 && s.phase === 'fight'; guard++) {
    const free = f.dice.map((x, i) => (x.on < 0 ? i : -1)).filter((i) => i >= 0).sort((a, b) => f.dice[b].v - f.dice[a].v);
    if (!free.length) break;
    const fo = ci('focus'), hb = ci('herbs'), wl = s.gear.findIndex((g) => D.card(g).well);
    let done = false;
    // v1.33.0: Twin Sigil takes a pair (mana x2); Moon Charm takes an odd die (mana +2), or an even one for Aura when a hit comes.
    const sg = ci('sigil');
    if (sg >= 0 && D.waiting(f, sg) < 0 && !D.why(s, free[0], sg)) {
      let pr = null;
      for (let a = 0; a < free.length && !pr; a++) for (let b = a + 1; b < free.length && !pr; b++) if (f.dice[free[a]].v === f.dice[free[b]].v) pr = [free[a], free[b]];
      if (pr) { D.place(s, pr[0], sg); if (s.phase === 'fight') D.place(s, pr[1], sg); continue; }
    }
    const mo = ci('moon');
    if (mo >= 0) {
      // v1.36.0 Moon Charm (deal the die, Shock +1): the lowest die that fits, once a turn.
      const lo = free.slice().reverse().find((d) => !D.why(s, d, mo));
      if (lo != null) { D.place(s, lo, mo); continue; }
    }
    if (f.fd && f.fd.length) { const fm = fdPick(s, free, 0.9); if (fm) { D.fdHit(s, fm.d, fm.j); continue; } }   // foe dice
    if (fo >= 0 && !D.why(s, free[0], fo)) { D.place(s, free[0], fo); continue; }
    // v1.95.0 Shake Off: the lowest die, with a status on you or 2+ health down; Slip Free: the lowest die when a die is
    // held or taken, or the lowest is a 1 (it rolls again; Aura 1).
    const so = ci('shake'), sp = ci('slip'), lo0 = free[free.length - 1];
    if (so >= 0 && !D.why(s, lo0, so) && ((f.weak || 0) + (f.clumsy || 0) + (f.freeze || 0) + (f.mute || 0) > 0 || s.maxHp - s.hp >= 2)) { D.place(s, lo0, so); continue; }
    if (sp >= 0 && !D.why(s, lo0, sp) && (f.took > 0 || f.dice.some((x) => x.stuck && x.stuck !== 'foe') || f.dice[lo0].v <= 1)) { D.place(s, lo0, sp); continue; }
    if (hb >= 0) for (const d of free.slice().reverse()) {
      if (!D.why(s, d, hb) && s.maxHp - s.hp >= D.herbsHeal(D.card(s.gear[hb]), f.dice[d].v, (f.uses[hb] || 0) + 1) + 2) { D.place(s, d, hb); done = true; break; }
    }
    if (done) continue;
    if (wl >= 0 && !D.why(s, free[0], wl) && f.mana < D.manaMax(f)) { D.place(s, free[0], wl); continue; }
    break;
  }
}
// Foe dice, for the Mage: the die and foe die whose clear saves more than the die is worth elsewhere (worth: per pip).
function fdPick(s, free, worth) {
  const f = s.fight, c0 = fdCost(s);
  let top = null;
  free.concat(f.sd ? [D.SD] : []).forEach((d) => f.fd.forEach((o, j) => {
    if (D.cantFd(s, d, j)) return;
    const t = clone(s); D.fdHit(t, d, j);
    const g = c0 - fdCost(t) - (d === D.SD ? 0 : f.dice[d].v * worth);
    if (g > 0 && (!top || g > top.g)) top = { d, j, g };
  }));
  return top;
}
// How good a Mage fight state looks: foe health, your health, the hit you would take past your Aura,
// Aura and mana left over (mana is worth more while you save up for a Fireball and the next hit is small),
// burn, Chill (fewer hits, and Cold Crack), Fire Coat burn to come, Sap, Mirror.
function mageValue(s, mv) {
  if (s.phase !== 'fight') return s.phase === 'over' && !(s.over && s.over.won) ? -1e6 : 1e6;
  const f = s.fight, it = D.intent(f), hit = it.k === 'hit' && !it.stun;
  const inc = hit ? it.n * it.x : 0, back = f.mirror && hit ? it.n : 0, loss = Math.max(0, inc - back - (f.aura || 0));
  const sh = s.gear.findIndex((g) => g.id === 'shatter'), shv = sh >= 0 ? D.card(s.gear[sh]).sp * 0.6 : 0;
  const chillLeft = Math.max(0, (f.chill || 0) - (it.chill ? 1 : 0));
  return -f.hp + s.hp - loss + Math.max(0, (f.aura || 0) - inc) * 0.5 + f.mana * mv + burnV(f) +
    (f.fweak > 0 ? weakV(f.fweak - (hit ? 1 : 0), f) * 0.9 : 0) + chillLeft * (2 + shv) + back * 1.2 + (f.mirror && !hit ? 3 : 0) +
    (hit && f.flame ? f.flame * D.flameBurn(s) * Math.min(3, f.hp / 5) : 0) +
    (it.chill && hit ? D.wperk(s, 'frost') : 0) +   // v1.56.0 Rime Bite: the Chill this attack uses
    (D.wperk(s, 'store') ? Math.floor(f.mana / D.wperk(s, 'store')) * 0.8 : 0) +   // v1.56.0 Rune Hoard: Aura from mana kept
    -fdCost(s) + roundTwo(s, f) +
    (f.phase2 ? 60 : 0);   // level 3: knocking the boss down once is progress, though it gets up with more health
}
// The best cast now and its gain, looking `depth` casts further (Shock and Chill pay off over a few casts).
function mageBest(s, mv, depth, atk) {
  const base = mageValue(s, mv);
  let top = -1, tg = -1e9;
  s.gear.forEach((g, c) => {
    if (D.cantCast(s, c) || (atk && D.card(g).kind !== 'atk')) return;
    const t = clone(s); D.cast(t, c);
    let v = mageValue(t, mv) - base;
    if (depth > 0 && t.phase === 'fight') { const nx = mageBest(t, mv, depth - 1); if (nx.c >= 0 && nx.gain > 0) v += nx.gain; }
    if (v > tg) { tg = v; top = c; }
  });
  return { c: top, gain: tg };
}
function mageCast(s) {
  for (let guard = 0; guard < 40 && s.phase === 'fight'; guard++) {
    const f = s.fight;
    // Save up for Fireball: mana is worth more while it is out of reach and the next hit is small.
    const fb = s.gear.findIndex((g) => g.id === 'fireball'), it = D.intent(f);
    const safe = !(it.k === 'hit' && !it.stun) || it.n * it.x <= (f.aura || 0) + 2;
    const mv = fb >= 0 && f.mana < D.fireNeed(s) && f.allT !== f.turn && safe ? 1.2 : 0.45;
    const m = mageBest(s, mv, 2);
    // v1.87.0 Cornered above half health: every hit is 2 less, so the first Arcs deal 0, Ward looks best every turn, its
    // Aura soaks every foe hit and the fight never ends (ROUND2.md). When safe, attack instead: Shock climbs, later Arcs land.
    if (D.pperk(s, 'corner') && s.hp * 2 > s.maxHp && safe && (m.c < 0 || m.gain <= 0.05 || D.card(s.gear[m.c]).kind !== 'atk')) {
      const a = mageBest(s, mv, 0, true);
      if (a.c >= 0) { D.cast(s, a.c); continue; }
    }
    if (m.c < 0 || m.gain <= 0.05) return;
    D.cast(s, m.c);
  }
}
// v1.41.0 Sly Die (once a fight): the die whose top face makes this turn's play best (a look-ahead of the whole
// turn, play then val), when that gains SLY_MIN or more (1.5: used in half of first fights; 0.5: most).
const SLY_MIN = 0.5;
function slyPick(s, play, val) {
  const f = s.fight;
  if (!D.has(s, 'sly') || f.slyUsed || !D.sly) return;
  const run = (t) => { play(t); return val(t); };
  const base = run(clone(s));
  let top = -1, tg = SLY_MIN;
  f.dice.forEach((x, d) => {
    if (D.cantSly(s, d)) return;
    const t = clone(s); D.sly(t, d);
    const g = run(t) - base;
    if (g > tg) { tg = g; top = d; }
  });
  if (top >= 0) D.sly(s, top);
}
// v1.63.0 Flip Coin (gift; v1.69.0: then it rests 1 turn): the die whose flip makes this turn's play best, when that gains FLIP_MIN or more.
const FLIP_MIN = 0.5;
function flipPick(s, play, val) {
  const f = s.fight;
  if (!D.flip || !D.hasGift(s, 'flip') || f.dice.every((x, d) => D.cantFlip(s, d))) return;
  const run = (t) => { play(t); return val(t); };
  const base = run(clone(s));
  let top = -1, tg = FLIP_MIN;
  f.dice.forEach((x, d) => {
    if (D.cantFlip(s, d)) return;
    const t = clone(s); D.flip(t, d);
    const g = run(t) - base;
    if (g > tg) { tg = g; top = d; }
  });
  if (top >= 0) D.flip(s, top);
}
// v1.77.0 belt items (Shift Step, Sudden Grove: once a fight, no die): each one the bot can use now, when using it
// first makes this turn's play better by ITEM_MIN or more (a look-ahead of the whole turn, as the Sly Die).
const ITEM_MIN = 0.5;
function itemPick(s, play, val) {
  if (!D.useItem || !(s.belt && s.belt.length)) return;
  const run = (t) => { if (t.phase === 'fight') play(t); return val(t); };   // v1.85.0: an item can end the fight (Spark Flask)
  for (const b of s.belt.slice()) {
    if (s.phase !== 'fight' || D.cantItem(s, b.id)) continue;
    // v1.85.0 shop items (a unit a use, a run's worth): kept for a boss or an elite, or a fight going badly.
    if (b.shop && !(D.FOES[s.fight.foe].boss || s.fight.elite || s.hp * 10 < s.maxHp * 4)) continue;
    const base = run(clone(s)), t = clone(s);
    D.useItem(t, b.id);
    if (run(t) - base >= ITEM_MIN) D.useItem(s, b.id);
  }
}
function mageTurn(s) {
  itemPick(s, (t) => { mageDice(t); if (t.phase === 'fight') mageCast(t); }, (t) => mageValue(t, 0.45));   // v1.85.0 shop items
  slyPick(s, (t) => { mageDice(t); if (t.phase === 'fight') mageCast(t); }, (t) => mageValue(t, 0.45));
  flipPick(s, (t) => { mageDice(t); if (t.phase === 'fight') mageCast(t); }, (t) => mageValue(t, 0.45));
  mageDice(s);
  if (s.phase === 'fight') mageCast(s);
  if (s.phase === 'fight') D.endTurn(s);
}
// v1.35.0 the Herbs potion (uses a floor, back each floor): in a fight at 40% health or less; on the map before the
// boss (they come back on the next floor anyway). Only when the whole heal lands.
// ---- v1.82.0 the Magician 2: 10 d10 a turn, two zones of exactly 5 ----
// Score every split of the 10 dice into two zones (126 ways, each both ways round: A / B) with the zone hands from a
// cache (sorted 5 dice -> D.handEval) and kPair (both hands together: the foe's block soaks once). Re-roll: for a few
// keeps (the best split's made dice, every number that shows 2+ times, the two most common numbers) roll the free dice
// KSAMPLES times (the bot's own seeded draws, never the code's) and score the best split; re-roll with the best keep
// when that beats playing now (a spare re-roll only for a big gain). Then the Magic die, Sly Die and Flip Coin where
// they lift the split, a foe die clear when it saves more than the half zone costs, and Play.
const KSAMPLES = 12;
const KSPL = (() => {
  const out = [];
  (function f(st, a) {
    if (a.length === 5) { if (a[0] === 0) out.push([a.slice(), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((i) => a.indexOf(i) < 0)]); return; }
    for (let i = st; i < 10; i++) { a.push(i); f(i + 1, a); a.pop(); }
  })(0, []);
  return out;
})();
function kRng(seed) { let x = (seed >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
// The zone hand cache for one decision (the fight state does not change inside it).
// E(v, ix, hn, mg, half): the hand of dice ix of values v (the key counts each number in 3 bits: no sort).
const P8 = [0, 1, 8, 64, 512, 4096, 32768, 262144, 2097152, 16777216, 134217728];
function kCache(s) {
  const m = new Map();
  return (v, ix, hn, mg, half) => {
    const key = (P8[v[ix[0]]] + P8[v[ix[1]]] + P8[v[ix[2]]] + P8[v[ix[3]]] + P8[v[ix[4]]]) * 8 + hn * 4 + (mg ? 2 : 0) + (half ? 1 : 0);
    let o = m.get(key);
    if (o === undefined) { o = D.handEval(s, ix.map((i) => v[i]), mg, hn, half); m.set(key, o); }
    return o;
  };
}
// What the fight needs now (read once a decision).
// v1.82.0 Full Deck (a hand not scored yet this run: DECK_V more, it chases the quest) and Showman (the bonus each hand
// would get in each zone now, valued like the hand's own numbers).
const DECK_V = 3;
function kExtra(s, f, c) {
  const dq = typeof D.questState(s, 'deck') === 'number';
  c.dk = {}; c.sv = [{}, {}];
  D.HAND_IDS.forEach((id) => {
    c.dk[id] = dq && !D.deckHas(s, id) ? DECK_V : 0;
    for (let k = 0; k < 2; k++) {
      const x = D.showRoll(s, id, k, null);
      c.sv[k][id] = !x ? 0 : x.id === 'hit' ? D.SHOW_N.hit : x.id === 'blk' ? Math.min(D.SHOW_N.blk, c.need) * 1.1 + 0.15 : x.id === 'heal' ? Math.min(D.SHOW_N.heal, c.miss) * 0.8 : x.id === 'move' ? (c.sts ? 3 : 1.2) : 3.5;
    }
  });
  return c;
}
function kCtx(s) {
  const f = s.fight, it = D.intent(f);
  return kExtra(s, f, { f, hp: f.hp, blk: f.block, need: Math.max(0, D.incoming(f) - f.pBlock), hitting: it.k === 'hit' && !it.stun, miss: s.maxHp - s.hp,
    sts: (f.weak || 0) + (f.clumsy || 0) + (f.freeze || 0) + (f.mute || 0), no5: D.noFive(s), one5: !!D.HAND.fiveOne });
}
function kPair(c, a, b) {
  const f = c.f;
  let blk = c.blk, dealt = 0;
  for (const o of [a, b]) { let h = o.hit; if (!o.pierce) { const k = Math.min(blk, h); blk -= k; h -= k; } dealt += h; }
  dealt = Math.min(dealt, c.hp);
  const B = a.blk + b.blk, bu = a.burn + b.burn, ch = a.chill + b.chill, wk = a.weak + b.weak;
  const dh = f.drk ? drinkV({ drk: { x: f.drk.x + dealt } }) - drinkV(f) - dealt : 0;   // a Drink turn: the hit splits
  return dealt + dh + (dealt >= c.hp ? 20 : 0) + Math.min(B, c.need) * 1.1 + B * 0.05 + Math.min(a.heal + b.heal, c.miss) * 0.8 +
    Math.min(bu, Math.max(0, 5 - f.burn)) * Math.min(2.5, f.hp / 6) + Math.min(ch, Math.max(0, 3 - (f.chill || 0))) * (c.hitting ? 2.2 : 1.2) +
    (weakV(Math.min(6, (f.fweak || 0) + wk), f) - weakV(f.fweak || 0, f)) * (c.hitting ? 1 : 0.6) + (a.clean || b.clean ? c.sts * 1.5 : 0) +
    c.dk[a.id] + (b.id !== a.id ? c.dk[b.id] : 0) + c.sv[0][a.id] + (b.id !== a.id ? c.sv[1][b.id] : 0);
}
// The best split of values v (mg: Magic dice): { val, A, B } (die indexes).
function kSplit(c, E, v, mg) {
  let best = null;
  const any = mg.some((x) => x);
  for (const [ia, ib] of KSPL) {
    const ma = c.no5 || (any && ia.some((i) => mg[i])), mb = c.no5 || (any && ib.some((i) => mg[i]));
    let a1 = E(v, ia, 0, ma), b1 = E(v, ib, 1, mb), a2 = E(v, ib, 0, mb), b2 = E(v, ia, 1, ma);
    if (c.one5 && a1.id === 'five' && b1.id === 'five') b1 = E(v, ib, 1, true);
    if (c.one5 && a2.id === 'five' && b2.id === 'five') b2 = E(v, ia, 1, true);
    const x1 = kPair(c, a1, b1), x2 = kPair(c, a2, b2);
    if (!best || x1 > best.val) best = { val: x1, A: ia, B: ib };
    if (x2 > best.val) best = { val: x2, A: ib, B: ia };
  }
  return best;
}
// Keeps to try (true: keep die i). fixed: locked or Magic dice (never rolled).
function kKeeps(s, E, v, best) {
  const out = [], seen = new Set(), add = (k) => { const id = k.map((x) => (x ? 1 : 0)).join(''); if (!seen.has(id)) { seen.add(id); out.push(k); } };
  const made = new Array(10).fill(false);
  [best.A, best.B].forEach((z, hn) => {
    const o = D.handRank(z.map((i) => v[i]));
    if (o.id === 'five' || o.id === 'full' || o.id === 'straight' || o.id === 'flush') z.forEach((i) => { made[i] = true; });
    else if (o.id !== 'high') { const want = o.id === 'two' ? [o.v, o.v2] : [o.v]; z.forEach((i) => { if (want.indexOf(v[i]) >= 0) made[i] = true; }); }
  });
  add(made);
  const cnt = {};
  v.forEach((x) => { cnt[x] = (cnt[x] || 0) + 1; });
  const used = {};
  add(v.map((x) => cnt[x] >= 2 && (used[x] = (used[x] || 0) + 1) <= 5));
  const top = Object.keys(cnt).map(Number).sort((a, b) => cnt[b] - cnt[a] || b - a).slice(0, 2), u2 = {};
  add(v.map((x) => top.indexOf(x) >= 0 && (u2[x] = (u2[x] || 0) + 1) <= 5));
  return out;
}
function kState(s) {
  const f = s.fight;
  return { v: f.dice.map((x) => x.v), mg: f.dice.map((x) => !!x.magic), free: f.dice.map((x) => !x.lock && !x.magic) };
}
// The best re-roll now: { ev, keep } against { now }.
function kRerollPick(s, c, E) {
  const f = s.fight, st = kState(s), best = kSplit(c, E, st.v, st.mg);
  const lo = Math.max(D.handLow(s), D.has(s, 'spare') ? D.SPARE_MIN : 1), hv = D.pperk(s, 'heavy') ? 1 : 0;
  let top = null;
  kKeeps(s, E, st.v, best).forEach((keep, t) => {
    if (keep.every((k, i) => k || !st.free[i])) return;
    const rng = kRng(D.mix(s.seed, 99, s.floor, s.at, f.turn, f.hrrN, t));
    let sum = 0;
    for (let k = 0; k < KSAMPLES; k++) {
      const nv = st.v.map((x, i) => (keep[i] || !st.free[i] ? x : Math.min(10, lo + Math.floor(rng() * (11 - lo)) + hv)));
      sum += kSplit(c, E, nv, st.mg).val;
    }
    const ev = sum / KSAMPLES;
    if (!top || ev > top.ev) top = { ev, keep };
  });
  return { now: best.val, top };
}
// Sly Die / Flip Coin / Magic die: the change that lifts the best split most.
function kTweak(s) {
  const f = s.fight;
  for (let guard = 0; guard < 4 && s.phase === 'fight'; guard++) {
    const c = kCtx(s), E = kCache(s), st = kState(s), base = kSplit(c, E, st.v, st.mg).val;
    let top = null;
    f.dice.forEach((x, d) => {
      const tries = [];
      if (D.has(s, 'sly') && !D.cantSly(s, d)) tries.push({ k: 'sly', v: D.dieSides(s, x) });
      if (D.hasGift(s, 'flip') && !D.cantFlip(s, d)) tries.push({ k: 'flip', v: D.dieSides(s, x) + 1 - x.v });
      if (D.magicLeft(s) > 0 && !D.cantMagic(s, d)) for (let v = 1; v <= 10; v++) if (v !== x.v) tries.push({ k: 'magic', v });
      tries.forEach((t) => {
        const nv = st.v.slice(), nm = st.mg.slice(); nv[d] = t.v; if (t.k === 'magic') nm[d] = true;
        const g = kSplit(c, E, nv, nm).val - base;
        if (!top || g > top.g) top = Object.assign({ d, g }, t);
      });
    });
    const min = top && top.k === 'sly' ? 4 : 1;
    if (!top || top.g < min) return;
    if (top.k === 'sly') D.sly(s, top.d); else if (top.k === 'flip') D.flip(s, top.d); else D.magic(s, top.d, top.v);
  }
}
// Place the best split; mark a zone to clear a foe die when the clear saves more than the half zone costs.
function kPlay(s) {
  const f = s.fight;
  // The Sentry Die (Sentry Oath) costs the zones nothing: use it where it saves most.
  if (f.sd && f.sd.on < 0 && f.fd && f.fd.length) { const c0 = fdCost(s); let tj = -1, tg = 0.3; f.fd.forEach((o, j) => { if (D.cantFd(s, D.SD, j)) return; const t = clone(s); D.fdHit(t, D.SD, j); const g = c0 - fdCost(t); if (g > tg) { tg = g; tj = j; } }); if (tj >= 0) D.fdHit(s, D.SD, tj); }
  const c = kCtx(s), E = kCache(s), st = kState(s), best = kSplit(c, E, st.v, st.mg);
  f.dice.forEach((x, d) => D.kPlace(s, d, null));
  best.A.forEach((d) => D.kPlace(s, d, 'A'));
  best.B.forEach((d) => D.kPlace(s, d, 'B'));
  if (f.fd && f.fd.length) {
    const c0 = fdCost(s), ev = (z, half) => E(st.v, D.kIn(s, z), z === 'B' ? 1 : 0, c.no5 || D.kIn(s, z).some((d) => st.mg[d]) || (z === 'B' && c.one5 && D.handRank(D.kIn(s, 'A').map((d) => st.v[d])).id === 'five'), half);
    let top = null;
    for (const z of ['A', 'B']) {
      const loss = best.val - kPair(c, ev('A', z === 'A'), ev('B', z === 'B'));
      f.fd.forEach((o, j) => {
        const tv = D.tradeVal(s, z, j), nf = f.fd.map((x) => Object.assign({}, x));
        if (tv.clear) nf.splice(j, 1); else nf[j].v = Math.max(1, nf[j].v - tv.n);
        const g = c0 - fdCost(Object.assign({}, s, { fight: Object.assign({}, f, { fd: nf }) })) - loss - (o.id === 'splint' ? 1.5 : 0);
        if (!top || g > top.g) top = { z, j, g };
      });
    }
    if (top && top.g > 0.5) D.kTrade(s, top.z, top.j);
  }
  const r = D.playHand(s);
  if (r.ok) { s.botKinds = s.botKinds || {}; r.hands.forEach((h) => { s.botKinds[h.id] = (s.botKinds[h.id] || 0) + 1; }); }
}
function magicianTurn(s) {
  const f = s.fight;
  if (f.turn === 1) s.botFights = (s.botFights || 0) + 1;
  for (let guard = 0; guard < 8 && s.phase === 'fight'; guard++) {
    f.dice.forEach((x, d) => D.kPlace(s, d, null));
    if (D.cantHandReroll(s)) break;
    const free = f.hrr > 0, c = kCtx(s), E = kCache(s), b = kRerollPick(s, c, E);
    const cost = free ? 0.3 : (D.pperk(s, 'rrHurt') ? 6 : 3);
    if (!b.top || b.top.ev <= b.now + cost) break;
    b.top.keep.forEach((k, d) => { if (k && !f.dice[d].lock && !f.dice[d].magic) D.kPlace(s, d, D.kIn(s, 'A').length < 5 ? 'A' : 'B'); });
    if (!D.handReroll(s)) break;
  }
  if (s.phase === 'fight') kTweak(s);
  if (s.phase === 'fight') itemPick(s, (t) => kPlay(t), value);   // v1.85.0 shop items
  if (s.phase === 'fight') kPlay(s);
  if (s.phase === 'fight') D.endTurn(s);
}
function useHerbs(s, boss) {
  if (!D.useHerb) return;
  for (let k = 0; k < 3 && !D.cantHerb(s) && s.maxHp - s.hp >= D.herbHeal(s) && (boss || s.hp <= s.maxHp * 0.4); k++) D.useHerb(s);
}
function playTurn(s) {
  if (s.phase === 'fight') useHerbs(s, false);
  if (s.phase === 'fight' && s.cls === 'mage') { mageTurn(s); return; }
  if (s.phase === 'fight' && D.isArms(s)) { armsTurn(s); if (s.phase === 'fight') D.endTurn(s); return; }   // v1.94.0
  if (s.phase === 'fight' && s.cls === 'magician') { magicianTurn(s); return; }
  if (s.phase === 'fight') prism(s);
  if (s.phase === 'fight') itemPick(s, placeAll, value);
  if (s.phase === 'fight') slyPick(s, placeAll, value);
  if (s.phase === 'fight') flipPick(s, placeAll, value);
  placeAll(s);
  // v1.33.0 Paid Rolls (a re-roll costs health): no re-roll at half health or less.
  if (s.phase === 'fight' && D.canReroll(s) && !(D.pperk(s, 'rrHurt') && s.hp * 2 <= s.maxHp)) {
    const f = s.fight;
    const free = s.gear.some((g, c) => { const cd = D.card(g); return (f.uses[c] || 0) < cd.per && !(cd.once && f.spent[c]) && !D.coolLeft(f, c); });
    const left = f.dice.map((x, i) => (x.on < 0 && !x.stuck ? i : -1)).filter((i) => i >= 0);
    if (free && left.length) { D.reroll(s, left); placeAll(s); }
  }
  if (s.phase === 'fight' && D.cls(s.cls).aim) { aimLeft(s); aimLeft(s); }   // the 2nd only works with Quick Aim (v1.29.0)
  if (s.phase === 'fight') D.endTurn(s);
}

// v1.40.0: the maps branch, so the bot looks at whole routes: each next room is scored by its own rank plus the
// best way on from it (later rooms count less: x0.5, then x0.25). Lower is better. meta.glass: no chest rooms.
const XP_BOT = { fight: 0.4, elite: 0.3 };
const STALL = 150;
function pickRoom(s) {
  const m = D.mapOf(s), ch = D.choices(s);
  const low = s.hp < s.maxHp * 0.5, strong = s.hp >= s.maxHp * 0.7;
  // v1.86.0 XP: with a weapon step still to come, battles rank a little better (XP_BOT: fight, elite when strong).
  const xb = D.xpNext && D.xpNext(s) ? XP_BOT : null;
  const rank = (n) => (s.botGlass && m.types[n] === 'chest' ? 50 : 0) +
    ({ rest: low ? 0 : s.gold >= D.upCost(s) ? 1.6 : 4, chest: s.keys > 0 ? 1.5 : 6, elite: strong ? 1 - (xb ? xb.elite : 0) : 5, fight: 2 - (xb ? xb.fight : 0), boss: 2, event: low ? 1.2 : 1.8 })[m.types[n]];
  // v1.47.0: 6 rows, so the look-ahead goes one row deeper (x0.5, x0.25, x0.125, x0.0625).
  const ahead = (n, w) => (n === m.boss ? 0 : Math.min(...D.next(m, n).map((x) => w * rank(x) + ahead(x, w / 2))));
  const score = (n) => rank(n) + ahead(n, 0.5);
  return ch.slice().sort((a, b) => score(a) - score(b) || a - b)[0];
}
// v1.47.0 event rooms: a safe line when health is low (under half), else the line that gains. Returns a line index.
// Card steps: the card that did least a fight (the Mage: the last one shown), never the weapon (D.eventLines skips it).
function pickEvent(s) {
  const lines = D.eventLines(s), ok = (i) => lines[i] && !lines[i].why, id = s.ev.id, hp = s.hp / s.maxHp, low = hp < 0.5;
  if (s.ev.step) {
    const cards = lines.map((l, i) => [l, i]).filter((x) => x[0].card != null);
    if (!cards.length) return lines.length - 1;
    const v = (c) => { const t = tally(s.gear[c]); return t.fights ? t.gain / t.fights : 99; };
    let best = cards[cards.length - 1];
    if (s.cls !== 'mage') cards.forEach((x) => { if (v(x[0].card) < v(best[0].card)) best = x; });
    if (s.ev.step === 'swap') { const plain = cards.filter((x) => !s.gear[x[0].card].up); if (plain.length) best = plain[0]; }
    return best[1];
  }
  const first = (...is) => is.find(ok);
  // v1.86.0 the XP lines (bones 1, shrine 2) when a weapon step is still to come; Read their notes (climber 2) near a quest's end.
  const xn = D.xpNext(s), qn = D.xpQuests(s).some((q) => q.on.count - D.questState(s, q.id) <= 2 * D.XP_QUEST);
  if (id === 'bones') return first(xn && !low ? 1 : low ? 2 : 0, 2);
  if (id === 'shrine') return first(low ? 1 : xn && xn.left <= D.XP_EV + 1 ? 2 : 0, 1);
  if (id === 'goblin') return first(s.keys > 0 && !low ? 1 : 0, 0);
  if (id === 'bridge') return first(hp >= 0.6 ? 0 : 1, 1);
  if (id === 'mush') return first(0, 1);
  if (id === 'climber') return first(qn ? 2 : low ? 1 : 0, 1);
  if (id === 'mirror') return first(1);
  if (id === 'toll') return first(0, hp >= 0.7 ? 2 : 1, 2);
  if (id === 'forge') return first(hp >= 0.6 && s.botNoNotch !== s.floor + ':' + s.at ? 0 : 1, 1);   // Cold Forge: a notch when healthy (botNoNotch: none fitted)
  if (id === 'echo') return first(s.gear.length >= 4 && !low ? 0 : 1, 1, 2);
  return lines.findIndex((l) => !l.why);
}

// The card to drop for a new gear pick (full gear), or -1: the one that did least a fight, below D_SWAP; never the
// starting weapon, a card held for under 2 fights, or the item of an open quest (D.QUESTS: the bot plays its quests).
// Not for the Mage (spells are cast, not tallied). Only with meta.swap (the keep-rate runs): the default bot never
// drops a card, as before, so the pinned bot runs and the balance tables stay comparable.
function dropPick(s) {
  if (!s.botSwap || s.cls === 'mage') return -1;
  const q = D.questsActive ? D.questsActive(s).map((x) => x.needs.gear) : [];
  let at = -1, low = D_SWAP;
  s.gear.forEach((g, i) => {
    const t = tally(g);
    if (D.locked(s, i) || t.fights < 2 || q.indexOf(g.id) >= 0) return;
    const v = t.gain / t.fights;
    if (v < low) { low = v; at = i; }
  });
  return at;
}
// v1.41.0 artifact picks (lower: taken first; the rest 0.9). An artifact usually meets gear (1), a die (0.5) or health.
const ART_RANK = { loose: 0.89, encore: 0.7, sly: 0.85, shell: 0.86, steady: 0.87, breaker: 0.88, knot: 0.9, coal: 0.92, bell: 0.92, wedge: 0.92 };
function pickOffer(s) {
  const o = s.offer, low = s.hp < s.maxHp * 0.6;
  const rank = (x) => {
    if (x.t === 'rest') return s.botGlass ? 9 : low ? 0 : 5;   // v1.40.0 meta.glass: no camp sleep (Glass Heart)
    if (x.t === 'train') return 4;
    if (x.t === 'die') return 0.5;
    if (x.t === 'die4') return 0.85;   // v1.33.0 Small Die
    if (x.t === 'meal') return low ? 0.8 : 4;
    if (x.t === 'herbsup') return 1.1;   // v1.35.0 Herbs+
    if (x.t === 'item') return x.up ? 0.75 : 0.95;   // v1.77.0 a belt item: no gear slot
    if (x.t === 'itemup') return 1.4;
    if (x.t === 'gear') return s.gear.length < D.maxGear(s) ? (x.up ? 0.8 : 1) : dropPick(s) >= 0 ? (x.up ? 1.3 : 1.5) : 9;   // v1.39.0: a swap
    if (x.t === 'reroll') return 1.2;
    if (x.t === 'art') return ART_RANK[x.id] || 0.9;
    if (x.t === 'up') return x.cost && s.gold < x.cost ? 9 : 2;
    if (x.t === 'temper') return x.cost ? (s.gold < x.cost ? 9 : 2) : x.n === 2 ? 0.7 : 0.9;   // v1.94.0 the Armsmaster
    if (x.t === 'hone') return x.cost ? (s.gold < x.cost ? 9 : 2) : 1 - Math.min(0.3, ((s.botKinds && s.botKinds[x.id]) || 0) / Math.max(1, s.turns * 2)) - (x.n === 2 ? 0.2 : 0);   // v1.70.0 the Magician: the hands it plays most
    if (x.t === 'heart') return 3;
    // v1.62.0 a notch: an elite's (free) after rare gear, before an artifact; a camp's when the gold is there (before an upgrade).
    if (x.t === 'notch') return s.botNoNotch === s.floor + ':' + s.at ? 9 : x.cost ? (s.gold >= x.cost ? 1.5 : 9) : 0.85;
    return 9;
  };
  if (!o.length) return -1;
  const rk = (k) => (D.cantTake(s, k) ? 9 : rank(o[k]));   // Sentry Oath: no die offers
  let i = 0;
  o.forEach((x, k) => { if (rk(k) < rk(i)) i = k; });
  return rk(i) >= 9 ? -1 : i;
}

// v1.62.0 the bot's notch pick: each notch on each card it fits, worth the notch's value (NOTCH_V) times how much the
// card is used (the gain a fight its moves made, at least 0.5; the Mage: the well 3, else 1).
// Thirsty on the weapon (half the turns) counts less. None fits: back to the room's picks, and the bot skips the notch there.
// v1.62.0 ids: hot Fever Edge, glass Glass Bite, echo Odd Twin, grip Lead Hilt, thirsty Blood Sip.
const NOTCH_V = { deep: 1, wide: 0.7, twice: 1.6, padded: 1, spark: 1, ember: 1.1, lift: 0.6, again: 1.2, hot: 1.6, glass: 2, echo: 1.4, grip: 1.5, thirsty: 0.9 };
function notchUse(s, c) {
  const g = s.gear[c];
  if (s.cls === 'mage') return D.card(g).well ? 3 : 1;
  const t = tally(g);
  return Math.max(0.5, t.fights ? t.gain / t.fights : D.locked(s, c) ? 10 : 1);
}
function pickNotch(s) {
  const no = s.nOffer;
  let top = null;
  no.list.forEach((id, k) => s.gear.forEach((g, c) => {
    if (D.cantNotch(s, k, c)) return;
    const v = NOTCH_V[id] * notchUse(s, c) * (id === 'thirsty' && D.locked(s, c) ? 0.6 : 1);
    if (!top || v > top.v) top = { k, c, v };
  }));
  return top;
}
function botNotch(s) {
  const m = pickNotch(s);
  if (m) D.cutNotch(s, m.k, m.c);
  else { s.botNoNotch = s.floor + ':' + s.at; D.notchBack(s); }
}

// v1.56.0 the path pick (phase 'path'): play the next floor on copies with each path, on other seeds (no peeking
// at this run's own dice), PATH_LOOK copies a path; take the path whose copies did better (ties: A).
const PATH_LOOK = 2;
// The score of a copy: the next floor cleared, then rooms won, then fewer turns (a boss heals you, so health alone ties).
function pathScore(t, f0, turns0) { return (t.floor > f0 + 1 || (t.over && t.over.won) ? 1000 : 0) + t.rooms * 5 - (t.turns - turns0) * 0.5 + t.hp * 0.1; }
function pickPath(s) {
  if (s.botPath) return s.botPath;   // meta.path: always this path (the path tables)
  const sc = { A: 0, B: 0 };
  for (let k = 0; k < PATH_LOOK; k++) for (const p of ['A', 'B']) {
    const t = clone(s);
    t.seed = s.seed * 31 + 7777 + k * 1013;
    D.pickPath(t, p);
    drive(t, { drops: {} }, s.floor + 1);
    sc[p] += pathScore(t, s.floor, s.turns);
  }
  return sc.B > sc.A || (sc.B === sc.A && s.seed % 2) ? 'B' : 'A';   // a tie: by the code, not always A
}
function drive(s, out, upTo) {
  let camps = 0, rests = 0;
  for (let step = 0; step < 2000 && s.phase !== 'over' && !(upTo && s.floor > upTo); step++) {
    // it_84c2660a: floor 1 fight length (turns of each won floor-1 fight; the first fight on its own) and the first gear reward
    if (s.phase === 'fight' && s.floor === 1 && s.fight) out.f1 = s.fight;
    else if (out.f1) { const t = out.f1.turn; out.f1 = null; if (s.phase !== 'over' || (s.over && s.over.won)) { out.f1T = (out.f1T || 0) + t; out.f1N = (out.f1N || 0) + 1; if (out.fight1 == null) out.fight1 = t; } }
    if (out.atk1 == null && s.phase === 'reward' && s.offer) out.atk1 = s.offer.some((o) => o.t === 'gear' && D.CARDS[o.id] && D.CARDS[o.id].kind === 'atk') ? 1 : 0;
    if (s.phase === 'map') { const n = pickRoom(s); if (n === D.mapOf(s).boss) useHerbs(s, true); D.enter(s, n); if (s.phase === 'fight') s.gear.forEach((g) => { tally(g).fights++; }); }
    // v1.86.0: a fight past STALL turns is a deck that cannot hurt this foe (all block vs a Hungry foe): resign, as a
    // player would (before, the run sat at the step cap; it was lost either way, now its turns stay counted right).
    else if (s.phase === 'fight' && s.fight.turn > STALL) D.resign(s);
    else if (s.phase === 'fight') playTurn(s);
    else if (s.phase === 'path') { const p = pickPath(s); out.path = p; D.pickPath(s, p); }
    else if (s.phase === 'notch') botNotch(s);
    else if (s.phase === 'temper') D.temperForm(s, temperPick(s));   // v1.94.0
    else if (s.phase === 'gift') D.takeGift(s, pickGift(s));   // v1.63.0 Trail Gifts
    else if (s.phase === 'stair') D.stair(s, true);   // foe dice round 2: the bot always goes down (the run is won)
    else if (s.phase === 'event') {   // v1.47.0 event rooms
      if (D.eventPick(s, pickEvent(s)) === false) D.eventPick(s, D.eventLines(s).findIndex((l) => !l.why));
      if (s.phase === 'fight') s.gear.forEach((g) => { tally(g).fights++; });
    }
    else {
      const i = pickOffer(s);
      if (s.phase === 'rest') { camps++; if (i >= 0 && s.offer[i].t === 'rest') rests++; }   // v1.35.0: how often camp sleep is picked
      const drop = i >= 0 && D.needsDrop(s, i) ? dropPick(s) : undefined;
      if (drop != null && drop >= 0) { const id = s.gear[drop].id; out.drops[id] = (out.drops[id] || 0) + 1; }
      D.take(s, i, drop);
    }
  }
  out.camps = camps; out.rests = rests;
  return out;
}
// v1.63.0 Trail Gift picks (lower: taken first). meta.gift: always that gift when offered (the balance probes).
const GIFT_RANK = { edge: 1, load: 1.1, cloak: 2, steady: 2.2, road: 2.6, pouch: 2.8, flip: 3, thin: 3.1, bloom: 3.2, keys: 4, blood: 5, fog: 5 };
function pickGift(s) {
  const o = s.giftOffer || [];
  const rank = (id) => (s.botGift && id === s.botGift ? -1 : (GIFT_RANK[id] || 9) + (id === 'edge' && s.maxHp <= 20 ? 3 : 0));
  let i = 0;
  o.forEach((id, k) => { if (rank(id) < rank(o[i])) i = k; });
  return i;
}

// One run with the bot. Returns { won, floor, score, turns }.
// meta (v1.29.0, optional): { own: hero tree node ids, thr: a threat pick } (dice-meta.js M.apply).
function bot(code, meta) {
  const s = D.newRun(code);
  if (meta) M.apply(s, meta.own, meta.thr);
  if (meta && meta.kit) M.carry({ kit: Object.fromEntries(meta.kit.map((id) => [id, 2])), own: meta.own || [] }, s);   // v1.85.0: shop items (2 of each)
  if (meta && meta.wt) s.wt = Object.assign({}, s.wt, meta.wt);
  if (meta && meta.swap) s.botSwap = true;   // v1.39.0: may swap a weak card out for new gear (dropPick)
  if (meta && meta.glass) s.botGlass = true;  // v1.40.0: skip chest rooms and camp sleep (the Glass Heart challenge)
  if (meta && meta.path) s.botPath = meta.path;   // v1.56.0: always this weapon path
  if (meta && meta.arts) s.arts = s.arts.concat(meta.arts.filter((a) => s.arts.indexOf(a) < 0));   // v1.59.0: artifacts held from the start (sims)
  if (meta && meta.gift) s.botGift = meta.gift;   // v1.63.0: prefer this Trail Gift
  const dm = { w: [0, 0, 0], a: [0, 0, 0] }; DMG.set(s, dm);
  const out = drive(s, { drops: {} });   // v1.39.0 drops: the cards the bot swapped out (id: times)
  return { won: !!(s.over && s.over.won), floor: s.floor, score: D.score(s).total, turns: s.turns, pips: M.pips(s), camps: out.camps, rests: out.rests, drops: out.drops, path: out.path || null,
    f1T: out.f1T || 0, f1N: out.f1N || 0, fight1: out.fight1, atk1: out.atk1, dmgW: dm.w, dmgA: dm.a, s };
}

// level: 0-3 (6 = Zen; 4 and 5 read as 3); codes R<level>-00000 .. on. w: a weapon letter (S, D, L, F: rules 2) or none (old codes).
// simSum: the raw counts for codes from .. from + n - 1 (whole numbers, so parts add up to the same totals in any
// split: tools/dice-par.js runs parts on worker threads and adds them with simAdd); simDone: the averages.
function simSum(n, from, level, w, meta) {
  const out = { runs: n, won: 0, reach: [0, 0, 0, 0, 0], clear: [0, 0, 0], score: 0, turns: 0, pips: 0, camps: 0, rests: 0, pathA: 0, pathN: 0, deepIn: 0, deepWon: 0,
    f1T: 0, f1N: 0, fight1T: 0, fight1N: 0, atk1: 0, atk1N: 0, nockDrop: 0, nockHas: 0, dmgW: [0, 0, 0], dmgA: [0, 0, 0] };
  for (let i = 0; i < n; i++) {
    const r = bot('R' + D.lvl(level || 0).ch + (w || '') + '-' + String((from || 0) + i).padStart(5, '0'), meta);
    out.pips += r.pips;
    out.camps += r.camps; out.rests += r.rests;
    if (r.path) { out.pathN++; if (r.path === 'A') out.pathA++; }   // v1.56.0: how often the bot took Path A
    if (r.won) out.won++;
    if (r.floor === 4) { out.deepIn++; if (r.s.deepWon) out.deepWon++; }   // the secret floor 4
    out.reach[r.floor]++;
    for (let f = 1; f <= 3; f++) if (r.floor > f || r.won) out.clear[f - 1]++;
    out.score += r.score;
    out.turns += r.turns;
    out.f1T += r.f1T; out.f1N += r.f1N;   // it_84c2660a
    if (r.fight1 != null) { out.fight1T += r.fight1; out.fight1N++; }
    if (r.atk1 != null) { out.atk1 += r.atk1; out.atk1N++; }
    if (r.s.gear.some((g) => g.id === 'nock')) out.nockHas++;   // kit Nock still held at the run's end
    if (r.drops.nock) out.nockDrop++;
    for (let f = 0; f < 3; f++) { out.dmgW[f] += r.dmgW[f]; out.dmgA[f] += r.dmgA[f]; }   // runs where the bot swapped Nock out
  }
  return out;
}
function simAdd(a, b) {
  const o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((x, i) => x + b[k][i]) : a[k] + b[k];
  return o;
}
function simDone(out) {
  const n = out.runs;
  out.winPct = Math.round(out.won / n * 1000) / 10;
  out.clearPct = out.clear.map((c) => Math.round(c / n * 1000) / 10);
  out.avgScore = Math.round(out.score / n);
  out.avgTurns = Math.round(out.turns / n);
  // it_84c2660a: turns a won floor-1 fight takes, the first fight, the first reward with an attack card %, Nock swapped out %
  out.f1Len = out.f1N ? Math.round(out.f1T / out.f1N * 100) / 100 : 0;
  out.fight1Len = out.fight1N ? Math.round(out.fight1T / out.fight1N * 100) / 100 : 0;
  out.atk1Pct = out.atk1N ? Math.round(out.atk1 / out.atk1N * 1000) / 10 : 0;
  out.nockDropPct = Math.round(out.nockDrop / n * 1000) / 10;
  out.wShare = out.dmgW.map((w, i) => out.dmgA[i] ? Math.round(w / out.dmgA[i] * 1000) / 10 : 0);   // the starting weapon's share of placed damage, floors 1-3
  out.avgPips = Math.round(out.pips / n * 10) / 10;
  out.deepPct = out.deepIn ? Math.round(out.deepWon / out.deepIn * 1000) / 10 : 0;   // floor 4 won, of the runs that went down
  out.restPct = out.camps ? Math.round(out.rests / out.camps * 1000) / 10 : 0;   // camps where the bot slept
  return out;
}
function sim(n, from, level, w, meta) { return simDone(simSum(n, from, level, w, meta)); }

// v1.84.1 sim trees (hero tree box ids, no pacts). 'full': every box a player can own: of each pick pair (M.takenBy)
// only the first in M.NODES, as tools/dice-journey.js buys. 'fullx': the old 'full', both boxes of each pair (no player has it).
// shortcut: the first of a pair, not the better one; sim each pair if a pick ever looks far weaker.
// v1.85.0: and only boxes whose needs are in it too (a split part under the 2nd box of a pair, as Long Fuse, is left out).
function ownable(ids) {
  for (let n0 = -1; n0 !== ids.length;) { n0 = ids.length; ids = ids.filter((id) => { const x = M.node(id); return x.req.every((r) => ids.includes(r)) && (!x.any || x.any.some((r) => ids.includes(r))); }); }
  return ids;
}
const TREES = {
  full: ownable(M.NODES.filter((x) => x.tree !== 'pact' && !(x.pick && M.NODES.find((m) => m.pick === x.pick) !== x)).map((x) => x.id)),
  fullx: M.NODES.filter((x) => x.tree !== 'pact').map((x) => x.id)
};

module.exports = { bot, sim, simSum, simAdd, simDone, best, value, playTurn, pickRoom, pickOffer, pickNotch, pickGift, pickEvent, drive, TREES };
if (require.main === module) {
  // v1.38.1: level and weapon take lists (0,3,5 and S,AS,MO): one table row each, run on --jobs worker threads
  // (default 6; tools/dice-par.js, same numbers as one thread). One level and one weapon print the JSON as before.
  const P = require('./dice-par.js');
  const f = P.flags(process.argv.slice(2)), args = f.args, jobs = f.jobs || 6;
  const n = +args[0] || 500, lvs = (args[1] != null ? args[1] : '0').split(',').map(Number), ws = (args[2] || '').toUpperCase().split(',');
  // v1.168.0 'full-common', 'full-class', 'full-sub', 'full-all' (joined with +, as full-common+sub): the full tree with
  // those trees switched off (M.dropTrees). full-all = no tree.
  const tm = /^full-([a-z+]+)$/.exec(args[3] || ''), kinds = tm ? (tm[1] === 'all' ? ['common', 'class', 'sub'] : tm[1].split('+')) : null;
  if (kinds && kinds.some((k) => ['common', 'class', 'sub'].indexOf(k) < 0)) { console.error('tree off: common, class, sub or all'); process.exit(1); }
  const own = kinds ? M.dropTrees(TREES.full, null, kinds) : Object.hasOwn(TREES, args[3]) ? TREES[args[3]] : null, all = args[4] === 'all';
  const meta = own || all ? { own: own || [], thr: all ? Object.fromEntries(M.THREATS.map((x) => [x.id, x.ranks])) : null } : null;
  const rows = [];
  ws.forEach((w) => lvs.forEach((lv) => rows.push({ n, lv, w, meta })));
  const t = Date.now();
  P.run(rows, jobs).then((res) => {
    if (rows.length === 1) console.log(JSON.stringify(res[0], null, 1), (Date.now() - t) + ' ms');
    else P.table(rows.map((r, i) => Object.assign({ w: r.w || '-', lv: r.lv }, res[i])), Date.now() - t, jobs);
  });
}
