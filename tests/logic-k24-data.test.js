// Pip Knights24 data (games/rpg/k24/data/) tests (OWNER: K5): shapes per CONTRACT.md sec 4, ids, references.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D, IDS = RPG.k24Ids;
const STATS = ['hp', 'atk', 'def', 'aim', 'dodge', 'will', 'spd'];
const fighters = Object.keys(D.heroes).filter((h) => D.heroes[h].fight);
const inSome = (id) => ['items', 'armor', 'accs', 'mats', 'runes'].some((t) => D[t][id]);

test('heroes: all 26 ids, contract shape, reach / row / grow', () => {
  assert.deepStrictEqual(Object.keys(D.heroes).sort(), IDS.heroes.slice().sort());
  for (const [id, h] of Object.entries(D.heroes)) {
    for (const s of STATS) assert.ok(typeof h[s] === 'number' && h[s] >= 0, id + '.' + s);
    assert.ok(['S', 'M', 'L'].includes(h.reach), id);
    assert.ok(['front', 'back'].includes(h.row), id);
    assert.ok(typeof h.shield === 'boolean' && [1, 2].includes(h.accs), id);
    for (const g of ['hp', 'atk', 'def', 'spd']) assert.ok(h.grow[g] > 0, id + ' grow.' + g);
    assert.ok(['heavy', 'light', 'robe'].includes(h.wear), id);
  }
  // fighters in ids.js fight; the rest do not
  assert.deepStrictEqual(fighters.sort(), IDS.fighters.slice().sort());
});

test('fixed runes: each hero rune exists and is fixed to that hero', () => {
  for (const [id, h] of Object.entries(D.heroes)) if (h.rune) {
    assert.ok(D.runes[h.rune], id + ' rune ' + h.rune);
    assert.strictEqual(D.runes[h.rune].fixed, id);
  }
  for (const r of ['heartwood', 'kilnmark', 'inkmoon', 'pathmark', 'oathsteel', 'nightblood', 'ironclasp', 'voidknot']) assert.ok(D.runes[r].fixed, r);
});

test('weapons: one fixed weapon per fighter, 17 levels, atk rises, mats exist', () => {
  assert.deepStrictEqual(Object.keys(D.weapons).sort(), fighters.slice().sort());
  for (const [id, w] of Object.entries(D.weapons)) {
    assert.strictEqual(w.lv.length, 17, id);
    assert.strictEqual(w.reach, D.heroes[id].reach, id + ' reach matches hero');
    for (let n = 1; n < w.lv.length; n++) {
      assert.ok(w.lv[n].atk > w.lv[n - 1].atk, id + ' lv ' + n);
      assert.ok(Object.keys(w.lv[n].mats).length > 0, id + ' lv ' + n + ' mats');
      for (const m of Object.keys(w.lv[n].mats)) assert.ok(D.mats[m], id + ' mat ' + m);
    }
  }
  const T = RPG.k24Tune;
  assert.strictEqual(Object.keys(D.smiths).length, T.smithCap.length);
});

test('runes: spells have 4 levels with known targets; attach states a %; field has text', () => {
  const TGT = ['foe1', 'foeRow', 'foeAll', 'ally1', 'allyRow', 'allyAll', 'self'];
  assert.deepStrictEqual(Object.keys(D.runes).sort(), IDS.runes.slice().sort());
  for (const [id, r] of Object.entries(D.runes)) {
    assert.ok(['spell', 'attach', 'field'].includes(r.kind), id);
    if (r.kind === 'spell') {
      assert.strictEqual(r.levels.length, 4, id);
      for (const L of r.levels) assert.ok(TGT.includes(L.target) && L.name, id + ' ' + L.name);
      if (r.open) assert.strictEqual(r.open.length, 4);
      if (r.early) assert.strictEqual(r.early.levels.length, 4);
    }
    if (r.kind === 'attach') assert.ok(r.pct > 0 && /%/.test(r.text) && ['weapon', 'body'].includes(r.on), id);
    if (r.kind === 'field') assert.ok(r.text && r.effect, id);
    assert.ok(r.price >= 0, id);
  }
  for (const s of ['ember', 'brook', 'gust', 'stone', 'thorn', 'lamp']) assert.strictEqual(D.runes[s].fixed, null, s);
});

test('unites: the 12 of UNITE.md, members fight, rows name members, cd follows tune bands', () => {
  assert.deepStrictEqual(Object.keys(D.unites).sort(), IDS.unites.slice().sort());
  const REACH = ['S1', 'front1', 'any1', 'frontAll', 'backAll', 'all', 'party'];
  for (const [id, u] of Object.entries(D.unites)) {
    assert.ok(u.heroes.length >= 2 && u.heroes.length <= 3, id);
    for (const h of u.heroes) assert.ok(D.heroes[h] && D.heroes[h].fight, id + ' ' + h);
    assert.deepStrictEqual(Object.keys(u.rows).sort(), u.heroes.slice().sort(), id);
    assert.ok(REACH.includes(u.reach), id);
    assert.ok(u.mult >= 0, id);
    if (u.mult >= 1) assert.strictEqual(u.cd, RPG.k24UniteCd(u.mult), id + ' cd');
    else assert.ok(u.cd === 'once' || u.cd >= 2, id);
    if (u.down === 'once') assert.strictEqual(u.cd, 'once', id);
  }
  assert.strictEqual(D.unites.twobanners.cd, 'once');
  assert.strictEqual(D.unites.twobanners.mult, 2.5);
});

test('foes and bosses: every listed id is defined, contract shape, drops exist, no weapon drops', () => {
  for (const id of IDS.foes.concat(IDS.bosses)) assert.ok(D.foes[id], 'foe ' + id);
  for (const [id, f] of Object.entries(D.foes)) {
    for (const s of STATS.concat(['lv', 'gold', 'exp'])) assert.ok(typeof f[s] === 'number' && f[s] >= 0, id + '.' + s);
    assert.ok(['front', 'back'].includes(f.row) && ['S', 'M', 'L'].includes(f.reach), id);
    assert.ok(f.moves.length >= 1 && f.moves.every((m) => m.name && m.power >= 0 && ['hero', 'row', 'all', 'self', 'allies'].includes(m.target)), id);
    assert.deepStrictEqual(f.drop, D.drops[id].map((d) => d.id), id);
    for (const d of D.drops[id]) {
      assert.ok(inSome(d.id), id + ' drop ' + d.id);
      assert.ok(!D.weapons[d.id] && d.pct > 0 && d.pct <= 100, id + ' drop ' + d.id);
    }
    assert.ok(f.ai && f.home.length, id);
  }
});

test('bosses: chapter, group, target band, phases from full HP down', () => {
  assert.deepStrictEqual(Object.keys(D.bosses).sort(), IDS.bosses.slice().sort());
  for (const [id, b] of Object.entries(D.bosses)) {
    assert.strictEqual(b.foe, id);
    assert.ok(IDS.chapters.includes(b.chapter), id);
    assert.ok(/_boss2?$/.test(b.group), id);
    assert.ok(b.target[0] >= 0 && b.target[0] < b.target[1] && b.target[1] <= 1, id);
    assert.strictEqual(b.phases[0].at, 1, id);
    for (let i = 1; i < b.phases.length; i++) assert.ok(b.phases[i].at < b.phases[i - 1].at, id);
    for (const a of b.adds) assert.ok(D.foes[a], id + ' add ' + a);
  }
});

test('items, armor, accs, mats: shapes; every mat has a source; shops sell only real non-weapon ids', () => {
  for (const [id, it] of Object.entries(D.items)) assert.ok(it.price >= 0 && ['hero', 'party', 'none'].includes(it.target) && typeof it.battle === 'boolean', id);
  for (const [id, a] of Object.entries(D.armor)) {
    assert.ok(['head', 'body', 'shield'].includes(a.slot) && a.def > 0 && a.price > 0, id);
    if (a.who) for (const h of a.who) assert.ok(D.heroes[h], id);
  }
  for (const [id, a] of Object.entries(D.accs)) {
    assert.ok(a.price > 0 && a.mods, id);
    if (a.pct != null) assert.ok(a.pct > 0 && /%/.test(a.text), id);
  }
  for (const [id, m] of Object.entries(D.mats)) assert.ok(m.price > 0 && m.from.length > 0, id);
  for (const [id, s] of Object.entries(D.shops)) {
    const all = [s.sells].concat(s.later.map((l) => l.add));
    for (const part of all) for (const [t, ids] of Object.entries(part)) for (const x of ids) assert.ok(D[t][x], id + ' ' + t + '.' + x);
  }
});

test('foe levels sit in their chapter band (DESIGN 2.3)', () => {
  const BAND = { ch1: [1, 5], ch2: [5, 9], ch3: [9, 14], ch4: [14, 19], ch5: [19, 24], ch6: [24, 29], ch7: [29, 34], ch8: [34, 39], ch9: [39, 45], void: [22, 29] };
  for (const b of Object.values(D.bosses)) {
    const [lo, hi] = BAND[b.chapter];
    assert.ok(b.lvAt >= lo && b.lvAt <= hi, b.foe + ' lvAt ' + b.lvAt);
  }
});
