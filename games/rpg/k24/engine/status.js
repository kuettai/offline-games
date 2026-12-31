// Pip Knights24 engine (K1): fight statuses on heroes (b.hs[h].st) and foes (f.st). Fixed rules, no luck in what a
// status does (5.4). A status from a spell or a Unite always lands unless the target is immune (foe el[status] = 0,
// or an attached rune with effect.immune). Starter numbers below are this engine's own (KI may move them to tune.js);
// K5 can override any of them in D.status[id] = { rounds, dot, skip, hitCut, taken, atkPct, defPct, first }.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;

  // dot: % of max HP lost at round end; skip: cannot act; hitCut: -hit %; taken: damage taken x; atkPct / defPct: +%
  var BASE = {
    burn: { rounds: 3, dot: 8 }, poison: { rounds: 3, dot: 6 },
    bind: { rounds: 1, skip: true }, daze: { rounds: 1, skip: true }, skip: { rounds: 1, skip: true },
    blind: { rounds: 3, hitCut: 30 },
    guardUp: { rounds: 1, taken: 0.5 }, half: { rounds: 2, taken: 0.5 }, open: { rounds: 1 },   // Open: k24Damage def.open (tune.openTaken)
    atkUp: { rounds: 2, atkPct: 20 }, defDown: { rounds: 3, defPct: -50 }, first: { rounds: 1, first: true },
    defendOnly: { rounds: 1 }
  };
  RPG.k24StatusDef = function (D, id) { var o = Object.assign({}, BASE[id] || { rounds: 1 }); if (D.status && D.status[id]) Object.assign(o, D.status[id]); return o; };

  // Add a status to a status table s (f.st or b.hs[h].st). status: 'burn' | { id, rounds, pct }. Keeps the longer.
  // Returns the id, or null when immune.
  RPG.k24AddStatus = function (D, s, status, immune) {
    var id = typeof status === 'string' ? status : status.id;
    if (immune && immune[id] === 0) return null;
    var def = RPG.k24StatusDef(D, id), n = typeof status === 'object' && status.rounds ? status.rounds : def.rounds;
    s[id] = Math.max(s[id] || 0, n);
    if (typeof status === 'object' && status.pct != null) s[id + 'Pct'] = status.pct;
    return id;
  };
  RPG.k24HasStatus = function (s, id) { return !!(s && s[id] > 0); };
  // Can this unit act now? (Bound, Dazed, or told to skip: no)
  RPG.k24CanAct = function (D, s) {
    return !Object.keys(s || {}).some(function (k) { return s[k] > 0 && !/Pct$/.test(k) && RPG.k24StatusDef(D, k).skip; });
  };
  // Multipliers a status table gives: { taken, atk, def, hitCut, first }
  RPG.k24StatusMods = function (D, s) {
    var m = { taken: 1, atk: 1, def: 1, hitCut: 0, first: false };
    Object.keys(s || {}).forEach(function (k) {
      if (!(s[k] > 0) || /Pct$/.test(k)) return;
      var d = RPG.k24StatusDef(D, k), pct = s[k + 'Pct'];
      if (d.taken) m.taken *= d.taken;
      if (d.atkPct) m.atk *= 1 + (pct != null ? pct : d.atkPct) / 100;
      if (d.defPct) m.def *= 1 + (pct != null ? pct : d.defPct) / 100;
      if (d.hitCut) m.hitCut += d.hitCut;
      if (d.first) m.first = true;
    });
    return m;
  };
  // Round end: damage over time, then every status counts down by 1. Pushes { t: 'dot', ... } and { t: 'ko' } events.
  RPG.k24TickStatus = function (D, st, b, ev) {
    b.foes.forEach(function (f) {
      if (f.down) return;
      var dot = dotOf(D, f.st, f.max);
      if (dot) { f.hp = Math.max(0, f.hp - dot.n); ev.push({ t: 'dot', foe: f.uid, st: dot.id, dmg: dot.n }); if (!f.hp) { f.down = true; ev.push({ t: 'ko', foe: f.uid, by: dot.id }); } }
      countDown(f.st);
    });
    Object.keys(b.hs).forEach(function (h) {
      var H = st.heroes[h], s = b.hs[h].st;
      if (!H || H.down) return;
      var dot = dotOf(D, s, RPG.k24HeroStats(D, st, h).hp);
      if (dot) { H.hp = Math.max(0, H.hp - dot.n); ev.push({ t: 'dot', hero: h, st: dot.id, dmg: dot.n }); if (!H.hp) { H.down = true; ev.push({ t: 'down', hero: h, by: dot.id }); } }
      countDown(s);
    });
  };
  function dotOf(D, s, max) {
    var n = 0, id = null;
    Object.keys(s || {}).forEach(function (k) { if (s[k] > 0 && !/Pct$/.test(k)) { var d = RPG.k24StatusDef(D, k); if (d.dot) { n += Math.max(1, Math.round(max * d.dot / 100)); id = id || k; } } });
    return n ? { n: n, id: id } : null;
  }
  function countDown(s) { Object.keys(s || {}).forEach(function (k) { if (/Pct$/.test(k)) return; if (s[k] > 0) s[k]--; if (!s[k]) { delete s[k]; delete s[k + 'Pct']; } }); }
  RPG.k24ClearStatus = function (s, keepGood) {
    Object.keys(s || {}).forEach(function (k) { if (/Pct$/.test(k)) return; if (keepGood && /^(guardUp|half|atkUp|first)$/.test(k)) return; delete s[k]; delete s[k + 'Pct']; });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
