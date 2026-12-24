// Pip Climb v1.80.0 Library (games/dice/dice-lib.js): every entry comes from the game's tables and has text, the counts
// match the tables, unmet entries are '?' rows, and 'seen' is tracked and kept. Run: node --test tests/logic-library.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');
const L = require('../games/dice/dice-lib.js');

const OPEN = { clsOpen: () => true, wpOpen: () => true };
const rows = (tabs, id) => tabs.find((t) => t.id === id).groups.flatMap((g) => g.rows);
const keys = (tabs, id, pre) => rows(tabs, id).map((r) => r.key).filter((k) => k.startsWith(pre)).map((k) => k.slice(pre.length));
const WEAPONS = D.CLASSES.flatMap((k) => k.weapons);

test('Library: every entry renders text from the data, with Show all', () => {
  const tabs = L.build({ seen: {}, all: true, ...OPEN });
  assert.deepEqual(tabs.map((t) => t.id), L.TABS.map((t) => t[0]));
  for (const t of tabs) {
    assert.ok(t.groups.length, t.id + ' has groups');
    for (const r of t.groups.flatMap((g) => g.rows)) {
      assert.ok(!r.hid, r.key + ' shown with Show all');
      assert.ok(r.name && r.lines.length && r.lines.every((l) => typeof l === 'string' && l.trim().length > 1), r.key + ' has a name and text');
      assert.doesNotMatch(L.text(r), /undefined|nan\b|\[object|null/, r.key + ': ' + L.text(r).slice(0, 80));
    }
  }
  const keyList = tabs.flatMap((t) => t.groups.flatMap((g) => g.rows.map((r) => r.key)));
  assert.equal(new Set(keyList).size, keyList.length, 'keys are unique');
});

test('Library: counts match the tables', () => {
  const tabs = L.build({ seen: {}, all: true, ...OPEN });
  assert.deepEqual(keys(tabs, 'classes', 'k:').filter((k) => k !== 'hands' && k !== 'showman').sort(), D.CLASSES.map((k) => k.id).sort());
  assert.deepEqual(keys(tabs, 'classes', 'w:').sort(), WEAPONS.map((w) => w.id).sort());
  WEAPONS.filter((w) => !w.secret).forEach((w) => { const r = rows(tabs, 'classes').find((x) => x.key === 'w:' + w.id); ['A', 'B'].forEach((p) => assert.ok(r.lines.some((l) => l.startsWith('Path ' + p + ', ' + D.PATHS[w.id][p].name)), w.id + ' path ' + p)); assert.match(r.lines[0], /^\u2212: /); });
  const nonWeapon = Object.keys(D.CARDS).filter((id) => !WEAPONS.some((w) => w.id === id) && D.ARMS_BOX[3].indexOf(id) < 0);   // v1.94.0: the Spell box forms are in the Armsmaster's row
  assert.deepEqual(keys(tabs, 'cards', 'c:').sort(), nonWeapon.sort(), 'every gear card, belt item and Herbs once');
  assert.deepEqual(keys(tabs, 'arts', 'a:').sort(), Object.keys(D.ARTS).sort());
  assert.deepEqual(keys(tabs, 'arts', 'g:'), D.GIFT_IDS);
  assert.ok(rows(tabs, 'arts').find((r) => r.key === 'a:sly').tags.includes('Tap to use') && rows(tabs, 'arts').find((r) => r.key === 'g:flip').tags.includes('Tap to use'));
  assert.deepEqual(keys(tabs, 'foes', 'f:').sort(), Object.keys(D.FOES).filter((id) => id !== 'dummy').sort());
  assert.deepEqual(keys(tabs, 'foes', 'd:'), D.FD_IDS);
  assert.deepEqual(keys(tabs, 'pacts', 'p:'), M.PACTS.map((x) => x.id));
  assert.deepEqual(keys(tabs, 'pacts', 't:'), M.THREATS.map((x) => x.id));
  const nodes = M.TREES.filter((t) => t !== 'pact').concat(M.WEAPON_IDS).flatMap((t) => M.treeNodes(t).map((n) => n.id));
  assert.deepEqual(keys(tabs, 'tree', 'n:'), nodes);
  const st = rows(tabs, 'status').map((r) => r.name).join(' ');
  for (const n of ['Burn', 'Chill', 'Weak', 'Clumsy', 'Mute', 'Hex', 'Fury', 'Grudge', 'Aura', 'Mana', 'Shock', 'Grove', 'Boost']) assert.match(st, new RegExp(n), n);
  assert.ok(rows(tabs, 'status').every((r) => r.lines.some((l) => l.startsWith('From: '))), 'each status says where it comes from');
  const quests = rows(tabs, 'classes').filter((r) => r.key.startsWith('k:')).flatMap((r) => r.lines).filter((l) => l.startsWith('Quest: '));
  assert.equal(quests.length, D.QUESTS.length, 'every quest under its class');
});

test('v1.94.0 Library: the secret Armsmaster stays a ? row with Show all until it is open', () => {
  const hidden = rows(L.build({ seen: {}, all: true, clsOpen: () => true, wpOpen: (w) => !w.secret }), 'classes').find((r) => r.key === 'w:arms');
  assert.ok(hidden && hidden.hid);
  const shown = rows(L.build({ seen: {}, all: false, ...OPEN }), 'classes').find((r) => r.key === 'w:arms');
  assert.ok(!shown.hid && shown.tags.includes('Secret') && shown.lines.some((l) => /16 weapons/.test(l)));
});

test('Library: unmet entries are ? rows; seen and open entries show', () => {
  const ctx = { seen: { c: { hammer: 1 }, a: { drum: 1 }, f: { rat: 1 }, d: { ves: 1 } }, all: false, clsOpen: (k) => k.id === 'warrior', wpOpen: (w) => w.id === 'sword' };
  const tabs = L.build(ctx), get = (tab, key) => rows(tabs, tab).find((r) => r.key === key);
  assert.ok(!get('classes', 'w:sword').hid && get('classes', 'w:long').hid && get('classes', 'k:mage').hid);
  assert.match(get('classes', 'k:warrior').lines.join(' '), /Battle Drum/, 'a seen class artifact has its name');
  assert.ok(!get('cards', 'c:hammer').hid && !get('cards', 'c:shield').hid && get('cards', 'c:bomb').hid && get('cards', 'c:fan').hid, 'kit shown, Fire Sword kit hidden');
  assert.ok(!get('arts', 'a:drum').hid && get('arts', 'a:sly').hid && get('arts', 'g:flip').hid);
  assert.ok(!get('foes', 'f:rat').hid && get('foes', 'f:slime').hid && !get('foes', 'd:ves').hid && get('foes', 'd:frost').hid);
  assert.ok(!get('tree', 'n:tough1').hid && get('tree', 'n:' + M.treeNodes('mage')[0].id).hid && get('tree', 'n:' + M.treeNodes('long')[0].id).hid);
  assert.equal(L.text(get('cards', 'c:bomb')), '', 'a ? row has no text to search');
});

test('Library: seen tracking (mark, back-fill, the meta save)', () => {
  const seen = L.cleanSeen({ c: { hammer: 1, nope: 1 }, x: { a: 1 } });
  assert.deepEqual(seen, { c: { hammer: 1 }, a: {}, g: {}, f: {}, d: {} });
  const s = D.newRun('RSN-48213');
  s.offer = [{ t: 'gear', id: 'bomb' }, { t: 'art', id: 'sly' }, { t: 'hone', id: 'pair' }]; s.arts = ['drum']; s.giftOffer = ['flip']; s.gifts = ['cloak'];
  s.fight = { foe: 'moth', fd: [{ id: 'ves', v: 2, c: 4 }] };
  const n = L.mark(seen, s);
  assert.ok(n >= 9 && seen.c.sword && seen.c.torch && seen.c.bomb && seen.a.sly && seen.a.drum && seen.g.flip && seen.g.cloak && seen.f.moth && seen.d.ves);
  assert.ok(!seen.c.pair, 'a Magician hone is not a card');
  assert.equal(L.mark(seen, s), 0, 'nothing new the second time');
  s.fight = { foe: 'dummy' }; assert.equal(L.mark(seen, s), 0, 'the practice dummy is not a foe');
  const b = L.backfill(seen, { runs: [{ deck: ['net+', 'hammer'], arts: ['prism'], picks: [{ o: ['spear', 'gear:whet+', 'nope'] }], fx: [{ foe: 'golem' }, { foe: 'dummy' }] }] });
  assert.ok(b >= 4 && seen.c.net && seen.a.prism && seen.c.spear && seen.f.golem && !seen.f.dummy);
  assert.equal(L.backfill(seen, null), 0);
  const st = M.clean({ pips: 1, own: [], seen: { c: { hammer: 1, nope: 1 }, f: { rat: 1 }, z: 1 }, libAll: 1 });
  assert.deepEqual(st.seen, { c: { hammer: 1 }, a: {}, g: {}, f: { rat: 1 }, d: {} });
  assert.equal(st.libAll, true);
  assert.deepEqual(M.clean(JSON.parse(JSON.stringify(st))).seen, st.seen, 'kept through a save');
  assert.ok(!('seen' in M.clean({ pips: 1 })) && !('libAll' in M.clean({ pips: 1 })), 'an old save has neither');
});

// v1.107.1 coverage: every tag, chip, status, trait, notch, quest tag and keyword the game can show has a Library row,
// and every fight chip in dice-ui.js carries a data-lib key (lb('key')) that names an open row.
test('v1.107.1 Library coverage: each id the game defines has a row', () => {
  const tabs = L.build({ seen: {}, all: true, ...OPEN });
  const all = new Map(tabs.flatMap((t) => t.groups.flatMap((g) => g.rows.map((r) => [r.key, { r, tab: t.id }]))));
  const need = []
    .concat(Object.keys(D.TRAITS).map((id) => 'r:' + id))
    .concat(Object.keys(D.STATUS).map((id) => 's:' + id))
    .concat(Object.keys(D.NOTCHES).map((id) => 'x:' + id))
    .concat(Object.keys(D.WMODS).map((id) => 'm:' + id))
    .concat(Object.keys(D.TYPES).map((id) => 'y:' + id))
    .concat(Object.keys(D.FDICE).map((id) => 'd:' + id))
    .concat(Object.keys(D.ARTS).map((id) => 'a:' + id))
    .concat(Object.keys(D.GIFTS).map((id) => 'g:' + id))
    .concat(D.SHOP_IDS.map((id) => 's:' + id))
    .concat(M.PACTS.map((x) => 'p:' + x.id), M.THREATS.map((x) => 't:' + x.id))
    .concat(['s:Guard', 'q:open', 'k:showman', 'k:hands', 'z:misfire', 'z:finale', 'z:temper', 'z:guard', 'z:cycle', 'z:magic', 'z:locked', 'z:zone']);
  // Each quest reward: a weapon mod row, an artifact row (and its quest's own row), or Showman.
  D.QUESTS.forEach((q) => q.reward.forEach((r) => { if (r.k === 'mod') need.push('m:' + r.mod); if (r.k === 'art') need.push('a:' + r.id, 'q:' + q.id); if (r.k === 'showman') need.push('k:showman'); }));
  const missing = need.filter((k) => !all.has(k));
  assert.deepEqual(missing, [], 'no Library row for ' + missing.join(', '));
  // The new groups sit in the Statuses & tags tab, with numbers read from the tables.
  for (const k of ['r:scorn', 'r:shrug', 'r:fuse', 'r:wane', 'r:slick', 'r:windup', 'x:deep', 'x:glass', 'm:lit', 'q:open', 'y:atk', 's:hole', 's:drink']) assert.equal(all.get(k).tab, 'status', k + ' in Statuses & tags');
  assert.ok(L.text(all.get('r:scorn').r).includes(D.B3.scorn[0] + ' at most; an elite ' + D.B3.scorn[1]), 'Scorn caps from D.B3');
  assert.ok(L.text(all.get('r:windup').r).includes('wind-up n/' + D.B3.windNeed), 'Wind-Up chip from D.B3');
  assert.ok(L.text(all.get('x:twice').r).includes(D.NOTCH_GOLD + ' gold'), 'a camp notch costs D.NOTCH_GOLD');
  assert.ok(all.get('m:lit').r.tags.some((t) => /^Warrior/.test(t)) && L.text(all.get('m:lit').r).includes(D.KINDLE_WINS + ' xp'), 'Lit: the Warrior, Kindle Steel XP');
  assert.ok(L.text(all.get('s:hole').r).includes('\u2212' + D.BONE.hole), 'Bone Dice Game hole from D.BONE');
});

test('v1.107.1 Library coverage: every fight chip in the screens (ui/) opens a row', () => {
  const fs = require('fs'), path = require('path'), ui = path.join(__dirname, '../games/dice/ui');
  const files = fs.readdirSync(ui).sort(), src = files.map((f) => fs.readFileSync(path.join(ui, f), 'utf8')).join('\n');
  const tabs = L.build({ seen: {}, all: true, ...OPEN });
  const keyset = new Set(tabs.flatMap((t) => t.groups.flatMap((g) => g.rows.filter((r) => !r.hid).map((r) => r.key))));
  const chipLines = files.flatMap((f) => fs.readFileSync(path.join(ui, f), 'utf8').split('\n').map((l, i) => [l, f + ':' + (i + 1)])).filter(([l]) => /class="(st|fx)-chip|h \+= chip\(/.test(l) && !/chip = function/.test(l));
  assert.ok(chipLines.length >= 30, 'found the chip lines: ' + chipLines.length);
  const bare = chipLines.filter(([l]) => !/lb\('/.test(l)).map(([, n]) => 'ui/' + n);
  assert.deepEqual(bare, [], 'chips with no lb(key)');
  const used = [...src.matchAll(/lb\('([^']+)'\)/g)].map((m) => m[1]);
  const bad = used.filter((k) => !keyset.has(k));
  assert.deepEqual(bad, [], 'lb keys with no Library row');
  // The foe tip's Library button: each trait, the guard and the Bitter Crown.
  assert.ok(/data-lib="' \+ \(id === 'guard' \? 's:Guard' : id === 'crown' \? 't:crown' : 'r:' \+ id\)/.test(src), 'the foe tip names its row');
  assert.ok(keyset.has('s:Guard') && keyset.has('t:crown') && D.TRAIT_IDS.every((id) => keyset.has('r:' + id)));
});
