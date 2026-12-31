// RPG engine part 5e: Knots (a scenario switch, rules.knots). Every foe and boss part starts with foes.X.knots rope
// pips. A hit whose kind (a move's `arm` or `el`; a plain Hit uses the weapon's `arm`) is in foes.X.weak cuts one
// Knot (each hit of a multi-hit move; `cut` while the hitter is Shaded, engine/steps.js). A miss cuts none. At 0 the
// foe is Undone: it loses its next action, takes x rules.undone.mult this round and the next (rules.undone.rounds),
// then its Knots grow back. Resist (`el: { ember: 0.25 }`) is not weak: only `weak` cuts.
// Foe moves: `knot: N` (ties N on itself), `knotAll: N` (every foe ties N), `heal: N` (heals itself N% max HP).
// Boss sheets: phase `knot: N`, `calmCut: N` (a `calm: true` move cuts N on the boss), `quiet: { techs, cut, text }`
// (every listed tech used in one round cuts `cut` on the core), `linked: { knot, text }` (one part Undone: every other
// part ties `knot`), `lastStand: { name, warn, pct, text }` (one part left: after `warn` rounds it hits every hero
// pct% max HP, once). An Undone core (or boss part, for a boss with no core) cancels that round's big move and spawn.
// Weak kinds show as '?' until a hit of that kind lands once on that foe id (kept in the save: st.weak).
// With rules.knots unset (Star Crew) every function here does nothing. Battle.js and parts.js call these.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.knotsOn = function (D) { return !!(D.rules && D.rules.knots); };
  function U(D) { return (D.rules && D.rules.undone) || { rounds: 2, mult: 2 }; }
  // foeOf calls this: a foe with knots gets its rope pips (nothing for Star Crew).
  RPG.knotsInit = function (D, f) { var F = D.foes[f.id]; if (RPG.knotsOn(D) && F.knots > 0) f.knots = F.knots; };
  RPG.isUndone = function (f) { return !!(f && f.undone > 0); };
  // x mult while Undone (parts.js dmgFactor), else 1.
  RPG.undoneMult = function (D, f) { return f.undone > 0 ? U(D).mult : 1; };
  // The weapon kind of a hero's plain Hit: the worn weapon's `arm`.
  RPG.weaponArm = function (D, st, h) { var H = st.heroes[h], w = H && H.gear && H.gear.weapon && D.gear[H.gear.weapon]; return (w && w.arm) || null; };
  // The kinds a move hits with: [arm, el] (no nulls). tech: a tech id, or null for a plain Hit.
  RPG.hitKinds = function (D, st, h, tech) {
    var T = tech && D.techs[tech];
    return (T ? [T.arm, T.el] : [RPG.weaponArm(D, st, h)]).filter(Boolean);
  };
  // Which weak kinds of a foe the player has found: [{ kind, known }] in data order.
  RPG.weakShown = function (D, st, f) {
    var seen = (st.weak && st.weak[f.id]) || [];
    return (D.foes[f.id].weak || []).map(function (k) { return { kind: k, known: seen.indexOf(k) >= 0 }; });
  };
  function reveal(st, f, k) {
    st.weak = st.weak || {};
    var L = st.weak[f.id] = st.weak[f.id] || [];
    if (L.indexOf(k) < 0) { L.push(k); return true; }
    return false;
  }
  function shadedCut(D, st, b, h) { var s = b.hs[h], S = D.heroes[h] && D.heroes[h].surge; return s && s.shaded > 0 && S ? S.cut || 2 : 1; }
  // Cut n Knots on a foe (any kind). Returns true when it went Undone.
  RPG.knotCut = function (D, st, b, f, n, ev, by, why) {
    if (!RPG.knotsOn(D) || !f || f.down || f.knots == null || f.undone > 0 || n <= 0) return false;
    f.knots = Math.max(0, f.knots - n);
    ev.push({ t: 'knot', foe: f.uid, hero: by, n: n, left: f.knots, why: why || null });
    if (f.knots > 0) return false;
    undo(D, st, b, f, ev);
    return true;
  };
  function undo(D, st, b, f, ev) {
    f.undone = U(D).rounds; f.skip = 1;
    ev.push({ t: 'undone', foe: f.uid });
    var B = RPG.bossDef(D, b), L = B && B.linked;
    if (L && D.foes[f.id].part) RPG.liveFoes(b).forEach(function (o) { if (o !== f && D.foes[o.id].part) RPG.knotTie(D, b, o, L.knot, ev, L.text); });
  }
  // A hit that landed on f with these kinds: reveal them, cut a Knot (or `cut` while Shaded) when one is weak.
  RPG.knotHit = function (D, st, b, h, f, kinds, ev) {
    if (!RPG.knotsOn(D) || !f || f.knots == null) return;
    var W = D.foes[f.id].weak || [], hit = kinds.filter(function (k) { return W.indexOf(k) >= 0; });
    if (!hit.length) return;
    hit.forEach(function (k) { if (reveal(st, f, k)) ev.push({ t: 'weakfound', foe: f.uid, kind: k }); });
    var k0 = ev.length;
    if (!f.down) RPG.knotCut(D, st, b, f, shadedCut(D, st, b, h), ev, h);
    if (ev[k0] && ev[k0].t === 'knot') ev[k0].el = hit[0];   // the kind that cut it: the sparks' colour (art.elColors)
  };
  // A foe ties n Knots (it may go over its start count). Not while Undone: it is still tied up.
  RPG.knotTie = function (D, b, f, n, ev, text) {
    if (!RPG.knotsOn(D) || !f || f.down || f.knots == null || !(n > 0)) return;
    f.knots += n;
    ev.push({ t: 'tie', foe: f.uid, n: n, left: f.knots, text: text || null });
  };
  // foeAct calls this first: an Undone foe loses its next action. Returns true when it skipped.
  RPG.undoneSkip = function (D, b, f, ev) {
    if (!(f.skip > 0)) return false;
    f.skip = 0; f.lost = b.round;
    ev.push({ t: 'skip', foe: f.uid, why: 'undone' });
    return true;
  };
  // A foe move's extras: knot (self), knotAll (every foe), heal (self, % of max HP). Used for wait moves and moves with power.
  RPG.foeExtras = function (D, b, f, M, ev) {
    if (M.knot) RPG.knotTie(D, b, f, M.knot, ev);
    if (M.knotAll) RPG.liveFoes(b).forEach(function (o) { RPG.knotTie(D, b, o, M.knotAll, ev); });
    if (M.heal && !f.down && f.hp < f.max) {
      var h0 = f.hp;
      f.hp = Math.min(f.max, f.hp + Math.max(1, Math.round(f.max * M.heal / 100)));
      ev.push({ t: 'fheal', foe: f.uid, move: M.name, n: f.hp - h0, hp: f.hp });
    }
  };
  // A boss phase starting with `knot`: the core ties that many (parts.js).
  RPG.phaseKnot = function (D, b, core, P, ev) { if (P.knot) RPG.knotTie(D, b, core, P.knot, ev); };
  // The boss's lead parts: its core, else every boss part (the Twin Knights).
  RPG.bossLeads = function (D, b) {
    var cores = b.foes.filter(function (f) { return D.foes[f.id].core; });
    return cores.length ? cores : b.foes.filter(function (f) { return D.foes[f.id].part && D.foes[f.id].boss; });
  };
  // Did a lead part lose its action to Undone this round? Then the big move does not come (parts.js bossTurn).
  RPG.bigUndone = function (D, b) { return RPG.knotsOn(D) && RPG.bossLeads(D, b).some(function (f) { return f.lost === b.round; }); };
  // Is the spawning part Undone now (no spawn this round)?
  RPG.spawnUndone = function (D, b, part) { return RPG.knotsOn(D) && b.foes.some(function (f) { return f.id === part && f.undone > 0; }); };
  // A calm: true move was used: a boss with calmCut loses that many Knots on its lead (any target).
  RPG.calmCut = function (D, st, b, h, ev) {
    var B = RPG.bossDef(D, b);
    if (!B || !B.calmCut) return;
    var f = RPG.bossLeads(D, b).filter(function (o) { return !o.down; })[0];
    RPG.knotCut(D, st, b, f, B.calmCut, ev, h, 'calm');
  };
  // A tech was used: the quiet rule (every listed tech in one round) cuts the core's Knots.
  RPG.quietUse = function (D, st, b, h, tech, ev) {
    var B = RPG.bossDef(D, b), Q = B && B.quiet;
    if (!Q || !RPG.knotsOn(D) || Q.techs.indexOf(tech) < 0) return;
    if (!b.qUse || b.qUse.r !== b.round) b.qUse = { r: b.round, t: [], done: false };
    if (b.qUse.t.indexOf(tech) < 0) b.qUse.t.push(tech);
    if (b.qUse.done || !Q.techs.every(function (t) { return b.qUse.t.indexOf(t) >= 0; })) return;
    b.qUse.done = true;
    ev.push({ t: 'quietcut', text: Q.text || '' });
    var f = RPG.bossLeads(D, b).filter(function (o) { return !o.down; })[0];
    if (f) RPG.knotCut(D, st, b, f, Q.cut, ev, h, 'quiet');
  };
  // Last stand: with one boss part left, the countdown in rounds (null when there is none).
  RPG.lastStandIn = function (D, b) { return b.lastAt && !b.lastDone && !b.over ? b.lastAt - b.round : null; };
  RPG.lastStandTurn = function (D, st, b, ev) {
    var B = RPG.bossDef(D, b), L = B && B.lastStand;
    if (!L || b.over) return;
    var parts = b.foes.filter(function (f) { return D.foes[f.id].part; }), live = parts.filter(function (f) { return !f.down; });
    if (!b.lastAt && parts.length > 1 && live.length === 1) { b.lastAt = b.round + (L.warn || 1); ev.push({ t: 'laststand', text: L.text || '', n: L.warn || 1 }); return; }
    if (b.lastAt && !b.lastDone && b.round >= b.lastAt) {
      b.lastDone = true;
      ev.push({ t: 'big', name: L.name });
      RPG.liveHeroes(st).forEach(function (h) {
        var mx = RPG.heroStats(D, st, h).hp, dealt = RPG._p.hurtHero(D, st, b, h, Math.round(mx * L.pct / 100), ev, true);
        ev.push({ t: 'fhit', boss: true, hero: h, move: L.name, dmg: dealt, hp: st.heroes[h].hp });
      });
    }
  };
  // At the round's end: Undone counts down; when it ends, the Knots grow back to the data count.
  RPG.knotsEnd = function (D, b, ev) {
    if (!RPG.knotsOn(D)) return;
    b.foes.forEach(function (f) {
      if (!(f.undone > 0)) return;
      f.undone--;
      if (f.undone > 0 || f.down) return;
      f.skip = 0;
      f.knots = Math.max(f.knots, D.foes[f.id].knots || 0);
      ev.push({ t: 'retie', foe: f.uid, left: f.knots });
    });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
