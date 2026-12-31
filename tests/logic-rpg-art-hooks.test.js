// The shared art hooks (ENGINE-NEEDS art 1-3): RPGArt.theme, RPGPortrait.theme with the curse / sleep poses, layer x
// and p[5] pose filters, and the cut player's ink. Each look loads in its own vm, so the Star look is checked untouched.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const G = path.join(__dirname, '../games/rpg');

function load(files) {
  const ctx = {}; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  files.forEach((f) => vm.runInContext(fs.readFileSync(path.join(G, f), 'utf8'), ctx, { filename: f }));
  return ctx;
}
const BASE = ['art/kit.js', 'art/portrait.js'];

test('RPGArt.theme: ink, line, extrusion and flat tone change the drawings; without it the kit draws as before', () => {
  const a = load(BASE), b = load(BASE);
  const s0 = a.RPGArt.sh('M0 0h10v10z', '#fff', { tex: 'h', band: [0, 0, 5, 5] }) + a.RPGArt.tube('M0 0 L5 5', '#0f0', 4) + a.RPGArt.wrap('0 0 1 1', '');
  assert.match(s0, /#1f1c4d/);
  assert.match(s0, /translate\(3 3\)/);
  assert.match(s0, /stroke-width="9"/, 'tube outline w + 5');
  b.RPGArt.theme({ ink: '#3d2233', sw: 2, ex: 0.6, exInk: '#3d2233', exOp: 0.28, tone: { col: '#3d2233', op: 0.14 }, P: { lemon: '#f3bf55' } });
  const s1 = b.RPGArt.sh('M0 0h10v10z', '#fff', { tex: 'h', band: [0, 0, 5, 5] }) + b.RPGArt.wrap('0 0 1 1', '');
  assert.doesNotMatch(s1, /#1f1c4d/);
  assert.match(s1, /opacity="0\.28"/);
  assert.match(s1, /fill-opacity="0\.14"/, 'hatch becomes a flat tone');
  assert.strictEqual(b.RPGArt.P.lemon, '#f3bf55');
  assert.strictEqual(b.RPGArt.N, '#3d2233');
});

test('RPGPortrait: Ribbon theme, curse and sleep poses, layer x over the face, p[5] shows a part only in its poses', () => {
  const c = load(BASE.concat(['scenario/ribbon/art/theme.js', 'scenario/ribbon/art/cast.js']));
  const A = c.RPGRibbonArt, soren = A.face.soren || A.portrait.soren;
  const calm = soren('flat'), curse = soren('curse');
  [calm, curse, A.face.queen('sleep')].forEach((s) => assert.match(s, /^<svg [^>]*viewBox="0 0 96 120"/));
  assert.match(curse, /#ff7a1a/, 'the ember shows in curse');
  assert.ok(curse.length > calm.length, 'curse-only parts (p[5]) are drawn only in curse');
  assert.doesNotMatch(calm, /M35 44 l3 3 l-1 3 l3 2/, 'the layer-x ember crack is a curse part');
  assert.match(curse, /M35 44 l3 3 l-1 3 l3 2/);
  assert.notStrictEqual(A.face.queen('sleep'), A.face.queen('flat'));
  // the theme is on: plum ink, no navy outline on the portrait
  assert.doesNotMatch(calm, /stroke="#1f1c4d"/);
  // the cut player reads the scenario's ink
  c.RPGCutInk = '#3d2233';
  vm.runInContext(fs.readFileSync(path.join(G, 'ui/cut-player.js'), 'utf8'), c);
  assert.ok(c.RPGCut && c.RPGCut.play);
  assert.doesNotMatch(fs.readFileSync(path.join(G, 'ui/cut-player.js'), 'utf8'), /RPGStarArt/, 'no Star fallback in the shared player');
});
