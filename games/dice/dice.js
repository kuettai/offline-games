// Dice Dungeon: rules, run codes, maps, foes, gear, rewards, score, share text.
// Pure logic (no DOM), loaded by the page and by tests/logic-dice.test.js.
//
// Everything random comes from the run seed through mix(): the map, foes and reward
// offers of a floor, and every die roll. A roll is tied to (seed, floor, room, turn,
// die index), never to how many rolls came before it, so two people on the same code
// see the same dice in the same room and turn whatever they did elsewhere.
// NEVER change what an existing code produces: mix(), the tables below (append only)
// and the order of draws are part of every shared code.
(function (root) {
  'use strict';

  var D = {};
  D.FLOORS = 3;
  D.START_HP = 24;
  D.START_DICE = 4;
  D.MAX_DICE = 6;
  D.MAX_GEAR = 6;
  D.SAVE_V = 1;

  // Seeded numbers and run codes: js/run.js (shared with the other run-code games).
  var Run = root.Run || (typeof require === 'function' ? require('../../js/run.js') : null);
  var mix = Run.mix, stream = Run.stream;
  D.mix = mix;
  // One die: k > 0 is the k-th "roll again" of that turn (Lucky Coin).
  D.roll = function (seed, floor, node, turn, i, k) {
    return 1 + Math.floor(mix(seed, 7, floor, node, turn, i, k || 0) / 4294967296 * 6);
  };

  // ---- codes: R-12345 (random), R-yymmdd (daily) ----
  D.LETTER = 'R';
  D.parseCode = function (s) { return Run.parseCode('R', s); };
  D.dailyCode = function (date) { return Run.dailyCode('R', date); };
  D.randomCode = function (rand) { return Run.randomCode('R', rand); };
  D.codeDate = function (code) { return D.parseCode(code) ? Run.codeDate(code) : null; };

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
    coin:     { name: 'Lucky Coin', icon: 'coin', kind: 'util', need: [1, 6], text: 'Roll that die again', up: { per: 2, text: 'Roll again, twice a turn' } },
    stone:    { name: 'Whetstone', icon: 'stone', kind: 'util', need: [1, 5], text: 'Add 1 to the die', up: { add: 1, text: 'Add 2 to the die' } },
    net:      { name: 'Net', icon: 'net', kind: 'def', need: [5, 6], once: true, text: 'Foe skips its next move', up: { need: [4, 6] } },
    bomb:     { name: 'Bomb', icon: 'bomb', kind: 'atk', need: [6, 6], once: true, text: 'Deal 12 damage', up: { need: [5, 6] } },
    fang:     { name: 'Fang', icon: 'fang', kind: 'atk', need: [4, 6], text: 'Deal {v}, heal 2', up: { add: 2, text: 'Deal {v}, heal 4' } },
    thorns:   { name: 'Thorn Shield', icon: 'thorns', kind: 'def', need: [1, 2], text: 'Block {v} and deal {v}', up: { need: [1, 3] } }
  };
  D.CARDS = CARDS;
  D.START_GEAR = ['sword', 'shield', 'cleaver', 'torch'];
  // Reward pool, in this order for every code (APPEND ONLY).
  D.POOL = ['daggers', 'hammer', 'spear', 'bow', 'buckler', 'herbs', 'coin', 'stone', 'net', 'bomb', 'fang', 'thorns'];

  function cardOf(g) {
    var c = CARDS[g.id], u = g.up ? c.up : {};
    return { id: g.id, up: !!g.up, name: c.name + (g.up ? '+' : ''), icon: c.icon, kind: c.kind,
      need: u.need || c.need, per: u.per || c.per || 1, once: !!c.once, add: u.add || 0,
      text: (u.text || c.text) };
  }
  D.card = cardOf;
  D.needText = function (need) {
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
    return v >= need[0] && v <= need[1];
  };
  // What a card says now: {v} becomes the die on it, or stays as the letter.
  D.cardText = function (g, v) {
    var c = cardOf(g);
    return c.text.replace(/\{v\}/g, v == null ? 'X' : String(v));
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

  // { types: [9], foes: [9] (foe id or null), start: foe offsets [9] }
  D.floorMap = function (seed, floor) {
    var r = stream(mix(seed, 1, floor)), types = [], foes = [], starts = [];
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
    // Foes: the floor's four in a seeded order, round and round; the start room gets the
    // first, the weakest pair (index 0-1 of the order are drawn from the easier half).
    var pool = D.FLOOR_FOES[floor - 1].slice();
    for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
    var k = 0;
    for (var n = 0; n < 9; n++) {
      if (types[n] === 'fight') foes[n] = pool[k++ % pool.length];
      else if (types[n] === 'boss') foes[n] = D.BOSSES[floor - 1];
      else foes[n] = null;
      starts[n] = foes[n] ? Math.floor(r() * FOES[foes[n]].moves.length) : 0;
    }
    return { types: types, foes: foes, starts: starts };
  };

  // ---- a run ----
  D.newRun = function (code, now) {
    var c = D.parseCode(code);
    if (!c) return null;
    return {
      v: D.SAVE_V, code: c.code, seed: c.seed, daily: c.daily,
      floor: 1, at: -1, path: [[]], phase: 'map',
      hp: D.START_HP, maxHp: D.START_HP, dice: D.START_DICE,
      gear: D.START_GEAR.map(function (id) { return { id: id, up: false }; }),
      rooms: 0, foes: 0, fast: 0, turns: 0, cleared: [[]],
      fight: null, offer: null, over: null, elapsed: 0, started: now || 0
    };
  };
  D.mapOf = function (s) { return D.floorMap(s.seed, s.floor); };
  // Rooms you may walk into now.
  D.choices = function (s) {
    if (s.phase !== 'map') return [];
    return s.at < 0 ? [0] : D.next(s.at);
  };

  D.enter = function (s, node) {
    if (D.choices(s).indexOf(node) < 0) return false;
    var m = D.mapOf(s), t = m.types[node];
    s.at = node;
    s.path[s.floor - 1].push(node);
    if (t === 'fight' || t === 'boss') startFight(s, m.foes[node], m.starts[node]);
    else if (t === 'rest') { s.phase = 'rest'; s.offer = restOffer(s); }
    else { s.phase = 'chest'; s.offer = offer(s, 'chest'); }
    return true;
  };

  function startFight(s, foeId, start) {
    var f = FOES[foeId];
    s.phase = 'fight';
    s.fight = { foe: foeId, hp: f.hp, max: f.hp, block: 0, burn: 0, rage: 0, stun: false, hex: 0,
      step: start || 0, turn: 0, dice: [], uses: {}, spent: {}, pBlock: 0, turnHp: f.hp, rr: 0, fixed: null };
    startTurn(s);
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
  }

  D.intent = function (f) {
    var mv = FOES[f.foe].moves[f.step % FOES[f.foe].moves.length];
    var o = { k: mv.k, name: mv.name, n: mv.n || 0, x: mv.x || 1, stun: f.stun };
    if (mv.k === 'hit') o.n += f.rage;
    return o;
  };
  D.intentText = function (f) {
    var i = D.intent(f), t;
    if (i.k === 'hit') t = i.name + ' ' + i.n + (i.x > 1 ? ' \u00d7 ' + i.x : '');
    else if (i.k === 'guard') t = 'Guard ' + i.n;
    else if (i.k === 'rage') t = i.name + ': hits +' + i.n;
    else if (i.k === 'heal') t = i.name + ': heal ' + i.n;
    else t = i.name + ': you roll 1 die less';
    return i.stun ? 'Stuck in the net (no ' + t + ')' : t;
  };
  // Damage the foe's next move would do to you after your block (0 for non-hits).
  D.incoming = function (f) {
    var i = D.intent(f);
    return i.k === 'hit' && !i.stun ? i.n * i.x : 0;
  };

  // Can die d go on card c now? Returns '' or the reason it cannot.
  D.why = function (s, d, c) {
    var f = s.fight, die = f && f.dice[d], g = s.gear[c];
    if (!die || !g) return 'No such die or card.';
    if (die.on >= 0) return 'That die is used.';
    var cd = cardOf(g);
    if (cd.once && f.spent[c]) return cd.name + ' works once a fight.';
    if ((f.uses[c] || 0) >= cd.per) return cd.name + (cd.per > 1 ? ' is used twice' : ' is used') + ' this turn.';
    if (!D.fits(cd.need, die.v)) return cd.name + ' takes ' + (cd.need === 'odd' || cd.need === 'even' ? 'an ' + cd.need + ' die' : D.needText(cd.need) === 'any' ? 'any die' : 'a ' + D.needText(cd.need)) + '.';
    return '';
  };

  function dmgFoe(f, n) {
    var b = Math.min(f.block, n);
    f.block -= b;
    f.hp = Math.max(0, f.hp - (n - b));
    return n - b;
  }
  function heal(s, n) { var h = Math.min(n, s.maxHp - s.hp); s.hp += h; return h; }

  // Put die d on card c. Returns { ok, msg, ev: [{ k, n }] } and may end the fight.
  D.place = function (s, d, c) {
    var why = D.why(s, d, c);
    if (why) return { ok: false, msg: why };
    var f = s.fight, die = f.dice[d], v = die.v, cd = cardOf(s.gear[c]), ev = [], id = cd.id;
    die.on = c;
    f.uses[c] = (f.uses[c] || 0) + 1;
    if (cd.once) f.spent[c] = true;
    if (id === 'sword') ev.push({ k: 'dmg', n: dmgFoe(f, v + cd.add) });
    else if (id === 'shield' || id === 'buckler') { f.pBlock += v; ev.push({ k: 'block', n: v }); }
    else if (id === 'cleaver') {
      var a = Math.floor(v / 2), b = v - a;
      f.dice.push({ v: a, on: -1, from: d }, { v: b, on: -1, from: d });
      ev.push({ k: 'split', a: a, b: b });
    } else if (id === 'torch') { f.burn += 2; ev.push({ k: 'burn', n: 2 }); }
    else if (id === 'daggers') ev.push({ k: 'dmg', n: dmgFoe(f, v * 2) });
    else if (id === 'hammer') ev.push({ k: 'dmg', n: dmgFoe(f, v + 3) });
    else if (id === 'spear' || id === 'bow') ev.push({ k: 'dmg', n: dmgFoe(f, v + 2 + cd.add) });
    else if (id === 'herbs') ev.push({ k: 'heal', n: heal(s, v + 1) });
    else if (id === 'coin') {
      f.rr++;
      f.dice.push({ v: f.fixed ? ((v % 6) + 1) : D.roll(s.seed, s.floor, s.at, f.turn, 50 + f.rr, f.rr), on: -1, from: d });
      ev.push({ k: 'reroll', n: f.dice[f.dice.length - 1].v });
    } else if (id === 'stone') {
      f.dice.push({ v: Math.min(6, v + 1 + cd.add), on: -1, from: d });
      ev.push({ k: 'grow', n: f.dice[f.dice.length - 1].v });
    } else if (id === 'net') { f.stun = true; ev.push({ k: 'stun' }); }
    else if (id === 'bomb') ev.push({ k: 'dmg', n: dmgFoe(f, 12) });
    else if (id === 'fang') { ev.push({ k: 'dmg', n: dmgFoe(f, v) }); ev.push({ k: 'heal', n: heal(s, 2 + cd.add) }); }
    else if (id === 'thorns') { f.pBlock += v; ev.push({ k: 'block', n: v }); ev.push({ k: 'dmg', n: dmgFoe(f, v) }); }
    if (f.hp <= 0) winFight(s, ev);
    return { ok: true, ev: ev };
  };

  // Points of one fight won: room 50 + foe 60, and 20 more when it took 3 turns or fewer.
  function winFight(s, ev) {
    var f = s.fight, boss = !!FOES[f.foe].boss;
    s.foes++;
    s.rooms++;
    s.cleared[s.floor - 1].push(s.at);
    if (f.turn <= 3) s.fast++;
    ev.push({ k: 'won', boss: boss });
    s.won = { foe: f.foe, turns: f.turn, points: 110 + (f.turn <= 3 ? 20 : 0) };
    if (f.fixed) { s.phase = 'tutdone'; return; }
    if (boss && s.floor === D.FLOORS) { s.fight = null; endRun(s, true); return; }
    s.phase = 'reward';
    s.offer = offer(s, boss ? 'boss' : 'fight');
    s.fight = null;
  }

  // End your turn: burn, then the foe's move, then your next roll. Returns events.
  D.endTurn = function (s) {
    var f = s.fight, ev = [];
    if (!f || s.phase !== 'fight') return ev;
    if (f.burn) {
      var b = Math.min(f.burn, f.hp);
      f.hp -= b;
      ev.push({ k: 'burned', n: b });
      if (f.hp <= 0) { winFight(s, ev); return ev; }
    }
    var mv = D.intent(f);
    f.block = 0;
    if (f.stun) { f.stun = false; ev.push({ k: 'stunned' }); }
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
    f.step++;
    if (s.hp <= 0) {
      ev.push({ k: 'dead' });
      if (f.fixed) { s.hp = 1; } else { s.cleared[s.floor - 1].push(-1 - s.at); endRun(s, false); return ev; }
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
    var r = stream(mix(s.seed, 3, s.floor, s.at)), pool = D.POOL.slice(), out = [];
    function gear() { var i = Math.floor(r() * pool.length); return pool.splice(i, 1)[0]; }
    if (kind === 'boss') out = [{ t: 'gear', id: gear() }, { t: 'die' }, { t: 'heart' }];
    else {
      out = [{ t: 'gear', id: gear() }, { t: 'gear', id: gear() }, { t: r() < 0.5 ? 'heart' : 'meal' }];
    }
    return out.map(function (o) {
      if (o.t !== 'gear') return o;
      var have = indexOfGear(s, o.id);
      if (have < 0) return o;
      return s.gear[have].up ? { t: 'heart' } : { t: 'up', id: o.id };
    });
  }
  function restOffer(s) {
    var out = [{ t: 'rest', n: restHeal(s) }];
    // Two of your cards that are not upgraded yet, picked by the seed in card order.
    var r = stream(mix(s.seed, 4, s.floor, s.at)), can = [];
    s.gear.forEach(function (g) { if (!g.up) can.push(g.id); });
    while (can.length && out.length < 3) out.push({ t: 'up', id: can.splice(Math.floor(r() * can.length), 1)[0] });
    return out;
  }
  function restHeal(s) { return Math.ceil(s.maxHp * 0.4); }
  function indexOfGear(s, id) {
    for (var i = 0; i < s.gear.length; i++) if (s.gear[i].id === id) return i;
    return -1;
  }
  D.offerText = function (o) {
    if (o.t === 'gear') { var g = { id: o.id }; return { kind: 'New gear', name: CARDS[o.id].name, text: D.needText(cardOf(g).need) + ': ' + D.cardText(g) + '.', icon: CARDS[o.id].icon }; }
    if (o.t === 'up') {
      var c = CARDS[o.id], a = cardOf({ id: o.id }), b = cardOf({ id: o.id, up: true }), t;
      if (JSON.stringify(a.need) !== JSON.stringify(b.need)) t = 'Takes ' + D.needText(b.need) + ' now, not just ' + D.needText(a.need) + '.';
      else t = D.cardText({ id: o.id, up: true }) + '.';
      return { kind: 'Upgrade', name: c.name + '+', text: t, icon: c.icon };
    }
    if (o.t === 'heart') return { kind: 'Body', name: '+5 health', text: 'Max health up by 5, and heal 5.', icon: 'heart' };
    if (o.t === 'meal') return { kind: 'Body', name: 'Hot meal', text: 'Heal 10.', icon: 'heart' };
    if (o.t === 'die') return { kind: 'Body', name: 'One more die', text: 'Roll one more die each turn.', icon: 'dice' };
    if (o.t === 'rest') return { kind: 'Rest', name: 'Sleep', text: 'Heal ' + o.n + '.', icon: 'fire' };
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
    if (o) {
      if (o.t === 'gear') {
        if (s.gear.length >= D.MAX_GEAR) {
          if (!(drop >= 0 && drop < s.gear.length)) return false;
          s.gear.splice(drop, 1);
        }
        s.gear.push({ id: o.id, up: false });
      } else if (o.t === 'up') { var k = indexOfGear(s, o.id); if (k >= 0) s.gear[k].up = true; }
      else if (o.t === 'heart') { s.maxHp += 5; heal(s, 5); }
      else if (o.t === 'meal') heal(s, 10);
      else if (o.t === 'die') s.dice = Math.min(D.MAX_DICE, s.dice + 1);
      else if (o.t === 'rest') heal(s, o.n);
    }
    if (s.phase !== 'reward') { s.rooms++; s.cleared[s.floor - 1].push(s.at); }
    s.offer = null;
    s.won = null;
    if (s.at === D.BOSS_NODE) nextFloor(s);
    else s.phase = 'map';
    return true;
  };
  // A new floor: heal a third of what you lost.
  function nextFloor(s) {
    s.floor++;
    s.at = -1;
    s.path.push([]);
    s.cleared.push([]);
    heal(s, Math.ceil((s.maxHp - s.hp) / 3));
    s.phase = 'map';
  }

  // ---- score ----
  D.score = function (s) {
    var won = s.phase === 'over' ? !!(s.over ? s.over.won : false) : false;
    if (s.over) won = s.over.won;
    var rows = [
      { k: 'rooms', label: 'Rooms cleared', n: s.rooms, each: 50 },
      { k: 'foes', label: 'Foes beaten', n: s.foes, each: 60 },
      { k: 'hp', label: 'Health left', n: won ? s.hp : 0, each: 20 },
      { k: 'fast', label: 'Fast fights (3 turns or less)', n: s.fast, each: 20 }
    ];
    var total = 0;
    rows.forEach(function (r) { r.pts = r.n * r.each; total += r.pts; });
    return { rows: rows, total: total };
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
    return Run.shareText({ title: 'Dice Dungeon', code: s.code, daily: s.daily, won: o.won, reached: o.floor, unit: 'floor',
      score: o.score, timeMs: s.elapsed, lines: ['Rooms ' + rooms] });
  };
  // { code, won, floor, score, time } or null.
  D.parseResult = function (text) {
    var r = Run.parseResult(text, 'R');
    if (r) r.floor = r.won ? D.FLOORS : r.reached;
    return r;
  };

  // ---- the guided first fight (not part of any run; fixed dice) ----
  D.TUTORIAL_DICE = [[5, 3, 6, 2], [4, 5, 1, 3]];
  D.tutorial = function () {
    var s = D.newRun('R-00000');
    s.tut = true;
    s.code = '';
    s.at = 0;
    s.fight = null;
    s.phase = 'fight';
    s.fight = { foe: 'dummy', hp: 12, max: 12, block: 0, burn: 0, rage: 0, stun: false, hex: 0,
      step: 0, turn: 0, dice: [], uses: {}, spent: {}, pBlock: 0, turnHp: 12, rr: 0, fixed: D.TUTORIAL_DICE };
    startTurn(s);
    s.turns = 0;
    return s;
  };

  // ---- save / restore ----
  D.restore = function (o) {
    if (!o || o.v !== D.SAVE_V || !D.parseCode(o.code) || !Array.isArray(o.gear)) return null;
    if (['map', 'fight', 'reward', 'chest', 'rest', 'over'].indexOf(o.phase) < 0) return null;
    if (o.phase === 'fight' && (!o.fight || !FOES[o.fight.foe])) return null;
    for (var i = 0; i < o.gear.length; i++) if (!CARDS[o.gear[i].id]) return null;
    return o;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.Dice = D;
})(typeof window !== 'undefined' ? window : globalThis);
