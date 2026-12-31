// Pip Knights24 contract guard (OWNER: integrator). Ids unique, frozen API present, page loads exactly the k24
// files in order, no inline script / style, sizes, and the shared RPG untouched by loading k24 (Star / Ribbon safe).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const K = path.join(ROOT, 'games/rpg/k24');

const API = ['k24Add', 'k24IdsMore', 'k24Damage', 'k24Reach', 'k24Rows', 'k24StepUp', 'k24RuneSlots', 'k24Attach', 'k24RuneUses',
  'k24SpellOpen', 'k24UniteState', 'k24UniteCd', 'k24UniteCast', 'k24DuelStart', 'k24DuelTell', 'k24DuelRound', 'k24DuelGrit',
  'k24Party', 'k24SetParty', 'k24Split', 'k24Rejoin', 'k24CatchUp', 'k24SmithCost', 'k24SmithUp', 'k24GearSlots', 'k24Equip',
  'k24HeroStats', 'k24StartFight', 'k24PlayRound', 'k24ArmyStart', 'k24ArmySquadInfo', 'k24ArmyNearPowers', 'k24ArmyReach',
  'k24ArmyTargets', 'k24ArmyPreview', 'k24ArmyMove', 'k24ArmyAttack', 'k24ArmyCast', 'k24ArmyFoePhase', 'k24ArmyPlan',
  'k24ArmyEnd', 'k24CanJoin', 'k24SeatHint', 'k24SeatCount', 'k24BondsLit', 'k24IsNight', 'k24StopShown', 'k24PlaceGone',
  'k24BackVisits'];

test('loading k24 changes no shared RPG function', () => {
  const base = require('../games/rpg/engine/rpg.js');
  const before = Object.fromEntries(Object.keys(base).map((k) => [k, base[k]]));
  require('../games/rpg/k24/index.js');
  for (const k of Object.keys(before)) assert.strictEqual(base[k], before[k], 'k24 changed RPG.' + k);
  for (const k of Object.keys(base)) if (!(k in before)) assert.ok(k.startsWith('k24'), 'k24 added a non-k24 name: ' + k);
});

test('frozen API names exist', () => {
  const RPG = require('../games/rpg/k24/index.js');
  for (const n of API) assert.strictEqual(typeof RPG[n], 'function', n);
});

test('ids: no id listed twice in one list; seats are 24', () => {
  const RPG = require('../games/rpg/k24/index.js');
  for (const [k, list] of Object.entries(RPG.k24Ids)) assert.strictEqual(new Set(list).size, list.length, k);
  assert.strictEqual(RPG.k24Ids.seats.length, 24);
  assert.strictEqual(RPG.k24Ids.chapters.filter((c) => /^ch\d$/.test(c)).length, 9);
});

test('k24Damage shape: Unite example from UNITE.md is 63', () => {
  const RPG = require('../games/rpg/k24/index.js');
  const r = RPG.k24Damage({ atk: 0 }, { def: 8 }, { kind: 'unite', atkSum: 42, mult: 1.6 });
  assert.strictEqual(r.dmg, 63);
  assert.ok(Array.isArray(r.steps));
  assert.ok(RPG.k24Damage({ atk: 1 }, { def: 99 }, {}).dmg >= 1);
});

test('play.html loads exactly the k24 files, in order, and no inline script or style', () => {
  const { FILES, CSS } = require('../games/rpg/k24/files.js');
  const html = fs.readFileSync(path.join(ROOT, 'games/pipknights24/play.html'), 'utf8');
  const tags = [...html.matchAll(/<script[^>]*src="\.\.\/rpg\/k24\/([^"]+)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(tags, FILES);
  const css = [...html.matchAll(/<link[^>]*href="\.\.\/rpg\/k24\/([^"]+)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(css, CSS);
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/.test(html), 'inline script');
  assert.ok(!/<style/.test(html) && !/ style="/.test(html), 'inline style');
  assert.ok(!/js\/link|passport/i.test(html), 'play.html must not load link or Passport code');
  for (const f of FILES.concat(CSS)) assert.ok(fs.existsSync(path.join(K, f)), f);
});

test('code files stay under 80 KB (data files exempt)', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(K)) if (/\.(js|css)$/.test(f) && !/\/data\//.test(f)) assert.ok(fs.statSync(f).size < 80 * 1024, f);
});

test('Star Crew and Ribbon pages load no k24 file', () => {
  for (const g of ['pipstarcrew', 'pipribbon']) {
    const html = fs.readFileSync(path.join(ROOT, 'games', g, 'index.html'), 'utf8');
    assert.ok(!/rpg\/k24\//.test(html), g);
  }
});
