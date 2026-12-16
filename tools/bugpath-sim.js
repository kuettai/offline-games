// Bug Path bot sim. Not shipped. Run from the repo root:
//   node tools/bugpath-sim.js [runs=200] [maps=1,2,3] [bots=smart,random,pinOnly,noUpgrades,noLamp] [tree=empty|half|full]
// Each bot follows a build list; tiles are picked from the 3 best by path cover (seeded random).
// tests/logic-bugpath.test.js requires run() for its bot checks.
const BP = require('../games/bugpath/bugpath.js');

function rngOf(seed) { let x = seed * 2654435761 >>> 0 || 1; return () => ((x = (x ^= x << 13, x ^= x >>> 17, x ^= x << 5) >>> 0) / 4294967296); }

function cover(s, k, c, r) {
  const range = BP.TOWERS[k].range, tp = [c + 0.5, r + 0.5];
  let n = 0;
  for (const p of s.paths) for (let d = 0; d < p.len; d += 0.25) if (BP.dist(BP.posAt(p, d), tp) <= range) n++;
  return n;
}
function bestTile(s, k, rnd) {
  const list = [];
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (BP.canBuild(s, c, r)) list.push([cover(s, k, c, r), c, r]);
  list.sort((a, b) => b[0] - a[0]);
  return list[Math.floor(rnd() * Math.min(3, list.length))];
}

const SMART = ['pin', 'pin', 'ink', 'up pin', 'glue', 'up pin', 'ink', 'lamp', 'stamp', 'up ink', 'up ink', 'up stamp', 'up glue',
  'up lamp', 'pin', 'up pin', 'up pin', 'up ink', 'up ink', 'stamp', 'up stamp', 'lamp', 'up lamp', 'up lamp',
  'ink', 'up ink', 'up ink', 'stamp', 'up stamp', 'up stamp', 'up glue', 'glue', 'up glue', 'up glue'];
const LOOP = ['ink', 'up ink', 'up ink', 'stamp', 'up stamp', 'up stamp', 'lamp', 'up lamp', 'up lamp', 'pin', 'up pin', 'up pin'];
const BOTS = {
  smart: () => SMART.concat(LOOP, LOOP, LOOP),
  random: (rnd) => Array.from({ length: 80 }, () => (rnd() < 0.35 ? 'up ' : '') + BP.ORDER[Math.floor(rnd() * 5)]),
  pinOnly: () => Array(40).fill(['pin', 'up pin', 'up pin']).flat(),
  noUpgrades: () => SMART.filter((x) => !x.startsWith('up')).concat(['ink', 'stamp', 'lamp', 'pin'].flatMap((x) => Array(8).fill(x))),
  noLamp: () => SMART.concat(LOOP, LOOP, LOOP).filter((x) => !x.includes('lamp'))
};

function act(s, plan, rnd) {
  for (let guard = 0; guard < 5 && plan.length; guard++) {
    const it = plan[0];
    if (it.startsWith('up ')) {
      const k = it.slice(3), t = s.towers.filter((x) => x.k === k && x.lvl < 2).sort((a, b) => a.lvl - b.lvl)[0];
      if (!t) { plan.shift(); continue; }
      if (!BP.upgrade(s, t)) return; plan.shift();
    } else {
      if (s.gold < BP.costOf(s, it)) return;
      const tile = bestTile(s, it, rnd); if (!tile) { plan.shift(); continue; }
      BP.build(s, it, tile[1], tile[2]); plan.shift();
    }
  }
}

// Tree stand-ins for the bot (v1.97.0): the side it takes in each row (a/b), Common first then each tower.
// half = rows 1-2 of every branch, full = every row.
const BOT_SIDES = { common: 'aaab', pin: 'aab', ink: 'abb', glue: 'abb', lamp: 'bba', stamp: 'abb', sprinkler: 'abb', tack: 'aab', pepper: 'aba', mirror: 'abb', trap: 'aab' };
function treeOf(kind) {
  const t = {};
  if (!kind || kind === 'empty') return t;
  if (kind.startsWith('box:')) { kind.slice(4).split('+').forEach((x) => { const [br, row, side] = x.split(':'); t[BP.treeKey(br, +row)] = side; }); return t; }
  for (const br of BP.BRANCHES) BOT_SIDES[br].split('').forEach((side, i) => { if (kind === 'full' || i < 2) t[BP.treeKey(br, i)] = side; });
  return t;
}
function run(bot, seed, map, tree) {
  const W = BP.worldOf(map || 1).id;
  // World 3 (v1.99.0): the bot takes Pin, Ink, Glue, Lamp, Stamp and the Pepper Shaker (6 of the 8 towers).
  const rnd = rngOf(seed), s = BP.newGame(map || 1, { tree: treeOf(tree), kit: W >= 3 ? ['pin', 'ink', 'glue', 'lamp', 'stamp', 'pepper'] : undefined }), plan = BOTS[bot](rnd);
  // World 4 (v1.100.0): the dark: the bot builds 2 more Lamps early (and the Pepper Shaker as in the Kitchen).
  if (bot === 'smart' && W === 4) plan.splice(2, 0, 'lamp'), plan.splice(8, 0, 'lamp', 'up lamp');
  if (bot === 'smart' && W >= 3) plan.splice(6, 0, 'pepper', 'up pepper'), plan.splice(16, 0, 'pepper', 'up pepper', 'up pepper');
  // World 2 (v1.98.0): the smart bot also builds 2 Sprinklers (World 1 plans are unchanged).
  if (bot === 'smart' && BP.worldOf(s.map).id === 2) plan.splice(6, 0, 'sprinkler', 'up sprinkler'), plan.splice(16, 0, 'sprinkler', 'up sprinkler', 'up sprinkler');
  const dt = 0.05; let tick = 0;
  while (!s.over) {
    act(s, plan, rnd);
    if (!s.running) BP.startWave(s);
    while (s.running && !s.over && s.time <= 5000) { BP.step(s, dt); if (++tick % 20 === 0) act(s, plan, rnd); }
    if (s.time > 5000) break;
  }
  return { won: s.won, wave: s.wave, lives: s.lives, time: s.time };
}

module.exports = { run, BOTS, treeOf, BOT_SIDES };

if (require.main === module) {
  const RUNS = +(process.argv[2] || 200);
  const maps = (process.argv[3] || '1,2,3').split(',').map(Number);
  const bots = (process.argv[4] || Object.keys(BOTS).join(',')).split(',');
  const tree = process.argv[5] || 'empty';   // empty | half | full
  for (const map of maps) {
    console.log(`map ${map} (${BP.MAPS[map].name}), ${RUNS} runs per bot, tree ${tree}`);
    console.log('bot          win%  avg wave  lives(won)  play min');
    for (const bot of bots) {
      const rs = Array.from({ length: RUNS }, (_, i) => run(bot, i + 1, map, tree));
      const won = rs.filter((r) => r.won), lost = rs.filter((r) => !r.won);
      const avg = (a, f) => (a.length ? a.reduce((x, r) => x + f(r), 0) / a.length : 0);
      const at = {}; lost.forEach((r) => (at[r.wave] = (at[r.wave] || 0) + 1));
      console.log(bot.padEnd(12), (100 * won.length / RUNS).toFixed(1).padStart(5), avg(rs, (r) => r.wave).toFixed(1).padStart(9),
        avg(won, (r) => r.lives).toFixed(1).padStart(11), (avg(rs, (r) => r.time) / 60).toFixed(1).padStart(9), ' lost at:', JSON.stringify(at));
    }
  }
}
