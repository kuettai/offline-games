// Bug Path backgrounds (v1.165.0): the page SVG for every world, boss and size is clean and has its boss touch; the
// board ambient stays at 18 bits or fewer, light or soft, and holds still under reduced motion; the size budget;
// the Garage's dark stains are gone from board.js (they read as oil).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'games', 'bugpath');
const B = require(path.join(DIR, 'ui', 'bg.js'));
// board rect + the strip under the tip text, for 390, 320 and 844 x 390 (the board taller than the screen)
const BOXES = [{ w: 390, h: 844, b: [13, 119, 364, 524], u: [720, 784] }, { w: 320, h: 640, b: [9.5, 59, 301, 433], u: [565, 574] },
  { w: 844, h: 712, b: [240, 60, 364, 524], u: [660, 650] }];

test('bugpath bg: every world, boss and size builds one clean SVG', () => {
  for (let w = 1; w <= 6; w++) for (const boss of [false, true]) for (const box of BOXES) {
    const tag = w + ' ' + boss + ' ' + box.w, s = B.page(w, boss, box);
    assert.ok(s.startsWith('<svg xmlns="http://www.w3.org/2000/svg"') && s.endsWith('</svg>'), tag);
    assert.ok(!/NaN|undefined|null|Infinity/.test(s), tag + ': no bad numbers');
    assert.ok(!/href|<image|<script|https?:\/\/(?!www\.w3\.org)/.test(s), tag + ': no links, images or requests');
    assert.ok(s.includes('width="' + box.w + '"'), tag + ': page wide');
    assert.ok(s.length < 40000, tag + ': ' + s.length + ' chars');
  }
});

test('bugpath bg: each stage 5 has its boss touch on the page', () => {
  const box = BOXES[0], has = (w, b, re) => re.test(B.page(w, b, box));
  const touch = { 1: /#b3201e/, 2: /#9b7347/, 3: /#8d97a3/, 5: /l8 -10h8l-8 10z/, 6: /#aab4bd/ };
  for (const w of [1, 2, 3, 5, 6]) { assert.ok(has(w, true, touch[w]), 'boss ' + w); assert.ok(!has(w, false, touch[w]), 'not on a normal stage ' + w); }
  const webs = (b) => (B.page(4, b, box).match(/scale\(/g) || []).length;
  assert.ok(webs(true) > webs(false), 'Attic boss: the big web');
  // landscape: the boss touch stands in the side space too
  assert.ok(/#9b7347/.test(B.page(2, true, BOXES[2])) && /#8d97a3/.test(B.page(3, true, BOXES[2])));
});

test('bugpath bg: props in the strip stay below the tip text (nothing above u[0] but the side edges)', () => {
  for (let w = 1; w <= 6; w++) for (const boss of [false, true]) {
    const box = BOXES[0], s = B.page(w, boss, box), noStrip = B.page(w, boss, Object.assign({}, box, { u: null }));
    assert.ok(s.length > noStrip.length, w + ' ' + boss + ': the strip has props');
    assert.equal(B.page(w, boss, Object.assign({}, box, { u: [700, 720] })), noStrip, w + ': a strip under 36 px stays empty');
  }
});

function fakeCtx() {
  const log = [], g = { log, globalAlpha: 1 };
  ['save', 'restore', 'translate', 'rotate', 'beginPath', 'moveTo', 'lineTo', 'arc', 'fill', 'stroke'].forEach((k) => { g[k] = (...a) => log.push(k + a.map((v) => typeof v === 'number' ? v.toFixed(2) : '').join(',')); });
  g.drawImage = (...a) => { log.push('img' + g.globalAlpha.toFixed(3) + ',' + a.slice(1).map((v) => v.toFixed(1)).join(',')); if (g.globalAlpha > 0.6) throw new Error('a soft sprite over 0.6'); };
  return g;
}
const LAMPS = [[60, 60, 90], [200, 300, 90], [300, 100, 90], [100, 400, 90], [250, 250, 90], [50, 300, 90], [10, 10, 90]];

test('bugpath bg: the ambient is 18 bits or fewer, still under reduced motion, moving otherwise', () => {
  global.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, save() {}, restore() {}, translate() {}, scale() {} }) }) };
  try {
    for (let w = 1; w <= 6; w++) for (const boss of [false, true]) {
      const tag = w + ' ' + boss, run = (t, calm) => { const g = fakeCtx(); const n = B.amb(g, 360, 520, 40, w, boss, t, calm, LAMPS); return { n, log: g.log.join(';') }; };
      const a = run(0.3, false), b = run(5.7, false);
      assert.ok(a.n >= 1 && a.n <= 18, tag + ': ' + a.n + ' bits');
      assert.notEqual(a.log, b.log, tag + ': it moves with time');
      assert.equal(run(0.3, true).log, run(9, true).log, tag + ': reduced motion is one still frame');
    }
    assert.equal(B.amb(fakeCtx(), 360, 520, 40, 4, false, 1, false, []), 0, 'the Attic: no Lamp, no motes');
  } finally { delete global.document; }
});

test('bugpath bg: the storm flash is page-only, short and off under reduced motion', () => {
  let on = 0; for (let t = 0; t < 28; t += 0.05) { const a = B.flash(t, false); assert.ok(a >= 0 && a <= 0.22); if (a > 0) on++; assert.equal(B.flash(t, true), 0); }
  assert.ok(on >= 4 && on <= 12, 'about 0.25 s every 14 s: ' + on + ' of 560 steps');
});

test('bugpath bg: size budget and no dark Garage stains', () => {
  assert.ok(fs.statSync(path.join(DIR, 'ui', 'bg.js')).size <= 12288, 'bg.js under 12 KB');
  const board = fs.readdirSync(path.join(DIR, 'ui')).filter((f) => /^board(-[a-z]+)?\.js$/.test(f)).map((f) => fs.readFileSync(path.join(DIR, 'ui', f), 'utf8')).join('\n');
  assert.ok(!board.includes("rgba(40,38,34,.10)"), 'the old dark stain ellipses are gone');
  assert.ok(board.includes('function tGrid(') && board.includes('function tRoad('), 'themed squares');
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  assert.ok(sw.includes("'./games/bugpath/ui/bg.js'"), 'sw.js precaches bg.js');
});
