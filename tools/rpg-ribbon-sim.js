// Pip Ember & Ribbon boss sim: each boss at the chapter's expected no-farm level (CONTRACT.md 9.6 / band table), the
// chapter's party (maps.chN.party plus the heroes who join in the chapter), the best gear the chapter's shops and
// chests hold, full HP and EN, 3 Salves. Many seeds; prints the win % of the human-like bot and of the no-Knots bot.
// Targets (CONTRACT 8): about 60-80% for the human-like bot, about 15-30% without Knots. Numbers are untuned (4a).
// Run: node tools/rpg-ribbon-sim.js [runs, default 200] [boss group id, default all]
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/ribbon/index.js').data;
const Bot = require('./rpg-ribbon-bot.js');

// [chapter, boss group, level, extra heroes who joined in the chapter]
const BOSSES = [
  [1, 'c1_g_hound', 5, []], [2, 'c2_g_lantern', 5, []], [3, 'c3_g_moss', 7, ['dob']], [3, 'c3_g_grell', 10, ['dob']],
  [4, 'c4_g_stag', 12, ['bram']], [4, 'c4_g_shade', 14, ['bram']], [5, 'c5_g_stagehand', 12, []], [5, 'c5_g_puppet', 14, []],
  [6, 'c6_g_tortoise', 17, []], [6, 'c6_g_hask', 20, []], [7, 'c7_g_twins', 22, []], [7, 'c7_g_varek', 24, []],
  [7, 'c7_g_shoal', 24, []], [7, 'c7_g_kiln', 27, []]   // the optional bosses, open after the credits
];
function gearPool(ch) {
  const pool = new Set(), mine = (id) => { const m = /^c(\d)_/.exec(id); return !m || +m[1] <= ch; };
  Object.keys(D.shops).filter(mine).forEach((s) => D.shops[s].stock.forEach((g) => { if (D.gear[g]) pool.add(g); }));
  Object.keys(D.maps).filter((m) => +m.slice(2) <= ch).forEach((m) => Object.values(D.maps[m].places).forEach((P) => ((P.chest && P.chest.items) || []).forEach((g) => { if (D.gear[g]) pool.add(g); })));
  Object.keys(D.dungeons).filter(mine).forEach((d) => D.dungeons[d].rooms.forEach((R) => Object.values(R.chests || {}).forEach((c) => (c.items || []).forEach((g) => { if (D.gear[g]) pool.add(g); }))));
  return [...pool];
}
function setup(ch, lv, extra, seed) {
  const st = RPG.newGame(D, seed);
  st.ch = ch; st.map = { id: 'ch' + ch, at: D.maps['ch' + ch].start, from: null, seen: {}, won: {} };
  RPG.chapterParty(D, st, D.maps['ch' + ch]);
  extra.forEach((h) => RPG.join(D, st, h, false));
  st.party.forEach((h) => { st.heroes[h].lv = lv; st.heroes[h].exp = 0; });
  const pool = gearPool(ch), val = (g) => (g.atk || 0) * 1.2 + (g.def || 0) + (g.hp || 0) / 3;
  st.party.forEach((h) => ['weapon', 'armor', 'charm'].forEach((slot) => {
    const best = pool.filter((g) => D.gear[g].slot === slot && RPG.canWear(D, h, g)).sort((a, c) => val(D.gear[c]) - val(D.gear[a]))[0];
    if (best && (!st.heroes[h].gear[slot] || val(D.gear[best]) > val(D.gear[st.heroes[h].gear[slot]]))) st.heroes[h].gear[slot] = best;
  }));
  st.items = { salve: 3 };
  RPG.rest(D, st);
  return st;
}
function run(n, only) {
  const out = [];
  for (const [ch, g, lv, extra] of BOSSES) {
    if (only && g !== only) continue;
    const r = { boss: D.bosses[D.groups[g].boss].name, ch, lv, party: null, smart: 0, noKnots: 0, rounds: 0 };
    for (let i = 0; i < n; i++) {
      for (const knots of [true, false]) {
        const st = setup(ch, lv, extra, 'rb' + g + i), rnd = RPG.rng(RPG.hash('bot' + g + i + knots));
        r.party = st.party.join('+');
        const f = Bot.fight(D, st, g, { knots: knots, slip: 0.1 }, rnd);
        if (f.over === 'win') { if (knots) { r.smart++; r.rounds += f.rounds; } else r.noKnots++; }
      }
    }
    r.rounds = r.smart ? +(r.rounds / r.smart).toFixed(1) : 0;
    r.smart = +(r.smart * 100 / n).toFixed(1); r.noKnots = +(r.noKnots * 100 / n).toFixed(1);
    out.push(r);
  }
  return out;
}
if (require.main === module) {
  const n = +process.argv[2] || 200, res = run(n, process.argv[3]);
  console.log('| Ch | Boss | Lv | Party | Human-like bot win % | No-Knots bot win % | Rounds (wins) |\n|---|---|---|---|---|---|---|');
  res.forEach((r) => console.log('| ' + [r.ch, r.boss, r.lv, r.party, r.smart, r.noKnots, r.rounds].join(' | ') + ' |'));
}
module.exports = { run, setup, BOSSES };
