// Pip Climb v1.137.0 icon text (offline-apps-design/pip-wording/README.md): every player text has a short icon line,
// games/dice/dice-words.js is up to date, the lines keep the long text's numbers, the icons render, class-only parts,
// foe Weak reads Dazed, and the six text fixes.
// Run: node --test tests/logic-dicewords.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');
const W = require('../games/dice/dice-words.js');
const I = require('../games/dice/dice-icons.js');
const B = require('../tools/dice-words.js');

test('every player text has a short line, and dice-words.js is what tools/dice-words.js writes', () => {
  const b = B.build();
  assert.deepEqual(b.missing, [], 'texts with no short line (add them to tools/dice-words.txt)');
  assert.deepEqual(b.unused, [], 'short lines for texts that are gone');
  assert.equal(fs.readFileSync(path.join(__dirname, '../games/dice/dice-words.js'), 'utf8'), B.file(b.table), 'run node tools/dice-words.js');
  assert.ok(Object.keys(W).length >= 800);
});
test('a short line keeps the long text\'s numbers (the few that move into an icon or a word are listed)', () => {
  const OK = { 30: 1, 5: 1 };   // foe Weak's 30% is the Dazed icon's rule; "zones of 5"; Restless Die's side counts below
  const odd = [];
  Object.keys(W).forEach((long) => {
    const short = W[long], said = I.sayAll(short, { cls: 'Magician' }) + ' ' + I.sayAll(short, { cls: 'Mage' }) + ' ' + short;
    (long.match(/\d+/g) || []).forEach((n) => { if (said.indexOf(n) < 0 && !OK[n]) odd.push(n + ' | ' + long); });
  });
  const known = ['A re-rolled die never lands', 'Win level 3 or up as the Archer, 8 times', '3 times in one run', 'Torch burns 4, not 3', 'Claw takes 1 lower', 'Swings after the 1st deal 8 less', '(any die they take: 1\u20134', 'Takes 1 to 3 dice', 'A 1, 2 or 3 also burns', 'a foe die at 2', 'Back to 0 each turn'];
  assert.deepEqual(odd.filter((x) => !known.some((k) => x.indexOf(k) >= 0)), []);
});
test('the icons: an svg with a word for screen readers each; the die as ? or its number; tags; class-only parts', () => {
  const h = I.text('{d5}: {v}+3 {fist} \u00b7 1\u00d7/turn');
  assert.match(h, /aria-label="a 5"/); assert.match(h, /aria-label="the die"/); assert.match(h, /aria-label="damage"/);
  assert.match(h, /<span class="wtag">1\u00d7\/turn<\/span>/);
  assert.match(I.text('{v} {fist}', { v: 4 }), /<b class="wv">4<\/b>/);
  const p = W[M.PACTS.find((x) => x.id === 'p-chain').text];
  assert.match(I.sayAll(p, { cls: 'Magician' }), /a 10 = \+1 re-roll/);
  assert.doesNotMatch(I.sayAll(p, { cls: 'Warrior' }), /a 10/, 'the Magician\'s part only to the Magician');
  Object.values(W).forEach((s) => (s.match(/\{([a-z0-9-]+)\}/g) || []).forEach((t) => assert.ok(I.tok(t.slice(1, -1)) || /^\{[abw]\}$/.test(t), 'no icon for ' + t + ' in ' + s)));   // {a} {b}: a spell's numbers, {w}: your weapon
  assert.doesNotMatch(Object.keys(W).join('\n') + Object.values(W).join('\n'), /https?:/, 'offline');
});
test('foe Weak reads Dazed (the save keeps fweak); Weak stays the word for you', () => {
  assert.match(D.cardText({ id: 'hammer' }), /foe Dazed 2/);
  assert.match(D.cardText({ id: 'trap' }), /foe Dazed 2/);
  assert.match(D.ARTS.lens.text, /Dazed foe/);
  assert.equal(D.STATUS.weak.name, 'Weak'); assert.match(D.STATUS.weak.text, /^Your hits/);
  assert.match(W[D.CARDS.hex.text], /\{dazed\}/); assert.doesNotMatch(W[D.STATUS.weak.text], /dazed/);
  const all = [].concat(Object.keys(D.CARDS).map((k) => D.cardText({ id: k })), Object.values(D.ARTS).map((a) => a.text), M.NODES.map((n) => n.text));
  assert.deepEqual(all.filter((t) => /\bfoe (is )?Weak\b|Weak foe/.test(t)), [], 'no foe Weak left');
  // an old save with foe Weak on: it reads on as Dazed (the same field)
  const s = D.newRun('R3-48213'); D.enter(s, D.choices(s)[0]); s.fight.fweak = 2;
  const o = D.restore(JSON.parse(JSON.stringify(s))); assert.equal(o.fight.fweak, 2);
});
test('the six text fixes', () => {
  assert.equal(M.node('w-torch').text, 'Torch burns 4, not 3.');
  const s = D.newRun('R-48213'); s.perkOwn = []; M.apply(s, ['w-hp', 'w-torch'], null);
  assert.equal(D.cardText(s.gear[s.gear.findIndex((g) => g.id === 'torch')], null, s), 'Burn ' + (D.TORCH_BURN + 1), 'Hot Torch: 4');
  assert.match(D.weapon('spiked').rule, /Later ones block 1 each/);
  assert.equal(D.GTUNE.spikedLate, 1);
  assert.doesNotMatch(D.PATHS.owl.A.up2.text, /Freeze/);
  assert.doesNotMatch(M.node('roll').text, /own dice/);
  assert.doesNotMatch(M.node('m-ink2').text, /less more/);
  assert.match(D.weapon('dual').rule, /Your Weak cuts each hit/);
});
test('v1.137.0 Spiked Shield: a later die a turn blocks 1, no Thorns', () => {
  const s = D.newRun('R3GS-48213'); D.enter(s, D.choices(s)[0]); delete s.gear[0].dn;
  Object.assign(s.fight, { foe: 'rat', step: 0, dice: [{ v: 3, on: -1 }, { v: 3, on: -1 }], hp: 99, max: 99, block: 0, guard: 0, traits: [] });
  D.place(s, 0, 0); const t1 = s.fight.thorns, b1 = s.fight.pBlock; s.fight.uses = {}; D.place(s, 1, 0);
  assert.equal(s.fight.thorns, t1, 'no Thorns from the 2nd');
  assert.equal(s.fight.pBlock, b1 + D.GTUNE.spikedLate, 'the 2nd blocks 1');
});
// v1.137.1 the texts the game builds on the fly have icon lines too (DiceIcons.find).
test('v1.137.1 find: every table text, X as the die; built texts with other numbers; a card and its extra lines', () => {
  Object.keys(W).forEach((k) => assert.equal(I.find(W, k.replace(/\{v\}/g, 'X')), W[k], k));
  // Long Trap: the Trap's text and its split lines (the fight card) say Dazed 3, and so do their icon lines
  const s = D.newRun('R3AS-48213'); s.tree = Object.assign({}, s.tree, { trap: 1 });
  const g = s.gear.find((x) => x.id === 'trap'), c = D.card(g, s);
  assert.match(c.text, /foe Dazed 3/); assert.match(c.lines[0], /foe Dazed 3/); assert.match(D.cardLines(g, s)[0], /Dazed 3/);
  assert.match(I.find(W, c.lines[0]), /\{dazed\}3/);
  assert.match(I.find(W, D.cardText(g, null, s)), /^\{d1\}: foe \{dazed\}3 \u00b7 /);
  // a held card's quest, the weapon mod and a notch: one icon line each, numbers moved over
  s.quests = { knotted: 2 }; s.wmod = ['lit']; s.gear[0].n = 'deep';
  const qt = D.cardText(g, null, s);
  assert.match(qt, /Quest 2\/18: Knotted Arrow$/);
  assert.match(I.find(W, qt), / \u00b7 Quest 2\/18 \{xp\}: Knotted Arrow$/);
  const wt = D.cardText(s.gear[0], null, s), wl = I.find(W, wt);
  assert.match(wt, /Lit: each use/); assert.ok(wl && /Lit: Each use: first breaks 2 foe \{guard\}/.test(wl) && /Notch Deep: /.test(wl), wt + ' -> ' + wl);
  // the Long Sword with its tree (deal +a, block +b, throw +t): the short line takes the same numbers
  const L = D.CARDS.long.text.replace('eal {v}', 'eal {v}+2').replace('block 5', 'block 7').replace('throw it for 6', 'throw it for 9').replace(/\{v\}/g, 'X');
  assert.equal(I.find(W, L), '{v}+2 {fist} + 7\u2212{v} {shield} \u00b7 {d1}: throw for 9 {fist}, {dodge} all, back in {turns}6');
  // rows the page builds: Shift Step+, the quiver with +1, the thrown card
  assert.equal(I.find(W, 'Grove open: add 6 to it'), 'Grove open: Grove +6');
  assert.equal(I.find(W, '6, past Guard'), '6 {fist} {pierce}');
  assert.equal(I.find(W, 'half +3, burn 2'), '\u00bd +3 {fist} + 2 {burn}');
  assert.ok(I.find(W, 'Thrown. You dodge every hit this turn.'));
  // never a wrong number: same words, but a number the short line does not show the same way -> no line
  assert.equal(I.find(W, 'Quest 2/18: Knotted Arrows'), null);
});
test('v1.137.1 the Magician\'s zone as an icon line keeps the numbers of its long text', () => {
  const o = { id: 'pair', name: 'Pair', v: 6, hit: 12, pierce: true, blk: 4, heal: 2, burn: 1, chill: 3, weak: 2, half: true };
  const sh = D.handShort(o), long = D.handText(o);
  assert.equal(sh, '12 {fist} {pierce} + 4 {shield} + 2 {heart} + 1 {burn} + 3 {chill} + foe {dazed}2 (half: clears a foe die)');
  (long.replace(/^[^:]*: /, '').match(/\d+/g) || []).forEach((n) => assert.ok(sh.indexOf(n) >= 0, n));
  (sh.match(/\{([a-z0-9-]+)\}/g) || []).forEach((t) => assert.ok(I.tok(t.slice(1, -1)), t));
  assert.equal(D.handShort(null), '');
});
