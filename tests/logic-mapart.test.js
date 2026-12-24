// Pip Climb map art (games/dice/map-art.js). Run: node --test tests/logic-mapart.test.js
// The drawing itself is checked in the browser (tests/e2e-dice.js: art on floors 1-3, rooms still tap).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'games', 'dice', 'map-art.js');

function load(extra) {
  const box = Object.assign({}, extra);
  vm.runInNewContext(fs.readFileSync(FILE, 'utf8'), box);
  return box.MapArt;
}

test('map art ships only the 3 approved stages, and stays small', () => {
  const M = load();
  assert.deepEqual(Object.keys(M.STAGES).sort(), ['1', '2', '3b']);
  ['1', '2', '3b'].forEach((k) => ['low', 'high', 'back', 'face'].forEach((f) => assert.equal(typeof M.STAGES[k][f], 'function', k + '.' + f)));
  assert.equal(M.STAGES['3b'].name, 'Ash to Volcano');
  assert.ok(fs.statSync(FILE).size <= 31 * 1024, 'map-art.js is ' + fs.statSync(FILE).size + ' bytes');
  const src = fs.readFileSync(FILE, 'utf8');
  assert.ok(!/https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(src), 'no outside requests (the SVG namespace is a name, not a fetch)');
  assert.ok(!/requestAnimationFrame|setInterval|<animate/.test(src), 'static art, no motion');
});

test('map art draws nothing for an unknown stage or without rough.js', () => {
  assert.equal(load().draw({}, '1', [], [], 0), null);
  assert.equal(load({ rough: {} }).draw({}, '3', [], [], 0), null);   // old 3 and 3a are gone
  assert.equal(load({ rough: {} }).draw({}, '3a', [], [], 0), null);
});

test('map art is loaded after rough.js, precached, and floors 1/2/3 use stages 1/2/3b', () => {
  const html = fs.readFileSync(path.join(ROOT, 'games', 'dice', 'index.html'), 'utf8');
  const r = html.indexOf('js/vendor/rough.min.js'), a = html.indexOf('<script src="map-art.js">'), u = html.indexOf('<script src="ui/base.js">');
  assert.ok(r >= 0 && a > r && u > a, 'rough.min.js, then map-art.js, then the screens (ui/)');
  assert.ok(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes("'./games/dice/map-art.js'"));
  const ui = path.join(ROOT, 'games', 'dice', 'ui');
  assert.match(fs.readdirSync(ui).map((f) => fs.readFileSync(path.join(ui, f), 'utf8')).join('\n'), /ART_STAGE = \{ 1: '1', 2: '2', 3: '3b' \}/);
  const css = path.join(ROOT, 'games', 'dice', 'css');
  assert.match(fs.readdirSync(css).map((f) => fs.readFileSync(path.join(css, f), 'utf8')).join('\n'), /\.fmap \.bg, \.fmap \.gateface \{ pointer-events: none; \}/);
});
