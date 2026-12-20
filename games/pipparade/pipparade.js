// Pip Parade rules: a party of 3 walks right and fights; hero-coloured blocks fill a lane; tap 1, or a chain of 2 or 3
// same-colour blocks, for a stronger skill; a charm fills from used blocks. No DOM. Time moves in fixed 0.1 s steps.
// PQ.newRun(stage, charm, seed), PQ.step(S, dt), PQ.tap(S, i), PQ.useCharm(S), PQ.groups(lane), PQ.STAGES, PQ.HEROES, PQ.FOES.
(function (root) {
  'use strict';
  var RAGE = 30, TICK = 0.1, LANE = 8, SPAWN = 1.0, METER = 20, WALK = 1.5, SHIELD_T = 6;
  var GAIN = [0, 1, 2, 5];
  var HEROES = {
    pip: { name: 'Pip', job: 'Knight', hp: 200, hit: 6, every: 1.6, skills: ['Bash', 'Guard', 'Big Slam'],
      says: ['18 to the front foe', '28 to the front foe, all get a 20 shield', '55 to the front foe, stun 2.5 s, lid off'] },
    peg: { name: 'Peg', job: 'Archer', hp: 90, hit: 5, every: 1.4, skills: ['Shot', 'Twin Shot', 'Arrow Rain'],
      says: ['22 to the back foe', '18 to the two back foes', '4 x 14 to every foe'] },
    brew: { name: 'Brew', job: 'Healer', hp: 100, hit: 3, every: 2.0, skills: ['Sip', 'Bubble', 'Big Brew'],
      says: ['heal the most hurt hero 25', 'all heal 10, all get a 25 shield', 'all heal 45, wake a fallen hero'] }
  };
  var ORDER = ['pip', 'peg', 'brew'];
  var FOES = {
    bunny: { name: 'Dust Bunny', kind: 'Melee', hp: 60, hit: 16, every: 1.5 },
    flicker: { name: 'Pea Flicker', kind: 'Ranged', hp: 45, hit: 14, every: 1.8, far: 1 },
    lid: { name: 'Lid Guard', kind: 'Shield', hp: 80, hit: 18, every: 2.0, lid: 1 },
    medic: { name: 'Sponge Medic', kind: 'Healer', hp: 50, heal: 15, every: 3.0 },
    king: { name: 'Dust King', kind: 'Boss', hp: 600, hit: 28, every: 1.8, boss: 1, storm: 24, stormEvery: 8 }
  };
  var CHARMS = {
    light: { name: 'Night Light', says: 'A flash: 70 to every foe, all stunned 2 s' },
    bottle: { name: 'Warm Bottle', says: 'All heroes heal 60 and get a 30 shield' }
  };
  // hp, hit: each stage's foe HP and foe hit scale (tuned with tools/pipparade-sim.js).
  var STAGES = [
    { name: 'Hallway', hp: 1.4, hit: 1.95, waves: [['bunny'], ['bunny', 'bunny']] },
    { name: 'Kitchen', hp: 1.1, hit: 1.68, waves: [['bunny', 'flicker'], ['bunny', 'lid'], ['bunny', 'flicker', 'flicker']] },
    { name: 'Bathroom', hp: 1.2, hit: 1.85, waves: [['lid', 'medic'], ['bunny', 'flicker', 'medic'], ['lid', 'lid']] },
    { name: 'Stairs', hp: 1.2, hit: 1.58, waves: [['bunny', 'bunny', 'flicker'], ['lid', 'flicker', 'medic'], ['lid', 'bunny', 'medic']] },
    { name: 'Attic', hp: 1, hit: 1.17, waves: [['bunny', 'flicker'], ['lid', 'medic'], ['king']] }
  ];

  function rnd(S) { // mulberry32, state kept in S.r so a save resumes the same run
    var t = (S.r = (S.r + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function newRun(stage, charm, seed) {
    var S = { v: 1, stage: stage, charm: CHARMS[charm] ? charm : 'light', seed: seed >>> 0, r: seed | 0, t: 0, wave: 0, phase: 'walk', walk: WALK,
      heroes: ORDER.map(function (id) { return { id: id, hp: HEROES[id].hp, max: HEROES[id].hp, sh: 0, shT: 0, cd: HEROES[id].every * (0.5 + ORDER.indexOf(id) * 0.2), down: 0 }; }),
      foes: [], uid: 0, lane: [], spawn: 0, meter: 0, fell: 0, chains: [0, 0, 0, 0], stars: 0, fx: [] };
    return S;
  }
  function up(S) { return S.heroes.filter(function (h) { return !h.down; }); }
  function live(S) { return S.foes.filter(function (f) { return f.hp > 0; }); }
  function hero(S, id) { for (var i = 0; i < S.heroes.length; i++) if (S.heroes[i].id === id) return S.heroes[i]; return null; }
  function addFoe(S, kind) {
    var d = FOES[kind], st = STAGES[S.stage], hp = Math.round(d.hp * st.hp);
    S.foes.push({ uid: ++S.uid, kind: kind, hp: hp, max: hp, cd: d.every * (0.6 + rnd(S) * 0.5), stun: 0, lid: d.lid ? 1 : 0, storm: d.stormEvery || 0, calls: 0 });
  }
  function hitFoe(S, f, n, crack, auto) {
    if (!f || f.hp <= 0) return;
    if (f.lid && crack) { f.lid = 0; S.fx.push({ k: 'lid', u: f.uid }); }
    if (f.lid) n = Math.ceil(n / 2);
    f.hp = Math.max(0, f.hp - n);
    S.fx.push({ k: 'hit', u: f.uid, n: n, auto: auto ? 1 : 0 });
    if (f.hp === 0) S.fx.push({ k: 'down', u: f.uid });
    var d = FOES[f.kind];
    if (d.boss && f.hp > 0) { // calls a Dust Bunny at 2/3 and 1/3 HP
      var want = f.hp <= f.max / 3 ? 2 : f.hp <= f.max * 2 / 3 ? 1 : 0;
      while (f.calls < want) { f.calls++; addFoe(S, 'bunny'); S.fx.push({ k: 'call', u: S.uid }); }
    }
  }
  function hitHero(S, h, n) {
    if (!h || h.down) return;
    n = Math.round(n * STAGES[S.stage].hit * rage(S));
    var soak = Math.min(h.sh, n); h.sh -= soak; n -= soak;
    h.hp = Math.max(0, h.hp - n);
    S.fx.push({ k: 'hurt', h: h.id, n: n, soak: soak });
    if (h.hp === 0) {
      h.down = 1; h.sh = 0; S.fell++;
      S.lane = S.lane.filter(function (c) { return c !== h.id; });
      S.fx.push({ k: 'fall', h: h.id });
    }
  }
  // A long wave makes foes angry: +20% foe hits for each 30 s in one wave (stops a wave that never ends).
  function rage(S) { return 1 + 0.2 * Math.floor((S.waveT || 0) / RAGE); }
  function heal(S, h, n) { if (!h || h.down) return; var g = Math.min(n, h.max - h.hp); h.hp += g; S.fx.push({ k: 'heal', h: h.id, n: g }); }
  function shield(S, h, n) { if (!h || h.down) return; h.sh = Math.max(h.sh, n); h.shT = SHIELD_T; S.fx.push({ k: 'shield', h: h.id, n: n }); }
  function front(S) { return live(S)[0] || null; }
  function back(S) { var l = live(S); return l[l.length - 1] || null; }
  function frontHero(S) { return up(S)[0] || null; }
  function mostHurt(list) {
    var b = null; list.forEach(function (x) { if (x.hp < x.max && (!b || x.hp / x.max < b.hp / b.max)) b = x; }); return b;
  }

  // Same colour side by side join into chains of up to 3, from the left.
  function groups(lane) {
    var out = [], i = 0;
    while (i < lane.length) {
      var n = 1; while (n < 3 && lane[i + n] === lane[i]) n++;
      out.push({ c: lane[i], at: i, n: n }); i += n;
    }
    return out;
  }
  function groupAt(lane, i) { var g = groups(lane); for (var k = 0; k < g.length; k++) if (i >= g[k].at && i < g[k].at + g[k].n) return g[k]; return null; }

  function cast(S, id, n) {
    var l, i;
    S.fx.push({ k: 'skill', h: id, n: n, name: HEROES[id].skills[n - 1] });
    if (id === 'pip') {
      if (n === 1) hitFoe(S, front(S), 18);
      else if (n === 2) { hitFoe(S, front(S), 28); up(S).forEach(function (h) { shield(S, h, 20); }); }
      else { var f = front(S); hitFoe(S, f, 55, 1); if (f && f.hp > 0) f.stun = Math.max(f.stun, 2.5); }
    } else if (id === 'peg') {
      if (n === 1) hitFoe(S, back(S), 22);
      else if (n === 2) { l = live(S).slice(-2).reverse(); hitFoe(S, l[0], 18); hitFoe(S, l[1] || l[0], 18); }
      else for (i = 0; i < 4; i++) live(S).forEach(function (f) { hitFoe(S, f, 14, i === 0); });
    } else {
      if (n === 1) heal(S, mostHurt(up(S)), 25);
      else if (n === 2) up(S).forEach(function (h) { heal(S, h, 10); shield(S, h, 25); });
      else {
        up(S).forEach(function (h) { heal(S, h, 45); });
        var dn = S.heroes.filter(function (h) { return h.down; })[0];
        if (dn) { dn.down = 0; dn.hp = Math.round(dn.max * 0.3); dn.cd = HEROES[dn.id].every; S.fx.push({ k: 'wake', h: dn.id }); }
      }
    }
  }
  function tap(S, i) {
    if (S.phase !== 'fight' && S.phase !== 'walk') return null;
    var g = groupAt(S.lane, i);
    if (!g || hero(S, g.c).down) return null;
    S.lane.splice(g.at, g.n);
    S.meter = Math.min(METER, S.meter + GAIN[g.n]);
    S.chains[g.n]++;
    cast(S, g.c, g.n);
    check(S);
    return g;
  }
  function useCharm(S) {
    if (S.meter < METER || S.phase !== 'fight') return false;
    S.meter = 0;
    S.fx.push({ k: 'charm', c: S.charm });
    if (S.charm === 'light') live(S).forEach(function (f) { hitFoe(S, f, 70); if (f.hp > 0) f.stun = Math.max(f.stun, 2); });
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
        S.stars = 1 + (all ? 1 : 0) + (all && hp / mx >= 0.6 ? 1 : 0);
        S.fx.push({ k: 'won', stars: S.stars });
      } else { S.wave++; S.phase = 'walk'; S.walk = WALK; S.fx.push({ k: 'clear' }); }
    }
  }
  function tick(S) {
    var dt = TICK, i;
    S.t = Math.round((S.t + dt) * 10) / 10;
    S.heroes.forEach(function (h) { if (h.sh && (h.shT -= dt) <= 0) { h.sh = 0; h.shT = 0; } });
    if (S.phase === 'walk') {
      if ((S.walk -= dt) <= 0) {
        S.phase = 'fight'; S.spawn = 0; S.waveT = 0;
        STAGES[S.stage].waves[S.wave].forEach(function (k) { addFoe(S, k); });
        S.fx.push({ k: 'wave', w: S.wave });
      }
      return;
    }
    if (S.phase !== 'fight') return;
    S.waveT = Math.round(((S.waveT || 0) + dt) * 10) / 10;
    if ((S.spawn += dt) >= SPAWN - 1e-9) {
      S.spawn = 0;
      var pool = up(S).map(function (h) { return h.id; });
      if (S.lane.length < LANE && pool.length) S.lane.push(pool[Math.floor(rnd(S) * pool.length)]);
    }
    up(S).forEach(function (h) {
      if ((h.cd -= dt) <= 0) { h.cd += HEROES[h.id].every; var f = h.id === 'peg' ? back(S) : front(S); if (f) { hitFoe(S, f, HEROES[h.id].hit, 0, 1); S.fx.push({ k: 'auto', h: h.id }); } }
    });
    var fs = live(S);
    for (i = 0; i < fs.length; i++) {
      var f = fs[i], d = FOES[f.kind];
      if (f.hp <= 0) continue;
      if (f.stun > 0) { f.stun = Math.max(0, f.stun - dt); continue; }
      if (d.boss) {
        f.storm -= dt;
        if (f.storm <= 2 && !f.warn) { f.warn = 1; S.fx.push({ k: 'warn', u: f.uid }); }
        if (f.storm <= 0) { f.storm += d.stormEvery; f.warn = 0; S.fx.push({ k: 'storm', u: f.uid }); up(S).forEach(function (h) { hitHero(S, h, d.storm); }); }
      }
      if ((f.cd -= dt) > 0) continue;
      f.cd += d.every;
      S.fx.push({ k: 'act', u: f.uid });
      if (d.heal) { var m = mostHurt(live(S).filter(function (x) { return x !== f; })); if (m) { var hn = Math.round(d.heal * STAGES[S.stage].hp); m.hp = Math.min(m.max, m.hp + hn); S.fx.push({ k: 'fheal', u: m.uid, n: hn }); } }
      else if (d.far) { var u = up(S); hitHero(S, u[Math.floor(rnd(S) * u.length)], d.hit); }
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
    return !!S && S.v === 1 && STAGES[S.stage] && Array.isArray(S.heroes) && S.heroes.length === 3 && Array.isArray(S.lane) && Array.isArray(S.foes) &&
      ['walk', 'fight', 'won', 'lost'].indexOf(S.phase) >= 0 && S.lane.length <= LANE;
  }
  // The skill a tap at lane slot i would fire: { c, n, name } or null.
  function preview(S, i) { var g = groupAt(S.lane, i); return g ? { c: g.c, n: g.n, at: g.at, name: HEROES[g.c].skills[g.n - 1] } : null; }

  var PQ = { TICK: TICK, LANE: LANE, SPAWN: SPAWN, METER: METER, GAIN: GAIN, HEROES: HEROES, ORDER: ORDER, FOES: FOES, CHARMS: CHARMS, STAGES: STAGES,
    RAGE: RAGE, rage: rage, newRun: newRun, step: step, tick: tick, tap: tap, useCharm: useCharm, groups: groups, groupAt: groupAt, preview: preview, valid: valid, up: up, live: live, hero: hero };
  if (typeof module !== 'undefined' && module.exports) module.exports = PQ; else root.PQ = PQ;
})(this);
