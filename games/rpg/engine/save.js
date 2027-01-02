// RPG engine part 10: a new game, the save shape (save.v), load with a version check, and losing a fight
// (back to the last safe spot with every item kept, gold -20%, full rest).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;
  RPG.SAVE_V = 1;
  RPG.MIGRATE = {};   // RPG.MIGRATE[v] = function (st) { ... return st at v + 1; }

  RPG.newGame = function (D, seed) {
    var S = D.start, st = {
      v: RPG.SAVE_V, seed: String(seed == null ? 'star' : seed), ch: S.chapter, gold: S.gold || 0,
      party: S.party.slice(), heroes: {}, items: RPG.copy(S.items || {}), bag: (S.bag || []).slice(),
      book: {}, seen: {}, flags: {}, jobs: {}, opened: {},
      map: { id: S.map, at: D.maps[S.map].start, from: null, seen: {}, won: {} },
      dg: null, dgs: {}, fight: null, fightNo: 0, safe: null, done: false, screen: 'route'
    };
    st.map.seen[st.map.at] = true;
    S.party.forEach(function (h) {
      var H = D.heroes[h], uses = {};
      st.heroes[h] = { lv: S.level || 1, exp: 0, hp: 0, en: 0, down: false, uses: uses, gear: { weapon: null, armor: null, charm: null } };
      RPG.keys(H.gear).forEach(function (s) { st.heroes[h].gear[s] = H.gear[s]; });
    });
    if (RPG.chapterParty) RPG.chapterParty(D, st, D.maps[S.map]);   // maps.X.party (engine/party.js)
    RPG.rest(D, st);
    return st;
  };
  RPG.saveText = function (st) { return JSON.stringify(st); };
  // Parse a save. Returns the state, or null when it is not one of ours (bad JSON, unknown version).
  RPG.loadSave = function (D, text) {
    var st;
    try { st = JSON.parse(text); } catch (e) { return null; }
    if (!st || typeof st !== 'object' || typeof st.v !== 'number') return null;
    while (st.v < RPG.SAVE_V && RPG.MIGRATE[st.v]) st = RPG.MIGRATE[st.v](st);
    if (st.v !== RPG.SAVE_V || !st.heroes || !st.map || !D.maps[st.map.id]) return null;
    return RPG.saveFix ? RPG.saveFix(D, st) : st;   // engine/travel.js: old saves (no st.past), a bad visit
  };
  // Lost a fight: back to the last camp or dungeon door (or the town); gold and HP by RPG.loseWake (engine/rules.js).
  // Returns { paid, rested }.
  RPG.lose = function (D, st) {
    st.fight = null;
    var w = RPG.loseWake ? RPG.loseWake(D, st) : (st.gold = Math.floor(st.gold * 0.8), RPG.rest(D, st), { rested: true });   // engine/rules.js
    if (st.safe && st.safe.dg && st.dg && st.safe.dg.id === st.dg.id) {
      var g = RPG.copy(st.safe.dg); g.gone = st.dg.gone; st.dg = g;
    } else if (st.dg) {
      RPG.dgEnter(D, st, st.dg.id, st.dg.town);   // a town (a Skiff side trip lost): back to the town's way in
    } else {
      st.map.at = st.safe && st.safe.place || D.maps[st.map.id].start; st.map.from = null;
    }
    return w;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
