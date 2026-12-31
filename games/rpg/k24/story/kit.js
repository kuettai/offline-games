// Pip Knights24 story kit (K3): tiny builders the chapter files use to write scenes as data. Pure, no state.
// RPG.k24SK.S(title, bg, lines, gives, more) -> engine scene { bg, title, main, actors, lines, gives } (engine/story.js shape).
//   lines: [who, text, pose?] rows; who = a hero id, a people id, or 'say' (a caption). Actors are everyone who speaks,
//   spread over the stage, each entering at their first line. gives: { flags, seats, items, take, gold, then }.
//   then (where the ui goes next): { duel } | { fight: groupId } | { boss: bossId } | { battle: armyBattleId } | { scene } |
//   { board } | { split: splitId } | { ending: true } | { choice: [[label, sceneId], ...] }.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var AT = [[0.5], [0.3, 0.72], [0.2, 0.5, 0.8], [0.14, 0.38, 0.62, 0.86]];
  RPG.k24SK = {
    S: function (title, bg, rows, gives, more) {
      var lines = rows.map(function (r) { var l = { who: r[0], text: r[1] }; if (r[2]) l.pose = r[2]; return l; });
      var who = [];
      lines.forEach(function (l, i) { if (l.who !== 'say' && who.every(function (w) { return w.id !== l.who; })) who.push({ id: l.who, from: i }); });
      var shown = who.slice(0, 4), pos = AT[Math.max(0, shown.length - 1)] || [0.5], actors = {};
      shown.forEach(function (w, i) { actors[w.id] = { at: pos[i], enter: i < shown.length / 2 ? 'slide-l' : 'slide-r', from: w.from }; });
      var sc = { bg: bg, title: title, main: true, actors: actors, lines: lines, gives: gives || {} };
      Object.keys(more || {}).forEach(function (k) { sc[k] = more[k]; });
      return sc;
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
