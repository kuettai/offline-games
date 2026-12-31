// Pip Knights24 army (K2): foe rules by name, fixed per squad and written in battle data (DESIGN 7.4). Pure, no dice.
//   hold   : never moves; hits what comes in reach (the banner in its fort)
//   hill   : never moves; shoots your weakest squad in reach
//   rush   : runs at your weakest squad
//   bridge : waits till you come near (move + 1), then goes for the nearest
//   shoot  : keeps 2 squares off the nearest squad and shoots
//   still  : does nothing at all (a gate)
//   siege  : marches on the nearest keep square ('k'), hits what blocks it
//   hunt   : goes for the cart (escort), else the nearest squad
// wake: N on any squad = it holds (does not move) until turn N. Ties break by troops, then id, so a plan is exact.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./army.js') : root.RPG;
  var H = RPG.k24ArmyHelpers;
  var RULE_TEXT = { hold: 'Holds its ground. Never moves.', hill: 'Holds the hill. Shoots your weakest squad in reach.',
    rush: 'Rushes your weakest squad.', bridge: 'Holds the bridge till you come near.', shoot: 'Keeps 2 squares off and shoots.',
    still: 'A gate. It never acts.', siege: 'Marches on the keep.', hunt: 'Hunts the cart.' };
  RPG.k24ArmyRuleText = function (s, A) {
    var t = RULE_TEXT[s.rule] || '';
    if (s.wake && A && A.turn < s.wake) t = 'Waits till turn ' + s.wake + '. Then: ' + t.charAt(0).toLowerCase() + t.slice(1);
    return t;
  };
  function weakest(list) { return list.slice().sort(function (a, b) { return a.troops - b.troops || (a.id < b.id ? -1 : 1); })[0]; }
  function nearest(list, f) { return list.slice().sort(function (a, b) { return H.dist(a, f) - H.dist(b, f) || a.troops - b.troops || (a.id < b.id ? -1 : 1); })[0]; }
  function cells(D, A, f) { f.moved = false; f.done = false; return RPG.k24ArmyReach(D, A, f.id).concat([{ col: f.col, row: f.row }]); }
  function stepToward(D, A, f, goal, want) {   // end on the reachable square closest to `want` squares from the goal
    var pick = null, pv = 1e9;
    cells(D, A, f).forEach(function (c) {
      var d = H.dist(c, goal), v = Math.abs(d - want) * 10 + (d < want ? 5 : 0) + H.dist(c, f) * 0.01;
      if (v < pv) { pv = v; pick = c; }
    });
    return pick;
  }
  function keeps(D, A) {
    var B = D.army.battles[A.battle], out = [];
    for (var r = 0; r < B.rows; r++) for (var c = 0; c < B.cols; c++) if (B.map[r][c] === 'k') out.push({ col: c, row: r });
    return out;
  }
  RPG.k24ArmyFoeAct = function (D, A, f, ev) {
    if (f.out || f.rule === 'still') return;
    var ours = A.squads.filter(function (s) { return s.side === 0 && !s.out; }); if (!ours.length) return;
    var fighters = ours.filter(function (s) { return !s.cart; }), rule = f.wake && A.turn < f.wake ? 'hold' : f.rule;
    var goal = null, want = 1;
    if (rule === 'rush') goal = weakest(fighters.length ? fighters : ours);
    else if (rule === 'shoot') { goal = nearest(ours, f); want = 2; }
    else if (rule === 'bridge') { var n = nearest(ours, f); if (H.dist(n, f) <= H.moveOf(D, f) + 1) goal = n; }
    else if (rule === 'hunt') { goal = ours.filter(function (s) { return s.cart; })[0] || nearest(ours, f); }
    else if (rule === 'siege') { var k = keeps(D, A).filter(function (p) { var o = H.at(A, p.col, p.row); return !o || o === f; }); goal = k.length ? nearest(k, f) : nearest(ours, f); want = 0; }
    // 'hold' and 'hill' never move.
    if (goal && !(rule === 'shoot' && RPG.k24ArmyTargets(D, A, f.id).length)) {
      var pick = stepToward(D, A, f, goal, want);
      if (pick && (pick.col !== f.col || pick.row !== f.row)) ev.push.apply(ev, RPG.k24ArmyMove(D, A, f.id, pick.col, pick.row));
      if (A.over) return;
    }
    f.done = false;
    var ts = RPG.k24ArmyTargets(D, A, f.id).map(function (id) { return H.get(A, id); }); if (!ts.length) return;
    var t;
    if (rule === 'rush' && ts.indexOf(goal) >= 0) t = goal;
    else if (rule === 'hunt' && ts.indexOf(goal) >= 0) t = goal;
    else if (rule === 'shoot' || rule === 'hill') t = weakest(ts);
    else t = ts.slice().sort(function (a, b) { return RPG.k24ArmyPreview(D, A, f.id, b.id).dmg - RPG.k24ArmyPreview(D, A, f.id, a.id).dmg || a.troops - b.troops || (a.id < b.id ? -1 : 1); })[0];
    ev.push.apply(ev, RPG.k24ArmyAttack(D, A, f.id, t.id));
  };
  // The cart (escort) rolls `cart.roll` squares toward its goal column along the road each foe phase, if the way is clear.
  RPG.k24ArmyCartRoll = function (D, A, c, ev) {
    var B = D.army.battles[A.battle], n = B.cart.roll || 1;
    for (var i = 0; i < n && !A.over; i++) {
      var nx = c.col + 1, g = RPG.k24ArmyGround(D, A, nx, c.row).at;
      if (nx >= B.cols || g.cost >= 99 || H.at(A, nx, c.row)) break;
      ev.push({ kind: 'move', by: c.id, from: [c.col, c.row], to: [nx, c.row] }); c.col = nx;
      RPG.k24ArmyCheck(D, A);
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
