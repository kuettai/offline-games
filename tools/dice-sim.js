// Pip Climb balance: a simple greedy bot plays many seeds (not shipped).
// Run: node tools/dice-sim.js [runs] [level] [weapon letter S/D/L/F, or AS/AL/AX/AA for the Archer's bows]   (tests/logic-dice.test.js uses bot() and sim())
const D = require('../games/dice/dice.js');

const clone = (o) => JSON.parse(JSON.stringify(o));

// How good a fight state looks for you right now.
function value(s) {
  if (s.phase !== 'fight') return s.phase === 'over' && !(s.over && s.over.won) ? -1e6 : 1e6;
  const f = s.fight, inc = D.incoming(f), it = D.intent(f);
  // A dodge (Long Sword+ thrown) is worth the whole hit it stops.
  const dodged = f.dodge && it.k === 'hit' && !it.stun ? it.n * it.x * 1.1 : 0;
  return -f.hp * 1 + Math.min(f.pBlock, inc) * 1.1 + dodged + s.hp * 0.8 + f.burn * Math.min(3, f.hp / 5) + (f.stun ? D.intent(f).n * D.intent(f).x : 0) + archer(f, it);
}
// v1.23.0 Archer states (all 0 for the Warrior, so Warrior runs are unchanged):
// a Dodge is worth one hit it stops, a Trap 1 a hit on two moves, Corrode the hits still to come.
function archer(f, it) {
  const hit = it.k === 'hit' && !it.stun;
  return (f.evade ? (hit ? (it.n + 1) * 1.1 : D.DODGE_KEEP ? 2 : 0) : 0) + (f.fweak > 0 ? f.fweak * (hit ? it.x : 1) * 0.9 : 0) + (f.corrode || 0) * Math.min(4, f.hp / 6) + (f.nock ? f.nock.n * 0.9 : 0) +
    // Archer rewards: a Sling die next turn, a Mark on the next hit, a Big Quiver die kept.
    (f.sling ? 3 : 0) + (f.mark || 0) * 0.9 + (f.aimV2 != null ? f.aimV2 * 0.7 : 0);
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

// Best single move (die, card) and its gain; utility moves look one move further.
function best(s, depth) {
  let top = null;
  const base = value(s);
  for (let d = 0; d < s.fight.dice.length; d++) {
    for (let c = 0; c < s.gear.length; c++) {
      if (D.why(s, d, c)) continue;
      const t = clone(s);
      D.place(t, d, c);
      let v = value(t) - base;
      if (UTIL[s.gear[c].id] && t.phase === 'fight') {
        const nx = depth > 0 ? best(t, depth - 1) : null;
        v = nx ? v + nx.gain - 0.01 : -1;
      }
      if (!top || v > top.gain) top = { d, c, gain: v };
    }
  }
  return top;
}

function placeAll(s) {
  for (let guard = 0; guard < 40 && s.phase === 'fight'; guard++) {
    const m = best(s, 1);
    if (!m || m.gain <= 0) break;
    D.place(s, m.d, m.c);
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
function playTurn(s) {
  if (s.phase === 'fight') prism(s);
  placeAll(s);
  if (s.phase === 'fight' && D.canReroll(s)) {
    const f = s.fight;
    const free = s.gear.some((g, c) => { const cd = D.card(g); return (f.uses[c] || 0) < cd.per && !(cd.once && f.spent[c]) && !D.coolLeft(f, c); });
    const left = f.dice.map((x, i) => (x.on < 0 ? i : -1)).filter((i) => i >= 0);
    if (free && left.length) { D.reroll(s, left); placeAll(s); }
  }
  if (s.phase === 'fight' && D.cls(s.cls).aim) aimLeft(s);
  if (s.phase === 'fight') D.endTurn(s);
}

function pickRoom(s) {
  const m = D.mapOf(s), ch = D.choices(s);
  const low = s.hp < s.maxHp * 0.5, strong = s.hp >= s.maxHp * 0.7;
  const rank = (n) => ({ rest: low ? 0 : s.gold >= D.UP_COST ? 1.6 : 4, chest: s.keys > 0 ? 1.5 : 6, elite: strong ? 1 : 5, fight: 2, boss: 2 })[m.types[n]];
  return ch.slice().sort((a, b) => rank(a) - rank(b))[0];
}

function pickOffer(s) {
  const o = s.offer, low = s.hp < s.maxHp * 0.6;
  const rank = (x) => {
    if (x.t === 'rest') return low ? 0 : 5;
    if (x.t === 'train') return 4;
    if (x.t === 'die') return 0.5;
    if (x.t === 'meal') return low ? 0.8 : 4;
    if (x.t === 'gear') return s.gear.length < D.MAX_GEAR ? (x.up ? 0.8 : 1) : 9;
    if (x.t === 'reroll') return 1.2;
    if (x.t === 'art') return 0.9;
    if (x.t === 'up') return x.cost && s.gold < x.cost ? 9 : 2;
    if (x.t === 'heart') return 3;
    return 9;
  };
  if (!o.length) return -1;
  let i = 0;
  o.forEach((x, k) => { if (rank(x) < rank(o[i])) i = k; });
  return rank(o[i]) >= 9 ? -1 : i;
}

// One run with the bot. Returns { won, floor, score, turns }.
function bot(code) {
  const s = D.newRun(code);
  for (let step = 0; step < 2000 && s.phase !== 'over'; step++) {
    if (s.phase === 'map') D.enter(s, pickRoom(s));
    else if (s.phase === 'fight') playTurn(s);
    else D.take(s, pickOffer(s));
  }
  return { won: !!(s.over && s.over.won), floor: s.floor, score: D.score(s).total, turns: s.turns, s };
}

// level: 0-5 (6 = Zen); codes R<level>-00000 .. on. w: a weapon letter (S, D, L, F: rules 2) or none (old codes).
function sim(n, from, level, w) {
  const out = { runs: n, won: 0, reach: [0, 0, 0, 0], clear: [0, 0, 0], score: 0, turns: 0 };
  for (let i = 0; i < n; i++) {
    const r = bot('R' + D.LEVELS[level || 0].ch + (w || '') + '-' + String((from || 0) + i).padStart(5, '0'));
    if (r.won) out.won++;
    out.reach[r.floor]++;
    for (let f = 1; f <= 3; f++) if (r.floor > f || r.won) out.clear[f - 1]++;
    out.score += r.score;
    out.turns += r.turns;
  }
  out.winPct = Math.round(out.won / n * 1000) / 10;
  out.clearPct = out.clear.map((c) => Math.round(c / n * 1000) / 10);
  out.avgScore = Math.round(out.score / n);
  out.avgTurns = Math.round(out.turns / n);
  return out;
}

module.exports = { bot, sim, best, value, playTurn };
if (require.main === module) {
  const n = +process.argv[2] || 500, lv = process.argv[3] != null ? +process.argv[3] : 0, w = (process.argv[4] || '').toUpperCase();
  const t = Date.now();
  console.log(JSON.stringify(sim(n, 0, lv, w), null, 1), (Date.now() - t) + ' ms');
}
