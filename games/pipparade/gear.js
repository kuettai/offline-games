// Pip Parade gear and loot (v1.163.0; design offline-apps-design/block-quest/gear). The rules only, no DOM.
// Each hero has 2 slots: Tool and Trinket. 22 items, Common / Rare / Epic. A party wears at most EPIC_MAX Epics.
// A stage's first win of the local day always drops 1 item; later wins of it that day give REPEAT_XP and a REPEAT chance
// of a Common. Pity: a Rare or better by the PITY.r-th fresh drop, an Epic by the PITY.e-th. A double melts into dust;
// dust makes an item +1 / +2 (UP_COST). Save: save.gear (blank() for an old save).
// PQGear.stats(...) builds the gear stats the engine reads (PQ.newRun's 8th argument; pipparade.js GEAR hooks).
(function (root) {
  'use strict';
  // stat: the engine field. v: value at +0. up: added per +1. for/skill: an Epic Tool for one hero's one skill (its 2-chain gets
  // a taste of the 3-chain bonus). en: that Epic's number. plus/pv: an Epic's +1/+2 add pv per step to plus.
  // says: words; {n} = the value (as % when pct), {e} = en.
  var ITEMS = {
    toothpick: { name: 'Toothpick', slot: 'tool', r: 'c', stat: 'dmg', v: 0.02, up: 0.005, pct: 1, says: 'damage +{n}' },
    pencil: { name: 'Pencil Stub', slot: 'tool', r: 'c', stat: 'auto', v: 0.06, up: 0.02, pct: 1, says: 'auto hits +{n}' },
    clothespin: { name: 'Clothespin', slot: 'tool', r: 'c', stat: 'stun', v: 0.2, up: 0.1, says: 'stuns this hero makes last +{n} s' },
    needle: { name: 'Sewing Needle', slot: 'tool', r: 'r', stat: 'dmg', v: 0.03, up: 0.005, pct: 1, says: 'damage +{n}' },
    crayon: { name: 'Crayon Wand', slot: 'tool', r: 'r', stat: 'aoe', v: 0.03, up: 0.01, pct: 1, says: 'skills that hit 2+ foes +{n}' },
    fork: { name: 'Fork', slot: 'tool', r: 'r', stat: 'one', v: 0.03, up: 0.01, pct: 1, says: 'skills that hit 1 foe +{n}' },
    ladle: { name: 'Ladle', slot: 'tool', r: 'r', stat: 'heal', v: 0.03, up: 0.01, pct: 1, says: 'heals +{n}' },
    hammer: { name: 'Thimble Hammer', slot: 'tool', r: 'e', for: 'pip', skill: 0, stat: 'dmg', v: 0, up: 0.01, pct: 1, says: 'Bash: a 2-chain stuns 1 s too' },
    cork: { name: 'Cork Helm', slot: 'tool', r: 'e', for: 'tuff', skill: 1, stat: 'dmg', v: 0, up: 0.01, pct: 1, says: 'Wall: a 2-chain shields the whole party' },
    pin: { name: 'Safety Pin', slot: 'tool', r: 'e', for: 'nip', skill: 0, stat: 'dmg', v: 0, up: 0.01, pct: 1, says: 'Snip: a 2-chain always doubles' },
    band: { name: 'Rubber Band', slot: 'tool', r: 'e', for: 'peg', skill: 0, stat: 'dmg', v: 0, up: 0.01, pct: 1, says: 'Shot: a 2-chain pierces the two back foes' },
    sock: { name: 'Static Sock', slot: 'tool', r: 'e', for: 'zap', skill: 0, stat: 'dmg', v: 0, up: 0.01, pct: 1, says: 'Spark: a 2-chain knocks lids off' },
    strainer: { name: 'Tea Strainer', slot: 'tool', r: 'e', for: 'brew', skill: 0, stat: 'heal', v: 0, up: 0.01, pct: 1, en: 5, says: 'Sip: a 2-chain heals everyone {e} too' },
    button: { name: 'Lucky Button', slot: 'trinket', r: 'c', stat: 'hp', v: 0.02, up: 0.005, pct: 1, says: 'max HP +{n}' },
    felt: { name: 'Felt Pad', slot: 'trinket', r: 'c', stat: 'take', v: 0.015, up: 0.005, pct: 1, says: 'small hits on this hero -{n}' },
    marble: { name: 'Marble', slot: 'trinket', r: 'c', stat: 'meter0', v: 1, up: 1, says: 'the charm starts each stage at {n}' },
    acorn: { name: 'Acorn Cap', slot: 'trinket', r: 'r', stat: 'hp', v: 0.03, up: 0.005, pct: 1, says: 'max HP +{n}' },
    scarf: { name: 'Sock Scarf', slot: 'trinket', r: 'r', stat: 'bigTake', v: 0.05, up: 0.01, pct: 1, says: 'big attacks on this hero -{n}' },
    tealight: { name: 'Tea Light', slot: 'trinket', r: 'r', stat: 'rest', v: 0.02, up: 0.005, pct: 1, says: 'the rest after a wave heals +{n} of max HP' },
    goldthimble: { name: 'Gold Thimble', slot: 'trinket', r: 'e', stat: 'waveSh', v: 6, up: 2, says: 'a {n} shield at each wave start' },
    globe: { name: 'Snow Globe', slot: 'trinket', r: 'e', stat: 'freeGuard', v: 1, up: 0, plus: 'hp', pv: 0.01, says: 'the party\u2019s first big attack of a stage lands at 25%' },
    feather: { name: 'Feather', slot: 'trinket', r: 'e', stat: 'last', v: 1, up: 0, plus: 'hp', pv: 0.01, says: 'once a stage, a hit that would drop this hero leaves 1 HP' },
    // v1.175.0 world gear (design offline-apps-design/block-quest/worlds). home: the worlds (0-4) where it drops 3x as often.
    // party: worn by one hero, it gives the whole party its number (resist). Resist caps at PQ.RES_CAP.
    mitt: { name: 'Oven Mitt', slot: 'trinket', r: 'r', stat: 'heat', v: 0.1, up: 0.025, pct: 1, party: 1, home: [1], says: 'the party: Heat resist +{n}' },
    cap: { name: 'Shower Cap', slot: 'trinket', r: 'r', stat: 'damp', v: 0.1, up: 0.025, pct: 1, party: 1, home: [2], says: 'the party: Damp resist +{n}' },
    boot: { name: 'Rubber Boot', slot: 'trinket', r: 'r', stat: 'spark', v: 0.1, up: 0.025, pct: 1, party: 1, home: [3], says: 'the party: Spark resist +{n}' },
    mask: { name: 'Dust Mask', slot: 'trinket', r: 'r', stat: 'dust', v: 0.1, up: 0.025, pct: 1, party: 1, home: [4], says: 'the party: Dust resist +{n}' },
    soap: { name: 'Soap Chip', slot: 'trinket', r: 'c', stat: 'clean', v: 0.25, up: 0.05, pct: 1, home: [1, 2], says: 'statuses on this hero last -{n}' },
    file: { name: 'Nail File', slot: 'tool', r: 'r', stat: 'pierce', v: 0.2, up: 0.05, pct: 1, home: [1, 3], says: 'Physical hits ignore {n} of armour' },
    glow: { name: 'Glow Stick', slot: 'tool', r: 'r', stat: 'wpierce', v: 0.2, up: 0.05, pct: 1, home: [2, 4], says: 'Spell hits ignore {n} of ward' }
  };
  var IDS = Object.keys(ITEMS);
  var RAR = { c: { name: 'Common', melt: 1 }, r: { name: 'Rare', melt: 3 }, e: { name: 'Epic', melt: 8 } };
  var UP_COST = [4, 8], MAX_UP = 2, EPIC_MAX = 1, REPEAT_XP = 1;
  // w: weights Common / Rare / Epic. fresh: a stage's first win today; fresh3: with 3 stars; boss: the Attic's; repeat: won today already.
  var DROP = { fresh: { chance: 1, w: [62, 30, 8] }, fresh3: { chance: 1, w: [50, 38, 12] }, boss: { chance: 1, w: [30, 55, 15] }, boss5: { chance: 1, w: [0, 75, 25] }, repeat: { chance: 0.1, w: [100, 0, 0] } };
  var HOME = 3; // a world's own gear (ITEMS[id].home) weighs HOME in its drops, the rest 1
  var PITY = { r: 4, e: 10 };
  var ZERO = { hp: 0, dmg: 0, auto: 0, stun: 0, aoe: 0, one: 0, heal: 0, take: 0, bigTake: 0, rest: 0, meter0: 0, waveSh: 0, freeGuard: 0, last: 0, epic: null, en: 0, heat: 0, damp: 0, spark: 0, dust: 0, clean: 0, pierce: 0, wpierce: 0 };
  var NST = 25, BOSS_N = 5; // stages (5 worlds x 5); stage 5 of each world is its boss

  function blank() { return { own: {}, on: {}, dust: 0, pity: [0, 0], day: '', won: [], played: [] }; }
  // An old or broken save.gear: a clean one, keeping what is valid (unknown ids and bad numbers are dropped).
  function fix(g) {
    var o = blank(); if (!g || typeof g !== 'object') return o;
    if (g.own && typeof g.own === 'object') for (var id in g.own) if (ITEMS[id]) o.own[id] = Math.max(0, Math.min(MAX_UP, g.own[id] | 0));
    if (g.on && typeof g.on === 'object') for (var h in g.on) {
      var a = Array.isArray(g.on[h]) ? g.on[h] : [];
      o.on[h] = [0, 1].map(function (k) { var x = a[k]; return x && o.own[x] != null && ITEMS[x].slot === (k ? 'trinket' : 'tool') ? x : null; });
    }
    var seen = {}; // one hero wears an item at a time
    for (var hh in o.on) o.on[hh] = o.on[hh].map(function (x) { if (!x || seen[x]) return null; seen[x] = 1; return x; });
    o.dust = Math.max(0, g.dust | 0);
    if (Array.isArray(g.pity)) o.pity = [Math.max(0, g.pity[0] | 0), Math.max(0, g.pity[1] | 0)];
    if (typeof g.day === 'string') o.day = g.day;
    ['won', 'played'].forEach(function (k) { if (Array.isArray(g[k])) o[k] = g[k].filter(function (x) { return x === (x | 0) && x >= 0 && x < NST; }); });
    return o;
  }
  // The device's local date, YYYY-MM-DD. No clock check: moving the clock only changes it for that player.
  function today(d) { d = d || new Date(); var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function newDay(g, day) { if (g.day !== day) { g.day = day; g.won = []; g.played = []; } return g; }
  function wonToday(g, st) { return g.won.indexOf(st) >= 0; }
  // XP each hero gets after a stage (PQ.xpGain gives the full amount): full on the stage's first play today and on its
  // first win today; after that win, REPEAT_XP (win or loss); a 2nd loss before a win: REPEAT_XP too.
  function xp(g, st, full, won) { return won ? (wonToday(g, st) ? REPEAT_XP : full) : (g.played.indexOf(st) >= 0 ? REPEAT_XP : full); }
  // v1.175.0 worlds: a world's boss stage drops on its first win today ('boss'; the Attic's 'boss5'); its stages 1-4 share
  // one fresh drop a day (the first win among them); any later win is 'repeat'. last: kept for old callers (true = a boss stage).
  function worldOf(st) { return Math.floor(st / BOSS_N); }
  function isBoss(st) { return st % BOSS_N === BOSS_N - 1; }
  function worldLoot(g, st) { if (isBoss(st)) return !wonToday(g, st); var w = worldOf(st) * BOSS_N; for (var i = w; i < w + BOSS_N - 1; i++) if (wonToday(g, i)) return false; return true; }
  function dropKind(g, st, stars, last) { if (!worldLoot(g, st)) return 'repeat'; if (isBoss(st)) return worldOf(st) === 4 ? 'boss5' : 'boss'; return stars === 3 ? 'fresh3' : 'fresh'; }
  // Rolls one drop and changes pity. rnd: () -> [0, 1). Returns an item id or null.
  function roll(kind, g, rnd, world) {
    var D = DROP[kind]; if (rnd() >= D.chance) return null;
    var r, rep = kind === 'repeat', x;
    if (!rep && g.pity[1] + 1 >= PITY.e) r = 'e';
    else if (!rep && g.pity[0] + 1 >= PITY.r) r = rnd() * (D.w[1] + D.w[2]) < D.w[2] ? 'e' : 'r';
    else { x = rnd() * 100; r = x < D.w[0] ? 'c' : x < D.w[0] + D.w[1] ? 'r' : 'e'; }
    if (!rep) { g.pity[0] = r === 'c' ? g.pity[0] + 1 : 0; g.pity[1] = r === 'e' ? 0 : g.pity[1] + 1; }
    var pool = IDS.filter(function (id) { return ITEMS[id].r === r; });
    if (world == null) return pool[Math.floor(rnd() * pool.length)];
    var wt = pool.map(function (id) { return ITEMS[id].home && ITEMS[id].home.indexOf(world) >= 0 ? HOME : 1; }), sum = wt.reduce(function (a, b) { return a + b; }, 0), x = rnd() * sum;
    for (var i = 0; i < pool.length; i++) { if ((x -= wt[i]) < 0) return pool[i]; }
    return pool[pool.length - 1];
  }
  // Adds a drop: new into the bag, a double melts into dust. Returns { id, fresh: bool, dust: n }.
  function give(g, id) {
    if (!id) return null;
    if (g.own[id] != null) { var m = RAR[ITEMS[id].r].melt; g.dust += m; return { id: id, fresh: false, dust: m }; }
    g.own[id] = 0; return { id: id, fresh: true, dust: 0 };
  }
  // A whole win or loss: the day, XP, the drop. Marks the stage played / won today. Returns { xp, kind, got }.
  function award(g, st, won, stars, full, last, rnd, day) {
    newDay(g, day || today());
    var r = { xp: xp(g, st, full, won), kind: null, got: null };
    if (won) { r.kind = dropKind(g, st, stars, last); r.got = give(g, roll(r.kind, g, rnd || Math.random, worldOf(st))); if (!wonToday(g, st)) g.won.push(st); }
    if (g.played.indexOf(st) < 0) g.played.push(st);
    return r;
  }
  function cost(g, id) { var u = g.own[id]; return u == null || u >= MAX_UP ? null : UP_COST[u]; }
  function upgrade(g, id) { var c = cost(g, id); if (c == null || g.dust < c) return false; g.dust -= c; g.own[id]++; return true; }
  // Who can wear it: an Epic Tool only its hero (and it works only with its skill picked).
  function fits(id, hero) { var it = ITEMS[id]; return !!it && (!it.for || it.for === hero); }
  function works(id, hero, sk) { var it = ITEMS[id]; return fits(id, hero) && (!it.for || (sk | 0) === it.skill); }
  function slotOf(id) { return ITEMS[id].slot === 'tool' ? 0 : 1; }
  function wornBy(g, id) { for (var h in g.on) if (g.on[h] && g.on[h].indexOf(id) >= 0) return h; return null; }
  function epics(g, party, but) { var n = 0; party.forEach(function (h) { (g.on[h] || []).forEach(function (x, k) { if (x && ITEMS[x].r === 'e' && !(but && but[0] === h && but[1] === k)) n++; }); }); return n; }
  // Why hero can't wear id in the party now (null = it can): 'hero', 'epic' (the party has one), 'none'.
  function why(g, hero, id, party) {
    if (g.own[id] == null) return 'none';
    if (!fits(id, hero)) return 'hero';
    if (ITEMS[id].r === 'e' && party.indexOf(hero) >= 0) {
      // Epics the party would still wear: not the slot being filled, and not this item (it moves).
      var n = 0;
      party.forEach(function (h) { (g.on[h] || []).forEach(function (x, k) { if (x && x !== id && ITEMS[x].r === 'e' && !(h === hero && k === slotOf(id))) n++; }); });
      if (n >= EPIC_MAX) return 'epic';
    }
    return null;
  }
  // Puts id on hero (null takes the slot off). The item leaves any other hero first.
  function wear(g, hero, slot, id, party) {
    if (id != null && (why(g, hero, id, party || [hero]) || slotOf(id) !== slot)) return false;
    if (id != null) { var w = wornBy(g, id); if (w) g.on[w][g.on[w].indexOf(id)] = null; }
    if (!g.on[hero]) g.on[hero] = [null, null];
    g.on[hero][slot] = id; return true;
  }
  // The item's value at +up (number) and its words.
  function val(id, up) { var it = ITEMS[id]; return it.v + it.up * (up || 0); }
  function fmt(id, up) { var it = ITEMS[id], n = val(id, up); return it.pct ? +(n * 100).toFixed(1) + '%' : String(+n.toFixed(1)); }
  function says(id, up) { var it = ITEMS[id], s = it.says.replace('{n}', fmt(id, up)).replace('{e}', it.en || ''); if (it.for && up) s += ', damage +' + (up * 1) + '%'; if (it.plus && up) s += ', max HP +' + up + '%'; return s; }
  // A hero's gear stats from a list of [id, up] (worn items). sk: the hero's skill (Epic Tools need theirs).
  function statsOf(hero, worn, sk) {
    var s = {}, k; for (k in ZERO) s[k] = ZERO[k];
    (worn || []).forEach(function (w) {
      var id = w[0], up = w[1] | 0, it = ITEMS[id]; if (!it || !fits(id, hero)) return;
      s[it.stat] += val(id, up);
      if (it.plus) s[it.plus] += it.pv * up;
      if (it.for && (sk | 0) === it.skill) { s.epic = hero + it.skill; s.en = it.en || 0; }
    });
    return s;
  }
  // The gear the engine gets for a party: { id: stats }. At most EPIC_MAX Epics count (the first ones, front to back).
  function stats(g, party, sk) {
    var out = {}, ep = 0, aura = [];
    party.forEach(function (h) {
      var worn = (g.on[h] || []).filter(function (x) { return x && g.own[x] != null; }).filter(function (x) { if (ITEMS[x].r !== 'e') return true; if (ep >= EPIC_MAX) return false; ep++; return true; });
      worn.forEach(function (x) { if (ITEMS[x].party) aura.push(x); });
      out[h] = statsOf(h, worn.filter(function (x) { return !ITEMS[x].party; }).map(function (x) { return [x, g.own[x]]; }), sk && sk[h]);
    });
    party.forEach(function (h) { aura.forEach(function (x) { out[h][ITEMS[x].stat] += val(x, g.own[x]); }); }); // party gear: every hero gets it
    return out;
  }
  // The rarity a hero's worn gear shows in a fight: the best one ('e', 'r', 'c') or null.
  function best(g, hero) { var b = null; (g.on[hero] || []).forEach(function (x) { if (!x) return; var r = ITEMS[x].r; if (r === 'e' || (r === 'r' && b !== 'e') || !b) b = r; }); return b; }
  function found(g) { return IDS.filter(function (id) { return g.own[id] != null; }).length; }

  var PQGear = { ITEMS: ITEMS, IDS: IDS, RAR: RAR, UP_COST: UP_COST, MAX_UP: MAX_UP, EPIC_MAX: EPIC_MAX, REPEAT_XP: REPEAT_XP, DROP: DROP, PITY: PITY, ZERO: ZERO,
    NST: NST, BOSS_N: BOSS_N, HOME: HOME, worldOf: worldOf, isBoss: isBoss, worldLoot: worldLoot,
    blank: blank, fix: fix, today: today, newDay: newDay, wonToday: wonToday, xp: xp, dropKind: dropKind, roll: roll, give: give, award: award,
    cost: cost, upgrade: upgrade, fits: fits, works: works, slotOf: slotOf, wornBy: wornBy, epics: epics, why: why, wear: wear, val: val, fmt: fmt, says: says,
    statsOf: statsOf, stats: stats, best: best, found: found };
  if (typeof module !== 'undefined' && module.exports) module.exports = PQGear; else root.PQGear = PQGear;
})(this);
