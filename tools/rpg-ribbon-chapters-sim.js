// Pip Ember & Ribbon chapters sim (ch1 on): plays each chapter's main path (no side branches, no farming) with the
// human-like bot (tools/rpg-ribbon-bot.js: it finds weak kinds, saves Steps for the last Knots, slips 1 time in 10 and
// spends early now and then), many times with different fight dice. A lost fight: rest, gold -20%, try again (4 tries;
// the boss 3). Shops: the bot buys the best gear it can pay for. Prints, per chapter and of the runs that reach it:
// clear %, end boss first-try %, mid boss first-try % (a map or dungeon boss that does not end the chapter), levels,
// losses on the way and who they lost to. Each chapter goes on from the save the one before left.
// Targets (owner, like Star Crew): clear about 90-98%, boss first try about 65-85%; chapter 1 easy for a first-timer.
// Run: node tools/rpg-ribbon-chapters-sim.js [runs, default 200] [last chapter, default the last in PATH]
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/ribbon/index.js').data;
const Bot = require('./rpg-ribbon-bot.js');

const PATH = {   // main path per chapter: route places in order, the end dungeon (its walking foes, chests, camp, boss)
  ch1: { route: ['p1', 'p2', 'p4', 'p7', 'p8', 'p11', 'p12', 'p15', 'p16', 'p17'], dg: 'c1_bridge', boss: 'c1_g_hound' },
  ch2: { route: ['q1', 'q2', 'q3', 'q6', 'q9', 'q10', 'q13', 'q15', 'q16', 'q17'], dg: 'c2_seacave', boss: 'c2_g_lantern' },
  ch3: { route: ['s1', 's2', 's4', 's7', 's9', 's23', 's10', 's11', 's12', 's13', 's14', 's17', 's18', 's21', 's22'], dg: 'c3_alley', boss: 'c3_g_grell' },
  ch4: { route: ['c4_p1', 'c4_p3', 'c4_p4', 'c4_p6', 'c4_p8', 'c4_p10', 'c4_p11', 'c4_p13', 'c4_p14', 'c4_p16', 'c4_p18', 'c4_p20', 'c4_p22', 'c4_p21'], dg: 'c4_shrine', boss: 'c4_g_shade' },
  ch5: { route: ['c5_p1', 'c5_p2', 'c5_p3', 'c5_p6', 'c5_p8', 'c5_p10', 'c5_p11', 'c5_p13', 'c5_p9', 'c5_p16', 'c5_p18', 'c5_p20', 'c5_p21'], dg: 'c5_grandstage', boss: 'c5_g_puppet' },
  ch6: { route: ['c6_p1', 'c6_p3', 'c6_p4', 'c6_p5', 'c6_p8', 'c6_p9', 'c6_p10', 'c6_p14', 'c6_p16', 'c6_p19'], dg: 'c6_front', boss: 'c6_g_hask' },
  ch7: { route: ['c7_p1', 'c7_p3', 'c7_p4', 'c7_p5', 'c7_p9', 'c7_p10', 'c7_p11', 'c7_p12', 'c7_p15', 'c7_p18', 'c7_p22'], dg: 'c7_highkeep', boss: 'c7_g_varek' }
};
const OPTS = process.env.SLOPPY ? { slip: 0.25, early: 0.35 } : { slip: 0.1, early: 0.15 };   // SLOPPY=1: a first-timer
const val = (g) => (g.atk || 0) * 1.2 + (g.def || 0) + (g.hp || 0) / 3;
function equipBest(st) {
  for (const h of st.party) for (let i = st.bag.length - 1; i >= 0; i--) {
    const id = st.bag[i], d = RPG.canWear(D, h, id) && RPG.compare(D, st, h, id);
    if (d && (d.atk || 0) * 1.2 + (d.def || 0) + (d.hp || 0) / 3 > 0) RPG.equip(D, st, h, i);
  }
}
function shop(st, sid) {
  const stock = D.shops[sid].stock.filter((g) => D.gear[g]).sort((a, c) => val(D.gear[c]) - val(D.gear[a]));
  for (const g of stock) {
    const G = D.gear[g], h = st.party.find((x) => RPG.canWear(D, x, g));
    if (!h || st.gold < G.price) continue;
    const cur = st.heroes[h].gear[G.slot];
    if (cur && val(D.gear[cur]) >= val(G)) continue;
    RPG.buy(D, st, g); equipBest(st);
  }
  while (st.gold >= 40 && (st.items.salve || 0) < 4) RPG.buy(D, st, 'salve');
}
function scene(st, id) { if (id && D.scenes[id] && !st.seen[id]) RPG.sceneEnd(D, st, id); }
// One fight with retries. Returns true on a win.
function go(st, g, rnd, out, tries) {
  for (let t = 0; t < (tries || 4); t++) {
    const r = Bot.fight(D, st, g, OPTS, rnd);
    if (r.over === 'win') { RPG.finishFight(D, st, r.b); equipBest(st); return t + 1; }
    out.losses++; out.lost[g] = (out.lost[g] || 0) + 1; RPG.loseWake(D, st);   // a loss: 20% gold (at least the inn price), else half HP
  }
  return 0;
}
// Play one chapter from the save st (already on its map). Returns { clear, lvBoss, bossTries, losses }.
function chapter(st, ch, rnd) {
  const P = PATH[ch], M = D.maps[ch], out = { clear: false, losses: 0, lvBoss: 0, bossTries: 0, midTries: null, lvMid: 0, lost: {} };
  for (const p of P.route.filter((q) => q !== M.boss)) {
    RPG.walk(D, st, p);
    const X = M.places[p];
    if (X.kind === 'scene') scene(st, X.scene);
    if (X.kind === 'fight' && D.groups[X.group].boss) {   // a mid boss on the map (Big Moss)
      out.lvMid = st.heroes[st.party[0]].lv;
      out.midTries = go(st, X.group, rnd, out, 3);
      if (!out.midTries) return out;
      st.map.won[p] = 1; scene(st, X.after);
    } else if (X.kind === 'fight') { if (!go(st, X.group, rnd, out)) return out; st.map.won[p] = 1; }
    if (X.kind === 'chest') RPG.takeLoot(D, st, X.chest), equipBest(st);
    if (X.kind === 'camp') RPG.healUse(D, st, RPG.healKey(st, 'map', p));   // RPG-RULES 6
    if (X.kind === 'town') { RPG.innPay(D, st);   // RPG-RULES 6: inns cost gold
      shop(st, D.towns[X.town].rooms.flatMap((R) => Object.values(R.npcs || {})).map((n) => n.shop).find(Boolean) || ch.replace('ch', 'c') + '_millbrook'); }
    if (X.kind === 'trader') shop(st, X.shop);
    if (X.kind === 'dungeon' && p !== M.boss && !dungeon(st, X.dungeon, rnd, out, false)) return out;   // a mid-boss dungeon
  }
  return dungeon(st, P.dg, rnd, out, true) ? out : out;
}
// Walk a dungeon: its foes, chests, camp, then its boss. end: the chapter's end boss (else a mid boss: out.midTries).
function dungeon(st, dg, rnd, out, end) {
  for (const R of D.dungeons[dg].rooms) {
    for (const f of R.foes || []) if (!go(st, f.group, rnd, out)) return false;
    Object.values(R.chests || {}).forEach((c) => { RPG.takeLoot(D, st, c); equipBest(st); });
    if (R.camp) RPG.rest(D, st);
    if (R.boss) {
      scene(st, R.boss.scene);
      const lv = st.heroes[st.party[0]].lv, tries = go(st, R.boss.group, rnd, out, 3);
      if (end) { out.lvBoss = lv; out.bossTries = tries; } else { out.lvMid = lv; out.midTries = tries; }
      if (!tries) return false;
      scene(st, R.boss.after);
      st.dgs[dg] = { boss: true };
      if (end) out.clear = true;
    }
  }
  return true;
}
function main(n, last) {
  const chs = Object.keys(PATH).slice(0, last || Object.keys(PATH).length), res = {};
  chs.forEach((c) => { res[c] = []; });
  for (let i = 0; i < n; i++) {
    const st = RPG.newGame(D, 'sim' + i), rnd = RPG.rng(RPG.hash('bot' + i));
    scene(st, D.start.scene);
    for (let k = 0; k < chs.length; k++) {
      if (k) scene(st, RPG.nextChapter(D, st));
      const a = chapter(st, chs[k], rnd);
      res[chs[k]].push(a);
      if (!a.clear) break;
    }
  }
  const sum = (L) => {
    const pct = (k, of) => of.length ? Math.round(of.filter(k).length * 1000 / of.length) / 10 : 0, avg = (f, of) => of.length ? Math.round(of.reduce((s, r) => s + f(r), 0) * 100 / of.length) / 100 : 0;
    const mid = L.filter((r) => r.midTries != null || r.lvMid);
    const o = { reach: L.length, clear: pct((r) => r.clear, L), bossFirstTry: pct((r) => r.bossTries === 1, L), lvAtBoss: avg((r) => r.lvBoss, L.filter((r) => r.lvBoss)), lossesOnTheWay: avg((r) => r.losses, L) };
    if (mid.length) { o.midFirstTry = pct((r) => r.midTries === 1, mid); o.lvAtMid = avg((r) => r.lvMid, mid); }
    o.lostTo = L.reduce((m, r) => { Object.keys(r.lost).forEach((g) => { m[g] = (m[g] || 0) + r.lost[g]; }); return m; }, {});
    return o;
  };
  const out = { runs: n };
  chs.forEach((c) => { out[c] = sum(res[c]); });
  return out;
}
if (require.main === module) console.log(JSON.stringify(main(+process.argv[2] || 200, +process.argv[3] || 0), null, 1));
module.exports = { main, chapter, PATH };
