// combo-balance tuning (not shipped): node tools/bugpath-hpx.js runs stage tree   (env HPX=m:x, BAN=1) -> one JSON line
const SIM = require('./bugpath-sim.js');
const [runs, m, tree] = [+process.argv[2], +process.argv[3], process.argv[4]];
let w = 0; for (let i = 1; i <= runs; i++) if (SIM.run('smart', i, m, tree).won) w++;
console.log(JSON.stringify({ m, tree, hpx: process.env.HPX || '', win: Math.round(1000 * w / runs) / 10 }));
