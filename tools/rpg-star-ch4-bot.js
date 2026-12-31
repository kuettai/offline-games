// Pip Star Crew chapter 4 human-like bot (party Kip, Oda, Bex, Lumo, then Rook-7). Good but not best moves, like a
// casual player: it misses a ready combo 1 round in 3 (opts.miss), sometimes hits a random foe (opts.slip), heals
// under 40% (Mend All when two are low; Lab Gel first), Guards on a big-move round, and never picks a tech while
// Hushed (the button says Hushed). Combos it builds once known: Rust Breaker (Kip Snap + Rook Overload) on machines
// and on the Warden while its shield is up, Safe Haven (Oda Ward + Rook Scan) on a Quiet Pulse round, Comet Cannon
// (Rook Cannon then Lumo Spark) on groups, Ice Gale, Arc Rush. Half the time it remembers the Caretaker Pass (opts.pass)
// and uses it on round 1. In the hold-out it hits the Root Tips (Fay at the door says so). It never uses Lull, Sap,
// Mark, Haste, Scan alone, Shutdown or Old Words. opts.combos = false: never builds a combo.
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');

function pick(D, st, b, opts, rnd) {
  opts = opts || {};
  const live = RPG.targets(D, b), cd = RPG.bigCountdown(D, b), heroes = RPG.liveHeroes(st);
  const known = (h, t) => RPG.known(D, st, h).includes(t);
  const can = (h, t) => heroes.includes(h) && known(h, t) && RPG.canAct(st, b, h) && !(D.techs[t].kind === 'tech' && RPG.hushed(D, b, h)) &&
    (D.techs[t].cost ? st.heroes[h].en >= D.techs[t].cost : D.techs[t].uses ? st.heroes[h].uses[t] > 0 : true);
  const maxHp = (h) => RPG.heroStats(D, st, h).hp;
  const frac = (h) => st.heroes[h].hp / maxHp(h);
  const low = heroes.filter((h) => frac(h) < 0.4).sort((a, c) => frac(a) - frac(c));
  const out = {}, used = new Set();
  const free = (h) => !used.has(h) && heroes.includes(h);
  const put = (h, act) => { if (free(h)) { out[h] = act; used.add(h); } };
  const miss = () => rnd() < (opts.miss == null ? 1 / 3 : opts.miss);
  const noLose = RPG.noLose(D, b);
  const heal = (lim) => {
    const hurt = heroes.filter((h) => frac(h) < lim);
    if (hurt.length >= 2 && can('oda', 'mendall')) put('oda', { type: 'tech', tech: 'mendall' });
    else if (hurt.length && can('oda', 'mend2')) put('oda', { type: 'tech', tech: 'mend2', target: hurt.sort((a, c) => frac(a) - frac(c))[0] });
    else if (hurt.length && can('oda', 'mend')) put('oda', { type: 'tech', tech: 'mend', target: hurt.sort((a, c) => frac(a) - frac(c))[0] });
    if (hurt.length && can('rook', 'repairbeam')) put('rook', { type: 'skill', tech: 'repairbeam', target: hurt[0] });
    const rest = hurt.filter((h) => !(out.oda && (out.oda.tech === 'mendall' || out.oda.target === h)) && !(out.rook && out.rook.target === h));
    for (const h of rest) {
      const it = ['c4_labgel', 'c3_seagel', 'cookgel', 'mendgel'].find((i) => st.items[i] > 0);
      const who = heroes.find((x) => free(x));
      if (it && who) { put(who, { type: 'item', item: it, target: h }); st.items[it]--; out[who].undo = it; }
    }
  };
  let pair = null;
  // Big move this round: Safe Haven if known (Ward + Scan), else everyone Guards (a hurt crew heals first). In the
  // hold-out the crew cannot fall: it keeps hitting the tips.
  if (cd === 0 && !noLose) {
    if (opts.combos !== false && st.book.safehaven && free('oda') && free('rook') && can('oda', 'ward') && can('rook', 'scan') && !miss()) {
      put('oda', { type: 'tech', tech: 'ward', target: 'kip' }); put('rook', { type: 'skill', tech: 'scan', target: live[0].uid }); pair = ['oda', 'rook'];
    } else if (can('oda', 'ward2')) put('oda', { type: 'skill', tech: 'ward2' });
    else heal(0.6);
    heroes.forEach((h) => put(h, { type: 'guard' }));
    return order(D, b, heroes, out, pair);
  }
  if (low.length && !noLose) heal(0.4);
  const core = b.boss && live.find((f) => D.foes[f.id].core);
  const hits = live.filter((f) => !D.foes[f.id].untouchable);
  if (!hits.length) { heroes.forEach((h) => put(h, { type: 'guard' })); return order(D, b, heroes, out, null); }
  const tough = hits.slice().sort((a, c) => c.hp - a.hp)[0];
  const weak = hits.slice().sort((a, c) => a.hp - c.hp)[0];
  const shield = RPG.shieldUp(D, b);
  // The Caretaker Pass: half the players remember it and use it on round 1
  if (shield && st.items.c4_pass > 0 && opts.pass && b.round === 1) {
    const who = ['kip', 'bex', 'lumo', 'oda'].find((h) => free(h));
    if (who) { put(who, { type: 'item', item: 'c4_pass', undo: 'c4_pass' }); st.items.c4_pass--; }
  }
  const ct = b.boss ? core || tough : tough;
  // Hits go to the body in a boss fight (the arms grow back, a casual player learns), else to the weakest foe
  const focus = b.boss && core ? core : weak;
  const machines = hits.filter((f) => RPG.isMachine(D, f));
  if (opts.combos !== false && ct && ct.hp > 50 && !miss()) {
    if (st.book.rustbreaker && (shield || machines.length >= 2 || (machines.length && ct.hp > 400)) && free('kip') && free('rook') && can('kip', 'snap') && can('rook', 'overload')) {
      const t = machines[0] || ct;
      put('kip', { type: 'tech', tech: 'snap', target: t.uid }); put('rook', { type: 'skill', tech: 'overload' }); pair = ['kip', 'rook'];
    } else if (st.book.cometcannon && hits.length >= 2 && free('rook') && free('lumo') && can('rook', 'cannon') && can('lumo', 'spark')) {
      put('rook', { type: 'skill', tech: 'cannon', target: ct.uid }); put('lumo', { type: 'tech', tech: 'spark', target: ct.uid }); pair = ['rook', 'lumo'];
    } else if (st.book.icegale && free('kip') && free('lumo') && can('kip', 'frost') && can('lumo', 'gust')) {
      put('kip', { type: 'tech', tech: 'frost', target: ct.uid }); put('lumo', { type: 'tech', tech: 'gust', target: ct.uid }); pair = ['kip', 'lumo'];
    } else if (free('kip') && free('bex') && can('kip', 'snap') && can('bex', 'charge')) {
      put('kip', { type: 'tech', tech: 'snap', target: ct.uid }); put('bex', { type: 'tech', tech: 'charge', target: ct.uid }); pair = ['kip', 'bex'];
    }
  }
  for (const h of heroes) {
    if (!free(h)) continue;
    let tgt = focus;
    if (opts.slip && rnd() < opts.slip) tgt = hits[Math.floor(rnd() * hits.length)];
    const F = D.foes[tgt.id], el = F.el || {};
    const hit = RPG.hitDamage(RPG.heroStats(D, st, h).atk, F.def) * RPG.shieldCut(D, b, tgt);
    if (h === 'rook') {
      if (machines.length >= 2 && can('rook', 'overload')) { put(h, { type: 'skill', tech: 'overload' }); continue; }
      if (can('rook', 'cannon') && tgt.hp > hit * 2) { put(h, { type: 'skill', tech: 'cannon', target: tgt.uid }); continue; }
      put(h, { type: 'hit', target: tgt.uid }); continue;
    }
    if (h === 'bex' && hits.length >= 3 && can('bex', 'quakefist')) { put(h, { type: 'skill', tech: 'quakefist' }); continue; }
    if (h === 'lumo' && hits.length >= 2) {
      const t = ['gust2', 'spark2'].filter((x) => can('lumo', x)).sort((a, c) => hits.reduce((s, f) => s + RPG.elemMult(D.foes[f.id].el, D.techs[c].el), 0) - hits.reduce((s, f) => s + RPG.elemMult(D.foes[f.id].el, D.techs[a].el), 0))[0];
      if (t) { put(h, { type: 'tech', tech: t }); continue; }
    }
    const techs = RPG.known(D, st, h).filter((t) => D.techs[t].power && !D.techs[t].hits && D.techs[t].target !== 'foes' && D.techs[t].target !== 'machines' && can(h, t));
    const best = techs.map((t) => [t, RPG.techDamage(D.techs[t].power, st.heroes[h].lv, RPG.elemMult(el, D.techs[t].el))]).sort((a, c) => c[1] - a[1])[0];
    if (tgt.st.frozen > 0) { put(h, { type: 'hit', target: tgt.uid }); continue; }
    if (h === 'kip' && can('kip', 'overclock') && tgt.hp > hit * 2) { put(h, { type: 'skill', tech: 'overclock', target: tgt.uid }); continue; }
    if (h === 'bex' && can('bex', 'wildswing') && tgt.hp > hit * 1.5) { put(h, { type: 'skill', tech: 'wildswing', target: tgt.uid }); continue; }
    if (h === 'oda' && can('oda', 'clang') && tgt.hp > hit * 1.5 && !F.part) { put(h, { type: 'skill', tech: 'clang', target: tgt.uid }); continue; }
    if (best && best[1] > hit * 1.3 && tgt.hp > hit) { put(h, { type: 'tech', tech: best[0], target: tgt.uid }); continue; }
    put(h, { type: 'hit', target: tgt.uid });
  }
  return order(D, b, heroes, out, pair);
}
// Strip order: the combo pair goes right after the last fast-foe pin so no pin splits it.
function order(D, b, heroes, out, pair) {
  heroes.forEach((h) => { if (out[h] && out[h].undo) delete out[h].undo; });
  const rest = heroes.filter((h) => !pair || !pair.includes(h));
  let list = rest.slice();
  if (pair) {
    const pins = RPG.liveFoes(b).filter((f) => D.foes[f.id].fast && !(f.st.frozen > 0)).map((f) => D.foes[f.id].fast);
    const at = Math.min(pins.length ? Math.max(...pins) : 0, rest.length);
    list = rest.slice(0, at).concat(pair, rest.slice(at));
  }
  return list.map((h) => ({ hero: h, act: out[h] }));
}
function fight(D, st, groupId, opts, rnd) {
  const b = RPG.startFight(D, st, groupId);
  let n = 0;
  while (!b.over && n < 60) {
    const o = pick(D, st, b, opts, rnd);
    o.forEach((x) => { if (x.act.type === 'item') st.items[x.act.item]++; });   // pick reserved them; the round spends them
    RPG.playRound(D, st, b, o); n++;
  }
  if (!b.over) b.over = 'lose';
  return { over: b.over, rounds: b.round, b };
}
module.exports = { pick, fight };
