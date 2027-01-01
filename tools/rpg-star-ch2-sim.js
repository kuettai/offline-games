// Pip Star Crew chapter 2 bot sim. Plays chapter 1's main path with the chapter 1 bot (the save carries over),
// hands off to chapter 2 (Bex joins, guest Mara joins, Mara leaves at the end), then plays chapter 2's main path
// (no side branches, no farming) with the chapter 2 bot. Prints clear %, levels and boss-only checks.
// Run: node tools/rpg-star-ch2-sim.js [runs, default 200]
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');
const Res = require('./rpg-star-resist.js');   // STAR_RESIST=1: a player who wears resist gear
const L = require('../tests/rpg-star-ch2-load.js').load();
const Bot1 = require('./rpg-star-bot.js');
const Bot = require('./rpg-star-ch2-bot.js');
const Sim1 = require('./rpg-star-sim.js');
const D = L.D;

const ROUTE = ['q1', 'q3', 'q4', 'q5', 'q9', 'q11', 'q13', 'q15', 'q17'];
const DG = ['m1', 'm2', 'm7', 'k1', 'm3', 'm4', 'k2', 'pad', 'm5', 'm6', 'k4', 'camp', 'm8', 'm9', 'camp', 'boss'];

// Party and chapter steps go through the engine (engine/party.js): RPG.join, RPG.leave, scene gives, RPG.nextChapter.
function join(st, id, guest) { return RPG.join(D, st, id, guest); }
function leave(st, id) { return RPG.leave(D, st, id); }
function sceneEnd(st, id) { return RPG.sceneEnd(D, st, id); }
function nextChapter(st) {
  const open = RPG.nextChapter(D, st);
  if (open === false) throw new Error('chapter 1 is not cleared');
  if (open) sceneEnd(st, open);
}

function equipBest(st) {
  for (const h of st.party) {
    if (RPG.isGuest(st, h)) continue;
    for (let i = st.bag.length - 1; i >= 0; i--) {
      const id = st.bag[i], d = RPG.canWear(D, h, id) && RPG.compare(D, st, h, id);
      if (d && (d.atk || 0) + (d.def || 0) + (d.hp || 0) / 3 > 0) RPG.equip(D, st, h, i);
    }
  }
  Res.wear(D, st);
}
// Chapter 1 main path (same steps as tools/rpg-star-sim.js), returning the save.
function playCh1(seed) {
  const st = RPG.newGame(D, 'sim' + seed), rnd = RPG.rng(RPG.hash('bot' + seed));
  const go = (g) => { for (let t = 0; t < 4; t++) { const r = Bot1.fight(D, st, g, {}, rnd); if (r.over === 'win') { RPG.finishFight(D, st, r.b); equipBest(st); return true; } RPG.loseWake(D, st); } return false; };
  for (const p of Sim1.ROUTE) {
    RPG.walk(D, st, p);
    const P = D.maps.ch1.places[p];
    if (P.kind === 'fight') { if (!go(P.group)) return null; st.map.won[p] = 1; }
    if (P.kind === 'camp') RPG.healUse(D, st, RPG.healKey(st, 'map', p));   // RPG-RULES 6: heals once, then recharges
    if (P.kind === 'trader') { if (st.gold >= 60) RPG.buy(D, st, 'brass'); if (st.gold >= 50) RPG.buy(D, st, 'dunecoat'); equipBest(st); }
  }
  const rooms = D.dungeons.pumpworks.rooms, foe = (id) => rooms.flatMap((r) => r.foes || []).find((f) => f.id === id);
  for (const s of Sim1.DG) {
    if (/^f/.test(s) && !go(foe(s).group)) return null;
    if (s === 'c1') RPG.takeLoot(D, st, rooms[0].chests.c1);
    if (s === 'c2') { RPG.takeLoot(D, st, rooms[1].chests.c2); equipBest(st); }
    if (s === 'pad' || s === 'camp') RPG.rest(D, st);
    if (s === 'boss') {
      RPG.sceneEnd(D, st, 'roots');
      for (let t = 0; t < 3; t++) { const r = Bot1.fight(D, st, 'g_golem', {}, rnd); if (r.over === 'win') { RPG.finishFight(D, st, r.b); st.dgs.pumpworks = { boss: true }; RPG.sceneEnd(D, st, 'hush'); equipBest(st); return st; } RPG.loseWake(D, st); }
      return null;
    }
  }
  return null;
}
function shop(st, sid) {
  Res.buy(D, st, sid);   // STAR_RESIST=1: resist pieces first
  const want = { bex: ['ironfists'], oda: ['pipewrench'], kip: ['arcblaster'], all: ['dunemail', 'ridervest'] };
  const stock = D.shops[sid].stock;
  ['ironfists', 'pipewrench', 'arcblaster', 'dunemail'].forEach((id) => { if (stock.includes(id) && st.gold >= RPG.price(D, id) + 30) RPG.buy(D, st, id); });
  while (stock.includes('cookgel') && (st.items.cookgel || 0) < 4 && st.gold >= 25) RPG.buy(D, st, 'cookgel');
  equipBest(st);
  return want;
}
// One run from a ch1-cleared save. Returns { clear, lvStart, lvBoss, bossTries, losses, rounds }.
function run(seed, opts, st) {
  st = st || playCh1(seed);
  if (!st) return { clear: false, ch1: false };
  const rnd = RPG.rng(RPG.hash('bot2' + seed));
  nextChapter(st);
  const lvStart = st.heroes.kip.lv;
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
    if (!RPG.walk(D, st, p)) return { clear: false, stuck: p, losses };
    const P = D.maps.ch2.places[p];
    if (P.kind === 'fight') { if (!go(P.group)) return { clear: false, at: p, losses, lvStart }; st.map.won[p] = 1; }
    if (P.kind === 'scene') sceneEnd(st, P.scene);
    if (P.kind === 'camp') RPG.healUse(D, st, RPG.healKey(st, 'map', p));   // RPG-RULES 6: heals once, then recharges
    if (P.kind === 'town') { RPG.innPay(D, st); shop(st, 'wellspring'); }
  }
  const rooms = D.dungeons.mothcave.rooms, foe = (id) => rooms.flatMap((r) => r.foes || []).find((f) => f.id === id);
  const chest = (id) => rooms.map((r) => r.chests && r.chests[id]).find(Boolean);
  let lvBoss = 0, bossTries = 0;
  for (const s of DG) {
    if (/^m/.test(s) && !go(foe(s).group)) return { clear: false, at: s, losses, lvStart };
    if (/^k/.test(s)) { RPG.takeLoot(D, st, chest(s)); equipBest(st); }
    if (s === 'pad' || s === 'camp') RPG.rest(D, st);
    if (s === 'boss') {
      sceneEnd(st, 'queen');
      lvBoss = st.heroes.kip.lv; if (process.env.SHOWEXP) console.log('boss at', st.party.map((h) => h + ' ' + st.heroes[h].lv + '+' + st.heroes[h].exp).join(', '), 'gold', st.gold);
      while (bossTries < 3) {
        bossTries++;
        const r = Bot.fight(D, st, 'g2_queen', opts, rnd);
        if (r.over === 'win') {
          RPG.finishFight(D, st, r.b); sceneEnd(st, 'horn');
          return { clear: true, lvStart, lvBoss, bossTries, losses, rounds: r.rounds, lvEnd: st.heroes.kip.lv, party: st.party.join(), st };
        }
        losses++; RPG.loseWake(D, st);
      }
      return { clear: false, lvStart, lvBoss, bossTries, losses };
    }
  }
  return { clear: false, losses };
}
// Boss only, at a set level with chapter 2 shop gear: win % over n runs (a farming check uses a higher lv).
function boss(n, lv, opts) {
  let w = 0, rounds = 0;
  for (let i = 0; i < n; i++) {
    const st = RPG.newGame(D, 'q' + lv + ':' + i), rnd = RPG.rng(RPG.hash('qb' + i));
    for (const h of st.party) st.heroes[h].lv = lv;
    join(st, 'bex', false); st.heroes.bex.lv = lv; join(st, 'mara', true);
    st.heroes.kip.gear = { weapon: 'arcblaster', armor: 'dunemail', charm: 'frostlens' };
    st.heroes.oda.gear = { weapon: 'pipewrench', armor: 'ridervest', charm: 'pumpgear' };
    st.heroes.bex.gear = { weapon: 'ironfists', armor: 'dunemail', charm: null };
    st.items.mendgel = 2; st.items.cookgel = 4; st.book.freezelock = st.book.arcrush = true;
    Res.dress(D, st, 2);
    RPG.rest(D, st);
    const r = Bot.fight(D, st, 'g2_queen', opts, rnd);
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
  const fails = {};
  res.filter((r) => !r.clear).forEach((r) => { const k = r.at || r.stuck || (r.bossTries ? 'boss' : 'ch1'); fails[k] = (fails[k] || 0) + 1; });
  return {
    runs: n, clear: pct(cl), bossFirstTry: pct(first), lvStart: avg(res, 'lvStart'),
    lvAtBoss: avg(res.filter((r) => r.lvBoss), 'lvBoss'), lvEnd: avg(cl, 'lvEnd'), lossesOnTheWay: avg(res, 'losses'), bossRounds: avg(cl, 'rounds'), fails,
    boss: { lv9Combo: boss(n, 9, {}), lv9NoCombo: boss(n, 9, { combos: false }), lv13NoCombo: boss(n, 13, { combos: false }), lv13Combo: boss(n, 13, {}) }
  };
}
if (require.main === module) console.log(JSON.stringify(main(+process.argv[2] || 200), null, 1));
module.exports = { D, run, boss, main, join, leave, sceneEnd, nextChapter, playCh1, ROUTE, DG };
