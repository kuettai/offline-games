// Pip Star Crew chapter 5 bot sim. Plays chapters 1-4 with their bots (tools/rpg-star-ch4-sim.js; the save carries
// over), hands off to chapter 5 (c5_door: Rook-7 stays, Joss joins as a guest), then plays chapter 5's main path (no
// farming, no side jobs): Frost flats, Brindle sky, Brindle Base (rest, Tully's shop), the Ice road, the Rime field,
// the drill shed (Drill Cart), the Drill tunnel, Crater camp, the Crystal shelf, the vault door, the Vault guard elite,
// then the Ice Vents (11 walkers, the chests, the Frost III ice wall and the Star Room half the time, Kes's tips), the
// c5_titan scene (Star Fall) and the Frost Titan. Up to 3 Titan tries.
// Run: node tools/rpg-star-ch5-sim.js [runs, default 200]
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');
const Res = require('./rpg-star-resist.js');   // STAR_RESIST=1: a player who wears resist gear
const Bot = require('./rpg-star-ch5-bot.js');
const Sim4 = require('./rpg-star-ch4-sim.js');
const D = Sim4.D;

const ROUTE = ['c5_p1', 'c5_p3', 'c5_p4', 'c5_p5', 'c5_p9', 'c5_p11', 'c5_p12', 'c5_p15', 'c5_p17', 'c5_p20', 'c5_p22', 'c5_p23'];
const VENTS = ['v1', 'v2', 'k1', 'v3', 'v4', 'v9', 'k2', 'k3', 'wall', 'v5', 'v6', 'v10', 'k4', 'k5', 'pad', 'v7', 'v11', 'camp', 'k6', 'v8', 'camp', 'boss'];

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
// The shop: what the preview shows as better and the crew can pay for, weapons first; then Moon Gels and Thaw Gels.
function shop(st, sid) {
  Res.buy(D, st, sid);   // STAR_RESIST=1: resist pieces first
  const stock = D.shops[sid].stock;
  ['c5_glacierfists', 'c5_rimeblaster', 'c5_starstaff', 'c5_moonwrench', 'c5_furcoat', 'c5_ventplate'].forEach((id) => {
    if (!stock.includes(id) || st.gold < RPG.price(D, id) + 150) return;
    const who = RPG.gearPreview(D, st, id).filter((r) => r.can && !r.same && r.rows.reduce((s, x) => s + (x.stat === 'hp' ? x.d / 3 : x.d), 0) > 0)[0];
    if (who) RPG.buyEquip(D, st, id, who.hero);
  });
  while ((st.items.c5_moongel || 0) < 3 && st.gold >= 150) RPG.buy(D, st, 'c5_moongel');
  while ((st.items.c5_thawgel || 0) < 3 && st.gold >= 70) RPG.buy(D, st, 'c5_thawgel');
  equipBest(st);
}
// One run from a fresh game (ch1-4 by their bots), or from a ch4-cleared save st.
function run(seed, opts, st) {
  opts = Object.assign({}, opts || {});
  if (!st) { const r4 = Sim4.run(seed, {}); if (!r4.clear) return { clear: false, ch4: false }; st = r4.st; }
  const rnd = RPG.rng(RPG.hash('bot5' + seed));
  st.dgs.c4_lab1 = { boss: true };   // the ch4 sim beats the Warden without the ui's boss flag
  const open = RPG.nextChapter(D, st);
  if (open !== 'c5_door') throw new Error('chapter 4 is not cleared');
  RPG.sceneEnd(D, st, open);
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
  let star = false;
  const walkDg = (id, steps) => {
    RPG.dgEnter(D, st, id);
    const rooms = D.dungeons[id].rooms, foe = (k) => rooms.flatMap((r) => r.foes || []).find((f) => f.id === k);
    const chest = (k) => rooms.map((r) => r.chests && r.chests[k]).find(Boolean);
    for (const s of steps) {
      if (s === 'boss') return 'boss';
      if (foe(s)) { if (!go(foe(s).group)) return s; continue; }
      if (s === 'wall') {   // half the players break the ice wall when Kip has Frost III, and find the Star Room
        if (RPG.known(D, st, 'kip').includes('frost3') && st.heroes.kip.en >= D.techs.frost3.cost && rnd() < 0.5) {
          st.heroes.kip.en -= D.techs.frost3.cost; star = true;
          RPG.takeLoot(D, st, rooms[5].chests.k7);
          st.heroes.kip.extra = (st.heroes.kip.extra || []).concat('cometshot'); st.heroes.kip.uses.cometshot = 1;
        }
        continue;
      }
      const C = chest(s);
      if (C) { RPG.takeLoot(D, st, C); equipBest(st); continue; }
      if (s === 'camp' || s === 'pad') RPG.rest(D, st);
    }
    return 'ok';
  };
  for (const p of ROUTE) {
    if (!RPG.walk(D, st, p)) return { clear: false, stuck: p, losses };
    const P = D.maps.ch5.places[p];
    if (P.kind === 'fight') { if (!go(P.group)) return { clear: false, at: p, losses, lvStart }; st.map.won[p] = 1; }
    if (P.kind === 'scene') RPG.sceneEnd(D, st, P.scene);
    if (P.kind === 'event') RPG.sceneChoose(D, st, P.scene, 0);
    if (P.kind === 'camp') RPG.healUse(D, st, RPG.healKey(st, 'map', p));   // RPG-RULES 6: heals once, then recharges
    if (P.kind === 'town') { RPG.innPay(D, st); st.safe = { place: p }; shop(st, 'c5_brindle'); }
  }
  const r1 = walkDg('c5_icevents', VENTS);
  if (r1 !== 'boss') return { clear: false, at: r1, losses, lvStart };
  RPG.sceneEnd(D, st, 'c5_titan');
  const lvBoss = st.heroes.kip.lv;
  if (process.env.SHOWEXP) console.log('boss at', st.party.map((h) => h + ' ' + st.heroes[h].lv).join(', '), 'gold', st.gold, 'items', JSON.stringify(st.items));
  let bossTries = 0;
  while (bossTries < 3) {
    bossTries++;
    const r = Bot.fight(D, st, 'c5_g_titan', opts, rnd);
    if (r.over === 'win') {
      RPG.finishFight(D, st, r.b); st.dgs.c5_icevents.boss = true; RPG.sceneEnd(D, st, 'c5_note');
      return { clear: true, lvStart, lvBoss, bossTries, losses, rounds: r.rounds, star, st };
    }
    losses++; RPG.loseWake(D, st);
  }
  return { clear: false, lvStart, lvBoss, bossTries, losses, star };
}
// Boss only, at a set level with chapter 5 shop gear: win % over n runs (a farming check uses a higher lv).
function boss(n, lv, opts) {
  let w = 0, rounds = 0;
  for (let i = 0; i < n; i++) {
    const st = RPG.newGame(D, 'h' + lv + ':' + i), rnd = RPG.rng(RPG.hash('hb5' + i));
    st.ch = 5;
    ['bex', 'lumo'].forEach((h) => RPG.join(D, st, h, false));
    for (const h of st.party) st.heroes[h].lv = lv;
    RPG.join(D, st, 'joss', true);
    st.heroes.kip.gear = { weapon: 'c5_rimeblaster', armor: 'c5_furcoat', charm: 'frostlens' };
    st.heroes.oda.gear = { weapon: 'c5_moonwrench', armor: 'c4_rootmail', charm: 'pumpgear' };
    st.heroes.bex.gear = { weapon: 'c5_glacierfists', armor: 'c5_keepercloak', charm: 'c3_brineboots' };
    st.heroes.lumo.gear = { weapon: 'c5_starstaff', armor: 'c4_labcoat', charm: 'c3_pearlcharm' };
    st.items.c5_moongel = 3; st.items.c5_thawgel = 3;
    ['freezelock', 'arcrush', 'icegale', 'sunlance', 'thunderdrop', 'heathammer', 'starfall'].forEach((c) => { st.book[c] = true; });
    Res.dress(D, st, 5);
    RPG.rest(D, st);
    const r = Bot.fight(D, st, 'c5_g_titan', opts, rnd);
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
  const ch5 = res.filter((r) => r.ch4 !== false), cl = res.filter((r) => r.clear), reached = res.filter((r) => r.lvBoss), first = cl.filter((r) => r.bossTries === 1);
  const pct = (a, of) => Math.round(a.length * 1000 / (of || res.length)) / 10;
  const avg = (a, k) => a.length ? Math.round(a.reduce((s, r) => s + (r[k] || 0), 0) * 100 / a.length) / 100 : 0;
  const fails = {};
  res.filter((r) => !r.clear).forEach((r) => { const k = r.at || r.stuck || (r.bossTries ? 'boss' : 'ch1-4'); fails[k] = (fails[k] || 0) + 1; });
  const lvs = {};
  reached.forEach((r) => { lvs[r.lvBoss] = (lvs[r.lvBoss] || 0) + 1; });
  return {
    runs: res.length, reachCh5: ch5.length, clear: pct(cl, ch5.length), bossFirstTry: pct(first, reached.length),
    lvStart: avg(ch5, 'lvStart'), lvAtBoss: avg(reached, 'lvBoss'), lvAtBossSpread: lvs, lossesOnTheWay: avg(ch5, 'losses'), bossRounds: avg(cl, 'rounds'),
    starRoom: pct(reached.filter((r) => r.star), reached.length), fails,
    boss: { lv20: boss(n, 20, {}), lv21: boss(n, 21, {}), lv22: boss(n, 22, {}), lv24: boss(n, 24, {}), lv21NoCombo: boss(n, 21, { combos: false }),
      lv21FrostFirst: boss(n, 21, { lead: 'kip' }) }
  };
}
if (require.main === module) {
  const n = +process.argv[2] || 200;
  console.log(JSON.stringify(sum(main(n), n), null, 1));
}
module.exports = { D, run, boss, main, sum, shop, ROUTE };
