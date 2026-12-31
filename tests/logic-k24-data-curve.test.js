// Pip Knights24 data curve (OWNER: K5): hits to kill and gold vs Smithy cost per chapter, from the real tables and
// the frozen k24Damage. Not a sim: no misses, crits, runes or Unites. K24_CURVE=1 prints the sheet (K5-HANDOVER.md).
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D, T = RPG.k24Tune;

// expected level (mid of the DESIGN 2.3 band), Smithy level, fighters seated by then, fights per chapter
const CH = [
  ['ch1', 3, 1, ['aled', 'hedda']],
  ['ch2', 7, 2, ['aled', 'hedda', 'ewan', 'tansy', 'rook']],
  ['ch3', 12, 4, ['aled', 'hedda', 'ewan', 'tansy', 'rook', 'ottilie', 'wyn']],
  ['ch4', 17, 6, ['aled', 'hedda', 'ewan', 'rook', 'ottilie', 'wyn', 'dunstan']],
  ['ch5', 22, 8, ['aled', 'hedda', 'ewan', 'ottilie', 'wyn', 'dunstan', 'ned', 'iolo']],
  ['void', 25, 9, ['aled', 'hedda', 'ewan', 'ottilie', 'wyn', 'dunstan', 'ned']],
  ['ch6', 27, 10, ['aled', 'ewan', 'ottilie', 'wyn', 'dunstan', 'ned', 'nell', 'horne', 'saffi', 'sorrel']],
  ['ch7', 32, 12, ['aled', 'ewan', 'ottilie', 'wyn', 'dunstan', 'ned', 'nell', 'horne', 'saffi', 'tam']],
  ['ch8', 37, 14, ['aled', 'ewan', 'ottilie', 'wyn', 'dunstan', 'ned', 'nell', 'horne', 'saffi', 'tam', 'linnet']],
  ['ch9', 42, 16, ['aled', 'ewan', 'ottilie', 'wyn', 'dunstan', 'ned', 'nell', 'horne', 'saffi', 'tam', 'linnet', 'gloamwell']]
];
const KILLS = 60; // plain foes beaten per chapter on the main path (about 20 fights of 3)
const stat = (h, s, L) => h[s] + (h.grow[s] || 0) * (L - 1);
// The 5 best hitters at level L, Smithy level w, on foe f (Short heroes only reach a back-row foe at x0.5).
function partyHits(heroes, L, w, f) {
  return heroes.map((id) => {
    const h = D.heroes[id], W = D.weapons[id];
    // KI: as k24HeroStats: hero ATK + the weapon table's whole ATK at Smithy level w (tune.weaponLvPct is 0)
    const att = { atk: Math.round(stat(h, 'atk', L)) + W.lv[w].atk, lv: L, weaponAtk: W.lv[0].atk, weaponLv: w, reach: h.reach, row: h.row };
    return RPG.k24Damage(att, { def: f.def, row: f.row }, { kind: 'hit' }).dmg;
  }).sort((a, b) => b - a).slice(0, 5);
}
const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const cum = (w) => T.smithGold.slice(1, w + 1).reduce((s, g) => s + (g || 0), 0);

function sheet() {
  const rows = [];
  let prevW = 0;
  for (const [ch, L, w, heroes] of CH) {
    const foes = Object.entries(D.foes).filter(([id, f]) => !D.bosses[id] && (f.home || []).length && chapterOf(id) === ch).map(([, f]) => f);
    const bosses = Object.values(D.bosses).filter((b) => b.chapter === ch).map((b) => D.foes[b.foe]);
    const hitsFoe = foes.map((f) => f.hp / avg(partyHits(heroes, L, w, f)));
    const hitsBoss = bosses.map((f) => f.hp / avg(partyHits(heroes, f.lv, w, f)));
    const heroHp = avg(heroes.map((id) => stat(D.heroes[id], 'hp', L)));
    const heroDef = avg(heroes.map((id) => stat(D.heroes[id], 'def', L)));
    const foeHit = avg(foes.map((f) => Math.max(1, f.atk - Math.floor(heroDef / 2))));
    const gold = Math.round(avg(foes.map((f) => f.gold)) * KILLS + bosses.reduce((s, f) => s + f.gold, 0));
    const smith5 = 5 * (cum(w) - cum(prevW));
    rows.push({ ch, L, w, foeHits: [Math.min(...hitsFoe), avg(hitsFoe), Math.max(...hitsFoe)].map((x) => +x.toFixed(1)),
      bossHits: hitsBoss.map((x) => +x.toFixed(1)), heroHp: Math.round(heroHp), foeHitOnHero: Math.round(foeHit),
      hitsToDownHero: +(heroHp / foeHit).toFixed(1), gold, smith5, goldPct: Math.round(100 * gold / Math.max(1, smith5)) });
    if (ch !== 'void') prevW = w;
  }
  return rows;
}
// Which chapter file a foe came from: its level band (foe files are per chapter; void is 24-26 with ink drops).
function chapterOf(id) {
  const f = D.foes[id];
  if ((f.home || []).includes('voidland')) return 'void';
  const B = [[1, 4, 'ch1'], [5, 8, 'ch2'], [9, 13, 'ch3'], [14, 18, 'ch4'], [19, 23, 'ch5'], [24, 28, 'ch6'], [29, 33, 'ch7'], [34, 38, 'ch8'], [39, 45, 'ch9']];
  return (B.find((b) => f.lv >= b[0] && f.lv <= b[1]) || [])[2];
}

// KI: bands after the join (real k24HeroStats ATK) and the sim tune (tools/rpg-k24-sim.js); the bot sims set the numbers.
test('curve: plain foes take 0.5-7 party hits, bosses 6-60, a hero survives 4+ foe hits', () => {
  const rows = sheet();
  if (process.env.K24_CURVE) console.log(JSON.stringify(rows, null, 1));
  for (const r of rows) {
    assert.ok(r.foeHits[0] >= 0.5 && r.foeHits[2] <= 7, r.ch + ' foe hits ' + r.foeHits);
    for (const b of r.bossHits) assert.ok(b >= 6 && b <= 60, r.ch + ' boss hits ' + b);
    assert.ok(r.hitsToDownHero >= 4, r.ch + ' hits to down a hero ' + r.hitsToDownHero);
  }
});

test('curve: the UNITE.md Ferry Crossing example still reads 63', () => {
  assert.strictEqual(RPG.k24Damage({}, { def: 8 }, { kind: 'unite', atkSum: 42, mult: D.unites.ferry.mult }).dmg, 63);
});
