// RPG engine part: the play-test rules (offline-apps-design/new-ideas/RPG-RULES.md) every scenario shares.
// 6. No free full-heal loop: a full-heal spot (route camp, dungeon camp, refill pad) heals once, then recharges
//    after the party wins D.rules.healRecharge fights (default 3) or a new chapter starts. It still saves.
//    Inns cost gold (RPG.innCost: a town's `inn`, else D.rules.innGold x chapter, default 10 x chapter).
// 7. A won fight stop on the route: each later pass has a D.rules.refight % chance (default 30) to start the
//    fight again, rolled from the save seed, the stop and the pass count (no Math.random).
// 2. Items explain themselves: RPG.itemLine(D, id) is a short line built from the item's fields.
// Old saves: st.wins, st.heal and st.map.pass start empty when missing (no save version bump).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;
  function R(D) { return D.rules || {}; }

  // ---- 6: heal spots ----
  RPG.healRecharge = function (D) { return R(D).healRecharge != null ? R(D).healRecharge : 3; };
  // A heal spot's key: 'map:<map>:<place>' or 'dg:<dungeon>:<room>:camp|pad'.
  RPG.healKey = function (st, kind, pid) {
    return kind === 'map' ? 'map:' + st.map.id + ':' + pid : 'dg:' + st.dg.id + ':' + st.dg.room + ':' + kind;
  };
  // Fights still to win before this spot heals again (0 = ready).
  RPG.healWait = function (D, st, key) {
    var at = st.heal && st.heal[key];
    if (at == null) return 0;
    return Math.max(0, RPG.healRecharge(D) - ((st.wins || 0) - at));
  };
  // Use a heal spot: a full rest when it is ready (it then needs a recharge). Returns { healed, wait }.
  RPG.healUse = function (D, st, key) {
    var w = RPG.healWait(D, st, key);
    if (w > 0) return { healed: false, wait: w };
    RPG.rest(D, st);
    st.heal = st.heal || {};
    st.heal[key] = st.wins || 0;
    return { healed: true, wait: RPG.healRecharge(D) };
  };
  RPG.countWin = function (D, st) { st.wins = (st.wins || 0) + 1; };
  // A new chapter: every heal spot is ready again.
  RPG.healReset = function (D, st) { st.heal = {}; };
  RPG.innCost = function (D, st, town) {
    var T = town && D.towns && D.towns[town];
    if (T && T.inn != null && !st.visit) return T.inn;   // a past town on a Skiff visit: this chapter's price
    return (R(D).innGold != null ? R(D).innGold : 10) * (st.ch || 1);
  };
  // Pay for an inn: false when the party is short of gold.
  RPG.innPay = function (D, st, town) {
    var c = RPG.innCost(D, st, town);
    if (st.gold < c) return false;
    st.gold -= c;
    RPG.innRest(D, st);
    return true;
  };

  // A lost fight (fix round 1): never cheaper than an inn. It costs 20% of the gold, at least the inn price, and the
  // crew wakes rested. Short of the inn price, the gold drops 20% and the crew wakes at half HP (fallen heroes too),
  // with EN and skill uses as they were: no free full heal at 0 gold. Returns { paid, rested }.
  RPG.loseWake = function (D, st) {
    var cost = Math.max(Math.floor(st.gold * 0.2), RPG.innCost(D, st));
    if (st.gold >= cost) { st.gold -= cost; RPG.rest(D, st); return { paid: cost, rested: true }; }
    var lost = st.gold - Math.floor(st.gold * 0.8);
    st.gold -= lost;
    st.party.forEach(function (h) {
      var H = st.heroes[h], mx = RPG.heroStats(D, st, h).hp;
      H.down = false; H.hp = Math.max(H.hp, Math.max(1, Math.round(mx / 2)));
    });
    return { paid: lost, rested: false };
  };

  // ---- 7: won fight stops ----
  RPG.refightPct = function (D) { return R(D).refight != null ? R(D).refight : 30; };
  // Passing a won fight stop again: does a fight start? Counts the pass. Seeded, so a reload gives the same roll.
  RPG.refightRoll = function (D, st, pid) {
    var m = st.map;
    m.pass = m.pass || {};
    var n = m.pass[pid] = (m.pass[pid] || 0) + 1;
    return RPG.rng(RPG.hash(st.seed + ':pass:' + m.id + ':' + pid + ':' + n))() * 100 < RPG.refightPct(D);
  };

  // ---- 2: item lines ----
  // A short line of what a fight item does: "Heal 25 HP, clear bad status · one ally".
  RPG.itemLine = function (D, id) {
    var I = D.items[id], out = [];
    if (!I) return '';
    if (I.raise) out.push('Revive a fallen ally' + (I.raise === true ? ' at 1 HP' : ' at ' + I.raise + '% HP'));
    if (I.heal) out.push('Heal ' + I.heal + ' HP');
    if (I.en) out.push('EN +' + I.en);
    if (I.cure) out.push('clear bad status');
    if (I.breaks) out.push('Break the shield');
    if (!out.length) return I.text || '';
    var s = out.join(', ');
    s = s.charAt(0).toUpperCase() + s.slice(1);
    return I.breaks ? s : s + (I.raise ? '' : ' · one ally');
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
