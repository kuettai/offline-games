// Pip Parade rules: a party of 3 walks right and fights; hero-coloured blocks fill a lane; tap 1, or a chain of 2 or 3
// same-colour blocks: the hero's chosen skill, stronger for a chain; a charm fills from used blocks. No DOM. Time moves in fixed 0.1 s steps.
// PQ.newRun(stage, charm, seed, party, lv, sk, cap, gear), PQ.step(S, dt), PQ.tap(S, i), PQ.useCharm(S), PQ.groups(lane), PQ.STAGES, PQ.HEROES, PQ.FOES.
(function (root) {
  'use strict';
  var RAGE = 30, TICK = 0.1, LANE = 8, SPAWN = 1.0, METER = 20, WALK = 1.5, SHIELD_T = 6;
  var GAIN = [0, 1, 2, 5];
  // Each hero knows 3 skills and brings 1 to a stage (S.sk[id] = 0, 1 or 2). Every block of that hero fires it.
  // A 1/2/3 chain multiplies its numbers by MUL; a 3-chain also adds the skill's bonus.
  // guard: the skill blocks a big attack that is winding up (any chain). lid: its 3-chain knocks a lid off (the Library reads it; cast() does it). Skill 2 opens at level SK_LV[1], skill 3 at SK_LV[2].
  // role: who stands in front first (0) to back; the hero with the most HP steps forward (frontHero).
  // Captain (v1.147.0; design offline-apps-design/block-quest/ultimate): crown 1 hero at level CAP.lv or more before a stage.
  // Its blocks are CAP.share of the spawns (the other two split the rest). Each Captain block used adds 1 to S.star (a 3-chain adds 3);
  // at CAP.bar a gold block '*' + id drops into the lane (it takes a slot, waits while the lane is full, never chains, does not
  // fill the charm). Tap it: the Captain's Ultimate. One gold block at a time: the bar holds at CAP.bar while one waits.
  var CAP = { share: 0.35, bar: 5, lv: 3 };
  // wind: fires only while a big attack winds up (Iron Hug). v numbers are at Lv 1; hero level adds +4% to the damage.
  var ULT = {
    tuff: { name: 'Iron Hug', wind: 1, v: [0.5], says: 'every big attack winding up lands at 0, and the party takes no damage for {0} s. Only while a big attack winds up' },
    pip: { name: 'Thimble Charge', v: [35, 1.5], says: '{0} to the front foe, lid off, stun {1} s' },
    nip: { name: 'Shadow Dance', v: [3, 14], says: '{0} hits of {1} on the weakest foe, each x2 on a foe under half HP' },
    peg: { name: 'Clothesline', v: [35], says: '{0} to every foe, lids off' },
    zap: { name: 'Static Storm', v: [15, 3], says: '{0} to every foe each second for {1} s; every wind-up starts over' },
    brew: { name: 'Full Pot', v: [5, 25], says: 'all heal {0}% of max HP; a fallen hero wakes at {1}%' }
  };
  var MUL = [0, 1, 2.2, 3.6], SK_LV = [1, 2, 4], TUNE = { rest: 0.2 }; // rest: share of max HP healed on the walk after a wave
  var HEROES = {
    tuff: { name: 'Tuff', job: 'Tank', hp: 200, hit: 4, every: 2.0, role: 0, sk: [
      { name: 'Poke', v: [11, 10], says: '{0} to the front foe, Tuff gets a {1} shield', bonus: 'stun the front foe 1.5 s' },
      { name: 'Wall', guard: 1, v: [11], says: 'Tuff gets a {0} shield, blocks a big attack', bonus: 'the whole party gets the shield' },
      { name: 'Taunt', guard: 1, v: [5, 30], says: 'all foes hit Tuff for 2 s a block, Tuff gets a {0} shield, blocks a big attack', bonus: 'Tuff also heals {1}' }] },
    pip: { name: 'Pip', job: 'Knight', hp: 190, hit: 6, every: 1.6, role: 1, sk: [
      { name: 'Bash', v: [20], says: '{0} to the front foe', bonus: 'stun it 2 s' },
      { name: 'Guard', guard: 1, v: [11, 9], says: '{0} to the front foe, Pip gets a {1} shield, blocks a big attack', bonus: 'the whole party gets the shield' },
      { name: 'Slam', lid: 1, v: [28], says: '{0} to the front foe', bonus: 'lid off, stun 1 s' }] },
    nip: { name: 'Nip', job: 'Rogue', hp: 110, hit: 7, every: 1.3, role: 2, sk: [
      { name: 'Snip', v: [20], says: '{0} to the front foe, 40% chance of double', bonus: 'always double' },
      { name: 'Trip', v: [8], says: '{0} to the front foe, stun 0.5 s', bonus: 'stun every foe 1.5 s' },
      { name: 'Shadow', v: [14], says: '{0} to the weakest foe, double if it is below half HP', bonus: 'a small foe left under 25% falls' }] },
    peg: { name: 'Peg', job: 'Archer', hp: 100, hit: 5, every: 1.4, role: 3, sk: [
      { name: 'Shot', lid: 1, v: [21], says: '{0} to the back foe', bonus: 'pierce: the two back foes, through lids' },
      { name: 'Volley', v: [11], says: '{0} to the two back foes', bonus: 'every foe' },
      { name: 'Rain', lid: 1, v: [8], says: '{0} to every foe', bonus: 'lids off' }] },
    zap: { name: 'Zap', job: 'Mage', hp: 95, hit: 3, every: 1.8, role: 4, sk: [
      { name: 'Spark', lid: 1, v: [8], says: '{0} to every foe', bonus: 'lids off' },
      { name: 'Bolt', v: [28], says: '{0} to the front foe, +50% on a boss', bonus: 'half as much to every other foe' },
      { name: 'Frost', v: [6], says: '{0} to every foe, their next hit comes 0.4 s later', bonus: 'stun every foe 1 s' }] },
    brew: { name: 'Brew', job: 'Healer', hp: 110, hit: 3, every: 2.0, role: 5, sk: [
      { name: 'Sip', v: [22, 21], says: 'heal the most hurt hero {0}', bonus: 'everyone heals {1} too' },
      { name: 'Bubble', guard: 1, v: [7, 15], says: 'all get a {0} shield, blocks a big attack', bonus: 'all heal {1} too' },
      { name: 'Brew Up', v: [7], says: 'all heal {0}', bonus: 'wake a fallen hero at 30%' }] }
  };
  var ORDER = ['pip', 'peg', 'brew']; // the first party; the rest open with stars
  var ALL = ['tuff', 'pip', 'nip', 'peg', 'zap', 'brew'];
  var UNLOCK = { pip: 0, peg: 0, brew: 0, zap: 3, nip: 6, tuff: 9 }; // total stars needed
  // Hero levels 1-5 from XP kept across runs: each level above 1 = +4% HP and +4% damage.
  var LEVELS = [0, 30, 80, 150, 250], LV_UP = 0.04;
  function levelOf(xp) { var l = 1; while (l < LEVELS.length && (xp || 0) >= LEVELS[l]) l++; return l; }
  function lvMul(l) { return 1 + LV_UP * ((l || 1) - 1); }
  // XP each hero in the party gets at the end of a stage.
  function xpGain(S) { return S.phase === 'won' ? 12 + 6 * S.stage + 3 * S.stars : S.phase === 'lost' ? 5 + 3 * S.stage : 0; }
  // big: a telegraphed attack. wind = seconds of warning; a guard skill in that time cuts it to BLOCKED; a stun only delays it.
  var BLOCKED = 0.25;
  var STAR_HP = 0.6; // the third star: all three standing and this share of the party's max HP
  var FOES = {
    bunny: { name: 'Dust Bunny', kind: 'Melee', hp: 60, hit: 16, every: 1.5 },
    flicker: { name: 'Pea Flicker', kind: 'Ranged', hp: 45, hit: 14, every: 1.8, far: 1 },
    lid: { name: 'Lid Guard', kind: 'Shield', hp: 80, hit: 18, every: 2.0, lid: 1, big: { name: 'Big Bonk', n: 40, every: 9, wind: 2.5 } },
    medic: { name: 'Sponge Medic', kind: 'Healer', hp: 50, heal: 15, every: 3.0 },
    king: { name: 'Dust King', kind: 'Boss', hp: 600, hit: 28, every: 1.8, boss: 1, big: { name: 'Dust Storm', n: 60, every: 7, wind: 2.5, all: 1 } }
  };
  var CHARMS = {
    light: { name: 'Night Light', says: 'A flash: 70 to every foe, all stunned 2 s' },
    bottle: { name: 'Warm Bottle', says: 'All heroes heal 60 and get a 30 shield' }
  };
  // hp, hit: each stage's foe HP and foe hit scale (tuned with tools/pipparade-sim.js).
  var STAGES = [
    { name: 'Hallway', hp: 1.4, hit: 2.4, waves: [['bunny'], ['bunny', 'bunny']] },
    { name: 'Kitchen', hp: 1.1, hit: 1.9, waves: [['bunny', 'flicker'], ['bunny', 'lid'], ['bunny', 'flicker', 'flicker']] },
    { name: 'Bathroom', hp: 1.2, hit: 2.0, waves: [['lid', 'medic'], ['bunny', 'flicker', 'medic'], ['lid', 'lid']] },
    { name: 'Stairs', hp: 1.2, hit: 1.35, waves: [['bunny', 'bunny', 'flicker'], ['lid', 'flicker', 'medic'], ['lid', 'bunny', 'medic']] },
    { name: 'Attic', hp: 2.0, hit: 1.17, waves: [['bunny', 'flicker'], ['lid', 'medic'], ['king']] }
  ];

  function rnd(S) { // mulberry32, state kept in S.r so a save resumes the same run
    var t = (S.r = (S.r + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // A skill opens at a level: skill k needs level SK_LV[k].
  function skillOpen(l, k) { return (l || 1) >= SK_LV[k]; }
  // party: 3 hero ids (any order; sorted front to back). lv: { id: level }. sk: { id: skill 0-2 } (a skill not open yet = 0).
  // gear (v1.163.0): { id: stats } from PQGear.stats (gear.js); none = no gear. Kept in the run as S.g.
  function newRun(stage, charm, seed, party, lv, sk, cap, gear) {
    party = (party && party.length === 3 ? party.slice() : ORDER.slice()).filter(function (id) { return HEROES[id]; });
    if (party.length !== 3) party = ORDER.slice();
    party.sort(function (a, b) { return HEROES[a].role - HEROES[b].role; });
    var L = {}, K = {}; party.forEach(function (id) { L[id] = Math.max(1, Math.min(LEVELS.length, (lv && lv[id]) || 1)); var k = (sk && sk[id]) | 0; K[id] = k >= 0 && k < 3 && skillOpen(L[id], k) ? k : 0; });
    var S = { v: 1, stage: stage, charm: CHARMS[charm] ? charm : 'light', seed: seed >>> 0, r: seed | 0, t: 0, wave: 0, phase: 'walk', walk: WALK, party: party, lv: L, sk: K,
      heroes: party.map(function (id, k) { var m = Math.round(HEROES[id].hp * lvMul(L[id]) * (1 + G(gear, id).hp)); return { id: id, hp: m, max: m, sh: 0, shT: 0, cd: HEROES[id].every * (0.5 + k * 0.2), down: 0, last: G(gear, id).last ? 1 : 0 }; }),
      foes: [], uid: 0, lane: [], spawn: 0, meter: 0, fell: 0, chains: [0, 0, 0, 0], stars: 0, blocks: 0, bigs: 0, fx: [], cap: null, star: 0, ults: 0, safe: 0, storm: 0, stormT: 0 };
    if (cap && party.indexOf(cap) >= 0 && L[cap] >= CAP.lv) S.cap = cap;
    // gear: S.g = { id: stats }; party-wide: the charm's start, one free guard (Snow Globe)
    S.g = {}; S.fg = 0; party.forEach(function (id) { S.g[id] = G(gear, id); S.meter = Math.min(METER, S.meter + S.g[id].meter0); if (S.g[id].freeGuard) S.fg = 1; });
    return S;
  }
  // An old save (no party, old Dust Storm timer): fill the new fields so it plays on.
  function fix(S) {
    if (!S || !Array.isArray(S.heroes)) return S;
    if (!S.party) S.party = S.heroes.map(function (h) { return h.id; });
    if (!S.lv) { S.lv = {}; S.party.forEach(function (id) { S.lv[id] = 1; }); }
    if (!S.sk) { S.sk = {}; S.party.forEach(function (id) { S.sk[id] = 0; }); }
    S.blocks = S.blocks || 0; S.bigs = S.bigs || 0;
    if (S.cap === undefined || (S.cap !== null && S.party.indexOf(S.cap) < 0)) S.cap = null; // a save from before v1.147.0: no Captain
    if (!S.g) { S.g = {}; S.fg = 0; } // a save from before v1.163.0: no gear
    S.star = S.star || 0; S.ults = S.ults || 0; S.safe = S.safe || 0; S.storm = S.storm || 0; S.stormT = S.stormT || 0;
    (S.foes || []).forEach(function (f) { var b = FOES[f.kind] && FOES[f.kind].big; if (b && f.big == null) { f.big = b.every; f.wind = 0; f.blk = 0; } delete f.storm; delete f.warn; });
    return S;
  }
  // Gear stats (gear.js ZERO has the same fields). cm / hm / st: the casting hero's skill, heal and stun gear while cast() runs.
  var G0 = { hp: 0, dmg: 0, auto: 0, stun: 0, aoe: 0, one: 0, heal: 0, take: 0, bigTake: 0, rest: 0, meter0: 0, waveSh: 0, freeGuard: 0, last: 0, epic: null, en: 0 };
  function G(gear, id) { return (gear && gear[id]) || G0; }
  function gs(S, id) { return (S.g && S.g[id]) || G0; }
  var AOE = { peg1: 1, peg2: 1, zap0: 1, zap2: 1 }; // skills that hit 2+ foes (Crayon Wand); the rest hit 1 (Fork)
  function up(S) { return S.heroes.filter(function (h) { return !h.down; }); }
  function live(S) { return S.foes.filter(function (f) { return f.hp > 0; }); }
  function hero(S, id) { for (var i = 0; i < S.heroes.length; i++) if (S.heroes[i].id === id) return S.heroes[i]; return null; }
  function addFoe(S, kind) {
    var d = FOES[kind], st = STAGES[S.stage], hp = Math.round(d.hp * st.hp);
    S.foes.push({ uid: ++S.uid, kind: kind, hp: hp, max: hp, cd: d.every * (0.6 + rnd(S) * 0.5), stun: 0, lid: d.lid ? 1 : 0, big: d.big ? Math.round(d.big.every * (7 + rnd(S) * 3)) / 10 : 0, wind: 0, blk: 0, calls: 0 });
  }
  // src: the hero id (level adds damage). crit: shown as a big number.
  function hitFoe(S, f, n, crack, auto, src, crit) {
    if (!f || f.hp <= 0) return;
    if (src && S.lv) n = Math.round(n * lvMul(S.lv[src]) * (1 + gs(S, src).dmg) * (auto ? 1 + gs(S, src).auto : S.cm || 1));
    if (f.lid && crack) { f.lid = 0; S.fx.push({ k: 'lid', u: f.uid }); }
    if (f.lid) n = Math.ceil(n / 2);
    f.hp = Math.max(0, f.hp - n);
    S.fx.push({ k: 'hit', u: f.uid, n: n, auto: auto ? 1 : 0, crit: crit ? 1 : 0, hp: f.hp });
    if (f.hp === 0) S.fx.push({ k: 'down', u: f.uid });
    var d = FOES[f.kind];
    if (d.boss && f.hp > 0) { // calls a Dust Bunny at 2/3 and 1/3 HP
      var want = f.hp <= f.max / 3 ? 2 : f.hp <= f.max * 2 / 3 ? 1 : 0;
      while (f.calls < want) { f.calls++; addFoe(S, 'bunny'); S.fx.push({ k: 'call', u: S.uid }); }
    }
  }
  function hitHero(S, h, n, big) {
    if (!h || h.down) return;
    if (S.safe > 0) { S.fx.push({ k: 'hurt', h: h.id, n: 0, soak: 0, hp: h.hp }); return; } // Iron Hug
    n = Math.round(n * STAGES[S.stage].hit * rage(S) * (1 - (big ? gs(S, h.id).bigTake : gs(S, h.id).take)));
    var soak = Math.min(h.sh, n); h.sh -= soak; n -= soak;
    h.hp = Math.max(0, h.hp - n);
    var saved = h.hp === 0 && h.last; if (saved) { h.hp = 1; h.last = 0; } // Feather: a fall leaves 1 HP once a stage
    S.fx.push({ k: 'hurt', h: h.id, n: n, soak: soak, hp: h.hp });
    if (saved) S.fx.push({ k: 'feather', h: h.id });
    if (h.hp === 0) {
      h.down = 1; h.sh = 0; S.fell++;
      S.lane = S.lane.filter(function (c) { return c !== h.id && c !== '*' + h.id; });
      S.fx.push({ k: 'fall', h: h.id });
    }
  }
  // A long wave makes foes angry: +20% foe hits for each 30 s in one wave (stops a wave that never ends).
  function rage(S) { return 1 + 0.2 * Math.floor((S.waveT || 0) / RAGE); }
  function heal(S, h, n) { if (!h || h.down) return; n = Math.round(n * (S.hm || 1)); var g = Math.min(n, h.max - h.hp); h.hp += g; S.fx.push({ k: 'heal', h: h.id, n: g, hp: h.hp }); }
  function shield(S, h, n) { if (!h || h.down) return; h.sh = Math.max(h.sh, n); h.shT = SHIELD_T; S.fx.push({ k: 'shield', h: h.id, n: n }); }
  function front(S) { return live(S)[0] || null; }
  function back(S) { var l = live(S); return l[l.length - 1] || null; }
  // The sturdiest hero steps forward: the most HP + shield right now (a Taunt holds the front for its time).
  function frontHero(S) {
    var u = up(S), b = null;
    if (S.taunt > 0) { var t = hero(S, 'tuff'); if (t && !t.down) return t; }
    u.forEach(function (h) { if (!b || h.hp + h.sh > b.hp + b.sh) b = h; });
    return b;
  }
  function mostHurt(list) {
    var b = null; list.forEach(function (x) { if (x.hp < x.max && (!b || x.hp / x.max < b.hp / b.max)) b = x; }); return b;
  }

  // Same colour side by side join into chains of up to 3, from the left.
  function groups(lane) {
    var out = [], i = 0;
    while (i < lane.length) {
      var n = 1; while (n < 3 && lane[i].charAt(0) !== '*' && lane[i + n] === lane[i]) n++; // a gold block stands alone
      out.push({ c: lane[i], at: i, n: n }); i += n;
    }
    return out;
  }
  function groupAt(lane, i) { var g = groups(lane); for (var k = 0; k < g.length; k++) if (i >= g[k].at && i < g[k].at + g[k].n) return g[k]; return null; }

  // A skill's words with its numbers: says (one block) and bonus (3-chain).
  function fill(t, v) { return t.replace(/\{(\d)\}/g, function (x, i) { return v[+i]; }); }
  function skillText(id, k) { var q = HEROES[id].sk[k]; return { name: q.name, says: fill(q.says, q.v), bonus: fill(q.bonus, q.v), guard: !!q.guard }; }
  function skillOf(S, id) { return HEROES[id].sk[(S.sk && S.sk[id]) | 0]; }
  function cast(S, id, n) {
    var k = (S.sk && S.sk[id]) | 0, m = MUL[n], three = n === 3, l, f, c, i;
    var D = function (x) { return Math.round(x * m); }, H = function (t, x, crack, cr) { hitFoe(S, t, x, crack, 0, id, cr); };
    var me = hero(S, id), sk = HEROES[id].sk[k], v = sk.v, gg = gs(S, id), ep = gg.epic === id + k;
    S.cm = 1 + (AOE[id + k] ? gg.aoe : gg.one); S.hm = 1 + gg.heal; S.st = gg.stun;
    S.fx.push({ k: 'skill', h: id, n: n, name: sk.name });
    var key = id + k;
    if (key === 'pip0') { f = front(S); H(f, D(v[0])); if (three) stun(S, f, 2); else if (ep && n === 2) stun(S, f, 1); }
    else if (key === 'pip1') { H(front(S), D(v[0])); (three ? up(S) : [me]).forEach(function (h) { shield(S, h, D(v[1])); }); }
    else if (key === 'pip2') { f = front(S); H(f, D(v[0]), three); if (three) stun(S, f, 1); }
    else if (key === 'tuff0') { f = front(S); H(f, D(v[0])); shield(S, me, D(v[1])); if (three) stun(S, f, 1.5); }
    else if (key === 'tuff1') (three || (ep && n === 2) ? up(S) : [me]).forEach(function (h) { shield(S, h, D(v[0])); });
    else if (key === 'tuff2') { S.taunt = Math.max(S.taunt || 0, 2 * n); shield(S, me, D(v[0])); if (three) heal(S, me, v[1]); }
    else if (key === 'nip0') { c = three || (ep && n === 2) || rnd(S) < 0.4; H(front(S), D(v[0] * (c ? 2 : 1)), 0, c); }
    else if (key === 'nip1') { H(front(S), D(v[0])); if (three) live(S).forEach(function (t) { stun(S, t, 1.5); }); else stun(S, front(S), 0.5 * n); }
    else if (key === 'nip2') {
      l = live(S).slice().sort(function (a, b) { return a.hp - b.hp; }); f = l[0]; c = !!f && f.hp < f.max / 2; H(f, D(v[0] * (c ? 2 : 1)), 0, c);
      if (three && f && f.hp > 0 && !FOES[f.kind].boss && f.hp < f.max / 4) { f.hp = 0; S.fx.push({ k: 'hit', u: f.uid, n: 0, crit: 1, hp: 0 }); S.fx.push({ k: 'down', u: f.uid }); }
    }
    else if (key === 'peg0') { l = live(S).slice(three || (ep && n === 2) ? -2 : -1); l.forEach(function (t) { if (three) t.lid = 0; H(t, D(v[0])); }); }
    else if (key === 'peg1') (three ? live(S) : live(S).slice(-2)).forEach(function (t) { H(t, D(v[0])); });
    else if (key === 'peg2') live(S).forEach(function (t) { H(t, D(v[0]), three); });
    else if (key === 'zap0') live(S).forEach(function (t) { H(t, D(v[0]), three || (ep && n === 2)); });
    else if (key === 'zap1') { f = front(S); H(f, D(v[0] * (f && FOES[f.kind].boss ? 1.5 : 1))); if (three) live(S).forEach(function (t) { if (t !== f) H(t, D(v[0] / 2)); }); }
    else if (key === 'zap2') live(S).forEach(function (t) { H(t, D(v[0])); if (t.hp > 0) t.cd += 0.4 * n; if (three) stun(S, t, 1); });
    else if (key === 'brew0') { heal(S, mostHurt(up(S)), D(v[0])); if (ep && n === 2) up(S).forEach(function (h) { heal(S, h, gg.en); }); if (three) up(S).forEach(function (h) { heal(S, h, v[1]); }); }
    else if (key === 'brew1') up(S).forEach(function (h) { shield(S, h, D(v[0])); if (three) heal(S, h, v[1]); });
    else if (key === 'brew2') {
      up(S).forEach(function (h) { heal(S, h, D(v[0])); });
      var dn = three && S.heroes.filter(function (h) { return h.down; })[0];
      if (dn) { dn.down = 0; dn.hp = Math.round(dn.max * 0.3); dn.cd = HEROES[dn.id].every; S.fx.push({ k: 'wake', h: dn.id }); }
    }
    if (sk.guard) live(S).forEach(function (t) { if (t.wind > 0 && !t.blk) { t.blk = 1; S.blocks++; S.fx.push({ k: 'block', u: t.uid }); } });
    S.cm = 1; S.hm = 1; S.st = 0;
  }
  // A stun holds a foe; a big attack that is winding up waits for it (only a guard skill blocks it).
  function stun(S, f, sec) {
    if (!f || f.hp <= 0) return;
    f.stun = Math.max(f.stun, sec + (S.st || 0)); // Clothespin: the casting hero's stuns last longer
  }
  function tap(S, i) {
    if (S.phase !== 'fight' && S.phase !== 'walk') return null;
    var g = groupAt(S.lane, i);
    if (g && isGold(g.c)) { if (!canUlt(S, g.c.slice(1))) return null; S.lane.splice(g.at, 1); ult(S, g.c.slice(1)); check(S); return g; }
    if (!g || hero(S, g.c).down) return null;
    if (g.c === S.cap) S.star = Math.min(CAP.bar, S.star + g.n);
    S.lane.splice(g.at, g.n);
    S.meter = Math.min(METER, S.meter + GAIN[g.n]);
    S.chains[g.n]++;
    cast(S, g.c, g.n);
    check(S);
    return g;
  }
  function isGold(c) { return typeof c === 'string' && c.charAt(0) === '*'; }
  function hasGold(S) { return S.lane.some(isGold); }
  function winding(S) { return live(S).some(function (f) { return f.wind > 0 && f.blk !== 2; }); }
  // A gold block fires in a fight, with its hero up; Iron Hug only while a big attack winds up.
  function canUlt(S, id) { var h = hero(S, id); return S.phase === 'fight' && !!h && !h.down && (!ULT[id].wind || winding(S)); }
  function drop(S) {
    if (S.cap && S.star >= CAP.bar && !hasGold(S) && S.lane.length < LANE && !hero(S, S.cap).down) { S.lane.push('*' + S.cap); S.star = 0; S.fx.push({ k: 'gold', h: S.cap }); }
  }
  function ult(S, id) {
    var u = ULT[id].v, f, k, l;
    S.ults++; S.fx.push({ k: 'ult', h: id, name: ULT[id].name });
    if (id === 'tuff') { S.safe = u[0]; live(S).forEach(function (t) { if (t.wind > 0 && t.blk !== 2) { if (!t.blk) S.blocks++; t.blk = 2; S.fx.push({ k: 'block', u: t.uid }); } }); }
    else if (id === 'pip') { f = front(S); if (f) { hitFoe(S, f, u[0], 1, 0, id); stun(S, f, u[1]); } }
    else if (id === 'nip') for (k = 0; k < u[0]; k++) { l = live(S).slice().sort(function (a, b) { return a.hp - b.hp; }); f = l[0]; if (!f) break; var c = f.hp < f.max / 2; hitFoe(S, f, u[1] * (c ? 2 : 1), 0, 0, id, c); }
    else if (id === 'peg') live(S).forEach(function (t) { hitFoe(S, t, u[0], 1, 0, id); });
    else if (id === 'zap') { S.storm = u[1]; S.stormT = 0; storm(S); live(S).forEach(function (t) { var b = FOES[t.kind].big; if (!b) return; if (t.wind > 0) S.fx.push({ k: 'broke', u: t.uid }); t.wind = 0; t.blk = 0; t.big = b.every; }); }
    else if (id === 'brew') {
      up(S).forEach(function (h) { heal(S, h, Math.round(h.max * u[0] / 100)); });
      var dn = S.heroes.filter(function (h) { return h.down; })[0];
      if (dn) { dn.down = 0; dn.hp = Math.round(dn.max * u[1] / 100); dn.cd = HEROES[dn.id].every; S.fx.push({ k: 'wake', h: dn.id }); }
    }
  }
  function storm(S) { S.storm--; live(S).forEach(function (t) { hitFoe(S, t, ULT.zap.v[0], 0, 0, 'zap'); }); }
  function useCharm(S) {
    if (S.meter < METER || S.phase !== 'fight') return false;
    S.meter = 0;
    S.fx.push({ k: 'charm', c: S.charm });
    if (S.charm === 'light') live(S).forEach(function (f) { hitFoe(S, f, 70); stun(S, f, 2); });
    else up(S).forEach(function (h) { heal(S, h, 60); shield(S, h, 30); });
    check(S);
    return true;
  }
  function check(S) {
    if (S.phase === 'won' || S.phase === 'lost') return;
    if (!up(S).length) { S.phase = 'lost'; S.fx.push({ k: 'lost' }); return; }
    if (S.phase === 'fight' && !live(S).length) {
      S.foes = [];
      if (S.wave + 1 >= STAGES[S.stage].waves.length) {
        S.phase = 'won';
        var hp = 0, mx = 0; S.heroes.forEach(function (h) { hp += h.hp; mx += h.max; });
        var all = up(S).length === 3; // a woken hero counts as standing
        S.stars = 1 + (all ? 1 : 0) + (all && hp / mx >= STAR_HP ? 1 : 0);
        S.fx.push({ k: 'won', stars: S.stars });
      } else { // a short rest on the walk: everyone standing heals a share of max HP
        up(S).forEach(function (h) { heal(S, h, Math.round(h.max * (TUNE.rest + gs(S, h.id).rest))); });
        S.wave++; S.phase = 'walk'; S.walk = WALK; S.fx.push({ k: 'clear' });
      }
    }
  }
  function tick(S) {
    var dt = TICK, i;
    S.t = Math.round((S.t + dt) * 10) / 10;
    S.heroes.forEach(function (h) { if (h.sh && (h.shT -= dt) <= 0) { h.sh = 0; h.shT = 0; } });
    if (S.safe > 0) S.safe = Math.max(0, Math.round((S.safe - dt) * 10) / 10);
    if (S.taunt > 0) S.taunt = Math.max(0, Math.round((S.taunt - dt) * 10) / 10);
    if (S.phase === 'walk') {
      if ((S.walk -= dt) <= 0) {
        S.phase = 'fight'; S.spawn = 0; S.waveT = 0;
        STAGES[S.stage].waves[S.wave].forEach(function (k) { addFoe(S, k); });
        up(S).forEach(function (h) { if (gs(S, h.id).waveSh) shield(S, h, gs(S, h.id).waveSh); }); // Gold Thimble
        S.fx.push({ k: 'wave', w: S.wave });
      }
      return;
    }
    if (S.phase !== 'fight') return;
    S.waveT = Math.round(((S.waveT || 0) + dt) * 10) / 10;
    if (S.storm > 0 && (S.stormT = Math.round((S.stormT + dt) * 10) / 10) >= 1 - 1e-9) { S.stormT = 0; storm(S); check(S); if (S.phase !== 'fight') return; }
    drop(S);
    if ((S.spawn += dt) >= SPAWN - 1e-9) {
      S.spawn = 0;
      var pool = up(S).map(function (h) { return h.id; }), pick;
      if (S.cap && pool.length > 1 && pool.indexOf(S.cap) >= 0) { var o = pool.filter(function (x) { return x !== S.cap; }); pick = rnd(S) < CAP.share ? S.cap : o[Math.floor(rnd(S) * o.length)]; }
      else pick = pool[Math.floor(rnd(S) * pool.length)];
      if (S.lane.length < LANE && pool.length) S.lane.push(pick);
    }
    up(S).forEach(function (h) {
      if ((h.cd -= dt) <= 0) { h.cd += HEROES[h.id].every; var f = h.id === 'peg' ? back(S) : front(S); if (f) { hitFoe(S, f, HEROES[h.id].hit, 0, 1, h.id); S.fx.push({ k: 'auto', h: h.id }); } }
    });
    var fs = live(S);
    for (i = 0; i < fs.length; i++) {
      var f = fs[i], d = FOES[f.kind];
      if (f.hp <= 0) continue;
      if (f.stun > 0) { f.stun = Math.max(0, f.stun - dt); continue; }
      if (d.big) {
        var b = d.big;
        if (f.wind > 0) {
          if ((f.wind = Math.round((f.wind - dt) * 10) / 10) <= 0) {
            if (!f.blk && S.fg) { f.blk = 1; S.fg = 0; S.blocks++; S.fx.push({ k: 'globe', u: f.uid }); } // Snow Globe: the first unguarded big attack lands at BLOCKED
            var bn = f.blk === 2 ? 0 : Math.round(b.n * (f.blk ? BLOCKED : 1)); // blk 2: Iron Hug
            S.bigs++; S.fx.push({ k: 'big', u: f.uid, name: b.name, blk: f.blk });
            if (b.all) up(S).forEach(function (h) { hitHero(S, h, bn, 1); }); else hitHero(S, frontHero(S), bn, 1);
            f.wind = 0; f.blk = 0; f.big = b.every;
            if (!up(S).length) break;
          }
          continue; // winding up or just struck: no small hit this step
        } else if ((f.big = Math.round((f.big - dt) * 10) / 10) <= 0) { f.wind = b.wind; f.blk = 0; S.fx.push({ k: 'wind', u: f.uid, name: b.name, all: b.all ? 1 : 0 }); continue; }
      }
      if ((f.cd -= dt) > 0) continue;
      f.cd += d.every;
      S.fx.push({ k: 'act', u: f.uid });
      if (d.heal) { var m = mostHurt(live(S).filter(function (x) { return x !== f; })); if (m) { var hn = Math.round(d.heal * STAGES[S.stage].hp); m.hp = Math.min(m.max, m.hp + hn); S.fx.push({ k: 'fheal', u: m.uid, n: hn, hp: m.hp }); } }
      else if (d.far) { var u = up(S), r = u[Math.floor(rnd(S) * u.length)]; hitHero(S, S.taunt > 0 ? frontHero(S) : r, d.hit); }
      else hitHero(S, frontHero(S), d.hit);
      if (!up(S).length) break;
    }
    check(S);
  }
  // Moves time on by dt seconds in 0.1 s steps; returns how many steps ran.
  function step(S, dt) {
    var n = Math.round(dt / TICK), k;
    for (k = 0; k < n && S.phase !== 'won' && S.phase !== 'lost'; k++) tick(S);
    return k;
  }
  function valid(S) {
    return !!S && S.v === 1 && STAGES[S.stage] && Array.isArray(S.heroes) && S.heroes.length === 3 && S.heroes.every(function (h) { return HEROES[h.id]; }) && Array.isArray(S.lane) && Array.isArray(S.foes) &&
      ['walk', 'fight', 'won', 'lost'].indexOf(S.phase) >= 0 && S.lane.length <= LANE &&
      S.lane.every(function (c) { return typeof c === 'string' && !!hero(S, isGold(c) ? c.slice(1) : c); }) && (S.cap == null || !!hero(S, S.cap));
  }
  // The skill a tap at lane slot i would fire: { c, n, name } or null.
  function preview(S, i) { var g = groupAt(S.lane, i); return g ? { c: g.c, n: g.n, at: g.at, gold: isGold(g.c), name: isGold(g.c) ? ULT[g.c.slice(1)].name : skillOf(S, g.c).name } : null; }
  function ultText(id) { var u = ULT[id]; return { name: u.name, says: fill(u.says, u.v), wind: !!u.wind }; }

  var PQ = { AOE: AOE, CAP: CAP, ULT: ULT, ultText: ultText, isGold: isGold, hasGold: hasGold, canUlt: canUlt, TUNE: TUNE, skillText: skillText, MUL: MUL, SK_LV: SK_LV, skillOpen: skillOpen, skillOf: skillOf, frontHero: frontHero, ALL: ALL, UNLOCK: UNLOCK, LEVELS: LEVELS, LV_UP: LV_UP, BLOCKED: BLOCKED, STAR_HP: STAR_HP, levelOf: levelOf, lvMul: lvMul, xpGain: xpGain, fix: fix, stun: stun, TICK: TICK, LANE: LANE, SPAWN: SPAWN, METER: METER, GAIN: GAIN, HEROES: HEROES, ORDER: ORDER, FOES: FOES, CHARMS: CHARMS, STAGES: STAGES,
    RAGE: RAGE, rage: rage, newRun: newRun, step: step, tick: tick, tap: tap, useCharm: useCharm, groups: groups, groupAt: groupAt, preview: preview, valid: valid, up: up, live: live, hero: hero };
  if (typeof module !== 'undefined' && module.exports) module.exports = PQ; else root.PQ = PQ;
})(this);
