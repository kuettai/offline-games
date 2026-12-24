// Pip Climb ? event pictures (v1.171.0, event-art.js): a picture and its own alt text for every event in D.EVENTS and
// the dark stair; a small file, loaded before dice-ui.js, precached, nothing from outside, no game numbers.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const D = require('../games/dice/dice.js');
const FILE = path.join(__dirname, '..', 'games', 'dice', 'event-art.js');
global.window = {};
require(FILE);
const E = global.window.PCEvent;

test('every event (and the stair) has a picture and its own alt text', () => {
  const ids = Object.keys(D.EVENTS).concat('stair');
  ids.forEach((id) => {
    assert.ok(E.ids.includes(id), 'a picture for ' + id);
    assert.ok(typeof E.alt[id] === 'string' && E.alt[id].length > 10 && E.alt[id].length < 90, 'alt text for ' + id);
  });
  assert.strictEqual(new Set(ids.map((id) => E.alt[id])).size, ids.length, 'each alt text is its own');
  assert.deepStrictEqual(E.ids.filter((id) => !ids.includes(id)), [], 'no picture without an event');
});

test('small, offline, UI only; loaded and precached', () => {
  const src = fs.readFileSync(FILE, 'utf8');
  assert.ok(fs.statSync(FILE).size <= 16384, 'event-art.js is ' + fs.statSync(FILE).size + ' B (budget 16 KB)');
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(src) && !/fetch\(|XMLHttpRequest|import\(/.test(src), 'no outside requests');
  assert.ok(!/\bDice\./.test(src), 'reads no game state');
  const html = fs.readFileSync(path.join(__dirname, '..', 'games', 'dice', 'index.html'), 'utf8');
  const at = html.indexOf('src="event-art.js"');
  assert.ok(at > html.indexOf('src="fight-bg.js"') && at < html.indexOf('src="ui/base.js"'), 'script order');
  assert.ok(html.indexOf('id="ev-art"') > 0 && html.indexOf('id="ev-art"') < html.indexOf('id="ev-banner"'), 'the picture sits above the event name');
  assert.ok(fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8').includes("'./games/dice/event-art.js'"), 'precached');
  const cssDir = path.join(__dirname, '..', 'games', 'dice', 'css');
  const css = fs.readdirSync(cssDir).map((f) => fs.readFileSync(path.join(cssDir, f), 'utf8')).join('\n');
  assert.ok(/prefers-reduced-motion: reduce\) \{ \.ev-sway, \.ev-bob, \.ev-glow \{ animation: none; \}/.test(css), 'reduced motion: still');
});
