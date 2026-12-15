// v1.95.0 sims (not shipped): how often the bot is offered and takes Shake Off, Slip Free and the Loose Knot, and the
// win % of runs that end holding each against the rest. Also: forced runs (meta.arts / a card from the start).
// node tools/free-sim.js <n> <level> <weapons S,AS,..> <tree full|-> <thr all|-> [force: -|shake|slip|loose] --jobs 2
const IDS = ['shake', 'slip', 'loose'];
function part(n, from, level, w, meta, force) {
  const D = require('../games/dice/dice.js');
  const S = require('./dice-sim.js');
  const o = { runs: n, won: 0 };
  IDS.forEach((id) => { o[id + 'O'] = 0; o[id + 'T'] = 0; o[id + 'H'] = 0; o[id + 'W'] = 0; });
  const take0 = D.take;
  D.take = function (s, i, drop) {
    (s.offer || []).forEach((x, k) => { if (x && IDS.indexOf(x.id) >= 0 && (x.t === 'gear' || x.t === 'art')) { o[x.id + 'O']++; if (k === i) o[x.id + 'T']++; } });
    return take0.apply(this, arguments);
  };
  const new0 = D.newRun;
  if (force === 'shake' || force === 'slip') D.newRun = function () { const s = new0.apply(this, arguments); if (s.cls !== 'magician') s.gear.push({ id: force, up: false }); return s; };
  for (let i = 0; i < n; i++) {
    const code = 'R' + D.lvl(level).ch + w + '-' + String(from + i).padStart(5, '0');
    const m = force === 'loose' ? Object.assign({}, meta || {}, { arts: ['loose'] }) : meta;
    const r = S.bot(code, m), s = r.s;
    if (r.won) o.won++;
    IDS.forEach((id) => { const held = id === 'loose' ? (s.arts || []).indexOf(id) >= 0 : (s.gear || []).some((g) => g.id === id); if (held) { o[id + 'H']++; if (r.won) o[id + 'W']++; } });
  }
  D.take = take0; D.newRun = new0;
  return o;
}
module.exports = { part };
if (require.main === module) {
  const P = require('./dice-par.js');
  const S = require('./dice-sim.js');
  const M = require('../games/dice/dice-meta.js');
  const f = P.flags(process.argv.slice(2)), a = f.args, jobs = f.jobs || 2;
  const n = +a[0] || 200, lv = +a[1], ws = a[2].split(','), own = S.TREES[a[3]] || null, all = a[4] === 'all', force = a[5] && a[5] !== '-' ? a[5] : null;
  const meta = own || all ? { own: own || [], thr: all ? Object.fromEntries(M.THREATS.map((x) => [x.id, x.ranks])) : null } : null;
  const size = 25, tasks = [], of = [];
  ws.forEach((w, wi) => { for (let k = 0; k < n; k += size) { tasks.push({ mod: __filename, fn: 'part', args: [Math.min(size, n - k), k, lv, w, meta, force] }); of.push(wi); } });
  const t = Date.now();
  P.pool(tasks, jobs).then((res) => {
    const pct = (x, y) => (y ? (Math.round(x / y * 1000) / 10).toFixed(1) : '-');
    console.log(['w', 'win%'].concat(...IDS.map((id) => [id + ' off', 'took%', 'held', 'win% held', 'win% not'])).join('\t'));
    ws.forEach((w, wi) => {
      const o = res.filter((_, k) => of[k] === wi).reduce((x, y) => { const z = {}; for (const k in x) z[k] = x[k] + y[k]; return z; });
      console.log([w, pct(o.won, o.runs)].concat(...IDS.map((id) => [o[id + 'O'], pct(o[id + 'T'], o[id + 'O']), o[id + 'H'], pct(o[id + 'W'], o[id + 'H']), pct(o.won - o[id + 'W'], o.runs - o[id + 'H'])])).join('\t'));
    });
    console.log(((Date.now() - t) / 1000).toFixed(0) + ' s', a.slice(1).join(' '));
  });
}
