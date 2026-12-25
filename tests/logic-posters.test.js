// Recently updated posters (v1.202.0): the app ships exactly the posters of the strip's 7 games, nothing more.
// Out of date? Run node tools/posters.js <poster library> (README "Releasing").
// Run: node --test tests/logic-posters.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const P = require('../js/menu/posters.js');
const { strip, START, END, MAX } = require('../tools/posters.js');
const G = require('../js/menu/gamelog.js');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'img', 'posters');
const RUN = ' (run node tools/posters.js <poster library>)';

test('posters: every strip game has a poster or is listed as none, and no other game', () => {
  const ids = strip().map((x) => x.id);
  assert.equal(ids.length, 7);
  const have = Object.keys(P.files);
  assert.deepEqual([...have, ...P.none].sort(), [...ids].sort(), 'js/menu/posters.js is for the strip\'s 7: ' + ids + RUN);
  assert.equal(new Set([...have, ...P.none]).size, have.length + P.none.length, 'a game is in files or none, not both');
});

test('posters: each file is the game\'s default or the feature poster of its latest version', () => {
  const by = {};
  strip().forEach((x) => { by[x.id] = x.v; });
  for (const [id, f] of Object.entries(P.files)) {
    assert.ok(f === id + '.webp' || f === id + '-' + by[id] + '.webp', id + ': ' + f + ' is ' + id + '.webp or ' + id + '-' + by[id] + '.webp' + RUN);
  }
});

test('posters: img/posters/ holds exactly those files, under 100 KB in all; sw.js precaches exactly them', () => {
  const want = Object.values(P.files).sort();
  const there = fs.existsSync(DIR) ? fs.readdirSync(DIR).sort() : [];
  assert.deepEqual(there, want, 'img/posters/ has extra or missing posters' + RUN);
  let size = 0;
  for (const f of want) {
    const b = fs.readFileSync(path.join(DIR, f));
    assert.equal(b.slice(0, 4).toString(), 'RIFF', f + ' is a webp');
    assert.equal(b.slice(8, 12).toString(), 'WEBP', f + ' is a webp');
    size += b.length;
  }
  assert.ok(size <= MAX, 'posters ' + Math.round(size / 1024) + ' KB, at most 100 KB');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const a = sw.indexOf(START), b = sw.indexOf(END);
  assert.ok(a > 0 && b > a, 'sw.js has the poster block');
  const block = [...sw.slice(a, b).matchAll(/'\.\/img\/posters\/([^']+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(block, want, 'sw.js poster lines' + RUN);
  const all = [...sw.matchAll(/'\.\/img\/posters\/([^']+)'/g)].length;
  assert.equal(all, want.length, 'no poster precached outside the block');
  assert.ok(sw.includes("'./js/menu/posters.js'"), 'js/menu/posters.js is precached');
});

test('posters: np lines do not count; the hook comes from the version\'s first item with one', () => {
  const list = [
    { version: 'v2.0.2', date: '2027-01-04', items: [{ g: ['snake', 'word'], np: 1, t: 'Snake and Word load in smaller parts. Nothing about play changed.' }] },
    { version: 'v2.0.1', date: '2027-01-03', items: [{ g: ['snake'], t: 'Snake: faster.' }, { g: ['snake'], h: 'Faster snake', t: 'Snake: more.' }] },
    { version: 'v2.0.0', date: '2027-01-02', items: [{ g: ['word'], t: 'Word: hints.' }] }
  ];
  assert.deepEqual(G.strip(G.index(list), ['snake', 'word']), [
    { id: 'snake', v: 'v2.0.1', d: '2027-01-03', nw: false, h: 'Faster snake' },
    { id: 'word', v: 'v2.0.0', d: '2027-01-02', nw: false }]);
  assert.ok(!G.played({ np: 1 }) && G.played({ t: 'x' }) && G.played('plain'));
});
