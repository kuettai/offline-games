// Pip Defenders greedy bot (not shipped): pays with its cheapest cards, Tidies when the scheme is close
// to full, else hits (small minions first, then the villain), Rests when low. Used by the sim and the tests.
'use strict';
(function () {
const PD = typeof require === 'function' ? require('../games/pipdefenders/pipdefenders.js') : window.PipDefenders;
const { P, E } = PD.Cards;

// How much the bot wants to keep a card in hand (low = pay with it first).
function keep(cid) { const c = P[cid]; return c.ty === 'resource' ? 0 : c.ty === 'ally' ? 4 : c.ty === 'upgrade' || c.ty === 'support' ? 3 : 2; }
function pickPay(S, skip, cost, need) {
  const idx = S.hand.map((c, i) => i).filter((i) => i !== skip).sort((a, b) => keep(S.hand[a]) - keep(S.hand[b]) || P[S.hand[b]].res.length - P[S.hand[a]].res.length);
  const pay = []; let n = 0;
  if (need) {
    const k = idx.find((i) => P[S.hand[i]].res.indexOf(need) >= 0 || P[S.hand[i]].res.indexOf('s') >= 0);
    if (k == null) return null;
    pay.push(k); n += P[S.hand[k]].res.length;
  }
  for (const i of idx) { if (n >= cost) break; if (pay.indexOf(i) < 0) { pay.push(i); n += P[S.hand[i]].res.length; } }
  return n >= cost ? pay : null;
}
function danger(S) {
  const m = S.main, ae = S.id.side === 'ae';
  let gain = m.accel + m.extra + PD.pass(S, 'accel') + 1;
  if (ae) gain += PD.vsch(S) + 1 + S.minions.reduce((a, x) => a + E[x.c].sch, 0);
  return m.mess + gain + 1 >= m.max;
}
function foeTarget(S, n) {
  if (!S.minions.length) return 'v';
  const ms = S.minions.slice().sort((a, b) => a.hp - b.hp);
  const kill = ms.find((x) => x.hp <= n);
  if (kill) return 'm:' + kill.u;
  if (S.minions.length >= 2 || S.vil.hp > n * 3) return 'm:' + ms[0].u;
  return 'v';
}
function schemeTarget(S, n) {
  if (danger(S) || !S.sides.length) return 'main';
  const s = S.sides.slice().sort((a, b) => a.mess - b.mess)[0];
  return s.mess <= n + 1 ? 's:' + s.u : 'main';
}
function lowHp(S) { return S.id.hp <= Math.max(4, Math.ceil(S.id.max * 0.45)); }

// One choice; returns the action (always legal or 'end').
function choose(S) {
  if (S.pend && S.pend.k === 'block') {
    const w = PD.blockers(S), dmg = S.pend.dmg;
    const ally = w.find((x) => x !== 'id');
    if (ally && (dmg >= 2 || lowHp(S))) return { t: 'block', who: ally };
    if (w.indexOf('id') >= 0 && (dmg >= 3 || S.id.hp - dmg <= 3 || dmg - PD.blockOf(S) <= 0 && dmg >= 2)) return { t: 'block', who: 'id' };
    if (ally && S.id.hp - dmg <= 4) return { t: 'block', who: ally };
    return { t: 'block', who: null };
  }
  if (S.pend && S.pend.k === 'chore') { const pay = pickPay(S, -1, 2, null); return { t: 'chore', pay: pay || [] }; }
  if (S.peek) return { t: 'doodle', bottom: true };
  const id = S.id, want = lowHp(S) && !id.noRest ? 'ae' : 'hero';
  // Rest first if on the alter-ego and hurt.
  if (id.side === 'ae' && !id.ex && !id.noRest && id.hp <= id.max - 3) return { t: 'rest' };
  if (id.side !== want && !id.flipped) return { t: 'flip' };
  // Cards, best first.
  const urgent = danger(S), cands = [];
  S.hand.forEach((cid, i) => {
    if (!PD.canPlay(S, i)) return;
    const c = P[cid]; let v = 0, target;
    if (c.ty === 'ally') v = 6;
    else if (c.ty === 'upgrade' || c.ty === 'support') v = S.play.some((x) => x.c === cid) && c.mod ? 1 : 5;
    else if (c.fx === 'dmg' || c.fx === 'starfold') { v = 3; target = foeTarget(S, c.n || 2); }
    else if (c.fx === 'tidy') { v = urgent ? 8 : S.main.mess >= 4 || S.sides.length ? 3 : 0; target = schemeTarget(S, c.n); }
    else if (c.fx === 'sweep') v = urgent ? 8 : S.sides.length ? 3 : 0;
    else if (c.fx === 'heal' || c.fx === 'healAll') v = id.hp <= id.max - 3 ? 4 : 0;
    else if (c.fx === 'blockUp') v = id.side === 'hero' && !id.blockUp ? 2 : 0;
    else if (c.fx === 'readyId') v = id.ex && id.side === 'hero' ? 5 : 0;
    else if (c.fx === 'readyAlly') { const ex = PD.allies(S).find((a) => a.ex); if (ex) { v = 2; target = 'a:' + ex.u; } }
    if (v <= 0) return;
    const pay = pickPay(S, i, PD.costOf(S, cid), c.need);
    if (pay) cands.push({ v, a: { t: 'play', i, pay, target } });
  });
  cands.sort((a, b) => b.v - a.v);
  if (cands.length) return cands[0].a;
  for (const c of S.play) {
    const u = P[c.c].use; if (!u || c.ex) continue;
    if (u.fx === 'tidy') return { t: 'use', u: c.u, target: schemeTarget(S, u.n) };
    if (u.fx === 'dmg') return { t: 'use', u: c.u, target: foeTarget(S, u.n) };
    if (u.fx === 'heal' && id.hp < id.max) return { t: 'use', u: c.u };
    if (u.fx === 'brew') return { t: 'use', u: c.u, target: PD.allies(S).length ? 'a:' + PD.allies(S)[0].u : undefined };
  }
  if (id.side === 'hero' && !id.ex) {
    if (urgent || S.main.mess >= S.main.max * 0.6) return { t: 'tidy', target: 'main' };
    const st = schemeTarget(S, PD.tidyOf(S));
    if (st !== 'main') return { t: 'tidy', target: st };
    return { t: 'swing', target: foeTarget(S, PD.swingOf(S)) };
  }
  for (const a of PD.allies(S)) {
    if (a.ex) continue;
    const cq = P[a.c].sw[1];
    if (id.side === 'hero' && a.hp <= cq && !urgent) continue;   // keep a last-HP ally to Block
    if (urgent) return { t: 'atidy', u: a.u, target: 'main' };
    return { t: 'aswing', u: a.u, target: foeTarget(S, P[a.c].sw[0]) };
  }
  if (id.side === 'ae' && !id.ex && !id.noRest && id.hp < id.max) return { t: 'rest' };
  if (!id.power && id.side === 'ae' && PD.moves(S).some((m) => m.t === 'power')) return { t: 'power' };
  return { t: 'end' };
}

// Plays one game to the end; returns { win, rounds, why }.
function playGame(opt, limit) {
  const S = PD.newGame(opt);
  let n = 0;
  while (!S.over && n++ < (limit || 4000)) {
    const a = choose(S), r = PD.act(S, a);
    if (!r.ok) { const e = PD.act(S, S.pend ? (S.pend.k === 'block' ? { t: 'block', who: null } : { t: 'chore' }) : S.peek ? { t: 'doodle', bottom: false } : { t: 'end' }); if (!e.ok) throw new Error('bot stuck: ' + JSON.stringify(a) + ' ' + r.why); }
    if (S.round > 60) break;
  }
  return { win: !!(S.over && S.over.win), rounds: S.round, why: S.over ? S.over.why : 'timeout', S };
}

if (typeof module === 'object' && module.exports) module.exports = { choose, playGame, pickPay }; else window.PDBot = { choose, pickPay };
})();
