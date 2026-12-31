// Pip Knights24 engine (K1): Unite moves, shared-turn model with cooldown (15.21, UNITE.md option A). Pure, no DOM.
// A lit bond (st.flags['bond_' + id]) whose members are all in the party can Unite: one command takes every
// member's turn, goes at the slowest member's place, never misses, never crits. Damage: the members' ATK summed
// x mult - DEF / 2 (k24Damage kind 'unite'). Cooldown: D.unites[id].cd, else k24UniteCd(mult) (tune.uniteCd);
// 'once' = once a battle. If a member is down, Bound / Dazed, or out of the needed row when it comes up, it slips.
// Data D.unites[id] = { heroes, rows: { hero: 'front'|'back'|'any' }, reach, mult, cd, effect, down, atkOf?, el? }
//   reach: 'S1' | 'M1' | 'L1' | 'any1' (one foe; S and M take the front row first) | 'frontRow' | 'backRow' | 'all' | 'party'
//   effect keys (any mix): cover { by, of, rounds }, status (on the foes hit), partyStatus, defDown { pct, rounds },
//     half { rounds }, healPct, cure, steal, frontEmpty (rounds), first, atkUp { pct, rounds }, drain (part of the
//     damage healed, shared), freeClasp, ignoreGuard, defendOnly
//   down: null | 'skip' (members skip next turn) | 'open' (members take +25% next round) | 'once' | { cast: hero, rune? }
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;

  function nameOf(D, h) { return (D.people && D.people[h] && D.people[h].name) || (h.charAt(0).toUpperCase() + h.slice(1)); }
  RPG.k24Name = nameOf;

  RPG.k24UniteCd = function (mult) { var c = RPG.k24Tune.uniteCd; for (var i = 0; i < c.length; i++) if (mult < c[i][0]) return c[i][1]; return 'once'; };
  function cdOf(U) { if (U.down === 'once') return 'once'; return U.cd != null ? U.cd : RPG.k24UniteCd(U.mult || 1); }
  RPG.k24UniteCdOf = cdOf;

  // The cast a { cast: hero } downside spends: the lowest open level with a use left of that hero's spell rune.
  function castCost(D, st, b, down) {
    if (!down || typeof down !== 'object' || !down.cast) return null;
    var sp = RPG.k24Spells(D, st, b, down.cast).filter(function (x) { return (!down.rune || x.rune === down.rune) && x.left > 0; });
    return sp[0] || false;
  }

  // k24UniteState(D, st, b, uniteId, byHero) -> { ok, why, members, cd, cancels: [heroId], tip }
  //   why: '' | 'off' | 'not lit' | '<Hero> is not in the party' | '<Hero> must stand in the front row' | '<Hero> is down'
  //        | '<Hero> already acted' | '<Hero> cannot act' | 'Ready in N' | 'Used this battle' | 'No <Hero> casts left'
  //   cancels: members (not byHero) who already have a move picked this round (b.picks[hero]); tip: 'This cancels Ewan's Attack.'
  RPG.k24UniteState = function (D, st, b, uniteId, byHero) {
    var U = D.unites[uniteId], out = { ok: false, why: '', members: U ? U.heroes.slice() : [], cd: 0, cancels: [], tip: '' };
    if (!U) { out.why = 'no such unite'; return out; }
    if (D.rules && D.rules.unite === false) { out.why = 'off'; return out; }
    if (!(st.flags && st.flags['bond_' + uniteId])) { out.why = 'not lit'; return out; }
    if (byHero && U.heroes.indexOf(byHero) < 0) { out.why = nameOf(D, byHero) + ' is not in this bond'; return out; }
    var u = b && b.unite || { cd: {}, used: {} }, cd = cdOf(U);
    if (cd === 'once' && u.used && u.used[uniteId]) { out.why = 'Used this battle'; return out; }
    if (u.cd && u.cd[uniteId] > 0) { out.cd = u.cd[uniteId]; out.why = 'Ready in ' + u.cd[uniteId]; return out; }
    var party = b ? b.rows.heroes.front.concat(b.rows.heroes.back) : (st.party || []);
    for (var i = 0; i < U.heroes.length; i++) {
      var h = U.heroes[i], need = (U.rows || {})[h] || 'any';
      if (party.indexOf(h) < 0) { out.why = nameOf(D, h) + ' is not in the party'; return out; }
      if (b && RPG.k24Down(st, b, h)) { out.why = nameOf(D, h) + ' is down'; return out; }
      if (b && b.acted && b.acted[h]) { out.why = nameOf(D, h) + ' already acted'; return out; }
      if (b && b.hs[h] && !RPG.k24CanAct(D, b.hs[h].st)) { out.why = nameOf(D, h) + ' cannot act'; return out; }
      var row = b ? RPG.k24HeroRow(b, h) : (st.formation && st.formation.back.indexOf(h) >= 0 ? 'back' : 'front');
      if (need !== 'any' && row !== need) { out.why = nameOf(D, h) + ' must stand in the ' + need + ' row'; return out; }
    }
    if (castCost(D, st, b, U.down) === false) { out.why = 'No ' + nameOf(D, U.down.cast) + ' casts left'; return out; }
    out.cancels = U.heroes.filter(function (h) { var p = b && b.picks && b.picks[h]; return h !== byHero && p && !(p.type === 'unite' && p.unite === uniteId); });
    if (out.cancels.length) out.tip = 'This cancels ' + out.cancels.map(function (h) { return nameOf(D, h) + "'s " + actWord(b.picks[h]); }).join(' and ') + '.';
    out.ok = true;
    return out;
  };
  function actWord(a) { return { attack: 'Attack', rune: 'Rune', item: 'Item', defend: 'Defend', shift: 'Move', run: 'Run', unite: 'Unite' }[a.type] || 'move'; }

  // The foes a Unite hits, given the picked target uid.
  RPG.k24UniteTargets = function (D, b, uniteId, target) {
    var U = D.unites[uniteId], r = U.reach || 'S1', live = b.foes.filter(function (f) { return !f.down; });
    if (r === 'party') return [];
    if (r === 'all') return live;
    if (r === 'frontRow' || r === 'backRow') { var w = r === 'frontRow' ? 'front' : 'back'; return live.filter(function (f) { return f.row === w; }); }
    var reach = r.charAt(0) === 'a' ? 'L' : r.charAt(0), ok = RPG.k24FoeTargets(b, reach, 'front');
    var pick = ok.filter(function (f) { return f.uid === target; })[0];
    return [pick || ok[0]].filter(Boolean);
  };

  // k24UniteCast(D, st, b, uniteId, target, ev) -> ev. Called by k24PlayRound when the Unite comes up in the order.
  RPG.k24UniteCast = function (D, st, b, uniteId, target, ev) {
    ev = ev || [];
    var U = D.unites[uniteId], E = U.effect || {}, cd = cdOf(U);
    // spend the cooldown and the turns even if it slips (UNITE.md 2.7: the turns are spent)
    if (cd === 'once') b.unite.used[uniteId] = true; else b.unite.cd[uniteId] = cd + 1;
    var slip = U.heroes.filter(function (h) {
      var need = (U.rows || {})[h] || 'any';
      return RPG.k24Down(st, b, h) || !RPG.k24CanAct(D, b.hs[h].st) || (need !== 'any' && RPG.k24HeroRow(b, h) !== need);
    })[0];
    if (slip) { ev.push({ t: 'unite', id: uniteId, heroes: U.heroes.slice(), slip: true, why: nameOf(D, slip) }); return ev; }
    var cost = castCost(D, st, b, U.down);
    if (cost) RPG.k24SpendCast(D, st, b, U.down.cast, cost.rune, cost.n);
    var atkOf = U.atkOf || U.heroes, atkSum = 0;
    atkOf.forEach(function (h) { atkSum += Math.round(RPG.k24HeroStats(D, st, h).atk * RPG.k24StatusMods(D, b.hs[h].st).atk); });
    var foes = RPG.k24UniteTargets(D, b, uniteId, target), hits = [], dealt = 0;
    var e = { t: 'unite', id: uniteId, heroes: U.heroes.slice(), hits: hits };
    ev.push(e);
    foes.forEach(function (f) {
      var F = D.foes[f.id] || {}, m = RPG.k24StatusMods(D, f.st);
      if (E.freeClasp && F.rune) { f.freed = true; }
      if (U.mult) {
        var r = RPG.k24Damage({ atk: 0, el: U.el || null }, { def: Math.round((F.def || 0) * m.def), row: f.row, guard: !E.ignoreGuard && f.guard, open: f.st.open > 0, weak: F.el },
          { kind: 'unite', atkSum: atkSum, mult: U.mult });
        var dmg = r.dmg ? Math.max(1, Math.round(r.dmg * m.taken)) : 0;
        hits.push({ foe: f.uid, dmg: dmg, steps: r.steps });
        dealt += RPG.k24HurtFoe(D, st, b, f, dmg, ev, 'unite');
      }
      if (E.status) [].concat(E.status).forEach(function (s) { if (!f.down) RPG.k24AddStatus(D, f.st, s, F.el); });
      if (E.defDown && !f.down) RPG.k24AddStatus(D, f.st, { id: 'defDown', rounds: E.defDown.rounds || 3, pct: -(E.defDown.pct || 50) });
      if (E.steal && (F.drop || []).length && !f.stolen) { f.stolen = true; RPG.k24BagAdd(st, F.drop[0]); e.stole = F.drop[0]; }
      if (f.freed && !f.down) { f.down = true; f.hp = 0; ev.push({ t: 'freed', foe: f.uid }); }
    });
    var party = RPG.k24LiveParty(st, b);
    if (E.cover) { b.cover[E.cover.of] = { by: E.cover.by, rounds: (E.cover.rounds || 1) + 1 }; }
    if (E.partyStatus) party.forEach(function (h) { [].concat(E.partyStatus).forEach(function (s) { RPG.k24AddStatus(D, b.hs[h].st, s); }); });
    if (E.half) party.forEach(function (h) { RPG.k24AddStatus(D, b.hs[h].st, { id: 'half', rounds: (E.half.rounds || 2) + 1 }); });
    if (E.atkUp) party.forEach(function (h) { RPG.k24AddStatus(D, b.hs[h].st, { id: 'atkUp', rounds: (E.atkUp.rounds || 2) + 1, pct: E.atkUp.pct || 20 }); });
    if (E.first) party.forEach(function (h) { queue(b, h, { id: 'first', rounds: 1 }); });
    if (E.frontEmpty) b.fx.frontEmpty = E.frontEmpty + 1;
    if (E.cure) party.forEach(function (h) { RPG.k24ClearStatus(b.hs[h].st, true); });
    var heal = 0;
    if (E.healPct) party.forEach(function (h) { heal += RPG.k24HealHero(D, st, b, h, Math.round(RPG.k24HeroStats(D, st, h).hp * E.healPct / 100), ev); });
    if (E.drain && dealt) { var each = Math.max(1, Math.floor(dealt * E.drain / (party.length || 1))); party.forEach(function (h) { heal += RPG.k24HealHero(D, st, b, h, each, ev); }); }
    if (heal) e.heal = heal;
    if (E.defendOnly) U.heroes.forEach(function (h) { queue(b, h, { id: 'defendOnly', rounds: 1 }); });
    if (U.down === 'skip') U.heroes.forEach(function (h) { queue(b, h, { id: 'skip', rounds: 1 }); });
    if (U.down === 'open') U.heroes.forEach(function (h) { queue(b, h, { id: 'open', rounds: 1 }); });
    if (U.down && typeof U.down === 'object' && U.down.skip) [].concat(U.down.skip).forEach(function (h) { queue(b, h, { id: 'skip', rounds: 1 }); });
    return ev;
  };
  // A status that starts next round (downsides: skip, open; Hunter's Ballad first).
  function queue(b, h, s) { b.next[h] = b.next[h] || []; b.next[h].push(s); }
  RPG.k24Queue = queue;

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
