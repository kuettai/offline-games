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
  // Tricks (v1.190.0; design offline-apps-design/pipparade/cq-mechanics 3.7): every hero at TRICK.lv or more (not the Captain,
  // who has the gold block) fills its own bar from its used blocks (S.tr[id]); at TRICK.bar a silver block '~' + id drops in.
  // Tap it: the hero's skill as a 3-chain with its bonus. It takes a slot, never chains, does not fill the charm or light a
  // Relay. One silver block per hero at a time (its bar holds while it waits).
  var TRICK = { lv: 5, bar: 8 };
  // wind: fires only while a big attack winds up (Iron Hug). v numbers are at Lv 1; hero level adds +4% to the damage.
  var ULT = {
    tuff: { name: 'Iron Hug', wind: 1, v: [0.5], says: 'every big attack winding up lands at 0, and the party takes no damage for {0} s. Only while a big attack winds up' },
    pip: { name: 'Thimble Charge', v: [35, 1.5], says: '{0} to the front foe, lid off, stun {1} s' },
    nip: { name: 'Shadow Dance', v: [3, 14], says: '{0} hits of {1} on the weakest foe, each x2 on a foe under half HP' },
    peg: { name: 'Clothesline', v: [35], says: '{0} to every foe, lids off' },
    zap: { name: 'Static Storm', v: [15, 3], says: '{0} to every foe each second for {1} s; every wind-up starts over' },
    brew: { name: 'Full Pot', v: [5, 25], says: 'all heal {0}% of max HP; a fallen hero wakes at {1}%' }
  };
  // Relay (v1.187.0; design offline-apps-design/pipparade/cq-mechanics): a real 3-chain lights the Relay for RELAY.t s; the next
  // block group of another hero fires one size bigger (1 as 2, 2 as 3 with the 3-chain bonus). One Relay a 3-chain; the charm
  // fills by the real count. Tick back: a hit from these skills pushes a foe's next big attack back DRAIN[skill] s a block
  // (not while it winds up), to at most DRAIN_CAP x its own gap.
  // Hard (v1.194.0; hard.js fills HARD): foe HP x hp x s[stage], hits x hit x s[stage], big hits every x big, a Snap foe
  // (trap) in every wave. A run with S.hard. Gauntlet runs (S.gk = 0-3) fight a Hard boss wave only (gauntlet.js).
  var HARD = { hp: 1, hit: 1, big: 1, s: [], g: 1, trap: 'trap', xp: 1.5 }; // s[stage]: that Hard stage's own factor
  function hardMul(S, k) { return S && S.hard ? HARD[k] * (HARD.s[S.stage] || 1) * (S.gk != null ? HARD.g : 1) : 1; } // g: the Gauntlet's own factor
  function bigEvery(S, b) { return Math.round(b.every * (S && S.hard ? HARD.big : 1) * 10) / 10; }
  // Laundry Chute (v1.195.0; chute.js fills CHUTE): a run with S.cf = floor 0-9 fights that floor's waves and scales.
  // S.stage is the floor's room (a stage index the page draws). stg(S): the stage a run fights. Normal and Hard runs: STAGES.
  var CHUTE = [];
  function stg(S) { return S.cf != null && CHUTE[S.cf] ? CHUTE[S.cf] : STAGES[S.stage]; }
  var RELAY = { t: 3 };
  var DRAIN = { peg0: 1.5, peg1: 0.6, zap2: 0.5, nip1: 0.5 }, DRAIN_CAP = 1.5;
  var MUL = [0, 1, 2.2, 3.6], SK_LV = [1, 2, 4], TUNE = { rest: 0.2 }; // rest: share of max HP healed on the walk after a wave
  var HEROES = {
    tuff: { name: 'Tuff', job: 'Tank', hp: 200, hit: 4, every: 2.0, role: 0, dt: 'p', sk: [
      { name: 'Poke', v: [11, 10], says: '{0} to the front foe, Tuff gets a {1} shield', bonus: 'stun the front foe 1.5 s' },
      { name: 'Wall', guard: 1, v: [11], says: 'Tuff gets a {0} shield, blocks a big attack', bonus: 'the whole party gets the shield' },
      { name: 'Taunt', guard: 1, v: [5, 30], says: 'all foes hit Tuff for 2 s a block, Tuff gets a {0} shield, blocks a big attack', bonus: 'Tuff also heals {1}' }] },
    pip: { name: 'Pip', job: 'Knight', hp: 190, hit: 6, every: 1.6, role: 1, dt: 'p', sk: [
      { name: 'Bash', v: [20], says: '{0} to the front foe', bonus: 'stun it 2 s' },
      { name: 'Guard', guard: 1, v: [11, 9], says: '{0} to the front foe, Pip gets a {1} shield, blocks a big attack', bonus: 'the whole party gets the shield' },
      { name: 'Slam', lid: 1, v: [28], says: '{0} to the front foe', bonus: 'lid off, stun 1 s' }] },
    nip: { name: 'Nip', job: 'Rogue', hp: 110, hit: 7, every: 1.3, role: 2, dt: 'p', sk: [
      { name: 'Snip', v: [20], says: '{0} to the front foe, 40% chance of double', bonus: 'always double' },
      { name: 'Trip', v: [8], says: '{0} to the front foe, stun 0.5 s', bonus: 'stun every foe 1.5 s' },
      { name: 'Shadow', dt: 's', v: [14], says: '{0} to the weakest foe, double if it is below half HP', bonus: 'a small foe left under 25% falls' }] },
    peg: { name: 'Peg', job: 'Archer', hp: 100, hit: 5, every: 1.4, role: 3, dt: 'p', reach: 1, sk: [
      { name: 'Shot', lid: 1, v: [21], says: '{0} to the back foe', bonus: 'pierce: the two back foes, through lids' },
      { name: 'Volley', v: [11], says: '{0} to the two back foes', bonus: 'every foe' },
      { name: 'Rain', lid: 1, v: [8], says: '{0} to every foe', bonus: 'lids off' }] },
    zap: { name: 'Zap', job: 'Mage', hp: 95, hit: 3, every: 1.8, role: 4, dt: 's', sk: [
      { name: 'Spark', lid: 1, v: [8], says: '{0} to every foe', bonus: 'lids off' },
      { name: 'Bolt', v: [28], says: '{0} to the front foe, +50% on a boss', bonus: 'half as much to every other foe' },
      { name: 'Frost', v: [6], says: '{0} to every foe, their next hit comes 0.4 s later', bonus: 'stun every foe 1 s' }] },
    brew: { name: 'Brew', job: 'Healer', hp: 110, hit: 3, every: 2.0, role: 5, dt: 's', sk: [
      { name: 'Sip', v: [22, 21], says: 'heal the most hurt hero {0} and clean it', bonus: 'everyone heals {1} and is cleaned', clean: 1 },
      { name: 'Bubble', guard: 1, v: [7, 15], says: 'all get a {0} shield, blocks a big attack', bonus: 'all heal {1} and are cleaned', clean: 3 },
      { name: 'Brew Up', v: [7], says: 'all heal {0} and are cleaned', bonus: 'wake a fallen hero at 30%', clean: 1 }] }
  };
  var ORDER = ['pip', 'peg', 'brew']; // the first party; the rest open with stars
  var ALL = ['tuff', 'pip', 'nip', 'peg', 'zap', 'brew'];
  var UNLOCK = { pip: 0, peg: 0, brew: 0, zap: 3, nip: 6, tuff: 9 }; // total stars needed
  // Hero levels 1-5 from XP kept across runs: each level above 1 = +4% HP and +4% damage.
  // v1.190.0: 9 levels and a slower climb past Lv 3 (players hit Lv 7 in the Bathroom; now they reach each world at about its
  // level + 1). LEVELS_OLD: the v1.175.0 curve; toCurve(save) moves old XP so no hero's level drops.
  var LEVELS = [0, 30, 80, 160, 300, 500, 780, 1150, 1600], LV_UP = 0.04, LEVELS_OLD = [0, 30, 80, 150, 250, 380, 550];
  function toCurve(save) {
    if (!save || save.lc === 2 || !save.heroes) { if (save) save.lc = 2; return save; }
    for (var id in save.heroes) { var h = save.heroes[id]; if (!h) continue; var x = Math.max(0, +h.xp || 0), l = 1;
      while (l < LEVELS_OLD.length && x >= LEVELS_OLD[l]) l++;
      var a = LEVELS_OLD[l - 1], b = LEVELS_OLD[l], na = LEVELS[l - 1], nb = LEVELS[l];
      h.xp = Math.max(x, Math.round(b == null ? na + (x - a) : na + (x - a) / (b - a) * (nb - na))); }
    save.lc = 2; return save;
  }
  function levelOf(xp) { var l = 1; while (l < LEVELS.length && (xp || 0) >= LEVELS[l]) l++; return l; }
  function lvMul(l) { return 1 + LV_UP * ((l || 1) - 1); }
  // XP each hero in the party gets at the end of a stage.
  // v1.175.0: by world and stage number. Heroes on the bench get BENCH of it (so switching the party stays cheap).
  var BENCH = 0.5;
  function xpGain(S) { var st = stg(S), w = st ? st.w : 0, n = st ? st.n : 1; var x = S.phase === 'won' ? 10 + 5 * w + 2 * n + 3 * S.stars : S.phase === 'lost' ? 4 + 2 * w : 0; return S.hard ? Math.round(x * HARD.xp) : x; }
  // big: a telegraphed attack. wind = seconds of warning; a guard skill in that time cuts it to BLOCKED; a stun only delays it.
  var BLOCKED = 0.25;
  var STAR_HP = 0.6; // the third star: all three standing and this share of the party's max HP
  // Worlds (v1.175.0; design offline-apps-design/block-quest/worlds). Each foe has a row (f front, b back), an element (el:
  // its hits and its status), armour (arm: cuts Physical) and ward (ward: cuts Spell). on: a status its hit gives
  // [kind, amount, chance]. A boss's big attack can give a status to every hero it hits (big.on), open an umbrella
  // (big.umb: seconds it takes UMB of damage), daze (Boing) and the boss calls foes at 2/3 and 1/3 HP (calls).
  // charged: takes CHARGED of damage while one of its called foes stands.
  var FOES = {
    bunny: { name: 'Dust Bunny', kind: 'Melee', row: 'f', hp: 60, hit: 16, every: 1.5 },
    flicker: { name: 'Pea Flicker', kind: 'Ranged', row: 'b', hp: 45, hit: 14, every: 1.8, far: 1 },
    lid: { name: 'Lid Guard', kind: 'Shield', row: 'f', hp: 80, hit: 18, every: 2.0, lid: 1, big: { name: 'Big Bonk', n: 40, every: 9, wind: 2.5 } },
    medic: { name: 'Sponge Medic', kind: 'Healer', row: 'b', hp: 50, heal: 15, every: 3.0 },
    can: { name: 'Tin Can', kind: 'Tank', row: 'f', hp: 150, hit: 17, every: 2.0, arm: 0.7 },
    jar: { name: 'Jam Jar', kind: 'Tank', row: 'f', hp: 130, hit: 17, every: 2.0, ward: 0.7 },
    ember: { name: 'Ember Mite', kind: 'Caster', row: 'b', hp: 38, hit: 7, every: 2.6, far: 1, el: 'heat', on: ['burn', 1, 1] },
    drip: { name: 'Drip Sprite', kind: 'Caster', row: 'b', hp: 40, hit: 8, every: 2.8, far: 1, el: 'damp', on: ['wet', 3, 1] },
    mite: { name: 'Static Mite', kind: 'Caster', row: 'b', hp: 34, hit: 9, every: 2.2, far: 1, el: 'spark', on: ['daze', 1, 0.3] },
    moth: { name: 'Dust Moth', kind: 'Caster', row: 'b', hp: 42, hit: 6, every: 2.6, far: 1, el: 'dust', on: ['grime', 1, 1] },
    trap: { name: 'Mousetrap', kind: 'Snap', row: 'f', hp: 90, hit: 15, every: 2.2, snap: 18 }, // v1.194.0 Hard: a 3-chain into it snaps back at the hero
    umb: { name: 'Umbrella Knight', kind: 'Boss', row: 'f', hp: 420, hit: 22, every: 1.8, boss: 1, big: { name: 'Umbrella Up', n: 0, every: 8, wind: 2.5, umb: 6 } },
    toast: { name: 'Toaster Tyrant', kind: 'Boss', row: 'f', hp: 520, hit: 18, every: 1.8, boss: 1, el: 'heat', arm: 0.6, calls: 'ember',
      big: { name: 'Hot Crumbs', n: 24, every: 8, wind: 2.5, all: 1, on: ['burn', 3] } },
    duke: { name: 'Rubber Duke', kind: 'Boss', row: 'f', hp: 560, hit: 20, every: 1.8, boss: 1, el: 'damp', ward: 0.6, calls: 'drip',
      big: { name: 'Big Splash', n: 22, every: 8, wind: 2.5, all: 1, on: ['wet', 6] } },
    spring: { name: 'Spring Lord', kind: 'Boss', row: 'f', hp: 560, hit: 24, every: 2.3, boss: 1, el: 'spark', calls: 'mite', charged: 1,
      big: { name: 'Boing', n: 50, every: 7, wind: 2.5, on: ['daze', 2.5], knock: 1 } },
    king: { name: 'Dust King', kind: 'Boss', row: 'f', hp: 600, hit: 28, every: 1.8, boss: 1, el: 'dust', calls: 'bunny', callN: 4, big: { name: 'Dust Storm', n: 60, every: 7, wind: 2.5, all: 1, on: ['grime', 2] } }
  };
  // Elements and statuses (a small set). Resist (skills, gear) cuts an element's hits, its DoT and its status time; cap RES_CAP.
  // A hero with a shield up has SHIELD_RES more resist to every element. burn / grime: stacks (max STACKS), each deals dmg a
  // second (times the stage's hit scale) for t s (a new stack starts the time again); DoT goes past shields. grime also cuts
  // heals on that hero. wet: auto hits come at half speed and skills deal WET_SKILL. daze: no auto hits and its blocks wait.
  var EL = { heat: { name: 'Heat', st: 'burn' }, damp: { name: 'Damp', st: 'wet' }, spark: { name: 'Spark', st: 'daze' }, dust: { name: 'Dust', st: 'grime' } };
  var ELS = ['heat', 'damp', 'spark', 'dust'];
  var STATUS = {
    burn: { name: 'Burn', dot: 3, t: 5, el: 'heat' },
    grime: { name: 'Grime', dot: 2, t: 8, el: 'dust', heal: 0.5 },
    wet: { name: 'Wet', el: 'damp' },
    daze: { name: 'Daze', el: 'spark' }
  };
  var STACKS = 5, RES_CAP = 0.5, SHIELD_RES = 0.1, WET_SKILL = 0.75, REACH = 1.5, UMB = 0.25, CHARGED = 0.5;
  // v1.190.0 boss charms: from = the boss stage whose first win opens it (charmOpen). v: the numbers (says must match v).
  var CHARMS = {
    light: { name: 'Night Light', says: 'A flash: 70 to every foe, all stunned 2 s' },
    bottle: { name: 'Warm Bottle', v: [40, 20, 1], says: 'All heroes heal 40, get a 20 shield and are cleaned' }, // v: heal, shield, cleans (1)
    fort: { name: 'Pillow Fort', from: 4, v: [4, 3], says: 'The party takes nothing for 4 s, then half for 3 s' }, // v: s at 0, s at half
    cube: { name: 'Ice Cube', from: 9, v: [2, 6], says: 'Every foe stunned 2 s, then hits at half for 6 s; umbrellas shut, charge off' }, // v: stun, half
    salts: { name: 'Bath Salts', from: 14, v: [40, 8], says: 'All heroes heal 40 and are cleaned; no new status for 8 s' }, // v: heal, no-status s
    key: { name: 'Wind-up Key', from: 19, says: 'Every hero fires its last skill again, at the same chain' }
  };
  function charmOpen(k, stars) { var c = CHARMS[k]; return !!c && (c.from == null || ((stars && stars[c.from]) | 0) > 0); }
  // 5 worlds x 5 stages (v1.175.0). STAGES[i]: world w = i / 5 (0-4), n = 1-5 (5: the world's boss). hp, hit: foe HP and hit
  // scales (tuned with tools/pipparade-sim.js). A stage's traits (the 'question' it asks) come from its foes: traits(i).
  var WORLDS = [
    { name: 'Hallway', el: null, lv: 1 }, { name: 'Kitchen', el: 'heat', lv: 3 }, { name: 'Bathroom', el: 'damp', lv: 4 },
    { name: 'Stairs', el: 'spark', lv: 5 }, { name: 'Attic', el: 'dust', lv: 6 }
  ];
  var STAGES = [];
  function W(w, list) { list.forEach(function (x, k) { STAGES.push({ name: x[0], w: w, n: k + 1, hp: x[1], hit: x[2], waves: x[3] }); }); }
  W(0, [['Coat Hooks', 1.18, 2.01, [['bunny'], ['bunny', 'bunny']]],
    ['Shoe Rack', 1.04, 1.78, [['bunny', 'flicker'], ['bunny', 'bunny', 'flicker']]],
    ['Doormat', 1.36, 2.2, [['lid'], ['bunny', 'lid']]],
    ['Hall Mirror', 1.32, 2.13, [['bunny', 'medic'], ['lid', 'flicker', 'medic']]],
    ['Front Door', 1.63, 2.0, [['bunny', 'flicker'], ['lid', 'medic'], ['umb']]]]);
  W(1, [['Bread Bin', 1.62, 2.56, [['bunny', 'ember'], ['can', 'ember']]],
    ['Spice Rack', 1.44, 2.27, [['can', 'flicker'], ['bunny', 'ember', 'ember']]],
    ['Pots and Pans', 1.73, 2.73, [['can', 'medic'], ['can', 'ember']]],
    ['Hot Stove', 1.42, 2.25, [['lid', 'ember', 'ember'], ['can', 'ember', 'medic']]],
    ['Toaster Top', 1.43, 1.79, [['can', 'ember'], ['lid', 'ember', 'medic'], ['toast']]]]);
  W(2, [['Bath Mat', 1.86, 3.09, [['jar', 'drip'], ['bunny', 'drip', 'flicker']]],
    ['Soap Dish', 1.95, 3.25, [['jar', 'medic'], ['jar', 'drip']]],
    ['Sink Edge', 1.65, 2.74, [['lid', 'drip', 'drip'], ['jar', 'drip', 'medic']]],
    ['Shelf of Jars', 1.38, 2.3, [['jar', 'jar'], ['jar', 'drip', 'drip']]],
    ['The Tub', 1.75, 2.15, [['jar', 'drip'], ['lid', 'drip', 'medic'], ['duke']]]]);
  W(3, [['Bottom Step', 1.8, 2.4, [['bunny', 'mite'], ['lid', 'mite', 'flicker']]],
    ['Banister', 1.79, 2.38, [['lid', 'mite', 'mite'], ['bunny', 'mite', 'medic']]],
    ['Landing', 2.05, 2.74, [['jar', 'mite'], ['can', 'mite', 'mite']]],
    ['Carpet Run', 1.39, 1.84, [['lid', 'bunny', 'mite'], ['can', 'mite', 'mite']]],
    ['Top Step', 2.09, 2.41, [['bunny', 'mite'], ['jar', 'mite', 'medic'], ['spring']]]]);
  W(4, [['Old Trunk', 2.3, 2.02, [['bunny', 'moth'], ['can', 'moth', 'flicker']]],
    ['Rafters', 2.78, 2.44, [['jar', 'moth', 'medic'], ['lid', 'moth', 'moth']]],
    ['Box Fort', 2.9, 2.54, [['can', 'moth'], ['jar', 'moth', 'moth']]],
    ['Round Window', 2.15, 1.88, [['lid', 'moth', 'medic'], ['can', 'jar', 'moth']]],
    ['The Dust Throne', 2.09, 1.23, [['bunny', 'moth'], ['lid', 'medic', 'moth'], ['king']]]]);
  // The question a stage asks: { el, weak: 'spell' | 'phys' | null, back (back-row foes that hurt or heal), boss, dot, st }.
  function traits(i) {
    var st = STAGES[i], arm = 0, ward = 0, back = 0, boss = null, sts = {};
    st.waves.forEach(function (wv) { wv.forEach(function (k) { var d = FOES[k]; arm += d.arm || 0; ward += d.ward || 0; if (d.row === 'b') back++;
      if (d.boss) boss = k; if (d.on) sts[d.on[0]] = 1; if (d.big && d.big.on) sts[d.big.on[0]] = 1; }); });
    return { el: WORLDS[st.w].el, weak: arm > ward + 0.2 ? 'spell' : ward > arm + 0.2 ? 'phys' : null, back: back >= 3, boss: boss, st: Object.keys(sts) };
  }
  function rnd(S) { // mulberry32, state kept in S.r so a save resumes the same run
    var t = (S.r = (S.r + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // A skill opens at a level: skill k needs level SK_LV[k].
  function skillOpen(l, k) { return (l || 1) >= SK_LV[k]; }
  // party: 3 hero ids (any order; sorted front to back). lv: { id: level }. sk: { id: skill 0-2 } (a skill not open yet = 0).
  // gear (v1.163.0): { id: stats } from PQGear.stats (gear.js); none = no gear. Kept in the run as S.g.
  // mode (v1.194.0): { hard: 1 } a Hard stage; { hard: 1, gaunt: k } a Gauntlet fight (the stage's boss wave only)
  function newRun(stage, charm, seed, party, lv, sk, cap, gear, mode) {
    party = (party && party.length === 3 ? party.slice() : ORDER.slice()).filter(function (id) { return HEROES[id]; });
    if (party.length !== 3) party = ORDER.slice();
    party.sort(function (a, b) { return HEROES[a].role - HEROES[b].role; });
    var L = {}, K = {}; party.forEach(function (id) { L[id] = Math.max(1, Math.min(LEVELS.length, (lv && lv[id]) || 1)); var k = (sk && sk[id]) | 0; K[id] = k >= 0 && k < 3 && skillOpen(L[id], k) ? k : 0; });
    var S = { v: 1, stage: stage, charm: CHARMS[charm] ? charm : 'light', seed: seed >>> 0, r: seed | 0, t: 0, wave: 0, phase: 'walk', walk: WALK, party: party, lv: L, sk: K,
      heroes: party.map(function (id, k) { var m = Math.round(HEROES[id].hp * lvMul(L[id]) * (1 + G(gear, id).hp)); return { id: id, hp: m, max: m, sh: 0, shT: 0, cd: HEROES[id].every * (0.5 + k * 0.2), down: 0, last: G(gear, id).last ? 1 : 0, burn: 0, burnT: 0, grime: 0, grimeT: 0, wet: 0, daze: 0, dotT: 0 }; }),
      foes: [], uid: 0, lane: [], spawn: 0, meter: 0, fell: 0, chains: [0, 0, 0, 0], stars: 0, blocks: 0, bigs: 0, fx: [], cap: null, star: 0, ults: 0, safe: 0, storm: 0, stormT: 0, relayT: 0, relayH: null, relays: 0, ticked: 0, three: {} };
    if (cap && party.indexOf(cap) >= 0 && L[cap] >= CAP.lv) S.cap = cap;
    S.tr = {}; party.forEach(function (id) { if (L[id] >= TRICK.lv && id !== S.cap) S.tr[id] = 0; }); // Tricks
    S.hard = mode && mode.hard ? 1 : 0; S.gk = mode && mode.gaunt != null ? mode.gaunt | 0 : null;
    S.cf = mode && mode.chute != null && CHUTE[mode.chute] ? mode.chute | 0 : null; // a Laundry Chute floor
    if (S.gk != null) S.wave = STAGES[stage].waves.length - 1; // the boss wave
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
    S.heroes.forEach(function (h) { ['burn', 'burnT', 'grime', 'grimeT', 'wet', 'daze', 'dotT'].forEach(function (k) { h[k] = h[k] || 0; }); }); // v1.175.0 statuses
    S.hard = S.hard || 0; if (S.gk === undefined) S.gk = null; // v1.194.0
    if (S.cf === undefined) S.cf = null; // v1.195.0
    S.tr = S.tr || {}; S.fortT = S.fortT || 0; S.chillT = S.chillT || 0; S.immT = S.immT || 0; // v1.190.0
    S.relayT = S.relayT || 0; S.relayH = S.relayH || null; S.relays = S.relays || 0; S.ticked = S.ticked || 0; // v1.187.0
    S.star = S.star || 0; S.ults = S.ults || 0; S.safe = S.safe || 0; S.storm = S.storm || 0; S.stormT = S.stormT || 0;
    (S.foes || []).forEach(function (f) { var b = FOES[f.kind] && FOES[f.kind].big; if (b && f.big == null) { f.big = b.every; f.wind = 0; f.blk = 0; } delete f.storm; delete f.warn; });
    return S;
  }
  // Gear stats (gear.js ZERO has the same fields). cm / hm / st: the casting hero's skill, heal and stun gear while cast() runs.
  // v1.175.0: heat / damp / spark / dust resist, clean (status time cut on this hero), pierce (armour cut by its Physical hits), wpierce (ward cut by its Spell hits).
  var G0 = { hp: 0, dmg: 0, auto: 0, stun: 0, aoe: 0, one: 0, heal: 0, take: 0, bigTake: 0, rest: 0, meter0: 0, waveSh: 0, freeGuard: 0, last: 0, epic: null, en: 0, heat: 0, damp: 0, spark: 0, dust: 0, clean: 0, pierce: 0, wpierce: 0 };
  function G(gear, id) { return (gear && gear[id]) || G0; }
  function gs(S, id) { return (S.g && S.g[id]) || G0; }
  var AOE = { peg1: 1, peg2: 1, zap0: 1, zap2: 1 }; // skills that hit 2+ foes (Crayon Wand); the rest hit 1 (Fork)
  function up(S) { return S.heroes.filter(function (h) { return !h.down; }); }
  // Front row first, then the back row (each in the order they came).
  function rowOf(f) { return FOES[f.kind].row === 'b' ? 1 : 0; }
  function live(S) { var l = S.foes.filter(function (f) { return f.hp > 0; }); return l.filter(function (f) { return !rowOf(f); }).concat(l.filter(rowOf)); }
  function hero(S, id) { for (var i = 0; i < S.heroes.length; i++) if (S.heroes[i].id === id) return S.heroes[i]; return null; }
  function addFoe(S, kind) {
    var d = FOES[kind], st = stg(S), hp = Math.round(d.hp * st.hp * hardMul(S, 'hp'));
    S.foes.push({ uid: ++S.uid, kind: kind, hp: hp, max: hp, cd: d.every * (0.6 + rnd(S) * 0.5), stun: 0, lid: d.lid ? 1 : 0, big: d.big ? Math.round(bigEvery(S, d.big) * (7 + rnd(S) * 3)) / 10 : 0, wind: 0, blk: 0, calls: 0, umb: 0, mine: 0 });
  }
  // src: the hero id (level adds damage). crit: shown as a big number. dt: 'p' Physical or 's' Spell (none: the hero's own;
  // cast() sets S.dt for a skill). Armour cuts Physical, ward cuts Spell (gear pierce lowers it); Peg (reach) hits the back
  // row x REACH; an open umbrella takes UMB (a lid-off hit closes it); a charged boss takes CHARGED while its called foe stands.
  function cut(S, f, src, auto, dt) {
    var d = FOES[f.kind], g = gs(S, src), t = dt || (!auto && S.dt) || (src && HEROES[src] ? HEROES[src].dt : 'p'), m = 1;
    if (t === 's') m *= 1 - Math.max(0, (d.ward || 0) - g.wpierce); else m *= 1 - Math.max(0, (d.arm || 0) - g.pierce);
    if (src && HEROES[src] && HEROES[src].reach && d.row === 'b') m *= REACH;
    if (f.umb > 0) m *= UMB;
    if (d.charged && !(S.chillT > 0) && S.foes.some(function (x) { return x.hp > 0 && x.mine === f.uid; })) m *= CHARGED;
    return m;
  }
  function hitFoe(S, f, n, crack, auto, src, crit, dt) {
    if (!f || f.hp <= 0) return;
    if (src && S.lv) n = n * lvMul(S.lv[src]) * (1 + gs(S, src).dmg) * (auto ? 1 + gs(S, src).auto : S.cm || 1);
    if (f.umb > 0 && crack) { f.umb = 0; S.fx.push({ k: 'umboff', u: f.uid }); }
    n = Math.round(n * cut(S, f, src, auto, dt));
    if (f.lid && crack) { f.lid = 0; S.fx.push({ k: 'lid', u: f.uid }); }
    if (f.lid) n = Math.ceil(n / 2);
    f.hp = Math.max(0, f.hp - n);
    var bg = FOES[f.kind].big;
    if (FOES[f.kind].snap && S.c3 && S.c3 === src && !S.snapped && !auto) { S.snapped = 1; S.snaps = (S.snaps || 0) + 1; S.fx.push({ k: 'snap', u: f.uid, h: src }); hitHero(S, hero(S, src), FOES[f.kind].snap); } // Snap
    if (!auto && S.dr && bg && f.hp > 0 && !(f.wind > 0)) { // Tick back
      var nb = Math.min(bg.every * DRAIN_CAP, Math.round((f.big + S.dr) * 10) / 10), got = Math.round((nb - f.big) * 10) / 10;
      if (got > 0) { f.big = nb; S.ticked = Math.round(((S.ticked || 0) + got) * 10) / 10; S.fx.push({ k: 'tick', u: f.uid, n: got }); }
    }
    S.fx.push({ k: 'hit', u: f.uid, n: n, auto: auto ? 1 : 0, crit: crit ? 1 : 0, hp: f.hp });
    if (f.hp === 0) S.fx.push({ k: 'down', u: f.uid });
    var d = FOES[f.kind];
    if (d.boss && f.hp > 0 && d.calls) { // calls a foe (d.calls) at 2/3 and 1/3 HP (callN 4: every fifth)
      var cn = d.callN || 2, want = Math.min(cn, Math.floor((1 - f.hp / f.max) * (cn + 1)));
      while (f.calls < want) { f.calls++; addFoe(S, d.calls); S.foes[S.foes.length - 1].mine = f.uid; S.fx.push({ k: 'call', u: S.uid, by: f.kind }); }
    }
  }
  // A hero's resist to an element: gear + a shield up, cap RES_CAP.
  function res(S, h, el) { if (!el) return 0; return Math.min(RES_CAP, gs(S, h.id)[el] + (h.sh > 0 ? SHIELD_RES : 0)); }
  // Gives a status: burn / grime add stacks; wet / daze add seconds (cut by resist and the hero's clean gear).
  function addSt(S, h, kind, n) {
    if (!h || h.down || !n || S.immT > 0) return; // Bath Salts
    var q = STATUS[kind], r = res(S, h, q.el);
    if (q.dot) { h[kind] = Math.min(STACKS, h[kind] + n); h[kind + 'T'] = q.t * (1 - gs(S, h.id).clean); }
    else { var t = Math.round(n * (1 - r) * (1 - gs(S, h.id).clean) * 10) / 10; if (t <= 0) return; h[kind] = Math.max(h[kind], t); }
    S.fx.push({ k: 'st', h: h.id, s: kind, n: q.dot ? h[kind] : h[kind] });
  }
  function anySt(h) { return !!(h.burn || h.grime || h.wet || h.daze); }
  function clean(S, h) { if (!h || h.down || !anySt(h)) return; h.burn = h.burnT = h.grime = h.grimeT = h.wet = h.daze = 0; S.fx.push({ k: 'clean', h: h.id }); S.cleans = (S.cleans || 0) + 1; }
  // el: the hit's element (resist cuts it). dot: a DoT tick (goes past shields, no Iron Hug).
  function hitHero(S, h, n, big, el, dot) {
    if (!h || h.down) return;
    if (!dot && S.fortT > CHARMS.fort.v[1]) { S.fx.push({ k: 'hurt', h: h.id, n: 0, soak: 0, hp: h.hp }); return; } // Pillow Fort
    if (S.safe > 0 && !dot) { S.fx.push({ k: 'hurt', h: h.id, n: 0, soak: 0, hp: h.hp }); return; } // Iron Hug
    n = Math.round(n * stg(S).hit * hardMul(S, 'hit') * rage(S) * (dot ? 1 : 1 - (big ? gs(S, h.id).bigTake : gs(S, h.id).take)) * (1 - res(S, h, el)) * (!dot && (S.fortT > 0 || S.chillT > 0) ? 0.5 : 1));
    var soak = dot ? 0 : Math.min(h.sh, n); h.sh -= soak; n -= soak;
    h.hp = Math.max(0, h.hp - n);
    var saved = h.hp === 0 && h.last; if (saved) { h.hp = 1; h.last = 0; } // Feather: a fall leaves 1 HP once a stage
    S.fx.push({ k: 'hurt', h: h.id, n: n, soak: soak, hp: h.hp, el: el || null, dot: dot ? 1 : 0 });
    if (saved) S.fx.push({ k: 'feather', h: h.id });
    if (h.hp === 0) {
      h.down = 1; h.sh = 0; S.fell++; h.burn = h.burnT = h.grime = h.grimeT = h.wet = h.daze = 0;
      S.lane = S.lane.filter(function (c) { return c !== h.id && c !== '*' + h.id && c !== '~' + h.id; });
      S.fx.push({ k: 'fall', h: h.id });
    }
  }
  // A long wave makes foes angry: +20% foe hits for each 30 s in one wave (stops a wave that never ends).
  function rage(S) { return 1 + 0.2 * Math.floor((S.waveT || 0) / RAGE); }
  function heal(S, h, n) { if (!h || h.down) return; n = Math.round(n * (S.hm || 1) * (h.grime ? STATUS.grime.heal : 1)); var g = Math.min(n, h.max - h.hp); h.hp += g; S.fx.push({ k: 'heal', h: h.id, n: g, hp: h.hp }); }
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
      var n = 1; while (n < 3 && !special(lane[i]) && lane[i + n] === lane[i]) n++; // a gold or silver block stands alone
      out.push({ c: lane[i], at: i, n: n }); i += n;
    }
    return out;
  }
  function groupAt(lane, i) { var g = groups(lane); for (var k = 0; k < g.length; k++) if (i >= g[k].at && i < g[k].at + g[k].n) return g[k]; return null; }

  // A skill's words with its numbers: says (one block) and bonus (3-chain).
  function fill(t, v) { return t.replace(/\{(\d)\}/g, function (x, i) { return v[+i]; }); }
  function skillText(id, k) { var q = HEROES[id].sk[k], d = DRAIN[id + k]; return { name: q.name, says: fill(q.says, q.v) + (d ? ', its big hit comes ' + d + ' s later' : ''), bonus: fill(q.bonus, q.v), guard: !!q.guard, drain: d || 0 }; }
  function skillOf(S, id) { return HEROES[id].sk[(S.sk && S.sk[id]) | 0]; }
  function cast(S, id, n) {
    var k = (S.sk && S.sk[id]) | 0, m = MUL[n], three = n === 3, l, f, c, i;
    var D = function (x) { return Math.round(x * m); }, H = function (t, x, crack, cr) { hitFoe(S, t, x, crack, 0, id, cr); };
    var me = hero(S, id), sk = HEROES[id].sk[k], v = sk.v, gg = gs(S, id), ep = gg.epic === id + k;
    S.cm = (1 + (AOE[id + k] ? gg.aoe : gg.one)) * (me && me.wet ? WET_SKILL : 1); S.hm = 1 + gg.heal; S.st = gg.stun; S.dt = sk.dt || HEROES[id].dt;
    S.fx.push({ k: 'skill', h: id, n: n, name: sk.name });
    var key = id + k; S.dr = DRAIN[key] ? DRAIN[key] * n : 0; S.c3 = n === 3 ? id : null; S.snapped = 0; S.lastN = S.lastN || {}; S.lastN[id] = n;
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
    else if (key === 'peg0') { l = live(S).slice(three || (ep && n === 2) ? -2 : -1); l.forEach(function (t) { H(t, D(v[0]), three); }); } // a 3-chain: through lids (and umbrellas)
    else if (key === 'peg1') (three ? live(S) : live(S).slice(-2)).forEach(function (t) { H(t, D(v[0])); });
    else if (key === 'peg2') live(S).forEach(function (t) { H(t, D(v[0]), three); });
    else if (key === 'zap0') live(S).forEach(function (t) { H(t, D(v[0]), three || (ep && n === 2)); });
    else if (key === 'zap1') { f = front(S); H(f, D(v[0] * (f && FOES[f.kind].boss ? 1.5 : 1))); if (three) live(S).forEach(function (t) { if (t !== f) H(t, D(v[0] / 2)); }); }
    else if (key === 'zap2') live(S).forEach(function (t) { H(t, D(v[0])); if (t.hp > 0) t.cd += 0.4 * n; if (three) stun(S, t, 1); });
    else if (key === 'brew0') { f = mostHurt(up(S).filter(anySt)) || mostHurt(up(S)) || up(S).filter(anySt)[0]; clean(S, f); heal(S, f, D(v[0])); if (three) up(S).forEach(function (h) { clean(S, h); }); if (ep && n === 2) up(S).forEach(function (h) { heal(S, h, gg.en); }); if (three) up(S).forEach(function (h) { heal(S, h, v[1]); }); }
    else if (key === 'brew1') up(S).forEach(function (h) { shield(S, h, D(v[0])); if (three) { clean(S, h); heal(S, h, v[1]); } });
    else if (key === 'brew2') {
      up(S).forEach(function (h) { clean(S, h); heal(S, h, D(v[0])); });
      var dn = three && S.heroes.filter(function (h) { return h.down; })[0];
      if (dn) { dn.down = 0; dn.hp = Math.round(dn.max * 0.3); dn.cd = HEROES[dn.id].every; S.fx.push({ k: 'wake', h: dn.id }); }
    }
    if (sk.guard) live(S).forEach(function (t) { if (t.wind > 0 && !t.blk) { t.blk = 1; S.blocks++; S.fx.push({ k: 'block', u: t.uid }); } });
    S.cm = 1; S.hm = 1; S.st = 0; S.dt = null; S.dr = 0; S.c3 = null;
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
    if (g && isSilver(g.c)) { var sid = g.c.slice(1), sh = hero(S, sid); if (S.phase !== 'fight' || !sh || sh.down || sh.daze > 0) return null; S.lane.splice(g.at, 1); S.tricks = (S.tricks || 0) + 1; S.fx.push({ k: 'trick', h: sid }); cast(S, sid, 3); check(S); return g; }
    if (!g || hero(S, g.c).down || hero(S, g.c).daze > 0) return null; // a dazed hero's blocks wait
    if (g.c === S.cap) S.star = Math.min(CAP.bar, S.star + g.n);
    if (S.tr && S.tr[g.c] != null) S.tr[g.c] = Math.min(TRICK.bar, S.tr[g.c] + g.n);
    S.lane.splice(g.at, g.n);
    S.meter = Math.min(METER, S.meter + GAIN[g.n]);
    S.chains[g.n]++;
    var nn = g.n;
    if (S.relayT > 0 && S.relayH !== g.c) { nn = Math.min(3, g.n + 1); S.relayT = 0; S.relayH = null; S.relays = (S.relays || 0) + 1; S.fx.push({ k: 'relay', h: g.c, n: nn }); }
    if (nn === 3) { S.three = S.three || {}; S.three[g.c] = (S.three[g.c] || 0) + 1; } // 3-chains a hero fired (Errands)
    cast(S, g.c, nn);
    if (g.n === 3 && S.phase !== 'won' && S.phase !== 'lost') { S.relayT = RELAY.t; S.relayH = g.c; S.fx.push({ k: 'relayon', h: g.c }); }
    check(S);
    return g;
  }
  function isGold(c) { return typeof c === 'string' && c.charAt(0) === '*'; }
  function hasGold(S) { return S.lane.some(isGold); }
  function isSilver(c) { return typeof c === 'string' && c.charAt(0) === '~'; }
  function special(c) { return isGold(c) || isSilver(c); } // a block that stands alone
  function winding(S) { return live(S).some(function (f) { return f.wind > 0 && f.blk !== 2; }); }
  // A gold block fires in a fight, with its hero up; Iron Hug only while a big attack winds up.
  function canUlt(S, id) { var h = hero(S, id); return S.phase === 'fight' && !!h && !h.down && (!ULT[id].wind || winding(S)); }
  function drop(S) {
    if (S.cap && S.star >= CAP.bar && !hasGold(S) && S.lane.length < LANE && !hero(S, S.cap).down) { S.lane.push('*' + S.cap); S.star = 0; S.fx.push({ k: 'gold', h: S.cap }); }
    for (var id in S.tr || {}) if (S.tr[id] >= TRICK.bar && S.lane.length < LANE && S.lane.indexOf('~' + id) < 0 && !hero(S, id).down) { S.lane.push('~' + id); S.tr[id] = 0; S.fx.push({ k: 'silver', h: id }); }
  }
  function ult(S, id) {
    var u = ULT[id].v, f, k, l; S.dt = HEROES[id].dt;
    S.ults++; S.fx.push({ k: 'ult', h: id, name: ULT[id].name });
    if (id === 'tuff') { S.safe = u[0]; live(S).forEach(function (t) { if (t.wind > 0 && t.blk !== 2) { if (!t.blk) S.blocks++; t.blk = 2; S.fx.push({ k: 'block', u: t.uid }); } }); }
    else if (id === 'pip') { f = front(S); if (f) { hitFoe(S, f, u[0], 1, 0, id); stun(S, f, u[1]); } }
    else if (id === 'nip') for (k = 0; k < u[0]; k++) { l = live(S).slice().sort(function (a, b) { return a.hp - b.hp; }); f = l[0]; if (!f) break; var c = f.hp < f.max / 2; hitFoe(S, f, u[1] * (c ? 2 : 1), 0, 0, id, c); }
    else if (id === 'peg') live(S).forEach(function (t) { hitFoe(S, t, u[0], 1, 0, id); });
    else if (id === 'zap') { S.storm = u[1]; S.stormT = 0; storm(S); live(S).forEach(function (t) { var b = FOES[t.kind].big; if (!b) return; if (t.wind > 0) S.fx.push({ k: 'broke', u: t.uid }); t.wind = 0; t.blk = 0; t.big = b.every; }); }
    else if (id === 'brew') {
      up(S).forEach(function (h) { clean(S, h); heal(S, h, Math.round(h.max * u[0] / 100)); });
      var dn = S.heroes.filter(function (h) { return h.down; })[0];
      if (dn) { dn.down = 0; dn.hp = Math.round(dn.max * u[1] / 100); dn.cd = HEROES[dn.id].every; S.fx.push({ k: 'wake', h: dn.id }); }
    }
    S.dt = null;
  }
  function storm(S) { S.storm--; live(S).forEach(function (t) { hitFoe(S, t, ULT.zap.v[0], 0, 0, 'zap', 0, 's'); }); }
  function useCharm(S) {
    if (S.meter < METER || S.phase !== 'fight') return false;
    S.meter = 0;
    S.fx.push({ k: 'charm', c: S.charm });
    if (S.charm === 'light') live(S).forEach(function (f) { hitFoe(S, f, 70, 0, 0, null, 0, 's'); stun(S, f, 2); }); // light: Spell
    else if (S.charm === 'fort') S.fortT = CHARMS.fort.v[0] + CHARMS.fort.v[1];
    else if (S.charm === 'cube') { S.chillT = CHARMS.cube.v[0] + CHARMS.cube.v[1]; live(S).forEach(function (f) { if (f.umb > 0) { f.umb = 0; S.fx.push({ k: 'umboff', u: f.uid }); } stun(S, f, CHARMS.cube.v[0]); }); }
    else if (S.charm === 'salts') { S.immT = CHARMS.salts.v[1]; up(S).forEach(function (h) { clean(S, h); heal(S, h, CHARMS.salts.v[0]); }); }
    else if (S.charm === 'key') up(S).forEach(function (h) { var n = S.lastN && S.lastN[h.id]; if (n) cast(S, h.id, n); });
    else { var bv = CHARMS.bottle.v; up(S).forEach(function (h) { if (bv[2]) clean(S, h); heal(S, h, bv[0]); shield(S, h, bv[1]); }); }
    check(S);
    return true;
  }
  function check(S) {
    if (S.phase === 'won' || S.phase === 'lost') return;
    if (!up(S).length) { S.phase = 'lost'; S.fx.push({ k: 'lost' }); return; }
    if (S.phase === 'fight' && !live(S).length) {
      S.foes = [];
      if (S.wave + 1 >= stg(S).waves.length) {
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
  // A big attack lands: its damage (element), then its status on each hero it hit (a guard: BLOCKED of it, rounded up),
  // Boing knocks the front hero back (its shield breaks).
  function bigHit(S, f, d, b, bn) {
    var hit = b.all ? up(S) : [frontHero(S)];
    hit.forEach(function (h) {
      if (!h) return;
      if (b.knock && f.blk !== 2) { h.sh = 0; h.shT = 0; }
      hitHero(S, h, bn, 1, d.el);
      if (b.on && f.blk !== 2 && !h.down) addSt(S, h, b.on[0], f.blk ? (STATUS[b.on[0]].dot ? Math.ceil(b.on[1] * BLOCKED) : Math.round(b.on[1] * BLOCKED * 10) / 10) : b.on[1]);
    });
  }
  // Statuses run down; burn and grime deal their stacks once a second (DoT, past shields).
  function statusTick(S) {
    up(S).forEach(function (h) {
      if (h.wet > 0) h.wet = Math.max(0, Math.round((h.wet - TICK) * 10) / 10);
      if (h.daze > 0) h.daze = Math.max(0, Math.round((h.daze - TICK) * 10) / 10);
      ['burn', 'grime'].forEach(function (k) { if (h[k] && (h[k + 'T'] = Math.round((h[k + 'T'] - TICK) * 10) / 10) <= 0) { h[k] = 0; h[k + 'T'] = 0; } });
      if (!h.burn && !h.grime) { h.dotT = 0; return; }
      if ((h.dotT = Math.round((h.dotT + TICK) * 10) / 10) < 1 - 1e-9) return;
      h.dotT = 0; S.fx.push({ k: 'dot', h: h.id });
      ['burn', 'grime'].forEach(function (k) { if (h[k] && !h.down) { var q = STATUS[k]; S.dots = (S.dots || 0) + 1; hitHero(S, h, q.dot * h[k], 0, q.el, k); } });
    });
    check(S);
  }
  function tick(S) {
    var dt = TICK, i;
    S.t = Math.round((S.t + dt) * 10) / 10;
    S.heroes.forEach(function (h) { if (h.sh && (h.shT -= dt) <= 0) { h.sh = 0; h.shT = 0; } });
    if (S.phase === 'fight') { statusTick(S); if (S.phase !== 'fight') return; }
    if (S.safe > 0) S.safe = Math.max(0, Math.round((S.safe - dt) * 10) / 10);
    ['fortT', 'chillT', 'immT'].forEach(function (k) { if (S[k] > 0) S[k] = Math.max(0, Math.round((S[k] - dt) * 10) / 10); }); // v1.190.0 charms
    if (S.relayT > 0 && (S.relayT = Math.max(0, Math.round((S.relayT - dt) * 10) / 10)) === 0) { S.relayH = null; S.fx.push({ k: 'relayoff' }); }
    if (S.taunt > 0) S.taunt = Math.max(0, Math.round((S.taunt - dt) * 10) / 10);
    if (S.phase === 'walk') {
      if ((S.walk -= dt) <= 0) {
        S.phase = 'fight'; S.spawn = 0; S.waveT = 0;
        stg(S).waves[S.wave].forEach(function (k) { addFoe(S, k); });
        if (S.hard && HARD.trap) addFoe(S, HARD.trap); // Hard: a Snap foe in every wave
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
      if (h.daze > 0) return; // dazed: no auto hits
      if ((h.cd -= h.wet > 0 ? dt / 2 : dt) <= 0) { h.cd += HEROES[h.id].every; var f = h.id === 'peg' ? back(S) : front(S); if (f) { hitFoe(S, f, HEROES[h.id].hit, 0, 1, h.id); S.fx.push({ k: 'auto', h: h.id }); } }
    });
    var fs = live(S);
    for (i = 0; i < fs.length; i++) {
      var f = fs[i], d = FOES[f.kind];
      if (f.hp <= 0) continue;
      if (f.umb > 0) f.umb = Math.max(0, Math.round((f.umb - dt) * 10) / 10);
      if (f.stun > 0) { f.stun = Math.max(0, f.stun - dt); continue; }
      if (d.big) {
        var b = d.big;
        if (f.wind > 0) {
          if ((f.wind = Math.round((f.wind - dt) * 10) / 10) <= 0) {
            if (!f.blk && S.fg) { f.blk = 1; S.fg = 0; S.blocks++; S.fx.push({ k: 'globe', u: f.uid }); } // Snow Globe: the first unguarded big attack lands at BLOCKED
            var bn = f.blk === 2 ? 0 : Math.round(b.n * (f.blk ? BLOCKED : 1)); // blk 2: Iron Hug
            S.bigs++; S.fx.push({ k: 'big', u: f.uid, name: b.name, blk: f.blk });
            if (b.umb) { if (!f.blk) { f.umb = b.umb; S.fx.push({ k: 'umb', u: f.uid }); } } // a guard keeps the umbrella shut
            else bigHit(S, f, d, b, bn);
            f.wind = 0; f.blk = 0; f.big = bigEvery(S, b);
            if (!up(S).length) break;
          }
          continue; // winding up or just struck: no small hit this step
        } else if ((f.big = Math.round((f.big - dt) * 10) / 10) <= 0) { f.wind = b.wind; f.blk = 0; S.fx.push({ k: 'wind', u: f.uid, name: b.name, all: b.all ? 1 : 0 }); continue; }
      }
      if ((f.cd -= dt) > 0) continue;
      f.cd += d.every;
      S.fx.push({ k: 'act', u: f.uid });
      if (d.heal) { var m = mostHurt(live(S).filter(function (x) { return x !== f; })); if (m) { var hn = Math.round(d.heal * stg(S).hp); m.hp = Math.min(m.max, m.hp + hn); S.fx.push({ k: 'fheal', u: m.uid, n: hn, hp: m.hp }); } }
      else { var u = up(S), r = d.far && !(S.taunt > 0) ? u[Math.floor(rnd(S) * u.length)] : frontHero(S); hitHero(S, r, d.hit, 0, d.el);
        if (d.on && r && !r.down && rnd(S) < d.on[2]) addSt(S, r, d.on[0], d.on[1]); }
      if (!up(S).length) break;
    }
    check(S);
  }
  // v1.175.1 the save to worlds (wv: 3). v1.175.0 (wv: 2) copied each old room's stars to all 5 stages of its world, so
  // the stars were wrong. Now an old save (no wv) and a save that went through that move both lose their stage stars and
  // today's wins, keep every world they had reached open at its x.1 (wopen), and keep every hero they had opened (met).
  // Hero XP, the party, skills, the Captain, charm, gear and dust stay. save.reset = 1: the page shows a note once.
  // A fresh v1.175.0 save (real stars) is only marked wv: 3.
  // shortcut: a moved v1.175.0 save is told from a fresh one by key order (a fresh save is { v, wv, run, ... }; the move
  // added wv last). Good while no other code rebuilds the save object.
  function toWorlds(save) {
    if (!save || save.wv === 3) return save;
    var os = save.stars || {}, keys = Object.keys(save), moved = save.wv === 2 && keys.indexOf('wv') > keys.indexOf('run') && keys.indexOf('run') >= 0;
    if (save.wv === 2 && !moved) { save.wv = 3; return save; }
    var open = [0], tot = 0, k, w, i;
    for (k in os) tot += os[k] | 0;
    for (w = 1; w < 5; w++) {
      var got = false;
      if (save.wv === 2) { for (i = w * 5 - 1; i < w * 5 + 5; i++) if (os[i] > 0) got = true; } // its own stages or the last world's boss
      else got = os[w - 1] > 0 || os[w] > 0; // an old room was open when the room before had stars
      if (got) open.push(w);
    }
    save.met = ALL.filter(function (id) { return UNLOCK[id] <= tot; });
    save.wopen = open; save.stars = {};
    if (save.gear) { save.gear.won = []; save.gear.played = []; }
    save.run = null; save.wv = 3; save.reset = 1;
    return save;
  }
  // Moves time on by dt seconds in 0.1 s steps; returns how many steps ran.
  function step(S, dt) {
    var n = Math.round(dt / TICK), k;
    for (k = 0; k < n && S.phase !== 'won' && S.phase !== 'lost'; k++) tick(S);
    return k;
  }
  function valid(S) {
    return !!S && S.v === 1 && STAGES[S.stage] && (S.cf == null || !!CHUTE[S.cf]) && Array.isArray(S.heroes) && S.heroes.length === 3 && S.heroes.every(function (h) { return HEROES[h.id]; }) && Array.isArray(S.lane) && Array.isArray(S.foes) &&
      ['walk', 'fight', 'won', 'lost'].indexOf(S.phase) >= 0 && S.lane.length <= LANE &&
      S.lane.every(function (c) { return typeof c === 'string' && !!hero(S, special(c) ? c.slice(1) : c); }) && (S.cap == null || !!hero(S, S.cap));
  }
  // The skill a tap at lane slot i would fire: { c, n, name } or null.
  function preview(S, i) { var g = groupAt(S.lane, i); return g ? { c: g.c, n: g.n, at: g.at, gold: isGold(g.c), silver: isSilver(g.c), name: isGold(g.c) ? ULT[g.c.slice(1)].name : skillOf(S, isSilver(g.c) ? g.c.slice(1) : g.c).name } : null; }
  function ultText(id) { var u = ULT[id]; return { name: u.name, says: fill(u.says, u.v), wind: !!u.wind }; }

  var PQ = { CHUTE: CHUTE, stageOf: stg, HARD: HARD, hardMul: hardMul, toCurve: toCurve, LEVELS_OLD: LEVELS_OLD, TRICK: TRICK, isSilver: isSilver, special: special, charmOpen: charmOpen, RELAY: RELAY, DRAIN: DRAIN, DRAIN_CAP: DRAIN_CAP, toWorlds: toWorlds, WORLDS: WORLDS, traits: traits, EL: EL, ELS: ELS, STATUS: STATUS, STACKS: STACKS, RES_CAP: RES_CAP, SHIELD_RES: SHIELD_RES, WET_SKILL: WET_SKILL, REACH: REACH, UMB: UMB, CHARGED: CHARGED, BENCH: BENCH, res: res, anySt: anySt, clean: clean, addSt: addSt, cut: cut, front: front, back: back,
    AOE: AOE, CAP: CAP, ULT: ULT, ultText: ultText, isGold: isGold, hasGold: hasGold, canUlt: canUlt, TUNE: TUNE, skillText: skillText, MUL: MUL, SK_LV: SK_LV, skillOpen: skillOpen, skillOf: skillOf, frontHero: frontHero, ALL: ALL, UNLOCK: UNLOCK, LEVELS: LEVELS, LV_UP: LV_UP, BLOCKED: BLOCKED, STAR_HP: STAR_HP, levelOf: levelOf, lvMul: lvMul, xpGain: xpGain, fix: fix, stun: stun, TICK: TICK, LANE: LANE, SPAWN: SPAWN, METER: METER, GAIN: GAIN, HEROES: HEROES, ORDER: ORDER, FOES: FOES, CHARMS: CHARMS, STAGES: STAGES,
    RAGE: RAGE, rage: rage, newRun: newRun, step: step, tick: tick, tap: tap, useCharm: useCharm, groups: groups, groupAt: groupAt, preview: preview, valid: valid, up: up, live: live, hero: hero };
  if (typeof module !== 'undefined' && module.exports) module.exports = PQ; else root.PQ = PQ;
})(this);
