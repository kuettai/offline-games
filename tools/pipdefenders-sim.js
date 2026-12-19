// Pip Defenders balance sim (not shipped): the greedy bot plays N seeds per hero x villain x mode.
//   node tools/pipdefenders-sim.js [N=200] [--jobs 2] [--hero tin,ninja] [--villain dust] [--mode std,exp]
// Prints one table: win %, average rounds, and how the losses ended (HP or mess).
// The same seeds give the same numbers for any --jobs.
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const path = require('path');

function cell(hero, villain, mode, from, to) {
  const { playGame } = require('./pipdefenders-bot.js');
  const o = { n: 0, win: 0, rounds: 0, hp: 0, mess: 0, other: 0 };
  for (let s = from; s < to; s++) {
    const r = playGame({ hero, villain, mode, seed: 1000 + s * 7919 });
    o.n++; o.rounds += r.rounds;
    if (r.win) o.win++; else if (/HP/.test(r.why)) o.hp++; else if (/mess/.test(r.why)) o.mess++; else o.other++;
  }
  return o;
}

if (!isMainThread) {
  const d = workerData; parentPort.postMessage(cell(d.hero, d.villain, d.mode, d.from, d.to));
} else {
  const args = process.argv.slice(2), opt = { jobs: 2 }, pos = [];
  for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i]; else pos.push(args[i]); }
  const N = +(pos[0] || 200), jobs = Math.max(1, Math.min(2, +opt.jobs || 2));
  const heroes = (opt.hero || 'tin,ninja,witch').split(','), vils = (opt.villain || 'dust,mildew').split(','), modes = (opt.mode || 'std,exp').split(',');
  const rows = [];
  heroes.forEach((h) => vils.forEach((v) => modes.forEach((m) => rows.push({ h, v, m }))));
  (async () => {
    const t0 = Date.now();
    console.log('hero   villain mode  win%   rounds  lost:HP  lost:mess  other');
    for (const r of rows) {
      const parts = [];
      const per = Math.ceil(N / jobs);
      for (let j = 0; j < jobs; j++) {
        const from = j * per, to = Math.min(N, from + per); if (from >= to) continue;
        parts.push(jobs === 1 ? Promise.resolve(cell(r.h, r.v, r.m, from, to)) : new Promise((res, rej) => {
          const w = new Worker(path.join(__filename), { workerData: { hero: r.h, villain: r.v, mode: r.m, from, to } });
          w.once('message', res); w.once('error', rej);
        }));
      }
      const o = (await Promise.all(parts)).reduce((a, b) => { for (const k in b) a[k] = (a[k] || 0) + b[k]; return a; }, {});
      console.log(r.h.padEnd(7) + r.v.padEnd(8) + r.m.padEnd(6) + (100 * o.win / o.n).toFixed(1).padStart(5) + '  ' + (o.rounds / o.n).toFixed(1).padStart(6) +
        String(o.hp).padStart(9) + String(o.mess).padStart(11) + String(o.other).padStart(7));
    }
    console.log('(' + N + ' runs a row, ' + jobs + ' jobs, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  })();
}
