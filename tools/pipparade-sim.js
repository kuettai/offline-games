// Pip Parade balance: the bot plays each stage with each charm. node tools/pipparade-sim.js [runs=200]
// Targets: stage 1 85-95 % won, stage 5 (boss) 40-60 %.
const PQ = require('../games/pipparade/pipparade.js');
const bot = require('./pipparade-bot.js');
function play(stage, charm, seed) {
  const S = PQ.newRun(stage, charm, seed);
  let look = 0;
  while (S.phase !== 'won' && S.phase !== 'lost' && S.t < 600) {
    PQ.tick(S); S.fx.length = 0;
    if ((look += PQ.TICK) >= 0.5 - 1e-9) {
      look = 0;
      const a = bot(S, PQ);
      if (a && a.charm) PQ.useCharm(S); else if (a) PQ.tap(S, a.tap);
      S.fx.length = 0;
    }
  }
  return S;
}
if (require.main === module) {
  const N = +process.argv[2] || 200;
  console.log('stage           charm   won%  stars  secs');
  for (let st = 0; st < PQ.STAGES.length; st++) for (const c of Object.keys(PQ.CHARMS)) {
    let w = 0, s = 0, t = 0;
    for (let i = 0; i < N; i++) { const S = play(st, c, 1000 + i * 7919); if (S.phase === 'won') { w++; s += S.stars; } t += S.t; }
    console.log(`${st + 1} ${PQ.STAGES[st].name.padEnd(13)} ${c.padEnd(6)} ${(100 * w / N).toFixed(1).padStart(5)}  ${(w ? s / w : 0).toFixed(2)}  ${(t / N).toFixed(0)}`);
  }
}
module.exports = { play };
