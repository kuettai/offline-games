// Pip Star Crew cut-scenes and portraits, in node (no browser): every scene `cut` id exists, every art id a cut uses
// resolves to an SVG, every fx type exists, keys are in time order, stills sit inside the scene, the combo rule, the
// player size budget, and every hero portrait draws all five poses. Dev-only, not shipped.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const G = path.join(ROOT, 'games/rpg');
const D = require('../games/rpg/scenario/star/index.js').data;
globalThis.RPGArt = require('../games/rpg/art/kit.js');
const page = fs.readFileSync(path.join(ROOT, 'games/pipstarcrew/index.html'), 'utf8');
// Load the page's art, portrait, player and cut files in page order (they register on globalThis).
const files = [...page.matchAll(/src="\.\.\/rpg\/((?:scenario\/star\/art|scenario\/star\/cuts|art)\/[^"]+|ui\/cut-player\.js)"/g)].map((m) => m[1]).filter((f) => f !== 'art/kit.js');
for (const f of files) require(path.join(G, f));
const A = globalThis.RPGStarArt, R = globalThis.RPGCutScenes, Cut = globalThis.RPGCut;
const Rule = require('../games/rpg/ui/cuts.js');

function art(id) { const k = id.split(':'), p = k[0].split('.'); const f = A[p[0]] && A[p[0]][p[1]]; return f ? f(k[1]) : null; }

test('every story scene cut exists, and the eight ch1-6 cut-scenes are wired', () => {
  const used = Object.keys(D.scenes).filter((s) => D.scenes[s].cut);
  for (const s of used) assert.ok(R[D.scenes[s].cut], s + ' names a missing cut ' + D.scenes[s].cut);
  assert.deepStrictEqual(used.map((s) => s + '=' + D.scenes[s].cut).sort(),
    ['c3_drawing=drawingMemory', 'c3_wyrm=wyrmReveal', 'c5_titan=titanReveal', 'c6_calm=gardenEnding', 'c6_core=hushReveal', 'goggles=gogglesMemory', 'queen=queenReveal', 'roots=golemReveal']);
});

test('each combo in the book has a manga burst', () => {
  for (const c of Object.keys(D.combos)) assert.ok(R['combo_' + c], 'combo_' + c);
});

test('cut-scene data: art resolves, fx exist, keys in order, stills inside, aria and style set', () => {
  for (const id of Object.keys(R)) {
    const S = R[id];
    assert.strictEqual(S.id, id);
    assert.ok(S.w === 390 && S.h === 693 && S.len > 2 && S.len <= 11, id + ' size / length');
    assert.ok(S.out > 0, id + ' ends on ink');
    assert.ok(['anime', 'stop'].includes(S.style), id + ' style');
    assert.ok(typeof S.aria === 'string' && S.aria.length > 20, id + ' aria');
    assert.ok(S.stills.length >= 1 && S.stills.every((t) => t >= 0 && t < S.len), id + ' stills');
    let fxLayers = 0;
    for (const L of S.layers) {
      if (L.fx) {
        fxLayers++;
        for (const e of L.fx) {
          assert.ok(Cut.fx[e.type], id + ' fx ' + e.type);
          assert.ok(e.still == null || (e.still >= e.from && e.still <= e.to), id + '/' + L.id + ' fx still inside from..to');   // none = drawn at the still's own time
        }
        continue;
      }
      const ids = [L.art].concat((L.keys || []).map((k) => k[1].art).filter(Boolean));
      for (const a of ids) { const s = art(a); assert.ok(s && s.indexOf('<svg') === 0, id + '/' + L.id + ' art ' + a); assert.ok(!/https?:/.test(s.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '')), a + ' no URLs'); }
      const ks = (L.keys || []).map((k) => k[0]);
      assert.deepStrictEqual(ks, ks.slice().sort((a, b) => a - b), id + '/' + L.id + ' keys in time order');
    }
    assert.ok(fxLayers <= 2, id + ' at most 2 fx canvases');
    assert.ok(S.layers.length <= 14, id + ' at most 14 layers');
  }
});

test('combo rule: Always plays every time, First time only (the default) plays until seen', () => {
  assert.strictEqual(Rule.combo(undefined, false), true);
  assert.strictEqual(Rule.combo(undefined, true), false);
  assert.strictEqual(Rule.combo('always', true), true);
  assert.strictEqual(Rule.combo('first', false), true);
  assert.strictEqual(Rule.combo('first', true), false);
});

test('player under 10 KB; cut and portrait files under 40 KB; no outside URLs', () => {
  assert.ok(fs.statSync(path.join(G, 'ui/cut-player.js')).size < 10240);
  for (const f of ['ui/cuts.js', 'art/portrait.js', 'scenario/star/art/portraits.js', 'scenario/star/art/cuts.js', 'scenario/star/cuts/ch1.js',
    'scenario/star/cuts/ch2.js', 'scenario/star/cuts/ch3.js', 'scenario/star/cuts/ch5.js', 'scenario/star/cuts/ch6.js', 'scenario/star/art/cuts2.js',
    'scenario/star/cuts/combos.js', 'css/cut.css']) {
    const t = fs.readFileSync(path.join(G, f), 'utf8');
    assert.ok(t.length < 40960, f + ' size');
    assert.ok(!/https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(t), f + ' outside URL');
  }
});

test('style A portraits: five heroes, five poses each, distinct; unknown pose falls back to flat', () => {
  const heroes = ['kip', 'oda', 'bex', 'lumo', 'rook'], poses = ['flat', 'smile', 'sad', 'open', 'mad'];
  for (const h of heroes) {
    const seen = new Set();
    for (const p of poses) { const s = A.portrait[h](p); assert.ok(s.indexOf('<svg') === 0 && s.indexOf('viewBox="0 0 96 120"') > 0, h + ' ' + p); seen.add(s.replace(/pm\d+/g, 'pm')); }
    assert.strictEqual(seen.size, 5, h + ' has five different faces');
    assert.strictEqual(A.portrait[h]('nope').replace(/pm\d+/g, 'pm'), A.portrait[h]('flat').replace(/pm\d+/g, 'pm'));
  }
  // guests and people keep their old faces
  assert.ok(!A.portrait.mara && A.face.mara);
});
