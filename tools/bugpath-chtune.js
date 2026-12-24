// Bug Path Challenge key rows (design bug-path-2/combo-balance part 2). Not shipped. Run from the repo root:
//   node tools/bugpath-chtune.js runs stages      e.g. 30 1-30
// For each challenge: candidate (theme, key box) pairs from its kit, each at a few strengths (every 3rd, 2nd, every
// plain bug from 40% of the waves). For each: the exact plan with only the key box (its proof: gold?), and the
// loose-plan player (tools/bugpath-chsim.js) at the max tree with the key box vs with that row's other side.
// Prints one JSON line a candidate; the pick is the widest key - other gap whose proof holds at gold.
const BP = require('../games/bugpath/bugpath.js');
const CS = require('./bugpath-chsim.js');
const SIM = require('./bugpath-sim.js');
const runs = +(process.argv[2] || 30);
const st = []; (process.argv[3] || '1-30').split(',').forEach((x) => { const [a, b] = x.split('-').map(Number); for (let m = a; m <= (b || a); m++) st.push(m); });
function cands(kit) {
  const c = [], has = (k) => kit.includes(k);
  if (has('rod')) c.push(['hide', 'rod:2:a']);
  if (has('rod') && (has('barrel') || has('sprinkler'))) c.push(['b', 'rod:3:c']);
  if (has('pin')) c.push(['hide', 'pin:2:a']);
  if (has('sniper')) c.push(['hide', 'sniper:2:a']);
  if (has('flytrap')) c.push(['hide', 'flytrap:2:a']);
  if (has('sling')) c.push(['fly', 'sling:2:a']);
  if (has('tack')) c.push(['fly', 'tack:1:b']);
  if (has('torch')) c.push(['r', 'torch:3:c']);
  return c;
}
function other(key) { const [br, row, sd] = key.split(':'), n = BP.TREE[br].rows[+row].length; return br + ':' + row + ':' + 'abc'[('abc'.indexOf(sd) + 1) % n]; }
function treeWith(base, key) { const [br, row, sd] = key.split(':'), t = Object.assign({}, base); t[BP.treeKey(br, +row)] = sd; return t; }
function rate(m, tree) { let w = 0; for (let i = 1; i <= runs; i++) if (CS.playPlanTree(m, tree, i).won) w++; return Math.round(1000 * w / runs) / 10; }
for (const m of st) {
  const C = BP.CHALLENGES[m], s0 = BP.newChallenge(m), W = s0.waves, max = SIM.treeOf('max');
  const keep = C.theme;
  const ev = [1, 2, 3];
  for (const [k, key] of cands(C.kit)) {
    for (const fr of (process.env.FROMS || '0.4').split(',').map(Number)) for (const every of k === 'fly' ? [1] : ev) {
      const from = Math.ceil(W * fr) + 1;
      C.theme = [{ k, from, every }];
      const ex = CS.playPlanTree(m, treeWith({}, key), 0), off = CS.playPlanTree(m, {}, 0);
      const r = { m, name: C.name, k, key, every, from, proof: ex.won ? (ex.lives >= 20 ? 'gold' : 'silver ' + ex.lives) : 'lost w' + ex.wave, off: off.won ? off.lives : 'lost', yes: rate(m, treeWith(max, key)), no: rate(m, treeWith(max, other(key))) };
      console.log(JSON.stringify(r));
    }
  }
  C.theme = keep;
}
