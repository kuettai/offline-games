// Pip Star Crew chapter 6 bot sim. Plays chapters 1-5 with their bots (tools/rpg-star-ch5-sim.js; the save carries
// over), hands off to chapter 6 (c6_intro), then plays chapter 6's main path (no farming, no side jobs): the Outer
// ring, the Drift, Drift Dock (rest, Vendy's stall), the Cargo spoke, the Mirror field, the Falling beam, the Hull road,
// the Garden deck camp, the Quiet stair, then the Ring Station room by room (every walker, the chests, the three
// bridge switches and their pockets, one pad a floor; the Quiet Deck speakers half the time, as Old Ozzie hints, which
// teach Iron Stance; the Vine Store's cracked wall a third of the time), Tock's tips, the c6_core scene and the Hush
// Core in three forms (Rook-7 back at form 2). Up to 3 tries; a loss sends the crew back to the camp, form 1 again.
// Run: node tools/rpg-star-ch6-sim.js [runs, default 200] [from] [to]
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');
const Res = require('./rpg-star-resist.js');   // STAR_RESIST=1: a player who wears resist gear
const Bot = require('./rpg-star-ch6-bot.js');
const Sim5 = require('./rpg-star-ch5-sim.js');
const D = Sim5.D;

const ROUTE = ['c6_p1', 'c6_p3', 'c6_p4', 'c6_p5', 'c6_p9', 'c6_p11', 'c6_p13', 'c6_p16', 'c6_p20', 'c6_p21'];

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
// The shop: what the preview shows as better and the crew can pay for, weapons first; then Star Gels and a Life Dew.
function shop(st, sid) {
  Res.buy(D, st, sid);   // STAR_RESIST=1: resist pieces first
  const stock = D.shops[sid].stock;
  ['c6_ringfists', 'c6_ringblaster', 'c6_skystaff', 'c6_gardenwrench', 'c6_driftsuit', 'c6_ringplate'].forEach((id) => {
    if (!stock.includes(id) || st.gold < RPG.price(D, id) + 200) return;
    const who = RPG.gearPreview(D, st, id).filter((r) => r.can && !r.same && r.rows.reduce((s, x) => s + (x.stat === 'hp' ? x.d / 3 : x.d), 0) > 0)[0];
    if (who) RPG.buyEquip(D, st, id, who.hero);
  });
  while ((st.items.c6_stargel || 0) < 4 && st.gold >= 90) RPG.buy(D, st, 'c6_stargel');
  while ((st.items.c6_lifedew || 0) < 1 && st.gold >= 300) RPG.buy(D, st, 'c6_lifedew');
  while ((st.items.c6_ringcell || 0) < 3 && st.gold >= 120) RPG.buy(D, st, 'c6_ringcell');
  equipBest(st);
}
// One run from a fresh game (ch1-5 by their bots), or from a ch5-cleared save st.
function run(seed, opts, st) {
  opts = Object.assign({}, opts || {});
  if (!st) { const r5 = Sim5.run(seed, {}); if (!r5.clear) return { clear: false, ch5: false }; st = r5.st; }
  const rnd = RPG.rng(RPG.hash('bot6' + seed));
  st.dgs.c5_icevents = { boss: true };
  const open = RPG.nextChapter(D, st);
  if (open !== 'c6_intro') throw new Error('chapter 5 is not cleared');
  RPG.sceneEnd(D, st, open);
  const lvStart = st.heroes.kip.lv;
  let losses = 0, iron = false;
  const lost = {};
  const go = (g) => {
    for (let t = 0; t < 4; t++) {
      const r = Bot.fight(D, st, g, opts, rnd);
      if (r.over === 'win') { RPG.finishFight(D, st, r.b); equipBest(st); return true; }
      losses++; lost[g] = (lost[g] || 0) + 1; RPG.loseWake(D, st);   // a loss: 20% gold (at least the inn price), else half HP
    }
    return false;
  };
  for (const p of ROUTE) {
    if (!RPG.walk(D, st, p)) return { clear: false, stuck: p, losses };
    const P = D.maps.ch6.places[p];
    if (P.kind === 'fight') { if (!go(P.group)) return { clear: false, at: p, losses, lvStart }; st.map.won[p] = 1; }
    if (P.kind === 'scene') RPG.sceneEnd(D, st, P.scene);
    if (P.kind === 'event') RPG.sceneChoose(D, st, P.scene, 0);
    if (P.kind === 'camp') RPG.healUse(D, st, RPG.healKey(st, 'map', p));   // RPG-RULES 6: heals once, then recharges
    if (P.kind === 'town') { RPG.innPay(D, st); st.safe = { place: p }; shop(st, 'c6_dockshop'); }
  }
  // the Ring Station, room by room
  RPG.dgEnter(D, st, 'c6_ring');
  const rooms = D.dungeons.c6_ring.rooms;
  for (let i = 0; i < rooms.length; i++) {
    const R = rooms[i];
    for (const f of R.foes || []) if (!go(f.group)) return { clear: false, at: 'ring' + i, losses, lvStart };
    if (R.sw && !Array.isArray(R.sw)) st.flags[R.sw.flag] = true;
    if (Array.isArray(R.sw) && rnd() < 0.5) { RPG.sceneEnd(D, st, R.swScene); iron = true; }   // the speakers, in order
    for (const k of Object.keys(R.chests || {})) {
      const C = R.chests[k];
      if (C.secret && rnd() >= 1 / 3) continue;
      RPG.takeLoot(D, st, C); equipBest(st);
    }
    if (R.pad || R.camp) RPG.rest(D, st);
  }
  RPG.sceneEnd(D, st, 'c6_core');
  const lvBoss = st.heroes.kip.lv;
  if (process.env.SHOWEXP) console.log('boss at', st.party.map((h) => h + ' ' + st.heroes[h].lv).join(', '), 'rook', st.heroes.rook && st.heroes.rook.lv, 'gold', st.gold, 'items', JSON.stringify(st.items));
  let bossTries = 0, form = 0;
  while (bossTries < 3) {
    bossTries++;
    const r = Bot.fight(D, st, 'c6_g_hush1', opts, rnd);
    form = Math.max(form, r.form);
    if (r.over === 'win') {
      RPG.finishFight(D, st, r.b); st.dgs.c6_ring.boss = true;
      D.maps.ch6.ending.forEach((s) => RPG.sceneEnd(D, st, s));
      return { clear: true, lvStart, lvBoss, bossTries, losses, lost, rounds: r.rounds, iron, st };
    }
    losses++; RPG.loseWake(D, st);
  }
  return { clear: false, lvStart, lvBoss, bossTries, losses, lost, iron, form };
}
// Boss only, at a set level with chapter 6 shop gear: win % over n runs (a farming check uses a higher lv).
function boss(n, lv, opts) {
  let w = 0, rounds = 0;
  const forms = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const st = RPG.newGame(D, 'h' + lv + ':' + i), rnd = RPG.rng(RPG.hash('hb6' + i));
    st.ch = 6;
    ['bex', 'lumo'].forEach((h) => RPG.join(D, st, h, false));
    for (const h of st.party) st.heroes[h].lv = lv;
    st.heroes.rook = { lv: 20, exp: 0, hp: 0, en: 0, down: false, uses: {}, gear: { weapon: 'c4_novaarm', armor: 'c4_wardenplate', charm: 'c4_hushcharm' }, away: true };
    st.heroes.kip.gear = { weapon: 'c6_ringblaster', armor: 'c6_driftsuit', charm: 'frostlens' };
    st.heroes.oda.gear = { weapon: 'c6_gardenwrench', armor: 'c6_driftsuit', charm: 'pumpgear' };
    st.heroes.bex.gear = { weapon: 'c6_ringfists', armor: 'c6_ringplate', charm: 'c3_brineboots' };
    st.heroes.lumo.gear = { weapon: 'c6_skystaff', armor: 'c6_driftsuit', charm: 'c3_pearlcharm' };
    st.items.c6_stargel = 4; st.items.c6_lifedew = 1; st.items.c6_ringcell = 3; st.items.c4_cell = 6;
    if (opts.cometshot !== false) RPG.teach(D, st, 'kip', 'cometshot');
    if (opts.iron) RPG.teach(D, st, 'bex', 'ironstance');
    ['freezelock', 'arcrush', 'icegale', 'sunlance', 'thunderdrop', 'heathammer', 'safehaven', 'rustbreaker', 'cometcannon', 'starfall', 'greenshield'].forEach((c) => { st.book[c] = true; });
    if (opts.iron) st.book.dawnbreak = true;
    Res.dress(D, st, 6);
    RPG.rest(D, st);
    const r = Bot.fight(D, st, 'c6_g_hush1', opts, rnd);
    forms[r.form]++;
    if (r.over === 'win') { w++; rounds += r.rounds; }
  }
  return { win: Math.round(w * 1000 / n) / 10, rounds: w ? Math.round(rounds * 10 / w) / 10 : 0, reachedForm: forms.slice(1) };
}
function main(n, from, to) {
  const res = [];
  for (let i = from || 0; i < (to || n); i++) { const r = run(i, {}); delete r.st; res.push(r); }
  return res;
}
function sum(res, n) {
  const ch6 = res.filter((r) => r.ch5 !== false), cl = res.filter((r) => r.clear), reached = res.filter((r) => r.lvBoss), first = cl.filter((r) => r.bossTries === 1);
  const pct = (a, of) => Math.round(a.length * 1000 / (of || res.length)) / 10;
  const avg = (a, k) => a.length ? Math.round(a.reduce((s, r) => s + (r[k] || 0), 0) * 100 / a.length) / 100 : 0;
  const fails = {};
  res.filter((r) => !r.clear && r.ch5 !== false).forEach((r) => { const k = r.at || r.stuck || (r.bossTries ? 'boss form ' + r.form : '?'); fails[k] = (fails[k] || 0) + 1; });
  const lost = {};
  res.forEach((r) => Object.entries(r.lost || {}).forEach(([g, k]) => { lost[g] = (lost[g] || 0) + k; }));
  const lvs = {};
  reached.forEach((r) => { lvs[r.lvBoss] = (lvs[r.lvBoss] || 0) + 1; });
  return {
    runs: res.length, reachCh6: ch6.length, clear: pct(cl, ch6.length), bossFirstTry: pct(first, reached.length),
    lvStart: avg(ch6, 'lvStart'), lvAtBoss: avg(reached, 'lvBoss'), lvAtBossSpread: lvs, lossesOnTheWay: avg(ch6, 'losses'), bossRounds: avg(cl, 'rounds'),
    ironStance: pct(reached.filter((r) => r.iron), reached.length), fails, lostTo: lost,
    boss: process.env.NOBOSS ? null : { lv24: boss(n, 24, {}), lv25: boss(n, 25, {}), lv26: boss(n, 26, {}), lv28: boss(n, 28, {}), lv25NoCombo: boss(n, 25, { combos: false }),
      lv25Iron: boss(n, 25, { iron: true }) }
  };
}
if (require.main === module) {
  const n = +process.argv[2] || 200;
  console.log(JSON.stringify(sum(main(n, +process.argv[3] || 0, +process.argv[4] || 0), n), null, 1));
}
module.exports = { D, run, boss, main, sum, shop, ROUTE };
