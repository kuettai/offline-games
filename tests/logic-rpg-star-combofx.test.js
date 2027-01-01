// Pip Star Crew combo effects, in node (no browser): every combo has one effect and every effect a combo, timings in
// range, each drawing runs for every progress step with finite numbers only and draws the same picture for the same
// progress, the player's pure rules (on/off, targets, covered), file sizes, no outside URLs, precache, and only the
// Star Crew page loads them. Dev-only, not shipped.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const D = require('../games/rpg/scenario/star/index.js').data;
const X = require('../games/rpg/scenario/star/art/combo-fx.js');
const Rule = require('../games/rpg/ui/combo-fx.js');

// a fake 2D context that records every call and throws on a number that is not finite
function fakeCtx(log) {
  const g = { globalAlpha: 1 };
  return new Proxy(g, {
    get(t, k) {
      if (k in t) return t[k];
      if (typeof k !== 'string') return undefined;
      return (...a) => { a.forEach((x) => { if (typeof x === 'number' && !Number.isFinite(x)) throw new Error(k + ' got ' + x); }); log.push(k + '(' + a.map((x) => typeof x === 'number' ? x.toFixed(2) : String(x)).join(',') + ')'); };
    },
    set(t, k, v) { if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(k + ' = ' + v); t[k] = v; log.push(k + '=' + v); return true; }
  });
}
const box = (x, y, w, h) => ({ x, y, w, h });
const VIEWS = [
  { W: 386, H: 300, s: 386 / 390, foes: [box(107, 30, 172, 218), box(6, 90, 97, 184), box(282, 80, 100, 170)], heroes: [box(15, 258, 78, 104), box(110, 258, 78, 104), box(200, 258, 78, 104), box(292, 268, 78, 104)], from: [box(15, 258, 78, 104), box(292, 268, 78, 104)] },
  { W: 316, H: 260, s: 316 / 390, foes: [box(88, 30, 140, 186)], heroes: [box(12, 237, 64, 85), box(239, 247, 64, 85)], from: [box(12, 237, 64, 85)] },
  { W: 316, H: 260, s: 316 / 390, foes: [], heroes: [], from: [] }
];

test('every combo has its own effect, and every effect a combo', () => {
  assert.deepStrictEqual(Object.keys(X.fx).sort(), Object.keys(D.combos).sort());
});

test('timings: 0.6-1.2 s, hit and still inside the effect, shake -1 or inside', () => {
  for (const [id, F] of Object.entries(X.fx)) {
    assert.ok(F.len >= 600 && F.len <= 1200, id + ' len ' + F.len);
    assert.ok(F.hit > 0 && F.hit < 1, id + ' hit');
    assert.ok(F.still > 0 && F.still < 1, id + ' still');
    assert.ok(F.shake === -1 || (F.shake >= 0 && F.shake < 1), id + ' shake');
  }
});

test('each drawing runs at every step with finite numbers, draws at its still, and is a pure function of progress', () => {
  for (const [id, F] of Object.entries(X.fx)) {
    VIEWS.forEach((v, vi) => {
      for (let i = 0; i <= 50; i++) F.draw(fakeCtx([]), i / 50, v);
      const a = [], b = [];
      F.draw(fakeCtx(a), F.still, v); F.draw(fakeCtx(b), F.still, v);
      assert.deepStrictEqual(a, b, id + ' same still twice');
      if (vi === 0) assert.ok(a.filter((x) => /^(fill|stroke|fillRect|fillText|strokeText)\(/.test(x)).length > 3, id + ' draws something at its still');
    });
  }
});

test('player rules: on unless off; targets follow the combo and its area hits; covered events', () => {
  assert.strictEqual(Rule.on(undefined), true);
  assert.strictEqual(Rule.on('on'), true);
  assert.strictEqual(Rule.on('off'), false);
  const ev = [{ t: 'spend' }, { t: 'combo', id: 'icegale', foe: 2 }, { t: 'area', id: 'icegale', foe: 1 }, { t: 'ko', foe: 1 }, { t: 'area', id: 'icegale', foe: 3 },
    { t: 'combo', id: 'sunlance', foe: 3 }, { t: 'area', id: 'icegale', foe: 4 }];
  assert.deepStrictEqual(Rule.targets(ev, 1), [2, 1, 3]);
  assert.deepStrictEqual(Rule.targets(ev, 5), [3]);
  const nap = [{ t: 'combo', id: 'naptime', sleep: 2 }, { t: 'ko', foe: 1, left: true }, { t: 'ko', foe: 2, left: true }];
  assert.deepStrictEqual(Rule.targets(nap, 0), [1, 2]);
  assert.deepStrictEqual(Rule.targets([{ t: 'combo', id: 'safehaven', haven: true }, { t: 'heal', target: 'kip', combo: 'safehaven' }], 0), []);
  const done = { icegale: true };
  assert.strictEqual(Rule.covered({ t: 'area', id: 'icegale' }, done), true);
  assert.strictEqual(Rule.covered({ t: 'heal', combo: 'icegale' }, done), true);
  assert.strictEqual(Rule.covered({ t: 'area', id: 'starfall' }, done), false);
  assert.strictEqual(Rule.covered({ t: 'hit' }, done), false);
});

test('files under 40 KB, no outside URLs, in the precache, loaded by Star Crew only', () => {
  const files = ['games/rpg/ui/combo-fx.js', 'games/rpg/scenario/star/art/combo-fx.js', 'games/rpg/css/combo-fx.css'];
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const f of files) {
    const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.ok(t.length < 40960, f + ' size ' + t.length);
    assert.ok(!/https?:\/\//.test(t), f + ' outside URL');
    assert.ok(sw.includes("'./" + f + "'"), f + ' in the sw.js precache');
  }
  const star = fs.readFileSync(path.join(ROOT, 'games/pipstarcrew/index.html'), 'utf8');
  for (const f of files) assert.ok(star.includes(f.replace('games/', '../')), 'Star Crew loads ' + f);
  for (const g of ['pipribbon', 'pipknights24']) {
    const p = path.join(ROOT, 'games', g, 'index.html');
    if (fs.existsSync(p)) assert.ok(!/combo-fx/.test(fs.readFileSync(p, 'utf8')), g + ' does not load combo effects');
  }
});
