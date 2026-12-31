// Pip Knights24 screens (K6): PREVIEW FALLBACK round for the fight screen.
// shortcut: used ONLY when RPG.k24PlayRound returns no events (the contract stub). It resolves the orders with
// RPG.k24Damage + RPG.k24Reach and plain foe turns, writes the same event shapes K1's engine sends (hit, miss,
// spell, heal, ko, down, stepup, shift, win, lose, run), and marks b.preview = true so the screen shows a
// 'Preview round' chip. The real engine (K1, merged) returns events, so this switches itself off. Drop the file once
// every page build carries the real engine.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var Dm = K24UI.fight5Demo = K24UI.fight5Demo || {};

  // Is the preview needed? Only when the engine answered a round with nothing.
  Dm.needed = function (ev) { return !ev || !ev.length; };
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function rows(b) { return b.rows.heroes; }
  function rowOf(b, h) { return rows(b).front.indexOf(h) >= 0 ? 'front' : rows(b).back.indexOf(h) >= 0 ? 'back' : null; }
  function down(st, h) { var H = st.heroes[h]; return !H || H.down || H.hp <= 0; }
  function stats(D, st, h) { return K24UI.heroStats(D, st, h); }
  function hurtHero(st, h, n, ev) { var H = st.heroes[h]; if (down(st, h)) return; H.hp = Math.max(0, H.hp - n); if (!H.hp) { H.down = true; ev.push({ t: 'down', hero: h }); } }
  function hurtFoe(f, n, ev, by) { if (f.down) return; f.hp = Math.max(0, f.hp - n); if (!f.hp) { f.down = true; ev.push({ t: 'ko', foe: f.uid, by: by }); } }
  function stepUps(st, b, ev) {
    var live = b.foes.filter(function (f) { return !f.down; });
    if (live.length && !live.some(function (f) { return f.row === 'front'; })) { live.forEach(function (f) { f.row = 'front'; }); ev.push({ t: 'stepup', side: 'foe', ids: live.map(function (f) { return f.uid; }) }); }
    var R = rows(b), dn = R.front.concat(R.back).filter(function (h) { return down(st, h); }), n = RPG.k24StepUp(R, dn);
    if (n !== R) { b.rows.heroes = n; ev.push({ t: 'stepup', side: 'hero', ids: n.front.filter(function (h) { return dn.indexOf(h) < 0; }) }); }
  }
  function end(st, b, ev) {
    if (b.over) return true;
    stepUps(st, b, ev);
    if (!b.foes.some(function (f) { return !f.down; })) { b.over = 'win'; ev.push({ t: 'win' }); }
    else if (!rows(b).front.concat(rows(b).back).some(function (h) { return !down(st, h); })) { b.over = 'lose'; ev.push({ t: 'lose' }); }
    return !!b.over;
  }
  function spellOf(D, a) { var R = D.runes[a.rune]; return R && R.levels && R.levels[(a.spellLv || 1) - 1]; }

  // One preview round. Same order shape as k24PlayRound.
  Dm.round = function (D, st, b, orders) {
    var ev = [], r = rng(b.round * 977 + (b.no || 1) * 31), guard = {};
    b.preview = true; b.hs = b.hs || {};
    var acts = [];
    (orders || []).forEach(function (o) {
      if (!o || down(st, o.hero)) return;
      if (o.act.type === 'defend' || o.act.type === 'shift') guard[o.hero] = true;
      acts.push({ who: o.hero, spd: stats(D, st, o.hero).spd || 5, act: o.act });
    });
    b.foes.forEach(function (f) { if (!f.down) acts.push({ foe: f, spd: K24UI.foeData(D, f.id).spd || 4 }); });
    acts.sort(function (x, y) { return y.spd - x.spd || (x.foe ? 1 : 0) - (y.foe ? 1 : 0); });
    for (var i = 0; i < acts.length && !b.over; i++) {
      var A = acts[i];
      if (A.foe) foeTurn(D, st, b, A.foe, r, guard, ev); else if (!down(st, A.who)) heroTurn(D, st, b, A.who, A.act, r, ev);
      end(st, b, ev);
    }
    b.round++;
    return ev;
  };
  function liveFoes(b) { return b.foes.filter(function (f) { return !f.down; }); }
  function heroTurn(D, st, b, h, a, r, ev) {
    var S = stats(D, st, h), lv = (st.heroes[h] || {}).lv || 1, live = liveFoes(b), fa = live.some(function (f) { return f.row === 'front'; });
    var t = a.type;
    if (t === 'attack' || t === 'unite') {
      var reach = t === 'unite' ? 'S' : S.reach, from = rowOf(b, h);
      var ok = live.filter(function (f) { return RPG.k24Reach(reach, from, f.row, fa).ok; });
      var f = ok.filter(function (x) { return x.uid === a.target; })[0] || ok[0];
      if (!f) { ev.push({ t: 'noreach', hero: h, why: from === 'back' ? 'front only' : 'no target' }); return; }
      var F = K24UI.foeData(D, f.id);
      if (t === 'attack' && r() < 0.08) { ev.push({ t: 'miss', hero: h, foe: f.uid }); return; }
      var res = t === 'unite' ? RPG.k24Damage({ atk: 0 }, { def: F.def, row: f.row, weak: F.el }, { kind: 'unite', atkSum: S.atk * 2, mult: (D.unites[a.unite] || {}).mult || 1.5 })
        : RPG.k24Damage({ atk: S.atk, lv: lv, reach: S.reach, row: from }, { def: F.def, row: f.row, weak: F.el }, { kind: 'hit', crit: r() < 0.08 });
      if (t === 'unite') { ev.push({ t: 'unite', id: a.unite, heroes: ((D.unites[a.unite] || {}).heroes || [h]).slice(), hits: [{ foe: f.uid, dmg: res.dmg }] }); b.unite.cd[a.unite] = 2; }
      else ev.push({ t: 'hit', hero: h, foe: f.uid, dmg: res.dmg, crit: false, steps: res.steps });
      hurtFoe(f, res.dmg, ev, h);
    } else if (t === 'rune') {
      var sp = spellOf(D, a); if (!sp) { ev.push({ t: 'fizzle', hero: h, rune: a.rune }); return; }
      var R = D.runes[a.rune], e = { t: 'spell', hero: h, rune: a.rune, n: a.spellLv, name: sp.name, hits: [] };
      ev.push(e);
      if (/^foe/.test(sp.target)) {
        var f0 = live.filter(function (x) { return x.uid === a.target; })[0] || live[0];
        var list = sp.target === 'foeAll' ? live : sp.target === 'foeRow' ? live.filter(function (x) { return x.row === (typeof a.target === 'string' ? a.target : f0.row); }) : [f0];
        list.forEach(function (x) { var d = RPG.k24Damage({ lv: lv, el: R.el }, { def: 0, row: x.row, weak: K24UI.foeData(D, x.id).el }, { kind: 'spell', power: sp.power || 10 }).dmg; e.hits.push({ foe: x.uid, dmg: d }); hurtFoe(x, d, ev, h); });
      } else if (sp.heal) {
        var all = rows(b).front.concat(rows(b).back).filter(function (x) { return !down(st, x); });
        var who = sp.target === 'allyAll' ? all : sp.target === 'allyRow' ? all.filter(function (x) { return rowOf(b, x) === (a.target === 'back' || a.target === 'front' ? a.target : rowOf(b, h)); }) : [a.target || h];
        who.forEach(function (x) { heal(D, st, x, sp.heal, ev); });
      }
    } else if (t === 'item') {
      var I = D.items[a.item] || {};
      ev.push({ t: 'item', hero: h, item: a.item, to: a.target || h });
      if (I.heal) heal(D, st, a.target || h, I.heal === 'full' ? 9999 : I.heal, ev);
    } else if (t === 'defend') ev.push({ t: 'defend', hero: h });
    else if (t === 'shift') {
      var Rw = rows(b), from2 = rowOf(b, h), to = from2 === 'front' ? 'back' : 'front', w = a.withHero;
      if (w && Rw[to].indexOf(w) >= 0) { Rw[from2][Rw[from2].indexOf(h)] = w; Rw[to][Rw[to].indexOf(w)] = h; ev.push({ t: 'shift', hero: h, row: to, with: w }); }
      else { Rw[from2].splice(Rw[from2].indexOf(h), 1); Rw[to].push(h); ev.push({ t: 'shift', hero: h, row: to }); }
    } else if (t === 'run') {
      if (b.boss) ev.push({ t: 'norun', hero: h }); else { b.over = 'run'; ev.push({ t: 'run', ok: true }); }
    }
  }
  function heal(D, st, x, n, ev) { var H = st.heroes[x]; if (!H || H.down) return; var max = stats(D, st, x).hp, d = Math.min(n, max - H.hp); H.hp += d; ev.push({ t: 'heal', hero: x, n: d }); }
  function foeTurn(D, st, b, f, r, guard, ev) {
    var F = K24UI.foeData(D, f.id), R = rows(b), frontUp = R.front.some(function (h) { return !down(st, h); });
    var can = R.front.concat(R.back).filter(function (h) { return !down(st, h) && RPG.k24Reach(F.reach || 'S', f.row, rowOf(b, h), frontUp).ok; });
    if (!can.length) { ev.push({ t: 'wait', foe: f.uid }); return; }
    var h = can[Math.floor(r() * can.length)], S = stats(D, st, h), mv = (F.moves && F.moves[0]) || { name: 'Strike', power: 1 };
    if (r() < 0.12) { ev.push({ t: 'miss', foe: f.uid, hero: h, move: mv.name }); return; }
    var res = RPG.k24Damage({ atk: F.atk * (b.boss ? 2 : 1), lv: F.lv, reach: F.reach, row: f.row }, { def: S.def, row: rowOf(b, h), guard: !!guard[h] }, { kind: 'hit', mult: mv.power || 1 });
    ev.push({ t: 'hit', foe: f.uid, hero: h, move: mv.name, dmg: res.dmg, crit: false, steps: res.steps });
    hurtHero(st, h, res.dmg, ev);
  }
  // The rewards a preview win shows (the real engine's k24FinishFight applies them).
  Dm.rewards = function (D, b) {
    var w = { gold: 0, exp: 0, items: [] };
    b.foes.forEach(function (f) { if (!f.down) return; var F = K24UI.foeData(D, f.id); w.gold += F.gold || 0; w.exp += F.exp || 0; (F.drop || []).forEach(function (d) { w.items.push(d); }); });
    return w;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
