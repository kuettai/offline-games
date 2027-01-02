// Pip Star Crew chapter frames: the CSS is what tools/rpg-star-frames.js makes; each of the 6 chapters has its own
// frame, palette and tile; every text pair is 4.5:1 or more (also over the faint tile); games/pipstarcrew/frames.js
// puts the frame on town, shop, talk, dungeon, route, Book and Skiff screens only; files are small, linked and precached.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const F = require('../tools/rpg-star-frames.js');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const D = require('../games/rpg/scenario/star/index.js').data;

test('frames.css is what the tool makes now', () => {
  assert.strictEqual(fs.readFileSync(F.FILE, 'utf8'), F.css());
});

test('six chapters, each its own id, palette, frame and tile', () => {
  assert.deepStrictEqual(F.CH.map((c) => c.ch), [1, 2, 3, 4, 5, 6]);
  const chapters = new Set(Object.values(D.maps).map((m) => m.chapter));
  for (const c of F.CH) assert.ok(chapters.has(c.ch), 'map for ch' + c.ch);
  const css = F.css();
  const blocks = F.ids.map((id) => css.split('\n').filter((l) => l.includes('[data-frame="' + id + '"]')).map((l) => l.replace(/\[data-frame="\w+"\]/, '')).join('\n'));
  assert.strictEqual(new Set(blocks).size, 6, 'no two chapters share a look');
  assert.strictEqual(new Set(F.CH.map((c) => JSON.stringify(c.p))).size, 6);
});

test('every text pair on every frame is 4.5:1 or more, also over the tile', () => {
  for (const c of F.CH) {
    for (const [k, v] of Object.entries(F.contrast(c))) assert.ok(v >= 4.5, 'ch' + c.ch + ' ' + k + ' ' + v.toFixed(2));
  }
});

test('frames.js: chapter frame on framed screens only, none on fights and plain screens', () => {
  const attrs = {}, rp = { setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: (k) => { delete attrs[k]; }, hasAttribute: (k) => k in attrs };
  const shown = [];
  const ui = { D, S: null, cur: null, calm: () => true, $: (id) => (id === 'rp' ? rp : null), show: function (n) { this.cur = n; shown.push(n); }, talk: () => {} };
  const doc = { querySelector: () => null };
  vm.runInNewContext(read('games/pipstarcrew/frames.js'), { window: { RPGUI: ui, document: doc } });
  for (const c of F.CH) {
    const mid = Object.keys(D.maps).find((m) => D.maps[m].chapter === c.ch);
    ui.S = { ch: 1, map: { id: mid } };
    for (const s of ['route', 'place', 'dungeon', 'book', 'travel']) { ui.show(s); assert.strictEqual(attrs['data-frame'], c.id, s + ' ch' + c.ch); }
    for (const s of ['fight', 'loot', 'story', 'gear', 'order', 'title', 'end']) { ui.show(s); assert.ok(!('data-frame' in attrs), s + ' ch' + c.ch + ' stays plain'); }
  }
  ui.S = null; ui.show('route'); assert.ok(!('data-frame' in attrs), 'no save: no frame');
  assert.ok(shown.length > 60, 'the engine show still runs');
});

test('files small, linked from the page and precached', () => {
  const files = ['games/pipstarcrew/frames.js', 'games/rpg/scenario/star/css/frames-base.css', 'games/rpg/scenario/star/css/frames.css'];
  const html = read('games/pipstarcrew/index.html'), sw = read('sw.js');
  for (const f of files) {
    assert.ok(fs.statSync(path.join(ROOT, f)).size < 40 * 1024, f + ' under 40 KB');
    assert.ok(sw.includes("'./" + f + "'"), f + ' in sw.js precache');
    assert.ok(html.includes(f.replace('games/pipstarcrew/', '').replace('games/', '../')), f + ' linked');
  }
  assert.ok(!/https?:\/\//.test(read(files[1]) + read(files[2]).replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '')), 'no outside urls');
});
