// Pip Knights24 engine (K1): the Smithy, one fixed weapon per hero grown by level for gold + materials (15.13).
// Gold per level: tune.smithGold[next]; materials: D.weapons[hero].lv[next].mats; max level: tune.smithCap[st.smithTier]
// (better smiths raise the tier), and never past the weapon's own table. Pure, no DOM.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;

  // k24SmithCost(D, st, hero) -> { lv, next, gold, mats: { matId: n }, cap, ok, why }
  //   why: '' | 'not recruited' | 'no weapon' | 'max level' | 'needs a better smith' | 'not enough gold' | 'needs <n> <mat>'
  RPG.k24SmithCost = function (D, st, hero) {
    var T = RPG.k24Tune, H = st.heroes[hero], W = D.weapons[hero];
    var lv = (H && H.wlv) || 0, next = lv + 1, cap = T.smithCap[Math.min(st.smithTier || 0, T.smithCap.length - 1)];
    var out = { lv: lv, next: next, gold: T.smithGold[next] || 0, mats: {}, cap: cap, ok: false, why: '' };
    if (!H) { out.why = 'not recruited'; return out; }
    if (!W || !W.lv) { out.why = 'no weapon'; return out; }
    if (next >= W.lv.length || next >= T.smithGold.length) { out.why = 'max level'; return out; }
    out.mats = Object.assign({}, W.lv[next].mats || {});
    if (next > cap) { out.why = 'needs a better smith'; return out; }
    if ((st.gold || 0) < out.gold) { out.why = 'not enough gold'; return out; }
    var short = Object.keys(out.mats).filter(function (m) { return RPG.k24BagCount(st, m) < out.mats[m]; })[0];
    if (short) { out.why = 'needs ' + (out.mats[short] - RPG.k24BagCount(st, short)) + ' ' + short; return out; }
    out.ok = true;
    return out;
  };

  // k24SmithUp(D, st, hero) -> { ok, why, lv }  (pays gold + materials and raises st.heroes[hero].wlv)
  RPG.k24SmithUp = function (D, st, hero) {
    var c = RPG.k24SmithCost(D, st, hero);
    if (!c.ok) return { ok: false, why: c.why, lv: c.lv };
    st.gold -= c.gold;
    Object.keys(c.mats).forEach(function (m) { RPG.k24BagTake(st, m, c.mats[m]); });
    st.heroes[hero].wlv = c.next;
    return { ok: true, why: '', lv: c.next };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
