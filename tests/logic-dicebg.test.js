// Pip Climb fight backdrop (v1.166.0, fight-bg.js): every floor and the boss look build clean SVG at 390, 320 and 844 x 390
// row sizes; 1-8 ambient bits, all light; no line in the HP band; the size budget; loaded before dice-ui.js and precached.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'games', 'dice', 'fight-bg.js');
const B = require(FILE);
const SIZES = [[382, 130], [312, 118], [928, 150]];   // the foe row (+ 8 px bleed each side) at 390, 320 and 844 x 390

test('dice bg: every floor x boss x size builds clean SVG with 1-8 bits and nothing outside', () => {
  for (const f of [1, 2, 3, 4]) for (const boss of [false, true]) for (const [w, h] of SIZES) {
    const tag = `${f} ${boss} ${w}`, r = B.build(f, { w, h, boss, seed: f });
    assert.ok(r.svg.startsWith('<svg class="fbg-art"') && r.svg.endsWith('</svg>'), tag);
    assert.ok(!/NaN|undefined|null|Infinity/.test(r.svg), tag + ': no bad numbers');
    assert.ok(!/href|<image|<script|https?:\/\/|url\((?!#fbg)/.test(r.svg), tag + ': no links, images or requests');
    assert.ok(r.bits.length >= 1 && r.bits.length <= B.MAX, tag + ': bits ' + r.bits.length);
    r.bits.forEach((b) => assert.ok(b.x >= 0 && b.x <= 100 && b.y >= 0 && b.y <= 100 && b.d > 0, tag + ' ' + JSON.stringify(b)));
    assert.equal(r.bits.length, boss ? 8 : 5, tag + ': boss fights get more bits');
    assert.ok(r.w === w && r.h === h, tag + ': size');
  }
});

test('dice bg: no thin line in the HP band, bits are light (nothing small and dark moves)', () => {
  const lum = (h) => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };
  for (const f of [1, 2, 3, 4]) for (const [w, h] of SIZES) {
    const r = B.build(f, { w, h }), [a, b] = r.band;
    r.lines.forEach((y) => assert.ok(y < a || y > b, `${f} ${w}: a line at ${y} in the band ${a}-${b}`));
    assert.ok(lum(r.colour) > 0.6, `${f}: bit colour ${r.colour} is light`);
    assert.ok(/stroke-opacity="\.24"/.test(r.svg) && !/opacity="(0?\.[3-9]\d*|1)"[^>]*class="mid"/.test(r.svg), `${f}: marks stay faint`);
  }
});

test('dice bg: same input = same picture; stop time by hit size', () => {
  assert.equal(B.build(2, { w: 382, h: 130, seed: 2 }).svg, B.build(2, { w: 382, h: 130, seed: 2 }).svg);
  assert.deepEqual([B.stopMs(3), B.stopMs(9), B.stopMs(10), B.stopMs(19), B.stopMs(20), B.stopMs(40)], [40, 40, 70, 70, 120, 120]);
});

test('dice bg: size budget, loaded before the screens (ui/), precached', () => {
  assert.ok(fs.statSync(FILE).size <= 8192, 'fight-bg.js is ' + fs.statSync(FILE).size + ' B (budget 8 KB)');
  const html = fs.readFileSync(path.join(__dirname, '..', 'games', 'dice', 'index.html'), 'utf8');
  assert.ok(html.indexOf('src="fight-bg.js"') > 0 && html.indexOf('src="fight-bg.js"') < html.indexOf('src="ui/base.js"'), 'script order');
  assert.ok(fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8').includes("'./games/dice/fight-bg.js'"), 'precached');
});
