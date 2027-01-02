// The loot screen's look (games/rpg/engine/loot-look.js, rpg-loot-variety DESIGN.md): tiers, chest and banner by
// source, moments order and cap, the two scenario switches (on when missing), leftovers and stage art that exist.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const RPG = require('../games/rpg/engine/rpg.js');
const GAMES = { star: require('../games/rpg/scenario/star/index.js').data, ribbon: require('../games/rpg/scenario/ribbon/index.js').data };
const artSrc = (g) => {
  const dir = path.join(ROOT, 'games/rpg/scenario', g, 'art'), out = [];
  (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.js')) out.push(fs.readFileSync(p, 'utf8')); } })(dir);
  return out.join('\n');
};
const LOOT_ART = fs.readFileSync(path.join(ROOT, 'games/rpg/art/loot-art.js'), 'utf8');
const st = (D, o) => Object.assign({ party: Object.keys(D.heroes).slice(0, 3), heroes: {}, map: { id: Object.keys(D.maps)[0] }, dg: null }, o || {});

test('every drop gets a tier: potions and junk plain, key items key, grade r/e gear rare, other gear gear', () => {
  for (const [g, D] of Object.entries(GAMES)) {
    for (const [id, I] of Object.entries(D.items)) assert.strictEqual(RPG.lootTier(D, id), I.key ? 'key' : 'plain', g + ' ' + id);
    for (const [id, G] of Object.entries(D.gear)) assert.strictEqual(RPG.lootTier(D, id), G.grade === 'r' || G.grade === 'e' ? 'rare' : 'gear', g + ' ' + id);
  }
});

test('chest and banner by source; a town job gets a tag; a boss a crown', () => {
  const D = GAMES.star, S = st(D);
  const k = (src) => { const L = RPG.lootLook(D, S, src, { items: [] }, []); return L.chest + '/' + L.banner; };
  assert.strictEqual(k({ kind: 'fight' }), 'pouch/sign');
  assert.strictEqual(k({ kind: 'elite' }), 'crate/sign');
  assert.strictEqual(k({ kind: 'boss' }), 'boss/crown');
  assert.strictEqual(k({ kind: 'chest' }), 'chest/sign');
  assert.strictEqual(k({ kind: 'job' }), 'parcel/tag');
  assert.strictEqual(k({ kind: 'find' }), 'pouch/scroll');
  assert.strictEqual(k(null), 'chest/sign');
  const dgId = Object.keys(D.dungeons)[0], SD = st(D, { dg: { id: dgId, room: 0 } }), L = RPG.lootLook(D, SD, { kind: 'fight' }, { items: [] }, []);
  assert.strictEqual(L.banner, 'plaque');
  assert.strictEqual(L.title, D.dungeons[dgId].name);
  assert.strictEqual(L.sub, D.dungeons[dgId].rooms[0].name);
  assert.strictEqual(L.bg, D.dungeons[dgId].bg);
});

test('a town job shows that town\'s look, not the route stage (RPG-RULES 3)', () => {
  for (const [g, D] of Object.entries(GAMES)) {
    const mid = Object.keys(D.maps).find((m) => Object.values(D.maps[m].places).some((P) => P.town && D.towns[P.town]));
    const M = D.maps[mid], pid = Object.keys(M.places).find((k) => M.places[k].town && D.towns[M.places[k].town]), T = D.towns[M.places[pid].town];
    const L = RPG.lootLook(D, st(D, { map: { id: mid, at: pid } }), { kind: 'job' }, { items: [] }, []);
    assert.strictEqual(L.town, T.look || 'town', g);
    assert.strictEqual(L.bg, '', g);
    assert.strictEqual(L.title, T.name, g);
    const W = RPG.lootLook(D, st(D, { dg: { id: M.places[pid].town, room: 0, town: true } }), { kind: 'duel' }, { items: [] }, []);
    assert.strictEqual(W.banner, 'tag', g);
    assert.strictEqual(W.town, T.rooms[0].look || T.look || 'town', g);
    assert.strictEqual(RPG.lootLook(D, st(D), { kind: 'fight' }, { items: [] }, []).town, '', g);
  }
});

test('fight kind: a boss group is boss, a group with an elite is elite, else fight', () => {
  for (const [g, D] of Object.entries(GAMES)) {
    let seen = { boss: 0, elite: 0, fight: 0 };
    for (const [gid, G] of Object.entries(D.groups)) {
      const k = RPG.lootFightKind(D, gid, 'place');
      seen[k]++;
      if (G.boss) assert.strictEqual(k, 'boss', g + ' ' + gid);
      else assert.strictEqual(k, G.foes.some((f) => D.foes[f] && D.foes[f].elite) ? 'elite' : 'fight', g + ' ' + gid);
    }
    assert.ok(seen.boss > 0 && seen.fight > 0, g + ' has boss and plain fights');
    assert.strictEqual(RPG.lootFightKind(D, Object.keys(D.groups)[0], 'boss'), 'boss');
  }
});

test('moments: boss chest, then the best gear (rare first), then level ups; max 3; none for potions and junk', () => {
  const D = GAMES.star;
  const rare = Object.keys(D.gear).find((id) => D.gear[id].grade === 'r'), com = Object.keys(D.gear).find((id) => D.gear[id].grade === 'c');
  const pot = Object.keys(D.items).find((id) => D.items[id].use), junk = Object.keys(D.items).find((id) => !D.items[id].use && !D.items[id].key);
  const M = (src, items, ups) => RPG.lootMoments(D, { kind: src }, items, ups).map((m) => m.kind + (m.id ? ':' + m.id : '') + (m.hero ? ':' + m.hero : ''));
  assert.deepStrictEqual(M('fight', [pot, junk, junk], []), []);
  assert.deepStrictEqual(M('fight', [com], []), ['gear:' + com]);
  assert.deepStrictEqual(M('fight', [com, rare], []), ['rare:' + rare]);
  assert.deepStrictEqual(M('boss', [rare, pot], [{ hero: 'a' }, { hero: 'b' }]), ['boss', 'rare:' + rare, 'up:a']);
  assert.deepStrictEqual(M('chest', [pot], [{ hero: 'a' }, { hero: 'b' }]), ['up:a', 'up:b']);
});

test('switches: rules.lootStage and rules.lootMoves are on when missing, off only when false', () => {
  const D = GAMES.star, S = st(D), rare = Object.keys(D.gear).find((id) => D.gear[id].grade === 'r');
  assert.strictEqual(RPG.lootOn({}, 'lootStage'), true);
  assert.strictEqual(RPG.lootOn({ rules: {} }, 'lootMoves'), true);
  const off = Object.assign({}, D, { rules: Object.assign({}, D.rules, { lootStage: false, lootMoves: false }) });
  const L = RPG.lootLook(off, S, { kind: 'boss' }, { items: [rare] }, [{ hero: 'x' }]);
  assert.strictEqual(L.stage, false);
  assert.deepStrictEqual(L.moments, []);
  const on = RPG.lootLook(D, S, { kind: 'boss' }, { items: [rare] }, []);
  assert.strictEqual(on.stage, true);
  assert.strictEqual(on.moments.length, 2);
});

test('leftovers: every item `left` is a drawing in art/loot-art.js; at most 5 on the ground; party skips guests', () => {
  for (const [g, D] of Object.entries(GAMES)) {
    const lefts = Object.entries(D.items).filter(([, I]) => I.left);
    assert.ok(lefts.length >= 8, g + ' has leftovers');
    for (const [id, I] of lefts) assert.ok(new RegExp('A\\.bit\\.' + I.left + ' = ').test(LOOT_ART), g + ' ' + id + ' left ' + I.left);
    const ids = lefts.map(([id]) => id), L = RPG.lootLook(D, st(D), { kind: 'fight' }, { items: ids.concat(ids) }, []);
    assert.strictEqual(L.left.length, 5);
  }
  const D = GAMES.star, h = Object.keys(D.heroes), S = st(D, { party: h.slice(0, 3), heroes: { [h[0]]: { guest: true } } });
  assert.deepStrictEqual(RPG.lootLook(D, S, { kind: 'fight' }, { items: [] }, []).party, h.slice(1, 3));
});

test('every map and dungeon stage has fight art, so the loot strip shows where you fought', () => {
  for (const [g, D] of Object.entries(GAMES)) {
    const src = artSrc(g), bgs = new Set();
    Object.values(D.maps).forEach((M) => M.bg && bgs.add(M.bg));
    Object.values(D.dungeons || {}).forEach((G) => G.bg && bgs.add(G.bg));
    assert.ok(bgs.size > 3, g);
    for (const b of bgs) assert.ok(src.includes('A.bg.fight' + b.charAt(0).toUpperCase() + b.slice(1) + ' ='), g + ' fight art for ' + b);
  }
  for (const k of ['pouch', 'crate', 'chest', 'boss', 'parcel']) assert.ok(LOOT_ART.includes('A.chest.' + k + ' = '), k);
});
