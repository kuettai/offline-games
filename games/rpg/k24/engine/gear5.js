// Pip Knights24 engine (K1): gear slots Head, Body, Shield (some heroes), 1-2 Accessories (15.13), the bag, and a
// hero's full stats (base + growth + weapon level + gear + attached body runes). Pure, no DOM.
// Bag: st.bag = { id: count } for items, armor, accessories, materials and loose runes (one table, ids never clash).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;

  // ---- the bag ----
  RPG.k24BagCount = function (st, id) { return (st.bag && st.bag[id]) || 0; };
  RPG.k24BagAdd = function (st, id, n) { st.bag = st.bag || {}; st.bag[id] = (st.bag[id] || 0) + (n == null ? 1 : n); return st.bag[id]; };
  RPG.k24BagTake = function (st, id, n) {
    n = n == null ? 1 : n;
    if (RPG.k24BagCount(st, id) < n) return false;
    st.bag[id] -= n; if (!st.bag[id]) delete st.bag[id];
    return true;
  };

  // k24GearSlots(D, hero) -> ['head', 'body', 'shield'?, 'acc1', 'acc2'?]  (from D.heroes[hero].shield / .accs)
  RPG.k24GearSlots = function (D, hero) {
    var H = D.heroes[hero] || {}, s = ['head', 'body'];
    if (H.shield) s.push('shield');
    s.push('acc1');
    if ((H.accs || 1) > 1) s.push('acc2');
    return s;
  };
  // Can this hero wear it? who: null (anyone) | heroId | [heroIds]
  function canWear(G, hero) { return !G.who || G.who === hero || (Array.isArray(G.who) && G.who.indexOf(hero) >= 0); }

  // k24Equip(D, st, hero, slot, itemId|null) -> { ok, why }. Takes the piece from the bag, puts the old one back.
  RPG.k24Equip = function (D, st, hero, slot, itemId) {
    var H = st.heroes[hero];
    if (!H) return { ok: false, why: 'not recruited' };
    if (RPG.k24GearSlots(D, hero).indexOf(slot) < 0) return { ok: false, why: slot === 'shield' ? 'no shield for this hero' : 'no such slot' };
    H.gear = H.gear || {};
    if (itemId == null) { if (H.gear[slot]) RPG.k24BagAdd(st, H.gear[slot]); delete H.gear[slot]; return { ok: true, why: '' }; }
    var acc = /^acc/.test(slot), G = acc ? D.accs[itemId] : D.armor[itemId];
    if (!G) return { ok: false, why: acc ? 'not an accessory' : 'not armor' };
    if (!acc && G.slot !== slot) return { ok: false, why: 'goes in ' + G.slot };
    if (!canWear(G, hero)) return { ok: false, why: 'not for this hero' };
    if (!RPG.k24BagTake(st, itemId)) return { ok: false, why: 'not in the bag' };
    if (H.gear[slot]) RPG.k24BagAdd(st, H.gear[slot]);
    H.gear[slot] = itemId;
    return { ok: true, why: '' };
  };

  // k24HeroStats(D, st, hero) -> { hp, atk, def, aim, dodge, will, spd, reach, el, row, weaponAtk, weaponLv, pct, effects }
  //   atk includes the weapon's ATK at its Smithy level (weapons[hero].lv[wlv].atk). weaponAtk is the base weapon
  //   ATK (lv[0]) and weaponLv the Smithy level, so k24Damage can add tune.weaponLvPct per level on top.
  //   effects: the attached runes' effects [{ rune, on, pct, effect }] (weapon and body), read by battle.js.
  RPG.k24HeroStats = function (D, st, hero) {
    var B = D.heroes[hero] || {}, S = st.heroes[hero] || {}, lv = S.lv || 1, g = B.grow || {};
    var s = { hp: B.hp || 1, atk: B.atk || 1, def: B.def || 0, aim: B.aim || 0, dodge: B.dodge || 0, will: B.will || 0, spd: B.spd || 1 };
    ['hp', 'atk', 'def', 'spd', 'aim', 'dodge', 'will'].forEach(function (k) { if (g[k]) s[k] += Math.floor(g[k] * (lv - 1)); });
    var W = D.weapons[hero], wlv = S.wlv || 0;
    s.weaponAtk = 0; s.weaponLv = wlv;
    if (W && W.lv && W.lv.length) {
      var at = W.lv[Math.min(wlv, W.lv.length - 1)];
      s.atk += at.atk || 0;
      s.weaponAtk = W.lv[0].atk || 0;
    }
    s.reach = (W && W.reach) || B.reach || 'S';
    s.el = null; s.pct = 0; s.row = B.row || 'front'; s.effects = [];
    var gear = S.gear || {};
    Object.keys(gear).forEach(function (slot) {
      var id = gear[slot], G = /^acc/.test(slot) ? D.accs[id] : D.armor[id];
      if (!G) return;
      if (G.def) s.def += G.def;
      addMods(s, G.mods);
      if (G.pct) s.pct += G.pct;
    });
    var R = S.runes || {};
    Object.keys(R).forEach(function (slot) {
      var U = D.runes[R[slot]];
      if (!U || U.kind !== 'attach') return;
      s.effects.push({ rune: R[slot], on: U.on, pct: U.pct, effect: U.effect || {} });
      if (U.effect && U.effect.mods) addMods(s, U.effect.mods);
      if (U.effect && U.effect.el && U.on === 'weapon') s.el = U.effect.el;
    });
    return s;
  };
  // mods: { stat: n } flat adds (gear mods are flat in k24 data).
  function addMods(s, mods) {
    Object.keys(mods || {}).forEach(function (k) { if (typeof mods[k] === 'number' && s[k] != null) s[k] += mods[k]; });
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
