// Pip Parade casual-player balance (v1.187.0; design offline-apps-design/pipparade/cq-mechanics). Not shipped. One process.
// NORELAY=1 / NODRAIN=1 turn Relay / Tick back off (the 'before' tables). CHARM=light|bottle. BOT=fair (pipparade-bot.js) | casual (pipparade-casual.js).
// node study.js N base [stages]      fresh / gen / ans at world level, the given bot
// node study.js N career [players]   a first-time casual player's career: plays per stage, days, level on arrival
// node study.js N search [stages]    every party x skill set at the world's level (40 runs is enough for a ranking)
const PQ = require('../games/pipparade/hard.js'); // PQ with Hard (v1.194.0)
require('../games/pipparade/gauntlet.js');
const MODE = process.env.HARD ? { hard: 1 } : null; // HARD=1: play the Hard stages
if (process.env.NORELAY) PQ.RELAY.t = 0; // the 'before' tables: no Relay
if (process.env.NODRAIN) for (const k in PQ.DRAIN) PQ.DRAIN[k] = 0; // and no Tick back
if (process.env.BOTTLE) PQ.CHARMS.bottle.v = process.env.BOTTLE.split(',').map(Number); // try Warm Bottle numbers: heal,shield,clean
// SET='FOES.spring.big.n=40;STAGES.19.hp=1.9;DRAIN.peg0=2': try numbers without editing the engine
(process.env.SET || '').split(';').filter(Boolean).forEach((x) => { const [k, v] = x.split('='), p = k.split('.'); let o = PQ; while (p.length > 1) o = o[p.shift()]; o[p[0]] = isNaN(+v) ? JSON.parse(v) : +v; });
if (process.env.LEVELS) { const L = process.env.LEVELS.split(',').map(Number); PQ.LEVELS.length = 0; L.forEach((x) => PQ.LEVELS.push(x)); } // try a level curve
if (process.env.NOTRICK) PQ.TRICK.lv = 99;
const fair = require('./pipparade-bot.js');
const casual = require('./pipparade-casual.js');
const BOT = process.env.BOT || 'casual', CHARM = process.env.CHARM || 'light';
const GEN = { pip: 1, peg: 0, brew: 0 }, FIRST = { pip: 0, peg: 0, brew: 0 };
const ANS = { 0: { tuff: 0, pip: 1, brew: 0 }, 1: { pip: 1, zap: 1, brew: 0 }, 2: { pip: 1, nip: 0, brew: 0 }, 3: { tuff: 0, pip: 1, brew: 0 }, 4: { pip: 1, peg: 0, brew: 0 } };
const SMART = { fort: 1, cube: 1 }; // charms a player saves for a red bar

function play(stage, seed, sk, lv, charm, who, cap) {
  const party = Object.keys(sk), S = PQ.newRun(stage, charm || CHARM, seed, party, lv, sk, cap || null, null, play.mode || MODE);
  const mem = {}; let look = 0, next = who === 'fair' ? 0.5 : casual.look(S);
  while (S.phase !== 'won' && S.phase !== 'lost' && S.t < 600) {
    PQ.tick(S); S.fx.length = 0;
    if ((look += PQ.TICK) >= next - 1e-9) {
      look = 0; next = who === 'fair' ? 0.5 : casual.look(S);
      const full = S.meter >= PQ.METER, wind = PQ.live(S).some((f) => f.wind > 0 && !f.blk);
      let hold = false;
      if (full && SMART[S.charm]) { // fort / cube: fair waits for a red bar; casual uses it on a red bar it saw, or by chance
        const want = who === 'fair' ? wind : (wind && PQ.live(S).some((f) => f.wind > 0 && mem[f.uid + ':' + f.big])) || Math.random() < 0.1;
        hold = !want;
      }
      if (hold) S.meter = PQ.METER - 1; // the bot plays its blocks while the charm waits
      let a = who === 'fair' ? fair(S, PQ) : casual(S, PQ, mem);
      if (hold) S.meter = PQ.METER;
      if (full && SMART[S.charm] && !hold) a = { charm: 1 };
      if (a && a.charm) PQ.useCharm(S); else if (a) PQ.tap(S, a.tap);
      S.fx.length = 0;
    }
  }
  return S;
}
// plays an already made run to its end with a bot (the Gauntlet)
function playRun(S, who) {
  const mem = {}; let look = 0, next = who === 'fair' ? 0.5 : casual.look(S);
  while (S.phase !== 'won' && S.phase !== 'lost' && S.t < 600) {
    PQ.tick(S); S.fx.length = 0;
    if ((look += PQ.TICK) >= next - 1e-9) { look = 0; next = who === 'fair' ? 0.5 : casual.look(S); const a = who === 'fair' ? fair(S, PQ) : casual(S, PQ, mem); if (a && a.charm) PQ.useCharm(S); else if (a) PQ.tap(S, a.tap); S.fx.length = 0; }
  }
  return S;
}
function rate(st, N, sk, L, charm, who, cap) {
  const lv = typeof L === 'object' ? L : Object.fromEntries(Object.keys(sk).map((id) => [id, L]));
  let w = 0; for (let i = 0; i < N; i++) if (play(st, 1000 + i * 7919, sk, lv, charm, who || BOT, cap).phase === 'won') w++;
  return 100 * w / N;
}
// TLV='15:6,16:6': play those stages at that level instead of the world's (e.g. the level players arrive with)
const TLV = Object.fromEntries((process.env.TLV || '').split(',').filter(Boolean).map((x) => x.split(':').map(Number)));
const wl = (st, d) => TLV[st] != null ? TLV[st] : Math.min(PQ.LEVELS.length, PQ.WORLDS[PQ.STAGES[st].w].lv + (d || 0));
const label = (st) => { const s = PQ.STAGES[st]; return ((s.w + 1) + '.' + s.n + ' ' + s.name).padEnd(20); };
function stagesArg(a, def) { if (!a) return def; return a.split(',').flatMap((x) => { const m = x.split('-').map(Number); if (m.length === 2) { const o = []; for (let i = m[0]; i <= m[1]; i++) o.push(i); return o; } return [m[0]]; }); }
const N = +process.argv[2] || 200, mode = process.argv[3] || 'base';

if (mode === 'base') {
  const sts = stagesArg(process.argv[4], [...Array(25).keys()]);
  console.log(`${N} runs, bot ${BOT}, charm ${CHARM}, relay ${PQ.RELAY.t ? 'on' : 'off'} tick back ${PQ.DRAIN.peg0 ? 'on' : 'off'}`);
  console.log('stage                lv  first1  gen1  first@lv gen@lv  ans@lv');
  for (const st of sts) {
    const L = wl(st), w = PQ.STAGES[st].w;
    const r = [rate(st, N, FIRST, 1), rate(st, N, GEN, 1), rate(st, N, FIRST, L), rate(st, N, GEN, L), rate(st, N, ANS[w], L)];
    console.log(label(st) + String(L).padStart(3) + r.map((x) => x.toFixed(0).padStart(7)).join(''));
  }
} else if (mode === 'charms') { // each charm on the bosses, gen and ans at world level
  const sts = stagesArg(process.argv[4], [4, 9, 14, 19, 24]);
  const cs = (process.env.CHARMS || Object.keys(PQ.CHARMS).join(',')).split(',');
  console.log(`${N} runs, bot ${BOT}. gen / ans at the world's level, each charm`);
  for (const st of sts) { const L = wl(st), w = PQ.STAGES[st].w;
    console.log(label(st) + ' Lv ' + L + ': ' + cs.map((c) => c + ' ' + rate(st, N, GEN, L, c).toFixed(0) + '/' + rate(st, N, ANS[w], L, c).toFixed(0)).join('  ')); }
} else if (mode === 'search') {
  const sts = stagesArg(process.argv[4], [19]), A = PQ.ALL;
  for (const st of sts) {
    const L = wl(st), rows = [];
    for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) for (let m = 0; m < 27; m++) {
      const party = [A[a], A[b], A[c]], ks = [m % 3, Math.floor(m / 3) % 3, Math.floor(m / 9)];
      if (ks.some((k) => !PQ.skillOpen(L, k))) continue;
      const sk = Object.fromEntries(party.map((id, i) => [id, ks[i]])); rows.push({ sk, won: rate(st, N, sk, L) });
    }
    rows.sort((x, y) => y.won - x.won);
    const top = rows[0].won, good = rows.filter((r) => r.won >= Math.max(50, top - 10));
    const tag = (sk) => Object.keys(sk).map((id) => PQ.HEROES[id].name + ' ' + PQ.HEROES[id].sk[sk[id]].name).join(' + ');
    console.log(`${label(st)} Lv ${L} (${BOT}, ${CHARM}, relay ${PQ.RELAY.t ? 'on' : 'off'}): ${rows.length} sets, best ${top.toFixed(0)}, good ${good.length}, parties among good ${new Set(good.map((r) => Object.keys(r.sk).join())).size}, median ${rows[rows.length >> 1].won.toFixed(0)}`);
    rows.slice(0, 6).forEach((r) => console.log('   ' + r.won.toFixed(0).padStart(4) + '  ' + tag(r.sk)));
    const by = {}; rows.forEach((r) => { const k = Object.keys(r.sk).join('+'); if (!(k in by) || r.won > by[k]) by[k] = r.won; });
    const ok = Object.entries(by).filter(([, v]) => v >= 50).sort((a, b) => b[1] - a[1]);
    console.log('   parties with a set at 50%+: ' + ok.length + ' (' + ok.map(([k, v]) => k + ' ' + v.toFixed(0)).join(', ') + ')');
  }
} else if (mode === 'tune') { // one factor per stage (foe HP and hit x f) so the casual first party hits TARGET at the world's level
  const T = (process.env.TARGET || '90,85,80,75,55').split(',').map(Number), sts = stagesArg(process.argv[4], [0, 1, 2, 3, 4]);
  for (const st of sts) {
    const S0 = PQ.STAGES[st], hp0 = S0.hp, hit0 = S0.hit, L = wl(st), t = T[S0.n - 1], sk = S0.n === 5 ? GEN : FIRST;
    let lo = 0.3, hi = +process.env.HI || 1.5;
    for (let k = 0; k < 8; k++) { const f = (lo + hi) / 2; S0.hp = hp0 * f; S0.hit = hit0 * f; if (rate(st, N, sk, L) > t) lo = f; else hi = f; }
    const f = (lo + hi) / 2; S0.hp = hp0 * f; S0.hit = hit0 * f; const now = rate(st, N, sk, L), fr = rate(st, N, ANS[S0.w], L);
    console.log(label(st) + ` f ${f.toFixed(2)}: hp ${hp0} -> ${(hp0 * f).toFixed(2)}, hit ${hit0} -> ${(hit0 * f).toFixed(2)}; casual ${S0.n === 5 ? 'gen' : 'first'} ${now.toFixed(0)}% (target ${t}), casual ans ${fr.toFixed(0)}%`);
    S0.hp = hp0; S0.hit = hit0;
  }
} else if (mode === 'hardtune') { // per Hard stage: one factor HARD.s[st] so the better good party (answer or generalist), casual, at Lv HLV (8) wins TARGET (50)
  const HL = +process.env.HLV || 8, T = +process.env.TARGET || 50, sts = stagesArg(process.argv[4], [...Array(25).keys()]);
  play.mode = { hard: 1 };
  for (const st of sts) {
    const w = PQ.STAGES[st].w; let lo = 0.2, hi = 3;
    for (let k = 0; k < 8; k++) { const f = (lo + hi) / 2; PQ.HARD.s[st] = f; if (Math.max(rate(st, N, ANS[w], HL), rate(st, N, GEN, HL)) > T) lo = f; else hi = f; } // the better of the two good parties
    PQ.HARD.s[st] = +((lo + hi) / 2).toFixed(2);
    console.log(label(st) + ' s ' + PQ.HARD.s[st] + ': answer ' + rate(st, N, ANS[w], HL).toFixed(0) + ', generalist ' + rate(st, N, GEN, HL).toFixed(0));
  }
} else if (mode === 'gaunt') { // N Gauntlet runs at Lv GLV (8): how often each party reaches boss 2, 3, 4 and clears all 4
  const GL = +process.env.GLV || 8, sets = JSON.parse(process.env.SETS || JSON.stringify({ gen: GEN, 'wall+shot': { tuff: 1, peg: 0, brew: 0 }, 'tank': { tuff: 0, pip: 1, brew: 0 } }));
  for (const [tag, sk] of Object.entries(sets)) {
    const party = Object.keys(sk), lv = Object.fromEntries(party.map((id) => [id, GL])), reach = [0, 0, 0, 0, 0];
    for (let i = 0; i < N; i++) {
      let S = null, k = 0;
      play.start = (st, seed) => PQ.gauntStart(CHARM, seed, party, lv, sk, null, null);
      S = playRun(PQ.gauntStart(CHARM, 1000 + i * 7919, party, lv, sk, null, null), BOT);
      while (S.phase === 'won' && k < 3) { k++; S = playRun(PQ.gauntNext(S, 77 + i * 31 + k), BOT); }
      const beaten = S.phase === 'won' ? k + 1 : k; for (let b = 0; b <= beaten; b++) reach[b]++;
    }
    console.log(tag.padEnd(10) + ' Lv ' + GL + ': reach boss 2 ' + (100 * reach[1] / N).toFixed(0) + '%, boss 3 ' + (100 * reach[2] / N).toFixed(0) + '%, boss 4 ' + (100 * reach[3] / N).toFixed(0) + '%, all 4 ' + (100 * reach[4] / N).toFixed(0) + '%');
  }
} else if (mode === 'career') {
  // A first-time casual player, P players (seeds). 10 plays a day. Plays the next stage; after 2 losses in a row there,
  // replays its won stages not played today (full XP), highest first, then tries again. Default skills (skill 1 each);
  // 'learner' (LEARN=1) switches to the world's answer party after 3 losses on a boss, if those heroes are open.
  // XP as shipped: a stage's first play today gives full XP (win or loss), later ones +1; the bench gets half. No gear.
  const P = +process.argv[4] || 20, LEARN = +process.env.LEARN || 0, DAYCAP = 10;
  const out = []; // per stage: plays to clear, days, party level on arrival
  for (let p = 0; p < P; p++) {
    const xp = { pip: 0, peg: 0, brew: 0, zap: 0, nip: 0, tuff: 0 }; let stars = {}, day = 0, cleared = -1, seed = 77 + p * 104729, totalPlays = 0;
    const lvOf = (id) => PQ.levelOf(xp[id]);
    const open = () => { const t = Object.values(stars).reduce((a, b) => a + b, 0); return PQ.ALL.filter((id) => PQ.UNLOCK[id] <= t); };
    while (cleared < 24 && day < 120) {
      day++; const played = new Set(), won = new Set(); let plays = 0, lossRow = 0;
      while (plays < DAYCAP && cleared < 24) {
        let st = cleared + 1;
        if (lossRow >= 2) { const back = [...Array(cleared + 1).keys()].reverse().find((s) => !played.has(s)); if (back != null) st = back; else lossRow = 0; }
        const w = PQ.STAGES[st].w, boss = PQ.STAGES[st].n === 5;
        const fails = (out[p * 25 + st] || {}).plays || 0;
        let sk = FIRST; if (LEARN && boss && fails >= 3 && Object.keys(ANS[w]).every((id) => open().includes(id))) sk = ANS[w];
        else if (LEARN && w > 0) sk = GEN;
        const party = Object.keys(sk), lv = Object.fromEntries(party.map((id) => [id, lvOf(id)]));
        const S = play(st, seed++, Object.fromEntries(party.map((id) => [id, PQ.skillOpen(lv[id], sk[id]) ? sk[id] : 0])), lv, 'light', 'casual');
        plays++; totalPlays++;
        const o = out[p * 25 + st] = out[p * 25 + st] || { plays: 0, day0: day, lv: Math.round(party.reduce((a, id) => a + lv[id], 0) / 3 * 10) / 10 };
        if (st === cleared + 1) o.plays++;
        const win = S.phase === 'won'; let g = PQ.xpGain(S);
        if (win ? won.has(st) : played.has(st)) g = 1;
        played.add(st); if (win) won.add(st);
        party.forEach((id) => { xp[id] += g; }); open().filter((id) => !party.includes(id)).forEach((id) => { xp[id] += Math.floor(g * PQ.BENCH); });
        if (win) { stars[st] = Math.max(stars[st] || 0, S.stars); if (st === cleared + 1) { cleared = st; o.days = day - o.day0 + 1; lossRow = 0; } }
        else if (st === cleared + 1) lossRow++;
      }
    }
  }
  console.log(`career: ${P} casual players, 10 plays a day, learner ${LEARN}, relay ${PQ.RELAY.t ? 'on' : 'off'} tick back ${PQ.DRAIN.peg0 ? 'on' : 'off'}`);
  console.log('stage                  tries(avg) tries(max)  days(avg)  lv on arrival  stuck(>30 days)');
  for (let st = 0; st < 25; st++) {
    const rows = []; for (let p = 0; p < P; p++) if (out[p * 25 + st]) rows.push(out[p * 25 + st]);
    if (!rows.length) { console.log(label(st) + '   never reached'); continue; }
    const done = rows.filter((r) => r.days), avg = (k, rs) => rs.reduce((a, r) => a + r[k], 0) / Math.max(1, rs.length);
    console.log(label(st) + avg('plays', rows).toFixed(1).padStart(10) + String(Math.max(...rows.map((r) => r.plays))).padStart(11) + avg('days', done).toFixed(1).padStart(11) + avg('lv', rows).toFixed(1).padStart(14) + String(rows.length - done.length).padStart(14));
  }
}
