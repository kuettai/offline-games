// RPG engine part 8: items, gear and the bag. Three slots a hero (weapon, armor, charm); fixed loot lists
// (chests, drops); buy and sell at a trader. Items stack by id in st.items; gear sits in the bag (30 spaces).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;
  RPG.BAG = 30;
  RPG.SLOTS = ['weapon', 'armor', 'charm'];

  // Add one item or gear. Returns 'item', 'gear' or 'full' (a full bag turns the gear into its sell price).
  RPG.gain = function (D, st, id) {
    if (D.items[id]) { st.items[id] = (st.items[id] || 0) + 1; if (D.items[id].book) st.book[D.items[id].book] = true; return 'item'; }   // a scroll fills the Combo Book
    if (!D.gear[id]) return null;
    if (st.bag.length >= RPG.BAG) { st.gold += RPG.sellPrice(D, id); return 'full'; }
    st.bag.push(id);
    return 'gear';
  };
  // A loot list: { items: [ids], gold }. Gives it all; returns { items, gold }.
  RPG.takeLoot = function (D, st, L) {
    (L.items || []).forEach(function (it) { RPG.gain(D, st, it); });
    st.gold += L.gold || 0;
    return { items: (L.items || []).slice(), gold: L.gold || 0 };
  };
  // Combo damage bonus % from the gear the heroes in a combo wear (gear `combo`).
  RPG.comboGear = function (D, st, heroes) {
    var n = 0;
    heroes.forEach(function (h) { RPG.keys(st.heroes[h].gear).forEach(function (s) { var g = st.heroes[h].gear[s] && D.gear[st.heroes[h].gear[s]]; if (g && g.combo) n += g.combo; }); });
    return n;
  };
  // Does the hero's gear block this status (gear `guard`: a status id or a list)?
  RPG.gearGuard = function (D, st, h, status) {
    var G = st.heroes[h] && st.heroes[h].gear;
    return !!G && RPG.keys(G).some(function (s) { var g = G[s] && D.gear[G[s]]; return !!g && !!g.guard && [].concat(g.guard).indexOf(status) >= 0; });
  };
  // Damage taken from a foe move of element el, from the worn gear's `resist` tables ({ frost: 0.5, snap: 1.25 }).
  // No stacking: the best cut counts, times the worst raise. 1 when the move has no element or no worn gear names
  // it (Ribbon, Knights24: no change).
  RPG.gearResist = function (D, st, h, el) {
    var G = el && st.heroes[h] && st.heroes[h].gear, lo = 1, hi = 1;
    if (!G) return 1;
    RPG.keys(G).forEach(function (s) { var g = G[s] && D.gear[G[s]], v = g && g.resist && g.resist[el]; if (v != null) { lo = Math.min(lo, v); hi = Math.max(hi, v); } });
    return lo * hi;
  };
  // The battle tag when gear changed an element hit: 'Frost -50%'.
  RPG.resistTag = function (el, m) { var p = Math.round((m - 1) * 100); return el.charAt(0).toUpperCase() + el.slice(1) + ' ' + (p > 0 ? '+' : '') + p + '%'; };
  // A resist table as short words: 'Frost hits -50%', 'Snap hits +25%'.
  RPG.resistWords = function (R) { return RPG.keys(R || {}).map(function (el) { return RPG.resistTag(el, R[el]).replace(' ', ' hits '); }); };
  // Every element the hero's gear changes, with the total: { frost: 0.5, snap: 1.25 } (the Gear page line).
  RPG.heroResist = function (D, st, h) {
    var G = st.heroes[h] && st.heroes[h].gear, out = {};
    RPG.keys(G || {}).forEach(function (s) { var g = G[s] && D.gear[G[s]]; RPG.keys((g && g.resist) || {}).forEach(function (el) { out[el] = RPG.gearResist(D, st, h, el); }); });
    return out;
  };
  RPG.canWear = function (D, hero, id) { var g = D.gear[id]; return !!g && (!g.who || g.who.indexOf(hero) >= 0); };
  // Stat change if the hero wore this gear: { hp: +3, atk: -1, ... } (zeros left out).
  RPG.compare = function (D, st, hero, id) {
    var g = D.gear[id], now = RPG.heroStats(D, st, hero), gear = RPG.copy(st.heroes[hero].gear);
    gear[g.slot] = id;
    var then = RPG.heroStats(D, st, hero, gear), out = {};
    RPG.STATS.forEach(function (k) { if (then[k] !== now[k]) out[k] = then[k] - now[k]; });
    return out;
  };
  // Wear the bag item at index i; the old one goes back to the bag. Returns true when done.
  RPG.equip = function (D, st, hero, i) {
    var id = st.bag[i];
    if (!RPG.canWear(D, hero, id) || RPG.isGuest(st, hero)) return false;   // a guest's gear is fixed
    var h = st.heroes[hero], slot = D.gear[id].slot, old = h.gear[slot];
    st.bag.splice(i, 1);
    if (old) st.bag.push(old);
    h.gear[slot] = id;
    RPG.fitHero(D, st, hero);
    return true;
  };
  RPG.unequip = function (D, st, hero, slot) {
    var h = st.heroes[hero];
    if (!h.gear[slot] || st.bag.length >= RPG.BAG || RPG.isGuest(st, hero)) return false;
    st.bag.push(h.gear[slot]); h.gear[slot] = null;
    RPG.fitHero(D, st, hero);
    return true;
  };
  // Before buying: what a gear item would do on each party hero. [{ hero, can, slot, old, same, rows: [{ stat, from, to, d }] }]
  // rows: every stat the new or the worn gear in that slot touches (d 0 = the same). can false: the hero cannot wear it.
  RPG.gearPreview = function (D, st, id) {
    var g = D.gear[id];
    if (!g) return [];
    return st.party.map(function (h) {
      if (!RPG.canWear(D, h, id) || RPG.isGuest(st, h)) return { hero: h, can: false, rows: [] };
      var cur = st.heroes[h].gear[g.slot], old = cur && D.gear[cur], now = RPG.heroStats(D, st, h), gear = RPG.copy(st.heroes[h].gear);
      gear[g.slot] = id;
      var then = RPG.heroStats(D, st, h, gear), rows = [];
      RPG.STATS.forEach(function (k) { if (g[k] || (old && old[k])) rows.push({ stat: k, from: now[k], to: then[k], d: then[k] - now[k] }); });
      return { hero: h, can: true, slot: g.slot, old: cur || null, same: cur === id, rows: rows };
    });
  };
  // What a gear item does besides stats, as short lines for its card: who can wear it, a tech it gives, and such.
  RPG.gearNotes = function (D, id) {
    var g = D.gear[id], out = [], nm = function (t, x) { return (D[t][x] && D[t][x].name) || x; };
    if (!g) return out;
    out.push(g.slot.charAt(0).toUpperCase() + g.slot.slice(1));
    if (g.who) out.push('Only ' + g.who.map(function (h) { return nm('heroes', h); }).join(', '));
    if (g.tech) out.push('Gives the ' + D.techs[g.tech].kind + ' ' + nm('techs', g.tech) + ' while worn');
    if (g.combo) out.push('Combos +' + g.combo + '%');
    if (g.guard) out.push('Blocks ' + [].concat(g.guard).map(function (s) { return nm('status', s); }).join(', '));
    if (g.resist) out = out.concat(RPG.resistWords(g.resist));
    return out;
  };
  // Buy a gear item and put it on a hero at once (the old one goes to the bag). Returns true when both happened.
  RPG.buyEquip = function (D, st, id, h) {
    if (!D.gear[id] || !RPG.canWear(D, h, id) || RPG.isGuest(st, h) || !RPG.buy(D, st, id)) return false;
    return RPG.equip(D, st, h, st.bag.lastIndexOf(id));
  };
  RPG.price = function (D, id) { var x = D.items[id] || D.gear[id]; return x ? x.price || 0 : 0; };
  RPG.sellPrice = function (D, id) { return Math.floor(RPG.price(D, id) / 2); };
  RPG.buy = function (D, st, id) {
    var p = RPG.price(D, id);
    if (st.gold < p || (D.gear[id] && st.bag.length >= RPG.BAG)) return false;
    st.gold -= p; RPG.gain(D, st, id);
    return true;
  };
  // Sell the bag gear at index i, or one of an item id.
  RPG.sell = function (D, st, what) {
    var id;
    if (typeof what === 'number') { id = st.bag[what]; if (!id) return false; st.bag.splice(what, 1); }
    else { id = what; if (!(st.items[id] > 0) || D.items[id].key) return false; st.items[id]--; }
    st.gold += RPG.sellPrice(D, id);
    return true;
  };
  // The scenario switch for the Sell all buttons: rules.enableJunkSellAll, on unless a scenario sets it false.
  RPG.sellAllOn = function (D) { return !(D.rules && D.rules.enableJunkSellAll === false); };
  // Is item id still wanted by a job that is not done ({ items } needs)? Then Sell all and Sell junk leave it alone.
  RPG.jobWants = function (D, st, id) {
    return RPG.keys(D.jobs || {}).some(function (j) {
      var n = D.jobs[j].need.items;
      return !!n && (Array.isArray(n) ? n.indexOf(id) >= 0 : n[id] != null) && (!st.jobs || st.jobs[j] !== 'done');
    });
  };
  // Can the whole stack of id go at once? Not a key item, not a job need.
  RPG.canSellAll = function (D, st, id) { var x = D.items[id]; return !!x && !x.key && st.items[id] > 0 && !RPG.jobWants(D, st, id); };
  // Sell every one of item id. Returns { n, gold } (n 0 = nothing sold).
  RPG.sellAll = function (D, st, id) {
    if (!RPG.canSellAll(D, st, id)) return { n: 0, gold: 0 };
    var n = st.items[id], g = n * RPG.sellPrice(D, id);
    st.items[id] = 0; st.gold += g;
    return { n: n, gold: g };
  };
  // Junk: data `junk: true` (only good for selling), held now. RPG.junkTotal says what Sell junk would give.
  RPG.junkIds = function (D, st) { return RPG.keys(st.items).filter(function (id) { return D.items[id] && D.items[id].junk && RPG.canSellAll(D, st, id); }); };
  RPG.junkTotal = function (D, st) {
    return RPG.junkIds(D, st).reduce(function (t, id) { t.n += st.items[id]; t.gold += st.items[id] * RPG.sellPrice(D, id); return t; }, { n: 0, gold: 0 });
  };
  RPG.sellJunk = function (D, st) {
    return RPG.junkIds(D, st).reduce(function (t, id) { var r = RPG.sellAll(D, st, id); t.n += r.n; t.gold += r.gold; return t; }, { n: 0, gold: 0 });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
