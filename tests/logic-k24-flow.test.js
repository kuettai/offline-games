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
