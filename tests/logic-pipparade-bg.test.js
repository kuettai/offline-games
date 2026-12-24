// Pip Parade fight backdrops (v1.164.0): every room builds in light and dark at 390, 320 and 844 x 390 sizes; the HP rows stay
// clear of lines; the strips fit the walk (far a spot, mid one period, floor whole tiles); the boss room; the size budget.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'games', 'pipparade', 'bg.js');
const B = require(FILE);
const PQ = require(path.join(__dirname, '..', 'games', 'pipparade', 'pipparade.js'));
const SIZES = [[368, 214], [298, 184], [828, 260]]; // the scene at 390, 320 and 844 x 390

test('pipparade bg: every room, theme and size builds clean SVG with 1-10 ambient bits and nothing outside', () => {
  for (let s = 0; s < 5; s++) for (const theme of ['light', 'dark']) for (const [w, h] of SIZES) for (const boss of s === 4 ? [false, true] : [false]) {
    const tag = `${s} ${theme} ${w} ${boss}`, r = B.build(s, { theme, w, h, n: PQ.STAGES[s * 5].waves.length, boss, id: 3 });
    for (const k of ['far', 'mid', 'floor']) {
      assert.ok(r[k].startsWith('<svg xmlns="http://www.w3.org/2000/svg"') && r[k].endsWith('</svg>'), tag + ' ' + k);
      assert.ok(!/NaN|undefined|null/.test(r[k]), tag + ' ' + k + ': no bad numbers');
      assert.ok(!/href|url\((?!#pb3)|<image|<script|https?:\/\/(?!www\.w3\.org)/.test(r[k]), tag + ' ' + k + ': no links, images or requests');
    }
    assert.ok(r.amb.length >= 1 && r.amb.length <= 10, tag + ': ambient ' + r.amb.length);
    r.amb.forEach((a) => assert.ok(['mote', 'glow', 'steam', 'bub', 'drip', 'beam', 'bulb', 'haze'].includes(a.t) && a.x >= 0 && a.x <= r.fw && a.y >= 0 && a.y <= r.fy, tag + ': ' + JSON.stringify(a)));
    const ids = (r.far + r.floor).match(/id="[^"]+"/g); assert.equal(new Set(ids).size, ids.length, tag + ': far and floor share no id');
  }
});

test('pipparade bg: no thin line crosses the HP bar rows', () => {
  for (let s = 0; s < 5; s++) for (const [w, h] of SIZES) {
    const r = B.build(s, { theme: 'light', w, h, n: 3 }), [a, b] = r.band;
    assert.ok(a < b && b < r.fy, `${s} ${w}: band ${a}-${b} above the floor ${r.fy}`);
    r.lines.forEach((y) => assert.ok(y < a - 2 || y > b + 1, `${s} ${w}: a line at ${y} in the band ${a}-${b}`));
  }
});

test('pipparade bg: the walk: far moves one spot (30%), mid one period (60%), the floor whole tiles (100%), all left', () => {
  assert.deepEqual(B.WALK, [0.3, 0.6, 1]);
  for (let s = 0; s < 5; s++) for (const [w, h] of SIZES) {
    const n = PQ.STAGES[s].waves.length, r = B.build(s, { theme: 'dark', w, h, n });
    assert.equal(r.step, Math.round(w / 2));
    assert.equal(r.fw, w + n * r.step, 'one spot per walk, the last spot fills the room');
    const D = r.step / B.WALK[0]; // the floor's travel in one walk
    assert.ok(Math.abs(D * B.WALK[1] - w) <= 1, `${s} ${w}: mid travels one period (${D * B.WALK[1]} vs ${w})`);
    assert.ok(/<svg[^>]* width="(\d+)"/.exec(r.mid)[1] == 2 * w && /<svg[^>]* width="(\d+)"/.exec(r.floor)[1] == w + r.tile, 'mid 2 periods wide, floor 1 tile more than the room');
    assert.equal(r.tile, B.TILE[s]);
  }
});

test('pipparade bg: the boss room is darker, clouds the moon and has the haze; shakes 50/75 and 1.5x, capped at 7', () => {
  const a = B.build(4, { theme: 'light', w: 368, h: 214, n: 3 }), b = B.build(4, { theme: 'light', w: 368, h: 214, n: 3, boss: true });
  assert.notEqual(a.pal.w1, b.pal.w1);
  assert.ok(!a.amb.some((x) => x.t === 'haze') && b.amb.some((x) => x.t === 'haze'));
  assert.ok(a.amb.some((x) => x.t === 'glow') && !b.amb.some((x) => x.t === 'glow'), 'the moon glows only outside the boss wave');
  assert.ok(b.amb.some((x) => x.t === 'bulb' && x.m), 'the bulb flickers in the boss wave');
  assert.deepEqual([B.SHAKE, B.BOSS_SHAKE, B.BOSS_AMP, B.AMP_CAP], [[0.25, 0.5], [0.5, 0.75], 1.5, 7]);
  assert.equal(Math.min(B.AMP_CAP, 5 * B.BOSS_AMP), 7, 'Dust Storm (5) shakes 7');
  // v1.175.0: STAGES are 25 (5 a world); bg.js still builds a room per world (0-4). The dark boss room is the Dust King's only.
  assert.ok(PQ.STAGES[24].waves[2].includes('king') && PQ.STAGES.slice(0, 24).every((st) => st.waves.every((w) => !w.includes('king'))), 'only 5.5 wave 3 is the dark boss wave');
});

test('pipparade bg: bg.js stays within 12 KB and is precached; index.html loads it before ui.js', () => {
  assert.ok(fs.statSync(FILE).size <= 12288, 'bg.js ' + fs.statSync(FILE).size + ' bytes');
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8'), html = fs.readFileSync(path.join(__dirname, '..', 'games', 'pipparade', 'index.html'), 'utf8');
  assert.ok(sw.includes("'./games/pipparade/bg.js'") && sw.includes("'./games/pipparade/bg.css'"));
  assert.ok(html.indexOf('src="bg.js"') > 0 && html.indexOf('src="bg.js"') < html.indexOf('src="ui.js"') && html.includes('href="bg.css"'));
});
