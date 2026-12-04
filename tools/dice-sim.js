// Dice Dungeon balance: a simple greedy bot plays many seeds (not shipped).
// Run: node tools/dice-sim.js [runs]   (tests/logic-dice.test.js uses bot() and sim())
const D = require('../games/dice/dice.js');

const clone = (o) => JSON.parse(JSON.stringify(o));

// How good a fight state looks for you right now.
function value(s) {
  if (s.phase !== 'fight') return s.phase === 'over' && !(s.over && s.over.won) ? -1e6 : 1e6;
  const f = s.fight, inc = D.incoming(f);
  return -f.hp * 1 + Math.min(f.pBlock, inc) * 1.1 + s.hp * 0.8 + f.burn * Math.min(3, f.hp / 5) + (f.stun ? D.intent(f).n * D.intent(f).x : 0);
}
const UTIL = { cleaver: 1, coin: 1, stone: 1 };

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

function playTurn(s) {
  for (let guard = 0; guard < 40 && s.phase === 'fight'; guard++) {
    const m = best(s, 1);
    if (!m || m.gain <= 0) break;
    D.place(s, m.d, m.c);
  }
  if (s.phase === 'fight') D.endTurn(s);
}

function pickRoom(s) {
  const m = D.mapOf(s), ch = D.choices(s);
  const low = s.hp < s.maxHp * 0.5;
  const rank = (n) => ({ rest: low ? 0 : 3, chest: 1, fight: 2, boss: 2 })[m.types[n]];
  return ch.slice().sort((a, b) => rank(a) - rank(b))[0];
}

function pickOffer(s) {
  const o = s.offer, low = s.hp < s.maxHp * 0.6;
  const rank = (x) => {
    if (x.t === 'rest') return low ? 0 : 5;
    if (x.t === 'die') return 0.5;
    if (x.t === 'meal') return low ? 0.8 : 4;
    if (x.t === 'gear') return s.gear.length < D.MAX_GEAR ? 1 : 9;
    if (x.t === 'up') return 2;
    if (x.t === 'heart') return 3;
    return 9;
  };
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

function sim(n, from) {
  const out = { runs: n, won: 0, reach: [0, 0, 0, 0], clear: [0, 0, 0], score: 0, turns: 0 };
  for (let i = 0; i < n; i++) {
    const r = bot('R-' + String((from || 0) + i).padStart(5, '0'));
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

module.exports = { bot, sim, best, value };
if (require.main === module) {
  const n = +process.argv[2] || 500;
  const t = Date.now();
  console.log(JSON.stringify(sim(n), null, 1), (Date.now() - t) + ' ms');
}
