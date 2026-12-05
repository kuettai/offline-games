// Pip Climb: rules, run codes, maps, foes, gear, rewards, score, share text.
// Pure logic (no DOM), loaded by the page and by tests/logic-dice.test.js.
//
// Everything random comes from the run seed through mix(): the map, foes and reward
// offers of a floor, and every die roll. A roll is tied to (seed, floor, room, turn,
// die index), never to how many rolls came before it, so two people on the same code
// see the same dice in the same room and turn whatever they did elsewhere.
// NEVER change what an existing code produces: mix(), the tables below (append only)
// and the order of draws are part of every shared code.
// (v1.19.0 changed them once, before any code was shared: elites, keys, gold, re-rolls.)
(function (root) {
  'use strict';

  var D = {};
  D.FLOORS = 3;
  D.START_HP = 24;
  D.START_DICE = 4;
  D.MAX_DICE = 6;
  D.MAX_GEAR = 6;
  D.SAVE_V = 2;
  D.MAX_REROLLS = 3;      // re-rolls a fight at most (a reward adds one; not at level 5)
  D.MAX_ARTS = 5;         // artifacts held (they take no gear slot)
  D.GOLD = { fight: 10, elite: 25, boss: 15 };
  D.UP_COST = 20;
  D.FLOOR_HEAL = 1 / 3;         // gold for one upgrade at a camp
  D.WIN_HP = 2;           // max health up (and healed) per battle won
  // Foe health x HP_MUL and every hit + HIT_ADD, per floor (tuned with tools/dice-sim.js:
  // floor 1 ~95% cleared, runs won ~35%).
  D.HP_MUL = [1.15, 1.2, 1.2];
  D.HIT_ADD = [1, 1, 2];
  D.ELITE_HP = 1.5;       // an elite: x1.5 health, hits +2
  D.ELITE_HIT = 2;
  D.L4_ELITE_HIT = 2;     // level 4+: elites hit this much more
  D.PHASE2 = { hp: 1 / 4, rage: 1 };  // level 5: a boss gets up once more
  D.FIRE_MAX = 5;           // the Fire Sword lifts burn to 5 at most (Torch burn can go on top)

  // Seeded numbers and run codes: js/run.js (shared with the other run-code games).
  var Run = root.Run || (typeof require === 'function' ? require('../../js/run.js') : null);
  var mix = Run.mix, stream = Run.stream;
  D.mix = mix;
  // One die: k > 0 is the k-th "roll again" of that turn (Lucky Coin);
  // k = 100 + n is the n-th re-roll of the fight (die index i is the die you re-roll).
  D.roll = function (seed, floor, node, turn, i, k) {
    return 1 + Math.floor(mix(seed, 7, floor, node, turn, i, k || 0) / 4294967296 * 6);
  };

  // ---- danger levels: each keeps the rules before it and adds one ----
  // rr: re-rolls a fight at the start. mult: score multiplier. Level 6 is Zen (level 0 rules, cannot lose, no score).
  D.LEVELS = [
    { n: 0, ch: '', name: 'Normal', rule: 'The base game. 2 re-rolls a fight.', rr: 2, mult: 1 },
    { n: 1, ch: '1', name: 'Level 1', rule: 'Foes have 20% more health.', rr: 2, mult: 1.2 },
    { n: 2, ch: '2', name: 'Level 2', rule: 'Camps heal half as much. 1 re-roll a fight.', rr: 1, mult: 1.4 },
    { n: 3, ch: '3', name: 'Level 3', rule: 'You start with 3 dice, not 4.', rr: 1, mult: 1.6 },
    { n: 4, ch: '4', name: 'Level 4', rule: 'Elites hit 2 harder, and each floor has one more elite.', rr: 1, mult: 1.8 },
    { n: 5, ch: '5', name: 'Level 5', rule: 'No re-rolls. Each boss gets up once more with a quarter of its health.', rr: 0, mult: 2 },
    { n: 6, ch: 'Z', name: 'Zen', rule: 'You cannot lose. Normal rules, no score, no Stats win.', rr: 2, mult: 0, zen: true }
  ];
  D.ZEN = 6;
  // The rules level: Zen plays as Normal.
  function L(s) { return s.level === D.ZEN ? 0 : (s.level || 0); }
  D.rulesLevel = L;

  // ---- starting weapons (v1.21.0) ----
  // The code carries the weapon as a letter after the level: RS-48213 Sword, RD- Dual Swords,
  // RL- Long Sword, RF- Fire Sword (R3D-48213 = level 3, Dual Swords). A code with a weapon
  // letter plays the v1.21.0 rules (rules 2: some foe moves also leave you Weak, Clumsy or
  // Frozen). A code with no letter (R-48213, R3-48213: every code made before v1.21.0) is
  // the Sword under the old rules (rules 1), exactly as before.
  // open: the best level won on this phone that opens it (-1 = always).
  D.WEAPONS = [
    { ch: 'S', id: 'sword', name: 'Sword', open: -1, rule: 'Takes any die. Deal it.' },
    { ch: 'D', id: 'dual', name: 'Dual Swords', open: 0, rule: 'Takes 1\u20134. Hits twice for the die. Weak costs 1 on each hit.' },
    { ch: 'L', id: 'long', name: 'Long Sword', open: 1, rule: 'Takes 3+. Deal the die. Its + takes a 1: throw it for 6 and dodge every hit.' },
    { ch: 'F', id: 'fire', name: 'Fire Sword', open: 2, rule: 'Takes an even die. Burn half of it each turn.' }
  ];
  D.weapon = function (id) { for (var i = 0; i < D.WEAPONS.length; i++) if (D.WEAPONS[i].id === id || D.WEAPONS[i].ch === id) return D.WEAPONS[i]; return null; };
  function isBlade(id) { return id === 'sword' || id === 'dual' || id === 'long' || id === 'fire'; }
  D.isBlade = isBlade;

  // ---- codes: R-12345 (random), R-yymmdd (daily); a level adds its mark: R3-48213, RZ-261204;
  // a weapon adds its letter after the level: RS-48213, R3D-48213 ----
  D.LETTER = 'R';
  D.parseCode = function (str) {
    var m = /^\s*(?:R(?:([0-5Z])?([SDLF])?\s*-|\s*-?))?\s*(\d{5}|\d{6})\s*$/i.exec(String(str || ''));
    if (!m) return null;
    var b = Run.parseCode('R', m[3]);
    if (!b) return null;
    var ch = (m[1] || '').toUpperCase(), lv = ch === 'Z' ? D.ZEN : +(ch || 0), w = (m[2] || '').toUpperCase();
    var wp = w ? D.weapon(w) : D.WEAPONS[0];
    return { code: 'R' + D.LEVELS[lv].ch + w + '-' + m[3], seed: b.seed, daily: b.daily, level: lv, weapon: wp.id, rules: w ? 2 : 1 };
  };
  // wp: a weapon id or letter; none = the old code form (no letter, rules 1).
  function withLevel(code, lv, wp) { var w = wp ? D.weapon(wp) : null; return code.replace(/^R-/, 'R' + D.LEVELS[lv || 0].ch + (w ? w.ch : '') + '-'); }
  D.dailyCode = function (date, lv, wp) { return withLevel(Run.dailyCode('R', date), lv, wp); };
  D.randomCode = function (rand, lv, wp) { return withLevel(Run.randomCode('R', rand), lv, wp); };
  D.weaponOf = function (code) { var c = D.parseCode(code); return c ? c.weapon : 'sword'; };
  D.codeDate = function (code) { return D.parseCode(code) ? Run.codeDate(code) : null; };
  D.levelOf = function (code) { var c = D.parseCode(code); return c ? c.level : 0; };

  // ---- gear ----
  // need: [min, max] or 'odd' / 'even'; up: the upgraded card's changes.
  // per: uses a turn; once: once a fight. kind: atk (ink top), def (pencil top), util.
  var CARDS = {
    sword:    { name: 'Sword', icon: 'sword', kind: 'atk', need: [1, 6], text: 'Deal {v} damage', up: { add: 1, text: 'Deal {v}+1 damage' } },
    shield:   { name: 'Shield', icon: 'shield', kind: 'def', need: [1, 3], text: 'Block that much', up: { need: [1, 4] } },
    cleaver:  { name: 'Cleaver', icon: 'split', kind: 'util', need: [2, 6], text: 'Cut a die in two', up: { per: 2, text: 'Cut a die in two, twice a turn' } },
    torch:    { name: 'Torch', icon: 'fire', kind: 'atk', need: [6, 6], once: true, text: 'Burn 2 each turn', up: { need: [5, 6] } },
    daggers:  { name: 'Twin Daggers', icon: 'daggers', kind: 'atk', need: [1, 3], per: 2, text: 'Deal double, twice a turn', up: { need: [1, 4] } },
    hammer:   { name: 'Hammer', icon: 'hammer', kind: 'atk', need: [5, 6], text: 'Deal {v}+3 damage', up: { need: [4, 6] } },
    spear:    { name: 'Spear', icon: 'spear', kind: 'atk', need: 'even', text: 'Deal {v}+2 damage', up: { add: 2, text: 'Deal {v}+4 damage' } },
    bow:      { name: 'Bow', icon: 'bow', kind: 'atk', need: 'odd', text: 'Deal {v}+2 damage', up: { add: 2, text: 'Deal {v}+4 damage' } },
    buckler:  { name: 'Buckler', icon: 'buckler', kind: 'def', need: [4, 6], text: 'Block that much', up: { need: [3, 6] } },
    herbs:    { name: 'Herbs', icon: 'leaf', kind: 'def', need: [1, 3], text: 'Heal {v}+1', up: { per: 2, text: 'Heal {v}+1, twice a turn' } },
    coin:     { name: 'Lucky Coin', icon: 'coin', kind: 'util', need: [1, 3], text: 'Roll a low die again', up: { need: [1, 4] } },
    stone:    { name: 'Whetstone', icon: 'stone', kind: 'util', need: [1, 5], text: 'Add 1 to the die', up: { add: 1, text: 'Add 2 to the die' } },
    net:      { name: 'Net', icon: 'net', kind: 'def', need: [5, 6], once: true, text: 'Foe skips its next move', up: { need: [4, 6] } },
    bomb:     { name: 'Bomb', icon: 'bomb', kind: 'atk', need: [6, 6], once: true, text: 'Deal 12 damage', up: { need: [5, 6] } },
    fang:     { name: 'Fang', icon: 'fang', kind: 'atk', need: [4, 6], text: 'Deal {v}, heal 2', up: { add: 2, text: 'Deal {v}, heal 4' } },
    thorns:   { name: 'Thorn Shield', icon: 'thorns', kind: 'def', need: [1, 2], text: 'Block {v} and deal {v}', up: { need: [1, 3] } },
    // Starting weapons (v1.21.0), never in the reward pool. A need of 3+ numbers is a list.
    dual:     { name: 'Dual Swords', icon: 'dual', kind: 'atk', need: [1, 4], text: 'Hit {v} twice', up: { text: 'Hit {v} twice. A 1\u20133 also blocks 2' } },
    long:     { name: 'Long Sword', icon: 'long', kind: 'atk', need: [3, 6], text: 'Deal {v} damage', up: { need: [1, 3, 4, 5, 6], text: 'Deal {v}. A 1: throw it for 6, dodge all hits' } },
    fire:     { name: 'Fire Sword', icon: 'firesword', kind: 'atk', need: 'even', text: 'Burn half of {v} each turn', up: { need: [1, 6], text: 'Burn half of {v} +1 each turn' } }
  };
  D.CARDS = CARDS;
  D.START_GEAR = ['sword', 'shield', 'cleaver', 'torch'];
  // Reward pool, in this order for every code (APPEND ONLY).
  D.POOL = ['daggers', 'hammer', 'spear', 'bow', 'buckler', 'herbs', 'coin', 'stone', 'net', 'bomb', 'fang', 'thorns'];
  // Rare gear: what an elite drops, already upgraded (+).
  D.RARE = ['daggers', 'hammer', 'bomb', 'fang', 'net', 'thorns'];

  function cardOf(g) {
    var c = CARDS[g.id], u = g.up ? c.up : {};
    return { id: g.id, up: !!g.up, name: c.name + (g.up ? '+' : ''), icon: c.icon, kind: c.kind,
      need: u.need || c.need, per: u.per || c.per || 1, once: !!c.once, add: u.add || 0,
      text: (u.text || c.text) };
  }
  D.card = cardOf;
  D.needText = function (need) {
    if (Array.isArray(need) && need.length > 2) return need[0] === 1 && need[1] === 3 ? '1,3+' : need.join(',');
    if (need === 'odd') return 'odd';
    if (need === 'even') return 'even';
    if (need[0] === 1 && need[1] === 6) return 'any';
    if (need[0] === need[1]) return String(need[0]);
    if (need[1] === 6) return need[0] + '+';
    return need[0] + '\u2013' + need[1];
  };
  D.fits = function (need, v) {
    if (need === 'odd') return v % 2 === 1;
    if (need === 'even') return v % 2 === 0;
    if (Array.isArray(need) && need.length > 2) return need.indexOf(v) >= 0;
    return v >= need[0] && v <= need[1];
  };
  // What a card says now: {v} becomes the die on it, or stays as the letter.
  D.cardText = function (g, v) {
    var c = cardOf(g);
    return c.text.replace(/\{v\}/g, v == null ? 'X' : String(v));
  };

  // ---- artifacts: passive, no gear slot, up to 5. From elites, bosses and keyed chests. ----
  var ARTS = {
    rabbit:   { name: 'Rabbit Foot', text: 'Your first die in each fight is 1 higher.' },
    boots:    { name: 'Thick Boots', text: 'Block 1 at the start of each turn.' },
    spare:    { name: 'Spare Die', text: 'One more re-roll in every fight (works at level 5 too).' },
    wolf:     { name: 'Wolf Tooth', text: 'Heal 1 when your sword deals 6 or more.' },
    goldtooth: { name: 'Gold Tooth', text: '25% more gold from battles.' },
    spyglass: { name: 'Spyglass', text: 'See the foe\u2019s move after next.' },
    edge:     { name: 'Oiled Edge', text: 'Your sword deals 1 more (a Fire Sword burns 1 more).' },
    lantern:  { name: 'Lantern', text: 'Torch takes a die one lower (a 5).' },
    iron:     { name: 'Iron Skin', text: 'Block 3 on the first turn of each fight.' },
    keyring:  { name: 'Key Ring', text: 'Gives 2 keys when you take it.' },
    campkit:  { name: 'Camp Kit', text: 'Sleeping at a camp heals 10 more.' },
    bone:     { name: 'Bone Charm', text: 'Once a run, a hit that would drop you to 0 leaves you at 1.' }
  };
  D.ARTS = ARTS;
  D.ART_IDS = ['rabbit', 'boots', 'spare', 'wolf', 'goldtooth', 'spyglass', 'edge', 'lantern', 'iron', 'keyring', 'campkit', 'bone'];
  function has(s, id) { return !!(s.arts && s.arts.indexOf(id) >= 0); }
  D.has = has;
  // What a card takes now (the Lantern lowers the Torch by one).
  D.needOf = function (s, c) {
    var g = s.gear[c], n = cardOf(g).need;
    if (g.id === 'torch' && has(s, 'lantern')) return [n[0] - 1, 6];
    return n;
  };

  // ---- foes ----
  // Moves: hit n (x times), guard n (block until its next move), rage n (+n to every hit),
  // heal n, hex (you roll one die less next turn). Bosses: last foe of each floor.
  function hit(n, x, name) { return { k: 'hit', n: n, x: x || 1, name: name || 'Hit' }; }
  function guard(n) { return { k: 'guard', n: n, name: 'Guard' }; }
  var FOES = {
    rat:      { name: 'Bog Rat', hp: 14, moves: [hit(4, 1, 'Bite'), hit(3, 1, 'Bite'), hit(5, 1, 'Bite')] },
    slime:    { name: 'Mud Slime', hp: 18, moves: [hit(3, 1, 'Slap'), guard(4), hit(5, 1, 'Slap')] },
    bat:      { name: 'Cave Bat', hp: 11, moves: [hit(2, 2, 'Bite'), hit(4, 1, 'Bite'), hit(2, 2, 'Bite')] },
    goblin:   { name: 'Goblin', hp: 16, moves: [hit(5, 1, 'Stab'), guard(3), hit(4, 1, 'Stab')] },
    toad:     { name: 'Big Toad', hp: 38, boss: true, moves: [hit(6, 1, 'Tongue'), guard(6), hit(3, 2, 'Kick'), hit(9, 1, 'Belly flop')] },
    skeleton: { name: 'Skeleton', hp: 24, moves: [hit(6, 1, 'Slash'), guard(5), hit(7, 1, 'Slash')] },
    spider:   { name: 'Cave Spider', hp: 20, moves: [hit(3, 2, 'Bite'), hit(8, 1, 'Pounce'), guard(3)] },
    ghost:    { name: 'Ghost', hp: 22, moves: [guard(7), hit(7, 1, 'Wail'), guard(5), hit(6, 1, 'Wail')] },
    orc:      { name: 'Orc', hp: 28, moves: [hit(7, 1, 'Smash'), { k: 'rage', n: 2, name: 'Roar' }, hit(6, 1, 'Smash')] },
    golem:    { name: 'Stone Golem', hp: 60, boss: true, moves: [guard(9), hit(11, 1, 'Slam'), hit(5, 2, 'Punch'), hit(7, 1, 'Stomp')] },
    knight:   { name: 'Dark Knight', hp: 38, moves: [hit(9, 1, 'Slash'), guard(8), hit(10, 1, 'Slash')] },
    witch:    { name: 'Witch', hp: 32, moves: [{ k: 'hex', name: 'Hex' }, hit(8, 1, 'Zap'), { k: 'heal', n: 7, name: 'Brew' }, hit(7, 1, 'Zap')] },
    wolf:     { name: 'Grey Wolf', hp: 30, moves: [hit(5, 2, 'Bite'), { k: 'rage', n: 1, name: 'Howl' }, hit(5, 2, 'Bite')] },
    wyrm:     { name: 'Small Wyrm', hp: 40, moves: [hit(11, 1, 'Fire'), guard(6), hit(7, 1, 'Bite')] },
    king:     { name: 'Bone King', hp: 84, boss: true, moves: [hit(7, 2, 'Strike'), guard(10), { k: 'rage', n: 2, name: 'Raise' }, hit(14, 1, 'Crush')] },
    // The practice fight only (never in a run).
    dummy:    { name: 'Straw Dummy', hp: 12, tut: true, moves: [hit(3, 1, 'Swing'), hit(2, 1, 'Swing')] }
  };
  D.FOES = FOES;
  // v1.21.0 (rules 2 only, codes with a weapon letter): some moves also leave you a status.
  // fx[i] goes with moves[i]; the move lists and their lengths are unchanged, so maps are too.
  // weak: your hits deal 1 less; clumsy: your cards block 1 less; freeze: one card frozen
  // next turn. The number is your turns it lasts.
  D.FX = {
    rat:      [null, null, { weak: 2 }],
    slime:    [{ clumsy: 2 }, null, null],
    bat:      [null, { weak: 2 }, null],
    goblin:   [null, null, { weak: 2 }],
    toad:     [{ freeze: 1 }, null, { weak: 2 }, null],
    skeleton: [{ clumsy: 2 }, null, { weak: 2 }],
    spider:   [{ weak: 2 }, null, null],
    orc:      [null, { weak: 2 }, null],
    ghost:    [null, { freeze: 1 }, null, null],
    golem:    [null, null, { weak: 2 }, { clumsy: 2 }],
    knight:   [{ weak: 2 }, null, null],
    witch:    [null, null, null, { freeze: 1 }],
    wolf:     [null, { weak: 2 }, null],
    wyrm:     [null, null, { clumsy: 2 }],
    king:     [{ weak: 2 }, null, null, { freeze: 1 }]
  };
  D.STATUS = {
    weak:   { name: 'Weak', text: 'Your hits deal 1 less each.' },
    clumsy: { name: 'Clumsy', text: 'Your cards block 1 less.' },
    freeze: { name: 'Frozen', text: 'One card is frozen this turn.' }
  };
  D.FLOOR_FOES = [['rat', 'slime', 'bat', 'goblin'], ['skeleton', 'spider', 'ghost', 'orc'], ['knight', 'witch', 'wolf', 'wyrm']];
  D.BOSSES = ['toad', 'golem', 'king'];

  // ---- floor map ----
  // The same shape on every floor (start, 2, 3, 2, boss); the rooms in it come from the seed.
  D.NODES = [[150, 300], [80, 235], [220, 235], [55, 165], [150, 165], [245, 165], [95, 95], [205, 95], [150, 30]];
  D.ROWS = [[0], [1, 2], [3, 4, 5], [6, 7], [8]];
  D.EDGES = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5], [3, 6], [4, 6], [4, 7], [5, 7], [6, 8], [7, 8]];
  D.BOSS_NODE = 8;
  D.next = function (node) {
    return D.EDGES.filter(function (e) { return e[0] === node; }).map(function (e) { return e[1]; });
  };

  // { types: [9], foes: [9] (foe id or null), starts: foe offsets [9], keys: [9] (a foe carries a key) }
  // Types: fight, elite (one a floor, in row 2 or 3), chest (needs a key), rest, boss.
  D.floorMap = function (seed, floor, level) {
    var r = stream(mix(seed, 1, floor)), types = [], foes = [], starts = [], keys = [];
    function pickType(row) {
      var x = r();
      if (row === 1) return x < 0.6 ? 'fight' : 'chest';
      return x < 0.5 ? 'fight' : x < 0.75 ? 'chest' : 'rest';
    }
    types[0] = 'fight';
    for (var row = 1; row <= 3; row++) {
      var ids = D.ROWS[row];
      for (var tries = 0; tries < 50; tries++) {
        var t = ids.map(function () { return pickType(row); });
        var fights = t.filter(function (x) { return x === 'fight'; }).length;
        var rests = t.filter(function (x) { return x === 'rest'; }).length;
        if (fights < 1) continue;
        if (row === 2 && rests > 1) continue;
        if (row === 3 && rests < 1) continue;
        break;
      }
      if (tries === 50) t = ids.map(function (_, i) { return i === 0 ? 'fight' : row === 3 ? 'rest' : 'chest'; });
      ids.forEach(function (id, i) { types[id] = t[i]; });
    }
    types[8] = 'boss';
    // One elite a floor: a fight or chest in row 2 or 3 turns into it (never a rest).
    var can = [3, 4, 5, 6, 7].filter(function (n) { return types[n] !== 'rest'; });
    types[can[Math.floor(r() * can.length)]] = 'elite';
    // Level 4+: one more elite (rules level, so Zen is as Normal).
    if ((level || 0) >= 4 && level !== D.ZEN) {
      can = [1, 2, 3, 4, 5, 6, 7].filter(function (n) { return types[n] === 'fight' || types[n] === 'chest'; });
      if (can.length) types[can[Math.floor(r() * can.length)]] = 'elite';
    }
    // Foes: the floor's four in a seeded order, round and round; the start room gets the
    // first, the weakest pair (index 0-1 of the order are drawn from the easier half).
    var pool = D.FLOOR_FOES[floor - 1].slice();
    for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
    var k = 0;
    for (var n = 0; n < 9; n++) {
      if (types[n] === 'fight' || types[n] === 'elite') foes[n] = pool[k++ % pool.length];
      else if (types[n] === 'boss') foes[n] = D.BOSSES[floor - 1];
      else foes[n] = null;
      starts[n] = foes[n] ? Math.floor(r() * FOES[foes[n]].moves.length) : 0;
    }
    // Keys: an elite always carries one, a fight 2 times in 5, a boss never.
    for (n = 0; n < 9; n++) keys[n] = types[n] === 'elite' || (types[n] === 'fight' && r() < 0.4);
    return { types: types, foes: foes, starts: starts, keys: keys };
  };

  // ---- a run ----
  // A foe's health on this floor (an elite has more).
  D.foeHp = function (floor, id, elite, level) {
    var lv = level === D.ZEN ? 0 : (level || 0);
    var h = Math.round(FOES[id].hp * (FOES[id].tut ? 1 : D.HP_MUL[floor - 1] * (lv >= 1 ? 1.2 : 1)));
    return elite ? Math.ceil(h * D.ELITE_HP) : h;
  };
  D.newRun = function (code, now) {
    var c = D.parseCode(code);
    if (!c) return null;
    return {
      v: D.SAVE_V, code: c.code, seed: c.seed, daily: c.daily, level: c.level, weapon: c.weapon, rules: c.rules,
      floor: 1, at: -1, path: [[]], phase: 'map',
      hp: D.START_HP, maxHp: D.START_HP, dice: (c.level !== D.ZEN && c.level >= 3) ? D.START_DICE - 1 : D.START_DICE,
      arts: [], boneUsed: false,
      gear: D.START_GEAR.map(function (id, i) { return { id: i === 0 ? c.weapon : id, up: false }; }),
      gold: 0, keys: 0, rerolls: D.LEVELS[c.level].rr, restarts: 0,
      rooms: 0, foes: 0, fights: 0, elites: 0, bosses: 0, other: 0, fast: 0, turns: 0, cleared: [[]],
      fight: null, offer: null, over: null, elapsed: 0, started: now || 0
    };
  };
  D.mapOf = function (s) { return D.floorMap(s.seed, s.floor, s.level); };

  // ---- the boss door (v1.19.2) ----
  // The boss lets you in only after this many battles won on the floor (fights and
  // elites; the start fight counts). Rooms that would leave too few battles before the
  // boss are shut, and a locked chest is shut while another way is open. The map itself
  // is unchanged (codes make the same rooms); only which next room you may take.
  D.GATE = [2, 3, 3];
  function isBattle(t) { return t === 'fight' || t === 'elite'; }
  // Most battles on a way up from room n (n counted, the boss not).
  function mostFrom(m, n) {
    if (n === D.BOSS_NODE) return 0;
    var best = 0;
    D.next(n).forEach(function (x) { best = Math.max(best, mostFrom(m, x)); });
    return (isBattle(m.types[n]) ? 1 : 0) + best;
  }
  D.mostFrom = mostFrom;
  // Battles the boss wants on this floor (never more than the map can give).
  D.gateNeed = function (s, m) { m = m || D.mapOf(s); return Math.min(D.GATE[s.floor - 1], mostFrom(m, 0)); };
  D.wonHere = function (s, m) {
    m = m || D.mapOf(s);
    return (s.cleared[s.floor - 1] || []).filter(function (n) { return n >= 0 && isBattle(m.types[n]); }).length;
  };
  // Battles still to win before the boss lets you in.
  D.gateLeft = function (s, m) { m = m || D.mapOf(s); return Math.max(0, D.gateNeed(s, m) - D.wonHere(s, m)); };
  // '' or why next room n is shut now.
  function shutWhy(s, m, n) {
    var left = D.gateLeft(s, m);
    if (n === D.BOSS_NODE) return left ? 'The boss wants ' + left + ' more ' + (left === 1 ? 'fight' : 'fights') + ' won first.' : '';
    if (D.wonHere(s, m) + mostFrom(m, n) < D.gateNeed(s, m)) return 'Too few fights that way. The boss wants ' + left + ' more.';
    return '';
  }
  // Rooms you may walk into now.
  D.choices = function (s) {
    if (s.phase !== 'map') return [];
    var nx = s.at < 0 ? [0] : D.next(s.at), m = D.mapOf(s);
    var ok = nx.filter(function (n) { return !shutWhy(s, m, n); });
    if (!ok.length) return nx;   // a run saved before v1.19.2 on a short way up: let it on
    var open = ok.filter(function (n) { return m.types[n] !== 'chest' || s.keys > 0; });
    return open.length ? open : ok;
  };
  // '' or why a next room (one a path leads to) is shut.
  D.shut = function (s, n) {
    if (s.phase !== 'map' || D.choices(s).indexOf(n) >= 0) return '';
    var m = D.mapOf(s);
    if ((s.at < 0 ? [0] : D.next(s.at)).indexOf(n) < 0) return '';
    return shutWhy(s, m, n) || (m.types[n] === 'chest' && s.keys <= 0 ? 'A locked chest. You need a key.' : '');
  };

  D.enter = function (s, node) {
    if (D.choices(s).indexOf(node) < 0) return false;
    var m = D.mapOf(s), t = m.types[node];
    s.at = node;
    s.path[s.floor - 1].push(node);
    if (t === 'fight' || t === 'boss' || t === 'elite') startFight(s, m.foes[node], m.starts[node], t === 'elite', m.keys[node]);
    else if (t === 'rest') { s.phase = 'rest'; s.offer = restOffer(s); }
    else {
      // A chest needs a key: with one, the key is used and you pick; without, it stays shut.
      s.phase = 'chest';
      s.locked = s.keys <= 0;
      if (s.locked) s.offer = [];
      else { s.keys--; s.offer = offer(s, 'chest'); }
    }
    return true;
  };

  function startFight(s, foeId, start, elite, key) {
    var hp = D.foeHp(s.floor, foeId, elite, s.level);
    s.phase = 'fight';
    s.fight = { foe: foeId, hp: hp, max: hp, block: 0, burn: 0, rage: 0, stun: false, hex: 0, elite: !!elite, key: !!key,
      add: (FOES[foeId].tut ? 0 : D.HIT_ADD[s.floor - 1]) + (elite ? D.ELITE_HIT + (L(s) >= 4 ? D.L4_ELITE_HIT : 0) : 0),
      step: start || 0, turn: 0, dice: [], uses: {}, spent: {}, pBlock: 0, turnHp: hp, rr: 0, fixed: null,
      rrLeft: s.rerolls + (has(s, 'spare') ? 1 : 0), rrN: 0,
      fx: (s.rules || 1) >= 2, weak: 0, clumsy: 0, freeze: 0, frozen: -1, dodge: false, thrown: {} };
    startTurn(s);
    if (!s.fight.fixed) s.snapFight = s.snapTurn;
  }
  D.startFight = startFight;

  function rollFor(s, turn, i, k) {
    var f = s.fight;
    if (f.fixed) { var row = f.fixed[(turn - 1) % f.fixed.length]; return row[i % row.length]; }
    return D.roll(s.seed, s.floor, s.at, turn, i, k);
  }
  function startTurn(s) {
    var f = s.fight;
    f.turn++;
    s.turns++;
    f.pBlock = 0;
    f.uses = {};
    f.rr = 0;
    f.turnHp = f.hp;
    var n = Math.max(1, s.dice - f.hex);
    f.hex = 0;
    f.dice = [];
    for (var i = 0; i < n; i++) f.dice.push({ v: rollFor(s, f.turn, i, 0), on: -1 });
    if (f.turn === 1 && has(s, 'rabbit')) f.dice[0].v = Math.min(6, f.dice[0].v + 1);
    if (has(s, 'boots')) f.pBlock += 1;
    if (f.turn === 1 && has(s, 'iron')) f.pBlock += 3;
    // v1.21.0: a dodge lasts the turn it was made; Freeze picks one usable card (seeded).
    f.dodge = false;
    f.frozen = -1;
    if (f.freeze > 0) {
      f.freeze--;
      var can = [];
      s.gear.forEach(function (g, c) { if (!(f.thrown && f.thrown[c]) && !(cardOf(g).once && f.spent[c])) can.push(c); });
      if (can.length) f.frozen = can[mix(s.seed, 9, s.floor, s.at, f.turn) % can.length];
    }
    if (!f.fixed) s.snapTurn = snap(s);
  }

  // ---- restart turn / restart battle (v1.21.0) ----
  // A snapshot of the whole run (as JSON) when your turn began and when the fight began.
  // Saved with the run, so a restart works after a reload. Rolls are seeded, so the same
  // dice come back. Only in a fight while you are alive; each restart is counted (s.restarts)
  // and shown on the run-over screen, the share text and On this code. Time keeps running.
  var KEEP = ['snapTurn', 'snapFight', 'restarts', 'elapsed', 'started', 'paused', 'recorded'];
  function snap(s) {
    var o = {};
    for (var k in s) if (KEEP.indexOf(k) < 0) o[k] = s[k];
    return JSON.stringify(o);
  }
  function restoreSnap(s, json) {
    var o = JSON.parse(json);
    for (var k in s) if (KEEP.indexOf(k) < 0 && !(k in o)) delete s[k];
    for (k in o) s[k] = o[k];
    s.restarts = (s.restarts || 0) + 1;
  }
  // '' or why it cannot restart now. what: 'turn' or 'fight'.
  D.cantRestart = function (s, what) {
    if (!s || s.phase !== 'fight' || !s.fight || s.fight.fixed) return 'Only in a fight.';
    if (s.hp <= 0) return 'You are out of health.';
    var j = what === 'turn' ? s.snapTurn : s.snapFight;
    if (!j) return 'Nothing to go back to.';
    if (j === snap(s)) return what === 'turn' ? 'Nothing done this turn yet.' : 'The fight just started.';
    return '';
  };
  D.restartTurn = function (s) {
    if (D.cantRestart(s, 'turn')) return false;
    restoreSnap(s, s.snapTurn);
    return true;
  };
  D.restartFight = function (s) {
    if (D.cantRestart(s, 'fight')) return false;
    restoreSnap(s, s.snapFight);
    s.snapTurn = s.snapFight;
    return true;
  };

  D.intent = function (f) {
    var mv = FOES[f.foe].moves[f.step % FOES[f.foe].moves.length];
    var o = { k: mv.k, name: mv.name, n: mv.n || 0, x: mv.x || 1, stun: f.stun };
    if (mv.k === 'hit') o.n += f.rage + (f.add || 0);
    var fx = f.fx && D.FX[f.foe] && D.FX[f.foe][f.step % FOES[f.foe].moves.length];
    if (fx) o.fx = fx;
    return o;
  };
  D.intentText = function (f) {
    var i = D.intent(f), t;
    if (i.k === 'hit') t = i.name + ' ' + i.n + (i.x > 1 ? ' \u00d7 ' + i.x : '');
    else if (i.k === 'guard') t = 'Guard ' + i.n;
    else if (i.k === 'rage') t = i.name + ': hits +' + i.n;
    else if (i.k === 'heal') t = i.name + ': heal ' + i.n;
    else t = i.name + ': you roll 1 die less';
    if (i.fx) for (var k in i.fx) t += ' + ' + D.STATUS[k].name + (k === 'freeze' ? '' : ' ' + i.fx[k]);
    return i.stun ? 'Stuck in the net (no ' + t + ')' : t;
  };
  // The move after next (Spyglass), as it reads now.
  D.intentAfterText = function (f) {
    var g = JSON.parse(JSON.stringify(f));
    g.step++; g.stun = false;
    return D.intentText(g);
  };
  // Damage the foe's next move would do to you after your block (0 for non-hits).
  D.incoming = function (f) {
    var i = D.intent(f);
    return i.k === 'hit' && !i.stun && !f.dodge ? i.n * i.x : 0;
  };

  // Can die d go on card c now? Returns '' or the reason it cannot.
  D.why = function (s, d, c) {
    var f = s.fight, die = f && f.dice[d], g = s.gear[c];
    if (!die || !g) return 'No such die or card.';
    if (die.on >= 0) return 'That die is used.';
    var cd = cardOf(g);
    if (cd.once && f.spent[c]) return cd.name + ' works once a fight.';
    if (f.thrown && f.thrown[c]) return cd.name + ' is thrown. It is gone for this fight.';
    if (f.frozen === c) return cd.name + ' is frozen this turn.';
    if ((f.uses[c] || 0) >= cd.per) return cd.name + (cd.per > 1 ? ' is used twice' : ' is used') + ' this turn.';
    var need = D.needOf(s, c);
    if (!D.fits(need, die.v)) return cd.name + ' takes ' + (need === 'odd' || need === 'even' ? 'an ' + need + ' die' : D.needText(need) === 'any' ? 'any die' : 'a ' + D.needText(need)) + '.';
    return '';
  };

  // Re-roll: roll the picked unused dice again, keep the rest. Uses one re-roll of the fight.
  // The new face is tied to (seed, floor, room, turn, die index, re-roll number).
  D.canReroll = function (s) {
    var f = s.fight;
    return !!f && s.phase === 'fight' && f.rrLeft > 0 && f.dice.some(function (x) { return x.on < 0; });
  };
  D.reroll = function (s, list) {
    var f = s.fight;
    if (!D.canReroll(s) || !list || !list.length) return null;
    list = list.slice().sort(function (a, b) { return a - b; }).filter(function (d, i, a) { return a.indexOf(d) === i; });
    for (var i = 0; i < list.length; i++) if (!f.dice[list[i]] || f.dice[list[i]].on >= 0) return null;
    f.rrLeft--;
    f.rrN++;
    var out = list.map(function (d, j) {
      var v = f.fixed ? f.fixedRe[j % f.fixedRe.length] : D.roll(s.seed, s.floor, s.at, f.turn, d, 100 + f.rrN);
      var was = f.dice[d].v;
      f.dice[d].v = v;
      return { d: d, from: was, v: v };
    });
    return out;
  };

  function dmgFoe(f, n) {
    var b = Math.min(f.block, n);
    f.block -= b;
    f.hp = Math.max(0, f.hp - (n - b));
    return n - b;
  }
  function heal(s, n) { var h = Math.min(n, s.maxHp - s.hp); s.hp += h; return h; }
  // One hit from your card: Weak takes 1 off each hit. Returns the damage past the foe's guard.
  function hitFoe(f, n) { return dmgFoe(f, Math.max(0, n - (f.weak > 0 ? 1 : 0))); }
  // Block from a card: Clumsy takes 1 off each use. Returns the block added.
  function addBlock(f, n) { n = Math.max(0, n - (f.clumsy > 0 ? 1 : 0)); f.pBlock += n; return n; }

  // Put die d on card c. Returns { ok, msg, ev: [{ k, n }] } and may end the fight.
  // A kill from any card ends the fight here (winFight sets s.fight = null), so an event
  // carries all the page needs (block: total) and the page must not read s.fight after it.
  D.place = function (s, d, c) {
    var why = D.why(s, d, c);
    if (why) return { ok: false, msg: why };
    var f = s.fight, die = f.dice[d], v = die.v, cd = cardOf(s.gear[c]), ev = [], id = cd.id;
    die.on = c;
    f.uses[c] = (f.uses[c] || 0) + 1;
    if (cd.once) f.spent[c] = true;
    var edge = has(s, 'edge') ? 1 : 0;
    if (id === 'sword') {
      var sw = v + cd.add + edge;
      ev.push({ k: 'dmg', n: hitFoe(f, sw) });
      if (sw >= 6 && has(s, 'wolf')) ev.push({ k: 'heal', n: heal(s, 1) });
    }
    else if (id === 'dual') {
      // Two hits for the die (Oiled Edge adds 1 to the first); Weak takes 1 off each.
      var d1 = hitFoe(f, v + edge), d2 = hitFoe(f, v);
      ev.push({ k: 'dmg', n: d1 + d2, hits: 2 });
      if (2 * v + edge >= 6 && has(s, 'wolf')) ev.push({ k: 'heal', n: heal(s, 1) });
      if (cd.up && v <= 3) ev.push({ k: 'block', n: addBlock(f, 2), total: f.pBlock });
    }
    else if (id === 'long') {
      if (v === 1) {
        // Long Sword+: thrown like a javelin. 6 damage, no hit lands this turn, gone for the fight.
        f.thrown = f.thrown || {};
        f.thrown[c] = true;
        f.dodge = true;
        ev.push({ k: 'dmg', n: hitFoe(f, 6 + edge) });
        ev.push({ k: 'throw' });
      } else {
        var ls = v + edge;
        ev.push({ k: 'dmg', n: hitFoe(f, ls) });
        if (ls >= 6 && has(s, 'wolf')) ev.push({ k: 'heal', n: heal(s, 1) });
      }
    }
    else if (id === 'fire') {
      // Burn stacks, but the Fire Sword never lifts it past D.FIRE_MAX (balance; the Torch's 2 can go on top).
      var bn = Math.max(0, Math.min(Math.floor(v / 2) + (cd.up ? 1 : 0) + edge, D.FIRE_MAX + (f.torchB || 0) - f.burn));
      f.burn += bn; ev.push({ k: 'burn', n: bn, total: f.burn });
    }
    else if (id === 'shield' || id === 'buckler') { var bk = addBlock(f, v); ev.push({ k: 'block', n: bk, total: f.pBlock }); }
    else if (id === 'cleaver') {
      var a = Math.floor(v / 2), b = v - a;
      f.dice.push({ v: a, on: -1, from: d }, { v: b, on: -1, from: d });
      ev.push({ k: 'split', a: a, b: b });
    } else if (id === 'torch') { f.burn += 2; f.torchB = (f.torchB || 0) + 2; ev.push({ k: 'burn', n: 2, total: f.burn }); }
    else if (id === 'daggers') ev.push({ k: 'dmg', n: hitFoe(f, v * 2) });
    else if (id === 'hammer') ev.push({ k: 'dmg', n: hitFoe(f, v + 3) });
    else if (id === 'spear' || id === 'bow') ev.push({ k: 'dmg', n: hitFoe(f, v + 2 + cd.add) });
    else if (id === 'herbs') ev.push({ k: 'heal', n: heal(s, v + 1) });
    else if (id === 'coin') {
      f.rr++;
      f.dice.push({ v: f.fixed ? ((v % 6) + 1) : D.roll(s.seed, s.floor, s.at, f.turn, 50 + f.rr, f.rr), on: -1, from: d });
      ev.push({ k: 'reroll', n: f.dice[f.dice.length - 1].v });
    } else if (id === 'stone') {
      f.dice.push({ v: Math.min(6, v + 1 + cd.add), on: -1, from: d });
      ev.push({ k: 'grow', n: f.dice[f.dice.length - 1].v });
    } else if (id === 'net') { f.stun = true; ev.push({ k: 'stun' }); }
    else if (id === 'bomb') ev.push({ k: 'dmg', n: hitFoe(f, 12) });
    else if (id === 'fang') { ev.push({ k: 'dmg', n: hitFoe(f, v) }); ev.push({ k: 'heal', n: heal(s, 2 + cd.add) }); }
    else if (id === 'thorns') { var tb = addBlock(f, v); ev.push({ k: 'block', n: tb, total: f.pBlock }); ev.push({ k: 'dmg', n: hitFoe(f, v) }); }
    if (f.hp <= 0) winFight(s, ev);
    return { ok: true, ev: ev };
  };

  // What die d on card c would do now, in short words ('4 \u00d72, Weak \u22121 each = 6'), or ''.
  D.preview = function (s, d, c) {
    if (D.why(s, d, c)) return '';
    var t = JSON.parse(JSON.stringify(s)), f = t.fight, v = f.dice[d].v, id = t.gear[c].id, weak = f.weak > 0, clumsy = f.clumsy > 0;
    f.block = 0;   // the raw numbers, before the foe's guard
    var r = D.place(t, d, c), dmg = 0, blk = 0, burn = 0, thrown = false;
    r.ev.forEach(function (e) { if (e.k === 'dmg') dmg += e.n; else if (e.k === 'block') blk += e.n; else if (e.k === 'burn') burn += e.n; else if (e.k === 'throw') thrown = true; });
    var out = [];
    if (id === 'dual') out.push(v + ' \u00d72' + (weak ? ', Weak \u22121 each' : '') + ' = ' + dmg);
    else if (thrown) out.push('Throw: ' + dmg + ', dodge all hits');
    else if (dmg) out.push('Deal ' + dmg + (weak ? ' (Weak \u22121)' : ''));
    if (blk || (clumsy && r.ev.some(function (e) { return e.k === 'block'; }))) out.push('block ' + blk + (clumsy ? ' (Clumsy \u22121)' : ''));
    if (burn) out.push('burn +' + burn);
    return out.join(', ');
  };

  // A battle won: points (fight 100, elite 250, boss 300; +20 in 3 turns or fewer), gold,
  // maybe a key, and max health +2.
  function winFight(s, ev) {
    var f = s.fight, boss = !!FOES[f.foe].boss, kind = boss ? 'boss' : f.elite ? 'elite' : 'fight';
    // Level 5: a boss gets up once more at half health and angrier.
    if (boss && !f.fixed && L(s) >= 5 && !f.phase2) {
      f.phase2 = true;
      f.hp = Math.ceil(f.max * D.PHASE2.hp);
      f.turnHp = f.hp;
      f.burn = 0;
      f.rage += D.PHASE2.rage;
      ev.push({ k: 'phase2', n: f.hp });
      return;
    }
    s.foes++;
    s.rooms++;
    s[kind === 'fight' ? 'fights' : kind === 'elite' ? 'elites' : 'bosses']++;
    s.cleared[s.floor - 1].push(s.at);
    var fast = f.turn <= 3;
    if (fast) s.fast++;
    ev.push({ k: 'won', boss: boss, elite: f.elite });
    var gold = f.fixed ? 0 : Math.ceil(D.GOLD[kind] * (has(s, 'goldtooth') ? 1.25 : 1)), key = !f.fixed && f.key;
    s.gold += gold;
    if (key) s.keys++;
    if (!f.fixed) { s.maxHp += D.WIN_HP; heal(s, D.WIN_HP); }
    s.won = { foe: f.foe, kind: kind, turns: f.turn, points: D.POINTS[kind] + (fast ? D.POINTS.fast : 0), gold: gold, key: key, hp: f.fixed ? 0 : D.WIN_HP };
    if (f.fixed) { s.phase = 'tutdone'; return; }
    s.snapTurn = s.snapFight = null;
    if (boss && s.floor === D.FLOORS) { s.fight = null; endRun(s, true); return; }
    s.phase = 'reward';
    s.offer = offer(s, kind);
    s.fight = null;
  }
  D.POINTS = { fight: 100, elite: 250, boss: 300, room: 20, fast: 20, hp: 10 };

  // End your turn: burn, then the foe's move, then your next roll. Returns events.
  D.endTurn = function (s) {
    var f = s.fight, ev = [];
    if (!f || s.phase !== 'fight') return ev;
    if (f.burn) {
      var b = Math.min(f.burn, f.hp);
      f.hp -= b;
      ev.push({ k: 'burned', n: b });
      if (f.hp <= 0) { winFight(s, ev); if (s.phase !== 'fight') return ev; }
    }
    var mv = D.intent(f);
    f.block = 0;
    // Weak and Clumsy count your turns: the turn that just ended is one of them.
    if (f.weak > 0) f.weak--;
    if (f.clumsy > 0) f.clumsy--;
    if (f.stun) { f.stun = false; ev.push({ k: 'stunned' }); }
    else if (mv.k === 'hit' && f.dodge) ev.push({ k: 'dodged', name: mv.name });
    else if (mv.k === 'hit') {
      var total = 0, blocked = 0;
      for (var i = 0; i < mv.x; i++) {
        var bl = Math.min(f.pBlock, mv.n);
        f.pBlock -= bl;
        blocked += bl;
        total += mv.n - bl;
      }
      s.hp = Math.max(0, s.hp - total);
      ev.push({ k: 'hurt', n: total, blocked: blocked, name: mv.name });
    } else if (mv.k === 'guard') { f.block = mv.n; ev.push({ k: 'guard', n: mv.n }); }
    else if (mv.k === 'rage') { f.rage += mv.n; ev.push({ k: 'rage', n: mv.n }); }
    else if (mv.k === 'heal') { var h = Math.min(mv.n, f.max - f.hp); f.hp += h; ev.push({ k: 'fheal', n: h }); }
    else if (mv.k === 'hex') { f.hex = 1; ev.push({ k: 'hex' }); }
    // v1.21.0 rules 2: the move's status (not when the foe was stuck in the net).
    if (mv.fx && !mv.stun) for (var sk in mv.fx) { f[sk] = Math.max(f[sk] || 0, mv.fx[sk]); ev.push({ k: 'status', s: sk, n: mv.fx[sk] }); }
    f.step++;
    if (s.hp <= 0 && !f.fixed && has(s, 'bone') && !s.boneUsed) { s.boneUsed = true; s.hp = 1; ev.push({ k: 'saved' }); }
    if (s.hp <= 0 && s.level === D.ZEN) { s.hp = 1; ev.push({ k: 'zen' }); }
    if (s.hp <= 0) {
      ev.push({ k: 'dead' });
      if (f.fixed) { s.hp = 1; } else { s.cleared[s.floor - 1].push(-1 - s.at); s.snapTurn = s.snapFight = null; endRun(s, false); return ev; }
    }
    startTurn(s);
    return ev;
  };

  function endRun(s, won) {
    s.phase = 'over';
    s.over = { won: won, floor: s.floor, score: D.score(s).total };
  }

  // ---- rewards ----
  // Offers come from the seed and the room, never from what you carry: a gear you already
  // have shows as its upgrade (or, when upgraded, as +5 health), so everyone on a code sees
  // the same three picks in the same room.
  function offer(s, kind) {
    var r = stream(mix(s.seed, 3, s.floor, s.at)), pool = (kind === 'elite' ? D.RARE : D.POOL).slice(), out = [];
    var apool = D.ART_IDS.slice();
    function gear() { var i = Math.floor(r() * pool.length); return pool.splice(i, 1)[0]; }
    function art() { var i = Math.floor(r() * apool.length); return { t: 'art', id: apool.splice(i, 1)[0] }; }
    if (kind === 'boss') out = [art(), { t: 'die' }, { t: 'heart' }];
    else if (kind === 'elite') out = [{ t: 'gear', id: gear(), up: true }, art(), { t: 'reroll' }];
    else if (kind === 'chest') out = [{ t: 'gear', id: gear() }, art(), { t: r() < 0.5 ? 'heart' : 'meal' }];
    else { var x = r(); out = [{ t: 'gear', id: gear() }, { t: 'gear', id: gear() }, { t: x < 0.35 ? 'heart' : x < 0.65 ? 'meal' : 'reroll' }]; }
    return out.map(function (o) {
      if (o.t === 'reroll') return s.rerolls >= D.MAX_REROLLS || L(s) >= 5 ? { t: 'heart' } : o;
      if (o.t === 'art') return has(s, o.id) || s.arts.length >= D.MAX_ARTS ? { t: 'heart' } : o;
      if (o.t !== 'gear') return o;
      var have = indexOfGear(s, o.id);
      if (have < 0) return o;
      return s.gear[have].up ? { t: 'heart' } : { t: 'up', id: o.id };
    });
  }
  // Camp: sleep (heal) OR upgrade one card for gold. Not both.
  function restOffer(s) {
    var out = [{ t: 'rest', n: restHeal(s) }];
    // Two of your cards that are not upgraded yet, picked by the seed in card order.
    var r = stream(mix(s.seed, 4, s.floor, s.at)), can = [];
    s.gear.forEach(function (g) { if (!g.up) can.push(g.id); });
    while (can.length && out.length < 3) out.push({ t: 'up', id: can.splice(Math.floor(r() * can.length), 1)[0], cost: D.UP_COST });
    // v1.19.2: no upgrade you can pay for? Train is the other real choice (after the
    // seeded picks, so the upgrades a code shows stay the same).
    if (s.gold < D.UP_COST || out.length < 2) out.push({ t: 'train', n: D.TRAIN_HP });
    return out;
  }
  D.TRAIN_HP = 3;
  function restHeal(s) { return Math.ceil(s.maxHp * (L(s) >= 2 ? 0.2 : 0.4)) + (has(s, 'campkit') ? 10 : 0); }
  // '' or why offer i cannot be taken (an upgrade you cannot pay for).
  D.cantTake = function (s, i) {
    var o = s.offer && s.offer[i];
    if (o && o.cost && s.gold < o.cost) return 'Needs ' + o.cost + ' gold. You have ' + s.gold + '. Win battles for gold.';
    return '';
  };
  function indexOfGear(s, id) {
    for (var i = 0; i < s.gear.length; i++) if (s.gear[i].id === id) return i;
    return -1;
  }
  D.offerText = function (o) {
    if (o.t === 'gear') { var g = { id: o.id, up: !!o.up }; return { kind: o.up ? 'Rare gear' : 'New gear', name: cardOf(g).name, text: D.needText(cardOf(g).need) + ': ' + D.cardText(g) + '.', icon: CARDS[o.id].icon }; }
    if (o.t === 'up') {
      var c = CARDS[o.id], a = cardOf({ id: o.id }), b = cardOf({ id: o.id, up: true }), t;
      if (JSON.stringify(a.need) !== JSON.stringify(b.need)) t = 'Takes ' + D.needText(b.need) + ' now, not just ' + D.needText(a.need) + '.';
      else t = D.cardText({ id: o.id, up: true }) + '.';
      return { kind: o.cost ? 'Upgrade \u00b7 ' + o.cost + ' gold' : 'Upgrade', name: c.name + '+', text: t, icon: c.icon };
    }
    if (o.t === 'art') return { kind: 'Artifact', name: ARTS[o.id].name, text: ARTS[o.id].text + ' No gear slot.', icon: 'art-' + o.id };
    if (o.t === 'reroll') return { kind: 'Dice', name: '+1 re-roll', text: 'One more re-roll in every fight.', icon: 'reroll' };
    if (o.t === 'heart') return { kind: 'Body', name: '+5 health', text: 'Max health up by 5, and heal 5.', icon: 'heart' };
    if (o.t === 'meal') return { kind: 'Body', name: 'Hot meal', text: 'Heal 10.', icon: 'heart' };
    if (o.t === 'die') return { kind: 'Body', name: 'One more die', text: 'Roll one more die each turn.', icon: 'dice' };
    if (o.t === 'rest') return { kind: 'Rest', name: 'Sleep', text: 'Heal ' + o.n + '. No upgrade.', icon: 'fire' };
    if (o.t === 'train') return { kind: 'Train', name: 'Train', text: 'Max health up by ' + o.n + ', and heal ' + o.n + '. Free.', icon: 'heart' };
    return { kind: '', name: '?', text: '', icon: 'dice' };
  };
  // Needs a card dropped first? (a 7th card)
  D.needsDrop = function (s, i) {
    var o = s.offer && s.offer[i];
    return !!o && o.t === 'gear' && s.gear.length >= D.MAX_GEAR;
  };
  // Take offer i (drop = gear index to give up when full; skip i = -1). Leaves the room.
  D.take = function (s, i, drop) {
    if (['reward', 'chest', 'rest'].indexOf(s.phase) < 0) return false;
    var o = i >= 0 ? s.offer[i] : null;
    if (i >= 0 && !o) return false;
    if (o) {
      if (D.cantTake(s, i)) return false;
      if (o.t === 'gear') {
        if (s.gear.length >= D.MAX_GEAR) {
          if (!(drop >= 0 && drop < s.gear.length)) return false;
          s.gear.splice(drop, 1);
        }
        s.gear.push({ id: o.id, up: !!o.up });
      } else if (o.t === 'up') { var k = indexOfGear(s, o.id); if (k >= 0) s.gear[k].up = true; if (o.cost) s.gold -= o.cost; }
      else if (o.t === 'reroll') s.rerolls = Math.min(D.MAX_REROLLS, s.rerolls + 1);
      else if (o.t === 'art') { if (s.arts.length >= D.MAX_ARTS) return false; s.arts.push(o.id); if (o.id === 'keyring') s.keys += 2; }
      else if (o.t === 'heart') { s.maxHp += 5; heal(s, 5); }
      else if (o.t === 'meal') heal(s, 10);
      else if (o.t === 'die') s.dice = Math.min(D.MAX_DICE, s.dice + 1);
      else if (o.t === 'rest') heal(s, o.n);
      else if (o.t === 'train') { s.maxHp += o.n; heal(s, o.n); }
    }
    if (s.phase !== 'reward') { s.rooms++; s.other++; s.cleared[s.floor - 1].push(s.at); }
    s.offer = null;
    s.won = null;
    s.locked = false;
    if (s.at === D.BOSS_NODE) nextFloor(s);
    else s.phase = 'map';
    return true;
  };
  // A new floor: heal a third of what you lost (D.FLOOR_HEAL).
  function nextFloor(s) {
    s.floor++;
    s.at = -1;
    s.path.push([]);
    s.cleared.push([]);
    heal(s, Math.ceil((s.maxHp - s.hp) * D.FLOOR_HEAL));
    s.phase = 'map';
  }

  // ---- score ----
  D.score = function (s) {
    var won = s.phase === 'over' ? !!(s.over ? s.over.won : false) : false;
    if (s.over) won = s.over.won;
    var P = D.POINTS, rows = [
      { k: 'fights', label: 'Fights won', n: s.fights, each: P.fight },
      { k: 'elites', label: 'Elites beaten', n: s.elites, each: P.elite },
      { k: 'bosses', label: 'Bosses beaten', n: s.bosses, each: P.boss },
      { k: 'other', label: 'Chests and camps', n: s.other, each: P.room },
      { k: 'fast', label: 'Fast fights (3 turns or less)', n: s.fast, each: P.fast },
      { k: 'hp', label: 'Health left', n: won ? s.hp : 0, each: P.hp }
    ];
    var sub = 0, lv = D.LEVELS[s.level || 0];
    rows.forEach(function (r) { r.pts = r.n * r.each; sub += r.pts; });
    // The danger level multiplies the points (Zen: no score).
    return { rows: rows, sub: sub, mult: lv.mult, level: lv, total: Math.round(sub * lv.mult) };
  };

  // ---- share text and pasted results (js/run.js) ----
  D.mmss = Run.mmss;
  D.num = Run.num;
  D.dayLabel = Run.dayLabel;
  D.shareText = function (s) {
    var o = s.over || { won: false, floor: s.floor, score: D.score(s).total };
    var rooms = s.cleared.map(function (fl) {
      return fl.map(function (n) { return n < 0 ? '\u2715' : '\u25a0'; }).join('');
    }).filter(Boolean).join(' ');
    var lv = D.LEVELS[s.level || 0], wp = s.weapon && s.weapon !== 'sword' ? D.weapon(s.weapon) : null;
    return Run.shareText({ title: 'Pip Climb' + (s.level ? ' \u00b7 ' + lv.name : '') + (wp ? ' \u00b7 ' + wp.name : ''), code: s.code, daily: s.daily, won: o.won, reached: o.floor, unit: 'floor',
      score: o.score, timeMs: s.elapsed, lines: ['Rooms ' + rooms].concat(s.restarts ? ['Restarts ' + s.restarts] : []) });
  };
  // { code, won, floor, score, time } or null.
  // The code may carry a level (R3-48213); Run.parseResult reads the plain form.
  D.parseResult = function (text) {
    text = String(text || '');
    var m = /Code\s+(R[0-5Z]?[SDLF]?-\d{5,6})\b/i.exec(text), c = m && D.parseCode(m[1]);
    if (!c) return null;
    var r = Run.parseResult(text.replace(m[0], 'Code R-' + c.code.split('-')[1]), 'R');
    if (!r) return null;
    r.code = c.code;
    r.floor = r.won ? D.FLOORS : r.reached;
    var rs = /\bRestarts\s+(\d+)/i.exec(text);
    if (rs) r.restarts = +rs[1];
    return r;
  };

  // ---- the guided first fight (not part of any run; fixed dice) ----
  D.TUTORIAL_DICE = [[5, 3, 6, 2], [1, 5, 1, 3]];
  D.TUTORIAL_REROLL = [4, 6];
  D.tutorial = function () {
    var s = D.newRun('R-00000');
    s.tut = true;
    s.code = '';
    s.at = 0;
    s.fight = null;
    s.phase = 'fight';
    s.fight = { foe: 'dummy', hp: 12, max: 12, block: 0, burn: 0, rage: 0, stun: false, hex: 0,
      step: 0, turn: 0, dice: [], uses: {}, spent: {}, pBlock: 0, turnHp: 12, rr: 0, fixed: D.TUTORIAL_DICE,
      fixedRe: D.TUTORIAL_REROLL, rrLeft: 1, rrN: 0, add: 0 };
    startTurn(s);
    s.turns = 0;
    return s;
  };

  // ---- save / restore ----
  D.restore = function (o) {
    if (!o || o.v !== D.SAVE_V || !D.parseCode(o.code) || !Array.isArray(o.gear)) return null;
    if (['map', 'fight', 'reward', 'chest', 'rest', 'over'].indexOf(o.phase) < 0) return null;
    if (o.phase === 'fight' && (!o.fight || !FOES[o.fight.foe])) return null;
    if (typeof o.gold !== 'number' || typeof o.keys !== 'number' || typeof o.rerolls !== 'number' || !Array.isArray(o.arts)) return null;
    if (!D.LEVELS[o.level] || D.levelOf(o.code) !== o.level) return null;
    for (var a = 0; a < o.arts.length; a++) if (!ARTS[o.arts[a]]) return null;
    for (var i = 0; i < o.gear.length; i++) if (!CARDS[o.gear[i].id]) return null;
    var c = D.parseCode(o.code);
    if (!o.weapon) o.weapon = c.weapon;
    if (!o.rules) o.rules = c.rules;
    return o;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.Dice = D;
})(typeof window !== 'undefined' ? window : globalThis);
