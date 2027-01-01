// Pip Star Crew bot sim: plays chapter 1's main path (no side branches, no farming) with the human-like bot,
// many times with different fight dice, and prints the clear %, the level at the boss and boss-only checks.
// Run: node tools/rpg-star-sim.js [runs, default 500]
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');
const S = require('../games/rpg/scenario/star/index.js');
const Bot = require('./rpg-star-bot.js');
const D = S.data;

// The main path: route places in order, then the dungeon's walking foes, chests, the refill pad, camp, boss.
const ROUTE = ['p1', 'p2', 'p5', 'p7', 'p8', 'p10', 'p13'];
const DG = ['f1', 'f2', 'c1', 'f3', 'f4', 'c2', 'pad', 'camp', 'boss'];

function equipBest(st) {
  for (const h of st.party) for (let i = st.bag.length - 1; i >= 0; i--) {
    const id = st.bag[i], d = RPG.canWear(D, h, id) && RPG.compare(D, st, h, id);
    if (d && (d.atk || 0) + (d.def || 0) + (d.hp || 0) / 3 > 0) RPG.equip(D, st, h, i);
  }
}
// One run. Returns { clear, lvBoss, bossTries, losses }.
function run(seed, opts) {
  const st = RPG.newGame(D, 'sim' + seed), rnd = RPG.rng(RPG.hash('bot' + seed));
  let losses = 0;
  const go = (g) => {
    for (let t = 0; t < 4; t++) {
      const r = Bot.fight(D, st, g, opts, rnd);
      if (r.over === 'win') { RPG.finishFight(D, st, r.b); equipBest(st); return true; }
      losses++; RPG.loseWake(D, st);   // a loss: 20% gold (at least the inn price), else half HP
    }
    return false;
  };
  for (const p of ROUTE) {
    RPG.walk(D, st, p);
    const P = D.maps.ch1.places[p];
    if (P.kind === 'fight' && !go(P.group)) return { clear: false, losses };
    if (P.kind === 'fight') st.map.won[p] = 1;
    if (P.kind === 'camp') RPG.healUse(D, st, RPG.healKey(st, 'map', p));   // RPG-RULES 6: heals once, then recharges
    if (P.kind === 'trader') { if (st.gold >= 60) RPG.buy(D, st, 'brass'); if (st.gold >= 50) RPG.buy(D, st, 'dunecoat'); equipBest(st); }
  }
  const rooms = D.dungeons.pumpworks.rooms;
  const foe = (id) => rooms.flatMap((r) => r.foes || []).find((f) => f.id === id);
  let lvBoss = 0, bossTries = 0;
  for (const s of DG) {
    if (/^f/.test(s) && !go(foe(s).group)) return { clear: false, losses };
    if (s === 'c1') RPG.takeLoot(D, st, rooms[0].chests.c1);
    if (s === 'c2') { RPG.takeLoot(D, st, rooms[1].chests.c2); equipBest(st); }
    if (s === 'pad' || s === 'camp') RPG.rest(D, st);
    if (s === 'boss') {
      RPG.sceneEnd(D, st, 'roots');
      lvBoss = st.heroes.kip.lv;
      while (bossTries < 3) {
        bossTries++;
        const r = Bot.fight(D, st, 'g_golem', opts, rnd);
        if (r.over === 'win') { RPG.finishFight(D, st, r.b); return { clear: true, lvBoss, bossTries, losses, rounds: r.rounds, lvEnd: st.heroes.kip.lv }; }
        losses++; RPG.loseWake(D, st);
      }
      return { clear: false, lvBoss, bossTries, losses };
    }
  }
  return { clear: false, losses };
}
// Boss only, at a set level with chapter 1 gear: win % over n runs.
function boss(n, lv, opts) {
  let w = 0, rounds = 0;
  for (let i = 0; i < n; i++) {
    const st = RPG.newGame(D, 'boss' + lv + ':' + i), rnd = RPG.rng(RPG.hash('bb' + i));
    for (const h of st.party) st.heroes[h].lv = lv;
    st.heroes.kip.gear.weapon = 'coil'; st.heroes.oda.gear.weapon = 'heavywrench';
    st.heroes.oda.gear.armor = 'rustplate'; st.heroes.kip.gear.armor = 'dunecoat';
    st.items.mendgel = 4;
    RPG.rest(D, st);
    const r = Bot.fight(D, st, 'g_golem', opts, rnd);
    if (r.over === 'win') { w++; rounds += r.rounds; }
  }
  return { win: Math.round(w * 1000 / n) / 10, rounds: w ? Math.round(rounds * 10 / w) / 10 : 0 };
}
function main(n) {
  const res = [];
  for (let i = 0; i < n; i++) res.push(run(i, {}));
  const cl = res.filter((r) => r.clear), first = res.filter((r) => r.clear && r.bossTries === 1);
  const pct = (a) => Math.round(a.length * 1000 / n) / 10;
  const avg = (a, k) => a.length ? Math.round(a.reduce((s, r) => s + (r[k] || 0), 0) * 100 / a.length) / 100 : 0;
  return {
    runs: n, clear: pct(cl), bossFirstTry: pct(first),
    lvAtBoss: avg(res.filter((r) => r.lvBoss), 'lvBoss'), lossesOnTheWay: avg(res, 'losses'), bossRounds: avg(cl, 'rounds'),
    boss: { lv5Combo: boss(n, 5, {}), lv5NoCombo: boss(n, 5, { combos: false }), lv9NoCombo: boss(n, 9, { combos: false }) }
  };
}
if (require.main === module) console.log(JSON.stringify(main(+process.argv[2] || 500), null, 1));
module.exports = { run, boss, main, ROUTE, DG };
