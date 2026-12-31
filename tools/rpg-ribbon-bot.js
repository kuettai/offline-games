// Pip Ember & Ribbon bots for tools/rpg-ribbon-sim.js. Two players:
// - the human-like bot (knots: true): hits the boss lead, picks a move whose kind is weak on it once it has seen the
//   kind (it tries each kind once to find out), saves Steps until they cut the last Knots (or the foe is Undone), then
//   spends them; sometimes spends too early (opts.early); heals under 35% HP; Soren may Surge when he is healthy;
//   a calm move goes on a Shaded hero; Lila passes her Steps to Soren when she has 3.
// - the no-Knots bot (knots: false): random moves and random targets, spends Steps at random, ignores weak kinds.
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');

function can(D, st, h, t) {
  const T = D.techs[t], H = st.heroes[h];
  return RPG.known(D, st, h).includes(t) && RPG.fightTech(T) && (T.cost ? H.en >= T.cost : T.uses ? H.uses[t] > 0 : true);
}
function kinds(D, st, h, act) { return RPG.hitKinds(D, st, h, act.tech || null); }
function hits(D, act) { const T = act.tech && D.techs[act.tech]; return T ? (T.hits || (T.power ? 1 : 0)) : 1; }

function pickSmart(D, st, b, opts, rnd) {
  const out = [], heroes = RPG.liveHeroes(st), foes = RPG.targets(D, b);
  if (!foes.length) return heroes.map((h) => ({ hero: h, act: { type: 'guard' } }));
  const B = b.boss && D.bosses[b.boss], cd = RPG.bigCountdown(D, b);
  const needs = B && B.big ? [].concat(B.big.needs || []) : [];
  const maker = foes.find((f) => needs.includes(f.id));
  const lead = RPG.bossLeads(D, b).find((f) => !f.down && RPG.targetable(D, b, f));
  // focus: an Undone foe, else the lead when the big move is close, else the maker, else the lead, else least HP
  const undone = foes.find((f) => f.undone > 0);
  const focus = undone || (cd != null && cd <= 1 && lead) || maker || lead || foes.slice().sort((a, c) => a.hp - c.hp)[0];
  const low = heroes.filter((h) => st.heroes[h].hp < RPG.heroStats(D, st, h).hp * 0.35 && !RPG.isShaded(b, h)).sort((a, c) => st.heroes[a].hp - st.heroes[c].hp)[0];
  const shaded = heroes.find((h) => RPG.isShaded(b, h));
  let healed = false, calmed = false;
  for (const h of heroes) {
    const known = RPG.known(D, st, h).filter((t) => can(D, st, h, t));
    const heal = known.find((t) => D.techs[t].heal && D.techs[t].target !== 'foes');
    const calm = known.find((t) => D.techs[t].calm === true);
    if (shaded && calm && !calmed && shaded !== h && rnd() < 0.7) { calmed = true; out.push({ hero: h, act: { type: 'tech', tech: calm, target: shaded } }); continue; }
    if (low && heal && !healed) { healed = true; out.push({ hero: h, act: { type: 'tech', tech: heal, target: low } }); continue; }
    if (low === h && st.items.salve > 0 && !healed) { healed = true; out.push({ hero: h, act: { type: 'item', item: 'salve', target: h } }); continue; }
    // the moves that hit, and which of them hit a kind weak on the focus (known weak kinds, or untried ones)
    const W = D.foes[focus.id].weak || [], seen = (st.weak && st.weak[focus.id]) || [];
    const moves = [{ type: 'hit' }].concat(known.filter((t) => { const T = D.techs[t]; return (T.power || T.hits) && T.target !== 'hero' && !T.pass; }).map((t) => ({ type: D.techs[t].kind === 'skill' ? 'skill' : 'tech', tech: t })));
    const score = (a) => { const k = kinds(D, st, h, a); return k.some((x) => seen.includes(x)) ? 2 : k.some((x) => W.includes(x) && !seen.length) ? 1 : 0; };
    const weakMoves = moves.filter((a) => score(a) > 0).sort((a, c) => score(c) - score(a) || hits(D, c) - hits(D, a));
    // Pass: Lila gives 3+ Steps to a hitter who has a weak move
    const pass = known.find((t) => D.techs[t].pass);
    const mate = heroes.find((x) => x !== h && st.heroes[x] && !st.heroes[x].guest);
    if (pass && mate && RPG.stepsOf(D, b, h) >= 3 && RPG.stepsOf(D, b, mate) <= 2 && rnd() < 0.5) { out.push({ hero: h, act: { type: 'skill', tech: pass, target: mate } }); continue; }
    let act = Object.assign({}, weakMoves[0] || moves.slice().sort((a, c) => (D.techs[c.tech] ? D.techs[c.tech].power || 0 : 0) - (D.techs[a.tech] ? D.techs[a.tech].power || 0 : 0))[0], { target: focus.uid });
    if (opts.slip && rnd() < opts.slip) act.target = foes[Math.floor(rnd() * foes.length)].uid;
    // Steps: spend when the foe is Undone, or when the hits now (+ Steps) cut its last Knots; sometimes too early
    const have = RPG.stepMax(D, st, b, h, act), use = RPG.stepUse(D, act), sm = RPG.surgeMax(D, st, b, h, act);
    let n = 0;
    if (use && have > 0) {
      const left = focus.knots == null ? 99 : focus.knots, cut = score(act) ? 1 : 0;
      if (focus.undone > 0) n = have;
      else if (use === 'hits' && cut && hits(D, act) + have >= left) n = Math.max(0, Math.min(have, left - hits(D, act)));
      else if (rnd() < (opts.early == null ? 0.15 : opts.early)) n = Math.ceil(rnd() * have);
      if (focus.undone > 0 || (use === 'hits' && cut && hits(D, act) + have >= left)) n = Math.max(n, 1);
    }
    if (sm > 0 && D.heroes[h].surge && n === 0 && st.heroes[h].hp > RPG.heroStats(D, st, h).hp * 0.7 && (focus.undone > 0 || rnd() < 0.15)) act.surge = Math.min(sm, 2);
    else if (n > 0) act.steps = n;
    out.push({ hero: h, act: act });
  }
  return out;
}
function pickRandom(D, st, b, opts, rnd) {
  const foes = RPG.targets(D, b);
  return RPG.liveHeroes(st).map((h) => {
    if (!foes.length) return { hero: h, act: { type: 'guard' } };
    const known = RPG.known(D, st, h).filter((t) => can(D, st, h, t) && (D.techs[t].power || D.techs[t].hits || D.techs[t].heal));
    const low = st.heroes[h].hp < RPG.heroStats(D, st, h).hp * 0.35;
    const heal = known.find((t) => D.techs[t].heal);
    const t = low && heal ? heal : rnd() < 0.5 || !known.length ? null : known[Math.floor(rnd() * known.length)];
    const act = t ? { type: D.techs[t].kind === 'skill' ? 'skill' : 'tech', tech: t, target: D.techs[t].target === 'hero' ? h : foes[Math.floor(rnd() * foes.length)].uid } : { type: 'hit', target: foes[Math.floor(rnd() * foes.length)].uid };
    const have = RPG.stepMax(D, st, b, h, act);
    if (have && rnd() < 0.4) act.steps = 1 + Math.floor(rnd() * have);
    return { hero: h, act: act };
  });
}
// Fight to the end (forms included). Returns { over, rounds }.
function fight(D, st, groupId, opts, rnd) {
  const b = RPG.startFight(D, st, groupId, { noRun: true });
  let rounds = 0;
  while (!b.over || b.over === 'form') {
    if (b.over === 'form') { RPG.nextForm(D, st, b); continue; }
    const orders = (opts.knots === false ? pickRandom : pickSmart)(D, st, b, opts, rnd);
    RPG.playRound(D, st, b, orders);
    if (++rounds > 60) { b.over = 'lose'; break; }
  }
  return { over: b.over, rounds, b };
}
module.exports = { fight, pickSmart, pickRandom };
