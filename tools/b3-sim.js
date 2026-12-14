// bosses-3 boss check (v1.93.0): every run meets the forced boss. node tools/b3-sim.js <n> <level> <weapons S,AS,..> <tree full|-> <thr all|-> <force floor:id,..|-> [tune json] --jobs 2
// tune json (or @file): { "B3": {..D.B3 keys}, "hp": { id: n }, "moves": { id: [..] }, "bossTr": trait id }. Prints per weapon: run win %, runs that reached each floor's boss, beat %, floor 4.
function part(n, from, level, w, meta, force, tune) {
  const D = require('../games/dice/dice.js');
  const S = require('./dice-sim.js');
  tune = tune || {};
  if (tune.B3) Object.assign(D.B3, tune.B3);
  if (tune.hp) for (const id in tune.hp) D.FOES[id].hp = tune.hp[id];
  if (tune.moves) for (const id in tune.moves) D.FOES[id].moves = tune.moves[id];
  if (tune.lv) Object.assign(D.B3_LV, tune.lv);   // { kiln: 99 }: that boss never joins its pool
  if (tune.trlv) for (const id in tune.trlv) D.TRAITS[id].lv = tune.trlv[id];   // { windup: 99 }: that boss trait never drawn
  if (tune.etr) Object.assign(D.ELITE_TR, tune.etr);
  if (tune.trstage) for (const id in tune.trstage) D.TRAITS[id].stage = tune.trstage[id];
  if (tune.fx) for (const id in tune.fx) D.FX[id] = tune.fx[id];
  if (tune.fdm) for (const id in tune.fdm) D.FD_MOVES[id] = tune.fdm[id];
  // bossTr: every boss of the trait's floors also gets it (to measure one trait on every boss).
  if (tune.bossTr) { const ft = D.foeTraits; D.foeTraits = function (s, kind) { const o = ft(s, kind); if (kind === 'boss' && (D.TRAITS[tune.bossTr].stages || [D.TRAITS[tune.bossTr].stage]).indexOf(s.floor) >= 0 && o.traits.indexOf(tune.bossTr) < 0) o.traits.push(tune.bossTr); return o; }; }
  if (force) force.split(',').forEach((x) => {
    const [fl, id] = x.split(':');
    if (+fl === 4) D.deepBoss = () => id;
    else { D.BOSSES[+fl - 1] = id; D.NEW_ODDS.boss = 0; for (const k in D.B3_LV) D.B3_LV[k] = 99; }
  });
  const o = { runs: n, won: 0, r1: 0, b1: 0, r2: 0, b2: 0, r3: 0, b3: 0, deepIn: 0, deepWon: 0 };
  for (let i = 0; i < n; i++) {
    const code = 'R' + D.lvl(level).ch + w + '-' + String(from + i).padStart(5, '0');
    const r = S.bot(code, meta), s = r.s;
    if (r.won) o.won++;
    if (r.floor === 4) { o.deepIn++; if (s.deepWon) o.deepWon++; }
    for (let fl = 1; fl <= 3; fl++) {
      const beat = s.floor > fl || (s.floor === fl && r.won);
      const diedAt = s.floor === fl && !r.won && s.at === D.mapOf(s).boss;
      if (beat || diedAt) o['r' + fl]++;
      if (beat) o['b' + fl]++;
    }
  }
  return o;
}
module.exports = { part };
if (require.main === module) {
  const P = require('./dice-par.js');
  const S = require('./dice-sim.js');
  const M = require('../games/dice/dice-meta.js');
  const f = P.flags(process.argv.slice(2)), a = f.args, jobs = f.jobs || 2;
  const n = +a[0] || 200, lv = +a[1], ws = a[2].split(','), own = S.TREES[a[3]] || null, all = a[4] === 'all';
  const force = a[5] && a[5] !== '-' ? a[5] : null, tune = a[6] ? JSON.parse(a[6][0] === '@' ? require('fs').readFileSync(a[6].slice(1), 'utf8') : a[6]) : {};
  const meta = own || all ? { own: own || [], thr: all ? Object.fromEntries(M.THREATS.map((x) => [x.id, x.ranks])) : null } : null;
  const size = 25, tasks = [], of = [];
  ws.forEach((w, wi) => { for (let k = 0; k < n; k += size) { tasks.push({ mod: __filename, fn: 'part', args: [Math.min(size, n - k), k, lv, w, meta, force, tune] }); of.push(wi); } });
  const t = Date.now();
  P.pool(tasks, jobs).then((res) => {
    const pct = (x, y) => y ? (Math.round(x / y * 1000) / 10).toFixed(1) : '-';
    console.log(['w', 'win%', 'b1 in', 'b1%', 'b2 in', 'b2%', 'b3 in', 'b3%', 'f4 in', 'f4%'].join('\t'));
    ws.forEach((w, wi) => {
      const o = res.filter((_, k) => of[k] === wi).reduce((x, y) => { const z = {}; for (const k in x) z[k] = x[k] + y[k]; return z; });
      console.log([w, pct(o.won, o.runs), o.r1, pct(o.b1, o.r1), o.r2, pct(o.b2, o.r2), o.r3, pct(o.b3, o.r3), o.deepIn, pct(o.deepWon, o.deepIn)].join('\t'));
    });
    console.log(((Date.now() - t) / 1000).toFixed(0) + ' s', a.slice(1).join(' '));
  });
}
