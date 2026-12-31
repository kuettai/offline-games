// RPG engine part 5f: Steps (a scenario switch, rules.steps; rules.step: { start, gain, max, spend, power }).
// Each hero starts a fight with `start` Steps and gains `gain` at the end of each round in which they spent none
// (up to `max`). An action may spend 1..`spend` (act.steps = n): a Hit or a skill with `hits` gets +1 hit a Step;
// a tech with `power` or `heal` gets x power[n-1]. Other moves take none.
// Surge (heroes.X.surge: { hpPct, bar, rounds, mult, cut }): pay hpPct% max HP a Step instead (act.surge = n, never
// below 1 HP). Each Surge fills the Shade bar +1; at `bar` the hero is Shaded for `rounds` rounds (this one counts):
// x mult damage, weak hits cut `cut` Knots, he hits the foe with the most HP, and he cannot be healed.
// A foe move with `shade: N` adds N pips when it lands on a hero with a surge. A tech with `calm: true` ends Shaded on
// its target hero (and counts for a boss's calmCut); `calm: 'self'` ends the user's own Shaded after its hit.
// A skill with `pass: true` gives all the user's Steps to its target hero (1 for 1, up to max), then makes its hit.
// Mirror (bosses.X.mirror: heroId): that hero's last move is remembered; a foe move with `mirror: true` repeats it
// back at him. Feed (bosses.X.feed: { atk }): each Surge that hero pays gives every boss part ATK +atk for the fight.
// With rules.steps unset (Star Crew) every function here does nothing. Battle.js calls these.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.stepsOn = function (D) { return !!(D.rules && D.rules.steps); };
  function R(D) { return (D.rules && D.rules.step) || { start: 1, gain: 1, max: 5, spend: 3, power: [1.5, 2, 2.5] }; }
  function hs(b, h) { return (b.hs[h] = b.hs[h] || {}); }
  // A hero's Steps now (set to `start` the first time it is asked in a fight).
  RPG.stepsOf = function (D, b, h) { var s = hs(b, h); if (s.steps == null) s.steps = R(D).start; return s.steps; };
  RPG.stepsStart = function (D, st, b) { if (RPG.stepsOn(D)) st.party.forEach(function (h) { RPG.stepsOf(D, b, h); }); };
  RPG.isShaded = function (b, h) { return !!(b && b.hs[h] && b.hs[h].shaded > 0); };
  // What Steps do on this action: 'hits' (+1 hit each), 'pow' (x power), or null (none).
  RPG.stepUse = function (D, act) {
    if (act.type === 'hit') return 'hits';
    var T = (act.type === 'tech' || act.type === 'skill') && D.techs[act.tech];
    if (!T || T.pass) return null;
    if (T.hits && T.target !== 'foes' && T.target !== 'machines') return 'hits';
    if (T.power || T.heal) return 'pow';
    return null;
  };
  // The most Steps (or Surge Steps) a hero can put on this action now.
  RPG.stepMax = function (D, st, b, h, act) { return RPG.stepsOn(D) && RPG.stepUse(D, act) ? Math.min(R(D).spend, RPG.stepsOf(D, b, h)) : 0; };
  RPG.surgeCost = function (D, st, h) { var S = D.heroes[h].surge; return S ? Math.max(1, Math.round(RPG.heroStats(D, st, h).hp * S.hpPct / 100)) : 0; };
  RPG.surgeMax = function (D, st, b, h, act) {
    if (!RPG.stepsOn(D) || !D.heroes[h].surge || !RPG.stepUse(D, act)) return 0;
    return Math.max(0, Math.min(R(D).spend, Math.floor((st.heroes[h].hp - 1) / RPG.surgeCost(D, st, h))));
  };
  // The move card's words: "2 Steps: 3 hits" / "2 Steps: x2 power".
  RPG.stepWords = function (D, act, n) {
    var k = RPG.stepUse(D, act), T = act.tech && D.techs[act.tech];
    if (!k || !n) return '';
    var lbl = n + ' Step' + (n > 1 ? 's' : '') + ': ';
    if (k === 'hits') { var x = (T ? T.hits || 1 : 1) + n; return lbl + x + ' hits'; }
    return lbl + 'x' + R(D).power[n - 1] + (T && T.heal && !T.power ? ' heal' : ' power');
  };
  function canGo(D, st, b, h, act) {
    var H = st.heroes[h], T = act.tech && D.techs[act.tech];
    if (H.down || hs(b, h).daze > 0) return false;
    if (act.type === 'tech' && RPG.quietNow(b, h)) return false;
    if (T && T.cost && H.en < T.cost) return false;
    if (T && T.uses && !(H.uses[act.tech] > 0)) return false;
    return true;
  }
  function shadeAdd(D, st, b, h, n, ev) {
    var S = D.heroes[h] && D.heroes[h].surge, s = hs(b, h);
    if (!S || !(n > 0) || s.shaded > 0) return;
    s.shade = (s.shade || 0) + n;
    ev.push({ t: 'shade', hero: h, n: n, bar: Math.min(s.shade, S.bar), of: S.bar });
    if (s.shade >= S.bar) { s.shade = 0; s.shaded = S.rounds; ev.push({ t: 'shaded', hero: h, rounds: S.rounds }); }
  }
  // A foe move with `shade` landed on hero h.
  RPG.shadeHit = function (D, st, b, h, M, ev) { if (RPG.stepsOn(D) && M.shade) shadeAdd(D, st, b, h, M.shade, ev); };
  // The foe with the most HP that can be picked (a Shaded hero's target).
  function topFoe(D, b) { return RPG.targets(D, b).slice().sort(function (a, c) { return c.hp - a.hp; })[0] || null; }
  function foeTarget(D, act) {
    if (act.type === 'hit') return true;
    var T = act.tech && D.techs[act.tech];
    return !!T && (T.target === 'foe' || T.target == null) && !T.pass;
  }
  // Before a hero acts: a Shaded hero's target, then the Steps or Surge paid. Returns null (Steps off), or
  // { act, n, kind, pw, mult } where act may be a copy with a new target, pw = the tech/heal power and mult = Shaded.
  RPG.stepsBefore = function (D, st, b, h, act, ev) {
    if (!RPG.stepsOn(D) || !st.heroes[h] || !canGo(D, st, b, h, act)) return null;
    var s = hs(b, h), C = R(D), S = D.heroes[h].surge, T = act.tech && D.techs[act.tech];
    RPG.stepsOf(D, b, h);
    if (s.shaded > 0 && foeTarget(D, act)) { var tf = topFoe(D, b); if (tf && tf.uid !== act.target) act = Object.assign({}, act, { target: tf.uid }); }
    var kind = RPG.stepUse(D, act), n = 0;
    if (kind && act.surge > 0 && S) {
      n = Math.min(act.surge | 0, RPG.surgeMax(D, st, b, h, act));
      if (n > 0) {
        var H = st.heroes[h];
        H.hp = Math.max(1, H.hp - n * RPG.surgeCost(D, st, h));
        ev.push({ t: 'surge', hero: h, n: n, hp: H.hp });
        feed(D, b, h, ev);
        shadeAdd(D, st, b, h, 1, ev);
      }
    } else if (kind && act.steps > 0) {
      n = Math.min(act.steps | 0, RPG.stepMax(D, st, b, h, act));
      if (n > 0) { s.steps -= n; ev.push({ t: 'steps', hero: h, n: n, left: s.steps }); }
    }
    if (n > 0) s.spent = true;
    var B = RPG.bossDef(D, b);
    if (B && B.mirror === h) b.mirrorLast = { type: act.type, tech: act.tech || null, n: n };
    if (T && T.pass) pass(D, st, b, h, act, ev);
    return { act: act, n: n, kind: kind, pw: kind === 'pow' && n > 0 ? C.power[n - 1] : 1, mult: s.shaded > 0 && S ? S.mult : 1 };
  };
  function pass(D, st, b, h, act, ev) {
    var to = act.target && st.heroes[act.target] && !st.heroes[act.target].down && act.target !== h ? act.target : null, s = hs(b, h);
    if (!to) { ev.push({ t: 'pass', hero: h, target: null, n: 0 }); return; }
    var n = RPG.stepsOf(D, b, h), t = hs(b, to), before = RPG.stepsOf(D, b, to);
    t.steps = Math.min(R(D).max, before + n); s.steps = 0;
    ev.push({ t: 'pass', hero: h, target: to, n: t.steps - before, left: t.steps });
  }
  function feed(D, b, h, ev) {
    var B = RPG.bossDef(D, b);
    if (!B || B.mirror !== h || !B.feed || !B.feed.atk) return;
    b.foes.forEach(function (f) { if (D.foes[f.id].part && !f.down) f.atkAdd = (f.atkAdd || 0) + B.feed.atk; });
    ev.push({ t: 'feed', hero: h, atk: B.feed.atk });
  }
  // A calm: true tech: end Shaded on its target hero, and a boss's calmCut. (A calm tech with a buff still buffs.)
  RPG.calmAct = function (D, st, b, h, act, ev) {
    var to = act.target && st.heroes[act.target] ? act.target : h, s = hs(b, to), was = s.shaded > 0;
    s.shaded = 0; s.shade = 0;
    ev.push({ t: 'calm', hero: h, target: to, tech: act.tech, ok: was });
    RPG.calmCut(D, st, b, h, ev);
  };
  // After a hero's action: calm: 'self' ends the user's Shaded; a quiet-rule tech is counted (engine/knots.js).
  RPG.stepsAfter = function (D, st, b, h, act, ev) {
    if (!RPG.stepsOn(D) && !RPG.knotsOn(D)) return;
    var T = act.tech && D.techs[act.tech];
    if (!T) return;
    if (T.calm === 'self' && hs(b, h).shaded > 0) { hs(b, h).shaded = 0; hs(b, h).shade = 0; ev.push({ t: 'calm', hero: h, target: h, tech: act.tech, ok: true }); }
    RPG.quietUse(D, st, b, h, act.tech, ev);
  };
  // No heals on a Shaded hero.
  RPG.noHeal = function (D, b, h) { return RPG.stepsOn(D) && RPG.isShaded(b, h); };
  // A foe move with `mirror: true`: the mirrored hero's last move comes back at him (a plain hit if none yet).
  RPG.mirrorAct = function (D, st, b, r, f, M, ev) {
    var B = RPG.bossDef(D, b), who = B && B.mirror, live = RPG.liveHeroes(st);
    if (!live.length) return;
    var h = who && live.indexOf(who) >= 0 ? who : live[0], L = b.mirrorLast, T = L && L.tech && D.techs[L.tech], F = D.foes[f.id];
    var ft = RPG._p.fs(D, f), name = T ? T.name : 'Hit', n = L ? L.n || 0 : 0;
    ev.push({ t: 'mirror', foe: f.uid, hero: h, move: M.name, tech: L && L.tech, name: name });
    if (T && T.power && !T.hits) {
      var d = Math.max(1, Math.round(RPG.techDamage(T.power, F.lv || 1, 1) * (n > 0 ? R(D).power[n - 1] : 1)));
      var dealt = RPG._p.hurtHero(D, st, b, h, d, ev);
      ev.push({ t: 'fhit', foe: f.uid, hero: h, move: name, look: M.look, dmg: dealt, hp: st.heroes[h].hp, mirror: true });
      return;
    }
    var hits = (T && T.hits ? T.hits : 1) + (L && L.type !== 'tech' ? n : 0), mult = T && T.mult ? T.mult : 1;
    for (var k = 0; k < hits && !st.heroes[h].down; k++) {
      var res = RPG.rollHit(r, ft, RPG.fightStats(D, st, b, h), mult);
      if (!res.hit) { ev.push({ t: 'fhit', foe: f.uid, hero: h, move: name, look: M.look, miss: true, dmg: 0, mirror: true }); continue; }
      var dd = RPG._p.hurtHero(D, st, b, h, res.dmg, ev);
      ev.push({ t: 'fhit', foe: f.uid, hero: h, move: name, look: M.look, dmg: dd, crit: res.crit, hp: st.heroes[h].hp, mirror: true });
    }
  };
  // At the round's end: Shaded counts down; a hero who spent no Steps gains `gain` (up to max).
  RPG.stepsEnd = function (D, st, b, ev) {
    if (!RPG.stepsOn(D)) return;
    var C = R(D);
    st.party.forEach(function (h) {
      var s = hs(b, h);
      RPG.stepsOf(D, b, h);
      if (s.shaded > 0) { s.shaded--; if (!s.shaded) ev.push({ t: 'unshaded', hero: h }); }
      if (!s.spent && !st.heroes[h].down) s.steps = Math.min(C.max, s.steps + C.gain);
      s.spent = false;
    });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
