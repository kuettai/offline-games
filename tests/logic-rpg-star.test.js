// Pip Star Crew scenario tests (games/rpg/scenario/star): the id manifest and refs (tools/rpg-check.js), a duplicate
// id across files is refused, the chapter 1 route-map rules on every path, dungeon reach, story words (short,
// kid-safe, no names from the source series), and a lean balance check with the human-like bot
// (tools/rpg-star-sim.js: 200 runs; the full 500-run table is in the build report).
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const S = require('../games/rpg/scenario/star/index.js');
const star = require('../games/rpg/scenario/star/star.js');
const ids = require('../games/rpg/scenario/star/ids.js');
const Check = require('../tools/rpg-check.js');
const Sim = require('../tools/rpg-star-sim.js');
const D = S.data;

test('scenario check: ids, refs, map rules and dungeon reach are all fine', () => {
  assert.deepStrictEqual(Check.check('star'), []);
  assert.deepStrictEqual(RPG.checkIds(D, ids, star.TABLES), []);
});

test('the id manifest catches unknown, unlisted and twice-defined ids', () => {
  const parts = S.FILES.filter((f) => f !== 'ids.js').map((f) => JSON.parse(JSON.stringify(require('../games/rpg/scenario/star/' + f))));
  const foes = parts.find((p) => p.file === 'foes.js');
  foes.foes.extra = Object.assign({}, foes.foes.moth);
  assert.throws(() => star.build(parts, ids), /foes 'extra' is defined but not in ids\.js/);
  delete foes.foes.extra;
  foes.groups.g_nib2.foes.push('ghost');
  assert.throws(() => star.build(parts, ids), /no foes 'ghost'/);
  foes.groups.g_nib2.foes.pop();
  foes.foes.golembody = {};
  assert.throws(() => star.build(parts, ids), /bosses\/pumpgolem\.js: foes 'golembody' is already in foes\.js/);
  delete foes.foes.golembody;
  const ids2 = JSON.parse(JSON.stringify(ids)); ids2.items.push('ghostitem');
  assert.throws(() => star.build(parts, ids2), /items 'ghostitem' is in ids\.js but not defined/);
});

test('chapter 1 map: fixed, 15 places, every path passes the main scene, max 3 fights in a row, chest and camp', () => {
  const M = D.maps.ch1, paths = RPG.mapPaths(M);
  assert.strictEqual(Object.keys(M.places).length, 15);
  assert.ok(paths.length >= 6);
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  for (const p of paths) assert.ok(p.includes('p1') && p[p.length - 1] === 'p14');
  const st = RPG.newGame(D, 'x');
  const shown = Object.keys(M.places).filter((p) => RPG.placeLook(D, st, p) !== 'unknown');
  assert.deepStrictEqual(shown.sort(), ['p0', 'p14']);
});

test('story: bubbles under 12 words, kid-safe words, no names from the source series', () => {
  const BAD = /\b(phantasy|sega|alis|motavia|dezoris|palma|rykros|chaz|rune|rika|wren|demi|raja|kyra|seth|hahn|gryz|zio|dark force|profound darkness|monomate|dimate|trimate|algol|esper|foi|gires|nafoi|tandle|saner|zan|wat|gra|rimit|deban)\b/i;
  const UNSAFE = /\b(kill|killed|dead|die|dies|blood|gun|hate|stupid)\b/i;
  for (const id of Object.keys(D.scenes)) {
    for (const L of D.scenes[id].lines) {
      assert.ok(L.text.split(/\s+/).length <= 12, id + ': ' + L.text);
      assert.ok(!BAD.test(L.text) && !UNSAFE.test(L.text), id + ': ' + L.text);
    }
  }
  const words = JSON.stringify([D.text, D.jobs, Object.keys(D.foes).map((f) => D.foes[f].name), Object.keys(D.gear).map((g) => D.gear[g].name)]);
  assert.ok(!BAD.test(words) && !UNSAFE.test(words));
  assert.ok(D.scenes.roots.gives.book.includes('freezelock'), 'the boss room scene teaches Freeze Lock');
});

test('fixed loot and drops: every chest and drop names real items; nothing random outside fights', () => {
  const st = RPG.newGame(D, 'a'), st2 = RPG.newGame(D, 'b');
  assert.deepStrictEqual(RPG.takeLoot(D, st, D.maps.ch1.places.p4.chest), RPG.takeLoot(D, st2, D.maps.ch1.places.p4.chest));
  assert.deepStrictEqual(D.foes.bigcrab.drop, ['shard', 'shard', 'mendgel']);
});

test('balance (lean, 200 runs): the no-farm bot reaches the boss at Lv 5 and clears; combos are needed', () => {
  const r = Sim.main(200);
  assert.strictEqual(r.lvAtBoss, 5);
  assert.ok(r.clear >= 75, 'clear ' + r.clear);
  assert.ok(r.bossFirstTry >= 55 && r.bossFirstTry <= 92, 'boss first try ' + r.bossFirstTry);
  assert.ok(r.boss.lv5NoCombo.win < 15, 'no combo ' + r.boss.lv5NoCombo.win);
});

test('route-map scenery: every map has a ground look, and every prop is placed clear of the places and paths', () => {
  // the same geometry as ui/route.js geo(): 360 wide, 64 px a row, x 30 + x * 300
  const KINDS = ['rock', 'dune', 'tuft', 'plant', 'dome', 'mill', 'glass', 'pipe', 'ruin', 'palm', 'kite', 'wheel', 'cliff', 'streak', 'crystal',
    'saltcone', 'crack', 'stilt', 'flag', 'buoy', 'gull', 'reef', 'mast', 'crater', 'icepeak', 'vent', 'star', 'panel', 'antenna', 'vine', 'window'];
  for (const [m, M] of Object.entries(D.maps)) {
    assert.ok(M.scenery && /^[a-z]+$/.test(M.scenery.look), m + ': scenery.look');
    let rows = 0; for (const p of Object.values(M.places)) rows = Math.max(rows, p.row);
    const H = 100 + rows * 64, xy = (x, r) => [30 + x * 300, H - 52 - r * 64];
    const pts = Object.values(M.places).map((p) => xy(p.x, p.row));
    const segs = M.links.map(([a, b]) => [xy(M.places[a].x, M.places[a].row), xy(M.places[b].x, M.places[b].row)]);
    const dseg = (p, [a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
    assert.ok(M.scenery.deco.length >= 12, m + ': a dozen props or more');
    for (const [k, x, r] of M.scenery.deco) {
      const p = xy(x, r), w = m + ' ' + k + ' at ' + x + ',' + r;
      assert.ok(KINDS.includes(k), w + ': known kind');
      assert.ok(p[0] >= 12 && p[0] <= 348 && p[1] >= 14 && p[1] <= H - 10, w + ': inside the map');
      assert.ok(pts.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 38), w + ': clear of every place');
      assert.ok(segs.every((s) => dseg(p, s) > 20), w + ': clear of every path');
    }
  }
});
