// Pip Knights24 army balance check: the casual bot (logic-k24-army-bot.js) on each army battle, with and without powers.
// node tests/logic-k24-army-sim.js [runs=200] [--jobs 2] [--battle ab_causeway] [--mistake 0.2] [--look 0.5]
// Target (K2 brief): with powers 70-85% win, without powers 20-40%. Seeds are fixed, so the numbers repeat.
'use strict';
const cp = require('node:child_process');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
if (process.env.K24_ARMY_CHILD) {
  const { table } = require('./logic-k24-army-bot.js');
  process.on('message', (m) => { process.send(table(m.battle, m.o)); process.exit(0); });
} else {
  const runs = +(args.find((a) => /^\d+$/.test(a)) || 200), jobs = Math.max(1, Math.min(2, +opt('jobs', 2)));
  const base = { mistake: +opt('mistake', 0.2), look: +opt('look', 0.5) };
  const RPG = require('../games/rpg/k24/index.js'), D = RPG.k24D;
  const list = opt('battle', null) ? [opt('battle')] : Object.keys(D.army.battles);
  const part = (battle, o) => new Promise((ok) => {
    const per = Math.ceil(runs / jobs), all = [];
    for (let j = 0; j < jobs; j++) all.push(new Promise((res) => {
      const c = cp.fork(__filename, [], { env: Object.assign({}, process.env, { K24_ARMY_CHILD: '1' }) });
      c.on('message', res); c.send({ battle, o: Object.assign({}, base, o, { from: 1 + j * per, runs: Math.min(per, runs - j * per) }) });
    }));
    Promise.all(all).then((rs) => ok(rs.reduce((a, r) => ({ runs: a.runs + r.runs, wins: a.wins + r.wins, turns: a.turns + r.turns, used: a.used + r.used }), { runs: 0, wins: 0, turns: 0, used: 0 })));
  });
  (async () => {
    console.log('runs ' + runs + ', jobs ' + jobs + ', mistake ' + base.mistake + ', look ' + base.look);
    for (const b of list) {
      const a = await part(b, { powers: true }), n = await part(b, { powers: false });
      const f = (r) => Math.round(r.wins / r.runs * 100) + '% (win turn ' + (r.wins ? (r.turns / r.wins).toFixed(1) : '-') + ')';
      console.log(b.padEnd(15) + ' powers ' + f(a).padEnd(22) + ' used ' + (a.used / a.runs).toFixed(1) + '   no powers ' + f(n));
    }
  })();
}
