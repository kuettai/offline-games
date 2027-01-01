// Pip Star Crew chapter 6 human-like bot (Kip, Oda, Bex, Lumo; Rook-7 steps in at the Hush Core's form 2). Good but
// not best moves, like a casual player: it misses a ready combo 1 round in 3 (opts.miss), heals under 40% (Mend All
// II when two are low, Star Gel first), raises the fallen (Second Wind for two or more, Revive, Life Dew, Sunleaf),
// and Guards on a big-move round (Ward II when Oda has it; Safe Haven with Rook-7 on Last Hush, as Tock says).
// Hush Core: form 1 it builds Ice Gale while 3+ Roots stand (all four in one round, Tock's tip) and else hits the
// Shell; form 2 it breaks the weaker Eye first (stops Twin Glare, drops the shield), then the Core, and lands Dawn
// Break when it knows it; form 3 it uses techs and combos on the Heart (plain hits do x0.25). Elsewhere it plays like
// the ch5 bot: Star Fall Spark first, Sun Lance, Ice Gale, Arc Rush, Comet Cannon once Rook-7 is back.
// opts.combos = false: never builds a combo.
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');

function pick(D, st, b, opts, rnd) {
  opts = opts || {};
  const live = RPG.targets(D, b), cd = RPG.bigCountdown(D, b), heroes = RPG.liveHeroes(st);
  const known = (h, t) => RPG.known(D, st, h).includes(t);
  const can = (h, t) => heroes.includes(h) && known(h, t) && RPG.canAct(st, b, h) && !(D.techs[t].kind === 'tech' && RPG.hushed(D, b, h)) &&
    (D.techs[t].cost ? st.heroes[h].en >= D.techs[t].cost : D.techs[t].uses ? st.heroes[h].uses[t] > 0 : true);
  const best = (h, list) => list.find((t) => can(h, t));
  const frac = (h) => st.heroes[h].hp / RPG.heroStats(D, st, h).hp;
  const chilled = (h) => RPG.actsLast(D, b, h);
  const out = {}, used = new Set();
  const free = (h) => !used.has(h) && heroes.includes(h);
  const put = (h, act) => { if (free(h)) { out[h] = act; used.add(h); } };
  const kind = (t) => (D.techs[t].kind === 'tech' ? 'tech' : 'skill');
  const item = (h, it, target) => { if (free(h) && st.items[it] > 0) { put(h, { type: 'item', item: it, target, undo: it }); st.items[it]--; return true; } return false; };
  const miss = () => rnd() < (opts.miss == null ? 1 / 3 : opts.miss);
  const helpers = ['rook', 'bex', 'kip', 'lumo', 'oda'];
  const heal = (lim) => {
    const hurt = heroes.filter((h) => frac(h) < lim).sort((a, c) => frac(a) - frac(c));
    if (!hurt.length) return;
    const all = best('oda', ['mendall2', 'mendall']);
    if (hurt.length >= 2 && all) put('oda', { type: 'tech', tech: all });
    else { const one = best('oda', ['mend2', 'mend']); if (one) put('oda', { type: 'tech', tech: one, target: hurt[0] }); }
    for (const h of hurt) {
      if (out.oda && (D.techs[out.oda.tech || ''] || {}).target === 'heroes') break;
      if (out.oda && out.oda.target === h) continue;
      const it = ['c6_stargel', 'c5_moongel', 'c5_thawgel', 'c4_labgel', 'c3_seagel', 'cookgel', 'mendgel'].find((i) => st.items[i] > 0);
      const who = helpers.find((x) => free(x));
      if (it && who) item(who, it, h);
    }
  };
  const B = b.boss, form = B === 'c6_hush1' ? 1 : B === 'c6_hush2' ? 2 : B === 'c6_hush3' ? 3 : 0;
  let pair = null;
  // a big move this round: everyone Guards. Last Hush: Safe Haven (Oda's Ward + Rook-7's Scan) when it is in the book.
  if (cd === 0) {
    if (form === 3 && st.book.safehaven && can('oda', 'ward') && can('rook', 'scan') && !chilled('oda') && !chilled('rook') && live[0]) {
      put('oda', { type: 'tech', tech: 'ward', target: 'oda' }); put('rook', { type: 'skill', tech: 'scan', target: live[0].uid }); pair = ['oda', 'rook'];
    } else if (can('oda', 'ward2')) put('oda', { type: 'skill', tech: 'ward2' }); else heal(0.7);
    heroes.forEach((h) => put(h, { type: 'guard' }));
    return order(D, b, heroes, out, pair);
  }
  // the fallen: Second Wind for two or more, else Revive, else a Life Dew or a Sunleaf
  const down = st.party.filter((h) => st.heroes[h].down && !RPG.isGuest(st, h));
  if (down.length >= 2 && can('oda', 'secondwind')) put('oda', { type: 'skill', tech: 'secondwind' });
  else if (down.length) {
    if (can('oda', 'revive')) put('oda', { type: 'tech', tech: 'revive', target: down[0] });
    else { const who = helpers.find((x) => free(x)); if (who && !item(who, 'c6_lifedew', down[0])) item(who, 'c5_sunleaf', down[0]); }
  }
  heal(0.4);
  // EN: in a boss fight, Lumo's Song when two are low, else a cell or tonic for a low combo hero
  if (b.boss) {
    const low = heroes.filter((h) => ['kip', 'lumo', 'bex', 'oda'].includes(h) && st.heroes[h].en < 10);
    if (low.length >= 2 && can('lumo', 'song') && free('lumo')) put('lumo', { type: 'skill', tech: 'song' });
    for (const h of low.slice(0, 2)) {
      const it = ['c6_ringcell', 'c3_tonic', 'c4_cell', 'grease'].find((i) => st.items[i] > 0), who = ['rook', 'oda', 'bex'].find((x) => free(x) && x !== h);
      if (it && who && !(out.lumo && out.lumo.tech === 'song')) item(who, it, h);
    }
  }
  for (const h of ['lumo', 'kip', 'bex']) if (heroes.includes(h) && chilled(h) && st.items.c5_thawgel > 0) { const who = ['rook', 'oda'].find((x) => free(x)); if (who) item(who, 'c5_thawgel', h); }
  const hits = live.filter((f) => !D.foes[f.id].untouchable);
  if (!hits.length) { heroes.forEach((h) => put(h, { type: 'guard' })); return order(D, b, heroes, out, null); }
  const core = b.boss && hits.find((f) => D.foes[f.id].core);
  const eyes = hits.filter((f) => D.foes[f.id].shield).sort((a, c) => a.hp - c.hp);
  const roots = hits.filter((f) => f.id === 'c6_root');
  const tough = hits.slice().sort((a, c) => c.hp - a.hp)[0], weak = hits.slice().sort((a, c) => a.hp - c.hp)[0];
  const ct = form === 2 && eyes.length ? eyes[0] : core || tough;
  const focus = form === 2 && eyes.length ? eyes[0] : core || weak;
  const ok = (hs) => hs.every((h) => free(h) && !chilled(h));
  const frost = best('kip', ['frost3', 'frost2', 'frost']), spark = best('lumo', ['spark3', 'spark2', 'spark']), charge = best('bex', ['charge3', 'charge2', 'charge']);
  const gust = best('lumo', ['gust3', 'gust2', 'gust']);
  if (opts.combos !== false && ct && ct.hp > 60 && !miss()) {
    if (st.book.dawnbreak && ['song', 'cometshot', 'ironstance', 'cannon'].every((t, i) => can(['lumo', 'kip', 'bex', 'rook'][i], t)) && ok(['lumo', 'kip', 'bex', 'rook']) &&
      (form === 2 || hits.length >= 3)) {
      put('lumo', { type: 'skill', tech: 'song' }); put('kip', { type: 'skill', tech: 'cometshot', target: (core || ct).uid });
      put('bex', { type: 'skill', tech: 'ironstance' }); put('rook', { type: 'skill', tech: 'cannon', target: (core || ct).uid });
      pair = ['lumo', 'kip', 'bex', 'rook'];
    } else if (form === 1 && roots.length >= 3 && st.book.icegale && frost && gust && ok(['kip', 'lumo'])) {
      put('kip', { type: 'tech', tech: frost, target: roots[0].uid }); put('lumo', { type: kind(gust), tech: gust, target: roots[0].uid }); pair = ['kip', 'lumo'];
    } else if (st.book.starfall && frost && spark && charge && ok(['kip', 'lumo', 'bex']) && (hits.length >= 2 || ct.hp > 600)) {
      put('lumo', { type: 'tech', tech: spark, target: ct.uid }); put('kip', { type: 'tech', tech: frost, target: ct.uid }); put('bex', { type: 'tech', tech: charge, target: ct.uid });
      pair = ['lumo', 'kip', 'bex'];
    } else if (st.book.cometcannon && spark && can('rook', 'cannon') && ok(['rook', 'lumo'])) {
      put('rook', { type: 'skill', tech: 'cannon', target: ct.uid }); put('lumo', { type: 'tech', tech: spark, target: ct.uid }); pair = ['rook', 'lumo'];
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
    const hit = RPG.hitDamage(RPG.heroStats(D, st, h).atk, F.def) * RPG.dmgFactor(D, b, tgt) * (F.plainMult || F.hitMult || 1) * (F.hard && !(tgt.st.frozen > 0) ? F.hard : 1);
    if (h === 'kip' && hits.length >= 3 && can('kip', 'frost3') && hits.reduce((s, f) => s + RPG.elemMult(D.foes[f.id].el, 'frost'), 0) >= 2) { put(h, { type: 'tech', tech: 'frost3' }); continue; }
    if (h === 'bex' && hits.length >= 3 && can('bex', 'quakefist') && !b.boss) { put(h, { type: 'skill', tech: 'quakefist' }); continue; }
    if (h === 'rook' && can('rook', 'overload') && hits.filter((f) => RPG.isMachine(D, f)).length >= 2) { put(h, { type: 'skill', tech: 'overload' }); continue; }
    if (h === 'lumo' && hits.length >= 2) {
      const t = ['gust3', 'gust2', 'spark2'].filter((x) => can('lumo', x)).sort((a, c) => hits.reduce((s, f) => s + RPG.elemMult(D.foes[f.id].el, D.techs[c].el), 0) - hits.reduce((s, f) => s + RPG.elemMult(D.foes[f.id].el, D.techs[a].el), 0))[0];
      if (t && D.techs[t].target === 'foes') { put(h, { type: 'tech', tech: t }); continue; }
    }
    const techs = RPG.known(D, st, h).filter((t) => D.techs[t].power && !D.techs[t].hits && D.techs[t].target === 'foe' && can(h, t));
    const top = techs.map((t) => [t, RPG.techDamage(D.techs[t].power, st.heroes[h].lv, RPG.elemMult(el, D.techs[t].el)) * RPG.dmgFactor(D, b, tgt)]).sort((a, c) => c[1] - a[1])[0];
    if (h === 'kip' && can('kip', 'overclock') && tgt.hp > hit * 2 && !F.plainMult) { put(h, { type: 'skill', tech: 'overclock', target: tgt.uid }); continue; }
    if (h === 'bex' && can('bex', 'wildswing') && tgt.hp > hit * 1.5 && !F.plainMult) { put(h, { type: 'skill', tech: 'wildswing', target: tgt.uid }); continue; }
    if (h === 'rook' && can('rook', 'cannon') && tgt.hp > hit * 2 && !F.plainMult) { put(h, { type: 'skill', tech: 'cannon', target: tgt.uid }); continue; }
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
// One fight; a boss in forms goes on form after form (RPG.nextForm) with no rest. Returns { over, rounds, b, forms }.
function fight(D, st, groupId, opts, rnd) {
  const G = D.groups[groupId], b = RPG.startFight(D, st, groupId, G.boss ? { boss: G.boss } : {});
  let n = 0, rounds = 0;
  while (b.over !== 'win' && b.over !== 'lose' && n < 120) {
    if (b.over === 'form') { rounds += b.round; RPG.nextForm(D, st, b); continue; }
    const o = pick(D, st, b, opts, rnd);
    o.forEach((x) => { if (x.act.type === 'item') st.items[x.act.item]++; });   // pick reserved them; the round spends them
    RPG.playRound(D, st, b, o); n++;
  }
  if (b.over !== 'win') b.over = 'lose';
  return { over: b.over, rounds: rounds + b.round, b, form: b.forms ? b.form + 1 : 0 };
}
module.exports = { pick, fight };
