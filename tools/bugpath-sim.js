// Bug Path bot sim. Not shipped. Run from the repo root:
//   node tools/bugpath-sim.js [runs=200] [maps=1,2,3] [bots=smart,random,pinOnly,noUpgrades,noLamp] [tree=empty|half|full|d4|d5|max]
// MK=bits (v1.129.0) plays with Swarm marks on: 1 Hide, 2 Swarm, 4 Elite Call, 8 Quick Feet, 16 Lean Purse.
// MKK=w:k,w:k sets MARK_K (the mark sizes a world) for tuning.
// SWAP=stamp:glue (v1.139.0): the Stamp's kit slot and builds go to another tower (the no-Stamp and support-kit runs).
// BAN=1 (v1.143.0): the stage's tower bans, each banned tower's slot and builds to its "Try" tower (SWAP a list: a:b+c:d).
// HPX=m:x,m:x scales a stage's health (tuning).
// EARLY=1 (review fix 12): the smart bot calls each wave early, as soon as its last bug is out (off by default: the bands).
// Each bot follows a build list; tiles are picked from the 3 best by path cover (seeded random).
// tests/logic-bugpath.test.js requires run() for its bot checks.
const BP = require('../games/bugpath/bugpath.js');

function rngOf(seed) { let x = seed * 2654435761 >>> 0 || 1; return () => ((x = (x ^= x << 13, x ^= x >>> 17, x ^= x << 5) >>> 0) / 4294967296); }

function cover(s, k, c, r) {
  const range = BP.TOWERS[k].range, tp = [c + 0.5, r + 0.5], far = FAR[s.map];
  let n = 0;
  for (const p of s.paths) if (!p.air) {
    let np = 0; for (let d = 0; d < p.len; d += 0.25) if (!BP.hideAt(p, d) && BP.dist(BP.posAt(p, d), tp) <= range) np++;   // routes v2: not the flyers' copy, not in a tunnel
    // combo-balance split paths (FAR): a road already covered by more towers counts less, so the bot builds by both roads
    n += far ? np / (1 + s.towers.filter((t) => BP.TOWERS[t.k].range > 0.5 && roadNear(p, BP.towerPos(t), BP.TOWERS[t.k].range)).length) : np;
  }
  return n;
}
const FAR = { 27: 1 };   // (tried on 8, 16, 23 too: Trunk Room's Lamps then miss the dark middle, full 74 -> 19)
function roadNear(p, tp, range) { for (let d = 0; d < p.len; d += 0.5) if (!BP.hideAt(p, d) && BP.dist(BP.posAt(p, d), tp) <= range) return true; return false; }
// Snap Trap (scratch): a road square, scored by how many Pin-range towers cover it (bugs slow there less often: keep simple).
function roadCover(s, c, r) { return s.towers.filter((t) => BP.dist(BP.towerPos(t), [c + 0.5, r + 0.5]) <= 2).length + 0.01 * (c + r); }
const LAMP_NEAR = process.env.LAMP_NEAR != null ? +process.env.LAMP_NEAR : 0.25;   // Warm Glow placement weight
function bestTile(s, k, rnd) {
  const list = [];
  // Mirror (scratch): only squares within 2.5 of a Lamp, scored by road cover times Lamps near.
  const lamps = s.towers.filter((t) => t.k === 'lamp').map((t) => BP.towerPos(t));
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (BP.canBuild(s, c, r, null, k)) {
    // Lamp (v1.102.3, Warm Glow): near the bot's towers, so its light speeds them up (cover x towers within 2.8).
    if (k === 'lamp') { const near = s.towers.filter((t) => t.k !== 'lamp' && BP.dist(BP.towerPos(t), [c + 0.5, r + 0.5]) <= 2.8).length; list.push([cover(s, k, c, r) * (1 + LAMP_NEAR * near), c, r]); continue; }
    if (k === 'mirror') { const near = lamps.filter((p) => BP.dist(p, [c + 0.5, r + 0.5]) <= 2.5).length; if (near) list.push([cover(s, k, c, r) * (1 + near), c, r]); continue; }
    // Torch (v1.105.0): road cover times (1 + 2 x the oil squares in its range).
    // Storm Rod (v1.106.0): road cover times (1 + the wet squares in its range). Rain Barrel: within 1.5 of a Rod.
    if (k === 'rod') { const wet = Object.keys(s.wetSq || {}).filter((q) => { const [wc, wr] = q.split(',').map(Number); return BP.dist([wc + 0.5, wr + 0.5], [c + 0.5, r + 0.5]) <= BP.TOWERS.rod.range; }).length; list.push([cover(s, k, c, r) * (1 + wet), c, r]); continue; }
    if (k === 'barrel') { const rods = s.towers.filter((t) => t.k === 'rod').map((t) => BP.towerPos(t)), near = rods.filter((q) => BP.dist(q, [c + 0.5, r + 0.5]) <= 1.8).length; list.push([cover(s, k, c, r) * (1 + 2 * near), c, r]); continue; }
    if (k === 'torch') { const oil = Object.keys(s.oil || {}).filter((q) => { const [oc, orr] = q.split(',').map(Number); return BP.dist([oc + 0.5, orr + 0.5], [c + 0.5, r + 0.5]) <= BP.TOWERS.torch.range; }).length; list.push([cover(s, k, c, r) * (1 + 2 * oil), c, r]); continue; }
    // v1.128.0: a Candle near the bot's Pins / Tacks / Ink Pots (road in its flame x shooters within 1.6); a Honey Pot
    // on the worst square (it needs no road); a Sugar Cube on the road like the Snap Trap.
    if (k === 'candle') { const sh = s.towers.filter((t) => ['pin', 'tack', 'ink'].includes(t.k) && BP.dist(BP.towerPos(t), [c + 0.5, r + 0.5]) <= 1.6).length; if (sh) list.push([cover(s, k, c, r) * (1 + 2 * sh), c, r]); continue; }
    if (k === 'honey') { list.push([-cover(s, 'pin', c, r), c, r]); continue; }
    list.push([k === 'trap' || k === 'sugar' ? roadCover(s, c, r) : cover(s, k, c, r), c, r]);
  }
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
  noLamp: () => SMART.concat(LOOP, LOOP, LOOP).filter((x) => !x.includes('lamp')),
  // combo-balance (bug-path-2/combo-balance): CORE=a,b builds only those 2 towers (a the hitter, b the helper), KIT=a,b
  core: () => coreOf((process.env.CORE || 'rod,barrel').split(','))
};
function coreOf(c) {
  const [a, b] = c, out = [a, b, 'up ' + a, 'up ' + b, a, 'up ' + a, 'up ' + a, 'up ' + a, 'up ' + b, 'up ' + b];
  for (let i = 0; i < 12; i++) out.push(a, 'up ' + a, 'up ' + a, 'up ' + a, i % 2 ? b : a, 'up ' + (i % 2 ? b : a), 'up ' + (i % 2 ? b : a), 'up ' + (i % 2 ? b : a));
  return out;
}

// Forks (v1.101.0): the side the bot takes at the last upgrade. BOT_FORKS per world (unlisted: the 'today' side).
// FORK env (or setFork) overrides: today | a | b | pin:a,ink:b (unlisted towers: today).
// v1.126.0 (hidden-lamp): from the Kitchen on the bot takes Big Needle, the Pin side that sees hidden bugs (Triple Shot no longer does).
const BOT_FORKS = { 1: { pin: 'b' }, 2: { pin: 'b' }, 3: { pin: 'a' }, 4: { pin: 'a' }, 5: { pin: 'a' }, 6: { pin: 'a' } };
let FORK = process.env.FORK || 'bot', W_NOW = 1;
function sideOf(k) {
  if (FORK === 'bot') return BOT_FORKS[W_NOW][k] || BP.FORK_TODAY[k];
  if (FORK === 'today') return BP.FORK_TODAY[k]; if (FORK === 'a' || FORK === 'b') return FORK;
  const m = FORK.split(',').map((x) => x.split(':')).find((x) => x[0] === k); return m ? m[1] : BP.FORK_TODAY[k];
}
function setFork(f) { FORK = f || 'bot'; }
const FOCUS_W = { 2: 'lamp', 3: 'lamp' };
// Each world's kit: its required towers first (BP.REQUIRED), then the bot's picks; extra builds of the required towers.
// v1.123.0 the Garden: Sprinkler (required) + Slingshot, Pin, Ink, Lamp, Stamp (Glue out); one Slingshot taken to Pebble Burst after the first 14 builds.
const KITS = { 2: ['sling', 'pin', 'ink', 'lamp', 'stamp'], 3: ['pin', 'ink', 'lamp', 'stamp'], 4: ['pin', 'ink', 'stamp', 'glue'], 5: ['pin', 'ink', 'lamp', 'stamp'], 6: ['pin', 'ink', 'lamp', 'stamp'] };   // the Garage: Torch + Fan required   // the Attic: Glue over Pepper (Pepper 51-54% full tree, Glue 76-88%)
const EXTRA = { 2: [14, ['sling', 'up sling', 'up sling']], 6: [3, ['rod', 'barrel', 'up rod', 'pin', 'up pin', 'up rod', 'pin', 'up pin', 'up barrel']], 3: [4, ['tack', 'tack', 'up tack', 'tack']], 4: [9, ['mirror', 'up mirror', 'mirror', 'up mirror']], 5: [3, ['torch', 'fan', 'up torch', 'pin', 'up pin', 'up torch', 'pin', 'up pin', 'up pin']] };
const BAN_FILL = { 25: 'sniper' };   // (v1.146.0 Mole Hill's Glue ban has a Try: the Factory)
// v1.146.0 the Factory's Mix chip a world (the design sims): Ink where Stamps meet shells, Oil by the Garage Torches, else Water
const MIX_AUTO = { 1: 'ink', 2: 'water', 3: 'ink', 4: 'water', 5: 'oil', 6: 'water' };
if (process.env.HPX) process.env.HPX.split(',').forEach((x) => { const [m, k] = x.split(':'); BP.MAPS[m].hp *= +k; });
if (process.env.MKK) process.env.MKK.split(',').forEach((x) => { const [w, k] = x.split(':'); BP.MARK_K[w] = +k; });
const EARLY = process.env.EARLY === '1';
function act(s, plan, rnd) {
  for (let guard = 0; guard < 5 && plan.length; guard++) {
    const it = plan[0];
    if (it.startsWith('up ')) {
      const k = it.slice(3), t = s.towers.filter((x) => x.k === k && x.lvl < 2).sort((a, b) => a.lvl - b.lvl)[0];
      if (!t) { plan.shift(); continue; }
      if (!BP.upgrade(s, t, sideOf(k))) return; plan.shift();
    } else if (it.startsWith('base ')) {                             // v1.128.0 a base on the best square for the next build
      const bk = it.slice(5), nx = plan.slice(1).find((x) => !x.startsWith('up ') && !x.startsWith('base ') && BP.TOWERS[x] && !BP.TOWERS[x].road && x !== 'honey');
      if (s.gold < BP.BASES[bk].cost) return;
      const bt = nx ? bestTile(s, nx, rnd) : null;
      if (!bt || !BP.placeBase(s, bk, bt[1], bt[2])) { plan.shift(); continue; }
      s.want = [bt[1], bt[2]]; plan.shift();
    } else {
      if (s.gold < BP.costOf(s, it)) return;
      const tile = s.want && !BP.TOWERS[it].road && it !== 'honey' && BP.canBuild(s, s.want[0], s.want[1], null, it) ? [0, s.want[0], s.want[1]] : bestTile(s, it, rnd); if (!tile) { plan.shift(); continue; }
      if (s.want && tile[1] === s.want[0] && tile[2] === s.want[1]) s.want = null;
      if (s.gold < BP.buildCost(s, it, tile[1], tile[2])) return;   // v1.127.0 a high shelf costs 40 more
      const nt = BP.build(s, it, tile[1], tile[2]); plan.shift();
      if (nt && it === 'factory') BP.setMix(nt, MIX_AUTO[W_NOW]);   // v1.146.0 the bot's Mix chip
    }
  }
}

// Tree stand-ins for the bot (v1.97.0): the side it takes in each row (a/b), Common first then each tower.
// half = rows 1-2 of every branch, full = every row.
const BOT_SIDES = { common: 'aaab', pin: 'aab', ink: 'abb', glue: 'abb', lamp: 'bab', stamp: 'abb', sprinkler: 'abb', tack: 'aab', pepper: 'aba', mirror: 'abb', trap: 'aab', torch: 'abb', fan: 'aab', rod: 'abb', barrel: 'abb', sling: 'aaa', sniper: 'aab', sugar: 'aaa', candle: 'aaa', honey: 'aaa', flytrap: 'aaa', factory: 'aaa' };
// v1.144.0 trees v2: the bot's side in each new row (tower rows 4-5, Common rows 5-10), from the design's BOT.
// tree 'full' stays the today tree (rows 1-3, Common 1-4: the bands); 'max' adds every new row; 'd4' adds tower row 4 only.
const BOT_SIDES2 = { common: 'baaabb', pin: 'aa', ink: 'ba', glue: 'aa', lamp: 'bb', stamp: 'aa', torch: 'aa', fan: 'ba', mirror: 'ba', sprinkler: 'aa', tack: 'aa', pepper: 'aa', sugar: 'a', trap: 'aa', candle: 'aa', sling: 'aa', sniper: 'aa', rod: 'aa', barrel: 'aa', flytrap: 'aa', factory: 'ba', honey: 'a' };
function treeOf(kind) {
  const t = {};
  if (!kind || kind === 'empty') return t;
  if (kind === 'max' || kind === 'd4' || kind === 'd5') {
    for (const br of BP.BRANCHES) {
      BOT_SIDES[br].split('').forEach((side, i) => { t[BP.treeKey(br, i)] = side; });
      const n0 = BOT_SIDES[br].length;
      BOT_SIDES2[br].split('').forEach((side, i) => { if (kind === 'max' || (br !== 'common' && (kind === 'd5' || i === 0))) t[BP.treeKey(br, n0 + i)] = side; });
    }
    return t;
  }
  if (kind.startsWith('box:')) { kind.slice(4).split('+').forEach((x) => { const [br, row, side] = x.split(':'); t[BP.treeKey(br, +row)] = side; }); return t; }
  for (const br of BP.BRANCHES) BOT_SIDES[br].split('').forEach((side, i) => { if (kind === 'full' || i < 2) t[BP.treeKey(br, i)] = side; });
  return t;
}
function run(bot, seed, map, tree) {
  const W = BP.worldOf(map || 1).id; W_NOW = W;
  // World 3 (v1.99.0): the bot takes Pin, Ink, Glue, Lamp, Stamp and the Pepper Shaker (6 of the 8 towers).
  // v1.126.0 worlds 3-5: Sharp Eye (Pin row 3 a, Quick Pins see) over Sky Pin; the Roof keeps Sky Pin (rain shows Wet hidden bugs).
  const tr = treeOf(tree); if (tr['pin:2'] && W >= 3 && W <= 5) tr['pin:2'] = 'a';
  const rnd = rngOf(seed), s = BP.newGame(map || 1, { tree: tr, kit: process.env.KIT ? process.env.KIT.split(',') : KITS[W] ? BP.REQUIRED[W].concat(KITS[W]) : undefined, mk: +(process.env.MK || 0) }), plan = BOTS[bot](rnd);
  // World 4 (v1.100.0): the dark: the bot builds 2 more Lamps early (and the Pepper Shaker as in the Kitchen).
  if (bot === 'smart' && W === 4) plan.splice(2, 0, 'lamp'), plan.splice(8, 0, 'lamp', 'up lamp');
  // v1.131.1 GLAMP=1: the Garage bot builds one Lamp more at plan step GLAMP_AT (12), for the Elder Dust. Off by default:
  // tried as the Big Garage fix (empty 15 -> 1.5 only with health x1.6, full then 36), and it cost Oil Stain / Car Bay full 15-40 points.
  if (bot === 'smart' && W === 5 && process.env.GLAMP === '1') plan.splice(+(process.env.GLAMP_AT || 12), 0, 'lamp', 'up lamp');
  if (bot === 'smart' && W >= 3) plan.splice(6, 0, 'pepper', 'up pepper'), plan.splice(16, 0, 'pepper', 'up pepper', 'up pepper');
  // World 2 (v1.98.0): the smart bot also builds 2 Sprinklers (World 1 plans are unchanged).
  if (bot === 'smart' && BP.worldOf(s.map).id === 2) plan.splice(6, 0, 'sprinkler', 'up sprinkler'), plan.splice(16, 0, 'sprinkler', 'up sprinkler', 'up sprinkler');
  if (bot === 'smart' && process.env.EXTRA) plan.splice(+(process.env.EXTRA_AT || 10), 0, ...process.env.EXTRA.split(','));
  else if (bot === 'smart' && EXTRA[W]) plan.splice(EXTRA[W][0], 0, ...EXTRA[W][1]);
  // v1.124.0 the Garage and the Roof, SN=1: the bot builds a Sniper at plan step SN_AT (24) with its 2 ups 6 and 12
  // steps later (one a map; it starts on Strongest). SN_DROP: the kit tower it gives up (default none = a 7th slot, so
  // the Sniper is measured on its own; a kit swap moves the bot more than the Sniper does: Ink out alone takes Tool
  // Wall empty 0 -> 46). Off by default: the bands are the 6-tower kits.
  if (bot === 'smart' && W >= 5 && process.env.SN === '1') {
    const drop = process.env.SN_DROP || 'none', at = +(process.env.SN_AT || 24), i = s.kit.indexOf(drop);
    if (i >= 0) s.kit[i] = 'sniper'; else if (drop === 'none') s.kit.push('sniper');   // none: a 7th slot (measures the Sniper alone)
    plan.splice(at + 12, 0, 'up sniper'); plan.splice(at + 6, 0, 'up sniper'); plan.splice(at, 0, 'sniper');
  }
  // v1.128.0 the new towers and bases, off by default (the bands are the 6-tower kits). TB=flytrap|sugar|candle|honey|factory
  // puts the tower in a 7th slot with the design's plan; TBB=cork|heat|coin|mag puts a base before the 1st and 9th build.
  const TB = process.env.TB;
  if (bot === 'smart' && TB && BP.TOWERS[TB] && BP.worldOpen({ best: Object.fromEntries(BP.MAP_IDS.map((m) => [m, { won: true, lives: 20 }])) }, BP.TOWER_WORLD[TB])) {
    s.kit.push(TB);
    const P = { factory: [[8, TB], [9, 'up ' + TB], [20, 'up ' + TB]], flytrap: [[10, TB], [20, 'up ' + TB], [21, 'up ' + TB]], sugar: [[14, 'up ' + TB], [15, 'up ' + TB]], candle: [[8, TB], [9, 'up ' + TB], [20, 'up ' + TB]], honey: [[3, TB], [16, 'up ' + TB], [17, 'up ' + TB]] }[TB] || [];
    P.slice().reverse().forEach((x) => plan.splice(x[0], 0, x[1]));
    if (TB === 'sugar') s.keepSugar = 1;
  }
  if (bot === 'smart' && process.env.TBB) { plan.splice(8, 0, 'base ' + process.env.TBB); plan.splice(0, 0, 'base ' + process.env.TBB); }
  // v1.139.0 SWAP=a:b (boss-answers, support-clusters side runs): tower a's kit slot and every a build in the plan go to b.
  // v1.143.0 SWAP takes a list (a:b+c:d). BAN=1: the stage's bans (BP.BANS, all towers owned) as swaps to their "Try"
  // tower; a ban with no Try (Glue on Mole Hill / Big Garage) goes to BAN_FILL (the design sims' fill).
  const swaps = process.env.SWAP ? process.env.SWAP.split('+') : [];
  if (process.env.BAN === '1') BP.bansOf(null, map || 1).forEach((x) => swaps.push(x.k + ':' + (x.t || BAN_FILL[map])));
  if (bot === 'smart') for (const pr of swaps) {
    const [a, b] = pr.split(':'), i = s.kit.indexOf(a);
    if (i >= 0) { if (s.kit.includes(b)) s.kit.splice(i, 1); else s.kit[i] = b; }
    else if (BP.TOWERS[b] && !s.kit.includes(b) && s.kit.length < BP.KIT) s.kit.push(b);   // v1.146.0 a free slot takes the Try tower (Mole Hill: Glue's Try, the Factory)
    for (let j = 0; j < plan.length; j++) if (plan[j] === a) plan[j] = b; else if (plan[j] === 'up ' + a) plan[j] = 'up ' + b;
    if (b === 'sugar') s.keepSugar = 1;
  }
  // Towers not in the kit (Glue in the Kitchen and the Attic) drop out of the plan.
  if (bot === 'smart') for (let i = plan.length - 1; i >= 0; i--) if (!plan[i].startsWith('base ') && !BP.inKit(s, plan[i].replace('up ', ''))) plan.splice(i, 1);
  if (bot === 'smart' && process.env.DROP) { const d = process.env.DROP.split(','); for (let i = plan.length - 1; i >= 0; i--) if (d.includes(plan[i].replace('up ', ''))) plan.splice(i, 1); }
  // FOCUS=k1,k2 (or all): each such tower is taken to max right after it is built (its later 'up' items go)
  // v1.102.3: in the Garden and the Kitchen the bot takes its first Lamp to Warm Glow at once, near its towers.
  const FOC = process.env.FOCUS != null ? process.env.FOCUS : FOCUS_W[W] || '';
  if (bot === 'smart' && FOC) {
    const fo = FOC === 'all' ? BP.ORDER : FOC.split(','); const out = [];
    plan.forEach((x) => { const k = x.replace('up ', ''); if (!fo.includes(k)) return out.push(x); if (x.startsWith('up ')) return; out.push(x, 'up ' + k, 'up ' + k); });
    plan.length = 0; plan.push(...out);
  }
  const dt = 0.05; let tick = 0;
  while (!s.over) {
    // v1.128.0 TB=sugar: between waves keep 1 Sugar Cube up (40 gold to spare)
    if (s.keepSugar && !s.towers.some((t) => t.k === 'sugar') && s.gold >= BP.costOf(s, 'sugar') + 40) { const tl = bestTile(s, 'sugar', rnd); if (tl) BP.build(s, 'sugar', tl[1], tl[2]); }
    act(s, plan, rnd);
    if (!s.running) BP.startWave(s);
    while (s.running && !s.over && s.time <= 5000) {
      BP.step(s, dt); if (++tick % 20 === 0) act(s, plan, rnd);
      if (EARLY && BP.canCall(s)) { act(s, plan, rnd); BP.callEarly(s); }   // review fix 12, EARLY=1: call each wave as soon as its last bug is out
    }
    if (s.time > 5000) break;
  }
  return { won: s.won, wave: s.wave, lives: s.lives, time: s.time, towers: s.towers, early: s.early || 0 };
}

module.exports = { setFork, run, BOTS, treeOf, BOT_SIDES, BOT_SIDES2, BOT_FORKS, KITS, bestTile, rngOf };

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
