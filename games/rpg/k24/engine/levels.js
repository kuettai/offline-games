// Pip Knights24 engine (K1): EXP, levels and a won fight's rewards (k24 heroes use their own stat shape, so the shared
// RPG.addExp / finishFight, which read D.heroes[h].learn and EN, are not used). Pure, no DOM.
// EXP to the next level: round(a * lv^b) with D.exp = { a, b } when set, else tune.js exp (KI). The party shares EXP in full; bench heroes catch up instead (15.3).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  var MAX_LV = RPG.k24Tune.maxLv;   // tune.js (Knights24 runs to 45; the shared RPG.MAX_LV 30 is not used)
  RPG.k24MaxLv = MAX_LV;

  RPG.k24Need = function (D, lv) { var E = D.exp || RPG.k24Tune.exp; return Math.round(E.a * Math.pow(lv, E.b)); };

  // Give n EXP to each hero in st.party. Returns [{ hero, from, to }]. A level-up adds the HP it grows.
  RPG.k24AddExp = function (D, st, n) {
    var notes = [];
    (st.party || []).forEach(function (h) {
      var H = st.heroes[h];
      if (!H || H.guest) return;
      var from = H.lv || 1, hp0 = RPG.k24HeroStats(D, st, h).hp;
      H.exp = (H.exp || 0) + n; H.lv = from;
      while (H.lv < MAX_LV && H.exp >= RPG.k24Need(D, H.lv)) { H.exp -= RPG.k24Need(D, H.lv); H.lv++; }
      if (H.lv > from) { H.hp = (H.hp || 0) + RPG.k24HeroStats(D, st, h).hp - hp0; notes.push({ hero: h, from: from, to: H.lv }); }
    });
    return notes;
  };

  // The fixed rewards of a won fight: gold, EXP, every drop of every foe beaten or freed.
  RPG.k24FightRewards = function (D, b) {
    var out = { gold: 0, exp: 0, items: [] };
    b.foes.forEach(function (f) {
      var F = D.foes[f.id] || {};
      if (!f.down) return;
      out.gold += F.gold || 0; out.exp += F.exp || 0;
      (F.drop || []).forEach(function (d, i) { if (!(f.stolen && i === 0)) out.items.push(d); });
    });
    return out;
  };
  // Apply a won fight: rewards to st, fallen heroes up at 1 HP. Returns { gold, exp, items, ups }.
  RPG.k24FinishFight = function (D, st, b) {
    var w = RPG.k24FightRewards(D, b);
    st.gold = (st.gold || 0) + w.gold;
    w.items.forEach(function (id) { RPG.k24BagAdd(st, id); });
    (st.party || []).forEach(function (h) { var H = st.heroes[h]; if (H.down || H.hp <= 0) { H.down = false; H.hp = 1; } });
    w.ups = RPG.k24AddExp(D, st, w.exp);
    if (RPG.k24CountWin) RPG.k24CountWin(st);   // RPG-RULES 6: won fights recharge used camps
    return w;
  };
  // Full HP, statuses gone (inn, camp). Rune uses are per battle, so nothing else to refill.
  RPG.k24Rest = function (D, st) {
    Object.keys(st.heroes).forEach(function (h) { var H = st.heroes[h]; H.down = false; H.hp = RPG.k24HeroStats(D, st, h).hp; });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
