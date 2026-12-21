// Pip Parade balance: the bot plays each stage with each charm.
// node tools/pipparade-sim.js [runs=200] [party] [level=1]   CAP=<hero id> crowns a Captain (if in the party and level >= PQ.CAP.lv);
//   CAP=each: the first party table with no Captain and each Captain (party from the list or bot).
//   party: pip:0,peg:0,brew:0 (hero:skill) | bot (bot.pick, every hero open) | best (the bot's best pick: the top of a search on
//   other seeds) | search (every party x every skill set, Night Light)
//   Stats are at the given level; every skill counts as open (the balance cap), except with a hero:skill list.
// Targets (level 1): stage 1 85-95 % and boss 40-60 % for the best pick; no party + skills over ~75 % on the boss.
const PQ = require('../games/pipparade/pipparade.js');
const bot = require('./pipparade-bot.js');
function play(stage, charm, seed, party, lv, sk, cap) {
  const S = PQ.newRun(stage, charm, seed, party, lv, sk, cap);
  let look = 0;
  while (S.phase !== 'won' && S.phase !== 'lost' && S.t < 600) {
    PQ.tick(S); S.fx.length = 0;
    if ((look += PQ.TICK) >= 0.5 - 1e-9) {
      look = 0;
      const a = bot(S, PQ);
      if (a && a.charm) PQ.useCharm(S); else if (a) PQ.tap(S, a.tap);
      S.fx.length = 0;
    }
  }
  return S;
}
function rate(stage, charm, N, party, lv, sk, seed0, cap) {
  let w = 0, s = 0, t = 0, b = 0, k = 0;
  if (cap === undefined) cap = process.env.CAP && process.env.CAP !== 'each' ? process.env.CAP : null;
  for (let i = 0; i < N; i++) { const S = play(stage, charm, (seed0 || 1000) + i * 7919, party, lv, sk, cap); if (S.phase === 'won') { w++; s += S.stars; } t += S.t; b += S.blocks; k += S.bigs; }
  return { won: 100 * w / N, stars: w ? s / w : 0, secs: t / N, blocked: k ? 100 * b / k : 0 };
}
const lvOf = (party, L) => Object.fromEntries(party.map((id) => [id, L]));
const tag = (party, sk) => party.map((id) => id + ':' + PQ.HEROES[id].sk[sk[id] || 0].name).join(' ');
function search(stage, N, L, seed0) { // every party and skill set; returns rows sorted by won%
  const A = PQ.ALL, rows = [];
  for (let a = 0; a < A.length; a++) for (let b = a + 1; b < A.length; b++) for (let c = b + 1; c < A.length; c++) {
    const party = [A[a], A[b], A[c]];
    for (let m = 0; m < 27; m++) {
      const sk = { [party[0]]: m % 3, [party[1]]: Math.floor(m / 3) % 3, [party[2]]: Math.floor(m / 9) };
      rows.push({ party, sk, won: rate(stage, 'light', N, party, lvOf(party, L), sk, seed0).won });
    }
  }
  return rows.sort((x, y) => y.won - x.won);
}
if (require.main === module) {
  const N = +process.argv[2] || 200, P = process.argv[3] || 'pip:0,peg:0,brew:0', L = +process.argv[4] || 1;
  const listed = /:/.test(P);
  if (!listed) PQ.SK_LV.fill(1); // every skill open
  if (P === 'search') {
    for (const st of (process.env.STAGES || '0,4').split(',').map(Number)) {
      const rows = search(st, N, L), over = rows.filter((r) => r.won > 75).length;
      console.log(`stage ${st + 1} ${PQ.STAGES[st].name}: ${rows.length} party + skill sets, ${N} runs each, level ${L}. Over 75%: ${over}. Median ${rows[rows.length >> 1].won.toFixed(0)}%`);
      rows.slice(0, 8).forEach((r) => console.log('  ' + r.won.toFixed(0).padStart(4) + '%  ' + tag(r.party, r.sk)));
      const best = {}; rows.forEach((r) => { const k = r.party.join(','); if (!(k in best)) best[k] = r; });
      console.log('  best skill set per party: ' + Object.values(best).map((r) => r.party.join('+') + ' ' + r.won.toFixed(0)).join(', '));
    }
  } else {
    console.log(`party ${P}, level ${L}, ${N} runs${listed ? '' : ', all skills open'}`);
    console.log('stage           charm   won%  stars  secs  blocked%');
    for (let st = 0; st < PQ.STAGES.length; st++) {
      let party, sk;
      if (P === 'bot') ({ party, sk } = bot.pick(PQ.ALL, st, PQ, lvOf(PQ.ALL, L)));
      else if (P === 'best') ({ party, sk } = search(st, 40, L, 555)[0]); // picked on other seeds, then played on the test seeds
      else { party = P.split(',').map((x) => x.split(':')[0]); sk = Object.fromEntries(P.split(',').map((x) => [x.split(':')[0], +x.split(':')[1] || 0])); }
      if (process.env.CAP === 'each') { // won% with no Captain, then with each party hero as Captain
        for (const c of Object.keys(PQ.CHARMS)) console.log(`${st + 1} ${PQ.STAGES[st].name.padEnd(13)} ${c.padEnd(6)} ` + [null, ...party].map((cap) => (cap ? PQ.HEROES[cap].name : 'none') + ' ' + rate(st, c, N, party, lvOf(party, L), sk, 0, cap).won.toFixed(0)).join(' | ') + '  ' + tag(party, sk));
        continue;
      }
      for (const c of Object.keys(PQ.CHARMS)) {
        const r = rate(st, c, N, party, lvOf(party, L), sk);
        console.log(`${st + 1} ${PQ.STAGES[st].name.padEnd(13)} ${c.padEnd(6)} ${r.won.toFixed(1).padStart(5)}  ${r.stars.toFixed(2)}  ${r.secs.toFixed(0).padStart(4)}  ${r.blocked.toFixed(0).padStart(4)}  ${/^(bot|best)$/.test(P) ? tag(party, sk) : ''}`);
      }
    }
  }
}
module.exports = { play, rate, search };
