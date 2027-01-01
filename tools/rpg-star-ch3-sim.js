// Pip Star Crew chapter 3 bot sim. Plays chapters 1 and 2 with their bots (tools/rpg-star-ch2-sim.js; the save carries
// over), hands off to chapter 3, then plays chapter 3's main path (no farming): q1, the market stairs, Saltmarket
// (rest, shop, half the runs answer Squawk's Riddle), the library boat (Lumo joins), q7, q10, the rail scene (Ice
// Gale), q13, the dune camp, the Anchor Crab, then the Wreck's 11 walkers, its chests and the Salt Wyrm.
// Run: node tools/rpg-star-ch3-sim.js [runs, default 200]
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');
const Res = require('./rpg-star-resist.js');   // STAR_RESIST=1: a player who wears resist gear
const Bot = require('./rpg-star-ch3-bot.js');
const Sim2 = require('./rpg-star-ch2-sim.js');
const D = Sim2.D;

const ROUTE = ['q1', 'q3', 'q4', 'q5', 'q7', 'q10', 'q12', 'q13', 'q16', 'q18'];
const DG = ['w1', 'w2', 'w9', 'n1', 'w3', 'w4', 'h1', 'n2', 'pad', 'w5', 'w6', 'w10', 'n3', 'cap', 'w7', 'w8', 'w11', 'camp', 'boss'];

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
// The shop: what a player sees as better (the preview) and can pay for, best first; then Sea Gels.
function shop(st, sid) {
  Res.buy(D, st, sid);   // STAR_RESIST=1: resist pieces first
  const stock = D.shops[sid].stock;
  ['c3_tidefists', 'c3_harpoon', 'c3_coralstaff', 'c3_anchorwrench', 'c3_saltmail'].forEach((id) => {
    if (!stock.includes(id) || st.gold < RPG.price(D, id) + 60) return;
    const who = RPG.gearPreview(D, st, id).filter((r) => r.can && !r.same && r.rows.reduce((s, x) => s + (x.stat === 'hp' ? x.d / 3 : x.d), 0) > 0)[0];
    if (who) RPG.buyEquip(D, st, id, who.hero);
  });
  while (stock.includes('c3_seagel') && (st.items.c3_seagel || 0) < 4 && st.gold >= 45) RPG.buy(D, st, 'c3_seagel');
  equipBest(st);
}
// One run from a fresh game (ch1 + ch2 by their bots), or from a ch2-cleared save st.
function run(seed, opts, st) {
  if (!st) { const r2 = Sim2.run(seed, {}); if (!r2.clear) return { clear: false, ch2: false }; st = r2.st; }
  const rnd = RPG.rng(RPG.hash('bot3' + seed));
  st.dgs.mothcave = { boss: true };   // the ch2 sim beats the Dust Queen without walking the cave
  const open = RPG.nextChapter(D, st);
  if (open !== 'c3intro') throw new Error('chapter 2 is not cleared');
  RPG.sceneEnd(D, st, open);
  const lvStart = st.heroes.kip.lv, goldStart = st.gold;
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
    const P = D.maps.ch3.places[p];
    if (P.kind === 'fight') { if (!go(P.group)) return { clear: false, at: p, losses, lvStart }; st.map.won[p] = 1; }
    if (P.kind === 'scene') RPG.sceneEnd(D, st, P.scene);
    if (P.kind === 'camp') { RPG.healUse(D, st, RPG.healKey(st, 'map', p)); st.safe = { place: p }; }
    if (P.kind === 'town') {
      RPG.innPay(D, st); st.safe = { place: p };
      shop(st, 'c3_market'); shop(st, 'c3_tinker');
      if (seed % 2 === 0) { RPG.jobTake(D, st, 'c3_parrot'); D.jobs.c3_parrot.need.asks.forEach((q) => RPG.jobAnswer(D, st, 'c3_parrot', q.right)); RPG.jobTurnIn(D, st, 'c3_parrot'); }
    }
  }
  RPG.walk(D, st, 'q19');
  RPG.dgEnter(D, st, 'c3_wreck');
  const rooms = D.dungeons.c3_wreck.rooms, foe = (id) => rooms.flatMap((r) => r.foes || []).find((f) => f.id === id);
  const chest = (id) => rooms.map((r) => r.chests && r.chests[id]).find(Boolean);
  let lvBoss = 0, bossTries = 0;
  for (const s of DG) {
    if (/^w/.test(s) && !go(foe(s).group)) return { clear: false, at: s, losses, lvStart };
    if (/^[nhc]/.test(s) && chest(s)) { RPG.takeLoot(D, st, chest(s)); equipBest(st); }
    if (s === 'pad' || s === 'camp') RPG.rest(D, st);
    if (s === 'boss') {
      RPG.sceneEnd(D, st, 'c3_wyrm');
      lvBoss = st.heroes.kip.lv;
      if (process.env.SHOWEXP) console.log('boss at', st.party.map((h) => h + ' ' + st.heroes[h].lv).join(', '), 'gold', st.gold);
      while (bossTries < 3) {
        bossTries++;
        const r = Bot.fight(D, st, 'c3_g_wyrm', opts, rnd);
        if (r.over === 'win') {
          RPG.finishFight(D, st, r.b); RPG.sceneEnd(D, st, 'c3_iknew');
          return { clear: true, lvStart, lvBoss, bossTries, losses, rounds: r.rounds, goldStart, party: st.party.join(), st };
        }
        losses++; RPG.loseWake(D, st);
      }
      return { clear: false, lvStart, lvBoss, bossTries, losses };
    }
  }
  return { clear: false, losses };
}
// Boss only, at a set level with chapter 3 shop gear: win % over n runs (a farming check uses a higher lv).
function boss(n, lv, opts) {
  let w = 0, rounds = 0;
  for (let i = 0; i < n; i++) {
    const st = RPG.newGame(D, 'w' + lv + ':' + i), rnd = RPG.rng(RPG.hash('wb' + i));
    st.ch = 3;
    RPG.join(D, st, 'bex', false); RPG.join(D, st, 'lumo', false);
    for (const h of st.party) st.heroes[h].lv = lv;
    st.heroes.kip.gear = { weapon: 'c3_harpoon', armor: 'c3_saltmail', charm: 'frostlens' };
    st.heroes.oda.gear = { weapon: 'c3_anchorwrench', armor: 'dunemail', charm: 'pumpgear' };
    st.heroes.bex.gear = { weapon: 'c3_tidefists', armor: 'c3_saltmail', charm: 'c3_brineboots' };
    st.heroes.lumo.gear = { weapon: 'c3_coralstaff', armor: 'c3_robe', charm: 'c3_pearlcharm' };
    st.items.c3_seagel = 3; st.items.cookgel = 2; st.book.freezelock = st.book.arcrush = st.book.icegale = true;
    Res.dress(D, st, 3);
    RPG.rest(D, st);
    const r = Bot.fight(D, st, 'c3_g_wyrm', opts, rnd);
    if (r.over === 'win') { w++; rounds += r.rounds; }
  }
  return { win: Math.round(w * 1000 / n) / 10, rounds: w ? Math.round(rounds * 10 / w) / 10 : 0 };
}
function main(n, from, to) {
  const res = [];
  for (let i = from || 0; i < (to || n); i++) { const r = run(i, {}); delete r.st; res.push(r); }
  return res;
}
function sum(res, n) {
  const cl = res.filter((r) => r.clear), first = res.filter((r) => r.clear && r.bossTries === 1);
  const reached = res.filter((r) => r.lvBoss);
  const pct = (a, of) => Math.round(a.length * 1000 / (of || res.length)) / 10;
  const avg = (a, k) => a.length ? Math.round(a.reduce((s, r) => s + (r[k] || 0), 0) * 100 / a.length) / 100 : 0;
  const fails = {};
  res.filter((r) => !r.clear).forEach((r) => { const k = r.at || r.stuck || (r.bossTries ? 'boss' : 'ch1-2'); fails[k] = (fails[k] || 0) + 1; });
  return {
    runs: res.length, clear: pct(cl), bossFirstTry: pct(first, reached.length), lvStart: avg(res, 'lvStart'),
    lvAtBoss: avg(reached, 'lvBoss'), lossesOnTheWay: avg(res, 'losses'), bossRounds: avg(cl, 'rounds'), fails,
    boss: { lv14Combo: boss(n, 14, {}), lv14NoCombo: boss(n, 14, { combos: false }), lv18NoCombo: boss(n, 18, { combos: false }), lv18Combo: boss(n, 18, {}) }
  };
}
if (require.main === module) {
  const n = +process.argv[2] || 200;
  console.log(JSON.stringify(sum(main(n), n), null, 1));
}
module.exports = { D, run, boss, main, sum, shop, ROUTE, DG };
