// Pip Knights24 towns (RPG-RULES.md rule 3): every town place has its own look (layout + palette), no two share
// either, and the town screen opens in node (a tiny fake DOM below) with its doors, shop lines and inn.
const test = require('node:test');
const assert = require('node:assert');

// ---- a tiny fake DOM: just what K24UI.h, the town screen and its helpers touch ----
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.attrs = {}; this.className = ''; this.ev = {}; this._text = ''; this.innerHTMLv = '';
    const self = this, props = {};
    this.style = { setProperty(k, v) { props[k] = v; }, removeProperty(k) { delete props[k]; }, getPropertyValue(k) { return props[k] || ''; }, props };
    this.classList = { add(...c) { const s = new Set(self.className.split(/\s+/).filter(Boolean)); c.forEach((x) => s.add(x)); self.className = [...s].join(' '); },
      remove(...c) { self.className = self.className.split(/\s+/).filter((x) => x && !c.includes(x)).join(' '); },
      contains(c) { return self.className.split(/\s+/).includes(c); } };
  }
  get firstChild() { return this.children[0] || null; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(e, f) { (this.ev[e] = this.ev[e] || []).push(f); }
  removeEventListener() {}
  click() { (this.ev.click || []).forEach((f) => f({ preventDefault() {} })); }
  focus() {}
  set textContent(v) { this.children = []; this._text = String(v); }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
  set innerHTML(v) { this.children = []; this._text = ''; this.innerHTMLv = String(v); }
  get innerHTML() { return this.innerHTMLv; }
  matches(sel) {
    return sel.split(',').some((one) => {
      const s = one.trim(), tag = s.match(/^[a-z0-9]+/i), cls = s.match(/\.[\w-]+/g) || [], at = [...s.matchAll(/\[([\w-]+)(?:="?([^"\]]*)"?)?\]/g)];
      if (tag && tag[0].toUpperCase() !== this.tagName) return false;
      if (!cls.every((c) => this.classList.contains(c.slice(1)))) return false;
      return at.every((m) => (m[2] === undefined ? m[1] in this.attrs : this.attrs[m[1]] === m[2]));
    });
  }
  querySelectorAll(sel) { const out = []; const walk = (e) => e.children.forEach((c) => { if (c instanceof El) { if (c.matches(sel)) out.push(c); walk(c); } }); walk(this); return out; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
const main = new El('main'); main.className = 'k24-main';
globalThis.document = { createElement: (t) => new El(t), createTextNode: (t) => { const e = new El('#text'); e.textContent = t; return e; },
  getElementById: (id) => (id === 'k24' ? main : null), body: new El('body'), addEventListener() {}, removeEventListener() {},
  readyState: 'loading', documentElement: new El('html') };
if (!globalThis.addEventListener) globalThis.addEventListener = () => {};   // page files hook DOMContentLoaded when a document exists

const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
const K24UI = require('../games/rpg/k24/ui/screens.js');
for (const f of require('../games/rpg/k24/ui/files.js')) require('../games/rpg/k24/ui/' + f);

const TOWNS = ['lowferry', 'ringmoot', 'coppersteps', 'reedwick', 'milldowns', 'bramblewick', 'tallowmarket', 'fencauseway', 'mineroad'];

test('every town place has a look; no two share a layout or a palette', () => {
  const lay = new Set(), pal = new Set();
  for (const p of TOWNS) {
    const L = K24UI.townLooks[p];
    assert.ok(L, p + ' has a look');
    assert.strictEqual(K24UI.townLook(p), L);
    assert.strictEqual(typeof K24UI.townLayouts[L.layout], 'function', p + ' layout ' + L.layout + ' has a renderer');
    assert.notStrictEqual(L.layout, 'plain', p);
    assert.ok(!lay.has(L.layout), p + ' layout ' + L.layout + ' is shared'); lay.add(L.layout);
    const key = ['bg', 'card', 'ink', 'accent'].map((k) => L.palette[k]).join();
    assert.ok(!pal.has(key), p + ' palette is shared'); pal.add(key);
    assert.ok(!pal.has(L.palette.bg + '|bg'), p + ' background is shared'); pal.add(L.palette.bg + '|bg');
    for (const k of ['bg', 'card', 'ink', 'accent', 'mute', 'a', 'b']) assert.match(L.palette[k], /^#[0-9a-f]{6}$/i, p + ' ' + k);
    for (const k of ['talk', 'shop', 'inn']) assert.ok(L.doors[k], p + ' door ' + k);
    assert.match(L.scene, /^<svg [^>]*aria-hidden="true"/, p + ' scene');
    assert.ok(!/<script|on\w+=|href|url\(/i.test(L.scene), p + ' scene is plain SVG');
  }
  assert.strictEqual(K24UI.townLook('nowhere').layout, 'plain');
});

test('every town stop in the world opens a place with a look', () => {
  for (const b of Object.keys(D.boards)) {
    const B = D.boards[b];
    for (const s of Object.keys(B.stops || {})) {
      const V = B.stops[s], kinds = [V.kind, V.clasp && V.clasp.kind];
      if (!kinds.some((k) => ['town', 'inn', 'shop'].includes(k))) continue;
      const place = V.place || B.place;
      assert.ok(K24UI.townLooks[place], b + '.' + s + ' -> ' + place + ' has no town look');
    }
  }
});

// luminance contrast of two #rrggbb colours (WCAG)
function lum(hex) { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function ratio(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
test('town palettes stay readable: ink and mute on the page and cards, light text on the accent', () => {
  for (const p of TOWNS) {
    const P = K24UI.townLooks[p].palette;
    assert.ok(ratio(P.ink, P.bg) >= 7, p + ' ink/bg'); assert.ok(ratio(P.ink, P.card) >= 7, p + ' ink/card');
    assert.ok(ratio(P.mute, P.bg) >= 4.5, p + ' mute/bg ' + ratio(P.mute, P.bg).toFixed(2)); assert.ok(ratio(P.mute, P.card) >= 4.5, p + ' mute/card');
    assert.ok(ratio('#fff8ec', P.accent) >= 4.5, p + ' button text on accent ' + ratio('#fff8ec', P.accent).toFixed(2));
  }
});

test('the town screen opens in node for each town: palette vars, its layout, three labelled doors, and cleans up', () => {
  K24UI.st = K24UI.demo(D, 'ch3'); K24UI.slot = -1;
  for (const p of TOWNS) {
    const L = K24UI.townLooks[p];
    for (const tab of ['talk', 'shop', 'inn']) {
      K24UI.go('town', { place: p, tab });
      assert.ok(main.classList.contains('k24-town') && main.classList.contains('k24-town-' + p) && main.classList.contains('tl-lay-' + L.layout), p);
      assert.strictEqual(main.style.getPropertyValue('--paper'), L.palette.bg, p + ' palette on the root');
      assert.strictEqual(main.style.getPropertyValue('--red'), L.palette.accent);
      const nav = main.querySelector('[role="tablist"]');
      assert.ok(nav && nav.classList.contains('tl-' + L.layout), p + ' nav ' + L.layout);
      const doors = main.querySelectorAll('[role="tab"]');
      assert.deepStrictEqual(doors.map((d) => d.getAttribute('data-tab')).sort(), ['inn', 'shop', 'talk'], p);
      assert.deepStrictEqual(doors.filter((d) => d.getAttribute('aria-selected') === 'true').map((d) => d.getAttribute('data-tab')), [tab], p);
      for (const d of doors) assert.match(d.getAttribute('aria-label'), new RegExp('^(Talk|Shop|Inn): ' + '.+'), p);
      assert.ok(main.querySelector('[data-book]'), p + ' Book button');
      assert.ok(main.querySelector('.tl-scene'), p + ' scene');
      const txt = main.textContent;
      assert.ok(txt.includes('Back to the road'), p + ' back');
      if (tab === 'inn') { assert.ok(txt.includes('Rest the night') && txt.includes(K24UI.innCost(D, K24UI.st) + ' g'), p + ' inn cost'); assert.ok(txt.includes('Save')); }
      if (tab === 'shop') assert.ok(txt.includes('You have'), p + ' shop');
      if (tab === 'talk') assert.ok(txt.includes('People here'), p + ' talk');
    }
  }
  // a door tap moves to that tab at the same place; leaving the town takes its colours off the shared root
  K24UI.go('town', { place: 'milldowns', tab: 'talk' });
  main.querySelector('[data-tab="shop"]').click();
  assert.ok(main.querySelector('[data-tab="shop"][aria-selected="true"]') && main.classList.contains('k24-town-milldowns'));
  K24UI.go('town', { place: 'nowhere' });
  assert.ok(main.classList.contains('tl-lay-plain') && main.querySelector('.k24-tabs'), 'unknown place: the plain look');
  assert.strictEqual(main.style.getPropertyValue('--paper'), '', 'no palette left from the last town');
  assert.deepStrictEqual(Object.keys(main.style.props), []);
});

test('shop rows explain items with the Book line (rule 2); a stop shop id is used when D.shops has it', () => {
  const st = K24UI.demo(D, 'ch3');
  const rows = K24UI.shopRows(D, st, 'lowferry');
  assert.ok(rows.length);
  for (const r of rows) assert.strictEqual(r.line, K24UI.itemInfo(D, r.id).short || r.line, r.id);
  assert.ok(rows.filter((r) => r.kind === 'items').every((r) => r.line === K24UI.itemInfo(D, r.id).short && r.line));
  K24UI.st = st;
  const shop = Object.keys(D.shops)[1];
  K24UI.go('town', { place: 'lowferry', tab: 'shop', shop });
  const want = K24UI.shopRows(D, st, shop).map((r) => r.name);
  const got = main.querySelectorAll('.k24-shop-row').map((r) => r.querySelector('b').textContent);
  assert.deepStrictEqual(got, want);
});
