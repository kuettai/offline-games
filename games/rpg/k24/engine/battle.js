// Pip Knights24 engine (K1): the Knights24 fight, its own whole round loop (rows, runes, Unite). Page swap: CONTRACT.md
// sec 6 (play-hooks.js may point RPG.startFight / playRound here; this file changes no shared RPG name).
// Round: queued statuses start, Defend guards go up, then every live hero, Unite and foe acts by SPD (fastest first;
// a 'first' status or a swift weapon rune goes before all; ties: heroes first). A Unite acts at its slowest member's
// SPD. After each act: step-up for both sides, then win / lose. Round end: damage over time, statuses, cover,
// cooldowns count down. Dice: RPG.roundRng(st.seed, b.no, b.round), so a reload replays the same round.
// b (plain JSON): { group, boss, round, no, uid, foes: [{ uid, id, hp, max, row, st, down }], hs: { hero: { st, casts,
//   guard } }, over: null|'win'|'lose'|'run', log, rows: { heroes: { front, back } }, unite: { cd, used }, picks,
//   acted, fx: { frontEmpty }, next: { hero: [status] }, cover: { hero: { by, rounds } }, canRun }
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;

  // k24StartFight(D, st, groupId, opts) -> b.  opts: { boss, noRun }
  RPG.k24StartFight = function (D, st, groupId, opts) {
    opts = opts || {};
    var G = D.groups[groupId] || { foes: [] };
    st.fightNo = (st.fightNo || 0) + 1;
    var b = { group: groupId, boss: opts.boss || G.boss || null, round: 1, no: st.fightNo, uid: 0, foes: [], hs: {}, over: null, log: [], last: null,
      rows: { heroes: null }, unite: { cd: {}, used: {} }, picks: {}, acted: {}, fx: { frontEmpty: 0 }, next: {}, cover: {} };
    G.foes.forEach(function (x) {
      var id = x.id || x, F = D.foes[id] || {};
      b.foes.push({ uid: ++b.uid, id: id, hp: F.hp || 1, max: F.hp || 1, row: x.row || F.row || 'front', st: {}, down: false });
    });
    var P = RPG.k24Party(st), has = function (h) { return !!st.heroes[h]; };
    b.rows.heroes = { front: P.front.filter(has), back: P.back.filter(has) };
    b.rows.heroes.front.concat(b.rows.heroes.back).forEach(function (h) {
      var H = st.heroes[h], max = RPG.k24HeroStats(D, st, h).hp;
      if (H.hp == null) H.hp = max;
      H.hp = Math.min(H.hp, max); H.down = H.hp <= 0;
      b.hs[h] = { st: {}, casts: {}, guard: false };
    });
    b.canRun = !b.boss && !opts.noRun;
    RPG.k24StepUpAll(st, b, []);
    return b;
  };

  RPG.k24LiveParty = function (st, b) { var R = b.rows.heroes; return R.front.concat(R.back).filter(function (h) { return !RPG.k24Down(st, b, h); }); };

  RPG.k24HurtFoe = function (D, st, b, f, dmg, ev, by) {
    if (f.down || dmg <= 0) return 0;
    var d = Math.min(f.hp, dmg);
    f.hp -= d;
    if (!f.hp) { f.down = true; ev.push({ t: 'ko', foe: f.uid, by: by }); }
    return d;
  };
  RPG.k24HurtHero = function (D, st, b, h, dmg, ev) {
    var H = st.heroes[h];
    if (RPG.k24Down(st, b, h) || dmg <= 0) return 0;
    var d = Math.min(H.hp, dmg);
    H.hp -= d;
    if (!H.hp) { H.down = true; ev.push({ t: 'down', hero: h }); }
    return d;
  };
  RPG.k24HealHero = function (D, st, b, h, n, ev) {
    var H = st.heroes[h];
    if (RPG.k24Down(st, b, h) || n <= 0) return 0;
    var max = RPG.k24HeroStats(D, st, h).hp, d = Math.min(n, max - H.hp);
    H.hp += d;
    ev.push({ t: 'heal', hero: h, n: d });
    return d;
  };

  // A hero's plain hit on foe f (Attack, or a counter). Rolls hit and crit; applies weapon-rune % effects.
  RPG.k24HeroStrike = function (D, st, b, r, h, f, ev, o) {
    o = o || {};
    var S = RPG.k24HeroStats(D, st, h), m = RPG.k24StatusMods(D, b.hs[h].st), F = D.foes[f.id] || {}, fm = RPG.k24StatusMods(D, f.st);
    if (!(r() * 100 < Math.max(5, RPG.hitPct(S.aim, F.dodge || 0) - m.hitCut))) { ev.push({ t: 'miss', hero: h, foe: f.uid, counter: !!o.counter }); return 0; }
    var crit = r() * 100 < RPG.critPct(S.aim), pct = S.pct;
    S.effects.forEach(function (x) { if (x.on === 'weapon' && x.effect.dmgPct && r() * 100 < x.pct) pct += x.effect.dmgPct; });
    var res = RPG.k24Damage({ atk: Math.round(S.atk * m.atk), lv: (st.heroes[h].lv || 1), weaponAtk: S.weaponAtk, weaponLv: S.weaponLv, reach: S.reach, row: RPG.k24HeroRow(b, h), el: S.el, pct: pct },
      { def: Math.round((F.def || 0) * fm.def), row: f.row, guard: f.guard, open: f.st.open > 0, weak: F.el }, { kind: 'hit', crit: crit });
    var dmg = res.dmg ? Math.max(1, Math.round(res.dmg * fm.taken)) : 0;
    ev.push({ t: 'hit', hero: h, foe: f.uid, dmg: dmg, crit: crit, steps: res.steps, counter: !!o.counter });
    var dealt = RPG.k24HurtFoe(D, st, b, f, dmg, ev, h);
    S.effects.forEach(function (x) {
      if (x.on !== 'weapon') return;
      var E = x.effect;
      if (E.status && !f.down && r() * 100 < x.pct && RPG.k24AddStatus(D, f.st, E.status, F.el)) ev.push({ t: 'status', foe: f.uid, st: typeof E.status === 'string' ? E.status : E.status.id, rune: x.rune });
      if (E.drain && dealt && r() * 100 < x.pct) RPG.k24HealHero(D, st, b, h, Math.max(1, Math.round(dealt * E.drain)), ev);
    });
    return dealt;
  };

  function pickFoe(b, list, uid) { return list.filter(function (f) { return f.uid === uid; })[0] || list[0] || null; }

  function castRune(D, st, b, r, h, a, ev) {
    var sp = RPG.k24Spells(D, st, b, h).filter(function (x) { return x.rune === a.rune && x.n === (a.spellLv || 1); })[0];
    if (!sp || !RPG.k24SpendCast(D, st, b, h, sp.rune, sp.n)) { ev.push({ t: 'fizzle', hero: h, rune: a.rune }); return; }
    var lv = st.heroes[h].lv || 1, live = b.foes.filter(function (f) { return !f.down; }), party = RPG.k24LiveParty(st, b), e = { t: 'spell', hero: h, rune: sp.rune, n: sp.n, name: sp.name, hits: [] };
    ev.push(e);
    var tg = sp.target || 'foe1';
    if (/^foe/.test(tg)) {
      var f0 = pickFoe(b, live, a.target), list = tg === 'foeAll' ? live : tg === 'foeRow' ? live.filter(function (f) { return f0 && f.row === f0.row; }) : [f0].filter(Boolean);
      list.forEach(function (f) {
        var F = D.foes[f.id] || {}, fm = RPG.k24StatusMods(D, f.st);
        if (sp.power) {
          var res = RPG.k24Damage({ lv: lv, el: sp.el }, { def: 0, row: f.row, guard: f.guard, open: f.st.open > 0, weak: F.el }, { kind: 'spell', power: sp.power, spellLv: sp.n });
          var dmg = res.dmg ? Math.max(1, Math.round(res.dmg * fm.taken)) : 0;
          e.hits.push({ foe: f.uid, dmg: dmg, steps: res.steps });
          RPG.k24HurtFoe(D, st, b, f, dmg, ev, h);
        }
        if (sp.status && !f.down) { var got = RPG.k24AddStatus(D, f.st, sp.status, F.el); if (got) ev.push({ t: 'status', foe: f.uid, st: got }); }
      });
    } else {
      var R = b.rows.heroes, all = R.front.concat(R.back), pick = all.indexOf(a.target) >= 0 ? a.target : h;
      var rowOf = RPG.k24HeroRow(b, pick), heroes = tg === 'allyAll' ? all : tg === 'allyRow' ? all.filter(function (x) { return RPG.k24HeroRow(b, x) === rowOf; }) : [pick];
      heroes.forEach(function (x) {
        var H = st.heroes[x];
        if (sp.raise && RPG.k24Down(st, b, x)) { H.down = false; H.hp = 0; RPG.k24HealHero(D, st, b, x, Math.max(1, RPG.healAmount(sp.heal || 20, lv)), ev); ev.push({ t: 'raise', hero: x }); return; }
        if (RPG.k24Down(st, b, x)) return;
        if (sp.heal) RPG.k24HealHero(D, st, b, x, RPG.healAmount(sp.heal, lv), ev);
        if (sp.cure) RPG.k24ClearStatus(b.hs[x].st, true);
        if (sp.status) { RPG.k24AddStatus(D, b.hs[x].st, sp.status); ev.push({ t: 'status', hero: x, st: typeof sp.status === 'string' ? sp.status : sp.status.id }); }
      });
    }
  }

  function useItem(D, st, b, h, a, ev) {
    var I = D.items[a.item];
    if (!I || I.battle === false || !RPG.k24BagTake(st, a.item)) { ev.push({ t: 'noitem', hero: h, item: a.item }); return; }
    var R = b.rows.heroes, all = R.front.concat(R.back), x = all.indexOf(a.target) >= 0 ? a.target : h, H = st.heroes[x];
    ev.push({ t: 'item', hero: h, item: a.item, to: x });
    if (I.raise) { if (RPG.k24Down(st, b, x)) { H.down = false; H.hp = 0; RPG.k24HealHero(D, st, b, x, Math.max(1, Math.round(RPG.k24HeroStats(D, st, x).hp * I.raise / 100)), ev); ev.push({ t: 'raise', hero: x }); } return; }
    if (RPG.k24Down(st, b, x)) return;
    if (I.heal) RPG.k24HealHero(D, st, b, x, I.heal, ev);
    if (I.cure) { if (I.cure === true || I.cure === 'all') RPG.k24ClearStatus(b.hs[x].st, true); else [].concat(I.cure).forEach(function (s) { delete b.hs[x].st[s]; }); }
  }

  function shift(D, st, b, h, a, ev) {
    var R = b.rows.heroes, from = RPG.k24HeroRow(b, h), to = from === 'front' ? 'back' : 'front', T = RPG.k24Tune;
    var w = a.withHero && R[to].indexOf(a.withHero) >= 0 ? a.withHero : null;
    if (w) { R[from][R[from].indexOf(h)] = w; R[to][R[to].indexOf(w)] = h; ev.push({ t: 'shift', hero: h, row: to, with: w }); return; }
    var room = to === 'front' ? T.frontSize : T.partySize - T.frontSize;
    if (R[to].length >= room) { ev.push({ t: 'noshift', hero: h, why: 'row full' }); return; }
    R[from].splice(R[from].indexOf(h), 1); R[to].push(h);
    ev.push({ t: 'shift', hero: h, row: to });
    RPG.k24StepUpAll(st, b, ev);
  }

  function tryRun(D, st, b, r, h, ev) {
    if (!b.canRun) { ev.push({ t: 'norun', hero: h }); return; }
    var hs = RPG.k24LiveParty(st, b).map(function (x) { return RPG.k24HeroStats(D, st, x).spd; });
    var fs = b.foes.filter(function (f) { return !f.down; }).map(function (f) { return (D.foes[f.id] || {}).spd || 1; });
    var avg = function (l) { return l.reduce(function (s, v) { return s + v; }, 0) / (l.length || 1); };
    var C = RPG.k24Tune.runChance, pct = RPG.clamp(C.base + C.perSpd * (avg(hs) - avg(fs)), C.min, C.max);
    if (r() * 100 < pct) { b.over = 'run'; ev.push({ t: 'run', ok: true }); } else ev.push({ t: 'run', ok: false, hero: h });
  }

  function heroAct(D, st, b, r, h, a, ev) {
    var t = a.type || 'attack';
    if (t === 'attack') {
      var list = RPG.k24FoeTargets(b, RPG.k24HeroStats(D, st, h).reach, RPG.k24HeroRow(b, h)), f = pickFoe(b, list, a.target);
      if (!f) { ev.push({ t: 'noreach', hero: h, why: RPG.k24HeroRow(b, h) === 'back' ? 'front only' : 'no target' }); return; }
      RPG.k24HeroStrike(D, st, b, r, h, f, ev);
    } else if (t === 'rune') castRune(D, st, b, r, h, a, ev);
    else if (t === 'item') useItem(D, st, b, h, a, ev);
    else if (t === 'defend') ev.push({ t: 'defend', hero: h });
    else if (t === 'shift') shift(D, st, b, h, a, ev);
    else if (t === 'run') tryRun(D, st, b, r, h, ev);
  }

  function checkEnd(st, b, ev) {
    if (b.over) return;
    RPG.k24StepUpAll(st, b, ev);
    if (!b.foes.some(function (f) { return !f.down; })) { b.over = 'win'; ev.push({ t: 'win' }); }
    else if (!RPG.k24LiveParty(st, b).length) { b.over = 'lose'; ev.push({ t: 'lose' }); }
  }

  // The acting order this round: [{ kind: 'hero'|'unite'|'foe', who, spd, act }]
  RPG.k24Order = function (D, st, b, orders) {
    var out = [], taken = {};
    (orders || []).forEach(function (o) {
      if (!o || !o.act || o.act.type !== 'unite' || taken[o.hero]) return;
      var U = D.unites[o.act.unite];
      if (!U || !RPG.k24UniteState(D, st, b, o.act.unite, o.hero).ok) return;
      if (U.heroes.some(function (x) { return taken[x]; })) return;
      U.heroes.forEach(function (x) { taken[x] = o.act.unite; });
      var spd = Math.min.apply(null, U.heroes.map(function (x) { return RPG.k24HeroStats(D, st, x).spd; }));
      out.push({ kind: 'unite', who: o.hero, spd: spd, act: o.act, first: false, ix: out.length });
    });
    RPG.k24LiveParty(st, b).forEach(function (h) {
      if (taken[h]) return;
      var o = (orders || []).filter(function (x) { return x && x.hero === h && x.act && x.act.type !== 'unite'; })[0];
      var S = RPG.k24HeroStats(D, st, h), first = RPG.k24StatusMods(D, b.hs[h].st).first || S.effects.some(function (x) { return x.effect.first; });
      out.push({ kind: 'hero', who: h, spd: S.spd, act: o ? o.act : { type: 'defend' }, first: first, ix: out.length });
    });
    b.foes.forEach(function (f) { if (!f.down) out.push({ kind: 'foe', who: f.uid, spd: (D.foes[f.id] || {}).spd || 1, first: RPG.k24StatusMods(D, f.st).first, ix: 100 + out.length }); });
    out.sort(function (x, y) { return (y.first - x.first) || (y.spd - x.spd) || ((x.kind === 'foe') - (y.kind === 'foe')) || (x.ix - y.ix); });
    return out;
  };

  // k24PlayRound(D, st, b, orders) -> ev.  orders: [{ hero, act: { type: attack|rune|item|defend|shift|run|unite,
  //   rune, spellLv, item, unite, target, withHero } }]. A hero with no order defends.
  RPG.k24PlayRound = function (D, st, b, orders) {
    var ev = [];
    if (b.over) return ev;
    var r = RPG.roundRng(st.seed || 'k24', b.no, b.round);
    // queued statuses (Unite downsides) start now
    Object.keys(b.next).forEach(function (h) { if (b.hs[h]) b.next[h].forEach(function (s) { RPG.k24AddStatus(D, b.hs[h].st, s); }); });
    b.next = {}; b.acted = {};
    var order = RPG.k24Order(D, st, b, orders);
    order.forEach(function (o) {
      if (o.kind !== 'hero') return;
      var hs = b.hs[o.who];
      if (hs.st.defendOnly > 0 && o.act.type !== 'defend') o.act = { type: 'defend' };
      hs.guard = o.act.type === 'defend';
    });
    ev.push({ t: 'order', list: order.map(function (o) { return { kind: o.kind, who: o.who }; }) });
    for (var i = 0; i < order.length && !b.over; i++) {
      var o = order[i];
      if (o.kind === 'foe') { var f = RPG.foeByUid(b, o.who); if (f && !f.down) RPG.k24FoeAct(D, st, b, r, f, ev); }
      else if (o.kind === 'unite') {
        var U = D.unites[o.act.unite];
        RPG.k24UniteCast(D, st, b, o.act.unite, o.act.target, ev);
        U.heroes.forEach(function (x) { b.acted[x] = true; });
      } else {
        var h = o.who;
        if (RPG.k24Down(st, b, h)) continue;
        if (!RPG.k24CanAct(D, b.hs[h].st)) { ev.push({ t: 'skip', hero: h }); b.acted[h] = true; continue; }
        heroAct(D, st, b, r, h, o.act, ev);
        b.acted[h] = true;
      }
      checkEnd(st, b, ev);
    }
    if (!b.over) {
      RPG.k24TickStatus(D, st, b, ev);
      checkEnd(st, b, ev);
    }
    // round end: guards drop, cover and cooldowns count down
    Object.keys(b.hs).forEach(function (h) { b.hs[h].guard = false; });
    Object.keys(b.cover).forEach(function (h) { if (--b.cover[h].rounds <= 0) delete b.cover[h]; });
    Object.keys(b.unite.cd).forEach(function (id) { if (b.unite.cd[id] > 0) b.unite.cd[id]--; });
    if (b.fx.frontEmpty > 0) b.fx.frontEmpty--;
    b.picks = {}; b.acted = {};
    b.round++;
    b.log = ev; b.last = ev;
    return ev;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
