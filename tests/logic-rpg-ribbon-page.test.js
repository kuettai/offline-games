// The Pip Ember & Ribbon page (games/pipribbon/index.html): engine tags match RPG.PARTS, data tags are the base files
// plus the chapters on the page so far (PLAY) in index.js order (the rest stay in the repo), the art load order
// (SCENARIO-KIT 3h: kit, portrait, cut player, theme, then scenario art), the dusk look and light mode only, the
// linked-games scripts, every file the page loads is precached, and the page builds a scenario with no ch3 map.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const S = require('../games/rpg/scenario/ribbon/index.js');

const ROOT = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(ROOT, 'games/pipribbon/index.html'), 'utf8');
const srcs = [...page.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
const PLAY = 7;   // chapters on the page now

test('engine tags match RPG.PARTS; data tags are the base files and the chapters on the page in index.js order', () => {
  assert.deepStrictEqual(srcs.filter((s) => s.startsWith('../rpg/engine/')).map((s) => s.slice(14)), RPG.PARTS);
  const rb = srcs.filter((s) => s.startsWith('../rpg/scenario/ribbon/')).map((s) => s.slice(23));
  const chs = Array.from({ length: PLAY }, (x, i) => i + 1).map((n) => require('../games/rpg/scenario/ribbon/ch' + n + '/files.js'));
  assert.deepStrictEqual(rb.filter((f) => /^(ch\d\/)?ids\.js$/.test(f)), S.IDS.slice(0, PLAY + 1));
  assert.deepStrictEqual(rb.filter((f) => !/^(art|cuts)\//.test(f) && !/ids\.js$/.test(f) && f !== 'ribbon.js'), S.FILES.slice(0, 5 + chs.reduce((n, c) => n + c.FILES.length, 0)));
  assert.deepStrictEqual(rb.filter((f) => /^art\//.test(f)), S.ART.slice(0, 5 + chs.reduce((n, c) => n + c.ART.length, 0)));
  assert.deepStrictEqual(rb.filter((f) => /^cuts\//.test(f)), S.CUTS.slice(0, PLAY));
  assert.ok(rb.indexOf('ribbon.js') > rb.indexOf(chs[PLAY - 1].FILES[chs[PLAY - 1].FILES.length - 1]) && rb.indexOf('ribbon.js') < rb.indexOf(chs[0].CUTS[0]), 'ribbon.js after the data, before the cuts');
});

test('load order: kit, portrait and the cut player before the theme; the theme before any scenario art; ui last', () => {
  const at = (s) => srcs.indexOf(s);
  assert.ok(at('../rpg/art/kit.js') < at('../rpg/art/portrait.js') && at('../rpg/art/portrait.js') < at('../rpg/ui/cut-player.js'));
  assert.ok(at('../rpg/ui/cut-player.js') < at('../rpg/scenario/ribbon/art/theme.js'));
  const art = srcs.filter((s) => s.startsWith('../rpg/scenario/ribbon/art/'));
  assert.strictEqual(art[0], '../rpg/scenario/ribbon/art/theme.js');
  assert.ok(at('../rpg/ui/boot.js') > at('../rpg/scenario/ribbon/ribbon.js') && at('hooks.js') > at('../rpg/ui/boot.js'));
  ['fight-steps.js', 'moves.js'].forEach((u) => assert.ok(at('../rpg/ui/' + u) > 0, u));
});

test('the page: dusk look, light mode only, the linked-games scripts like every game page, no outside URL, every file precached', () => {
  assert.match(page, /<html lang="en" class="rpg2" data-theme-only="light">/);
  assert.match(page, /href="\.\.\/rpg\/css\/rpg2\.css"/);
  const star = fs.readFileSync(path.join(ROOT, 'games/pipstarcrew/index.html'), 'utf8'), tail = (h) => h.slice(h.indexOf('js/app.js'));
  assert.strictEqual(tail(page), tail(star), 'app, mail, link-data, link and the other link scripts: the same tags as Pip Star Crew');
  assert.doesNotMatch(page.replace('http://www.w3.org/2000/svg', ''), /https?:\/\//);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const refs = [...page.matchAll(/(?:src|href)="(\.\.\/rpg\/[^"]+|hooks\.js)"/g)].map((m) => m[1].startsWith('../rpg/') ? './games/rpg/' + m[1].slice(7) : './games/pipribbon/' + m[1]);
  ['./games/pipribbon/', './games/pipribbon/index.html'].concat(refs).forEach((f) => assert.ok(sw.includes("'" + f + "'"), f + ' is precached'));
});

test('the page builds with the chapters on it only: no next map after the last, so it ends on "More chapters soon!"', () => {
  const ribbon = require('../games/rpg/scenario/ribbon/ribbon.js');
  const rb = srcs.filter((s) => s.startsWith('../rpg/scenario/ribbon/')).map((s) => s.slice(23));
  const ids = ribbon.mergeIds(rb.filter((f) => /ids\.js$/.test(f)).map((f) => require('../games/rpg/scenario/ribbon/' + f)));
  const def = ribbon.build(rb.filter((f) => !/^(art|cuts)\//.test(f) && !/ids\.js$/.test(f) && f !== 'ribbon.js').map((f) => require('../games/rpg/scenario/ribbon/' + f)), ids);
  const D = def.data;
  assert.deepStrictEqual(Object.keys(D.maps), Array.from({ length: PLAY }, (x, i) => 'ch' + (i + 1)));
  assert.strictEqual(def.save, 'og.pipribbon.v1');
  assert.strictEqual(D.text.endText, 'More chapters soon!');   // shown only when the last chapter on the page has no credits
  const st = RPG.newGame(D, 'page');
  st.map = { id: 'ch' + PLAY, at: D.maps['ch' + PLAY].start, seen: {}, won: {} };
  assert.strictEqual(RPG.nextMap(D, st), null);
  assert.ok(fs.readFileSync(path.join(ROOT, 'games/rpg/ui/town.js'), 'utf8').includes('id="end-more"'));
});
