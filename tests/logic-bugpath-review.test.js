// Bug Path review fixes (offline-apps-design/reviews/bug-path, built in bug-path-2/review-ui): ban reasons that fit
// their Try tower, the bite log and the loss card's answer, Fill gaps on the loadout.
// Run: node --test tests/logic-bugpath-review.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const BP = require('../games/bugpath/bugpath.js');

function allOpen() { const g = BP.blankSave(); for (const m of BP.MAP_IDS) g.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; return g; }
function kinds(m) { const k = new Set(); BP.MAPS[m].waves.forEach((w) => w.forEach((g) => k.add(g[0]))); return [...k].map((x) => BP.BUGS[x]); }

test('review bug 3: every ban reason is about its Try tower, and true on that stage', () => {
  const air = (t) => BP.HITS[t].fly >= 1 && t !== 'fan' && t !== 'barrel';
  for (const m of Object.keys(BP.BANS)) {
    for (const [k, t, why] of BP.BANS[m]) {
      if (!t) { assert.equal(why, '', 'no Try, no reason: ' + m); continue; }
      assert.ok(!/Magnifier|Big Needle|Tacks open|Pins do/.test(why), m + ' ' + k + ': the reason names another tower or base: ' + why);
      if (/flyer/.test(why)) { assert.ok(air(t), m + ': ' + t + ' does not hit flyers'); assert.ok(kinds(m).some((B) => B.fly), m + ': no flyers'); }
      if (/hidden/.test(why)) assert.ok(BP.HITS[t].hide >= 1, m + ': ' + t + ' does not touch hidden bugs');
      if (/shell/.test(why)) assert.ok(BP.HITS[t].shell >= 1, m + ': ' + t + ' and shells');
      if (/boss|King|Queen|Rhino|Mother/.test(why)) assert.ok(BP.HITS[t].boss >= 1 || t === 'glue', m + ': ' + t + ' and bosses');
      if (/glued/.test(why)) assert.equal(t, 'glue', m);
      if (/Pins/.test(why)) assert.equal(t, 'candle', m);
    }
  }
  assert.equal(BP.BANS[12][0][2], 'it hits flyers', 'Sink: the Slingshot reason');
  assert.match(BP.BANS[14][1][2], /stop/, 'Pantry: the Sugar Cube reason');
});

test('review fix 4: the bite log counts lives by bug kind, survives the save, and the loss tip answers the top biter', () => {
  const s = BP.newGame(1); s.instant = 1; BP.startWave(s);
  let i = 0; while (!s.over && i < 300000) { if (!s.running) BP.startWave(s); BP.step(s, 0.05); i++; }
  assert.ok(s.over && !s.won, 'no towers: lost');
  const sum = Object.values(s.bites).reduce((a, b) => a + b, 0);
  assert.equal(sum, s.leaked, 'the bites add up to the lives lost');
  const r = BP.restore(Object.assign(BP.snap(BP.newGame(1)), { bi: { moth: 3, nope: 2, ant: -1, mite: 'x' } }));
  assert.deepEqual(r.bites, { moth: 3 }, 'restore keeps known kinds with a count');
  const g = BP.newGame(1, { kit: ['pin', 'ink', 'glue', 'stamp', 'sprinkler'] }); g.bites = { moth: 9, ant: 2 };
  const L = BP.lossTip(allOpen(), g);
  assert.equal(L.k, 'moth'); assert.equal(L.n, 9); assert.equal(L.threat, 'fly');
  assert.deepEqual(L.had, ['pin'], 'the Pin in the kit hits flyers');
  assert.ok(L.more.includes('sling') && L.more.includes('lamp') && !L.more.includes('fan'), 'Try: owned towers that hit flyers: ' + L.more);
  assert.ok(!L.more.includes('mirror') && !L.more.includes('sniper'), 'no Mirror, no Sniper on the Desk');
  g.bites = { ant: 5 }; assert.equal(BP.lossTip(allOpen(), g).threat, null, 'Ants: no threat chip');
  g.bites = { shade: 4 }; const H = BP.lossTip(allOpen(), g); assert.equal(H.threat, 'hide'); assert.equal(H.base, 'mag', 'Hidden: the Magnifier base');
  assert.equal(BP.lossTip(allOpen(), BP.newGame(1)), null, 'no bites: no card');
  const blank = BP.blankSave(); g.bites = { moth: 2 };
  assert.ok(!BP.lossTip(blank, g).more.includes('sling'), 'a new player is not told to try a tower they do not own');
});

test('review fix 13: Fill gaps turns every red chip it can green, with towers you own and that are not banned', () => {
  const g = allOpen();
  for (const m of [24, 12, 30, 20, 8]) {
    const own = BP.owned(g), bans = BP.bansOf(g, m), bk = bans.map((b) => b.k), req = BP.required(BP.worldOf(m).id, own);
    const pick = BP.kitOf(own, null, BP.worldOf(m).id, bans).filter((k) => !req.includes(k));
    const red = (p) => BP.kitAid(g, m, req.concat(p), 0).filter((r) => r.st === 'no').length;
    const f = BP.fillGaps(g, m, pick, 0);
    if (!red(pick)) { assert.equal(f, null, m + ': nothing red, nothing to do'); continue; }
    assert.ok(f, m + ': a fix');
    assert.equal(red(f.pick), 0, m + ': no red chip left');
    assert.equal(f.pick.length, pick.length, m + ': the same number of picks');
    assert.ok(f.pick.every((k) => own.includes(k) && !bk.includes(k) && !req.includes(k)), m + ': owned, not banned, not a must-take');
  }
  const f24 = BP.fillGaps(g, 24, ['glue', 'lamp', 'stamp', 'sprinkler'], 0);
  assert.ok(f24.added.length && f24.dropped.length, 'Paint Shelf: a swap (Healers, Webs were red)');
  const f1 = BP.fillGaps(g, 3, ['ink', 'glue'], 0);   // a pick with free slots: add, do not swap
  if (f1) assert.deepEqual(f1.dropped, [], 'free slots: towers are added');
});
