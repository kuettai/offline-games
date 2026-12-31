// Pip Suds sims with a human-like bot. Dev-only, not shipped.
// Run: node tools/pipsuds-sim.js [runs=100] [levels=1-30] [--endless]
// The bot tries 40 angles, mostly direct shots (a bank shot only when it "sees" one, 25% of turns), aims with
// about 3 degrees of error (5 on a bank), sometimes takes a so-so shot (12%), swaps only when the next bubble is
// clearly better, and never looks ahead. Prints win % and shots per level, and per band.
'use strict';
const P = require('../games/pipsuds/logic/game.js');
const G = P.Grid, S = P.Shot;

function gauss(st) { let u = 0, v = 0; while (!u) u = P.rnd(st); v = P.rnd(st); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

function value(g, deg, col) {
  const t = S.trace(g, deg), h = G.clone(g);
  G.set(h, t.r, t.c, col);
  const grp = G.group(h, t.r, t.c);
  let v;
  if (grp.length >= 3) {
    grp.forEach((p) => { h.rows[p[0]][p[1]] = -1; });
    v = 20 + grp.length * 2 + G.floating(h).length * 3;
  } else {
    v = (grp.length - 1) * 6 - (t.r + h.drop) * 0.6;
    if (t.r + h.drop >= G.LIMIT) v -= 50;
  }
  return { v, bank: t.bounces > 0, deg };
}

function choose(g, col, me) {
  const seeBank = P.rnd(me) < 0.25;
  const opts = [];
  for (let d = 12; d <= 168; d += 4) {
    const o = value(g, d, col);
    if (!o.bank || seeBank) opts.push(o);
  }
  if (!opts.length) for (let d = 12; d <= 168; d += 4) opts.push(value(g, d, col));
  opts.sort((a, b) => b.v - a.v);
  if (P.rnd(me) < 0.12) return opts[Math.min(opts.length - 1, 0 | (P.rnd(me) * 5))];
  return opts[0];
}

function play(st, me, log) {
  let guard = 0;
  while (!st.over && guard++ < 400) {
    let a = choose(st.g, st.cur, me);
    if (st.next !== st.cur) {
      const b = choose(st.g, st.next, me);
      if (b.v > a.v + 4 && P.rnd(me) < 0.6) { P.swap(st); a = b; }
    }
    const err = gauss(me) * (a.bank ? 5 : 3);
    P.shoot(st, a.deg + err);
  }
  return st;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const endless = args.includes('--endless');
  const nums = args.filter((a) => !a.startsWith('--'));
  const runs = +(nums[0] || 100);
  const [lo, hi] = (nums[1] || '1-30').split('-').map(Number);
  if (endless) {
    const sc = [];
    for (let i = 0; i < runs; i++) {
      const st = P.start({ mode: 'endless', hand: 1000 + i });
      const me = { rs: 77 + i };
      let n = 0;
      while (!st.over && n++ < 300) {
        const a = choose(st.g, st.cur, me);
        P.shoot(st, a.deg + gauss(me) * (a.bank ? 5 : 3));
      }
      sc.push([st.score, st.shots]);
    }
    sc.sort((a, b) => a[0] - b[0]);
    const q = (f) => sc[Math.floor(f * (sc.length - 1))];
    console.log('endless: runs', runs, 'score p10/p50/p90', q(0.1)[0], q(0.5)[0], q(0.9)[0], 'shots p50', q(0.5)[1]);
  } else {
    const band = {};
    for (let n = lo; n <= (hi || lo); n++) {
      let win = 0, shots = 0, stars = 0;
      for (let i = 0; i < runs; i++) {
        const st = play(P.start({ level: n, hand: 1000 + i }), { rs: 31 * n + i });
        if (st.over === 'win') { win++; shots += st.shots; stars += P.stars(st); }
      }
      const b = P.band(n).name;
      band[b] = band[b] || [0, 0];
      band[b][0] += win; band[b][1] += runs;
      console.log('L' + n, 'win', (100 * win / runs).toFixed(0) + '%', 'shots', win ? (shots / win).toFixed(1) : '-', 'stars', win ? (stars / win).toFixed(2) : '-', 'par', P.start({ level: n }).par);
    }
    Object.keys(band).forEach((b) => console.log('band', b, (100 * band[b][0] / band[b][1]).toFixed(0) + '%'));
  }
}
module.exports = { play, choose };
