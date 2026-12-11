// Pip Climb v1.86.0 XP (design offline-apps-design/research-xp, option A). Run: node --test tests/logic-dicexp.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');

const clone = (o) => JSON.parse(JSON.stringify(o));
// A battle of this kind on floor 1, won at once (the foe at 0 health, then the turn ends).
function win(s, kind) {
  s.phase = 'map';
  s.at = kind === 'boss' ? D.mapOf(s).boss : 1;
  D.startFight(s, kind === 'boss' ? 'toad' : 'rat', 0, kind === 'elite', false);
  s.fight.hp = 1; s.fight.block = 0; s.fight.guard = 0; s.fight.burn = 1;
  D.endTurn(s);
  return s;
}
function evRun(id, code) {
  const s = D.newRun(code || 'RSN-48213');
  const m = D.mapOf(s), n = m.types.indexOf('event');
  s.at = n; s.path[0] = [0, n]; s.cleared[0] = [0]; s.phase = 'event'; s.ev = { id, step: '' };
  return s;
}
const torch = (s) => { if (!s.gear.some((g) => g.id === 'torch')) s.gear.push({ id: 'torch', up: false }); D.questCheck(s); return s; };
const noTorch = (s) => { s.gear = s.gear.filter((g) => g.id !== 'torch'); s.order = null; D.questCheck(s); return s; };

test('v1.86.0 XP: a fight 1, an elite 3, a boss 3; the start fight counts; the practice fight none', () => {
  assert.deepEqual(D.XP, { fight: 1, elite: 3, boss: 3 });
  assert.deepEqual(D.XP_AT, [8, 17]);
  const s = D.newRun('RSN-48213');
  assert.deepEqual([s.xp, s.xpN], [0, 0]);
  D.enter(s, 0); Object.assign(s.fight, { hp: 1, block: 0, guard: 0, burn: 1 }); D.endTurn(s);
  assert.equal(s.xp, 1, 'the start fight'); assert.equal(s.won.xp, 1);
  win(s, 'fight'); assert.equal(s.xp, 2);
  win(s, 'elite'); assert.equal(s.xp, 5); assert.equal(s.won.xp, 3);
  win(s, 'boss'); assert.equal(s.xp, 8);
  const t = D.tutorial(); assert.equal(D.xpNext(t), null, 'the practice fight shows no XP');
});

test('v1.86.0 XP steps: Sword- -> Sword at 8 XP, Sword+ at 17 (a path pick); Honed: + at 8, ++ at 17; then no bar', () => {
  const s = D.newRun('RSN-48213');
  assert.deepEqual(D.xpNext(s), { at: 8, xp: 0, left: 8, to: 'Sword', prev: 0 });
  s.xp = 7; win(s, 'fight');
  assert.equal(D.card(s.gear[0]).name, 'Sword'); assert.equal(s.won.wup.to, 'Sword'); assert.equal(s.xpN, 1);
  assert.equal(s.phase, 'reward');
  assert.deepEqual(D.xpNext(s), { at: 17, xp: 8, left: 9, to: 'Sword+', prev: 8 });
  s.xp = 15; win(s, 'elite');
  assert.equal(s.phase, 'path', 'base -> + on a path weapon: pick the path'); assert.equal(s.won.wup.to, 'Sword+');
  assert.ok(D.pickPath(s, 'A')); assert.equal(s.phase, 'reward');
  assert.equal(D.xpNext(s), null, 'two steps a run: no bar after');
  win(s, 'boss'); assert.equal(s.won.wup, undefined, 'no third step');
  // Honed (the tree's 'starts at base'): base -> + at 8, ++ at 17.
  const h = M.apply(D.newRun('RSN-48213'), ['honed']);
  assert.equal(D.card(h.gear[0]).name, 'Sword');
  h.xp = 7; win(h, 'fight'); assert.equal(h.phase, 'path'); D.pickPath(h, 'B');
  h.xp = 16; win(h, 'fight'); assert.equal(D.card(h.gear[0]).name, 'Sword++'); assert.equal(h.gear[0].path, 'B');
  // A boss does not give a step by itself.
  const b = D.newRun('RSN-48213'); win(b, 'boss');
  assert.equal(D.card(b.gear[0]).name, 'Sword-'); assert.equal(b.xp, 3);
});

test('v1.86.0 no boss door: the boss is open with no battle won; every way up is open', () => {
  assert.deepEqual(D.GATE, [0, 0, 0, 0]);
  const s = D.newRun('R3SN-00011'), m = D.mapOf(s);
  s.at = m.rows[4][0]; s.path[0] = [0, s.at]; s.cleared[0] = [];
  assert.deepEqual(D.choices(s), [m.boss]);
  assert.equal(D.shut(s, m.boss), '');
});

test('v1.86.0 quests count XP: the Torch at 9 XP (an elite 3); the class quests the same numbers', () => {
  assert.deepEqual([D.KINDLE_WINS, D.CQ_WINS.knotted, D.CQ_WINS.kept, D.CQ_WINS.pride, D.CQ_WINS.ripe], [9, 14, 8, 12, 10]);
  assert.match(D.quest('kindle').goal, /^Earn 9 XP holding the Torch/);
  const s = torch(D.newRun('RSN-48213'));
  assert.equal(D.questState(s, 'kindle'), 0);
  win(s, 'elite'); assert.equal(D.questState(s, 'kindle'), 3);
  win(s, 'fight'); assert.equal(D.questState(s, 'kindle'), 4);
  win(s, 'elite'); win(s, 'boss'); assert.equal(D.questState(s, 'kindle'), 'done', '4 + 3 + 3 = 10 >= 9');
  assert.ok(s.wmod.includes('lit'));
  // The Magician's Full Deck still counts hands, not XP.
  assert.equal(D.quest('deck').on.ev, 'hand');
});

test('v1.86.0 ? events: Watch them play and Kneel and train give 2 XP; Read their notes moves your quest 2', () => {
  let s = evRun('bones');
  assert.deepEqual(D.eventLines(s).map((l) => l.say), ['Roll a die', 'Watch them play', 'Walk on']);
  assert.match(D.eventPick(s, 1), /\+2 XP\./); assert.equal(s.xp, 2); assert.equal(s.phase, 'map');
  s = evRun('shrine'); s.hp = 10;
  assert.deepEqual(D.eventLines(s).map((l) => l.say), ['Swap a card', 'Pray', 'Kneel and train']);
  D.eventPick(s, 2); assert.deepEqual([s.xp, s.hp], [2, 10], 'XP instead of the heal');
  s = evRun('shrine', 'R3K-00001'); assert.equal(D.eventLines(s)[2].say, 'Kneel and train', 'the Magician too');
  // No step left: shut.
  s = evRun('shrine'); s.xpN = 2; assert.match(D.eventLines(s)[2].why, /as high as it goes/);
  // A step from a ? applies now; base -> + on a path weapon asks for the path, then back to the map.
  s = evRun('bones'); s.xp = 6; D.eventPick(s, 1);
  assert.equal(D.card(s.gear[0]).name, 'Sword'); assert.equal(s.phase, 'map');
  s = M.apply(evRun('bones'), ['honed']); s.xp = 7; D.eventPick(s, 1);
  assert.deepEqual([s.phase, s.pathTo, s.xpUp.to], ['path', 'map', 'Sword+']);
  const back = D.restore(clone(s)); assert.deepEqual([back.phase, back.pathTo], ['path', 'map'], 'a save keeps the pick');
  assert.ok(D.pickPath(s, 'B')); assert.deepEqual([s.phase, s.pathTo, s.gear[0].path], ['map', undefined, 'B']);
  assert.ok(s.cleared[0].includes(s.at), 'the room is done');
  // The quest line: shut with no quest that counts XP; with the Torch, +2.
  s = noTorch(evRun('climber'));
  assert.equal(D.eventLines(s)[2].say, 'Read their notes'); assert.match(D.eventLines(s)[2].why, /No quest/);
  s = torch(evRun('climber')); s.quests.kindle = 3;
  assert.match(D.eventPick(s, 2), /Kindle Steel 5\/9/); assert.equal(s.xp, 0, 'quest steps are not XP');
  s = torch(evRun('climber')); s.quests.kindle = 8;
  assert.match(D.eventPick(s, 2), /Quest done/); assert.equal(D.questState(s, 'kindle'), 'done');
});

test('v1.86.0 old saves: a run from before XP gets XP = its battles won; its bosses paid their steps', () => {
  const s = D.newRun('RSN-48213');
  delete s.xp; delete s.xpN; s.fights = 6; s.elites = 1; s.bosses = 1; s.floor = 2; s.gear[0] = { id: 'sword', up: false };
  const r = D.restore(clone(s));
  assert.deepEqual([r.xp, r.xpN], [8, 1]);
  assert.deepEqual(D.xpNext(r), { at: 17, xp: 8, left: 9, to: 'Sword+', prev: 8 });
  // Floor 1, no boss yet, 8 battles: the step comes with the next win.
  const t = D.newRun('RSN-48213'); delete t.xp; delete t.xpN; t.fights = 8;
  const u = D.restore(clone(t)); assert.deepEqual([u.xp, u.xpN], [8, 0]);
  win(u, 'fight'); assert.equal(D.card(u.gear[0]).name, 'Sword');
});
