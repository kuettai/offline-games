// Pip Burrow balance (not shipped): node tools/pipburrow-sim.js [runs] [noshop]
// The bot (tools/pipburrow-bot.js) plays seeded codes B1000, B1001, ...
'use strict';
const Bot = require('./pipburrow-bot.js');
const RUNS = +process.argv[2] || 500, NOSHOP = process.argv[3] === 'noshop';
const all = [];
let fail = 0;
for (let i = 0; i < RUNS; i++) {
  const r = Bot.play('B' + (1000 + i), { noshop: NOSHOP });
  if (!r.won) { fail++; continue; }
  const k = r.s, acts = r.acts;
  all.push({ deaths: k.deaths, score: r.score.total, rooms: r.score.rows[0].n, coins: k.coins, shop: k.shop, rolls: k.rolls,
    steps: acts.filter((a) => a === 'G').length, turns: acts.filter((a) => /^[LRU]$/.test(a)).length, travels: acts.filter((a) => /^travel/.test(a)).length,
    piles: acts.filter((a) => a === 'pile').length, acts: acts.length });
}
const mean = (k) => (all.reduce((a, x) => a + x[k], 0) / all.length).toFixed(2);
const pct = (fn) => (100 * all.filter(fn).length / all.length).toFixed(1) + '%';
console.log(`runs ${RUNS}${NOSHOP ? ' (no upgrades)' : ''}, not won ${fail}`);
console.log('rooms', mean('rooms'), '| score', mean('score'), '| coins left', mean('coins'), '| upgrades', mean('shop'));
console.log('deaths', mean('deaths'), '| 0 deaths', pct((x) => x.deaths === 0), '| 3+', pct((x) => x.deaths >= 3));
console.log('steps', mean('steps'), '| turns', mean('turns'), '| travels', mean('travels'), '| fight rolls', mean('rolls'), '| actions', mean('acts'));
