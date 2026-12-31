// Pip Knights24 fight5 screen (OWNER: K6-A): the pure helpers on K24UI.fight5Plan (layout with the 20/30 overlap,
// label sides, tap boxes, target legality from RPG.k24Reach, rune-use words, Unite tip) and the preview fallback.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
const K24UI = require('../games/rpg/k24/ui/screens.js');
for (const f of require('../games/rpg/k24/ui/files.js')) require('../games/rpg/k24/ui/' + f);
const P = K24UI.fight5Plan;

test('fight5 is registered and its helpers load in node', () => {
  assert.strictEqual(typeof K24UI.screens.fight5.open, 'function');
  assert.strictEqual(typeof K24UI.screens.fight5.close, 'function');
  assert.strictEqual(P.FAR, 0.2);
  assert.strictEqual(P.NEAR, 0.3);
});

test('foe rows overlap: back feet 20% below the line, front heads 30% above it', () => {
  for (const W of [374, 296]) {
    const G = P.stage(W);
    assert.ok(Math.abs((G.yb - G.mid) - P.FAR * G.hB) < 1.01, 'back feet past the line');
    assert.ok(Math.abs((G.mid - (G.yf - G.hF)) - P.NEAR * G.hF) < 1.01, 'front heads past the line');
    assert.ok(G.yb - G.hB >= G.lab, 'back heads clear their top labels');
    assert.ok(G.H >= G.yf + G.lab, 'room for the front labels below');
  }
});

test('spots: back x spots sit inside the front ones; homes per row', () => {
  assert.deepStrictEqual(P.spots('front', 3), [0.18, 0.5, 0.82]);
  assert.deepStrictEqual(P.spots('back', 3), [0.27, 0.5, 0.73]);
  assert.deepStrictEqual(P.spots('back', 1), [0.5]);
  const G = P.stage(374), H = P.foeHomes(G, [{ uid: 1, row: 'front' }, { uid: 2, row: 'back' }, { uid: 3, row: 'front' }]);
  assert.strictEqual(H[1].y, G.yf); assert.strictEqual(H[2].y, G.yb);
  assert.ok(H[1].x < H[3].x);
  assert.ok(H[2].s < H[1].s, 'back row drawn smaller');
});

test('the side nobody covers: foe labels and hero strips', () => {
  assert.strictEqual(P.labelSide('foe', 'back'), 'top');
  assert.strictEqual(P.labelSide('foe', 'front'), 'bottom');
  assert.strictEqual(P.labelSide('hero', 'front'), 'top');
  assert.strictEqual(P.labelSide('hero', 'back'), 'bottom');
  const G = P.stage(374), H = P.foeHomes(G, [{ uid: 1, row: 'front' }, { uid: 2, row: 'back' }]);
  const bb = P.foeBox(G, H[2], 'back'), fb = P.foeBox(G, H[1], 'front');
  assert.strictEqual(bb.label, 'top'); assert.strictEqual(fb.label, 'bottom');
  assert.ok(bb.top + bb.height <= G.mid, 'back tap box stops at the line (the part no one covers)');
  assert.ok(fb.top < G.mid && fb.top + fb.height <= G.H, 'front tap box spans head to label');
  const F = P.field(374, { front: ['aled', 'ewan', 'hedda'], back: ['wyn', 'saffi'] });
  assert.strictEqual(F.at.aled.strip, 'top'); assert.strictEqual(F.at.wyn.strip, 'bottom');
  assert.ok(F.at.wyn.figTop < F.line && F.at.aled.feet > F.line, 'hero rows overlap at the line');
  assert.ok(Math.abs((F.at.aled.feet - F.line) - P.FAR * F.at.aled.fh) < 0.5);
  assert.ok(Math.abs((F.line - F.at.wyn.figTop) - P.NEAR * F.at.wyn.fh) < 0.5);
});

test('targets follow RPG.k24Reach; one reason per blocked row', () => {
  const foes = [{ uid: 1, row: 'front' }, { uid: 2, row: 'back' }, { uid: 3, row: 'back' }];
  const s = P.targets(RPG, 'S', 'front', foes);
  assert.deepStrictEqual(Object.keys(s.ok), ['1']);
  assert.strictEqual(s.why.back, RPG.k24Reach('S', 'front', 'back', true).why);
  assert.strictEqual(s.why.front, undefined);
  const sb = P.targets(RPG, 'S', 'back', foes);
  assert.strictEqual(sb.any, false); assert.ok(sb.why.front);
  const l = P.targets(RPG, 'L', 'back', foes);
  assert.deepStrictEqual(Object.keys(l.ok).sort(), ['1', '2', '3']); assert.deepStrictEqual(l.why, {});
  const m = P.targets(RPG, 'M', 'back', [{ uid: 1, row: 'front', down: true }, { uid: 2, row: 'back' }]);
  assert.deepStrictEqual(Object.keys(m.ok), ['2'], 'a fallen front row opens the back row');
});

test('rune-use words from k24RuneUses / k24SpellOpen', () => {
  const lv = 12, L = P.levels(RPG.k24RuneUses(lv), RPG.k24SpellOpen(lv), [3, 1, null, null], RPG.k24Tune.spellOpen);
  assert.strictEqual(P.pipText(L), 'L1 3/' + RPG.k24RuneUses(lv)[0] + ' \u00b7 L2 1/' + RPG.k24RuneUses(lv)[1] + ' \u00b7 L3 Lv ' + RPG.k24Tune.spellOpen[2] + ' \u00b7 L4 Lv ' + RPG.k24Tune.spellOpen[3]);
  assert.strictEqual(P.pipText(P.levels([3, 2, 1, 1], 4, [3, 2, 1, 0])), 'L1 3/3 \u00b7 L2 2/2 \u00b7 L3 1/1 \u00b7 L4 0/1');
  assert.strictEqual(P.levels([3, 2, 0, 0], 2, null, ['1 seats', '8 seats', '16 seats', '24 seats'])[2].text, 'L3 16 seats');
});

test('Unite: tip from the engine state, button line, pick needs', () => {
  const st = K24UI.demo(D, 'ch3'), b = RPG.k24StartFight(D, st, 'lowferry_g1', {});
  let s = RPG.k24UniteState(D, st, b, 'ferry', 'aled');
  assert.strictEqual(P.uniteTip(s, (h) => K24UI.name('heroes', h), b.picks), '');
  b.picks = { ewan: { type: 'attack' } };
  s = RPG.k24UniteState(D, st, b, 'ferry', 'aled');
  assert.strictEqual(P.uniteTip(s, (h) => K24UI.name('heroes', h), b.picks), "This cancels Ewan's Attack.");
  assert.strictEqual(P.uniteTip({ cancels: ['ewan'] }, () => 'Ewan', { ewan: { type: 'defend' } }), "This cancels Ewan's Defend.");
  assert.strictEqual(P.uniteLine([{ ok: false, why: 'Ready in 2' }, { ok: false, why: 'not lit' }]), 'Ready in 2');
  assert.strictEqual(P.uniteLine([s]), 'Ready');
  assert.strictEqual(P.uniteLine([]), 'none');
  assert.strictEqual(P.need('foeRow'), 'foeRow'); assert.strictEqual(P.need('foeAll'), null); assert.strictEqual(P.need('hero'), 'ally1');
});

test('menus: rune list words and Unite confirm with Cast / Back', () => {
  const L = P.levels([3, 2, 0, 0], 2, [3, 2], [1, 10, 20, 32]).map((x, i) => Object.assign(x, { name: 'Sp' + i, words: 'one foe' }));
  const h = K24UI.fight5Menu.runes('Hedda', 12, [{ id: 'kilnmark', name: 'Kilnmark', kind: 'spell', fixed: true, levels: L, line: P.pipText(L) }]);
  assert.ok(h.includes('L1 3/3') && h.includes('L3 Lv 20') && h.includes('data-lv="3" type="button" disabled'));
  const u = K24UI.fight5Menu.unite([{ id: 'ferry', name: 'Ferry Crossing', with: 'Ewan', state: { ok: true } }], 'ferry', "This cancels Ewan's Attack.");
  assert.ok(u.includes('data-cast="ferry"') && u.includes('data-uback') && u.includes("Ewan&#39;s") === false && u.includes("This cancels Ewan's Attack."));
  assert.ok(K24UI.fight5Menu.defend('front', true).includes('trade places'));
});

test('preview fallback: on only when the engine returns no events; plays to an end', () => {
  assert.strictEqual(K24UI.fight5Demo.needed([]), true);
  const st = K24UI.demo(D, 'ch3'), b = RPG.k24StartFight(D, st, 'lowferry_g1', {});
  const ev = RPG.k24PlayRound(D, st, b, st.party.map((h) => ({ hero: h, act: { type: 'attack' } })));
  assert.strictEqual(K24UI.fight5Demo.needed(ev), false, 'the real engine answers, so the preview stays off');
  const st2 = K24UI.demo(D, 'ch3'), b2 = RPG.k24StartFight(D, st2, 'lowferry_g1', {});
  for (let i = 0; i < 20 && !b2.over; i++) {
    const e2 = K24UI.fight5Demo.round(D, st2, b2, st2.party.map((h) => ({ hero: h, act: { type: 'attack' } })));
    for (const e of e2) assert.ok(['hit', 'miss', 'ko', 'down', 'stepup', 'win', 'lose', 'noreach', 'wait'].includes(e.t), e.t);
  }
  assert.strictEqual(b2.over, 'win');
  assert.strictEqual(b2.preview, true);
  assert.ok(K24UI.fight5Demo.rewards(D, b2).gold > 0);
});
