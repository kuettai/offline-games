// Pip Swirl balance (dev only, not shipped): the bot (tools/pipswirl-bot.js) plays a place with a team.
// node tools/pipswirl-sim.js <runs> <place> <lv> <lead,hero2,...> [K ...] [--rule id]
//   place: s1..s8 or a place id (trialL, maze, gate, rush ...). The first hero leads.
//   K: casual / good (the human-like player, the one the stages are tuned for), or a number: the search bot stops at K sets.
// Env HPF / HITF override the place's factors (to tune). TS=0 turns team skills off. HELPER=<hero id>: a Helper's leader skill joins.
// RUSH=on|calm: Swirl Rush on (the bots pop groups, tools/pipswirl-bot.js). KIN=0: no kin bond. DUO=0: the bots never use a Duo move (tools/pipswirl-bot.js).
// Long Climb (place climb): each run is a different date (from 2026-01-01); prints the waves reached (mean, and the share reaching 5 / 10 / 15 / 20).
const PS = require('../games/pipswirl/pipswirl.js');
require('../games/pipswirl/ps-climb.js');
require('../games/pipswirl/ps-bloom.js');
const Bot = require('./pipswirl-bot.js');
const args = process.argv.slice(2); let rule = '';
const ri = args.indexOf('--rule'); if (ri >= 0) { rule = args[ri + 1]; args.splice(ri, 2); }
const runs = +args[0] || 100, placeId = args[1] || 's8', LV = +(args[2] || 1);
const TEAM = (args[3] || 'cinder,ripple,sprout,glint').split(',');
const Ks = args.slice(4).map((k) => (isNaN(+k) ? k : +k)); if (!Ks.length) Ks.push('casual', 'good');
const P = PS.place(placeId);
if (process.env.HPF) P.hpf = +process.env.HPF;
if (process.env.HITF) P.hitf = +process.env.HITF;
console.log(`${P.name} (${placeId}${rule ? ', ' + rule : ''}) hpf ${P.hpf} hitf ${P.hitf}, Lv ${LV}, team ${TEAM.join(' ')}, ${runs} runs`);
for (const K of Ks) {
  let won = 0, turns = 0, combos = 0, s3 = 0, wv = 0; const reach = [0, 0, 0, 0];
  for (let n = 0; n < runs; n++) {
    const st = PS.newBattle({ place: placeId, team: TEAM.map((id) => ({ id, lv: LV })), seed: 9000 + n * 17, rule, ts: process.env.TS === "0" ? [] : process.env.KIN === '0' ? PS.teamSkillsOf(TEAM).filter((id) => !PS.Kin.bond(id)) : undefined, helper: process.env.HELPER, rush: process.env.RUSH, date: new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10) });
    const r = typeof K === 'string' ? Bot.playHuman(st, K, n + 1, { cap: P.climb ? 400 : 60 }) : Bot.play(st, K, n + 1, { cap: P.climb ? 400 : 60 });
    const got = r.won ? P.waves.length : st.wave; wv += got; [5, 10, 15, 20].forEach((x, i) => { if (got >= x) reach[i]++; });
    won += r.won; turns += r.turns; combos += r.combos; if (r.stars === 3) s3++;
  }
  console.log(`K ${K} | win ${(100 * won / runs).toFixed(1)}% | 3 stars ${(100 * s3 / runs).toFixed(1)}% | turns ${(turns / runs).toFixed(1)} | combos a turn ${(combos / runs).toFixed(2)}` + (P.climb ? ` | waves ${(wv / runs).toFixed(1)} | 5+ ${(100 * reach[0] / runs).toFixed(1)} 10+ ${(100 * reach[1] / runs).toFixed(1)} 15+ ${(100 * reach[2] / runs).toFixed(1)} 20 ${(100 * reach[3] / runs).toFixed(1)}` : ''));
}
