// RPG engine part 13b: cheer helpers. A cheer is a hero with `guest: true, cheer: true, join, act: { name, power | heal,
// el?, arm?, target, text }`. It is not in the party: it gets no EXP, has fixed gear, cannot be targeted, and acts
// once at the end of the order strip (its act cuts a Knot like any weak hit). Guests and cheers share one extra slot
// (rules.extraSlot): a guest joining sends the cheer home, and a cheer cannot come while a guest is in. A cheer goes
// home at the next inn rest (RPG.innRest), when another one comes, and sits out a boss fight with `noCheer`.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.isCheer = function (D, id) { var H = D.heroes[id]; return !!(H && H.guest && H.cheer && H.act); };
  // Is the extra slot taken by a guest?
  RPG.guestIn = function (st) { return st.party.some(function (h) { return st.heroes[h] && st.heroes[h].guest; }); };
  // A cheer comes along. Returns true, or false when it is not a cheer or a guest has the slot.
  RPG.cheerJoin = function (D, st, id) {
    if (!RPG.isCheer(D, id) || RPG.guestIn(st)) return false;
    st.cheer = id;
    return true;
  };
  RPG.cheerHome = function (st) { var c = st.cheer || null; st.cheer = null; return c; };
  // The cheer that acts in this fight, or null.
  RPG.cheerNow = function (D, st, b) { return st.cheer && RPG.isCheer(D, st.cheer) && !b.noCheer ? st.cheer : null; };
  // Called by startFight.
  RPG.cheerStart = function (D, st, b) { var B = RPG.bossDef(D, b); if (B && B.noCheer) b.noCheer = true; };
  // The cheer's act at the end of the strip: damage the front foe (never misses), or heal the hero with the least HP.
  RPG.cheerAct = function (D, st, b, ev) {
    var id = RPG.cheerNow(D, st, b);
    if (!id || b.over) return;
    var H = D.heroes[id], A = H.act, lv = H.join || 1;
    if (A.heal) {
      var live = RPG.liveHeroes(st).filter(function (h) { return !RPG.noHeal(D, b, h); }).sort(function (a, c) { return st.heroes[a].hp / RPG.heroStats(D, st, a).hp - st.heroes[c].hp / RPG.heroStats(D, st, c).hp; });
      if (!live.length) return;
      var to = st.heroes[live[0]], mx = RPG.heroStats(D, st, live[0]).hp, h0 = to.hp;
      to.hp = Math.min(mx, h0 + RPG.healAmount(A.heal, lv));
      ev.push({ t: 'cheer', hero: id, name: A.name, target: live[0], heal: to.hp - h0, hp: to.hp });
      return;
    }
    var f = RPG.targets(D, b)[0];
    if (!f) return;
    var F = D.foes[f.id], d = F.untouchable ? 0 : Math.max(1, Math.round(RPG.techDamage(A.power || 0, lv, RPG.elemMult(F.el, A.el)) * RPG.dmgFactor(D, b, f)));
    var ce = { t: 'cheer', hero: id, name: A.name, foe: f.uid, dmg: d };
    ev.push(ce);
    RPG._p.hurtFoe(D, st, b, f, d, ev, id);
    ce.hp = f.hp;
    if (d > 0) RPG.knotHit(D, st, b, id, f, [A.arm, A.el].filter(Boolean), ev);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
