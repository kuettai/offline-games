// Pip Parade worlds balance (v1.175.0; design offline-apps-design/block-quest/worlds). One process (lean).
// node tools/pipparade-worlds-sim.js [runs=200] [mode=table] [stages=0-24]
//   table:  per stage, won% for: fresh (first party, Lv 1, no gear), gen (the generalist party at the world's level, no gear),
//           gen+2 (2 levels up), ans (the world's answer party at its level), ans+gear (with the world's counter gear at +2).
//   search: every party x 27 skill sets at the world's level, no gear, on the given stages (default the 5 bosses):
//           the top sets, how many 'good' answers (within 10 points of the best and over 50%), and which set is best where.
//   answers: the answer parties and gear (ANS below) on each stage, to fill the counter matrix.
// Charm: Night Light. Every skill counts as open at the world's level only if the level opens it (PQ.SK_LV).
const PQ = require('../games/pipparade/pipparade.js');
const GR = require('../games/pipparade/gear.js');
const bot = require('./pipparade-bot.js');
const { play } = require('./pipparade-sim.js');

const GEN = { pip: 1, peg: 0, brew: 0 }; // the generalist: Pip Guard, Peg Shot, Brew Sip
// Each world's answers (the design's counter matrix): a party + skills, and its counter gear.
const ANS = {
  0: [{ tag: 'tank', p: { tuff: 0, pip: 1, brew: 0 } }, { tag: 'rogue', p: { pip: 1, nip: 0, brew: 0 } }],
  1: [{ tag: 'spell', p: { pip: 1, zap: 1, brew: 0 } }, { tag: 'tank', p: { tuff: 0, pip: 1, brew: 0 } }],
  2: [{ tag: 'physical', p: { pip: 1, nip: 0, brew: 0 } }, { tag: 'tank', p: { tuff: 0, pip: 1, brew: 0 } }],
  3: [{ tag: 'two front', p: { tuff: 0, pip: 1, brew: 0 } }, { tag: 'reach', p: { pip: 1, peg: 0, brew: 0 } }],
  4: [{ tag: 'reach', p: { pip: 1, peg: 0, brew: 0 } }, { tag: 'clean all', p: { pip: 1, peg: 0, brew: 2 } }, { tag: 'wall+shot', p: { tuff: 1, peg: 0, brew: 0 } }]
};
const GEAR = { 0: [], 1: ['mitt', 'glow'], 2: ['cap', 'file'], 3: ['boot', 'glow'], 4: ['mask', 'soap'] };

function gearFor(party, items) { // items at +2: trinkets on the back heroes first, tools on the front
  const g = GR.blank(), sorted = party.slice().sort((a, b) => PQ.HEROES[b].role - PQ.HEROES[a].role);
  sorted.forEach((h) => { g.on[h] = [null, null]; });
  const tr = sorted.slice(), to = sorted.slice().reverse();
  items.forEach((id) => { g.own[id] = 2; const it = GR.ITEMS[id], list = it.slot === 'tool' ? to : tr; const h = list.find((x) => !g.on[x][GR.slotOf(id)] && GR.fits(id, x));
    if (h) g.on[h][GR.slotOf(id)] = id; });
  return g;
}
function rate(st, N, p, L, items) {
  const party = Object.keys(p), lv = Object.fromEntries(party.map((id) => [id, L]));
  const gear = items && items.length ? GR.stats(gearFor(party, items), party, p) : null;
  let w = 0;
  for (let i = 0; i < N; i++) { const S = playG(st, 1000 + i * 7919, party, lv, p, gear); if (S.phase === 'won') w++; }
  return 100 * w / N;
}
function playG(stage, seed, party, lv, sk, gear) { // play() with gear (pipparade-sim's play has no gear argument)
  const S = PQ.newRun(stage, 'light', seed, party, lv, sk, null, gear);
  let look = 0;
  while (S.phase !== 'won' && S.phase !== 'lost' && S.t < 600) {
    PQ.tick(S); S.fx.length = 0;
    if ((look += PQ.TICK) >= 0.5 - 1e-9) { look = 0; const a = bot(S, PQ); if (a && a.charm) PQ.useCharm(S); else if (a) PQ.tap(S, a.tap); S.fx.length = 0; }
  }
  return S;
}
function lvOfWorld(st, d) { return Math.min(PQ.LEVELS.length, PQ.WORLDS[PQ.STAGES[st].w].lv + (d || 0)); }
function stagesArg(a, def) {
  if (!a) return def;
  return a.split(',').flatMap((x) => { const m = x.split('-').map(Number); if (m.length === 2) { const o = []; for (let i = m[0]; i <= m[1]; i++) o.push(i); return o; } return [m[0]]; });
}
const label = (st) => { const s = PQ.STAGES[st]; return (s.w + 1) + '.' + s.n + ' ' + s.name; };
const traitTag = (st) => { const t = PQ.traits(st); return [t.el, t.weak && 'weak ' + t.weak, t.back && 'back', t.boss, ...t.st].filter(Boolean).join(' '); };
module.exports = { rate, gearFor, ANS, GEAR, GEN, playG };
if (require.main === module) {
  const N = +process.argv[2] || 200, mode = process.argv[3] || 'table';
  if (mode === 'table') {
    const sts = stagesArg(process.argv[4], [...Array(25).keys()]);
    console.log(`${N} runs. fresh = Pip Guard, Peg Shot, Brew Sip at Lv 1, no gear. gen = the same at the world's level. ans = the world's first answer party; +gear = its counter gear at +2.`);
    console.log('stage                    lv  fresh   gen  gen+2   ans  ans+gear  traits');
    for (const st of sts) {
      const w = PQ.STAGES[st].w, L = lvOfWorld(st), a = ANS[w][0];
      const r = [rate(st, N, GEN, 1), rate(st, N, GEN, L), rate(st, N, GEN, lvOfWorld(st, 2)), rate(st, N, a.p, L), rate(st, N, a.p, L, GEAR[w])];
      console.log(label(st).padEnd(24) + String(L).padStart(3) + r.map((x) => x.toFixed(0).padStart(6)).join('') + '    ' + traitTag(st));
    }
  } else if (mode === 'answers') {
    const sts = stagesArg(process.argv[4], [4, 9, 14, 19, 24]);
    for (const st of sts) {
      const w = PQ.STAGES[st].w, L = lvOfWorld(st);
      const row = [['gen', GEN, []], ['gen+gear', GEN, GEAR[w]], ...ANS[w].map((a) => [a.tag, a.p, []]), ...ANS[w].map((a) => [a.tag + '+gear', a.p, GEAR[w]])];
      console.log(label(st).padEnd(22) + ' Lv ' + L + ': ' + row.map(([t, p, g]) => t + ' ' + rate(st, N, p, L, g).toFixed(0)).join(' | '));
    }
  } else if (mode === 'tune') {
    // Finds one factor per stage (foe HP and hit both x f) that puts the generalist at the world's level on TARGET[n].
    // Prints the new [hp, hit] to paste into STAGES. A tuning aid only: the tables above are the check.
    const TARGET = (process.env.TARGET || '85,80,75,70,30').split(',').map(Number);
    const sts = stagesArg(process.argv[4], [...Array(25).keys()]);
    for (const st of sts) {
      // boss stages: the world's first answer at its level is put on BOSS_T (the generalist falls where it falls)
      const S0 = PQ.STAGES[st], hp0 = S0.hp, hit0 = S0.hit, L = lvOfWorld(st), boss = S0.n === 5, t = boss ? +(process.env.BOSS_T || 72) : TARGET[S0.n - 1];
      const P = boss ? ANS[S0.w][0].p : GEN;
      let lo = 0.3, hi = 4;
      for (let k = 0; k < 9; k++) { const f = (lo + hi) / 2; S0.hp = hp0 * f; S0.hit = hit0 * f; if (rate(st, N, P, L) > t) lo = f; else hi = f; }
      const f = (lo + hi) / 2; S0.hp = +(hp0 * f).toFixed(2); S0.hit = +(hit0 * f).toFixed(2);
      console.log(label(st).padEnd(24) + ` f ${f.toFixed(2)} -> hp ${S0.hp}, hit ${S0.hit}: ${boss ? ANS[S0.w][0].tag : 'gen'} ${rate(st, N, P, L).toFixed(0)}% (target ${t}), gen ${rate(st, N, GEN, L).toFixed(0)}%`);
    }
  } else if (mode === 'power') {
    // Power: the hardest the stage can get (foe HP and hit x f) before a set drops under 50%. 1.00 = the stage as tuned.
    // A set is an answer when its power is clearly over the generalist's (+0.08 or more).
    const sts = stagesArg(process.argv[4], [4, 9, 14, 19, 24]);
    const extra = JSON.parse(process.env.SETS || '{}');
    for (const st of sts) {
      const S0 = PQ.STAGES[st], hp0 = S0.hp, hit0 = S0.hit, L = lvOfWorld(st), w = S0.w;
      const sets = [['gen', GEN, [], L], ['gen+2 lv', GEN, [], lvOfWorld(st, 2)], ['gen+gear', GEN, GEAR[w], L], ...ANS[w].map((a) => [a.tag, a.p, [], L]), [ANS[w][0].tag + '+gear', ANS[w][0].p, GEAR[w], L], ...Object.entries(extra).map(([k, p]) => [k, p, [], L])];
      const row = sets.map(([t, p, g, lv]) => {
        let lo = 0.4, hi = 1.8;
        for (let k = 0; k < 7; k++) { const f = (lo + hi) / 2; S0.hp = hp0 * f; S0.hit = hit0 * f; if (rate(st, N, p, lv, g) >= 50) lo = f; else hi = f; }
        S0.hp = hp0; S0.hit = hit0; return t + ' ' + ((lo + hi) / 2).toFixed(2);
      });
      console.log(label(st).padEnd(22) + ' Lv ' + L + ': ' + row.join(' | '));
    }
  } else if (mode === 'search') {
    const sts = stagesArg(process.argv[4], [4, 9, 14, 19, 24]), A = PQ.ALL, best = {};
    for (const st of sts) {
      const L = lvOfWorld(st), rows = [];
      for (let a = 0; a < A.length; a++) for (let b = a + 1; b < A.length; b++) for (let c = b + 1; c < A.length; c++) {
        const party = [A[a], A[b], A[c]];
        for (let m = 0; m < 27; m++) {
          const ks = [m % 3, Math.floor(m / 3) % 3, Math.floor(m / 9)];
          if (ks.some((k) => !PQ.skillOpen(L, k))) continue;
          const p = Object.fromEntries(party.map((id, i) => [id, ks[i]]));
          rows.push({ p, won: rate(st, N, p, L) });
        }
      }
      rows.sort((x, y) => y.won - x.won);
      const top = rows[0].won, good = rows.filter((r) => r.won >= Math.max(50, top - 10));
      const tag = (p) => Object.keys(p).map((id) => PQ.HEROES[id].sk[p[id]].name).join('+');
      console.log(`${label(st)} Lv ${L}: ${rows.length} sets, best ${top.toFixed(0)}%, good (>=50 and within 10): ${good.length}, parties among them: ${new Set(good.map((r) => Object.keys(r.p).join())).size}, median ${rows[rows.length >> 1].won.toFixed(0)}%`);
      rows.slice(0, 6).forEach((r) => console.log('   ' + r.won.toFixed(0).padStart(4) + '%  ' + tag(r.p)));
      good.forEach((r) => { const k = tag(r.p); best[k] = (best[k] || 0) + 1; });
    }
    const most = Object.entries(best).sort((a, b) => b[1] - a[1]).slice(0, 8);
    console.log('sets good on the most stages: ' + most.map(([k, n]) => k + ' ' + n).join(', '));
  }
}
