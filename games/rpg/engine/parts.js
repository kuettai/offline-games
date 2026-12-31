// RPG engine part 5c: boss parts, one system for every boss. A boss is a group of part foes (one `core`: its KO ends
// the fight) plus a sheet in bosses.X. Part rules (foes.X): `hard` (plain Hits x hard while not frozen), `breakBy: 'tech'`
// (plain Hits do nothing; techs and combos break it), `counter: { power, name }` (hits back at a hero whose plain Hit
// struck it). Sheet rules (bosses.X): `big` (a countdown move), `spawn`, `ground`, `dive: { below, rounds, part, text }`
// (under that HP% the boss dives: no part can be targeted and no part acts for `rounds` rounds), `phases: [{ below, big,
// every, name, status, base, text }]` (under the core's HP%: once; `big` = rounds after the phase starts until the big
// move, then every `every`; `status` + `base` = a status on every hero once; `status` alone = the big move's status).
// Old Words (`unshell` on a tech) turns a part's hard / breakBy off for N rounds.
// Chapter 4 rules: `shield: { part, guards, cut, breakBy: [combo or item ids], text, broke }` (while the shield part is
// up, the guarded part takes cut x damage; a combo with `breaks: 'shield'` or a fight item with `breaks` drops it at
// once), `regrow: { once, of, below, parts, text }` (under that HP% of `of`, the listed parts come back at full HP,
// once), `survive: { rounds, noLose, after, text }` (a hold-out: the fight is won after that many rounds; with noLose
// heroes never drop below 1 HP; `{n}` in text = rounds left). A foe with `untouchable` takes no damage.
// Chapter 5 rule: a weak point (foes.X `opens: [part ids]`) cannot be picked until any listed part breaks, then it
// takes x2 from everything. Chapter 6: a shield with no `part` is held by every part with foes.X.shield (the Eyes) and
// guards the core (or `guards`); `breakBy` may be one id. A combo with effect 'unshield' drops it. Battle.js calls these.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.bossDef = function (D, b) { return (b.boss && D.bosses[b.boss]) || null; };
  // The big move's name and status now (a phase may change them).
  RPG.bigMove = function (D, b) {
    var B = RPG.bossDef(D, b);
    if (!B || !B.big) return null;
    return { name: b.bigName || B.big.name, pct: B.big.pct, pierce: B.big.pierce, status: b.bigStatus || B.big.status, base: B.big.base, hint: B.big.hint };
  };
  // Rounds until the boss's big move (shown as a badge when it is <= warn), or null.
  RPG.bigCountdown = function (D, b) {
    var B = RPG.bossDef(D, b);
    if (!B || !B.big || b.over) return null;
    // needs: a part id or a list; the move stops once any listed part is broken
    if ([].concat(B.big.needs || []).some(function (n) { return b.foes.some(function (f) { return f.id === n && f.down; }); })) return null;
    if (RPG.diving(D, b)) return null;
    var at = b.bigFrom || B.big.at, every = b.bigEvery || B.big.every || 1e9, r = b.round;
    while (r > at) at += every;
    var left = at - r;
    return left <= B.big.warn ? left : null;
  };
  // The boss is under the ground / salt this round (dive): no part can be targeted, none acts.
  RPG.diving = function (D, b) { return !!(b.diveTo && b.round >= b.diveFrom && b.round <= b.diveTo); };
  // Can a hero pick this foe now?
  RPG.targetable = function (D, b, f) { return !!f && !f.down && !(D.foes[f.id].part && RPG.diving(D, b)) && RPG.opened(D, b, f); };
  // A weak point is open once any part in its `opens` list is broken (always true for other foes).
  RPG.opened = function (D, b, f) {
    var O = D.foes[f.id].opens;
    return !O || [].concat(O).some(function (n) { return b.foes.some(function (o) { return o.id === n && o.down; }); });
  };
  // The damage factor on a foe now: the shield's cut (RPG.shieldCut) times x2 on an open weak point.
  RPG.dmgFactor = function (D, b, f) { return RPG.shieldCut(D, b, f) * (D.foes[f.id].opens ? 2 : 1) * RPG.undoneMult(D, f); };   // x Undone (knots.js)
  RPG.targets = function (D, b) { return b.foes.filter(function (f) { return RPG.targetable(D, b, f); }); };
  // A plain Hit on a part: { mult, def, shrug }. Frozen: x2, no DEF. Else, with its shell on: breakBy 'tech' shrugs
  // the Hit off (0 damage), hard multiplies it.
  RPG.hitShell = function (D, f, mult, def) {
    var F = D.foes[f.id];
    if (f.st.frozen > 0) return { mult: mult * 2, def: 0, shrug: false };
    if (f.st.unshell > 0) return { mult: mult, def: def, shrug: false };
    if (F.breakBy === 'tech') return { mult: 0, def: def, shrug: true };
    return { mult: F.hard ? mult * F.hard : mult, def: def, shrug: false };
  };
  // Does this part have a shell Old Words can open?
  RPG.hasShell = function (D, f) { var F = D.foes[f.id]; return !!(F.hard || F.breakBy || F.shield); };

  // ---- shield ----
  // The live shield part guarding the fight, or null (Old Words on it turns its guard off for a while).
  function shieldParts(D, b) {
    var B = RPG.bossDef(D, b), S = B && B.shield;
    if (!S) return [];
    return b.foes.filter(function (o) { return !o.down && (S.part ? o.id === S.part : D.foes[o.id].shield); });
  }
  function shieldPart(D, b) { return shieldParts(D, b)[0] || null; }
  function guarded(D, B, f) { var S = B.shield; return S.guards ? f.id === S.guards : !S.part && !!D.foes[f.id].core; }
  function breakList(S) { return [].concat(S.breakBy || []); }
  RPG.shieldUp = function (D, b) { return !!shieldPart(D, b); };
  // The damage factor on a foe now: the sheet's cut while it is guarded by a live shield part, else 1.
  RPG.shieldCut = function (D, b, f) {
    var B = RPG.bossDef(D, b), S = B && B.shield, up = shieldParts(D, b).filter(function (p) { return !(p.st.unshell > 0); });
    return up.length && guarded(D, B, f) ? S.cut : 1;
  };
  // The shield part just fell: say so once.
  RPG.shieldOff = function (D, b, ev) {
    var B = RPG.bossDef(D, b), S = B && B.shield;
    if (!S || b.shieldGone || shieldPart(D, b)) return;   // every shield part must be down
    b.shieldGone = true;
    ev.push({ t: 'shieldoff', text: S.broke || '' });
  };
  // A combo or item (by id) in the sheet's breakBy list drops the shield part at once. Returns true when it did.
  RPG.breakShield = function (D, b, by, ev, h) {
    var B = RPG.bossDef(D, b), S = B && B.shield, ps = shieldParts(D, b);
    if (!ps.length || breakList(S).indexOf(by) < 0) return false;
    if (D.items[by]) ev.push({ t: 'useon', hero: h, item: by, foe: ps[0].uid });
    ps.forEach(function (p) { p.down = true; p.hp = 0; ev.push({ t: 'break', foe: p.uid, by: h }); });
    RPG.shieldOff(D, b, ev);
    return true;
  };
  // Can this fight item be used now? A `breaks` item only while a shield it breaks is up.
  RPG.itemUsable = function (D, b, id) {
    var I = D.items[id];
    if (!I || !I.use) return false;
    if (!I.breaks) return true;
    var B = RPG.bossDef(D, b);
    return RPG.shieldUp(D, b) && breakList(B.shield).indexOf(id) >= 0;
  };

  // ---- survive (a hold-out fight) ----
  RPG.noLose = function (D, b) { var B = RPG.bossDef(D, b); return !!(B && B.survive && B.survive.noLose); };
  RPG.surviveDone = function (D, b) { var B = RPG.bossDef(D, b); return !!(B && B.survive && b.round >= B.survive.rounds); };
  // The hold-out line under the stage ({n} = rounds left, this one counted), or null.
  RPG.surviveTip = function (D, b) {
    var B = RPG.bossDef(D, b), V = B && B.survive;
    if (!V || b.over) return null;
    var n = V.rounds - b.round + 1;
    return (V.text || 'Hold on for {n} rounds.').replace('{n} rounds', n === 1 ? '1 round' : '{n} rounds').replace('{n}', n);
  };

  // After a part is hurt: ground, dive and phases (each once).
  RPG.partHurt = function (D, st, b, f, ev) {
    var B = RPG.bossDef(D, b);
    if (!B) return;
    var G = B.ground;
    if (G && !b.grounded && !f.down && f.id === G.part && f.hp * 100 <= f.max * G.below) {
      b.grounded = true;
      ev.push({ t: 'ground', foe: f.uid, text: G.text || '' });
      b.foes.forEach(function (o) { if (!o.down && G.parts.indexOf(o.id) >= 0) { o.down = true; o.hp = 0; ev.push({ t: 'break', foe: o.uid }); } });
    }
    var V = B.dive;
    if (V && !b.dived && !f.down && f.id === V.part && f.hp * 100 <= f.max * V.below) {
      b.dived = true; b.diveFrom = b.round + 1; b.diveTo = b.round + (V.rounds || 1);
      ev.push({ t: 'dive', foe: f.uid, text: V.text || '' });
    }
    var R = B.regrow;
    if (R && !b.regrown && !f.down && f.id === R.of && f.hp * 100 <= f.max * R.below) {
      b.regrown = true;
      ev.push({ t: 'regrow', foe: f.uid, text: R.text || '' });
      b.foes.forEach(function (o) {
        if (R.parts.indexOf(o.id) < 0) return;
        o.down = false; o.hp = o.max; o.st = {}; o.mods = {};
        ev.push({ t: 'grow', foe: o.uid, hp: o.hp });
      });
    }
    var core = b.foes.filter(function (o) { return D.foes[o.id].core; })[0];
    if (!core || core !== f || f.down) return;
    (B.phases || []).forEach(function (P, i) {
      b.ph = b.ph || {};
      if (b.ph[i] || f.hp * 100 > f.max * P.below) return;
      b.ph[i] = true;
      ev.push({ t: 'phase', foe: f.uid, text: P.text || '' });
      RPG.phaseKnot(D, b, f, P, ev);   // phase `knot`: the core ties more (engine/knots.js)
      if (P.big != null || P.every) {
        if (typeof P.big === 'string') b.bigName = P.big;
        if (P.name) b.bigName = P.name;
        b.bigFrom = b.round + 1 + (typeof P.big === 'number' ? P.big : P.every || 0);
        if (P.every) b.bigEvery = P.every;
      }
      if (P.status && P.base) RPG.liveHeroes(st).forEach(function (h) { RPG._p.tryStatus(D, RPG._p.roundR(), st, b, h, P, ev, 'boss'); });
      else if (P.status) b.bigStatus = P.status;
    });
  };
  // A part with `counter` hits back at a hero whose plain Hit struck it (not while frozen, dazed or diving).
  RPG.counterHit = function (D, st, b, r, h, f, ev) {
    var F = D.foes[f.id], C = F.counter;
    if (!C || f.down || f.st.frozen > 0 || f.st.daze > 0 || st.heroes[h].down || b.over) return;
    var ft = RPG.modStats({ atk: F.atk, def: F.def, aim: F.aim, dodge: F.dodge }, f.mods), hs = RPG.heroStats(D, st, h);
    var res = RPG.rollHit(r, ft, hs, C.power || 1), name = C.name || 'Counter';
    if (!res.hit) { ev.push({ t: 'fhit', foe: f.uid, hero: h, move: name, counter: true, miss: true, dmg: 0 }); return; }
    var dealt = RPG._p.hurtHero(D, st, b, h, res.dmg, ev);
    ev.push({ t: 'fhit', foe: f.uid, hero: h, move: name, counter: true, dmg: dealt, crit: res.crit, hp: st.heroes[h].hp });
  };
  // A spawn's tip, shown while helpers can come (its part at or under below %): the spawn's hint, or null.
  RPG.spawnTip = function (D, b) {
    var B = RPG.bossDef(D, b), S = B && B.spawn;
    if (!S || !S.hint || b.over) return null;
    var p = b.foes.filter(function (f) { return f.id === S.part; })[0];
    return p && !p.down && p.hp * 100 <= p.max * S.below ? S.hint : null;
  };
  // The boss's own step at the end of the foes' turn: the big move when it is due, then a spawn.
  RPG.bossTurn = function (D, st, b, r, ev) {
    var B = RPG.bossDef(D, b);
    if (!B || b.over) return;
    var M = RPG.bigMove(D, b);
    if (M && RPG.bigCountdown(D, b) === 0 && RPG.bigUndone(D, b)) ev.push({ t: 'skip', big: M.name, why: 'undone' });   // Undone first: no big move
    else if (M && RPG.bigCountdown(D, b) === 0) {
      ev.push({ t: 'big', name: M.name });
      RPG.liveHeroes(st).forEach(function (h) {
        var mx = RPG.heroStats(D, st, h).hp, dealt = RPG._p.hurtHero(D, st, b, h, Math.round(mx * M.pct / 100), ev, M.pierce);
        ev.push({ t: 'fhit', boss: true, hero: h, move: M.name, dmg: dealt, hp: st.heroes[h].hp });
        if (M.status) RPG._p.tryStatus(D, r, st, b, h, M, ev, 'boss');
      });
    }
    var S = B.spawn;
    if (S) {
      var core = b.foes.filter(function (f) { return f.id === S.part; })[0];
      var helpers = b.foes.filter(function (f) { return f.id === S.foe && !f.down; }).length;
      if (core && !core.down && core.hp * 100 <= core.max * S.below && helpers < S.max && !RPG.spawnUndone(D, b, S.part)) {
        var nf = RPG._p.foeOf(D, S.foe, ++b.uid);
        b.foes.push(nf);
        ev.push({ t: 'spawn', foe: nf.uid, id: S.foe, text: S.text || '' });
      }
    }
    RPG.lastStandTurn(D, st, b, ev);   // linked pair: the last part left (engine/knots.js)
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
