// Looks contrast (skins L1 step 3, LOOKS-RULES.md section 5): each look's own variables against the look's own
// surface, in light and (where the game has it) dark. App chrome (--line on --card and the like) is not checked here:
// that is the High contrast build's test. Also: every color-mix() in a look file has a plain colour before it, and
// the generated card backs match BACKS. Run: node --test tests/logic-looks-contrast.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

// Every rule of a css file: { sel, vars: { '--x': 'value' } } (comments dropped).
function rules(f) {
  const css = read(f).replace(/\/\*[\s\S]*?\*\//g, ''), out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const vars = {};
    m[2].split(';').forEach((d) => { const i = d.indexOf(':'); if (i > 0 && /^\s*--/.test(d)) vars[d.slice(0, i).trim()] = d.slice(i + 1).trim(); });
    out.push({ sel: m[1].trim().replace(/\s+/g, ' '), vars });
  }
  return out;
}
// The variables a look sets: its light block, then its dark block on top (dark: true).
function look(f, sel, dsel, dark) {
  const v = {};
  rules(f).forEach((r) => { if (r.sel === sel || (dark && r.sel === dsel)) Object.assign(v, r.vars); });
  // the dark block wins over the light one, whatever the file order
  if (dark) rules(f).forEach((r) => { if (r.sel === dsel) Object.assign(v, r.vars); });
  return v;
}
function hex(c) {
  c = String(c).trim();
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
  if (m) { let h = m[1]; if (h.length === 3) h = h.split('').map((x) => x + x).join(''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); }
  m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(c);
  if (m) return [+m[1], +m[2], +m[3]];
  return null;
}
function lum(rgb) { const c = rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function ratio(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
// The solid colours in a value: a plain colour, or the stops of a gradient.
function colours(v) { return (String(v).match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgb\([^)]*\)/gi) || []).map(hex).filter(Boolean); }

// [file, light selector, dark selector (or ''), [[fg var, bg var, bar, what]]]. The bars are LOOKS-RULES.md 5:
// text 4.5, lines / pieces / marks 3.
const D = (s) => ':root[data-theme="dark"] ' + s;
const H = (s) => 'html[data-theme="dark"].' + s.replace(/^html\./, '');
const LOOKS = [
  ['games/xiangqi/xiangqi-looks.css', '.xq.pc-lantern', D('.xq.pc-lantern'), [['--pc-ink', '--pc-a-fill', 4.5, 'gold ink on a red disc'], ['--pc-ink', '--pc-b-fill', 4.5, 'gold ink on a black disc']]],
  ['games/xiangqi/xiangqi-looks.css', '.xq.bd-dryplain', D('.xq.bd-dryplain'), [['--bd-line', '--bd-a', 3, 'lines on the board']]],
  ['games/xiangqi/xiangqi-looks.css', '.xq.bd-lantern', D('.xq.bd-lantern'), [['--bd-line', '--bd-a', 3, 'lines on the board'], ['--bd-ink', '--bd-a', 3, 'river words']]],
  ['games/xiangqi/xiangqi-modern.css', '.xq.bd-meadow', D('.xq.bd-meadow'), [['--bd-line', '--bd-a', 3, 'lines on the board']]],
  ['games/mancala/mancala-looks.css', '.sow.bd-stone', D('.sow.bd-stone'), [['--bd-ink', '--bd-a', 4.5, 'counts on the slab'], ['--pc-a-fill', '--bd-pit', 3, 'seeds in a pit']]],
  ['css/looks6.css', 'html.lk-tiles-wood', H('lk-tiles-wood'), [['--tl-fg', '--tl-bg', 4.5, 'letters on a tile'], ['--tl-fg', '--tl-grain', 4.5, 'letters on the grain']]],
  ['css/looks6.css', 'html.lk-paper-chalk', H('lk-paper-chalk'), [['--pp-given', '--pp-bg', 4.5, 'given digits'], ['--pp-user', '--pp-bg', 4.5, 'your digits']]],
  ['css/looks9.css', 'html.lk-field-orchard', '', [['--grass-d', '--grass', 3, 'the field edge']]],
  ['css/looks9.css', 'html.lk-field-paddy', '', [['--grass-d', '--grass', 3, 'the field edge']]],
  ['css/looks9.css', 'html.lk-field-seaside', '', [['--grass-d', '--grass', 3, 'the field edge']]],
  ['css/looks9.css', 'html.lk-field-mandarin', '', [['--grass-d', '--grass', 3, 'the field edge']]],
  ['css/look-row.css', ':root', '[data-theme="dark"]', [['--lk-gold', '#card', 3, 'the Ready ring'], ['--lk-gold-t', '#card', 4.5, 'Claim and Today']]]
];
// Known gaps from before the rules (same pixels in step 3, so not changed yet; LOOKS-RULES.md 5 "Known gaps").
// Each may only get better. Fix the look, then drop its line here: the test fails while a fixed gap is still listed.
const KNOWN = {
  '.xq.pc-lantern: gold ink on a red disc': 2.89, '.xq.pc-lantern dark: gold ink on a red disc': 2.89,
  '.xq.bd-meadow: lines on the board': 2.38, '.sow.bd-stone: seeds in a pit': 2.89, 'back gold light': 2.06, 'back gold dark': 2.65
};
function gap(bad, key, r, bar) {
  if (key in KNOWN) { if (r + 0.005 < KNOWN[key]) bad.push(key + ' got worse: ' + r.toFixed(2)); else if (r >= bar) bad.push(key + ' passes now: drop it from KNOWN'); return; }
  if (r < bar) bad.push(key + ' ' + r.toFixed(2) + ' < ' + bar);
}
const CARD = { light: '#f8f8f6', dark: '#1c1c1b' };   // css/common.css --card: the surface the Looks rows sit on

test('each look passes its contrast bars, light and dark', () => {
  const bad = [];
  LOOKS.forEach(([f, sel, dsel, pairs]) => [false, true].forEach((dark) => {
    if (dark && !dsel) return;
    const v = look(f, sel, dsel, dark);
    pairs.forEach(([a, b, bar, what]) => {
      const fa = colours(v[a]), fb = b === '#card' ? [hex(CARD[dark ? 'dark' : 'light'])] : colours(v[b]);
      assert.ok(fa.length && fb.length, f + ' ' + sel + ': ' + a + ' and ' + b + ' are set' + (dark ? ' (dark)' : ''));
      // every stop against every stop: the worst pair must pass
      let worst = 99;
      fa.forEach((x) => fb.forEach((y) => { worst = Math.min(worst, ratio(x, y)); }));
      gap(bad, sel + (dark ? ' dark' : '') + ': ' + what, worst, bar);
    });
  }));
  assert.deepStrictEqual(bad, []);
});

test('card backs: the motif on the back, 3 : 1, light and dark; css/card-backs.css matches BACKS', () => {
  const { BACKS } = require('../js/collect-art6.js');
  const bad = [];
  Object.entries(BACKS).forEach(([n, x]) => {
    [['light', x.a, x.b], ['dark', x.da, x.db]].forEach(([t, a, b]) => gap(bad, 'back ' + n + ' ' + t, ratio(hex(a), hex(b)), 3));
  });
  assert.deepStrictEqual(bad, []);
  const css = read('css/card-backs.css');
  Object.entries(BACKS).forEach(([n, x]) => {
    assert.ok(css.includes('html.lk-back-' + n + ' { --cb-a: ' + x.a + ';'), n + ': in css/card-backs.css (run node tools/card-backs-css.js)');
    assert.ok(css.includes('html[data-theme="dark"].lk-back-' + n + ' { --cb-a: ' + x.da + ';'), n + ' dark: in css/card-backs.css');
  });
});

const FILES = ['css/look-row.css', 'css/card-backs.css', 'css/looks6.css', 'css/looks8.css', 'css/looks9.css', 'games/chess/chess-looks.css',
  'games/gomoku/gomoku-looks.css', 'games/mancala/mancala-looks.css', 'games/animalchess/animalchess-looks.css', 'games/xiangqi/xiangqi-looks.css', 'games/xiangqi/xiangqi-modern.css'];

test('every color-mix() in a look file has a plain colour in the line before it', () => {
  FILES.forEach((f) => {
    const css = read(f).replace(/\/\*[\s\S]*?\*\//g, '');
    const re = /([a-z-]+)\s*:\s*[^;{}]*color-mix\(/gi;
    let m;
    while ((m = re.exec(css))) {
      const before = css.slice(Math.max(0, css.lastIndexOf('{', m.index)), m.index);
      assert.ok(new RegExp('(^|[;{\\s])' + m[1] + '\\s*:').test(before), f + ': ' + m[1] + ' with color-mix() needs a plain ' + m[1] + ' first');
    }
  });
});

test('a look sets variables, and its night block sets variables only (LOOKS-RULES.md 3)', () => {
  // The look files moved in step 3: a dark-theme rule on a look class holds custom properties only.
  ['games/chess/chess-looks.css', 'games/gomoku/gomoku-looks.css', 'games/mancala/mancala-looks.css'].forEach((f) => {
    rules(f).filter((r) => /data-theme="dark"/.test(r.sel)).forEach((r) => {
      const body = read(f).replace(/\/\*[\s\S]*?\*\//g, '').split(r.sel)[1].split('}')[0];
      body.split(';').map((d) => d.trim()).filter(Boolean).forEach((d) => assert.ok(/^\{?\s*--/.test(d), f + ': ' + r.sel + ' sets only variables, not ' + d.slice(0, 40)));
    });
  });
});

test('High contrast rule: js/look-row.js draws the default look under html[data-contrast="more"]', () => {
  const src = read('js/look-row.js');
  assert.match(src, /data-contrast'\) === 'more'/);
  assert.match(src, /plain\(\) \? short\(r\.def\)/);
  assert.match(read('games/xiangqi/xiangqi-ui.js'), /OGLookRow\.plain\(\)\) \{ pcs = 'trad'; bdv = 'paper'; \}/);
});
