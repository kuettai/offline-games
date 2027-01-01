// Pip Star Crew chapter 4 bot sim. Plays chapters 1-3 with their bots (tools/rpg-star-ch3-sim.js; the save carries
// over), hands off to chapter 4, then plays chapter 4's main path (no farming, no side jobs): the Glass flats, Lab
// Camp (rest, shop), the Dig road, the Sunk hut, the lab door, Lab 0 (7 walkers, its chests, the Sleepy Bot: Nap Time,
// the cracked panel half the time), Rook-7 joins, the Old console (even runs: Comet Cannon) or the Store room (odd
// runs), the pod, the hold-out at the Pod Hall doors, Safe Haven, the Root tunnel, the Rust kennel, the Root gate
// elite, then Lab 1 (9 walkers, the Caretaker Pass, the cracked wall half the time), Rust Breaker and the Hush Warden.
// Half the runs use the Caretaker Pass (opts.pass). Up to 3 Warden tries.
// Run: node tools/rpg-star-ch4-sim.js [runs, default 200]
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');
const Res = require('./rpg-star-resist.js');   // STAR_RESIST=1: a player who wears resist gear
const Bot = require('./rpg-star-ch4-bot.js');
const Sim3 = require('./rpg-star-ch3-sim.js');
const D = Sim3.D;

const ROUTE = ['c4_p1', 'c4_p3', 'c4_p4', 'c4_p7', 'c4_p9', 'c4_p10', 'c4_p11', 'side', 'c4_p15', 'c4_p16', 'c4_p17', 'c4_p19', 'c4_p22', 'c4_p23', 'c4_p24'];
const LAB0 = ['z1', 'z2', 'z6', 'c1', 'z3', 'z4', 'c2', 'c3', 'z5', 'z7', 'c4', 'c5', 'napbot', 'camp'];
const LAB1 = ['y1', 'y2', 'y8', 'd1', 'y3', 'y4', 'd2', 'd3', 'y5', 'y6', 'd4', 'camp', 'y7', 'y9', 'camp', 'boss'];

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
// The shop: what the preview shows as better and the crew can pay for, weapons first; then Lab Gels.
function shop(st, sid) {
  Res.buy(D, st, sid);   // STAR_RESIST=1: resist pieces first
  const stock = D.shops[sid].stock;
  ['c4_rootfists', 'c4_ionblaster', 'c4_glowstaff', 'c4_novaarm', 'c4_labwrench', 'c4_rootmail', 'c4_labcoat'].forEach((id) => {
    if (!stock.includes(id) || st.gold < RPG.price(D, id) + 100) return;
    const who = RPG.gearPreview(D, st, id).filter((r) => r.can && !r.same && r.rows.reduce((s, x) => s + (x.stat === 'hp' ? x.d / 3 : x.d), 0) > 0)[0];
    if (who) RPG.buyEquip(D, st, id, who.hero);
  });
  while (stock.includes('c4_labgel') && (st.items.c4_labgel || 0) < 4 && st.gold >= 60) RPG.buy(D, st, 'c4_labgel');
  equipBest(st);
}
// One run from a fresh game (ch1-3 by their bots), or from a ch3-cleared save st.
function run(seed, opts, st) {
  opts = Object.assign({ pass: seed % 2 === 0 }, opts || {});
  if (!st) { const r3 = Sim3.run(seed, {}); if (!r3.clear) return { clear: false, ch3: false }; st = r3.st; }
  const rnd = RPG.rng(RPG.hash('bot4' + seed));
  st.dgs.c3_wreck = { boss: true };   // the ch3 sim beats the Salt Wyrm without the ui's boss flag
  const open = RPG.nextChapter(D, st);
  if (open !== 'c4_intro') throw new Error('chapter 3 is not cleared');
  RPG.sceneEnd(D, st, open);
  const lvStart = st.heroes.kip.lv;
  let losses = 0, held = null;
  const go = (g) => {
    for (let t = 0; t < 4; t++) {
      const r = Bot.fight(D, st, g, opts, rnd);
      if (r.over === 'win') { if (r.b.held) held = { rounds: r.rounds, tips: r.b.foes.filter((f) => f.down).length }; RPG.finishFight(D, st, r.b); equipBest(st); return true; }
      losses++; RPG.loseWake(D, st);   // a loss: 20% gold (at least the inn price), else half HP
    }
    return false;
  };
  const walkDg = (id, steps) => {
    RPG.dgEnter(D, st, id);
    const rooms = D.dungeons[id].rooms, foe = (k) => rooms.flatMap((r) => r.foes || []).find((f) => f.id === k);
    const chest = (k) => rooms.map((r) => r.chests && r.chests[k]).find(Boolean);
    for (const s of steps) {
      if (s === 'boss') return 'boss';
      if (foe(s)) { if (!go(foe(s).group)) return s; continue; }
      const C = chest(s);
      if (C) { if (C.secret && rnd() < 0.5) continue; RPG.takeLoot(D, st, C); equipBest(st); continue; }
      if (s === 'camp') RPG.rest(D, st);
      if (s === 'napbot') RPG.npcGift(D, st, rooms[2].npcs.napbot);
    }
    return 'ok';
  };
  for (let p of ROUTE) {
    if (p === 'side') p = seed % 2 === 0 ? 'c4_p13' : 'c4_p12';
    if (!RPG.walk(D, st, p)) return { clear: false, stuck: p, losses };
    const P = D.maps.ch4.places[p];
    if (P.kind === 'fight') { if (!go(P.group)) return { clear: false, at: p, losses, lvStart }; st.map.won[p] = 1; if (p === 'c4_p16') RPG.sceneEnd(D, st, 'c4_doors'); }
    if (P.kind === 'scene') RPG.sceneEnd(D, st, P.scene);
    if (P.kind === 'event') RPG.sceneChoose(D, st, P.scene, 0);
    if (P.kind === 'town') { RPG.innPay(D, st); st.safe = { place: p }; shop(st, 'c4_camp'); }
    if (P.kind === 'dungeon' && P.dungeon === 'c4_lab0') { const r = walkDg('c4_lab0', LAB0); if (r !== 'ok') return { clear: false, at: r, losses, lvStart }; st.dg = null; }
  }
  const r1 = walkDg('c4_lab1', LAB1);
  if (r1 !== 'boss') return { clear: false, at: r1, losses, lvStart };
  RPG.sceneEnd(D, st, 'c4_warden');
  const lvBoss = st.heroes.kip.lv;
  if (process.env.SHOWEXP) console.log('boss at', st.party.map((h) => h + ' ' + st.heroes[h].lv).join(', '), 'gold', st.gold);
  let bossTries = 0;
  while (bossTries < 3) {
    bossTries++;
    const r = Bot.fight(D, st, 'c4_g_warden', opts, rnd);
    if (r.over === 'win') {
      RPG.finishFight(D, st, r.b); RPG.sceneEnd(D, st, 'c4_dad');
      return { clear: true, lvStart, lvBoss, bossTries, losses, rounds: r.rounds, held, pass: opts.pass, st };
    }
    losses++; RPG.loseWake(D, st);
  }
  return { clear: false, lvStart, lvBoss, bossTries, losses, held, pass: opts.pass };
}
// Boss only, at a set level with chapter 4 shop gear: win % over n runs (a farming check uses a higher lv).
function boss(n, lv, opts) {
  let w = 0, rounds = 0;
  for (let i = 0; i < n; i++) {
    const st = RPG.newGame(D, 'h' + lv + ':' + i), rnd = RPG.rng(RPG.hash('hb' + i));
    st.ch = 4;
    ['bex', 'lumo', 'rook'].forEach((h) => RPG.join(D, st, h, false));
    for (const h of st.party) st.heroes[h].lv = lv;
    st.heroes.kip.gear = { weapon: 'c4_ionblaster', armor: 'c4_labcoat', charm: 'frostlens' };
    st.heroes.oda.gear = { weapon: 'c4_labwrench', armor: 'c3_saltmail', charm: 'pumpgear' };
    st.heroes.bex.gear = { weapon: 'c4_rootfists', armor: 'c4_rootmail', charm: 'c3_brineboots' };
    st.heroes.lumo.gear = { weapon: 'c4_glowstaff', armor: 'c3_robe', charm: 'c3_pearlcharm' };
    st.heroes.rook.gear = { weapon: 'c4_oldarm', armor: 'c4_caremesh', charm: null };
    st.items.c4_labgel = 3; st.items.c4_pass = 1;
    ['freezelock', 'arcrush', 'icegale', 'safehaven', 'rustbreaker'].forEach((c) => { st.book[c] = true; });
    Res.dress(D, st, 4);
    RPG.rest(D, st);
    const r = Bot.fight(D, st, 'c4_g_warden', Object.assign({ pass: i % 2 === 0 }, opts), rnd);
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
  const cl = res.filter((r) => r.clear), reached = res.filter((r) => r.lvBoss), first = cl.filter((r) => r.bossTries === 1);
  const pct = (a, of) => Math.round(a.length * 1000 / (of || res.length)) / 10;
  const avg = (a, k) => a.length ? Math.round(a.reduce((s, r) => s + (r[k] || 0), 0) * 100 / a.length) / 100 : 0;
  const fails = {};
  res.filter((r) => !r.clear).forEach((r) => { const k = r.at || r.stuck || (r.bossTries ? 'boss' : 'ch1-3'); fails[k] = (fails[k] || 0) + 1; });
  const ch4 = res.filter((r) => r.ch3 !== false);
  const pass = reached.filter((r) => r.pass), noPass = reached.filter((r) => !r.pass);
  return {
    runs: res.length, reachCh4: ch4.length, clear: pct(cl, ch4.length), bossFirstTry: pct(first, reached.length),
    firstTryPass: pct(pass.filter((r) => r.clear && r.bossTries === 1), pass.length), firstTryNoPass: pct(noPass.filter((r) => r.clear && r.bossTries === 1), noPass.length),
    lvStart: avg(ch4, 'lvStart'), lvAtBoss: avg(reached, 'lvBoss'), lossesOnTheWay: avg(ch4, 'losses'), bossRounds: avg(cl, 'rounds'),
    holdOutTipsBroken: avg(ch4.filter((r) => r.held).map((r) => r.held), 'tips'), fails,
    boss: { lv16: boss(n, 16, {}), lv17: boss(n, 17, {}), lv18: boss(n, 18, {}), lv20: boss(n, 20, {}), lv18NoCombo: boss(n, 18, { combos: false }), lv20NoCombo: boss(n, 20, { combos: false }) }
  };
}
if (require.main === module) {
  const n = +process.argv[2] || 200;
  console.log(JSON.stringify(sum(main(n), n), null, 1));
}
module.exports = { D, run, boss, main, sum, shop, ROUTE };
