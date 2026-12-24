// Bug Path tower tags (v1.176.0, design offline-apps-design/bug-path-2/tower-filter): the filter on Pick your towers.
// Tags come from the towers' data and the threat chips' rules (games/bugpath/tags.js); this pins them so a data change
// that moves a tag is seen, checks AND filtering, and that the page loads and precaches the file.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const BP = require('../games/bugpath/tags.js');
const ROOT = path.join(__dirname, '..');

const WANT = {
  slow: 'glue sprinkler factory sugar candle fan barrel',
  fly: 'pin lamp sling mirror fan sniper rod barrel',
  boss: 'glue stamp flytrap trap sniper rod',
  shell: 'ink lamp stamp sling flytrap tack trap torch sniper rod',
  crowd: 'ink lamp sling pepper torch rod',
  hide: 'pin lamp',
  heal: 'ink flytrap factory pepper',
  far: 'lamp sling sniper rod',
  wet: 'lamp sprinkler sling mirror rod barrel',
  fire: 'candle torch',
  zap: 'lamp mirror rod',
  gold: 'honey'
};

test('bugpath tags: 6-10 tags, each with a word, an icon and words to say', () => {
  const IC = require('../games/bugpath/ui/icons.js');
  assert.ok(BP.TAGS.length >= 6 && BP.TAGS.length <= 12);   // (combo-balance: + Fire, Lightning)
  for (const t of BP.TAGS) assert.ok(t.id && t.name && t.say && IC.I[t.ic], 'tag ' + t.id);
  assert.deepStrictEqual(BP.TAGS.map((t) => t.id), Object.keys(WANT));
});

test('bugpath tags: derived from the data, the same every load (pinned table)', () => {
  for (const id of Object.keys(WANT)) assert.strictEqual(BP.ORDER.filter((k) => BP.towerTags(k).includes(id)).join(' '), WANT[id], id);
  for (const k of BP.ORDER) assert.ok(BP.towerTags(k).length >= 1, k + ' has a tag');
  // a copy, not the store
  const a = BP.towerTags('lamp'); a.push('x'); assert.ok(!BP.towerTags('lamp').includes('x'));
  // the threat chips agree: a Shells / Hidden / Healers tag is a tower the chip counts as an answer
  for (const [id, chip] of [['shell', 'shell'], ['hide', 'hide'], ['heal', 'heal']]) {
    const ok = BP.KIT_AID.find((c) => c.k === chip).ok;
    for (const k of BP.ORDER) if (ok(k, {})) assert.ok(BP.towerTags(k).includes(id), k + ' ' + id);
  }
});

test('bugpath tags: filterTags is AND, keeps the order, none picked = all', () => {
  assert.deepStrictEqual(BP.filterTags(BP.ORDER, []), BP.ORDER);
  assert.deepStrictEqual(BP.filterTags(BP.ORDER), BP.ORDER);
  assert.deepStrictEqual(BP.filterTags(BP.ORDER, ['slow', 'fly']), ['fan', 'barrel']);
  assert.deepStrictEqual(BP.filterTags(BP.ORDER, ['boss', 'fly']), ['sniper', 'rod']);
  assert.deepStrictEqual(BP.filterTags(['tack', 'pin', 'ink'], ['shell']), ['tack', 'ink']);
  assert.deepStrictEqual(BP.filterTags(BP.ORDER, ['gold', 'fly']), []);
  assert.deepStrictEqual(BP.filterTags(BP.ORDER, ['fly', 'boss']), BP.filterTags(BP.ORDER, ['boss', 'fly']));
  for (const a of BP.TAGS) for (const b of BP.TAGS) {
    const both = BP.filterTags(BP.ORDER, [a.id, b.id]);
    assert.deepStrictEqual(both, BP.filterTags(BP.filterTags(BP.ORDER, [a.id]), [b.id]));
  }
});

test('bugpath tags: the page loads tags.js after the rules (logic/) and before the UI; sw.js precaches it', () => {
  const html = fs.readFileSync(path.join(ROOT, 'games/bugpath/index.html'), 'utf8');
  const at = (f) => html.indexOf('src="' + f + '"');
  assert.ok(at('tags.js') > at('logic/step.js') && at('tags.js') < at('ui/screens.js'));
  assert.ok(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes("'./games/bugpath/tags.js'"));
});
