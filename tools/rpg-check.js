// Scenario check for helpers working in parallel: loads a scenario's data files, checks the id manifest
// (ids.js: every defined id listed, every listed id defined, no id defined twice), every reference, the
// route-map rules, and that every dungeon chest and door can be reached. Prints problems; exit 1 if any.
// Run: node tools/rpg-check.js [scenario, default star]
'use strict';
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');

function reachable(D, dgId, table) {
  // Walk every room with every switch pressed and every cracked wall open; return unreachable things.
  // table: 'dungeons' (default) or 'towns' (people must be reachable too).
  const bad = [], G = D[table || 'dungeons'][dgId];
  G.rooms.forEach((R, ri) => {
    const W = R.tiles[0].length, H = R.tiles.length, seen = new Set(), q = [R.start || (G.rooms.flatMap((x) => x.doors || []).find((d) => d.to === ri) || {}).toAt];
    const solid = (x, y) => {
      const c = (R.tiles[y] || '').charAt(x);
      if (!c || !'.DEGX'.includes(c)) return true;
      const at = (a) => a && a[0] === x && a[1] === y;
      return Object.values(R.chests || {}).some((k) => at(k.at)) || (R.sw && [].concat(R.sw).some((s) => at(s.at))) || at(R.camp) || at(R.pad) || (R.boss && at(R.boss.at)) || Object.values(R.npcs || {}).some((n) => at(n.at));
    };
    if (!q[0]) { bad.push(dgId + ' room ' + ri + ': no way in'); return; }
    while (q.length) {
      const [x, y] = q.shift(), k = x + ',' + y;
      if (seen.has(k) || x < 0 || y < 0 || x >= W || y >= H || solid(x, y)) continue;
      seen.add(k);
      q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    const near = (a) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has((a[0] + dx) + ',' + (a[1] + dy)));
    Object.keys(R.chests || {}).forEach((c) => { if (!near(R.chests[c].at)) bad.push(dgId + ' room ' + ri + ': chest ' + c + ' cannot be reached'); });
    (R.doors || []).forEach((d, i) => { if (!seen.has(d.at.join(','))) bad.push(dgId + ' room ' + ri + ': door ' + i + ' cannot be reached'); });
    if (R.boss && !near(R.boss.at)) bad.push(dgId + ' room ' + ri + ': boss cannot be reached');
    Object.keys(R.npcs || {}).forEach((n) => { if (!near(R.npcs[n].at)) bad.push(dgId + ' room ' + ri + ': ' + n + ' cannot be reached'); });
    if (R.exit && !seen.has(R.exit.join(','))) bad.push(dgId + ' room ' + ri + ': the exit cannot be reached');
    (R.foes || []).forEach((f) => f.route.forEach((p) => { if ((R.tiles[p[1]] || '').charAt(p[0]) !== '.') bad.push(dgId + ' room ' + ri + ': foe ' + f.id + ' walks on ' + p); }));
  });
  return bad;
}

function check(name) {
  const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', name);
  let def;
  try { def = require(path.join(dir, 'index.js')); } catch (e) { return [String(e.message)]; }
  const D = def.data, bad = [];
  Object.keys(D.maps).forEach((m) => RPG.mapRules(D, D.maps[m]).forEach((x) => bad.push('maps.' + m + ': ' + x)));
  Object.keys(D.dungeons).forEach((g) => reachable(D, g).forEach((x) => bad.push(x)));
  Object.keys(D.towns || {}).forEach((t) => reachable(D, t, 'towns').forEach((x) => bad.push(x)));
  if (D.rules && D.rules.moves) moveRules(D).forEach((x) => bad.push(x));
  return bad;
}

// Town-move rules (a scenario with rules.moves): every move resolves (owner, rank, duel group, cheer hero, items,
// shop; RPG.checkMoves), and no job needs something only a move gives: every job's items and flags also come from
// somewhere else (a drop, a chest, a scene, a person's gift, a shop, a job reward), so a move is never the only way.
// A Show-leave person never blocks a door: reachable() above treats every person as solid, so doors behind them fail.
function moveRules(D) {
  const bad = RPG.checkMoves(D), items = new Set(), flags = new Set(), byMove = new Set();
  const loot = (L) => { if (!L) return; (L.items || []).forEach((i) => items.add(i)); (L.flags || []).forEach((f) => flags.add(f)); };
  Object.values(D.foes).forEach((F) => (F.drop || []).forEach((i) => items.add(i)));
  Object.values(D.scenes).forEach((S) => { loot(S.gives); if (S.choice) S.choice.forEach((C) => loot(C.gives)); });
  Object.values(D.shops || {}).forEach((S) => S.stock.forEach((i) => items.add(i)));
  Object.values(D.jobs).forEach((J) => loot(J.reward));
  Object.values(D.maps).forEach((M) => Object.values(M.places).forEach((P) => loot(P.chest)));
  [D.dungeons, D.towns || {}].forEach((T) => Object.values(T).forEach((G) => G.rooms.forEach((R) => {
    Object.values(R.chests || {}).forEach(loot);
    [].concat(R.sw || []).forEach((w) => { if (w && w.flag) flags.add(w.flag); });
    Object.values(R.npcs || {}).forEach((N) => { loot(N.gives); Object.values(N.moves || {}).forEach((m) => { const g = m.gives || {}; (g.items || []).forEach((i) => byMove.add(i)); (g.flags || []).forEach((f) => byMove.add(f)); }); });
  })));
  Object.keys(D.jobs).forEach((j) => {
    const n = D.jobs[j].need || {}, need = [].concat(n.items ? (Array.isArray(n.items) ? n.items : Object.keys(n.items)) : []).concat(n.flags || []).concat(n.flag ? [n.flag] : []);
    need.forEach((x) => { if (byMove.has(x) && !items.has(x) && !flags.has(x) && !(D.items[x] && D.items[x].job)) bad.push('jobs.' + j + ": '" + x + "' only comes from a town move"); });
  });
  return bad;
}

if (require.main === module) {
  const bad = check(process.argv[2] || 'star');
  console.log(bad.length ? bad.join('\n') : 'scenario ok');
  process.exit(bad.length ? 1 : 0);
}
module.exports = { check, reachable };
