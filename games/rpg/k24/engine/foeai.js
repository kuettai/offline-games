// Pip Knights24 engine (K1): foe turns. The foe AI keeps the same row rules as the heroes (15.19): a Short move only
// from the foe front row, only at the hero front row while it has anyone; Mid from either row, front row first;
// Long and spells reach any row. A foe with no move that reaches steps up to the front row if there is room
// (3 a row), else it waits. The move a foe plays is fixed by its list and the round (k24FoeNext), so a Lamp read or a
// move card can show it; only its target among the reachable heroes, hit, crit and status rolls use the round dice.
// Data D.foes[id].moves = [{ name, power, target: 'hero'|'heroes'|'row', reach?, spell?, el?, status?, land? }]
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;

  function moveReach(F, mv) { return mv.spell ? 'spell' : mv.reach || F.reach || 'S'; }

  // k24FoeNext(D, st, b, f) -> { move, i } | null: the move this foe plays this round (the first that can reach,
  // starting from its place in its list: (round - 1 + uid) mod moves).
  RPG.k24FoeNext = function (D, st, b, f) {
    var F = D.foes[f.id] || {}, M = F.moves && F.moves.length ? F.moves : [{ name: 'Hit', power: 1, target: 'hero' }];
    for (var k = 0; k < M.length; k++) {
      var i = (b.round - 1 + f.uid + k) % M.length, mv = M[i];
      if (RPG.k24HeroTargets(st, b, moveReach(F, mv), f.row).length) return { move: mv, i: i };
    }
    return null;
  };

  // One foe's turn. r: the round dice. Pushes events; returns nothing.
  RPG.k24FoeAct = function (D, st, b, r, f, ev) {
    var F = D.foes[f.id] || {};
    if (f.down) return;
    if (!RPG.k24CanAct(D, f.st)) { ev.push({ t: 'skip', foe: f.uid }); return; }
    var nx = RPG.k24FoeNext(D, st, b, f);
    if (!nx) {
      var front = b.foes.filter(function (o) { return !o.down && o.row === 'front'; }).length;
      if (f.row === 'back' && front < RPG.k24Tune.frontSize) { f.row = 'front'; ev.push({ t: 'shift', foe: f.uid, row: 'front' }); }
      else ev.push({ t: 'wait', foe: f.uid });
      return;
    }
    var mv = nx.move, reach = moveReach(F, mv), can = RPG.k24HeroTargets(st, b, reach, f.row), list;
    if (mv.target === 'heroes') list = can;
    else if (mv.target === 'row') { var row = RPG.k24HeroRow(b, can[0]); list = can.filter(function (h) { return RPG.k24HeroRow(b, h) === row; }); }
    else list = [can[Math.floor(r() * can.length)]];
    var m = RPG.k24StatusMods(D, f.st);
    list.forEach(function (h0) {
      if (b.over) return;
      var h = coverOf(st, b, h0, ev), H = st.heroes[h], hs = b.hs[h], hm = RPG.k24StatusMods(D, hs.st), S = RPG.k24HeroStats(D, st, h);
      if (RPG.k24Down(st, b, h)) return;
      var crit = false;
      if (!mv.spell) {
        var hit = r() * 100 < Math.max(5, RPG.hitPct(F.aim || 0, S.dodge) - m.hitCut);
        if (!hit) { ev.push({ t: 'miss', foe: f.uid, hero: h, move: mv.name }); return; }
        crit = r() * 100 < RPG.critPct(F.aim || 0);
      }
      var res = RPG.k24Damage({ atk: Math.round((F.atk || 0) * m.atk), lv: F.lv || 1, reach: reach === 'spell' ? 'L' : reach, row: f.row, el: mv.el || null },
        { def: Math.round(S.def * hm.def), row: RPG.k24HeroRow(b, h), guard: hs.guard, open: hs.st.open > 0, weak: S.weak || null },
        mv.spell ? { kind: 'spell', power: mv.power || 10 } : { kind: 'hit', mult: mv.power || 1, crit: crit });
      var dmg = res.dmg ? Math.max(1, Math.round(res.dmg * hm.taken)) : 0;
      // body runes: a stated % to cut the hit (guard rune)
      S.effects.forEach(function (x) { if (x.effect.guard && x.on === 'body' && r() * 100 < x.pct) { dmg = Math.max(1, Math.round(dmg / 2)); ev.push({ t: 'rune', hero: h, rune: x.rune, what: 'guard' }); } });
      var e = { t: 'hit', foe: f.uid, hero: h, move: mv.name, dmg: dmg, crit: crit, steps: res.steps };
      ev.push(e);
      RPG.k24HurtHero(D, st, b, h, dmg, ev);
      if (mv.status && !RPG.k24Down(st, b, h) && r() * 100 < RPG.landPct(mv.land || RPG.k24Tune.statusLand, S.will)) {
        var got = RPG.k24AddStatus(D, hs.st, mv.status, S.immune);
        if (got) ev.push({ t: 'status', hero: h, st: got });
      }
      // weapon / body counter rune: a stated % to hit back (any reach)
      if (!RPG.k24Down(st, b, h) && !mv.spell) S.effects.forEach(function (x) {
        if (x.effect.counter && !f.down && r() * 100 < x.pct) { ev.push({ t: 'rune', hero: h, rune: x.rune, what: 'counter' }); RPG.k24HeroStrike(D, st, b, r, h, f, ev, { counter: true }); }
      });
    });
  };
  // Cover (Ferry Crossing): a hit at the covered hero lands on the coverer while the coverer stands.
  function coverOf(st, b, h, ev) {
    var c = b.cover[h];
    if (c && c.rounds > 0 && !RPG.k24Down(st, b, c.by) && RPG.k24HeroRow(b, c.by)) { ev.push({ t: 'cover', hero: c.by, of: h }); return c.by; }
    return h;
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
