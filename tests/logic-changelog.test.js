// What's new list (js/changelog.js) must match the release. Run: node --test tests/logic-changelog.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/changelog.js');
const OLD = require('../js/changelog-old.js');
// js/changelog.js keeps the latest 10 (v1.132.1); js/changelog-old.js has the rest.
const ALL = C.list.concat(OLD.list);

const SW = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
const CV = SW.match(/CACHE_VERSION = '([^']+)'/)[1];

test('changelog: CACHE_VERSION has an entry, and it is the newest', () => {
  assert.ok(C.list.some((v) => v.version === CV), 'js/changelog.js needs an entry for ' + CV + ' (see README, Releasing)');
  assert.equal(C.current, CV, 'the newest entry is the CACHE_VERSION');
});

test('changelog: js/changelog.js has the latest 10 at most (move the 11th to changelog-old.js)', () => {
  assert.ok(C.list.length >= 1 && C.list.length <= 10, 'js/changelog.js has ' + C.list.length + ' versions; move the oldest to the top of js/changelog-old.js');
  assert.ok(OLD.list.length >= 1 && C.cmp(C.list[C.list.length - 1].version, OLD.list[0].version) > 0, 'changelog-old.js starts below the oldest recent entry');
  const sw = SW.match(/PRECACHE = \[([\s\S]*?)\];/)[1];
  assert.ok(sw.includes("'./js/changelog.js'") && sw.includes("'./js/changelog-old.js'"), 'both files are precached (offline)');
});

test('changelog: newest first, unique, v1.0.0 to now, short player-facing items (both files)', () => {
  const vs = ALL.map((v) => v.version);
  assert.equal(new Set(vs).size, vs.length);
  for (let i = 1; i < vs.length; i++) assert.ok(C.cmp(vs[i - 1], vs[i]) > 0, vs[i - 1] + ' before ' + vs[i]);
  assert.equal(vs[vs.length - 1], 'v1.0.0');
  for (const v of ALL) {
    assert.ok(/^v\d+\.\d+\.\d+$/.test(v.version) && /^\d{4}-\d\d-\d\d$/.test(v.date), v.version);
    assert.ok(v.items.length >= 1 && v.items.length <= 5, v.version + ': 1-5 items');
    for (const x of v.items) {
      const it = x.t;
      assert.ok(it.length <= 200, v.version + ': short: ' + it);
      assert.ok(!/\.(js|css|html|json)\b|tests?\/|\b[0-9a-f]{7}\b|\bcommit\b/i.test(it), v.version + ': no file names, commits or tests: ' + it);
    }
  }
  // Every CHANGELOG.md version is listed.
  const md = fs.readFileSync(path.join(__dirname, '..', 'CHANGELOG.md'), 'utf8');
  for (const m of md.matchAll(/^## (v\d+\.\d+\.\d+)/gm)) assert.ok(vs.includes(m[1]), m[1] + ' is in What\'s new');
  assert.ok(C.cmp('v1.10.0', 'v1.9.0') > 0 && C.cmp('v1.9.0', 'v1.9.0') === 0);
});
