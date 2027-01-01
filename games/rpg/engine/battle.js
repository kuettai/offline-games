// RPG engine part 5: a fight. Start, the order strip (with fast-foe pins, Chill, Haste), one round of actions,
// support and foe-side effects, combos (one foe or every foe), win / lose / run, and the fixed rewards. Shared
// effects live in effects.js, boss part rules (shells, counters, dive, phases, big move, spawn, shield, regrow, survive)
// in parts.js. Targets: 'foe' (the picked one), 'foes' (every foe), 'machines' (every machine foe), 'hero', 'heroes'.
// The fight object is plain JSON so it saves mid-fight.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;
  var clamp = RPG.clamp;

  function foeOf(D, id, uid) {
    var F = D.foes[id];
    var f = { uid: uid, id: id, hp: F.hp, max: F.hp, st: {}, down: false };
    if (RPG.knotsInit) RPG.knotsInit(D, f);   // Knots (engine/knots.js; off unless rules.knots)
    return f;
  }
  // opts: { boss: id } for a boss fight. Hero HP and EN live in the save; per-fight state lives here.
  RPG.startFight = function (D, st, groupId, opts) {
    opts = opts || {};
    st.fightNo = (st.fightNo || 0) + 1;
    var G = D.groups[groupId], b = { group: groupId, boss: G.boss || null, round: 1, no: st.fightNo, uid: 0, foes: [], hs: {}, over: null, log: [], last: null };
    G.foes.forEach(function (f) { b.foes.push(foeOf(D, f, ++b.uid)); });
    st.party.forEach(function (h) { b.hs[h] = {}; });
    b.canRun = !b.boss && !opts.noRun;
    RPG.formsStart(D, b);   // a boss in forms (engine/forms.js)
    RPG.stepsStart(D, st, b); RPG.cheerStart(D, st, b);   // Steps, cheers (engine/steps.js, cheer.js; off for Star)
    return b;
  };
  RPG.liveFoes = function (b) { return b.foes.filter(function (f) { return !f.down; }); };
  RPG.liveHeroes = function (st) { return st.party.filter(function (h) { return !st.heroes[h].down; }); };
  RPG.foeByUid = function (b, uid) { for (var i = 0; i < b.foes.length; i++) if (b.foes[i].uid === uid) return b.foes[i]; return null; };
  // Can a hero act this round (combo check)? Down or Dazed heroes cannot.
  RPG.canAct = function (st, b, h) { return !st.heroes[h].down && !(b.hs[h] && b.hs[h].daze > 0); };
  // Foe stats (with Rust etc. later): from data.
  function fs(D, f) { var F = D.foes[f.id]; return RPG.modStats({ atk: F.atk + (f.atkAdd || 0), def: F.def, aim: F.aim, dodge: F.dodge, will: F.will || 0 }, f.mods); }

  // The strip for a round: the heroes in the order picked, with each fast foe's pin after its set slot.
  // orders: [{ hero, act }] in strip order.
  RPG.fightStrip = function (D, b, orders) {
    var strip = orders.map(function (o) { return { hero: o.hero, act: o.act }; });
    // a hero with a `last` status (Chill) acts after the others
    strip = strip.filter(function (s) { return !RPG.actsLast(D, b, s.hero); }).concat(strip.filter(function (s) { return RPG.actsLast(D, b, s.hero); }));
    var pins = RPG.liveFoes(b).filter(function (f) { return D.foes[f.id].fast && !(f.st.frozen > 0) && RPG.targetable(D, b, f); });
    pins.slice().reverse().forEach(function (f) { strip.splice(Math.min(D.foes[f.id].fast, strip.length), 0, { pin: f.uid }); });
    // Haste: a hasted hero moves one slot left, even past a foe pin (once each)
    var moved = {};
    for (var i = 1; i < strip.length; i++) {
      var x = strip[i];
      if (x.hero && !moved[x.hero] && RPG.isQuick(b, x.hero)) { moved[x.hero] = 1; strip[i] = strip[i - 1]; strip[i - 1] = x; }
    }
    return strip;
  };

  // The picked foe, or the first one that can still be picked (none while a boss dives).
  function alive(D, b, uid) { var f = RPG.foeByUid(b, uid); return RPG.targetable(D, b, f) ? f : RPG.targets(D, b)[0] || null; }
  // The foes a move hits: every foe ('foes'), every machine ('machines'), else the picked one (or the first left).
  function foeList(D, b, target, pick) {
    if (target === 'foes') return RPG.targets(D, b);
    if (target === 'machines') return RPG.targets(D, b).filter(function (f) { return RPG.isMachine(D, f); });
    return [alive(D, b, pick)].filter(Boolean);
  }
  function heroTarget(st, h) { return st.heroes[h] && !st.heroes[h].down ? h : RPG.liveHeroes(st)[0]; }

  function hurtFoe(D, st, b, f, dmg, ev, by) {
    if (f.down || dmg <= 0) return;
    f.hp = Math.max(0, f.hp - dmg);
    if (f.hp === 0) {
      f.down = true;
      var F = D.foes[f.id];
      ev.push({ t: F.part ? 'break' : 'ko', foe: f.uid, by: by });
      if (F.shield) RPG.shieldOff(D, b, ev);
      if (F.core) b.foes.forEach(function (o) { if (!o.down) { o.down = true; o.hp = 0; ev.push({ t: 'ko', foe: o.uid, by: by }); } });
    }
    RPG.partHurt(D, st, b, f, ev);   // ground, dive, phases (engine/parts.js)
  }
  function hurtHero(D, st, b, h, dmg, ev, pierce) {
    var H = st.heroes[h], s = b.hs[h];
    if (H.down) return 0;
    if (s.half > 0 || s.haven > 0) dmg = Math.ceil(dmg / 2);
    if (s.guard && !pierce) dmg = Math.ceil(dmg / 2);
    if (s.cut > 0) dmg = Math.ceil(dmg * (100 - (s.cutPct || 0)) / 100);
    H.hp = Math.max(RPG.noLose(D, b) ? 1 : 0, H.hp - dmg);   // a hold-out: never below 1 HP
    if (H.hp === 0) { H.down = true; s.daze = 0; ev.push({ t: 'down', hero: h }); }
    return dmg;
  }
  function tryStatus(D, r, st, b, h, S, ev, src) {
    var hs = b.hs[h], sd = D.status[S.status];
    if (!sd || st.heroes[h].down || hs.haven > 0 || RPG.gearGuard(D, st, h, S.status)) return;   // Safe Haven or gear `guard`: no status
    var will = RPG.heroStats(D, st, h).will;
    if (r() * 100 < RPG.landPct(S.base, will)) { hs[S.status] = sd.rounds; ev.push({ t: 'status', hero: h, status: S.status, from: src }); }
  }
  function foeStatus(D, r, b, f, S, ev, h) {
    if (f.down || D.foes[f.id].untouchable || !D.status[S.status] || !(r() * 100 < RPG.landPct(S.base, fs(D, f).will))) return;
    f.st[S.status] = D.status[S.status].rounds; ev.push({ t: 'status', foe: f.uid, status: S.status, from: h });
  }
  function debuff(D, b, f, X, ev, h, tech) {
    if (!X.debuff || f.down || D.foes[f.id].untouchable) return;
    RPG.addMods(f, X.debuff, X.rounds || 1);
    ev.push({ t: 'debuff', foe: f.uid, hero: h, tech: tech, mods: RPG.copy(X.debuff), rounds: X.rounds || 1 });
  }

  // A support tech or skill on heroes (heal, EN, cure, raise a fallen hero, buff). target 'heroes' = every hero it can help.
  function support(D, st, b, h, act, T, me, ev, pw) {
    var list;
    if (T.buff === 'cover' && T.all) list = RPG.liveHeroes(st).filter(function (x) { return x !== h; });   // Iron Stance: cover everyone
    else if (T.target === 'heroes') list = st.party.filter(function (x) { return T.raise ? st.heroes[x].down : !st.heroes[x].down; });
    else if (T.raise) { var w = act.target && st.heroes[act.target] && st.heroes[act.target].down ? act.target : st.party.filter(function (x) { return st.heroes[x].down; })[0]; list = w ? [w] : []; }
    else list = [heroTarget(st, act.target || h)];
    if (!list.length) { ev.push({ t: 'skip', hero: h, why: 'none' }); return; }
    if (T.buff === 'cover' && list[0] === h) { ev.push({ t: 'skip', hero: h, why: 'self' }); return; }
    list.forEach(function (th) {
      var tH = st.heroes[th], mx = RPG.heroStats(D, st, th);
      if (T.raise) { tH.down = false; tH.hp = Math.max(1, Math.round(mx.hp * T.raise / 100)); ev.push({ t: 'raise', hero: h, target: th, tech: act.tech, hp: tH.hp }); }
      if (T.heal && RPG.noHeal(D, b, th)) ev.push({ t: 'heal', hero: h, target: th, n: 0, tech: act.tech, hp: tH.hp, shaded: true });   // Shaded: no heals
      else if (T.heal) { var h0 = tH.hp, amt = RPG.healAmount(T.heal, me.lv); if (pw && pw !== 1) amt = Math.round(amt * pw); tH.hp = Math.min(mx.hp, h0 + amt); ev.push({ t: 'heal', hero: h, target: th, n: tH.hp - h0, tech: act.tech, hp: tH.hp }); }
      if (T.en) { var e0 = tH.en; tH.en = Math.min(mx.en, e0 + T.en); ev.push({ t: 'en', hero: h, target: th, n: tH.en - e0, tech: act.tech, en: tH.en }); }
      if (T.cure) RPG.cureHero(D, b, th, T.cure, ev);
      if (T.buff) {
        var s = b.hs[th];
        if (T.buff === 'cover') s.coverBy = h;   // h takes the hits meant for th
        s[T.buff] = T.buff === 'quick' ? (T.rounds || 1) + 1 : T.rounds || 1;   // haste: the next round's strip
        if (T.buff === 'cut') s.cutPct = T.cut;
        if (T.buff === 'def') s.defPct = T.pct;
        ev.push({ t: 'buff', hero: h, target: th, buff: T.buff, tech: act.tech, rounds: T.rounds || 1 });
      }
    });
  }
  // A foe-side skill with no damage: Lull (a non-boss foe may leave), Old Words (a part's shell off), a debuff.
  function foeEffect(D, st, b, r, h, act, T, ev) {
    if (T.powerdown) {   // every machine that is not a boss or an elite powers down and leaves (it pays its EXP)
      var off = foeList(D, b, T.target || 'machines').filter(function (o) { return RPG.canSendOff(D, o); });
      ev.push({ t: 'powerdown', hero: h, tech: act.tech, n: off.length });
      off.forEach(function (o) { o.down = true; o.hp = 0; o.left = true; ev.push({ t: 'ko', foe: o.uid, by: h, left: true }); });
      return;
    }
    var f = alive(D, b, act.target);
    if (!f) { ev.push({ t: 'skip', hero: h, why: 'dive' }); return; }
    if (T.peek) { var sc = RPG.scanFoe(D, b, f); ev.push(Object.assign({ t: 'peek', hero: h, foe: f.uid, tech: act.tech }, sc)); return; }
    if (T.leave) {
      if (!RPG.canSendOff(D, f)) { ev.push({ t: 'sleep', hero: h, foe: f.uid, tech: act.tech, ok: false, why: 'boss' }); return; }
      var ok = r() * 100 < T.leave;
      ev.push({ t: 'sleep', hero: h, foe: f.uid, tech: act.tech, ok: ok });
      if (ok) { f.down = true; f.hp = 0; f.left = true; ev.push({ t: 'ko', foe: f.uid, by: h, left: true }); }
      return;
    }
    if (T.unshell) {
      if (!RPG.hasShell(D, f)) { ev.push({ t: 'unshell', hero: h, foe: f.uid, tech: act.tech, ok: false }); return; }
      f.st.unshell = T.unshell;
      ev.push({ t: 'unshell', hero: h, foe: f.uid, tech: act.tech, ok: true, rounds: T.unshell });
      return;
    }
    debuff(D, b, f, T, ev, h, act.tech);
  }

  // A hero's one action. Returns nothing; pushes events. Steps, Surge and Shaded (engine/steps.js) wrap it: sp is
  // null for Star Crew, else { act, n, kind, pw, mult } (extra hits, x power, x Shaded damage).
  function heroAct(D, st, b, r, h, act, ev) {
    var sp = RPG.stepsBefore(D, st, b, h, act, ev);
    if (sp) act = sp.act;
    heroAct0(D, st, b, r, h, act, ev, sp);
    RPG.stepsAfter(D, st, b, h, act, ev);
  }
  function heroAct0(D, st, b, r, h, act, ev, sp) {
    var H = st.heroes[h], hs = b.hs[h], me = RPG.heroStats(D, st, h);
    var xh = sp && sp.kind === 'hits' ? sp.n : 0, pw = sp ? sp.pw : 1, sm = sp ? sp.mult : 1;
    if (H.down) return;
    if (hs.daze > 0) { hs.daze--; ev.push({ t: 'skip', hero: h, why: 'daze' }); return; }
    var T = act.tech && D.techs[act.tech], f, d;
    if (act.type === 'guard') { ev.push({ t: 'guard', hero: h }); return; }
    if (act.type === 'run') { b.over = 'run'; ev.push({ t: 'run', hero: h }); return; }
    if (act.type === 'item') {
      var I = D.items[act.item], tg = act.target && st.heroes[act.target] ? act.target : h;
      if (!I || !(st.items[act.item] > 0)) { ev.push({ t: 'skip', hero: h, why: 'none' }); return; }
      if (I.breaks) {   // a fight key item (kept): breaks the boss's shield part at once
        if (!RPG.breakShield(D, b, act.item, ev, h)) ev.push({ t: 'skip', hero: h, why: 'none' });
        return;
      }
      st.items[act.item]--;
      var tH = st.heroes[tg];
      if (tH.down && !I.raise) { ev.push({ t: 'skip', hero: h, why: 'down' }); st.items[act.item]++; return; }
      if (I.raise && tH.down) { tH.down = false; tH.hp = I.raise === true ? 1 : Math.max(1, Math.round(RPG.heroStats(D, st, tg).hp * I.raise / 100)); }
      if (I.heal && RPG.noHeal(D, b, tg)) { ev.push({ t: 'heal', hero: h, target: tg, n: 0, item: act.item, hp: tH.hp, shaded: true }); return; }
      if (I.heal) { var mx = RPG.heroStats(D, st, tg).hp, before = tH.hp; tH.hp = Math.min(mx, tH.hp + I.heal); ev.push({ t: 'heal', hero: h, target: tg, n: tH.hp - before, item: act.item, hp: tH.hp }); }
      if (I.en) { var me2 = RPG.heroStats(D, st, tg).en, e0 = tH.en; tH.en = Math.min(me2, tH.en + I.en); ev.push({ t: 'en', hero: h, target: tg, n: tH.en - e0, item: act.item, en: tH.en }); }
      if (I.cure) RPG.cureHero(D, b, tg, I.cure, ev);
      return;
    }
    if ((act.type === 'tech' || act.type === 'skill') && T) {
      if (act.type === 'tech' && RPG.quietNow(b, h)) { ev.push({ t: 'skip', hero: h, why: 'quiet' }); return; }
      if (T.cost && H.en < T.cost) { ev.push({ t: 'skip', hero: h, why: 'en' }); return; }
      if (T.uses && !(H.uses[act.tech] > 0)) { ev.push({ t: 'skip', hero: h, why: 'uses' }); return; }
      if (T.cost) { H.en -= T.cost; ev.push({ t: 'spend', hero: h, en: H.en }); }
      if (T.uses) H.uses[act.tech]--;
      if (T.calm === true) { RPG.calmAct(D, st, b, h, act, ev); if (!(T.heal || T.cure || T.buff || T.raise || T.en)) return; }   // Calm Step, Hold Fast
      if (T.heal || T.cure || T.buff || T.raise || T.en) { support(D, st, b, h, act, T, me, ev, pw); return; }
      if (T.leave || T.unshell || T.peek || T.powerdown || (T.debuff && !T.power && !T.hits)) { foeEffect(D, st, b, r, h, act, T, ev); return; }
      if (act.type === 'tech' || (T.power && !T.hits && !T.mult)) {
        // tech damage (never misses); a skill with power and no hits works the same (Overload). A skill with power AND
        // hits (Cannon) hits like a skill; its power counts in combos only.
        var list = foeList(D, b, T.target, act.target);
        if (!list.length) { ev.push({ t: 'skip', hero: h, why: T.target === 'machines' ? 'nomachine' : 'dive' }); return; }
        list.forEach(function (tf) {
          if (tf.down) return;
          var cut = RPG.dmgFactor(D, b, tf);
          d = D.foes[tf.id].untouchable ? 0 : Math.max(1, Math.round(RPG.techDamage(T.power, me.lv, RPG.elemMult(D.foes[tf.id].el, T.el)) * cut * pw * sm));
          var te = { t: 'tech', hero: h, foe: tf.uid, tech: act.tech, dmg: d, el: T.el };
          if (D.foes[tf.id].untouchable) te.immune = true;
          if (cut < 1) te.shield = true;
          ev.push(te);
          hurtFoe(D, st, b, tf, d, ev, h);
          te.hp = tf.hp;
          if (d > 0) RPG.knotHit(D, st, b, h, tf, RPG.hitKinds(D, st, h, act.tech), ev);
          if (T.status) foeStatus(D, r, b, tf, T, ev, h);
          debuff(D, b, tf, T, ev, h, act.tech);
        });
        return;
      }
      // a skill that hits: `hits` plain hits at `mult`, each can miss unless T.sure; target 'foes' hits every foe up
      var all = T.target === 'foes' || T.target === 'machines' ? foeList(D, b, T.target) : null;
      if (all && !all.length) { ev.push({ t: 'skip', hero: h, why: T.target === 'machines' ? 'nomachine' : 'dive' }); return; }
      if (!all && !alive(D, b, act.target)) { ev.push({ t: 'skip', hero: h, why: 'dive' }); return; }
      for (var k = 0; k < (all ? all.length : (T.hits || 1) + xh); k++) {
        f = all ? all[k] : alive(D, b, act.target);
        if (!f) return;
        if (f.down) continue;
        plainHit(D, st, b, r, h, me, f, (T.mult || 1) * sm, ev, act.tech, T.sure);
        if (T.status) foeStatus(D, r, b, f, T, ev, h);
        debuff(D, b, f, T, ev, h, act.tech);
      }
      return;
    }
    f = alive(D, b, act.target);
    if (!f) { ev.push({ t: 'skip', hero: h, why: 'dive' }); return; }
    for (var j = 0; j <= xh && f; j++) { plainHit(D, st, b, r, h, me, f, sm, ev, null); f = alive(D, b, act.target); }   // Steps: +1 Hit each
  }
  function plainHit(D, st, b, r, h, me, f, mult, ev, tech, sure) {
    var F = D.foes[f.id], ft = fs(D, f), res, sh = RPG.hitShell(D, f, mult, ft.def);
    if (F.untouchable) { ev.push({ t: 'hit', hero: h, foe: f.uid, dmg: 0, immune: true, tech: tech, hp: f.hp }); return; }
    mult = sh.mult; ft.def = sh.def;
    if (sh.shrug) { ev.push({ t: 'hit', hero: h, foe: f.uid, dmg: 0, shrug: true, tech: tech, hp: f.hp }); RPG.counterHit(D, st, b, r, h, f, ev); return; }
    res = sure ? { hit: true, crit: false, dmg: Math.max(1, Math.round(RPG.hitDamage(me.atk, ft.def, false) * mult)) } : RPG.rollHit(r, me, ft, mult, tech && D.techs[tech] && D.techs[tech].hit);
    var pm = F.hitMult != null ? F.hitMult : F.plainMult;   // plain hits (and hitting skills) only; techs and combos full
    if (pm != null && res.hit) res.dmg = Math.max(1, Math.round(res.dmg * pm));
    var cut = RPG.dmgFactor(D, b, f);
    if (res.hit && cut !== 1) res.dmg = Math.max(1, Math.round(res.dmg * cut));
    var he = { t: 'hit', hero: h, foe: f.uid, dmg: res.dmg, crit: res.crit, miss: !res.hit, tech: tech };
    if (res.hit && cut < 1) he.shield = true;
    ev.push(he);
    if (res.hit) hurtFoe(D, st, b, f, res.dmg, ev, h);
    he.hp = f.hp;
    if (res.hit) RPG.knotHit(D, st, b, h, f, RPG.hitKinds(D, st, h, tech), ev);   // a weak hit cuts a Knot (engine/knots.js)
    if (res.hit) RPG.counterHit(D, st, b, r, h, f, ev);
  }
  function comboAct(D, st, b, r, run, C, cid, ev) {
    var lead = run[0], tgt = null, power = 0, lv = 1, el = null;
    run.forEach(function (s) {
      var T = D.techs[s.act.tech], H = st.heroes[s.hero];
      if (T.cost) { H.en -= T.cost; ev.push({ t: 'spend', hero: s.hero, en: H.en }); }
      if (T.uses) H.uses[s.act.tech]--;
      if (T.power) { power += T.power; lv = Math.max(lv, st.heroes[s.hero].lv); el = el || T.el; if (s.act.target != null && tgt == null) tgt = s.act.target; }
    });
    if (tgt == null) tgt = lead.act.target;
    if (C.power) { power = C.power; lv = Math.max.apply(null, run.map(function (x) { return st.heroes[x.hero].lv; })); }   // a set power (Dawn Break)
    var first = !st.book[cid], heroes = run.map(function (x) { return x.hero; });
    st.book[cid] = true;
    if (C.effect === 'haven') {   // heal every hero (C.heal at the run's top level), then half damage and no status
      var top = Math.max.apply(null, run.map(function (x) { return st.heroes[x.hero].lv; }));
      ev.push({ t: 'combo', id: cid, heroes: heroes, first: first, haven: true });
      RPG.liveHeroes(st).forEach(function (x) {
        var mx = RPG.heroStats(D, st, x).hp, H0 = st.heroes[x], h0 = H0.hp;
        H0.hp = Math.min(mx, h0 + RPG.healAmount(C.heal || 0, top));
        b.hs[x].haven = (C.rounds || 1) + 1;   // this round and the next C.rounds
        ev.push({ t: 'heal', hero: lead.hero, target: x, n: H0.hp - h0, combo: cid, hp: H0.hp });
      });
      return;
    }
    if (C.effect === 'renew') {   // every hero: full heal (C.heal 'full' or a heal power), EN +C.en, DEF +C.def% for C.rounds
      var tl = Math.max.apply(null, run.map(function (x) { return st.heroes[x.hero].lv; }));
      ev.push({ t: 'combo', id: cid, heroes: heroes, first: first, green: true });
      RPG.liveHeroes(st).forEach(function (x) {
        var ms = RPG.heroStats(D, st, x), H1 = st.heroes[x], hp0 = H1.hp, en0 = H1.en;
        H1.hp = C.heal === 'full' ? ms.hp : Math.min(ms.hp, hp0 + RPG.healAmount(C.heal || 0, tl));
        H1.en = Math.min(ms.en, en0 + (C.en || 0));
        b.hs[x].def = (C.rounds || 1) + 1; b.hs[x].defPct = C.def || 0;   // this round and the next C.rounds
        ev.push({ t: 'heal', hero: lead.hero, target: x, n: H1.hp - hp0, combo: cid, hp: H1.hp });
        if (H1.en > en0) ev.push({ t: 'en', hero: lead.hero, target: x, n: H1.en - en0, combo: cid, en: H1.en });
        ev.push({ t: 'buff', hero: lead.hero, target: x, buff: 'def', combo: cid, rounds: C.rounds || 1 });
      });
      return;
    }
    if (C.effect === 'sleep') {   // every foe but a boss, a part or an elite falls asleep and leaves (it pays its EXP)
      var off = RPG.targets(D, b).filter(function (o) { return RPG.canSendOff(D, o); });
      ev.push({ t: 'combo', id: cid, heroes: heroes, first: first, sleep: off.length });
      off.forEach(function (o) { o.down = true; o.hp = 0; o.left = true; ev.push({ t: 'ko', foe: o.uid, by: lead.hero, left: true }); });
      return;
    }
    var f = alive(D, b, tgt);
    if (C.target === 'machines' && !RPG.isMachine(D, f)) f = foeList(D, b, 'machines')[0] || null;
    if (!f) { ev.push({ t: 'skip', hero: lead.hero, why: C.target === 'machines' ? 'nomachine' : 'dive' }); return; }
    // area 'all' / target 'foes': every foe and part that can be picked, the picked one first; 'machines': every machine
    var wide = C.area === 'all' || C.all || C.target === 'foes' || C.target === 'machines';
    var boost = 1 + RPG.comboGear(D, st, heroes) / 100;   // gear with `combo` (Sunstone): combo damage +N%
    var list = wide ? [f].concat(foeList(D, b, C.target === 'machines' ? 'machines' : 'foes').filter(function (o) { return o !== f; })) : [f];
    list.forEach(function (tf, i) {
      if (tf.down) return;
      var cut = RPG.dmgFactor(D, b, tf), immune = D.foes[tf.id].untouchable;
      var d = immune ? 0 : Math.max(1, Math.round(RPG.techDamage(power, lv, RPG.elemMult(D.foes[tf.id].el, el)) * (C.mult || 1) * cut * boost));
      var ce = i === 0 ? { t: 'combo', id: cid, heroes: heroes, foe: tf.uid, dmg: d, first: first } : { t: 'area', id: cid, foe: tf.uid, dmg: d };
      if (immune) ce.immune = true;
      if (cut < 1) ce.shield = true;
      ev.push(ce);
      hurtFoe(D, st, b, tf, d, ev, lead.hero);
      ce.hp = tf.hp;
      if (C.status) foeStatus(D, r, b, tf, C, ev, lead.hero);
      debuff(D, b, tf, C, ev, lead.hero, null);
      // frozen for the rest of this round and the next C.rounds rounds
      if (C.effect === 'freeze' && !tf.down && !immune) { tf.st.frozen = (C.rounds || 2) + 1; ev.push({ t: 'status', foe: tf.uid, status: 'frozen', from: lead.hero }); }
    });
    if (C.breaks === 'shield' || C.effect === 'unshield') RPG.breakShield(D, b, cid, ev, lead.hero);   // Rust Breaker, Dawn Break: the shield falls
  }
  function foeAct(D, st, b, r, f, ev) {
    if (f.down || b.over) return;
    var F = D.foes[f.id];
    if (F.part && RPG.diving(D, b)) { ev.push({ t: 'skip', foe: f.uid, why: 'dive' }); return; }
    if (f.st.frozen > 0) { ev.push({ t: 'skip', foe: f.uid, why: 'frozen' }); return; }
    if (f.st.daze > 0) { f.st.daze--; ev.push({ t: 'skip', foe: f.uid, why: 'daze' }); return; }
    if (RPG.undoneSkip(D, b, f, ev)) return;   // Undone: loses this action (engine/knots.js)
    if (!F.moves || !F.moves.length) return;
    var M = F.moves[(b.round - 1) % F.moves.length];
    if (M.wait) { ev.push({ t: 'skip', foe: f.uid, why: 'wait', move: M.name }); RPG.foeExtras(D, b, f, M, ev); return; }
    if (M.mirror) { RPG.mirrorAct(D, st, b, r, f, M, ev); return; }
    var live = RPG.liveHeroes(st);
    if (!live.length) return;
    var tg;
    if (M.target === 'all') tg = live;
    else if (M.target === 'lowest') tg = [live.slice().sort(function (a, c) { return st.heroes[a].hp - st.heroes[c].hp; })[0]];
    else if (M.target === 'last') tg = [live[live.length - 1]];
    else tg = [live[0]];
    // Cover: a hit meant for a covered hero goes to the one covering them (when that hero is still up).
    if (M.target !== 'all') tg = tg.map(function (h) {
      var c = b.hs[h].cover > 0 && b.hs[h].coverBy;
      if (c && c !== h && !st.heroes[c].down && st.party.indexOf(c) >= 0) { ev.push({ t: 'cover', hero: c, ally: h }); return c; }
      return h;
    });
    var ft = fs(D, f);
    tg.forEach(function (h) {
      var hs = RPG.fightStats(D, st, b, h), res = RPG.rollHit(r, ft, hs, M.power || 1);
      if (!res.hit) { ev.push({ t: 'fhit', foe: f.uid, hero: h, move: M.name, look: M.look, miss: true, dmg: 0 }); return; }
      var rm = RPG.gearResist(D, st, h, M.el), raw = rm === 1 ? res.dmg : Math.max(1, Math.round(res.dmg * rm));   // a move's el x worn gear `resist`
      var dealt = hurtHero(D, st, b, h, raw, ev), fe = { t: 'fhit', foe: f.uid, hero: h, move: M.name, look: M.look, dmg: dealt, crit: res.crit, hp: st.heroes[h].hp };
      if (M.el) { fe.el = M.el; if (rm !== 1) fe.resist = rm; }   // no el: the same event as before (Ribbon, Knights24)
      ev.push(fe);
      if (M.status) tryStatus(D, r, st, b, h, M, ev, f.uid);
      RPG.shadeHit(D, st, b, h, M, ev);   // shade: N fills a Surge hero's Shade bar (engine/steps.js)
    });
    RPG.foeExtras(D, b, f, M, ev);   // knot, knotAll, heal on a move with power
  }
  function endRound(D, st, b, ev) {
    st.party.forEach(function (h) {
      var s = b.hs[h], H = st.heroes[h];
      if (s.burn > 0 && !H.down) { var n = Math.max(1, Math.round(RPG.heroStats(D, st, h).hp * D.status.burn.pct / 100)); hurtHero(D, st, b, h, n, ev); ev.push({ t: 'burn', hero: h, dmg: n, hp: H.hp }); s.burn--; }
      if (s.half > 0) s.half--;
      if (s.cover > 0) s.cover--;
      s.guard = false;
    });
    RPG.tickEnd(D, st, b, ev);   // cut, haste, foe mods, opened shells (engine/effects.js)
    b.foes.forEach(function (f) { if (f.st.frozen > 0) { f.st.frozen--; if (!f.st.frozen && !f.down) ev.push({ t: 'thaw', foe: f.uid }); } });
    RPG.regrowEnd(D, b, ev);   // roots that did not all fall this round grow back (engine/forms.js)
    RPG.knotsEnd(D, b, ev); RPG.stepsEnd(D, st, b, ev);   // Undone and Shaded count down, Steps grow (knots.js, steps.js)
    if (!b.over) {
      if (RPG.surviveDone(D, b)) { b.over = 'win'; b.held = true; }   // a hold-out: lasted its rounds
      else if (!RPG.liveFoes(b).length) b.over = 'win';
      else if (!RPG.liveHeroes(st).length) b.over = 'lose';
    }
    if (RPG.formHold(D, b, ev)) return;   // a form fell, the next one comes (engine/forms.js)
    if (b.over) ev.push(b.held ? { t: b.over, held: true } : { t: b.over });
    else b.round++;
  }

  // Play one round. orders: [{ hero, act: { type: 'hit'|'tech'|'skill'|'item'|'guard'|'run', tech, item, target } }]
  // in strip order. Returns the round's events. A fight that is over does nothing.
  RPG.playRound = function (D, st, b, orders) {
    var ev = [];
    if (b.over) return ev;
    var r = RPG.roundRng(st.seed, b.no, b.round);
    roundR = r;
    b.last = RPG.copy(orders);
    orders.forEach(function (o) { if (o.act.type === 'guard') b.hs[o.hero].guard = true; });
    var strip = RPG.fightStrip(D, b, orders);
    RPG.tickStart(D, b);
    var actOf = {};
    orders.forEach(function (o) { actOf[o.hero] = o.act; });
    // a hushed hero's tech cannot join a combo (skills still can)
    var combos = RPG.findCombos(D, strip, function (h) { return RPG.canAct(st, b, h) && !RPG.isGuest(st, h) && !(RPG.quietNow(b, h) && actOf[h] && actOf[h].type === 'tech'); }).filter(function (c) { return c.state === 'yes'; });
    var acted = {};
    for (var i = 0; i < strip.length && !b.over; i++) {
      var s = strip[i];
      if (s.pin) { var pf = RPG.foeByUid(b, s.pin); if (pf) { foeAct(D, st, b, r, pf, ev); acted[pf.uid] = 1; } if (!RPG.liveHeroes(st).length) break; continue; }
      var c = combos.filter(function (x) { return x.at === i; })[0];
      if (c) {
        var run = strip.slice(i, i + c.len);
        if (run.every(function (x) { return RPG.canAct(st, b, x.hero); })) { comboAct(D, st, b, r, run, D.combos[c.id], c.id, ev); i += c.len - 1; continue; }
      }
      heroAct(D, st, b, r, s.hero, s.act, ev);
      if (!RPG.liveFoes(b).length) break;
    }
    if (!b.over && RPG.liveFoes(b).length && RPG.liveHeroes(st).length) RPG.cheerAct(D, st, b, ev);   // a cheer acts at the strip's end (engine/cheer.js)
    if (!b.over && RPG.liveFoes(b).length) {
      b.foes.slice().forEach(function (f) { if (!acted[f.uid]) foeAct(D, st, b, r, f, ev); });
      RPG.bossTurn(D, st, b, r, ev);   // big move, spawn (engine/parts.js)
    }
    endRound(D, st, b, ev);
    b.log = ev;
    return ev;
  };

  // The fixed rewards of a won fight: gold, EXP and every drop of every foe beaten.
  RPG.fightRewards = function (D, b) {
    var out = { gold: 0, exp: 0, items: [] };
    b.foes.forEach(function (f) {
      var F = D.foes[f.id];
      if (!f.down) return;
      out.gold += F.gold || 0;
      out.exp += F.exp != null ? F.exp : RPG.foeExp(D, F.lv, F.boss);
      (F.drop || []).forEach(function (d) { out.items.push(d); });
    });
    return out;
  };
  // Apply a won fight: rewards, EN +2 each, fallen heroes up at 1 HP. Returns { gold, exp, items, ups }.
  RPG.finishFight = function (D, st, b) {
    var w = RPG.fightRewards(D, b);
    st.gold += w.gold;
    w.items.forEach(function (it) { RPG.gain(D, st, it); });
    st.party.forEach(function (h) {
      var H = st.heroes[h], s = RPG.heroStats(D, st, h);
      if (H.down) { H.down = false; H.hp = 1; }
      H.en = Math.min(s.en, H.en + (D.rules && D.rules.enPerWin != null ? D.rules.enPerWin : 2));
    });
    w.ups = RPG.addExp(D, st, w.exp);
    if (RPG.countWin) RPG.countWin(D, st);   // heal spots recharge on wins (engine/rules.js)
    return w;
  };
  var roundR = Math.random;
  RPG._p.clamp = clamp;
  RPG._p.hurtHero = hurtHero; RPG._p.hurtFoe = hurtFoe; RPG._p.fs = fs; RPG._p.tryStatus = tryStatus; RPG._p.foeOf = foeOf;
  RPG._p.roundR = function () { return roundR; };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
