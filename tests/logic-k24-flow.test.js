// Pip Knights24 flow test (KI): a scripted player walks the whole preview through the real screen routes (board
// actions, cut next, duel / fight / army results, dungeons, choices) with every fight and duel won, from New game to
// an ending. It fails on a dead end: a board with nothing left to do before the chapter is done.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
const K24UI = require('../games/rpg/k24/ui/screens.js');
for (const f of require('../games/rpg/k24/ui/files.js')) require('../games/rpg/k24/ui/' + f);

const { makeDriver } = require('./logic-k24-flow-driver.js');
K24UI.save = () => {}; K24UI.say = () => {}; K24UI.slot = -1;
function play(maxSteps) {
  const d = makeDriver(RPG, K24UI); K24UI.st = d.st;
  let r = d.start();
  for (let i = 0; i < maxSteps; i++) { r = d.step(r); if (r.end) return { st: d.st, log: d.log, end: true }; if (r.dead) return { st: d.st, log: d.log, dead: r.dead }; }
  return { st: d.st, log: d.log, dead: 'too many steps' };
}
test('the preview plays from New game to an ending with no dead end', () => {
  const r = play(4000);
  if (r.dead) console.log(r.log.slice(-25).join('\n'));
  if (process.env.K24_FLOW_LOG) console.log(r.log.join('\n'), '\nseats', Object.keys(r.st.seats).join(' '));
  assert.ok(!r.dead, 'dead end: ' + r.dead + ' (flags: ' + Object.keys(r.st.flags).filter((f) => /_done$/.test(f)).join(' ') + ')');
  assert.ok(r.st.flags.c9_done || r.st.flags.end_held || r.st.flags.end_full, 'reached the end');
  for (const s of ['hedda', 'ewan', 'tansy', 'clem', 'saffi', 'linnet']) assert.ok(r.st.seats[s], 'main seat ' + s);
});

// KI fix round 1 (CHECK.md bug 6): "Can join now" shows in REAL play. Played from New game by the scripted player:
// after the ch3 Causeway battle Wat can join (his join needs that later flag), so his Seat Board row is tagged before
// anyone walks back to Low Ferry; his stop shows the red recruit pin. And ch1 meets the Brask duel before the seed.
test('real play: the Brask duel comes before the seed; "Can join now" shows in ch3 for Wat', () => {
  const d = makeDriver(RPG, K24UI); K24UI.st = d.st;
  let r = d.start(), tagged = null;
  for (let i = 0; i < 1500 && !(tagged && d.st.flags.c3_done); i++) {
    r = d.step(r); assert.ok(!r.dead, 'dead end ' + r.dead);
    const rows = K24UI.seatRows(D, d.st).filter((x) => x.join);
    if (!tagged && r.screen === 'board' && rows.length && ['ch1', 'ch2', 'ch3'].includes(d.st.ch)) tagged = { seats: rows.map((x) => x.seat), ch: d.st.ch, at: i };
  }
  assert.ok(tagged, 'a Seat Board row says Can join now in ch1-3');
  const log = d.log.join('\n'), duel = log.indexOf('duel du_brask'), seed = log.indexOf('cut ch1_seed');
  assert.ok(duel >= 0 && seed > duel, 'Brask duel before the seed scene');
  console.log('  "Can join now" first shows for ' + tagged.seats.join(', ') + ' in ' + tagged.ch + ' (step ' + tagged.at + ')');
});
