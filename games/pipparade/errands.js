// Pip Parade Errands (v1.187.0; design offline-apps-design/pipparade/cq-mechanics, section 3.5). No DOM, no clock.
// Up to SLOTS small goals at a time; a done one gives XP to a named hero (often a bench hero) or dust when taken. Slot 0 is the
// world's errand: 3 steps that walk to that world's boss answer (WORLD[w]). The others are random goals (KINDS).
// save.err = { list: [errand], wq: { w: step 0-3 } }. errand = { k, n, have, rw: { h, xp } | { dust }, w?, step?, st?, h?, sk? }.
// PQErr.fix(err, ctx) cleans an old or junk save and fills empty slots; PQErr.count(err, S, won) adds a finished run;
// PQErr.take(err, i, save, ctx, rnd) gives the reward and refills; PQErr.skip(err, i, ctx, rnd) swaps a random one.
// ctx = { open: [hero ids], level(id), skOpen(id, k), stars(i), world: w }. Opens after 1.2 is won (OPEN_AT).
(function (root) {
  'use strict';
  var SLOTS = 3, OPEN_AT = 1;
  // The world's errand: win stages x.3, x.4, x.5 with this hero (and skill, once it is open). Rewards per step.
  var WORLD = [{ h: 'pip', sk: 1 }, { h: 'zap', sk: 1 }, { h: 'nip', sk: 0 }, { h: 'tuff', sk: 0 }, { h: 'peg', sk: 0 }];
  var STEP_RW = [{ xp: 30 }, { xp: 40 }, { xp: 60, dust: 4 }];
  // Random goals: n is the count asked; per: what one counts (from the run). Rewards: xp to a hero, or dust.
  var KINDS = {
    three: { n: [4, 6], says: 'Fire {n} 3-chains with {h}', xp: 25 },
    relay: { n: [3, 5], says: 'Fire {n} Relays', xp: 30 },
    guard: { n: [3, 5], says: 'Guard {n} big hits', dust: 2 },
    tick: { n: [8, 12], says: 'Slow big hits {n} s in all', dust: 3 },
    clean: { n: [3, 5], says: 'Clean {n} statuses', xp: 25 },
    win: { n: [1, 1], says: 'Win {st} with {h}', xp: 30 }
  };
  var NAMES = { tuff: 'Tuff', pip: 'Pip', nip: 'Nip', peg: 'Peg', zap: 'Zap', brew: 'Brew' };
  var SKN = { pip: ['Bash', 'Guard', 'Slam'], zap: ['Spark', 'Bolt', 'Frost'], nip: ['Snip', 'Trip', 'Shadow'], tuff: ['Poke', 'Wall', 'Taunt'], peg: ['Shot', 'Volley', 'Rain'], brew: ['Sip', 'Bubble', 'Brew Up'] };
  function code(st) { return (Math.floor(st / 5) + 1) + '.' + (st % 5 + 1); }
  function blank() { return { list: [], wq: {} }; }
  function isOpen(ctx) { return ctx.stars(OPEN_AT) > 0; }
  // The bench hero with the lowest level gets the XP (catch-up); the party's lowest if all are in the party.
  function xpTo(ctx, rnd) { var o = ctx.open.slice().sort(function (a, b) { return ctx.level(a) - ctx.level(b) || (rnd() < 0.5 ? -1 : 1); }); return o[0] || 'pip'; }
  function worldErr(err, ctx) {
    var w = ctx.world, q = WORLD[w], step = err.wq[w] | 0;
    if (!q || step >= 3 || ctx.open.indexOf(q.h) < 0) return null;
    var st = w * 5 + 2 + step, rw = STEP_RW[step];
    var sk = !ctx.skOpen || ctx.skOpen(q.h, q.sk) ? q.sk : null; // the skill only once the hero's level opens it
    return { k: 'win', w: w, step: step, st: st, h: q.h, sk: sk, n: 1, have: 0, rw: { h: q.h, xp: rw.xp, dust: rw.dust || 0 } };
  }
  function randErr(ctx, rnd, avoid) {
    var ks = Object.keys(KINDS).filter(function (k) { return avoid.indexOf(k) < 0; }); if (!ks.length) ks = Object.keys(KINDS);
    var k = ks[Math.floor(rnd() * ks.length)], d = KINDS[k], n = d.n[0] + Math.floor(rnd() * (d.n[1] - d.n[0] + 1));
    var e = { k: k, n: n, have: 0 }, to = xpTo(ctx, rnd);
    if (k === 'three') e.h = ctx.open[Math.floor(rnd() * ctx.open.length)] || 'pip';
    if (k === 'win') { var top = 0; for (var i = 0; i < 25; i++) if (ctx.stars(i)) top = i; e.st = Math.max(0, top - Math.floor(rnd() * 3)); e.h = to; }
    e.rw = d.dust ? { dust: d.dust } : { h: e.h && k === 'three' ? e.h : to, xp: d.xp };
    return e;
  }
  function valid(e) {
    return !!e && typeof e === 'object' && !!KINDS[e.k] && e.n > 0 && e.n < 100 && e.have >= 0 && !!e.rw && (e.rw.dust > 0 || (NAMES[e.rw.h] && e.rw.xp > 0)) &&
      (e.k !== 'three' || !!NAMES[e.h]) && (e.k !== 'win' || (e.st >= 0 && e.st < 25 && (!e.h || !!NAMES[e.h])));
  }
  // An old save (no err) or junk: a clean list; empty slots filled once Errands are open. Slot 0 follows the current world.
  function fix(err, ctx, rnd) {
    var o = blank();
    if (err && typeof err === 'object') {
      if (Array.isArray(err.list)) o.list = err.list.filter(valid).slice(0, SLOTS).map(function (e) { var c = JSON.parse(JSON.stringify(e)); c.have = Math.min(c.n, c.have | 0); return c; });
      if (err.wq && typeof err.wq === 'object') for (var w = 0; w < 5; w++) { var s = err.wq[w] | 0; if (s > 0) o.wq[w] = Math.min(3, s); }
    }
    return fill(o, ctx, rnd);
  }
  function fill(err, ctx, rnd) {
    if (!ctx || !isOpen(ctx)) return err;
    rnd = rnd || Math.random;
    // the world errand: one at a time, for the world on screen. Another world's open one gives way (its step is kept in wq); a done one waits to be taken.
    err.list = err.list.filter(function (e) { return e.w == null || e.w === ctx.world || done(e); });
    if (!err.list.some(function (e) { return e.w != null; })) { var we = worldErr(err, ctx); if (we) err.list.unshift(we); }
    while (err.list.length > SLOTS) err.list.pop();
    while (err.list.length < SLOTS) err.list.push(randErr(ctx, rnd, err.list.map(function (e) { return e.k; })));
    return err;
  }
  // A finished run (won or lost) adds to every errand. Wins count only for their stage, hero and skill.
  function count(err, S, won) {
    if (!err || !S) return [];
    var got = [];
    err.list.forEach(function (e, i) {
      if (e.have >= e.n) return;
      var add = 0;
      if (e.k === 'three') add = (S.three && S.three[e.h]) | 0;
      else if (e.k === 'relay') add = S.relays | 0;
      else if (e.k === 'guard') add = S.blocks | 0;
      else if (e.k === 'tick') add = Math.floor(S.ticked || 0);
      else if (e.k === 'clean') add = S.cleans | 0;
      else if (e.k === 'win') add = won && S.stage === e.st && (!e.h || S.party.indexOf(e.h) >= 0) && (e.sk == null || (S.sk[e.h] | 0) === e.sk) ? 1 : 0;
      if (add) { e.have = Math.min(e.n, e.have + add); if (e.have >= e.n) got.push(i); }
    });
    return got;
  }
  function done(e) { return e.have >= e.n; }
  // Take a done errand: XP to its hero (save.heroes[h].xp) and dust (save.gear.dust); a world step moves on. Returns the reward.
  function take(err, i, save, ctx, rnd) {
    var e = err.list[i]; if (!e || !done(e)) return null;
    if (e.rw.h && e.rw.xp && save.heroes && save.heroes[e.rw.h]) save.heroes[e.rw.h].xp += e.rw.xp;
    if (e.rw.dust && save.gear) save.gear.dust = (save.gear.dust | 0) + e.rw.dust;
    if (e.w != null) err.wq[e.w] = Math.min(3, (err.wq[e.w] | 0) + 1);
    err.list.splice(i, 1);
    fill(err, ctx, rnd);
    return e.rw;
  }
  // Skip: a random errand is swapped for a new one at once (the world errand stays).
  function skip(err, i, ctx, rnd) {
    var e = err.list[i]; if (!e || e.w != null) return false;
    err.list.splice(i, 1); fill(err, ctx, rnd); return true;
  }
  // The words on a card: { goal, short, reward }.
  function text(e) {
    var d = KINDS[e.k], sk = e.sk != null && SKN[e.h] ? ' ' + SKN[e.h][e.sk] : '';
    var g = d.says.replace('{n}', e.n).replace('{st}', code(e.st)).replace('{h}', NAMES[e.h] ? NAMES[e.h] + (e.k === 'win' ? sk : '') : '');
    var sh = e.k === 'three' ? e.n + ' 3-chains: ' + NAMES[e.h] : e.k === 'relay' ? e.n + ' Relays' : e.k === 'guard' ? 'Guard ' + e.n + ' big hits' : e.k === 'tick' ? 'Slow big hits ' + e.n + ' s' : e.k === 'clean' ? 'Clean ' + e.n : 'Win ' + code(e.st) + (NAMES[e.h] ? ': ' + NAMES[e.h] + sk : '');
    var rw = (e.rw.xp ? '+' + e.rw.xp + ' XP ' + NAMES[e.rw.h] : '') + (e.rw.dust ? (e.rw.xp ? ', ' : '+') + e.rw.dust + ' dust' : '');
    return { goal: g, short: sh, reward: rw, prog: e.k === 'tick' ? e.have + ' of ' + e.n + ' s' : e.have + ' of ' + e.n };
  }
  var PQErr = { SLOTS: SLOTS, OPEN_AT: OPEN_AT, WORLD: WORLD, STEP_RW: STEP_RW, KINDS: KINDS, blank: blank, fix: fix, fill: fill, count: count, take: take, skip: skip, done: done, text: text, valid: valid, isOpen: isOpen };
  if (typeof module !== 'undefined' && module.exports) module.exports = PQErr; else root.PQErr = PQErr;
})(this);
