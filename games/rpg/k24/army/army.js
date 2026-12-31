// Pip Knights24 army (K2): army battle rules, pure, no DOM, no dice (DESIGN 7, owner 15.5, 15.16, 15.20;
// battles-v2/REPORT.md engine plan). The foe rules live in army-ai.js. Every number comes from army data
// (roles.js, powers.js, battles-*.js), so a new battle or power is data only.
// State (plain JSON, st.army = A): { battle, turn, turns, over, goal, squads: [{ id, side, members, lead, kind, troops,
//   max, col, row, f: { def, move, atk, spark, mend, path, sap }, feats, powers, done, moved, out, wall, shred, guard, cmd,
//   banner, rule, name }], used: { powerId: true }, bonus: { smithy, runehall }, hurt: [seatId], noPowers }.
// Prep (st.armyPrep[battleId]): [{ members: [seatId x1-3] }], first seat leads. Every action returns an event list:
//   { kind: 'move'|'melee'|'shot'|'rune'|'power'|'mend'|'arrive'|'freed', by, to, from, hits: [{ id, name, from, to, mult }],
//     back: { from, to }, heal, wall, shred, broke: [ids] }.
// The preview and the plan run the same code on a copy, so the numbers shown are the numbers you get.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function AD(D) { return D.army; }
  function R(D) { return D.army.tune.rules; }
  function bat(D, A) { return D.army.battles[A.battle]; }
  function kind(D, k) { return D.army.kinds[k] || { name: k, move: 0, range: [0, 0] }; }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function lvOf(D, st, id, B) { var h = st && st.heroes && st.heroes[id]; return h && h.lv ? h.lv : (B && B.lv) || 1; }
  function seatTroops(D, st, id, B) { var r = AD(D).roles[id]; return r ? r.troops + Math.floor(lvOf(D, st, id, B) / 4) : 0; }
  RPG.k24ArmySeatTroops = function (D, st, id, battleId) { return seatTroops(D, st, id, battleId ? D.army.battles[battleId] : null); };

  // ---------- squads from seats ----------
  // members: [seatId x1-3]. The first seat leads and sets the kind; a support seat (Supply, Scout, Works, Bell) cannot lead.
  RPG.k24ArmySquadInfo = function (D, st, members, battleId) {
    var B = battleId ? AD(D).battles[battleId] : null, roles = AD(D).roles, max = R(D).maxSeats;
    var ids = (members || []).filter(function (id, i, a) { return roles[id] && a.indexOf(id) === i; }).slice(0, max);
    var info = { members: ids, kind: null, troops: 0, sum: [], features: [], powers: [], ok: false, why: '',
      def: 0, move: 0, atk: 0, spark: 0, mend: 0, path: 0, sap: 0 };
    if (!ids.length) { info.why = 'empty'; return info; }
    info.kind = roles[ids[0]].role;
    info.ok = !kind(D, info.kind).support;
    if (!info.ok) info.why = kind(D, info.kind).name + ' cannot lead';
    var seen = {};
    ids.forEach(function (id, i) {
      var t = seatTroops(D, st, id, B), part = i === 0 ? t : Math.floor(t / 2);
      info.troops += part; info.sum.push(part);
      if (!i) return;
      var F = AD(D).feats[roles[id].role]; if (!F) return;
      ['def', 'move', 'atk', 'spark', 'mend', 'path', 'sap'].forEach(function (k) { info[k] += F[k] || 0; });
      if (seen[F.id]) { seen[F.id].n++; return; }
      seen[F.id] = { id: F.id, name: F.name, text: F.text, n: 1 }; info.features.push(seen[F.id]);
    });
    info.features.forEach(function (F) { if (F.n > 1) F.text = F.text.replace(/\+(\d+)/g, function (m, d) { return '+' + d * F.n; }); });
    var P = AD(D).powers;
    Object.keys(P).forEach(function (p) { if (ids.indexOf(P[p].pair[0]) >= 0 && ids.indexOf(P[p].pair[1]) >= 0) info.powers.push(p); });
    return info;
  };

  // Powers the prep is one seat away from: [{ squad, power, need, needIn }] (needIn = the squad index holding that seat, or -1).
  RPG.k24ArmyNearPowers = function (D, st, prep) {
    var out = [], P = AD(D).powers, max = R(D).maxSeats;
    prep = prepList(prep);
    function where(id) { for (var i = 0; i < prep.length; i++) if (prep[i].members.indexOf(id) >= 0) return i; return -1; }
    prep.forEach(function (sq, i) {
      var ids = sq.members;
      Object.keys(P).forEach(function (p) {
        var a = ids.indexOf(P[p].pair[0]) >= 0, b = ids.indexOf(P[p].pair[1]) >= 0;
        if (a === b || ids.length >= max) return;
        var need = a ? P[p].pair[1] : P[p].pair[0];
        if (st && st.seats && !st.seats[need]) return;   // only hint seats you have
        out.push({ squad: i, power: p, need: need, needIn: where(need) });
      });
    });
    return out;
  };
  function prepList(prep) {
    if (!prep) return [];
    if (prep.squads) prep = prep.squads;
    return prep.map(function (s) { return { members: (Array.isArray(s) ? s : s.members || []).slice() }; });
  }
  // The prep a battle opens with: st.armyPrep[battleId] if set, else the battle's own suggestion, trimmed to seats you have.
  RPG.k24ArmyDefaultPrep = function (D, st, battleId) {
    var B = AD(D).battles[battleId], saved = st && st.armyPrep && st.armyPrep[battleId];
    var p = prepList(saved || B.prep || []);
    if (st && st.seats) p.forEach(function (s) { s.members = s.members.filter(function (id) { return st.seats[id]; }); });
    return p;
  };

  // ---------- start ----------
  function bonus(D, st) {
    var r = st && st.rooms, T = R(D);
    return { smithy: !r || r.smithy ? T.smithy : 0, runehall: !r || r.runehall ? T.runehall : 0 };
  }
  function foeSquad(D, F) {
    var s = copy(F);
    s.side = 1; s.max = s.troops; s.members = []; s.feats = []; s.powers = []; s.out = false; s.done = false; s.moved = false;
    s.f = { def: (F.cmd ? R(D).cmdDef : 0) + (F.def || 0), move: F.move || 0, atk: F.atk || 0, spark: 0, mend: 0, path: 0, sap: 0 };
    return s;
  }
  // prep: [{ members }]; o: { noPowers, turns, seats24 } (seats24: the Round Oak's light, Gallowcrag Field).
  RPG.k24ArmyStart = function (D, st, battleId, prep, o) {
    st = st || {}; o = o || {};
    var B = AD(D).battles[battleId]; if (!B) throw new Error('k24 army: no battle ' + battleId);
    prep = prepList(prep && prep.length ? prep : RPG.k24ArmyDefaultPrep(D, st, battleId));
    var A = { battle: battleId, turn: 1, turns: o.turns || B.turns, over: null, goal: B.goal, squads: [], used: {}, hurt: [],
      bonus: bonus(D, st), noPowers: !!o.noPowers, reserves: [], seats24: o.seats24 != null ? !!o.seats24 : !!(st.seats && Object.keys(st.seats).length >= 24) };
    var n = 0, field = B.squads || 4;
    prep.forEach(function (p) {
      var I = RPG.k24ArmySquadInfo(D, st, p.members, battleId); if (!I.ok) return;
      var lead = I.members[0], K = kind(D, I.kind);
      var s = { id: 'u' + (n + 1), side: 0, name: lead, lead: lead, members: I.members, kind: I.kind, troops: I.troops, max: I.troops,
        col: -1, row: -1, f: { def: I.def, move: I.move, atk: I.atk, spark: I.spark, mend: I.mend, path: I.path, sap: I.sap },
        feats: I.features.map(function (F) { return F.id; }), powers: A.noPowers ? [] : I.powers.slice(), done: false, moved: false, out: false };
      s.kindName = K.name;
      if (n < field && B.start[n]) { s.col = B.start[n][0]; s.row = B.start[n][1]; A.squads.push(s); }
      else if (B.reserve && A.reserves.length < (B.reserve.max || 0)) { s.out = true; s.reserve = true; A.squads.push(s); A.reserves.push(s.id); }
      n++;
    });
    if (B.cart) { var c = foeSquad(D, B.cart); c.side = 0; c.cart = true; c.max = c.troops; A.squads.push(c); }
    B.foes.forEach(function (F) { A.squads.push(foeSquad(D, F)); });
    st.army = A;
    return A;
  };

  // ---------- board ----------
  function ground(D, A, c, r) { var m = bat(D, A).map; return m[r] && m[r][c] != null ? m[r][c] : '~'; }
  function G(D, A, c, r) { return R(D).ground[ground(D, A, c, r)] || R(D).ground['.']; }
  RPG.k24ArmyGround = function (D, A, c, r) { return { ch: ground(D, A, c, r), at: G(D, A, c, r) }; };
  function get(A, id) { if (id && typeof id === 'object') id = id.id; for (var i = 0; i < A.squads.length; i++) if (A.squads[i].id === id) return A.squads[i]; return null; }
  function at(A, c, r) { for (var i = 0; i < A.squads.length; i++) { var s = A.squads[i]; if (!s.out && s.col === c && s.row === r) return s; } return null; }
  function dist(a, b) { return Math.abs(a.col - b.col) + Math.abs(a.row - b.row); }
  function cost(D, A, s, c, r) { var g = G(D, A, c, r); if (g.cost >= 99) return 99; return g.path && s.f.path ? 1 : g.cost; }
  function moveOf(D, s) { return kind(D, s.kind).move + s.f.move; }
  function rangeOf(D, A, s, pos) {
    var K = kind(D, s.kind), r = (K.range || [0, 0]).slice();
    pos = pos || s;
    if (K.hillRange && ground(D, A, pos.col, pos.row) === 'h') r[1] += K.hillRange;
    return r;
  }
  function defOf(D, A, s, pos) { pos = pos || s; return Math.max(R(D).minDef, R(D).def + G(D, A, pos.col, pos.row).def + s.f.def - (s.shred || 0)); }
  RPG.k24ArmyHelpers = { get: get, at: at, dist: dist, moveOf: moveOf, rangeOf: rangeOf, defOf: defOf, ground: ground, kind: kind, copy: copy };

  // Squares a squad can move to this turn: [{ col, row }]. Foes block; friends can be passed but not stood on.
  RPG.k24ArmyReach = function (D, A, sq) {
    var s = get(A, sq); if (!s || s.out || s.moved || s.done) return [];
    return reachFrom(D, A, s);
  };
  function reachFrom(D, A, s) {
    var B = bat(D, A), best = {}, out = [], q = [{ col: s.col, row: s.row, c: 0 }], mv = moveOf(D, s);
    best[s.col + ',' + s.row] = 0;
    while (q.length) {
      q.sort(function (a, b) { return a.c - b.c; }); var n = q.shift();
      DIRS.forEach(function (v) {
        var c = n.col + v[0], r = n.row + v[1]; if (c < 0 || r < 0 || c >= B.cols || r >= B.rows) return;
        var k = c + ',' + r, nc = n.c + cost(D, A, s, c, r), o = at(A, c, r);
        if (nc > mv || (o && o.side !== s.side) || (best[k] != null && best[k] <= nc)) return;
        best[k] = nc; q.push({ col: c, row: r, c: nc });
      });
    }
    Object.keys(best).forEach(function (k) { var p = k.split(',').map(Number); if (best[k] > 0 && !at(A, p[0], p[1])) out.push({ col: p[0], row: p[1] }); });
    return out;
  }
  function inRange(D, A, s, pos, t, rng) { var d = dist(pos, t), r = rng || rangeOf(D, A, s, pos); return d >= r[0] && d <= r[1] && r[1] > 0; }
  function targetsFrom(D, A, s, pos) {
    if (s.cart || kind(D, s.kind).range[1] === 0) return [];
    return A.squads.filter(function (t) { return !t.out && t.side !== s.side && inRange(D, A, s, pos || s, t); });
  }
  // Foes this squad can hit from where it stands: [squadId].
  RPG.k24ArmyTargets = function (D, A, sq, pos) {
    var s = get(A, sq); if (!s || s.out || s.done) return [];
    return targetsFrom(D, A, s, pos).map(function (t) { return t.id; });
  };

  // ---------- damage: (troops + attack) x kind bonus / def, rounded, + rune spark. No dice. ----------
  // A guard (Banner Guard, Iron Ring) has no weak side: nothing gets x1.5 or x2 on it.
  function mult(D, a, d) {
    if (d.guard) return 1;
    var K = kind(D, a.kind);
    if (K.x2 && K.x2 === d.kind) return 2;
    return K.beats && K.beats === d.kind ? 1.5 : 1;
  }
  function atkOf(D, A, a, troops) {
    var t = troops == null ? a.troops : troops;
    return t + a.f.atk + (a.side === 0 && (a.kind === 'foot' || a.kind === 'horse') ? A.bonus.smithy : 0);
  }
  function half(d, n) { return d.wall ? Math.ceil(n / 2) : n; }
  function dmgOf(D, A, a, d, troops, m) {
    var mm = m == null ? mult(D, a, d) : m;
    if (d.kind === 'gate' && a.f.sap) mm *= R(D).gateSap;
    var v = Math.round(atkOf(D, A, a, troops) * mm / defOf(D, A, d)) + a.f.spark + (a.side === 0 && a.kind === 'rune' ? A.bonus.runehall : 0);
    return Math.max(1, Math.min(d.troops, half(d, v)));
  }
  function steps(D, A, a, d, m) {
    var mm = m == null ? mult(D, a, d) : m, out = [['troops', a.troops]];
    if (a.f.atk) out.push(['attack', a.f.atk]);
    if (a.side === 0 && (a.kind === 'foot' || a.kind === 'horse') && A.bonus.smithy) out.push(['smithy', A.bonus.smithy]);
    if (mm !== 1) out.push(['x', mm]);
    if (d.kind === 'gate' && a.f.sap) out.push(['sappers x', R(D).gateSap]);
    out.push(['/ def', defOf(D, A, d)]);
    if (a.f.spark) out.push(['spark', a.f.spark]);
    if (a.side === 0 && a.kind === 'rune' && A.bonus.runehall) out.push(['rune hall', A.bonus.runehall]);
    if (d.wall) out.push(['iron wall', 0.5]);
    return out;
  }
  function hitList(D, A, a, t, area) {
    if (!(area || kind(D, a.kind).area)) return [t];
    return A.squads.filter(function (x) { return !x.out && x.side !== a.side && dist(x, t) <= 1 && !(area && kind(D, x.kind).noPower); });
  }
  function canHitBack(D, a, t, left) { var r = kind(D, t.kind).range; return left > 0 && !t.cart && dist(a, t) === 1 && r[0] === 1; }
  function hit(x, v, m) { v = Math.max(1, Math.min(x.troops, half(x, v))); return { id: x.id, name: x.name, from: x.troops, to: x.troops - v, mult: m || 1 }; }

  // Exact preview of an attack (power null) or a power: { dmg, back, steps, hits, ret, heal, wall, shred, power }.
  // dmg = damage to the target; back = damage the attacker takes back (0 = none); ret = { from, to } or null.
  RPG.k24ArmyPreview = function (D, A, sq, tgt, power) {
    var a = get(A, sq), t = tgt ? get(A, tgt) : null;
    var res = { dmg: 0, back: 0, steps: [], hits: [], ret: null, heal: [], wall: [], shred: 0, power: power || null };
    if (!a) return res;
    if (power) powerPreview(D, A, a, t, power, res);
    else if (t) {
      hitList(D, A, a, t).forEach(function (x) { var d = dmgOf(D, A, a, x); res.hits.push({ id: x.id, name: x.name, from: x.troops, to: x.troops - d, mult: mult(D, a, x) }); });
      res.steps = steps(D, A, a, t);
      var left = t.troops - dmgOf(D, A, a, t);
      if (canHitBack(D, a, t, left)) { var b = Math.min(a.troops, dmgOf(D, A, t, a, left)); res.ret = { from: a.troops, to: a.troops - b }; }
    }
    var th = t && res.hits.filter(function (h) { return h.id === t.id; })[0];
    res.dmg = th ? th.from - th.to : 0;
    res.back = res.ret ? res.ret.from - res.ret.to : 0;
    return res;
  };
  function powerPreview(D, A, a, t, pid, res) {
    var P = AD(D).powers[pid]; if (!P) return;
    var e = P.effect;
    if (e.type === 'area') { if (!t) return; hitList(D, A, a, t, true).forEach(function (x) { res.hits.push(hit(x, e.flat)); }); res.shred = e.shred || 0; res.steps = [['flat', e.flat], ['no def', 0]]; }
    else if (e.type === 'mult') {
      if (!t) return; var d = dmgOf(D, A, a, t, null, e.mult);
      res.hits.push({ id: t.id, name: t.name, from: t.troops, to: t.troops - d, mult: e.mult }); res.steps = steps(D, A, a, t, e.mult);
      if (!e.noBack) { var l = t.troops - d; if (canHitBack(D, a, t, l)) { var b = Math.min(a.troops, dmgOf(D, A, t, a, l)); res.ret = { from: a.troops, to: a.troops - b }; } }
    } else if (e.type === 'shred') {
      if (!t) return; var p = RPG.k24ArmyPreview(D, A, a.id, t.id); res.hits = p.hits; res.ret = p.ret; res.steps = p.steps; res.shred = e.shred;
    } else if (e.type === 'heal') {
      A.squads.forEach(function (x) { if (!x.out && x.side === a.side && dist(x, a) <= e.radius && x.troops < x.max) res.heal.push({ id: x.id, name: x.name, from: x.troops, to: Math.min(x.max, x.troops + e.heal) }); });
    } else if (e.type === 'half') {
      A.squads.forEach(function (x) { if (!x.out && x.side === a.side && dist(x, a) <= e.radius) res.wall.push({ id: x.id, name: x.name }); });
    }
  }
  RPG.k24ArmyCanCast = function (D, A, sq, pid) {
    var a = get(A, sq);
    return !!(a && !A.noPowers && !A.over && a.side === 0 && !a.out && !a.done && a.powers.indexOf(pid) >= 0 && !A.used[pid]);
  };
  // Foes a power can aim at from where the squad stands: [squadId] (self powers: []).
  RPG.k24ArmyPowerTargets = function (D, A, sq, pid, pos) {
    var a = get(A, sq), P = AD(D).powers[pid]; if (!a || !P || P.aim !== 'foe') return [];
    return A.squads.filter(function (t) { return !t.out && t.side !== a.side && !kind(D, t.kind).noPower && inRange(D, A, a, pos || a, t, P.range); }).map(function (t) { return t.id; });
  };

  // ---------- actions ----------
  function applyHits(D, A, a, p, ev, e) {
    p.hits.forEach(function (h) { var x = get(A, h.id); x.troops = h.to; if (x.troops <= 0) { x.troops = 0; broke(A, x, e, a); } });
    if (p.ret) { a.troops = p.ret.to; if (a.troops <= 0) { a.troops = 0; broke(A, a, e, null); } }
    ev.push(e); RPG.k24ArmyCheck(D, A);
  }
  // Kin (cast/BONDS.md): a foe with `kin: seatId` broken by a squad that holds that seat is freed, not beaten.
  function broke(A, x, e, by) {
    x.out = true; e.broke = (e.broke || []).concat(x.id);
    if (x.kin && by && by.members && by.members.indexOf(x.kin) >= 0) { x.freed = true; e.freed = (e.freed || []).concat(x.id); }
    if (x.side === 0 && x.members) x.members.forEach(function (m) { if (A.hurt.indexOf(m) < 0) A.hurt.push(m); });
  }
  RPG.k24ArmyMove = function (D, A, sq, col, row) {
    var s = get(A, sq), ev = [];
    if (!s || A.over || s.side !== 0 && !A._foe) return ev;
    if (!A._foe && !RPG.k24ArmyReach(D, A, s.id).some(function (q) { return q.col === col && q.row === row; })) return ev;
    ev.push({ kind: 'move', by: s.id, from: [s.col, s.row], to: [col, row] });
    s.col = col; s.row = row; s.moved = true;
    RPG.k24ArmyCheck(D, A);
    return ev;
  };
  RPG.k24ArmyAttack = function (D, A, sq, tgt) {
    var a = get(A, sq), t = get(A, tgt), ev = [];
    if (!a || !t || A.over || a.out || a.done || t.out || targetsFrom(D, A, a).indexOf(t) < 0) return ev;
    var p = RPG.k24ArmyPreview(D, A, a.id, t.id);
    var e = { kind: kind(D, a.kind).area ? 'rune' : kind(D, a.kind).range[0] > 1 ? 'shot' : 'melee', by: a.id, to: t.id, hits: p.hits, back: p.ret };
    a.done = true; a.moved = true;
    applyHits(D, A, a, p, ev, e);
    return ev;
  };
  RPG.k24ArmyCast = function (D, A, sq, power, tgt) {
    var a = get(A, sq), t = tgt ? get(A, tgt) : null, P = AD(D).powers[power], ev = [];
    if (!P || !RPG.k24ArmyCanCast(D, A, sq, power)) return ev;
    if (P.aim === 'foe' && (!t || RPG.k24ArmyPowerTargets(D, A, a.id, power).indexOf(t.id) < 0)) return ev;
    var p = RPG.k24ArmyPreview(D, A, a.id, t ? t.id : null, power);
    var e = { kind: 'power', power: power, by: a.id, to: t ? t.id : null, hits: p.hits, back: p.ret, heal: p.heal, wall: p.wall, shred: p.shred };
    A.used[power] = true; a.done = true; a.moved = true;
    if (p.shred) p.hits.forEach(function (h) { var x = get(A, h.id); x.shred = (x.shred || 0) + p.shred; });
    p.heal.forEach(function (h) { get(A, h.id).troops = h.to; });
    p.wall.forEach(function (w) { get(A, w.id).wall = true; });
    applyHits(D, A, a, p, ev, e);
    return ev;
  };
  RPG.k24ArmyWait = function (D, A, sq) { var s = get(A, sq); if (s && s.side === 0) { s.done = true; s.moved = true; } return []; };

  // Win / lose by the battle's goal. banner: every banner squad broken. hold: last out the turns, no foe on a keep square.
  // escort: the cart reaches column `to`. Any goal: every squad of ours broken = lose; out of turns = lose (hold: win).
  RPG.k24ArmyCheck = function (D, A) {
    if (A.over) return A.over;
    var B = bat(D, A), ours = A.squads.filter(function (s) { return s.side === 0 && !s.out && !s.cart; });
    var banners = A.squads.filter(function (s) { return s.banner; });
    if (A.goal === 'banner' && banners.length && banners.every(function (s) { return s.out; })) A.over = 'win';
    else if (A.goal === 'escort') {
      var c = A.squads.filter(function (s) { return s.cart; })[0];
      if (!c || c.out) A.over = 'lose';
      else if (c.col >= B.cart.to) A.over = 'win';
    } else if (A.goal === 'hold' && A.squads.some(function (s) { return s.side === 1 && !s.out && ground(D, A, s.col, s.row) === 'k'; })) A.over = 'lose';
    if (!A.over && !ours.length && !A.reserves.some(function (id) { var r = get(A, id); return r.reserve; })) A.over = 'lose';
    return A.over;
  };

  // The foe's turn (army-ai.js picks each move), then the new turn: mends, reserves, the Round Oak's light.
  RPG.k24ArmyFoePhase = function (D, A) {
    var ev = [];
    if (A.over) return ev;
    A._foe = true;
    A.squads.filter(function (s) { return s.side === 1; }).forEach(function (f) { if (!A.over && !f.out) RPG.k24ArmyFoeAct(D, A, f, ev); });
    if (!A.over) {
      // the cart rolls on by itself (escort)
      A.squads.forEach(function (s) { if (s.cart && !s.out && !A.over) RPG.k24ArmyCartRoll(D, A, s, ev); });
    }
    A._foe = false; delete A._foe;
    if (!A.over) newTurn(D, A, ev);
    return ev;
  };
  function newTurn(D, A, ev) {
    var B = bat(D, A);
    A.turn++;
    A.squads.forEach(function (s) {
      s.done = false; s.moved = false;
      if (s.side === 0) {
        s.wall = false;
        if (!s.out && s.f.mend && s.troops < s.max) { var to = Math.min(s.max, s.troops + s.f.mend); ev.push({ kind: 'mend', by: s.id, from: s.troops, to: to }); s.troops = to; }
      }
    });
    if (B.reserve && A.turn === B.reserve.turn) A.reserves.forEach(function (id, i) {
      var s = get(A, id), spot = (B.reserve.at || []).filter(function (p) { return !at(A, p[0], p[1]); })[0];
      if (!s || !s.reserve || !spot) return;
      s.out = false; s.reserve = false; s.col = spot[0]; s.row = spot[1];
      ev.push({ kind: 'arrive', by: s.id, to: [s.col, s.row] });
    });
    if (B.light && A.seats24 && A.turn === B.light.turn) A.squads.forEach(function (s) {
      if (s.side === 1 && s.bound && !s.out) { s.out = true; s.freed = true; ev.push({ kind: 'freed', by: s.id }); }
    });
    if (A.turn > A.turns) A.over = A.goal === 'hold' ? 'win' : 'lose';
    RPG.k24ArmyCheck(D, A);
  }
  // The plan arrows: what the foe does if you end the turn now (a dry run on a copy).
  RPG.k24ArmyPlan = function (D, A) { return RPG.k24ArmyFoePhase(D, copy(A)); };
  RPG.k24ArmyTotal = function (A, side) { return A.squads.reduce(function (n, s) { return n + (s.side === side && !s.out && !s.cart ? s.troops : 0); }, 0); };
  RPG.k24ArmyWeak = function (D, s) {
    if (s.guard) return { none: true, text: 'Weak to: none (' + (s.title || 'Banner Guard') + ')' };
    var K = D.army.kinds, by = Object.keys(K).filter(function (k) { return K[k].beats === s.kind; }).map(function (k) { return K[k].name; });
    var two = Object.keys(K).filter(function (k) { return K[k].x2 === s.kind; }).map(function (k) { return K[k].name + ' x2'; });
    var t = by.length ? by.join(', ') + ' (x1.5)' : '';
    if (two.length) t = (t ? t + ', ' : '') + two.join(', ');
    return { none: !t, text: 'Weak to: ' + (t || 'none') };
  };

  // After the battle: write the result into the save. Win pays gold (more with Rosamund seated) and lights the battle's
  // banner (flag 'army_<battleId>'). Broken squads' leaders are hurt, never lost (st.armyHurt). A loss pays nothing
  // and changes nothing else: Retry or Back to prep (15.5). Kin foes freed in the battle set flag 'freed_<who>'.
  // Returns { result, gold, hurt, flag, freed, hint }.
  RPG.k24ArmyEnd = function (D, st) {
    var A = st.army; if (!A) return { result: null, gold: 0, hurt: [] };
    var B = AD(D).battles[A.battle], T = R(D), out = { result: A.over, gold: 0, hurt: A.hurt.slice(), flag: null };
    st.armyHurt = {}; A.hurt.forEach(function (id) { st.armyHurt[id] = true; });
    if (A.over === 'win') {
      var g = (B.gold || 0) * T.gold.win;
      if (st.seats && st.seats.rosamund) g += Math.round((B.gold || 0) * T.gold.rosamund);
      out.gold = g; st.gold = (st.gold || 0) + g;
      st.flags = st.flags || {}; out.flag = 'army_' + A.battle; st.flags[out.flag] = true;
      if (B.flag) st.flags[B.flag] = true;
    }
    out.freed = A.squads.filter(function (s) { return s.freed && s.who; }).map(function (s) { return s.who; });
    if (out.freed.length) { st.flags = st.flags || {}; out.freed.forEach(function (w) { st.flags['freed_' + w] = true; }); }
    st.armyLost = st.armyLost || {};
    if (A.over === 'lose') st.armyLost[A.battle] = (st.armyLost[A.battle] || 0) + 1;
    out.hint = A.over === 'lose' && st.armyLost[A.battle] >= T.hintAfter ? (B.hints || [])[Math.min((B.hints || []).length - 1, st.armyLost[A.battle] - T.hintAfter)] || null : null;
    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
