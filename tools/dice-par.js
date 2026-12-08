// Pip Climb sims on worker threads (not shipped). Splits each table row's codes into parts, runs the parts on
// --jobs N threads (default 6), and adds the parts back in order: the same numbers as one thread (simSum counts
// whole numbers; the bot is seeded by its code). --jobs 1 runs in this thread.
// Used by tools/dice-sim.js, dice-wsim.js, dice-msim.js, dice-journey.js.
const path = require('path');
const { Worker, isMainThread, parentPort } = require('worker_threads');

// Pull --jobs N (or --jobs=N) out of argv; the rest stay positional. jobs: N, or 0 when not given.
function flags(argv) {
  const args = [];
  let jobs = 0;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--jobs' || a === '-j') jobs = +argv[++i];
    else if (a.startsWith('--jobs=')) jobs = +a.slice(7);
    else args.push(a);
  }
  return { args, jobs: jobs >= 1 ? Math.floor(jobs) : 0 };
}

// Run tasks { mod, fn, args } on `jobs` threads; resolves to the results in task order.
function pool(tasks, jobs) {
  if (jobs <= 1 || tasks.length <= 1) return Promise.resolve(tasks.map((t) => require(t.mod)[t.fn](...t.args)));
  return new Promise((resolve, reject) => {
    const out = new Array(tasks.length), workers = [];
    let next = 0, done = 0;
    const feed = (w) => {
      if (next >= tasks.length) { w.terminate(); return; }
      const i = next++;
      w.once('message', (m) => {
        if (m.err) { workers.forEach((x) => x.terminate()); reject(new Error(m.err)); return; }
        out[i] = m.r;
        if (++done === tasks.length) { workers.forEach((x) => x.terminate()); resolve(out); } else feed(w);
      });
      w.postMessage(tasks[i]);
    };
    for (let k = 0; k < Math.min(jobs, tasks.length); k++) {
      const w = new Worker(__filename);
      w.on('error', (e) => { workers.forEach((x) => x.terminate()); reject(e); });
      workers.push(w);
      feed(w);
    }
  });
}

// rows: [{ n, from, lv, w, meta }] -> [sim result] (as dice-sim.js sim(n, from, lv, w, meta)).
function run(rows, jobs) {
  const SIM = path.join(__dirname, 'dice-sim.js');
  const total = rows.reduce((a, r) => a + r.n, 0);
  // Parts of 5-50 codes, about 4 per thread, so the last threads do not wait on one long part.
  const size = Math.max(5, Math.min(50, Math.ceil(total / (jobs * 4))));
  const tasks = [], of = [];
  rows.forEach((r, i) => {
    for (let a = 0; a < r.n; a += size) { tasks.push({ mod: SIM, fn: 'simSum', args: [Math.min(size, r.n - a), (r.from || 0) + a, r.lv, r.w, r.meta] }); of.push(i); }
  });
  const S = require(SIM);
  return pool(tasks, jobs).then((parts) => rows.map((r, i) => {
    let sum = null;
    parts.forEach((p, k) => { if (of[k] === i) sum = sum ? S.simAdd(sum, p) : p; });
    return S.simDone(sum);
  }));
}

// One compact table: weapon, level, runs, win %, floors cleared %, turns, Pips, camp sleep %.
function table(rows, ms, jobs) {
  const head = ['w', 'lv', 'runs', 'win%', 'clr1%', 'clr2%', 'clr3%', 'turns', 'pips', 'rest%'];
  const body = rows.map((r) => [r.w, r.lv, r.runs, r.winPct, r.clearPct[0], r.clearPct[1], r.clearPct[2], r.avgTurns, r.avgPips, r.restPct].map(String));
  const wd = head.map((h, c) => Math.max(h.length, ...body.map((b) => b[c].length)));
  [head].concat(body).forEach((b) => console.log(b.map((x, c) => x.padStart(wd[c])).join(' ')));
  console.log((ms / 1000).toFixed(1) + ' s, ' + jobs + ' job' + (jobs > 1 ? 's' : ''));
}

module.exports = { flags, pool, run, table };

if (!isMainThread) {
  parentPort.on('message', (t) => {
    try { parentPort.postMessage({ r: require(t.mod)[t.fn](...t.args) }); } catch (e) { parentPort.postMessage({ err: String(e && e.stack || e) }); }
  });
}
