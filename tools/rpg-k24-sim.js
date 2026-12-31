// Pip Knights24 balance sims (KI), node only. A casual human-like bot (engine/bot.js, skill 0.7: some random picks,
// no look-ahead, Unite about half the time) plays each boss at the level a main-path player has there.
//   node tools/rpg-k24-sim.js bosses   [runs=200] [--jobs 2] [--skill 0.7] [--boss id]
//   node tools/rpg-k24-sim.js chapters [runs=200] [--jobs 2] [--night]  every main-path fight in order (--night: night
//                                                               groups where a stop has one), HP carried, rest at
//                                                               each board / dungeon; a boss may be retried twice
//   node tools/rpg-k24-sim.js duels    [runs=200]                 the duel reader, bluffs off and on
//   node tools/rpg-k24-sim.js walk                               the EXP walk: level reached at each boss
// Targets (KI brief): bosses first try 70-80%, chapters clear ~95%. Seeds are fixed, so the numbers repeat.
'use strict';
const cp = require('node:child_process');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const RPG = require('../games/rpg/k24/index.js'), D = RPG.k24D, T = RPG.k24Tune;
const K24UI = require('../games/rpg/k24/ui/screens.js');
for (const f of require('../games/rpg/k24/ui/files.js')) require('../games/rpg/k24/ui/' + f);

// Who a main-path player has and how far their Smithy got, per chapter (K5 curve sheet; party = first 5 listed).
const PLAN = {
  ch1: { w: 1, heroes: ['aled', 'hedda'] },
  ch2: { w: 2, heroes: ['aled', 'hedda', 'ewan', 'tansy', 'rook'] },
  ch3: { w: 4, heroes: ['aled', 'hedda', 'ewan', 'ottilie', 'wyn', 'tansy', 'rook'] },
  ch4: { w: 6, heroes: ['aled', 'hedda', 'ewan', 'ottilie', 'wyn', 'dunstan', 'rook'] },
  ch5: { w: 8, heroes: ['aled', 'hedda', 'ewan', 'ottilie', 'wyn', 'dunstan', 'ned', 'iolo'] },
  void: { w: 9, heroes: ['aled', 'hedda', 'ewan', 'ottilie', 'wyn', 'dunstan', 'ned'] },
  ch6: { w: 10, heroes: ['aled', 'ewan', 'ottilie', 'wyn', 'dunstan', 'saffi', 'nell', 'horne'] },
  ch7: { w: 12, heroes: ['aled', 'ewan', 'ottilie', 'wyn', 'saffi', 'dunstan', 'nell', 'horne', 'tam'] },
  ch8: { w: 14, heroes: ['aled', 'ewan', 'ottilie', 'wyn', 'saffi', 'linnet', 'dunstan', 'nell', 'horne', 'tam'] },
  ch9: { w: 16, heroes: ['aled', 'ewan', 'ottilie', 'wyn', 'saffi', 'linnet', 'dunstan', 'nell', 'horne', 'tam', 'gloamwell'] }
};
const ORDER = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'void', 'ch6', 'ch7', 'ch8', 'ch9'];
const chOfFlag = (f) => { const m = /^c(\d)_/.exec(f || ''); return m ? 'ch' + m[1] : /^v_/.test(f || '') ? 'void' : null; };

// The main-path fights of a chapter, in walk order: board fight stops, then dungeon rooms, then bosses (mid, end).
function chapterFights(ch) {
  const C = D.chapters[ch] || {}, out = [];
  (C.boards || []).forEach((b) => {
    const B = D.boards[b]; if (!B || B.optional) return;
    Object.values(B.stops).forEach((S) => { if (S.kind === 'fight' && S.group && D.groups[S.group] && !S.night) out.push({ g: S.group, where: b, n: S.nightGroup && D.groups[S.nightGroup] ? S.nightGroup : null }); });
  });
  Object.entries(D.dungeons).filter(([, G]) => G.chapter === ch).forEach(([id, G]) => (G.rooms || []).forEach((R) =>
    (R.foes || []).forEach((f) => { if (D.groups[f.group]) out.push({ g: f.group, where: id }); })));
  const bosses = Object.entries(D.bosses).filter(([, B]) => B.chapter === ch && D.groups[B.group]);
  bosses.sort((a, b) => (a[1].kind === 'end') - (b[1].kind === 'end') || a[1].lvAt - b[1].lvAt);
  return { plain: out, bosses: bosses.map(([id, B]) => ({ id, g: B.group, lvAt: B.lvAt, kind: B.kind })) };
}
// The EXP walk: start at Lv 1; each chapter's plain fights once, then its bosses. Level at each boss.
function walk() {
  const res = {}; let lv = 1, exp = 0;
  const gain = (g) => { D.groups[g].foes.forEach((f) => { exp += (D.foes[f.id] || {}).exp || 0; }); while (lv < T.maxLv && exp >= RPG.k24Need(D, lv)) { exp -= RPG.k24Need(D, lv); lv++; } };
  ORDER.forEach((ch) => {
    const F = chapterFights(ch);
    F.plain.forEach((x) => gain(x.g));
    F.bosses.forEach((b) => { res[b.id] = { ch, lv, lvAt: b.lvAt }; gain(b.g); });
    res[ch] = lv;
  });
  return res;
}
const WALK = walk();

// A save as the main-path player has it at boss / chapter `ch`, every hero at level lv.
function makeSave(ch, lv, seed) {
  const P = PLAN[ch], idx = ORDER.indexOf(ch), st = { v: 1, ch, seed: 'k24sim:' + seed, heroes: {}, party: [], formation: { front: [], back: [] },
    seats: {}, flags: {}, bag: {}, gold: 0, smithTier: Math.min(3, Math.floor((P.w - 1) / 4)), duelBook: {} };
  ORDER.slice(0, idx + 1).forEach((c) => PLAN[c].heroes.forEach((h) => { if (D.seats[h]) st.seats[h] = true; }));
  const party = P.heroes.filter((h) => D.heroes[h] && RPG.k24Ids.fighters.includes(h)).slice(0, 5);
  party.forEach((h) => {
    const H = D.heroes[h]; st.heroes[h] = { lv, exp: 0, hp: 0, wlv: Math.min(P.w, D.weapons[h] ? D.weapons[h].lv.length - 1 : 0), gear: {}, runes: {} };
    if (H.rune) st.heroes[h].runes.head = H.rune;
  });
  // the best armor the shops of this chapter or before sell, per slot, that the hero may wear
  const sold = new Set();
  Object.values(D.shops || {}).forEach((S) => { if (ORDER.indexOf(S.chapter) <= idx) ((S.sells || {}).armor || []).forEach((a) => sold.add(a)); });
  const byDef = [...sold].filter((a) => D.armor[a]).sort((x, y) => (D.armor[y].def || 0) - (D.armor[x].def || 0));
  party.forEach((h) => RPG.k24GearSlots(D, h).forEach((sl) => {
    for (const a of byDef) { if (D.armor[a].slot !== sl) continue; RPG.k24BagAdd(st, a, 1); if (RPG.k24Equip(D, st, h, sl, a).ok) break; }
  }));
  st.bag = { herb: 4 + idx, salve: idx >= 1 ? 2 + Math.floor(idx / 2) : 0, tonic: idx >= 2 ? 1 + Math.floor(idx / 3) : 0 };
  // bonds lit by the story by now (both heroes seated or in the party; night bonds left out)
  Object.entries(D.bonds).forEach(([id, B]) => {
    const c = chOfFlag(B.flag);
    if (!B.night && c && ORDER.indexOf(c) <= idx && B.heroes.every((x) => st.heroes[x] || st.seats[x])) st.flags['bond_' + id] = true;
  });
  st.party = party.slice();
  // rows as a player gets them by joining in this order (ui/flow.js K24UI.flow.place)
  st.formation = { front: [], back: [] };
  party.forEach((h) => K24UI.flow.place(D, st, h));
  while (st.formation.back.length > T.partySize - T.frontSize) st.formation.front.push(st.formation.back.shift());
  party.forEach((h) => { st.heroes[h].hp = RPG.k24HeroStats(D, st, h).hp; });
  return st;
}
const fill = (st) => st.party.forEach((h) => { st.heroes[h].hp = RPG.k24HeroStats(D, st, h).hp; });

// --hp / --atk: try a scale on every boss (and --fhp / --fatk on plain foes) before baking it into the data files.
function scale(o) {
  if (scale.done) return; scale.done = true;
  Object.keys(D.foes).forEach((id) => {
    const F = D.foes[id], b = !!D.bosses[id], h = b ? o.hp : o.fhp, a = b ? o.atk : o.fatk;
    if (o.per && o.per[id]) { F.hp = Math.round(F.hp * o.per[id][0]); F.atk = Math.round(F.atk * o.per[id][1]); }
    if (h && h !== 1) F.hp = Math.round(F.hp * h);
    if (a && a !== 1) F.atk = Math.round(F.atk * a);
  });
}
function bossTable(o) {
  scale(o);
  const rows = [];
  Object.keys(D.bosses).filter((b) => !o.boss || b === o.boss).forEach((b) => {
    const W = WALK[b]; if (!W) return;
    let wins = 0, rounds = 0;
    for (let i = o.from; i < o.from + o.runs; i++) {
      const st = makeSave(W.ch, W.lv, b + i), r = RPG.k24BotFight(D, st, D.bosses[b].group, { skill: o.skill, boss: b });
      if (r.win) { wins++; rounds += r.rounds; }
    }
    rows.push({ id: b, ch: W.ch, lv: W.lv, runs: o.runs, wins, rounds });
  });
  return rows;
}
function chapterTable(o) {
  scale(o);
  const rows = [];
  ORDER.forEach((ch) => {
    const F = chapterFights(ch), lv0 = ORDER.indexOf(ch) ? WALK[ORDER[ORDER.indexOf(ch) - 1]] : 1;
    let clears = 0, firstBoss = 0, bossTries = 0; const lostAt = {};
    for (let i = o.from; i < o.from + o.runs; i++) {
      // level rises through the chapter: lv0 at the start, the walk's level at each boss
      let st = makeSave(ch, lv0, ch + i), where = null, ok = true;
      for (const x of F.plain) {
        if (x.where !== where) { fill(st); where = x.where; }
        const g = o.night && x.n ? x.n : x.g;   // --night: a stop's night group (20:00-04:00) where it has one
        let r = RPG.k24BotFight(D, st, g, { skill: o.skill });
        if (!r.win) { fill(st); r = RPG.k24BotFight(D, st, g, { skill: o.skill }); if (!r.win) { ok = false; lostAt[g] = (lostAt[g] || 0) + 1; break; } }
        RPG.k24FinishFight(D, st, r.b);   // EXP, gold and drops: the party levels up as it walks
      }
      for (const b of F.bosses) {
        if (!ok) break;
        let won = false;
        for (let t = 0; t < 3 && !won; t++) {
          const s2 = makeSave(ch, Math.max(WALK[b.id].lv, st.heroes[st.party[0]].lv), ch + i + b.id + t);   // a player stocks up at the camp before a boss
          won = RPG.k24BotFight(D, s2, b.g, { skill: o.skill, boss: b.id }).win; bossTries++;
          if (won && t === 0) firstBoss++;
        }
        ok = won; if (!won) lostAt[b.id] = (lostAt[b.id] || 0) + 1;
      }
      if (ok) clears++;
    }
    rows.push({ id: ch, ch, runs: o.runs, wins: clears, rounds: 0, first: firstBoss, tries: bossTries, lost: lostAt });
  });
  return rows;
}

module.exports = { makeSave, chapterFights, WALK, PLAN, ORDER, bossTable, chapterTable };
if (require.main !== module) { /* used as a module by a tuner */ } else if (process.env.K24_SIM_CHILD) {
  process.on('message', (m) => { process.send(m.mode === 'chapters' ? chapterTable(m.o) : bossTable(m.o)); process.exit(0); });
} else {
  const mode = args[0] || 'bosses', runs = +(args.find((a) => /^\d+$/.test(a)) || 200), jobs = Math.max(1, Math.min(2, +opt('jobs', 2)));
  const base = { skill: +opt('skill', 0.7), boss: opt('boss', null), hp: +opt('hp', 1), atk: +opt('atk', 1), fhp: +opt('fhp', 1), fatk: +opt('fatk', 1),
    per: process.env.K24_PER ? JSON.parse(process.env.K24_PER) : null, night: args.includes('--night') };
  if (mode === 'walk') { console.log(JSON.stringify(WALK, null, 0)); process.exit(0); }
  if (mode === 'duels') {
    Object.keys(D.duels).forEach((d) => {
      const run = (bluffs) => { let w = 0, tries = 0; for (let i = 0; i < runs; i++) { const st = makeSave('ch3', 10, d + i); const r = RPG.k24BotDuel(D, st, d, { bluffs, maxTries: 1 }); if (r.win) w++; tries += r.tries; } return Math.round(100 * w / runs); };
      console.log(d.padEnd(12) + ' first try: bluffs off ' + run(false) + '%  bluffs on ' + run(true) + '%');
    });
    process.exit(0);
  }
  const per = Math.ceil(runs / jobs), all = [];
  for (let j = 0; j < jobs; j++) all.push(new Promise((res) => {
    const c = cp.fork(__filename, [], { env: Object.assign({}, process.env, { K24_SIM_CHILD: '1' }) });
    c.on('message', res); c.send({ mode, o: Object.assign({}, base, { from: 1 + j * per, runs: Math.min(per, runs - j * per) }) });
  }));
  Promise.all(all).then((parts) => {
    const by = {};
    parts.forEach((rs) => rs.forEach((r) => { const a = by[r.id] = by[r.id] || Object.assign({}, r, { runs: 0, wins: 0, rounds: 0, first: 0, tries: 0 }); a.runs += r.runs; a.wins += r.wins; a.rounds += r.rounds; a.first += r.first || 0; a.tries += r.tries || 0; if (r.lost && a !== r) Object.keys(r.lost).forEach((k) => { a.lost[k] = (a.lost[k] || 0) + r.lost[k]; }); }));
    console.log(mode + ': runs ' + runs + ', jobs ' + jobs + ', skill ' + base.skill + (base.night ? ', NIGHT' : ''));
    Object.values(by).forEach((r) => console.log(r.id.padEnd(14) + (r.ch || '').padEnd(5) + (r.lv ? ' Lv ' + String(r.lv).padEnd(3) : '') +
      ' win ' + String(Math.round(100 * r.wins / r.runs)).padStart(3) + '%' + (r.wins && r.rounds ? '  rounds ' + (r.rounds / r.wins).toFixed(1) : '') +
      (mode === 'chapters' ? '  boss tries ' + (r.tries / r.runs).toFixed(2) + ' (bosses ' + chapterFights(r.id).bosses.length + ')  lost at ' + JSON.stringify(r.lost) : '')));
  });
}
