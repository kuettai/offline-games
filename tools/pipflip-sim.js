// Pip Flip deck check (not shipped): our number table vs Flip-7-style n copies of n (0..12, one 0).
// node tools/pipflip-sim.js [solo runs] [bot games]
// Prints, for each deck: bust % on the next flip by numbers held; the mean round score of simple stay rules (one
// player, Spare and bonus cards count, other actions skipped) and the best; mean rounds to 150 with the real rules
// and bots (2 Hard bots; 4 Medium bots).
const E = require('../games/pipflip/pipflip.js');
const N = +process.argv[2] || 20000, G = +process.argv[3] || 300;
const OURS = E.COPIES.slice();
const DECKS = { ours: OURS, 'n of n': [1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] };
let seed = 7;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
function deck() { const d = E.fullDeck(); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; }
function score(h) { let s = h.nums.reduce((a, b) => a + b, 0); if (h.x2) s *= 2; s += h.plus; if (h.nums.length >= 7) s += 15; return s; }
function solo(stop) {
  const d = deck(), h = { nums: [], x2: false, plus: 0, spare: false };
  while (d.length) {
    if (h.nums.length >= 7) return { s: score(h), b: 0 };
    if (stop(h)) return { s: score(h), b: 0 };
    const c = d.pop();
    if (E.isNum(c)) {
      if (h.nums.includes(c)) { if (h.spare) { h.spare = false; continue; } return { s: 0, b: 1 }; }
      h.nums.push(c);
    } else if (c === 'spare') h.spare = true; else if (c === 'x2') h.x2 = true; else if (E.isMod(c)) h.plus += +c.slice(1);
  }
  return { s: score(h), b: 0 };
}
function mul(sd) { let a = sd >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function rounds(levels, sd) {
  const st = E.create(levels.map((l) => ({ bot: l })), { to: 150 }, sd), r = mul(sd);
  let busts = 0, goes = 0;
  for (let k = 0; k < 50000 && st.phase !== 'game'; k++) {
    if (st.phase === 'auto') E.step(st);
    else if (st.phase === 'round') { busts += st.hands.filter((h) => h.st === 'bust').length; goes += st.n; E.nextRound(st); }
    else E.doMove(st, E.botMove(st, r));
  }
  busts += st.hands.filter((h) => h.st === 'bust').length; goes += st.n;
  return { r: st.round, bust: busts / goes };
}
for (const [name, cp] of Object.entries(DECKS)) {
  cp.forEach((v, i) => { E.COPIES[i] = v; });
  const total = E.fullDeck().length;
  const tot = Array(8).fill(0), bust = Array(8).fill(0);
  for (let r = 0; r < N; r++) {
    const d = deck(), held = [];
    while (d.length && held.length < 7) {
      const c = d.pop(); if (!E.isNum(c)) continue;
      tot[held.length]++;
      if (held.includes(c)) { bust[held.length]++; break; }
      held.push(c);
    }
  }
  console.log(`\n${name}: copies ${cp.join(',')} = ${cp.reduce((a, b) => a + b, 0)} numbers, ${total} cards`);
  console.log('bust on the next flip, by numbers held: ' + [1, 2, 3, 4, 5, 6].map((k) => `${k}: ${(100 * bust[k] / tot[k]).toFixed(1)}%`).join(', '));
  const rules = {};
  for (let k = 2; k <= 6; k++) rules['stay at ' + k + ' cards'] = (h) => h.nums.length >= k;
  for (let p = 15; p <= 40; p += 5) rules['stay at ' + p + ' pts'] = (h) => score(h) >= p;
  rules['never stay'] = () => false;
  let best = null;
  const line = [];
  for (const [rn, f] of Object.entries(rules)) {
    let s = 0, b = 0; for (let r = 0; r < N; r++) { const o = solo(f); s += o.s; b += o.b; }
    const m = s / N; line.push(`${rn} ${m.toFixed(1)} (bust ${(100 * b / N).toFixed(0)}%)`);
    if (!best || m > best.m) best = { rn, m };
  }
  console.log('mean round score: ' + line.join('; '));
  console.log(`best: ${best.rn}, ${best.m.toFixed(1)} a round`);
  for (const lv of [['hard', 'hard'], ['medium', 'medium', 'medium', 'medium']]) {
    let r = 0, b = 0; for (let i = 0; i < G; i++) { const o = rounds(lv, 500 + i); r += o.r; b += o.bust; }
    console.log(`rounds to 150, ${lv.length} ${lv[0]} bots: ${(r / G).toFixed(1)} (busts ${(100 * b / G).toFixed(0)}% of player-rounds)`);
  }
}
OURS.forEach((v, i) => { E.COPIES[i] = v; });
