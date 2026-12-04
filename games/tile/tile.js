// Tile Crawler rules (v1.18.0). No DOM: the page (tile-ui.js) and the node tests share it.
// A run is 8 floors on a hex board of radius 4 (61 tiles, axial q,r, pointy top). Each turn you
// act once (step, Leap, Throw, Bash), then every foe acts. Floors, foes and gifts come from the
// run code (P-<5 digits>, Daily P-<yymmdd>); foes choose by fixed rules, so the same code and the
// same taps give the same run.
(function (root) {
  'use strict';
  var R = 4, FLOORS = 8;
  var DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  var CELLS = [], IDX = {};
  for (var r0 = -R; r0 <= R; r0++) for (var q0 = -R; q0 <= R; q0++) {
    if (Math.abs(q0 + r0) > R) continue;
    IDX[q0 + ',' + r0] = CELLS.length;
    CELLS.push([q0, r0]);
  }
  var N = CELLS.length; // 61
  function at(q, r) { var i = IDX[q + ',' + r]; return i === undefined ? -1 : i; }
  // NB[i][d] = the tile one step in direction d, or -1 off the board.
  var NB = CELLS.map(function (c) { return DIRS.map(function (d) { return at(c[0] + d[0], c[1] + d[1]); }); });
  function dist(a, b) {
    var x = CELLS[a], y = CELLS[b], dq = x[0] - y[0], dr = x[1] - y[1];
    return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
  }
  // Direction from a to b when they share a straight line, else -1.
  function lineDir(a, b) {
    if (a === b) return -1;
    var x = CELLS[a], y = CELLS[b], dq = y[0] - x[0], dr = y[1] - x[1], n = dist(a, b);
    for (var d = 0; d < 6; d++) if (DIRS[d][0] * n === dq && DIRS[d][1] * n === dr) return d;
    return -1;
  }

  var KINDS = {
    foot: { name: 'Footman', hp: 1, what: 'hits the 6 tiles around it' },
    arch: { name: 'Archer', hp: 1, what: 'shoots along a straight line, 2 to 6 tiles' },
    bomb: { name: 'Bomber', hp: 1, what: 'throws a bomb; it blows up 7 tiles two turns later' },
    boss: { name: 'Warden', hp: 3, what: 'hits the 6 tiles around it, takes 3 blows and calls Footmen' }
  };
  var LEAP_CD = 4, BASH_CD = 3, THROW_RANGE = 4, BOMB_FUSE = 2, BOMBER_CD = 2, CALL_EVERY = 5;
  var GIFTS = {
    heart: { name: 'Extra heart', kind: 'Body', text: 'Max hearts +1. Heal 1.' },
    longleap: { name: 'Long Leap', kind: 'Skill', text: 'Leap 3 tiles, not 2.' },
    quickleap: { name: 'Quick Leap', kind: 'Skill', text: 'Leap is ready 1 turn sooner.' },
    homing: { name: 'Homing Spear', kind: 'Skill', text: 'A thrown spear comes back next turn.' },
    farthrow: { name: 'Far Throw', kind: 'Skill', text: 'Throw the spear 2 tiles farther.' },
    quickbash: { name: 'Quick Bash', kind: 'Skill', text: 'Bash is ready 1 turn sooner.' },
    shockleap: { name: 'Shock Leap', kind: 'Skill', text: 'Foes next to where you land skip a turn.' }
  };
  var GIFT_IDS = Object.keys(GIFTS);
  var MAX_HP = 6;

  // ---- run codes and seeded numbers ----
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }
  // 'P-30517', 'p30517', ' P-261204 ' -> canonical code, or null.
  function parseCode(s) {
    var m = /^\s*P\s*-?\s*(\d{5}|\d{6})\s*$/i.exec(String(s || ''));
    return m ? 'P-' + m[1] : null;
  }
  function isDaily(code) { return /^P-\d{6}$/.test(code); }
  function dailyCode(d) {
    d = d || new Date();
    return 'P-' + pad(d.getFullYear() % 100, 2) + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2);
  }
  function randomCode(rand) { return 'P-' + pad(Math.floor((rand || Math.random)() * 100000), 5); }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // ---- floors ----
  // Foe mixes per floor; deeper floors pick one of two mixes from the code.
  var MIXES = {
    1: [['foot', 'foot']],
    2: [['foot', 'foot', 'foot'], ['foot', 'foot', 'arch']],
    3: [['foot', 'foot', 'foot', 'arch'], ['foot', 'foot', 'arch', 'bomb']],
    4: [['foot', 'foot', 'foot', 'arch', 'bomb'], ['foot', 'foot', 'foot', 'arch', 'arch']],
    5: [['foot', 'foot', 'foot', 'foot', 'arch', 'arch', 'bomb'], ['foot', 'foot', 'foot', 'foot', 'foot', 'arch', 'bomb']],
    6: [['foot', 'foot', 'foot', 'foot', 'arch', 'arch', 'bomb', 'bomb'], ['foot', 'foot', 'foot', 'foot', 'foot', 'arch', 'arch', 'bomb']],
    7: [['foot', 'foot', 'foot', 'foot', 'foot', 'arch', 'arch', 'arch', 'bomb'], ['foot', 'foot', 'foot', 'foot', 'arch', 'arch', 'bomb', 'bomb', 'bomb']],
    8: [['boss', 'foot', 'foot', 'foot', 'arch', 'arch', 'bomb']]
  };
  function walkDist(from, pits, rocks) {
    var block = {}, d = new Array(N).fill(-1), qu = [from];
    pits.concat(rocks).forEach(function (i) { block[i] = 1; });
    d[from] = 0;
    for (var h = 0; h < qu.length; h++) {
      var c = qu[h];
      for (var k = 0; k < 6; k++) {
        var n = NB[c][k];
        if (n >= 0 && d[n] < 0 && !block[n]) { d[n] = d[c] + 1; qu.push(n); }
      }
    }
    return d;
  }
  function makeFloor(code, floor) {
    var rand = rng(hash(code + '/f' + floor));
    var pick = function (arr) { return arr[Math.floor(rand() * arr.length)]; };
    var mixes = MIXES[floor], mix = mixes[Math.floor(rand() * mixes.length)];
    for (var attempt = 1; attempt <= 400; attempt++) {
      var used = {}, take = function (i) { used[i] = 1; return i; };
      var bottom = [], top = [];
      for (var i = 0; i < N; i++) { if (CELLS[i][1] >= 3) bottom.push(i); if (CELLS[i][1] <= -3) top.push(i); }
      var start = take(pick(bottom));
      var stairs = -1;
      if (floor < FLOORS) {
        var far = top.filter(function (t) { return dist(t, start) >= 6; });
        stairs = take(pick(far));
      }
      var pits = [], rocks = [], np = 2 + Math.floor(floor / 2) + Math.floor(rand() * 3), nr = 3 + Math.floor(rand() * 3);
      var free = function () { var c; do { c = Math.floor(rand() * N); } while (used[c]); return take(c); };
      for (var p = 0; p < np; p++) pits.push(free());
      for (var k = 0; k < nr; k++) rocks.push(free());
      var wd = walkDist(start, pits, rocks);
      if (stairs >= 0 && wd[stairs] < 0) continue;
      var foes = [], ok = true;
      for (var f = 0; f < mix.length && ok; f++) {
        var kind = mix[f], spot = -1;
        for (var t = 0; t < 40; t++) {
          var c = Math.floor(rand() * N);
          if (used[c] || wd[c] < 0) continue;
          if (kind === 'boss' ? CELLS[c][1] > -1 : dist(c, start) < 4) continue;
          if (kind !== 'boss' && dist(c, start) < 4) continue;
          spot = c; break;
        }
        if (spot < 0) { ok = false; break; }
        take(spot);
        foes.push({ id: f + 1, k: kind, at: spot, hp: KINDS[kind].hp, stun: 0, cd: kind === 'bomb' ? 1 : 0 });
      }
      if (!ok) continue;
      var fl = { floor: floor, start: start, stairs: stairs, pits: pits, rocks: rocks, foes: foes, attempt: attempt };
      if (unfair(fl)) continue;
      return fl;
    }
    throw new Error('no fair floor for ' + code + ' ' + floor);
  }
  // Why a floor would be unfair, or null: the stairs (or the Warden) out of reach, a foe that can
  // hit the start tile, or fewer than 3 safe first steps.
  function unfair(fl) {
    var st = { me: fl.start, pits: fl.pits, rocks: fl.rocks, stairs: fl.stairs, foes: fl.foes, bombs: [] };
    var wd = walkDist(fl.start, fl.pits, fl.rocks);
    if (fl.stairs >= 0 && wd[fl.stairs] < 0) return 'stairs out of reach';
    for (var i = 0; i < fl.foes.length; i++) {
      if (wd[fl.foes[i].at] < 0 && fl.foes[i].k === 'boss') return 'Warden out of reach';
      if (canHit(st, fl.foes[i], fl.start)) return 'a foe hits the start';
    }
    var dz = danger(st), safe = 0;
    NB[fl.start].forEach(function (n) { if (n >= 0 && walkable(st, n) && !dz[n]) safe++; });
    return safe >= 3 ? null : 'fewer than 3 safe first steps';
  }

  // ---- board queries ----
  function has(list, i) { return list.indexOf(i) >= 0; }
  function foeAt(st, i) {
    for (var k = 0; k < st.foes.length; k++) if (st.foes[k].at === i && st.foes[k].hp > 0) return st.foes[k];
    return null;
  }
  function bombAt(st, i) {
    for (var k = 0; k < st.bombs.length; k++) if (st.bombs[k].at === i) return st.bombs[k];
    return null;
  }
  function walkable(st, i) { return i >= 0 && !has(st.pits, i) && !has(st.rocks, i) && !foeAt(st, i) && !bombAt(st, i); }
  function awake(f) { return f.hp > 0 && !f.stun && !f.sleep; }
  // Can foe f hit a player standing on tile t (positions as they are now)?
  function canHit(st, f, t) {
    if (f.k === 'foot' || f.k === 'boss') return dist(f.at, t) === 1;
    if (f.k === 'arch') {
      var d = lineDir(f.at, t), n = dist(f.at, t);
      if (d < 0 || n < 2 || n > 6) return false;
      for (var c = NB[f.at][d], s = 1; s < n; s++, c = NB[c][d]) {
        if (has(st.rocks, c)) return false;
      }
      return true;
    }
    return false;
  }
  // danger[t] = true when ending your turn on t gets you hit (foes as they stand now; a foe your
  // move kills still marks its tiles, and the preview says so).
  function danger(st) {
    var out = new Array(N).fill(false);
    for (var t = 0; t < N; t++) {
      if (has(st.pits, t) || has(st.rocks, t)) continue;
      for (var k = 0; k < st.foes.length && !out[t]; k++) if (awake(st.foes[k]) && st.foes[k].at !== t && canHit(st, st.foes[k], t)) out[t] = true;
      for (var b = 0; b < st.bombs.length && !out[t]; b++) if (st.bombs[b].fuse === 1 && dist(st.bombs[b].at, t) <= 1) out[t] = true;
    }
    return out;
  }
  // Tiles a bomb with fuse 1 will blow up (for the drawing).
  function blast(st) {
    var out = {};
    st.bombs.forEach(function (b) { if (b.fuse === 1) { out[b.at] = 1; NB[b.at].forEach(function (n) { if (n >= 0) out[n] = 1; }); } });
    return out;
  }

  // ---- a new run ----
  function newRun(code, opts) {
    code = parseCode(code);
    if (!code) throw new Error('bad code');
    var st = {
      v: 1, code: code, daily: isDaily(code), floor: 1, hp: 4, max: 4, me: 0, spear: -1,
      cd: { leap: 0, bash: 0 }, gifts: [], pits: [], rocks: [], stairs: -1, foes: [], bombs: [],
      phase: 'play', turn: 0, steps: 0, kills: 0, cleared: 0, noHit: 0, quick: 0,
      fSteps: 0, fHit: false, fKills: 0, pts: [], offer: null, why: '', won: false, calls: 0,
      started: (opts && opts.now) || Date.now()
    };
    enterFloor(st, makeFloor(code, 1));
    return st;
  }
  function enterFloor(st, fl) {
    st.floor = fl.floor; st.me = fl.start; st.stairs = fl.stairs;
    st.pits = fl.pits.slice(); st.rocks = fl.rocks.slice(); st.foes = clone(fl.foes); st.bombs = [];
    st.spear = -1; st.cd = { leap: 0, bash: 0 }; st.fSteps = 0; st.fHit = false; st.fKills = 0;
    st.phase = 'play'; st.offer = null; st.nextId = st.foes.length + 1; st.calls = 0;
  }

  function has2(st, g) { return st.gifts.indexOf(g) >= 0; }
  function leapRange(st) { return has2(st, 'longleap') ? 3 : 2; }
  function leapCd(st) { return LEAP_CD - (has2(st, 'quickleap') ? 1 : 0); }
  function bashCd(st) { return BASH_CD - (has2(st, 'quickbash') ? 1 : 0); }
  function throwRange(st) { return THROW_RANGE + (has2(st, 'farthrow') ? 2 : 0); }

  // ---- what you can do ----
  // Actions: { t: 'move', to }, { t: 'leap', to }, { t: 'throw', d }, { t: 'bash', d }, { t: 'wait' }.
  function moves(st) {
    var out = [];
    NB[st.me].forEach(function (n) { if (walkable(st, n)) out.push({ t: 'move', to: n }); });
    return out;
  }
  function leaps(st) {
    if (st.cd.leap > 0) return [];
    var out = [], rg = leapRange(st);
    for (var i = 0; i < N; i++) { var d = dist(st.me, i); if (d >= 2 && d <= rg && walkable(st, i)) out.push({ t: 'leap', to: i }); }
    return out;
  }
  // The tiles a throw passes, and where the spear stops.
  function throwPath(st, d) {
    var path = [], c = st.me, rg = throwRange(st), hit = null;
    for (var s = 0; s < rg; s++) {
      var n = NB[c][d];
      if (n < 0 || has(st.rocks, n)) break;
      path.push(n);
      c = n;
      var f = foeAt(st, n);
      if (f) { hit = f; break; }
    }
    return { path: path, hit: hit, land: path.length ? path[path.length - 1] : -1 };
  }
  function throws(st) {
    if (st.spear !== -1) return [];
    var out = [];
    for (var d = 0; d < 6; d++) if (throwPath(st, d).path.length) out.push({ t: 'throw', d: d });
    return out;
  }
  function bashes(st) {
    if (st.cd.bash > 0) return [];
    var out = [];
    for (var d = 0; d < 6; d++) { var n = NB[st.me][d]; if (n >= 0 && (foeAt(st, n) || bombAt(st, n))) out.push({ t: 'bash', d: d }); }
    return out;
  }
  function legal(st) {
    if (st.phase !== 'play') return [];
    var all = moves(st).concat(leaps(st), throws(st), bashes(st));
    return all.length ? all : [{ t: 'wait' }];
  }
  function same(a, b) { return a.t === b.t && a.to === b.to && a.d === b.d; }
  function isLegal(st, a) { return legal(st).some(function (b) { return same(a, b); }); }

  // ---- one turn ----
  // Returns { st, ev } with a new state; ev lists what happened, in order:
  // { e: 'kill', id, k, how: 'stab'|'lunge'|'spear'|'pit'|'bomb', at } / { e: 'wound', id, k, how, at }
  // { e: 'hit', k, id, at } (you lose a heart) / { e: 'bomb', at } / { e: 'throwbomb', id, at }
  // { e: 'pickup' } / { e: 'stairs' } / { e: 'won' } / { e: 'dead' } / { e: 'stun', id } / { e: 'call', id, at }
  function act(st0, a) {
    if (!isLegal(st0, a)) throw new Error('illegal action ' + JSON.stringify(a));
    var st = clone(st0), ev = [];
    function strike(f, how) {
      if (f.k === 'boss') {
        f.hp--; f.stun = 1;
        ev.push({ e: f.hp > 0 ? 'wound' : 'kill', id: f.id, k: f.k, how: how, at: f.at });
      } else {
        f.hp = 0;
        ev.push({ e: 'kill', id: f.id, k: f.k, how: how, at: f.at });
      }
      if (f.hp <= 0) { st.kills++; st.fKills++; }
    }
    // Cool downs tick for the skills not used this turn.
    if (a.t !== 'leap' && st.cd.leap > 0) st.cd.leap--;
    if (a.t !== 'bash' && st.cd.bash > 0) st.cd.bash--;
    var from = st.me;
    if (a.t === 'move') {
      var d = NB[from].indexOf(a.to);
      st.me = a.to;
      st.foes.forEach(function (f) {
        if (f.hp > 0 && dist(f.at, from) === 1 && dist(f.at, a.to) === 1) strike(f, 'stab');
      });
      var ahead = NB[a.to][d], lf = ahead >= 0 ? foeAt(st, ahead) : null;
      if (lf) strike(lf, 'lunge');
    } else if (a.t === 'leap') {
      st.me = a.to;
      st.cd.leap = leapCd(st);
      if (has2(st, 'shockleap')) st.foes.forEach(function (f) { if (f.hp > 0 && dist(f.at, a.to) === 1) { f.stun = 1; ev.push({ e: 'stun', id: f.id }); } });
    } else if (a.t === 'throw') {
      var tp = throwPath(st, a.d);
      if (tp.hit) strike(tp.hit, 'spear');
      st.spear = has(st.pits, tp.land) ? -2 : tp.land;
      ev.push({ e: 'spear', at: tp.land, lost: st.spear === -2 });
    } else if (a.t === 'bash') {
      var n = NB[from][a.d], f = foeAt(st, n), b = bombAt(st, n), dest = NB[n][a.d];
      var open = dest >= 0 && !has(st.rocks, dest) && !foeAt(st, dest) && !bombAt(st, dest);
      if (f) {
        if (open && has(st.pits, dest) && f.k !== 'boss') { f.at = dest; strike(f, 'pit'); }
        else {
          if (open && !has(st.pits, dest)) f.at = dest;
          f.stun = 1;
          ev.push({ e: 'stun', id: f.id, at: f.at });
        }
      } else if (b && open) {
        if (has(st.pits, dest)) st.bombs.splice(st.bombs.indexOf(b), 1);
        else b.at = dest;
      }
      st.cd.bash = bashCd(st);
    }
    if (a.t === 'move' || a.t === 'leap') {
      if (st.spear === st.me) { st.spear = -1; ev.push({ e: 'pickup' }); }
      st.steps++; st.fSteps++;
    }
    st.turn++;
    var boss = st.foes.filter(function (f) { return f.k === 'boss'; })[0];
    if (boss && boss.hp <= 0) return finishFloor(st, ev, true);
    if (st.me === st.stairs) return finishFloor(st, ev, false);
    foePhase(st, ev);
    if (st.guide) guideAdvance(st);
    return { st: st, ev: ev };
  }

  function hurt(st, ev, who, k, at) {
    st.fHit = true;
    if (st.guide && st.hp <= 1) { ev.push({ e: 'hit', k: k, id: who, at: at, spared: true }); return; }
    st.hp--;
    ev.push({ e: 'hit', k: k, id: who, at: at });
    if (st.hp <= 0 && !st.why) st.why = k;
  }

  function foePhase(st, ev) {
    // 1. Bombs tick; at 0 they blow up the 7 tiles.
    st.bombs = st.bombs.filter(function (b) {
      b.fuse--;
      if (b.fuse > 0) return true;
      ev.push({ e: 'bomb', at: b.at });
      if (dist(b.at, st.me) <= 1) hurt(st, ev, 0, 'bombx', b.at);
      st.foes.forEach(function (f) {
        if (f.hp > 0 && dist(f.at, b.at) <= 1) {
          if (f.k === 'boss') { f.hp--; ev.push({ e: f.hp > 0 ? 'wound' : 'kill', id: f.id, k: f.k, how: 'bomb', at: f.at }); }
          else { f.hp = 0; ev.push({ e: 'kill', id: f.id, k: f.k, how: 'bomb', at: f.at }); }
          if (f.hp <= 0) { st.kills++; st.fKills++; }
        }
      });
      return false;
    });
    // 2. Every foe that can reach you hits, all from where they stand now.
    var hitters = {};
    st.foes.forEach(function (f) {
      if (awake(f) && canHit(st, f, st.me)) { hitters[f.id] = 1; hurt(st, ev, f.id, f.k, f.at); }
    });
    // 3. The rest move (in order), the Bomber may throw, the Warden may call.
    var wd = walkDist(st.me, st.pits, st.rocks);
    st.foes.forEach(function (f) {
      if (!awake(f) || hitters[f.id]) return;
      if (f.k === 'bomb' && f.cd > 0) f.cd--;
      if (f.k === 'bomb' && f.cd === 0) {
        var dd = dist(f.at, st.me);
        if (dd >= 2 && dd <= 4) {
          var best = -1, bd = 99;
          NB[st.me].forEach(function (n) {
            if (n >= 0 && walkable(st, n) && !has(st.pits, n) && n !== st.stairs) { var x = dist(n, f.at); if (x < bd) { bd = x; best = n; } }
          });
          if (best >= 0) {
            st.bombs.push({ at: best, fuse: BOMB_FUSE });
            f.cd = BOMBER_CD;
            ev.push({ e: 'throwbomb', id: f.id, at: best });
            return;
          }
        }
      }
      stepFoe(st, f, wd);
    });
    var boss = st.foes.filter(function (f) { return f.k === 'boss' && f.hp > 0; })[0];
    if (boss && st.turn % CALL_EVERY === 0) {
      var spot = -1, sd = 99;
      for (var i = 0; i < N; i++) {
        if (!walkable(st, i) || dist(i, st.me) < 3 || wd[i] < 0) continue;
        var x = dist(i, boss.at);
        if (x < sd) { sd = x; spot = i; }
      }
      if (spot >= 0) {
        var nf = { id: st.nextId++, k: 'foot', at: spot, hp: 1, stun: 0, cd: 0 };
        st.foes.push(nf);
        st.calls++;
        ev.push({ e: 'call', id: nf.id, at: spot });
      }
    }
    st.foes.forEach(function (f) { if (f.hp > 0 && f.stun) f.stun--; });
    st.foes = st.foes.filter(function (f) { return f.hp > 0; });
    if (st.spear >= 0 && has2(st, 'homing')) { st.spear = -1; ev.push({ e: 'pickup', homing: true }); }
    if (st.hp <= 0) { st.phase = 'over'; ev.push({ e: 'dead' }); }
  }

  // A foe takes one step (or stays). Footman and Warden: closer by walking distance.
  // Archer: onto a clear line 2-6 away if it can, else toward 3 away. Bomber: toward 3 away.
  function stepFoe(st, f, wd) {
    if (f.hold) return;  // the guide's Archer stands still
    function cost(t) {
      if (f.k === 'foot' || f.k === 'boss') return wd[t] < 0 ? 99 : wd[t];
      var dd = dist(t, st.me);
      if (f.k === 'arch') {
        var line = canHit(st, { k: 'arch', at: t }, st.me) ? 0 : 10;
        return line + Math.abs(dd - 3);
      }
      return Math.abs(dd - 3) + (dd < 2 ? 5 : 0);
    }
    var bestT = f.at, bestC = cost(f.at);
    for (var d = 0; d < 6; d++) {
      var n = NB[f.at][d];
      if (n < 0 || n === st.me || !walkable(st, n)) continue;
      var c = cost(n);
      if (c < bestC) { bestC = c; bestT = n; }
    }
    f.at = bestT;
  }

  function finishFloor(st, ev, won) {
    st.cleared++;
    if (!st.fHit) st.noHit++;
    if (st.fSteps < 25) st.quick++;
    st.pts.push(100 + 30 * st.fKills + (st.fHit ? 0 : 50) + (st.fSteps < 25 ? 40 : 0) + (won ? 300 : 0));
    st.lastFloor = { floor: st.floor, kills: st.fKills, steps: st.fSteps, hit: st.fHit };
    if (st.guide) { st.phase = 'guided'; ev.push({ e: 'stairs' }); return { st: st, ev: ev }; }
    if (won) { st.won = true; st.phase = 'over'; ev.push({ e: 'won' }); return { st: st, ev: ev }; }
    st.phase = 'gift';
    st.offer = offerGifts(st);
    ev.push({ e: 'stairs' });
    return { st: st, ev: ev };
  }

  // ---- between floors ----
  function offerGifts(st) {
    var rand = rng(hash(st.code + '/g' + st.floor));
    var pool = GIFT_IDS.filter(function (g) { return g === 'heart' ? st.max < MAX_HP : !has2(st, g); });
    var out = [];
    while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    return out;
  }
  // g = a gift id from st.offer, or null to heal 1 instead.
  function takeGift(st0, g) {
    var st = clone(st0);
    if (st.phase !== 'gift') throw new Error('not at a gift');
    if (g == null) st.hp = Math.min(st.max, st.hp + 1);
    else {
      if (st.offer.indexOf(g) < 0) throw new Error('not offered');
      if (g === 'heart') { st.max++; st.hp = Math.min(st.max, st.hp + 1); }
      else st.gifts.push(g);
    }
    st.taken = st.taken || [];
    st.taken.push(g || 'heal');
    st.phase = 'depth';
    st.offer = null;
    return st;
  }
  function nextFloor(st0) {
    var st = clone(st0);
    if (st.phase !== 'depth') throw new Error('not between floors');
    enterFloor(st, makeFloor(st.code, st.floor + 1));
    return st;
  }
  // What the next floor holds (the depth ladder shows it).
  function floorFoes(code, floor) {
    var fl = makeFloor(code, floor), seen = [];
    var PL = { foot: 'Footmen', arch: 'Archers', bomb: 'Bombers', boss: 'the Warden' };
    fl.foes.forEach(function (f) { var n = PL[f.k]; if (seen.indexOf(n) < 0) seen.push(n); });
    return seen;
  }

  // ---- score and share ----
  function score(st) {
    var won = st.won ? 300 : 0;
    return { cleared: st.cleared, kills: st.kills, noHit: st.noHit, quick: st.quick, won: won,
      total: st.cleared * 100 + st.kills * 30 + st.noHit * 50 + st.quick * 40 + won };
  }
  // Deepest floor reached (the floor you are on or died on).
  function reached(st) { return st.won ? FLOORS : st.floor; }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dayLabel(code) {
    var m = /^P-(\d\d)(\d\d)(\d\d)$/.exec(code);
    if (!m) return '';
    var d = new Date(2000 + +m[1], +m[2] - 1, +m[3]);
    return WD[d.getDay()] + ' ' + d.getDate() + ' ' + MO[d.getMonth()];
  }
  function shareText(st) {
    var s = score(st), f = reached(st), bar = '';
    for (var i = 1; i <= FLOORS; i++) bar += i <= (st.won ? FLOORS : st.cleared) ? '\u25a0' : '\u25a1';
    return 'Tile Crawler' + (st.daily ? ' \u00b7 Daily ' + dayLabel(st.code) : '') + '\n' +
      'Code ' + st.code + '\n' +
      (st.won ? 'Won, all ' + FLOORS + ' floors' : 'Floor ' + f + ' of ' + FLOORS) + ' \u00b7 ' + fmt(s.total) + ' points \u00b7 ' + st.steps + ' steps\n' +
      'Depth ' + bar;
  }
  // Reads a shared result back: { code, floor, score, steps, won } or null.
  function parseShare(text) {
    text = String(text || '');
    var c = /Code\s+(P-\d{5,6})/i.exec(text);
    var w = /Won, all (\d+) floors/i.exec(text), f = /Floor\s+(\d+)\s+of\s+(\d+)/i.exec(text);
    var p = /([\d,]+)\s+points/i.exec(text), s = /(\d+)\s+steps/i.exec(text);
    if (!c || !(w || f) || !p) return null;
    var code = parseCode(c[1]);
    if (!code) return null;
    var floor = w ? +w[1] : +f[1];
    if (!(floor >= 1 && floor <= FLOORS)) return null;
    return { code: code, floor: floor, score: +p[1].replace(/,/g, ''), steps: s ? +s[1] : 0, won: !!w };
  }

  // ---- the guided first floor ----
  // A fixed floor that teaches one thing at a time. Foes sleep until their step comes.
  // You cannot lose here: a hit at 1 heart is spared.
  var GUIDE = [
    { wake: [], text: 'Tap a tile with a dot. It shows what will happen. Tap it again to step there.' },
    { wake: [1], text: 'A Footman hits the 6 tiles around it (red). Step from one tile next to it to another one next to it. That is a stab, and it wins.' },
    { wake: [2], text: 'Lunge: when a foe is 2 tiles away in a straight line, step straight at it.' },
    { wake: [3], text: 'An Archer shoots along a straight red line. Walk around the red, get next to it and stab. Or tap Throw.' },
    { wake: [], text: 'Now walk onto the stairs (the thick hex) to finish.' }
  ];
  function guideRun() {
    var st = newRun('P-00000');
    st.code = 'guide'; st.guide = { step: 0 }; st.daily = false;
    st.me = at(0, 3); st.stairs = -1; st.guideStairs = at(1, -4);  // the stairs show at the last step
    st.pits = [at(2, -2), at(-2, 2), at(3, 0)];
    st.rocks = [at(1, -1), at(-1, -1), at(-3, 3)];
    st.foes = [
      { id: 1, k: 'foot', at: at(2, 0), hp: 1, stun: 0, cd: 0, sleep: 1 },
      { id: 2, k: 'foot', at: at(-3, 1), hp: 1, stun: 0, cd: 0, sleep: 1 },
      { id: 3, k: 'arch', at: at(-1, -3), hp: 1, stun: 0, cd: 0, sleep: 1, hold: 1 }
    ];
    st.bombs = []; st.nextId = 4;
    return st;
  }
  function guideAdvance(st) {
    var g = st.guide;
    var alive = function (id) { return st.foes.some(function (f) { return f.id === id && f.hp > 0; }); };
    var wake = function () { GUIDE[g.step].wake.forEach(function (id) { st.foes.forEach(function (f) { if (f.id === id) f.sleep = 0; }); }); };
    if (g.step === 0) { g.step = 1; wake(); }
    // A step ends when its foe is gone (beaten any way, even early).
    while (g.step >= 1 && g.step <= 3 && !alive(GUIDE[g.step].wake[0])) { g.step++; wake(); }
    if (g.step === GUIDE.length - 1) st.stairs = st.guideStairs;
  }

  // ---- a simple bot (tests and balance numbers only) ----
  // One move deep: avoid hits, take kills, head for the stairs (or the Warden).
  // movesOnly: steps only (the browser test taps tiles).
  function botPick(st, seen, movesOnly) {
    var acts = legal(st), best = null, bestV = -Infinity;
    var goal = st.stairs >= 0 ? st.stairs : (st.foes.filter(function (f) { return f.k === 'boss'; })[0] || {}).at;
    if (movesOnly && acts.some(function (a) { return a.t === 'move'; })) acts = acts.filter(function (a) { return a.t === 'move'; });
    acts.forEach(function (a) {
      var r = act(st, a), s = r.st, v = 0;
      v -= 1000 * (st.hp - s.hp);
      if (s.phase === 'over' && !s.won) v -= 100000;
      if (s.phase === 'gift' || s.won) v += 50000;
      v += 150 * (s.kills - st.kills);
      if (s.phase === 'play') {
        var dz = danger(s), wd = walkDist(s.me, s.pits, s.rocks);
        var g = goal != null && goal >= 0 ? wd[goal] : 0;
        v -= 10 * (g < 0 ? 20 : g);
        if (seen) v -= 4 * (seen[s.me] || 0);
        if (dz[s.me]) v -= 50;
        var safe = 0;
        NB[s.me].forEach(function (n) { if (walkable(s, n) && !dz[n]) safe++; });
        v += 5 * safe;
      }
      if (a.t !== 'move') v -= 3;
      if (v > bestV) { bestV = v; best = a; }
    });
    return best;
  }
  // Plays a whole run with the bot; picks the first gift, or heals when hurt.
  function botRun(code, maxTurns) {
    var st = newRun(code), limit = maxTurns || 2000, seen = {};
    while (st.phase !== 'over' && limit-- > 0) {
      if (st.phase === 'play') { seen[st.me] = (seen[st.me] || 0) + 1; st = act(st, botPick(st, seen)).st; }
      else if (st.phase === 'gift') st = takeGift(st, st.hp < st.max - 1 ? null : st.offer[0]);
      else if (st.phase === 'depth') { st = nextFloor(st); seen = {}; }
    }
    return st;
  }

  // ---- save ----
  function restore(o) {
    if (!o || o.v !== 1 || !parseCode(o.code) && o.code !== 'guide') return null;
    if (['play', 'gift', 'depth', 'over', 'guided'].indexOf(o.phase) < 0) return null;
    if (!(o.me >= 0 && o.me < N) || !Array.isArray(o.foes)) return null;
    return o;
  }

  var T = {
    R: R, N: N, FLOORS: FLOORS, DIRS: DIRS, CELLS: CELLS, NB: NB, KINDS: KINDS, GIFTS: GIFTS, GUIDE: GUIDE,
    at: at, dist: dist, lineDir: lineDir, hash: hash, rng: rng,
    parseCode: parseCode, isDaily: isDaily, dailyCode: dailyCode, randomCode: randomCode, dayLabel: dayLabel,
    makeFloor: makeFloor, unfair: unfair, walkDist: walkDist, newRun: newRun,
    foeAt: foeAt, bombAt: bombAt, walkable: walkable, canHit: canHit, danger: danger, blast: blast,
    moves: moves, leaps: leaps, throws: throws, bashes: bashes, throwPath: throwPath, legal: legal, isLegal: isLegal, act: act,
    leapRange: leapRange, leapCd: leapCd, bashCd: bashCd, throwRange: throwRange,
    offerGifts: offerGifts, takeGift: takeGift, nextFloor: nextFloor, floorFoes: floorFoes,
    score: score, reached: reached, fmt: fmt, shareText: shareText, parseShare: parseShare,
    guideRun: guideRun, botPick: botPick, botRun: botRun, restore: restore, clone: clone
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else root.Tile = T;
})(typeof window !== 'undefined' ? window : globalThis);
