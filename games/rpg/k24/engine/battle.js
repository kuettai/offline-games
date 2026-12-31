// Pip Knights24 engine (K1): the Knights24 fight, its own round loop (rows, runes, Unite). Page swap: CONTRACT.md sec 6.
// STUB from the contract step: the exported names and shapes are frozen (CONTRACT.md); the owner fills the body.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  // k24StartFight(D, st, groupId, opts) -> b (plain JSON, as engine/battle.js: { group, boss, round, no, foes: [{ uid, id, hp, max, row, st }], hs, over, log, rows: { heroes, foes }, unite: { cd: {} } })
  RPG.k24StartFight = function (D, st, groupId, opts) { var G = D.groups[groupId] || { foes: [] }; var b = { group: groupId, boss: G.boss || null, round: 1, no: 1, uid: 0, foes: [], hs: {}, over: null, log: [], last: null, rows: { heroes: RPG.k24Party ? RPG.k24Party(st) : null }, unite: { cd: {} } }; G.foes.forEach(function (f, i) { var F = D.foes[f.id || f] || {}; b.foes.push({ uid: ++b.uid, id: f.id || f, hp: F.hp || 1, max: F.hp || 1, row: f.row || F.row || "front", st: {}, down: false }); }); return b; };
  // k24PlayRound(D, st, b, orders) -> ev. orders: [{ hero, act: { type: attack|rune|item|defend|shift|run|unite, rune, spellLv, item, unite, target, withHero } }]
  RPG.k24PlayRound = function (D, st, b, orders) { b.round++; return []; };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
