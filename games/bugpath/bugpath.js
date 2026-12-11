// Bug Path rules (no DOM). Bugs walk a fixed path to your store; towers beside the path stop them.
// Hold every wave of a map to win it. Units: tiles and seconds. Board 7 x 11 tiles, a tile centre
// is (c + 0.5, r + 0.5). From the design in offline-apps-design/tower-defense (core.js).
// Used by bugpath-ui.js, tests/logic-bugpath.test.js and tools/bugpath-sim.js.
(function (root) {
  'use strict';
  var COLS = 7, ROWS = 11, LIVES = 20, GOLD = 180;

  // Towers. Upgrades go in order (level 0 -> 1 -> 2); each adds or replaces stats.
  // kind: point (Pin: shells block it), blast (splash), glue (slow), spark (chains), crush.
  var TOWERS = {
    pin:   { name: 'Pin', cost: 50, range: 2.2, rate: 0.5, dmg: 1, kind: 'point', air: 1,
             ups: [{ name: 'Quick Pins', cost: 45, rate: 0.3 }, { name: 'Sharp Eye', cost: 70, dmg: 2, range: 2.7, see: 1 }] },
    ink:   { name: 'Ink Pot', cost: 90, range: 2.0, rate: 1.5, dmg: 2, kind: 'blast', splash: 0.9,
             ups: [{ name: 'Big Blot', cost: 70, splash: 1.3, dmg: 3 }, { name: 'Heavy Ink', cost: 130, dmg: 6, rate: 1.3 }] },
    glue:  { name: 'Glue', cost: 60, range: 1.8, rate: 1.0, dmg: 0, kind: 'glue', slow: 0.5, slowT: 2, multi: 2,
             ups: [{ name: 'Thick Glue', cost: 50, slow: 0.65, multi: 3 }, { name: 'Acid Glue', cost: 90, acid: 2 }] },
    lamp:  { name: 'Lamp', cost: 80, range: 2.0, rate: 0.8, dmg: 1, kind: 'spark', chain: 3, air: 1, see: 1,
             ups: [{ name: 'Bright Lamp', cost: 60, range: 2.8 }, { name: 'Arc Lamp', cost: 120, dmg: 2, chain: 5 }] },
    stamp: { name: 'Stamp', cost: 120, range: 1.5, rate: 2.0, dmg: 8, kind: 'crush',
             ups: [{ name: 'Heavy Stamp', cost: 90, dmg: 14 }, { name: 'Quake', cost: 150, splash: 0.8, rate: 1.7 }] }
  };
  var ORDER = ['pin', 'ink', 'glue', 'lamp', 'stamp'];
  var SELL = 0.7;

  // Bugs. sp = tiles a second. bite = lives lost if it gets out. split = what it breaks into.
  var BUGS = {
    ant:    { name: 'Ant', hp: 2, sp: 1.0, gold: 2, bite: 1 },
    mite:   { name: 'Mite', hp: 1, sp: 1.9, gold: 2, bite: 1 },
    beetle: { name: 'Beetle', hp: 5, sp: 0.8, gold: 5, bite: 2, shell: 1 },
    moth:   { name: 'Moth', hp: 3, sp: 1.3, gold: 3, bite: 1, fly: 1 },
    shade:  { name: 'Shade', hp: 3, sp: 1.2, gold: 3, bite: 1, hide: 1 },
    roach:  { name: 'Roach', hp: 5, sp: 0.9, gold: 3, bite: 2, split: ['ant', 'ant'] },
    grub:   { name: 'Grub', hp: 8, sp: 0.7, gold: 4, bite: 3, split: ['roach'] },
    nurse:  { name: 'Nurse Ant', hp: 6, sp: 0.8, gold: 5, bite: 2, heal: 1.5 },
    snail:  { name: 'Snail', hp: 26, sp: 0.55, gold: 8, bite: 4, split: ['beetle'] },
    queen:  { name: 'Queen Ant', hp: 50, sp: 0.45, gold: 25, bite: 10, boss: 1, split: ['ant', 'ant', 'ant', 'ant', 'ant', 'ant'] },
    stag:   { name: 'Stag Beetle', hp: 95, sp: 0.4, gold: 40, bite: 15, boss: 1, shell: 1, split: ['beetle', 'beetle', 'beetle'] },
    mother: { name: 'Moth Mother', hp: 130, sp: 0.5, gold: 50, bite: 15, boss: 1, fly: 1, split: ['moth', 'moth', 'moth', 'moth'] },
    hive:   { name: 'Hive Queen', hp: 400, sp: 0.33, gold: 0, bite: 20, boss: 1, heal: 3, split: ['snail', 'snail', 'nurse', 'nurse'] }
  };

  // Map 1 waves: [bug, count, gap seconds]; groups run one after another, 1.5 s apart.
  var W1 = [
    [['ant', 8, 1.2]],
    [['ant', 12, 0.9]],
    [['ant', 10, 0.8], ['mite', 6, 0.6]],
    [['ant', 8, 0.8], ['beetle', 4, 1.4]],
    [['ant', 8, 0.8], ['queen', 1, 1]],
    [['roach', 6, 1.4], ['mite', 10, 0.5]],
    [['ant', 10, 0.7], ['moth', 8, 1.0]],
    [['beetle', 6, 1.2], ['shade', 6, 1.0]],
    [['grub', 4, 2.0], ['nurse', 3, 1.5], ['ant', 12, 0.6]],
    [['beetle', 6, 1.0], ['stag', 1, 1]],
    [['roach', 10, 1.0], ['moth', 6, 0.9]],
    [['nurse', 3, 1.2], ['snail', 4, 2.5], ['mite', 12, 0.4]],
    [['shade', 10, 0.8], ['mite', 10, 0.4], ['beetle', 6, 1.0]],
    [['grub', 6, 1.6], ['moth', 10, 0.8]],
    [['moth', 8, 0.8], ['mother', 1, 1]],
    [['snail', 8, 2.0], ['nurse', 4, 1.0], ['shade', 8, 0.7]],
    [['beetle', 15, 0.8], ['shade', 8, 0.6], ['moth', 8, 0.6]],
    [['grub', 10, 1.2], ['nurse', 6, 0.9], ['moth', 10, 0.6]],
    [['snail', 6, 1.8], ['roach', 10, 0.8], ['shade', 10, 0.6], ['moth', 8, 0.6]],
    [['nurse', 4, 1.0], ['snail', 4, 2.0], ['hive', 1, 1]]
  ];
  // Map 2 (Spiral, easy to cover): more bugs, tighter gaps. Map 3 (Two Gates): bugs alternate
  // between the gates, so fewer and slower groups. Tuned with tools/bugpath-sim.js.
  var W2 = [
    [['ant', 10, 1.0]],
    [['ant', 14, 0.8]],
    [['ant', 12, 0.7], ['mite', 8, 0.5]],
    [['ant', 10, 0.7], ['beetle', 6, 1.2]],
    [['ant', 10, 0.7], ['queen', 1, 1]],
    [['roach', 8, 1.2], ['mite', 12, 0.45]],
    [['ant', 12, 0.6], ['moth', 10, 0.9]],
    [['beetle', 8, 1.0], ['shade', 8, 0.9]],
    [['grub', 5, 1.8], ['nurse', 4, 1.3], ['ant', 14, 0.5]],
    [['beetle', 8, 0.9], ['stag', 1, 1]],
    [['roach', 12, 0.9], ['moth', 8, 0.8]],
    [['nurse', 4, 1.1], ['snail', 5, 2.2], ['mite', 14, 0.35]],
    [['shade', 12, 0.7], ['mite', 12, 0.35], ['beetle', 8, 0.9]],
    [['grub', 8, 1.4], ['moth', 12, 0.7]],
    [['moth', 10, 0.7], ['mother', 1, 1]],
    [['snail', 10, 1.8], ['nurse', 5, 0.9], ['shade', 10, 0.6]],
    [['beetle', 18, 0.7], ['shade', 10, 0.5], ['moth', 10, 0.5]],
    [['grub', 12, 1.1], ['nurse', 7, 0.8], ['moth', 12, 0.5]],
    [['snail', 8, 1.6], ['roach', 12, 0.7], ['shade', 12, 0.5], ['moth', 10, 0.5]],
    [['nurse', 5, 0.9], ['snail', 5, 1.8], ['hive', 1, 1]]
  ];
  var W3 = [
    [['ant', 8, 1.2]],
    [['ant', 10, 1.0]],
    [['ant', 10, 0.9], ['mite', 6, 0.7]],
    [['ant', 8, 0.9], ['beetle', 4, 1.5]],
    [['ant', 6, 0.9], ['queen', 1, 1]],
    [['roach', 6, 1.5], ['mite', 8, 0.6]],
    [['ant', 10, 0.8], ['moth', 6, 1.1]],
    [['beetle', 5, 1.3], ['shade', 6, 1.1]],
    [['grub', 3, 2.2], ['nurse', 3, 1.6], ['ant', 10, 0.7]],
    [['beetle', 5, 1.1], ['stag', 1, 1]],
    [['roach', 8, 1.1], ['moth', 6, 1.0]],
    [['nurse', 3, 1.3], ['snail', 3, 2.6], ['mite', 10, 0.5]],
    [['shade', 8, 0.9], ['mite', 8, 0.5], ['beetle', 5, 1.1]],
    [['grub', 5, 1.7], ['moth', 8, 0.9]],
    [['moth', 6, 0.9], ['mother', 1, 1]],
    [['snail', 6, 2.1], ['nurse', 3, 1.1], ['shade', 6, 0.8]],
    [['beetle', 12, 0.9], ['shade', 6, 0.7], ['moth', 6, 0.7]],
    [['grub', 8, 1.3], ['nurse', 5, 1.0], ['moth', 8, 0.7]],
    [['snail', 5, 1.9], ['roach', 8, 0.9], ['shade', 8, 0.7], ['moth', 6, 0.7]],
    [['nurse', 3, 1.1], ['snail', 3, 2.1], ['hive', 1, 1]]
  ];

  // Maps: one or more paths of waypoints (tile coords; off-board ends are the gates).
  // hp: the map's bug health factor on top of the wave growth.
  var MAPS = {
    1: { name: 'Switchback', hp: 1, waves: W1, about: 'Three bends from the top gate down to your store.',
         paths: [[[1, -1], [1, 3], [5, 3], [5, 6], [1, 6], [1, 9], [5, 9], [5, 11]]] },
    2: { name: 'Spiral', hp: 1.2, waves: W2, about: 'The path winds in to a store in the middle.',
         paths: [[[-1, 1], [5, 1], [5, 9], [1, 9], [1, 4], [3, 4], [3, 6]]] },
    3: { name: 'Two Gates', hp: 0.76, waves: W3, about: 'Two gates at the top. The roads meet, then run out.',
         paths: [[[1, -1], [1, 5], [3, 5], [3, 8], [7, 8]], [[5, -1], [5, 5], [3, 5], [3, 8], [7, 8]]] }
  };
  var MAP_IDS = [1, 2, 3];
  var HP_STEP = 0.05; // bug health grows 5% a wave (bosses too)

  function waveBonus(w) { return 25 + 5 * w; } // w = 1-based wave just cleared

  // ---- geometry
  function buildPath(wps) {
    var pts = wps.map(function (p) { return [p[0] + 0.5, p[1] + 0.5]; });
    var seg = [], len = 0, tiles = {};
    for (var i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1], l = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
      seg.push({ a: a, b: b, at: len, l: l }); len += l;
      var dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
      for (var k = 0; k <= l; k++) {
        var c = Math.floor(a[0] + dx * k), r = Math.floor(a[1] + dy * k);
        if (c >= 0 && c < COLS && r >= 0 && r < ROWS) tiles[c + ',' + r] = 1;
      }
    }
    return { seg: seg, len: len, tiles: tiles };
  }
  function posAt(path, d) {
    for (var i = 0; i < path.seg.length; i++) {
      var s = path.seg[i];
      if (d <= s.at + s.l || i === path.seg.length - 1) {
        var t = Math.max(0, Math.min(1, (d - s.at) / s.l));
        return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
      }
    }
  }
  function dist(a, b) { var x = a[0] - b[0], y = a[1] - b[1]; return Math.sqrt(x * x + y * y); }

  // ---- game
  function newGame(mapId, opts) {
    opts = opts || {};
    var m = MAPS[mapId], paths = m.paths.map(buildPath), tiles = {};
    paths.forEach(function (p) { for (var k in p.tiles) tiles[k] = 1; });
    return { map: mapId, paths: paths, pathTiles: tiles, waves: opts.waves || m.waves.length,
             gold: opts.gold != null ? opts.gold : GOLD, lives: opts.lives != null ? opts.lives : LIVES,
             wave: 0, running: false, over: false, won: false, time: 0, waveTime: 0,
             towers: [], bugs: [], queue: [], fx: [], nextId: 1, leaked: 0, kills: 0 };
  }
  function stats(t) {
    var base = TOWERS[t.k], s = {};
    for (var k in base) if (k !== 'ups') s[k] = base[k];
    for (var i = 0; i < t.lvl; i++) for (var j in base.ups[i]) if (j !== 'name' && j !== 'cost') s[j] = base.ups[i][j];
    return s;
  }
  function towerAt(s, c, r) { for (var i = 0; i < s.towers.length; i++) if (s.towers[i].c === c && s.towers[i].r === r) return s.towers[i]; return null; }
  function canBuild(s, c, r) { return c >= 0 && c < COLS && r >= 0 && r < ROWS && !s.pathTiles[c + ',' + r] && !towerAt(s, c, r); }
  // A tower built between waves is fresh: it sells for all its gold until the next wave starts.
  function build(s, k, c, r) {
    if (!TOWERS[k]) return null;
    var cost = TOWERS[k].cost;
    if (s.over || !canBuild(s, c, r) || s.gold < cost) return null;
    s.gold -= cost;
    var t = { k: k, c: c, r: r, lvl: 0, cd: 0, spent: cost, id: s.nextId++, fresh: !s.running };
    s.towers.push(t); return t;
  }
  function upCost(t) { var u = TOWERS[t.k].ups[t.lvl]; return u ? u.cost : null; }
  function upgrade(s, t) {
    var c = upCost(t);
    if (s.over || c == null || s.gold < c) return false;
    s.gold -= c; t.spent += c; t.lvl++; return true;
  }
  function sellValue(t) { return t.fresh ? t.spent : Math.floor(t.spent * SELL); }
  function sell(s, t) { var i = s.towers.indexOf(t); if (i < 0 || s.over) return 0; s.towers.splice(i, 1); var v = sellValue(t); s.gold += v; return v; }

  function startWave(s) {
    if (s.running || s.over || s.wave >= s.waves) return false;
    s.wave++; s.running = true; s.waveTime = 0;
    s.towers.forEach(function (t) { t.fresh = false; });
    var m = MAPS[s.map], at = 0, groups = m.waves[s.wave - 1], scale = m.hp * (1 + HP_STEP * (s.wave - 1)), np = s.paths.length, n = 0;
    groups.forEach(function (g) {
      for (var i = 0; i < g[1]; i++) { s.queue.push({ t: g[0], at: at, scale: scale, path: n++ % np }); at += g[2]; }
      at += 1.5;
    });
    return true;
  }
  function addBug(s, type, d, scale, path) {
    var b = BUGS[type], hp = Math.round(b.hp * scale * 10) / 10;
    var bug = { id: s.nextId++, t: type, hp: hp, max: hp, d: d, path: path, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: scale };
    bug.pos = posAt(s.paths[path], Math.max(0, d));
    s.bugs.push(bug); return bug;
  }

  // A hidden bug is seen by a tower that sees (Lamp, Sharp Eye), or inside any Lamp's light.
  function seen(s, bug, see) {
    if (!BUGS[bug.t].hide || see) return true;
    for (var i = 0; i < s.towers.length; i++) {
      var t = s.towers[i]; if (t.k !== 'lamp') continue;
      if (dist(bug.pos, [t.c + 0.5, t.r + 0.5]) <= stats(t).range) return true;
    }
    return false;
  }
  function hit(s, bug, dmg, kind) {
    if (dmg <= 0 || bug.hp <= 0) return 0;
    if (kind === 'point' && BUGS[bug.t].shell) { s.fx.push({ k: 'clink', x: bug.pos[0], y: bug.pos[1], t: 0.3 }); return 0; }
    bug.hp -= dmg; return dmg;
  }

  // One step of dt seconds. Returns nothing; the UI reads s (wave end: running goes false).
  function step(s, dt) {
    if (s.over) return;
    s.time += dt;
    for (var f = s.fx.length - 1; f >= 0; f--) { s.fx[f].t -= dt; if (s.fx[f].t <= 0) s.fx.splice(f, 1); }
    if (!s.running) return;
    s.waveTime += dt;
    // spawn
    while (s.queue.length && s.queue[0].at <= s.waveTime) { var q = s.queue.shift(); addBug(s, q.t, 0, q.scale, q.path); }
    // move, acid, leak
    for (var i = s.bugs.length - 1; i >= 0; i--) {
      var b = s.bugs[i], B = BUGS[b.t];
      var sf = b.slowT > 0 ? (B.boss ? b.slowF / 2 : b.slowF) : 0; // bosses feel half the glue
      var sp = B.sp * (1 - sf);
      if (b.slowT > 0) b.slowT -= dt;
      if (b.acidT > 0) { b.acidT -= dt; b.hp -= b.acid * dt; }
      b.d += sp * dt;
      var p = s.paths[b.path];
      if (b.d >= p.len) { s.lives -= B.bite; s.leaked += B.bite; s.bugs.splice(i, 1); s.fx.push({ k: 'bite', t: 0.5 }); continue; }
      b.pos = posAt(p, Math.max(0, b.d));
    }
    // healers
    s.bugs.forEach(function (h) {
      var H = BUGS[h.t]; if (!H.heal || h.hp <= 0) return;
      s.bugs.forEach(function (o) { if (o !== h && o.hp > 0 && dist(o.pos, h.pos) <= 1.2) o.hp = Math.min(o.max, o.hp + H.heal * dt); });
    });
    // towers
    s.towers.forEach(function (t) {
      if (t.fire > 0) t.fire -= dt;
      t.cd -= dt; if (t.cd > 0) return;
      var st = stats(t), tp = [t.c + 0.5, t.r + 0.5];
      var cands = s.bugs.filter(function (b) {
        var B = BUGS[b.t];
        return b.hp > 0 && b.d >= 0 && (!B.fly || st.air) && dist(b.pos, tp) <= st.range && seen(s, b, st.see);
      });
      if (!cands.length) return;
      cands.sort(function (a, b) { return b.d - a.d; }); // first along the path
      var tg = cands[0];
      if (st.kind === 'glue') {
        var fresh = cands.filter(function (b) { return b.slowT <= 0.3; });
        var pick = (fresh.length ? fresh : cands).slice(0, st.multi);
        pick.forEach(function (b) {
          b.slowT = st.slowT; b.slowF = st.slow;
          if (st.acid) { b.acid = st.acid; b.acidT = st.slowT; }
          s.fx.push({ k: 'glue', x: b.pos[0], y: b.pos[1], t: 0.4 });
        });
      } else if (st.kind === 'blast' || (st.kind === 'crush' && st.splash)) {
        s.bugs.forEach(function (b) { if (b.hp > 0 && !BUGS[b.t].fly && dist(b.pos, tg.pos) <= st.splash) hit(s, b, st.dmg, st.kind); });
        s.fx.push({ k: st.kind, x: tg.pos[0], y: tg.pos[1], r: st.splash, t: 0.35, fx: tp[0], fy: tp[1] });
      } else if (st.kind === 'spark') {
        var hitList = [tg], last = tg;
        hit(s, tg, st.dmg, 'spark');
        for (var n = 1; n < st.chain; n++) {
          var nx = null, nd = 1.1;
          s.bugs.forEach(function (b) { if (b.hp > 0 && hitList.indexOf(b) < 0) { var dd = dist(b.pos, last.pos); if (dd <= nd) { nd = dd; nx = b; } } });
          if (!nx) break; hit(s, nx, st.dmg, 'spark'); hitList.push(nx); last = nx;
        }
        s.fx.push({ k: 'spark', pts: [tp].concat(hitList.map(function (b) { return b.pos.slice(); })), t: 0.2 });
      } else {
        hit(s, tg, st.dmg, st.kind);
        s.fx.push({ k: st.kind, x: tg.pos[0], y: tg.pos[1], fx: tp[0], fy: tp[1], t: 0.15 });
      }
      t.fire = 0.12;
      t.cd = st.rate;
    });
    // deaths and splits
    for (var j = s.bugs.length - 1; j >= 0; j--) {
      var d = s.bugs[j]; if (d.hp > 0) continue;
      var D = BUGS[d.t]; s.bugs.splice(j, 1); s.gold += D.gold; s.kills++;
      s.fx.push({ k: 'pop', x: d.pos[0], y: d.pos[1], t: 0.3, boss: D.boss });
      (D.split || []).forEach(function (c, ci) { addBug(s, c, d.d - 0.18 * ci, d.scale, d.path); });
    }
    if (s.lives <= 0) { s.lives = 0; s.over = true; s.running = false; return; }
    if (!s.queue.length && !s.bugs.length) {
      s.running = false; s.gold += waveBonus(s.wave);
      if (s.wave >= s.waves) { s.over = true; s.won = true; }
    }
  }

  // The boss of a wave (1-based), or null.
  function bossOf(mapId, w) {
    var g = (MAPS[mapId].waves[w - 1] || []).filter(function (x) { return BUGS[x[0]].boss; })[0];
    return g ? g[0] : null;
  }
  // Bug kinds that are new in wave w of a map (for the "New" note before a wave).
  function newKinds(mapId, w) {
    var seenK = {}, ws = MAPS[mapId].waves;
    for (var i = 0; i < w - 1; i++) ws[i].forEach(function (g) { seenK[g[0]] = 1; });
    return (ws[w - 1] || []).map(function (g) { return g[0]; }).filter(function (k) { return !seenK[k]; });
  }

  // ---- save: og.bugpath.v1 = { v: 1, best: { map: { won, lives, wave } }, run: null | {
  //   map, wave, lives, gold, towers: [[k, c, r, lvl, spent, fresh]], leaked, kills } }.
  // A run is saved between waves only: reopening mid-wave starts that wave again.
  function blankSave() { return { v: 1, best: {}, run: null }; }
  function snap(s) {
    return { map: s.map, wave: s.wave, lives: s.lives, gold: s.gold, leaked: s.leaked, kills: s.kills,
             towers: s.towers.map(function (t) { return [t.k, t.c, t.r, t.lvl, t.spent, t.fresh ? 1 : 0]; }) };
  }
  function int(v, lo, hi) { v = Math.floor(+v); return v >= lo && v <= hi ? v : null; }
  function restore(run) {
    if (!run || !MAPS[run.map]) return null;
    var s = newGame(run.map), w = int(run.wave, 0, s.waves - 1), lives = int(run.lives, 1, 999), gold = int(run.gold, 0, 1e7);
    if (w == null || lives == null || gold == null || !Array.isArray(run.towers)) return null;
    s.wave = w; s.lives = lives; s.gold = gold; s.leaked = int(run.leaked, 0, 1e6) || 0; s.kills = int(run.kills, 0, 1e7) || 0;
    for (var i = 0; i < run.towers.length; i++) {
      var a = run.towers[i];
      if (!Array.isArray(a) || !TOWERS[a[0]]) continue;
      var c = int(a[1], 0, COLS - 1), r = int(a[2], 0, ROWS - 1), lvl = int(a[3], 0, 2);
      if (c == null || r == null || lvl == null || !canBuild(s, c, r)) continue;
      var min = TOWERS[a[0]].cost;
      for (var u = 0; u < lvl; u++) min += TOWERS[a[0]].ups[u].cost;
      var spent = int(a[4], min, 1e6);
      s.towers.push({ k: a[0], c: c, r: r, lvl: lvl, cd: 0, spent: spent == null ? min : spent, id: s.nextId++, fresh: !!a[5] });
    }
    return s;
  }
  // Any stored value -> a clean save (bad parts dropped, never thrown).
  function readSave(raw) {
    var o = raw;
    if (typeof raw === 'string') { try { o = JSON.parse(raw); } catch (e) { o = null; } }
    var out = blankSave();
    if (!o || typeof o !== 'object') return out;
    if (o.best && typeof o.best === 'object') {
      MAP_IDS.forEach(function (m) {
        var b = o.best[m];
        if (!b || typeof b !== 'object') return;
        var wave = int(b.wave, 0, MAPS[m].waves.length), lives = int(b.lives, 0, LIVES);
        if (wave == null) return;
        out.best[m] = { won: !!b.won && wave === MAPS[m].waves.length, wave: wave, lives: b.won ? (lives || 0) : 0 };
      });
    }
    if (o.run && restore(o.run) && unlocked(out, o.run.map)) out.run = snap(restore(o.run));
    return out;
  }
  // Map 1 is open; each map after it opens when the one before is won.
  function unlocked(save, m) { return m === 1 || !!(MAPS[m] && save.best[m - 1] && save.best[m - 1].won); }
  // Keep the best result of a finished (or abandoned) run: a win beats a loss, then more lives, then more waves.
  function noteBest(save, s) {
    var held = s.won ? s.waves : Math.max(0, s.wave - (s.over ? 1 : 0));
    var b = save.best[s.map], now = { won: !!s.won, wave: held, lives: s.won ? s.lives : 0 };
    var better = !b || (now.won && !b.won) || (now.won && b.won && now.lives > b.lives) || (!now.won && !b.won && now.wave > b.wave);
    if (better) save.best[s.map] = now;
    return better;
  }

  var BugPath = {
    COLS: COLS, ROWS: ROWS, LIVES: LIVES, GOLD: GOLD, TOWERS: TOWERS, ORDER: ORDER, BUGS: BUGS, MAPS: MAPS, MAP_IDS: MAP_IDS,
    SELL: SELL, HP_STEP: HP_STEP,
    newGame: newGame, stats: stats, towerAt: towerAt, canBuild: canBuild, build: build, upCost: upCost,
    upgrade: upgrade, sellValue: sellValue, sell: sell, startWave: startWave, step: step, posAt: posAt,
    dist: dist, seen: seen, waveBonus: waveBonus, bossOf: bossOf, newKinds: newKinds,
    blankSave: blankSave, snap: snap, restore: restore, readSave: readSave, unlocked: unlocked, noteBest: noteBest
  };
  root.BugPath = BugPath;
  if (typeof module !== 'undefined' && module.exports) module.exports = BugPath;
})(typeof window !== 'undefined' ? window : globalThis);
