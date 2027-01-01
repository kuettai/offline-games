// Pip Star Crew chapter 5 human-like bot (party Kip, Oda, Bex, Lumo and the guest Joss; Rook-7 is away). Good but
// not best moves, like a casual player: it misses a ready combo 1 round in 3 (opts.miss), sometimes hits a random foe
// (opts.slip), heals under 40% (Mend All II / Mend All when two are low; Moon Gel, Thaw Gel first), raises a fallen
// hero (Revive or a Sunleaf), Guards on the
// Titan Quake round (Joss's Steady on the lowest hero, Ward II when Oda has it). Combos it builds once known: Star Fall
// with Lumo's Spark first (Old Quill and Kes say so), Sun Lance (Lumo Spark + Bex Charge), Ice Gale, Arc Rush. A
// Chilled hero acts last, so it skips a combo with a Chilled part and cures Kip / Lumo / Bex with a Thaw Gel when it
// can. In the Titan fight it hits the Body (the core); Star Fall and Frost III reach the Fists and, once open, the
// Heart. Joss uses Survey (a sure x1.3 hit) or Hits. opts.combos = false: never builds a combo. opts.lead = 'kip':
// Star Fall with Frost first (the wrong order a player may try).
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');

function pick(D, st, b, opts, rnd) {
  opts = opts || {};
  const live = RPG.targets(D, b), cd = RPG.bigCountdown(D, b), heroes = RPG.liveHeroes(st);
  const known = (h, t) => RPG.known(D, st, h).includes(t);
  const can = (h, t) => heroes.includes(h) && known(h, t) && RPG.canAct(st, b, h) &&
    (D.techs[t].cost ? st.heroes[h].en >= D.techs[t].cost : D.techs[t].uses ? st.heroes[h].uses[t] > 0 : true);
  const best = (h, list) => list.find((t) => can(h, t));
  const maxHp = (h) => RPG.heroStats(D, st, h).hp;
  const frac = (h) => st.heroes[h].hp / maxHp(h);
  const chilled = (h) => RPG.actsLast(D, b, h);
  const out = {}, used = new Set();
  const free = (h) => !used.has(h) && heroes.includes(h);
  const put = (h, act) => { if (free(h)) { out[h] = act; used.add(h); } };
  const item = (h, it, target) => { if (free(h) && st.items[it] > 0) { put(h, { type: 'item', item: it, target, undo: it }); st.items[it]--; return true; } return false; };
  const miss = () => rnd() < (opts.miss == null ? 1 / 3 : opts.miss);
  const heal = (lim) => {
    const hurt = heroes.filter((h) => frac(h) < lim).sort((a, c) => frac(a) - frac(c));
    if (!hurt.length) return;
    const all = best('oda', ['mendall2', 'mendall']);
    if (hurt.length >= 2 && all) put('oda', { type: 'tech', tech: all });
    else { const one = best('oda', ['mend2', 'mend']); if (one) put('oda', { type: 'tech', tech: one, target: hurt[0] }); }
    for (const h of hurt) {
      if (out.oda && (D.techs[out.oda.tech || ''] || {}).target === 'heroes') break;
      if (out.oda && out.oda.target === h) continue;
      const it = ['c5_moongel', 'c5_thawgel', 'c4_labgel', 'c3_seagel', 'cookgel', 'mendgel'].find((i) => st.items[i] > 0);
      const who = ['joss', 'bex', 'kip', 'lumo', 'oda'].find((x) => free(x));
      if (it && who) item(who, it, h);
    }
  };
  let pair = null;
  // Titan Quake this round: everyone Guards; Joss braces the lowest hero; Oda's Ward II if known, else heal first.
  if (cd === 0) {
    const lowest = heroes.slice().sort((a, c) => frac(a) - frac(c))[0];
    if (can('joss', 'steady')) put('joss', { type: 'skill', tech: 'steady', target: lowest });
    if (can('oda', 'ward2')) put('oda', { type: 'skill', tech: 'ward2' }); else heal(0.7);
    heroes.forEach((h) => put(h, { type: 'guard' }));
    return order(D, b, heroes, out, null);
  }
  // a fallen hero: Oda's Revive, else a Sunleaf
  const down = st.party.filter((h) => st.heroes[h].down && !RPG.isGuest(st, h))[0];
  if (down) { if (can('oda', 'revive')) put('oda', { type: 'tech', tech: 'revive', target: down }); else { const who = ['joss', 'bex', 'kip', 'lumo', 'oda'].find((x) => free(x)); if (who) item(who, 'c5_sunleaf', down); } }
  heal(0.4);
  // a Chilled combo hero: a Thaw Gel when one is free to give it
  for (const h of ['lumo', 'kip', 'bex']) if (heroes.includes(h) && chilled(h) && st.items.c5_thawgel > 0) { const who = ['joss', 'oda'].find((x) => free(x)); if (who) item(who, 'c5_thawgel', h); }
  const hits = live.filter((f) => !D.foes[f.id].untouchable);
  if (!hits.length) { heroes.forEach((h) => put(h, { type: 'guard' })); return order(D, b, heroes, out, null); }
  const core = b.boss && hits.find((f) => D.foes[f.id].core);
  const tough = hits.slice().sort((a, c) => c.hp - a.hp)[0];
  const weak = hits.slice().sort((a, c) => a.hp - c.hp)[0];
  const ct = core || tough;
  const focus = core || weak;
  const ok = (hs) => hs.every((h) => free(h) && !chilled(h));
  const frost = best('kip', ['frost3', 'frost2', 'frost']), spark = best('lumo', ['spark3', 'spark2', 'spark']), charge = best('bex', ['charge3', 'charge2', 'charge']);
  if (opts.combos !== false && ct && ct.hp > 60 && !miss()) {
    if (st.book.starfall && frost && spark && charge && ok(['kip', 'lumo', 'bex']) && (hits.length >= 2 || ct.hp > 600)) {
      put('lumo', { type: 'tech', tech: spark, target: ct.uid }); put('kip', { type: 'tech', tech: frost, target: ct.uid }); put('bex', { type: 'tech', tech: charge, target: ct.uid });
      pair = opts.lead === 'kip' ? ['kip', 'lumo', 'bex'] : ['lumo', 'kip', 'bex'];
    } else if (st.book.sunlance && spark && charge && ok(['lumo', 'bex'])) {
      put('lumo', { type: 'tech', tech: spark, target: ct.uid }); put('bex', { type: 'tech', tech: charge, target: ct.uid }); pair = ['lumo', 'bex'];
    } else if (st.book.icegale && frost && ok(['kip', 'lumo']) && can('lumo', 'gust') && !core) {
      put('kip', { type: 'tech', tech: frost, target: ct.uid }); put('lumo', { type: 'tech', tech: 'gust', target: ct.uid }); pair = ['kip', 'lumo'];
    } else if (charge && ok(['kip', 'bex']) && can('kip', 'snap')) {
      put('kip', { type: 'tech', tech: 'snap', target: ct.uid }); put('bex', { type: 'tech', tech: charge, target: ct.uid }); pair = ['kip', 'bex'];
    }
  }
  for (const h of heroes) {
    if (!free(h)) continue;
    let tgt = focus;
    if (opts.slip && rnd() < opts.slip) tgt = hits[Math.floor(rnd() * hits.length)];
    const F = D.foes[tgt.id], el = F.el || {};
    const hit = RPG.hitDamage(RPG.heroStats(D, st, h).atk, F.def) * RPG.dmgFactor(D, b, tgt);
    if (h === 'joss') { put(h, can('joss', 'survey') && tgt.hp > hit ? { type: 'skill', tech: 'survey', target: tgt.uid } : { type: 'hit', target: tgt.uid }); continue; }
    if (h === 'kip' && hits.length >= 3 && can('kip', 'frost3') && hits.reduce((s, f) => s + RPG.elemMult(D.foes[f.id].el, 'frost'), 0) >= 2) { put(h, { type: 'tech', tech: 'frost3' }); continue; }
    if (h === 'bex' && hits.length >= 3 && can('bex', 'quakefist')) { put(h, { type: 'skill', tech: 'quakefist' }); continue; }
    if (h === 'lumo' && hits.length >= 2) {
      const t = ['gust3', 'gust2', 'spark2'].filter((x) => can('lumo', x)).sort((a, c) => hits.reduce((s, f) => s + RPG.elemMult(D.foes[f.id].el, D.techs[c].el), 0) - hits.reduce((s, f) => s + RPG.elemMult(D.foes[f.id].el, D.techs[a].el), 0))[0];
      if (t && D.techs[t].target === 'foes') { put(h, { type: 'tech', tech: t }); continue; }
    }
    const techs = RPG.known(D, st, h).filter((t) => D.techs[t].power && !D.techs[t].hits && D.techs[t].target === 'foe' && can(h, t));
    const top = techs.map((t) => [t, RPG.techDamage(D.techs[t].power, st.heroes[h].lv, RPG.elemMult(el, D.techs[t].el))]).sort((a, c) => c[1] - a[1])[0];
    if (h === 'kip' && can('kip', 'overclock') && tgt.hp > hit * 2) { put(h, { type: 'skill', tech: 'overclock', target: tgt.uid }); continue; }
    if (h === 'bex' && can('bex', 'wildswing') && tgt.hp > hit * 1.5) { put(h, { type: 'skill', tech: 'wildswing', target: tgt.uid }); continue; }
    if (top && top[1] > hit * 1.3 && tgt.hp > hit) { put(h, { type: 'tech', tech: top[0], target: tgt.uid }); continue; }
    put(h, { type: 'hit', target: tgt.uid });
  }
  return order(D, b, heroes, out, pair);
}
// Strip order: the combo run goes right after the last fast-foe pin so no pin splits it; Chilled heroes act last anyway.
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
  const G = D.groups[groupId], b = RPG.startFight(D, st, groupId, G.boss ? { boss: G.boss } : {});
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
