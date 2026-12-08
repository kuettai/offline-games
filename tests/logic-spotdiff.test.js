// Spot the Difference logic: the level maker (500 seeds per theme: 5-7 differences, Halftone 5-6, at least
// 4 kinds, circles never overlap, nothing leaves the picture, changes only on big enough objects, same seed =
// same level), codes, taps, stars, the Daily, save/load, the drawing (every kind and theme draws, both
// pictures differ only where a difference is), menu + Stats + precache + size.
// Run: node --test tests/logic-spotdiff.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const S = require('../games/spotdiff/spotdiff.js');

const ROOT = path.join(__dirname, '..');
const N = 500;

test('spotdiff: 8 themes, 4 in each style', () => {
  assert.equal(S.THEME_LIST.length, 8);
  assert.deepEqual(Object.keys(S.THEMES).sort(), S.THEME_LIST.slice().sort());
  for (const st of ['ink', 'ht']) assert.equal(S.THEME_LIST.filter((t) => S.THEMES[t].style === st).length, 4, st);
  for (const t of S.THEME_LIST) for (const z of S.THEMES[t].zones) for (const k of z.kinds) assert.ok(S.K[k], t + ': kind ' + k);
});

test('spotdiff: ' + N + ' seeds per theme make fair levels', () => {
  for (const t of S.THEME_LIST) {
    const st = S.STYLES[S.THEMES[t].style];
    for (let seed = 1; seed <= N; seed++) {
      const lv = S.makeLevel(t, seed), at = t + '-' + seed;
      assert.ok(lv, at + ' makes a level');
      const n = lv.diffs.length;
      assert.ok(n >= st.diffs[0] && n <= st.diffs[1] && n >= 5 && n <= 7, at + ': ' + n + ' differences');
      assert.ok(new Set(lv.diffs.map((d) => d.type)).size >= 4, at + ': 4 kinds');
      assert.equal(new Set(lv.diffs.map((d) => d.id)).size, n, at + ': one change an object');
      const rings = [];
      for (const d of lv.diffs) {
        assert.equal(d.rings.length, d.type === 'move' ? 2 : 1, at + ': rings of ' + d.type);
        for (const r of d.rings) rings.push(S.ringBox(r));
        const it = lv.left[d.id], b = S.box(it);
        assert.ok(b.w * b.h >= st.area, at + ': big enough to change');
        if (d.type === 'flip') assert.ok(S.K[it.kind].asym, at + ': flip only on a kind that looks flipped');
        if (d.type === 'recolour') assert.ok(d.col && d.col !== it.col, at + ': a new colour');
      }
      for (let i = 0; i < rings.length; i++) {
        assert.ok(rings[i].x > -6 && rings[i].x + rings[i].w < S.W + 6, at + ': circle inside');
        for (let j = i + 1; j < rings.length; j++) assert.ok(!S.overlap(rings[i], rings[j]), at + ': circles ' + i + ', ' + j + ' do not overlap');
      }
      for (const side of [lv.left, lv.right]) {
        for (const it of side) { const b = S.box(it); assert.ok(b.x >= 3.9 && b.x + b.w <= S.W - 3.9 && b.y >= 1.9 && b.y + b.h <= S.H + 1, at + ': ' + it.kind + ' inside'); }
      }
      // The second picture = the first with only the differences changed.
      const gone = lv.diffs.filter((d) => d.type === 'remove').map((d) => d.id);
      assert.equal(lv.right.length, lv.left.length - gone.length, at + ': removed');
      for (const r of lv.right) {
        const l = lv.left[r.id], d = lv.diffs.find((x) => x.id === r.id);
        const same = r.x === l.x && r.y === l.y && r.s === l.s && r.col === l.col && r.flip === l.flip && r.kind === l.kind && r.seed === l.seed;
        assert.equal(same, !d, at + ': object ' + r.id + (d ? ' changed by ' + d.type : ' unchanged'));
      }
    }
  }
});

test('spotdiff: same seed = same level; seeds and themes differ', () => {
  for (const t of S.THEME_LIST) {
    assert.deepEqual(S.makeLevel(t, 42), S.makeLevel(t, 42));
    assert.notDeepEqual(S.makeLevel(t, 42).left, S.makeLevel(t, 43).left);
  }
  // pinned: if the maker changes, saved codes would open other pictures
  const k = S.makeLevel('kitchen', 1);
  assert.equal(k.code, 'kitchen-0001');
  assert.equal(JSON.stringify(k.diffs.map((d) => d.type)), JSON.stringify(S.makeLevel('kitchen', 1).diffs.map((d) => d.type)));
  assert.equal(S.makeLevel('kitchen', 0), null);
  assert.equal(S.makeLevel('kitchen', 10000), null);
  assert.equal(S.makeLevel('moon', 1), null);
  assert.ok(S.makeLevel('cafe', 9999));
});

test('spotdiff: codes', () => {
  assert.deepEqual(S.parseCode('park-0123'), { theme: 'park', seed: 123, code: 'park-0123' });
  assert.equal(S.parseCode(' Park 123 ').code, 'park-0123');
  assert.equal(S.parseCode('Caf\u00e9-7').code, 'cafe-0007');
  for (const bad of ['', 'park', 'park-0', 'park-10000', 'moon-1', 'park-12a', null]) assert.equal(S.parseCode(bad), null, String(bad));
});

test('spotdiff: taps hit a difference (either spot of a move), not elsewhere', () => {
  const lv = S.makeLevel('beach', 2203);
  lv.diffs.forEach((d, i) => { for (const r of d.rings) assert.equal(S.hitTest(lv, r.cx, r.cy), i); });
  let miss = 0;
  for (let x = 2; x < S.W; x += 7) for (let y = 2; y < S.H; y += 7) {
    const i = S.hitTest(lv, x, y);
    if (i < 0) { miss++; continue; }
    const ok = lv.diffs[i].rings.some((r) => ((x - r.cx) / r.rx) ** 2 + ((y - r.cy) / r.ry) ** 2 <= 1.15);
    assert.ok(ok, 'hit only inside a circle');
  }
  assert.ok(miss > 1000, 'most of the picture is not a difference');
});

test('spotdiff: stars and par', () => {
  const lv = S.makeLevel('kitchen', 5);
  assert.equal(lv.par, 20 * lv.diffs.length);
  assert.equal(S.makeLevel('market', 5).par, 25 * S.makeLevel('market', 5).diffs.length);
  assert.equal(S.stars(lv.par * 1000, lv.par), 3);
  assert.equal(S.stars(lv.par * 1000 + 1, lv.par), 2);
  assert.equal(S.stars(lv.par * 2000, lv.par), 2);
  assert.equal(S.stars(lv.par * 2000 + 1, lv.par), 1);
});

test('spotdiff: Daily from the date, every theme over a year', () => {
  assert.deepEqual(S.daily('2026-12-08'), S.daily('2026-12-08'));
  const seen = new Set();
  const d0 = new Date(2026, 0, 1);
  for (let i = 0; i < 365; i++) {
    const k = S.dayKey(new Date(2026, 0, 1 + i)), d = S.daily(k);
    assert.ok(S.makeLevel(d.theme, d.seed), k);
    seen.add(d.theme);
  }
  assert.equal(seen.size, 8);
  assert.equal(S.dayKey(d0), '2026-01-01');
});

test('spotdiff: save and load', () => {
  assert.deepEqual(S.readSave(null), S.blankSave());
  assert.deepEqual(S.readSave('{bad'), S.blankSave());
  assert.deepEqual(S.readSave({ v: 2 }), S.blankSave());
  const sv = S.blankSave(), lv = S.makeLevel('park', 3);
  assert.equal(S.clear(sv, lv, 1000, null), 3);
  assert.equal(sv.next.park, 4);
  assert.equal(sv.best['park-0003'], 3);
  S.clear(sv, lv, lv.par * 3000, null);
  assert.equal(sv.best['park-0003'], 3, 'keeps the best');
  S.clear(sv, S.makeLevel('park', 1), 1000, null);
  assert.equal(sv.next.park, 4, 'an older picture does not move the theme back');
  S.clear(sv, S.makeLevel('cafe', 77), 1000, '2026-12-08');
  assert.equal(sv.days['2026-12-08'], 3);
  assert.equal(sv.next.cafe, undefined, 'the Daily does not move a theme on');
  assert.equal(S.cleared(sv), 3);
  assert.equal(S.cleared(sv, 'park'), 2);
  sv.cur = { code: 'park-0004', day: null, found: [0, 2], t: 12345, wrong: 2, hints: 1 };
  const back = S.readSave(JSON.stringify(sv));
  assert.deepEqual(back, sv);
  // mends bad parts
  const bad = S.readSave({ v: 1, best: { 'park-0003': 2, 'moon-1': 3, 'park-3': 3, 'kitchen-0001': 9 }, next: { park: 5, moon: 2, cafe: -1 }, days: { x: 1, '2026-01-02': 2 },
    cur: { code: 'park-0004', found: [0, 0, 1, 99, 1.5, -1], t: 1e12, wrong: -3, hints: 'x' } });
  assert.deepEqual(bad.best, { 'park-0003': 2 });
  assert.deepEqual(bad.next, { park: 5 });
  assert.deepEqual(bad.days, { '2026-01-02': 2 });
  assert.deepEqual(bad.cur, { code: 'park-0004', day: null, found: [0, 1], t: 864e5, wrong: 0, hints: 0 });
  assert.equal(S.readSave({ v: 1, cur: { code: 'moon-0001', found: [] } }).cur, null);
  const all = S.makeLevel('park', 4).diffs.map((d, i) => i);
  assert.equal(S.readSave({ v: 1, cur: { code: 'park-0004', found: all } }).cur, null, 'a finished picture is not in progress');
});

function loadArt() {
  const ctx = { Math, Object, Array, String, Number, JSON };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/vendor/rough.min.js'), 'utf8') + '\nthis.rough = rough;', ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'games/spotdiff/spotdiff.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'games/spotdiff/spotdiff-art.js'), 'utf8'), ctx);
  return ctx;
}

test('spotdiff: every kind and theme draws; pictures are a fair size', () => {
  const ctx = loadArt(), A = ctx.SpotDiffArt, SD = ctx.SpotDiff;
  for (const k of Object.keys(SD.K)) assert.equal(typeof A.D[k], 'function', 'draws ' + k);
  for (const t of SD.THEME_LIST) assert.equal(typeof A.BG[t], 'function', 'backdrop ' + t);
  for (const t of SD.THEME_LIST) {
    let kb = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const lv = SD.makeLevel(t, seed), L = A.panelSVG(lv, 'L', 'a'), R = A.panelSVG(lv, 'R', 'b');
      assert.ok(/^<svg[\s\S]*<\/svg>$/.test(L) && !/NaN|undefined/.test(L + R), t + seed + ' clean SVG');
      assert.equal((L.match(/class="hit"/g) || []).length, lv.diffs.length);
      assert.notEqual(L.replace(/aria-label="a" data-side="L"/, ''), R.replace(/aria-label="b" data-side="R"/, ''));
      assert.equal(A.panelSVG(lv, 'L', 'a'), L, 'same picture each time');
      kb += (L.length + R.length) / 1024;
    }
    assert.ok(kb / 10 < 220, t + ': ' + (kb / 10).toFixed(0) + ' KB of SVG a level');
  }
});

test('spotdiff: in the menu, Stats and the offline list, small, no outside addresses', () => {
  const Menu = require('../js/menu.js');
  const g = Menu.GAMES.find((x) => x.id === 'spotdiff');
  assert.ok(g && g.group === 'pics' && g.daily && g.name === 'Spot the Difference');
  assert.ok(Menu.DEFAULT_MINE.indexOf('spotdiff') < 0, 'not put in My games');
  assert.deepEqual(g.open(() => ({ v: 1, cur: { code: 'park-0012', found: [1], t: 65000 } })), { code: 'Park 12', time: '01:05' });
  assert.deepEqual(g.open(() => ({ v: 1, cur: { code: 'cafe-0012', day: '2026-12-08', found: [], t: 3000 } })), { code: 'Daily', time: '00:03' });
  assert.equal(g.open(() => ({ v: 1, cur: { code: 'park-0012', found: [], t: 0 } })), null, 'nothing played: no Continue');
  assert.equal(g.open(() => null), null);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const f of ['', 'index.html', 'spotdiff.css', 'spotdiff.js', 'spotdiff-art.js', 'spotdiff-ui.js']) assert.ok(sw.includes(`'./games/spotdiff/${f}'`), 'precached: ' + f);
  assert.ok(sw.includes("'./js/vendor/rough.min.js'"));
  const html = fs.readFileSync(path.join(ROOT, 'games/spotdiff/index.html'), 'utf8');
  assert.ok(html.includes('../../js/vendor/rough.min.js'), 'uses the one vendored Rough.js');
  assert.ok(!fs.existsSync(path.join(ROOT, 'games/spotdiff/rough.min.js')), 'no second copy');
  const stats = fs.readFileSync(path.join(ROOT, 'js', 'stats.js'), 'utf8');
  assert.ok(stats.includes("id: 'spotdiff'"));
  const dir = path.join(ROOT, 'games', 'spotdiff');
  let size = 0;
  for (const f of fs.readdirSync(dir)) {
    const txt = fs.readFileSync(path.join(dir, f), 'utf8');
    size += Buffer.byteLength(txt);
    if (f !== 'README.md') assert.ok(!/https?:\/\//.test(txt.replace(/'http:\/\/www\.w3\.org\/2000\/svg'/g, '')), f + ' has no outside address');
  }
  assert.ok(size < 120 * 1024, 'size ' + size);
});
