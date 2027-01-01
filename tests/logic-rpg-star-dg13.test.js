// RPG-RULES 4 for Pip Star Crew's ch1-3 dungeons (Pump Works, Moth Cave, Wreck of the Gull): many small rooms,
// doors in more than one direction, a secret room behind a cracked wall, and a lock on the way to the boss whose
// lever or key is in another room. Walks the rooms from the way in like a player: a lock opens only once its
// lever or key chest has been reached.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/rpg/scenario/star/index.js').data;

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Everything a player reaches from room 0's start, given the flags set so far.
function explore(G, flags) {
  const seen = new Set(), things = [], q = [[0, G.rooms[0].start[0], G.rooms[0].start[1]]];
  const at = (a, x, y) => a && a[0] === x && a[1] === y;
  const thing = (R, x, y) => {
    for (const k in R.chests || {}) if (at(R.chests[k].at, x, y)) return { kind: 'chest', key: k, flag: R.chests[k].flag };
    for (const k in R.levers || {}) if (at(R.levers[k].at, x, y)) return { kind: 'lever', key: k, flag: R.levers[k].flag };
    if (R.boss && at(R.boss.at, x, y)) return { kind: 'boss' };
    if ([].concat(R.sw || []).some((s) => at(s.at, x, y)) || at(R.camp, x, y) || at(R.pad, x, y) || Object.values(R.npcs || {}).some((n) => at(n.at, x, y))) return { kind: 'solid' };
    return null;
  };
  while (q.length) {
    const [r, x, y] = q.shift(), R = G.rooms[r], k = r + ':' + x + ',' + y;
    if (seen.has(k)) continue;
    const c = (R.tiles[y] || '').charAt(x);
    if (!c || !'.DEGXL'.includes(c)) continue;
    if (c === 'L' && !flags.has(R.locks.find((L) => at(L.at, x, y)).flag)) continue;
    const t = thing(R, x, y);
    if (t) { things.push(Object.assign({ room: r }, t)); continue; }
    seen.add(k);
    const dr = (R.doors || []).find((d) => at(d.at, x, y));
    if (dr) q.push([dr.to, dr.toAt[0], dr.toAt[1]]);
    DIRS.forEach(([dx, dy]) => q.push([r, x + dx, y + dy]));
  }
  return things;
}
function play(G) {
  const flags = new Set();
  for (;;) {
    const got = explore(G, flags), add = got.filter((t) => t.flag && !flags.has(t.flag));
    if (!add.length) return { got, flags };
    add.forEach((t) => flags.add(t.flag));
  }
}

const OLD = { pumpworks: 3, mothcave: 4, c3_wreck: 4 };
for (const id of Object.keys(OLD)) {
  test(id + ': RPG-RULES 4, small side rooms, a secret, a lock on the way opened from another room', () => {
    const G = D.dungeons[id];
    assert.ok(G.rooms.length >= OLD[id] + 4, 'at least 4 new rooms');
    assert.strictEqual(G.look, id, 'its own look');
    G.rooms.slice(OLD[id]).forEach((R) => {
      const W = R.tiles[0].length, H = R.tiles.length;
      assert.ok(W >= 5 && W <= 8 && H >= 5 && H <= 8, R.name + ' is a small room (' + W + 'x' + H + ')');
      assert.ok(R.name, 'named');
    });
    // doors out of the room's left, right, top and bottom edges
    const sides = new Set();
    G.rooms.forEach((R) => (R.doors || []).forEach((d) => {
      const W = R.tiles[0].length, H = R.tiles.length;
      sides.add(d.at[0] === 0 ? 'l' : d.at[0] === W - 1 ? 'r' : d.at[1] === 0 ? 'u' : d.at[1] === H - 1 ? 'd' : '?');
    }));
    assert.deepStrictEqual([...sides].sort(), ['d', 'l', 'r', 'u']);
    // a secret room: a new room whose only door is behind an 'X' in the room that leads to it
    const secret = G.rooms.slice(OLD[id]).find((R, i) => Object.values(R.chests || {}).some((c) => c.secret) &&
      G.rooms.some((P) => (P.doors || []).some((d) => d.to === OLD[id] + i && DIRS.some(([dx, dy]) => (P.tiles[d.at[1] + dy] || '').charAt(d.at[0] + dx) === 'X'))));
    assert.ok(secret, 'a secret room behind a cracked wall');
    // the boss sits behind a lock: not reachable with no flags, reachable once the levers and keys are found
    assert.ok(!explore(G, new Set()).some((t) => t.kind === 'boss'), 'a lock on the way to the boss');
    const { got, flags } = play(G);
    assert.ok(got.some((t) => t.kind === 'boss'), 'the boss can be reached');
    G.rooms.forEach((R, r) => {
      Object.keys(R.chests || {}).forEach((k) => assert.ok(got.some((t) => t.room === r && t.key === k), 'chest ' + k + ' can be reached'));
      (R.locks || []).forEach((L) => {
        assert.ok(flags.has(L.flag), 'lock ' + L.flag + ' can be opened');
        assert.ok(got.filter((t) => t.flag === L.flag).every((t) => t.room !== r), 'lock ' + L.flag + ' opens from another room');
      });
    });
    assert.ok(G.rooms.reduce((n, R) => n + (R.locks || []).length, 0) >= 2, 'a second, optional lock');
  });
}
