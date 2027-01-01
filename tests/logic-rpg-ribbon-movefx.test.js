// Pip Ember & Ribbon move effects (games/pipribbon/fx/): every hero move and Wes's Lamp Toss has its own drawing,
// the files are small, offline and on the page + precache, and the pure pick rules in fx/play.js map the round's
// events to drawings: one drawing a cast (multi-hit, all-foe, party), Steps and Pass the Beat, state layers.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const D = require('../games/rpg/scenario/ribbon/index.js').data;

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'games/pipribbon/fx');
const FILES = ['kit', 'moves-0', 'moves-1', 'moves-2', 'moves-3', 'moves-4', 'moves-5', 'play'];
global.window = global.window || global;
FILES.slice(0, -1).forEach((f) => require(path.join(DIR, f + '.js')));
const M = global.RPGRibbonMoveFx;
const { Rules } = require(path.join(DIR, 'play.js'));

test('every move of Soren, Lila, Dob, Bram and the Queen, their plain Hit and Lamp Toss has a drawing', () => {
  const need = [];
  ['soren', 'lila', 'dob', 'bram', 'queen'].forEach((h) => {
    need.push(...(D.heroes[h].learn || []).map((x) => x[1]));
  });
  need.push('calmember', 'shadeheart', 'stilldance', 'warbeat', 'kingsguard');   // learned later (ch4/ch7 learnAdd)
  need.forEach((id) => assert.ok(/^hit_/.test(id) || D.techs[id], id + ' is a Ribbon move'));
  need.push('hit_soren', 'hit_lila', 'hit_dob', 'hit_bram', 'lamptoss', 'weakhit', 'bind', 'burn', 'soot', 'surge');
  need.forEach((id) => assert.ok(M.fx[id], id + ' has a drawing'));
  Object.keys(M.fx).forEach((id) => {
    const F = M.fx[id];
    assert.ok(typeof F.draw === 'function' && F.len >= 700 && F.len <= 1600 && F.hit > 0 && F.hit < 1 && F.still > 0 && F.still < 1, id + ': len/hit/still');
  });
  assert.strictEqual(Object.keys(M.fx).length, 43);
});

test('files: under 40 KB, no Math.random, no outside URL, on the page after hooks.js and precached', () => {
  const page = fs.readFileSync(path.join(ROOT, 'games/pipribbon/index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const srcs = [...page.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  let at = srcs.indexOf('hooks.js');
  FILES.forEach((f) => {
    const src = fs.readFileSync(path.join(DIR, f + '.js'), 'utf8');
    assert.ok(src.length < 40 * 1024, f + ' is ' + src.length + ' bytes');
    assert.doesNotMatch(src, /Math\.random|https?:\/\//, f);
    const i = srcs.indexOf('fx/' + f + '.js');
    assert.ok(i > at, f + ' loads in order after hooks.js'); at = i;
    assert.ok(sw.includes("'./games/pipribbon/fx/" + f + ".js'"), f + ' is precached');
  });
  assert.ok(at < srcs.indexOf('../../js/app.js'));
});

const has = (id) => !!M.fx[id];
test('one drawing a cast: later hits, other foes and other heroes of the same move show only their pops', () => {
  const R = Rules();
  const a = R.pick({ t: 'hit', hero: 'dob', foe: 'f1', tech: 'warbeat' }, has);
  assert.deepStrictEqual([a.id, a.foe, !!a.follow], ['warbeat', 'f1', false]);
  assert.ok(R.pick({ t: 'hit', hero: 'dob', foe: 'f1', tech: 'warbeat' }, has).follow);
  const r = R.pick({ t: 'tech', hero: 'soren', foe: 'f0', tech: 'emberarc' }, has);
  assert.ok(r.row && !r.follow);
  assert.ok(R.pick({ t: 'tech', hero: 'soren', foe: 'f2', tech: 'emberarc' }, has).follow);
  const e = R.pick({ t: 'heal', hero: 'lila', target: 'soren', tech: 'encore' }, has);
  assert.ok(e.party && !e.follow);
  assert.ok(R.pick({ t: 'heal', hero: 'lila', target: 'dob', tech: 'encore' }, has).follow);
  const h = R.pick({ t: 'hit', hero: 'soren', foe: 'f1', tech: null }, has);
  assert.strictEqual(h.id, 'hit_soren');
  assert.ok(R.pick({ t: 'hit', hero: 'soren', foe: 'f1', tech: null }, has).follow, 'Steps: the extra plain Hits are the same cast');
  R.reset();
  assert.ok(!R.pick({ t: 'hit', hero: 'soren', foe: 'f1', tech: null }, has).follow, 'a new round starts a new cast');
});

test('Steps and Pass the Beat; events with no drawing give none', () => {
  const R = Rules();
  assert.strictEqual(R.pick({ t: 'steps', hero: 'lila', n: 2, left: 0 }, has), null);
  assert.strictEqual(R.pick({ t: 'hit', hero: 'lila', foe: 'f1', tech: 'flurry' }, has).steps, 2);
  assert.strictEqual(R.pick({ t: 'hit', hero: 'dob', foe: 'f1', tech: 'drumroll' }, has).steps, 0);
  assert.strictEqual(R.pick({ t: 'pass', hero: 'lila', target: 'bram', n: 1 }, has), null);
  assert.strictEqual(R.pick({ t: 'hit', hero: 'lila', foe: 'f0', tech: 'passbeat' }, has).ally, 'bram');
  const c = R.pick({ t: 'buff', hero: 'bram', target: 'lila', tech: 'cover' }, has);
  assert.deepStrictEqual([c.id, c.ally], ['cover', 'lila']);
  assert.ok(R.pick({ t: 'calm', hero: 'bram', target: 'lila', tech: 'holdfast' }, has).id === 'holdfast');
  assert.ok(R.pick({ t: 'buff', hero: 'bram', target: 'lila', tech: 'holdfast' }, has).follow, 'Hold Fast: calm then buff, one cast');
  ['fhit', 'ko', 'spend', 'en', 'skip', 'undone', 'weakfound'].forEach((t) => assert.strictEqual(R.pick({ t, hero: 'soren', foe: 'f1' }, has), null, t));
  assert.strictEqual(R.pick({ t: 'hit', hero: 'queen', foe: 'f1', tech: null }, has), null, 'the Queen\'s plain Hit keeps the shared look');
  assert.strictEqual(R.pick({ t: 'heal', hero: 'soren', target: 'soren', item: 'salve' }, has), null, 'items keep the shared look');
  assert.strictEqual(R.pick({ t: 'cheer', hero: 'wes', foe: 'f0' }, has).id, 'lamptoss');
  assert.strictEqual(R.pick({ t: 'cheer', hero: 'tam', target: 'soren' }, has), null);
});

test('state layers: surge, Bind, Burn, Soot, and one weak-hit drawing a cast', () => {
  const R = Rules();
  const s = R.pick({ t: 'surge', hero: 'soren', n: 3, hp: 20 }, has);
  assert.deepStrictEqual([s.id, s.steps], ['surge', 3]);
  assert.strictEqual(R.pick({ t: 'tech', hero: 'soren', foe: 'f1', tech: 'cleave' }, has).steps, 3, 'Surge Steps grow the move too');
  assert.strictEqual(R.pick({ t: 'status', foe: 'f1', status: 'daze', from: 'bram' }, has).id, 'bind');
  const b = R.pick({ t: 'status', hero: 'dob', status: 'burn', from: 'f2' }, has);
  assert.deepStrictEqual([b.id, b.on], ['burn', 'dob']);
  assert.strictEqual(R.pick({ t: 'status', hero: 'dob', status: 'soot', from: 'f2' }, has).id, 'soot');
  R.pick({ t: 'hit', hero: 'dob', foe: 'f1', tech: 'warbeat' }, has);
  assert.strictEqual(R.pick({ t: 'knot', foe: 'f1', hero: 'dob', n: 1, left: 2 }, has).id, 'weakhit');
  R.pick({ t: 'hit', hero: 'dob', foe: 'f1', tech: 'warbeat' }, has);
  assert.strictEqual(R.pick({ t: 'knot', foe: 'f1', hero: 'dob', n: 1, left: 1 }, has), null, 'the 2nd Knot of the same cast: the plate only');
  assert.ok(R.pick({ t: 'hit', hero: 'dob', foe: 'f1', tech: 'warbeat' }, has).follow, 'a weak hit does not break the cast');
});

test('drawings run in node on a stub canvas at 390 and 320, Steps 0 and 3, without throwing', () => {
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  const bx = (x, y, w, h) => ({ x, y, w, h, cx: x + w / 2, cy: y + h / 2 });
  [[386, 298, 0.99], [316, 258, 0.81]].forEach(([W, H, s]) => [0, 3].forEach((steps) => {
    const foes = [bx(15 * s, 34, 116 * s, 93 * s), bx(135 * s, 34, 116 * s, 93 * s), bx(255 * s, 34, 116 * s, 93 * s)];
    const heroes = [0, 1, 2, 3].map((i) => bx(i * 97 * s, 184 * s, 97 * s, H - 184 * s));
    const v = { s, W, H, gy: H * 230 / 330, foes, aim: 1, row: bx(15 * s, 34, 356 * s, 93 * s), heroes, party: bx(0, 174 * s, W, H - 174 * s), things: [], stage: bx(0, 0, W, H), steps };
    Object.keys(M.fx).forEach((id) => [0, 0.3, M.fx[id].hit, 0.8, 1].forEach((p) => M.fx[id].draw(g, p, p * M.fx[id].len / 1000, v)));
  }));
});
