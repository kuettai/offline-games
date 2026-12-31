// Pip Knights24 engine (K1): duels, Cut / Guard / Lunge with fixed tells, no dice (DESIGN 6, 15.4 bluff flag).
// STUB from the contract step: the exported names and shapes are frozen (CONTRACT.md); the owner fills the body.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  // k24DuelStart(D, st, duelId, opts) -> duel state { id, round, grit: { me, foe }, focus, seen: {}, over: null, bluffs }
  //   opts: { bluffs: true|false } (15.4 A/B flag; default from D.rules.duelBluffs)
  RPG.k24DuelStart = function (D, st, duelId, opts) { var Q = D.duels[duelId] || {}; return { id: duelId, round: 0, grit: { me: RPG.k24DuelGrit((st.heroes.aled || {}).lv || 1), foe: Q.grit || 5 }, focus: 0, seen: {}, over: null, bluffs: !!(opts && opts.bluffs) }; };
  // k24DuelTell(D, s) -> { line, pose, tic }; k24DuelRound(D, s, move) -> { foeMove, win: me|foe|clash, dmg, ev }
  RPG.k24DuelTell = function (D, s) { return { line: "", pose: "", tic: false }; };
  RPG.k24DuelRound = function (D, s, move) { return { foeMove: "guard", win: "clash", dmg: 0, ev: [] }; };
  RPG.k24DuelGrit = function (lv) { var T = RPG.k24Tune; return Math.min(T.duelGritMax, T.duelGritBase + Math.floor((lv - 1) / T.duelGritEvery)); };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
