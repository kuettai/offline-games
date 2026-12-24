// Pip Swirl bot (dev only, not shipped): plans one drag with a beam search, uses skills with simple rules a fair
// player would use, and plays a whole fight with the real engine (games/pipswirl/pipswirl.js).
// K stands in for skill: the bot stops at the first route with K sets (4 = a quick player, 5 fair, 6 good).
const PS = require('../games/pipswirl/pipswirl.js');
const Duo = require('../games/pipswirl/ps-duo.js');
const Rush = require('../games/pipswirl/ps-rush.js');
const CODE = { E: 0, W: 1, L: 2, S: 3, M: 4, H: 5, X: 6, '#': 7 };
function toInts(b, fogAsUnknown) {
  const a = new Int8Array(b.w * b.h);
  for (let i = 0; i < a.length; i++) a[i] = fogAsUnknown && b.f[i] === 1 ? 20 + (i % 50) : CODE[b.c[i]];
  return a;
}
// Count sets (3+ in a row or column, touching lines of a kind joined) on an int board; w x h. Kinds 6+ never match.
function count(a, w, h, mark, seen, stk, want, min) {
  const n = w * h; mark.fill(0, 0, n); seen.fill(0, 0, n); let sets = 0, score = 0;
  for (let r = 0; r < h; r++) for (let c = 0; c + 2 < w; c++) { const i = r * w + c, v = a[i]; if (v < 6 && a[i + 1] === v && a[i + 2] === v) mark[i] = mark[i + 1] = mark[i + 2] = 1; }
  for (let c = 0; c < w; c++) for (let r = 0; r + 2 < h; r++) { const i = r * w + c, v = a[i]; if (v < 6 && a[i + w] === v && a[i + 2 * w] === v) mark[i] = mark[i + w] = mark[i + 2 * w] = 1; }
  for (let i = 0; i < n; i++) {
    if (!mark[i] || seen[i]) continue;
    const v = a[i]; let sp = 0, size = 0; stk[sp++] = i; seen[i] = 1;
    while (sp) {
      size++;
      const j = stk[--sp], r = (j / w) | 0, c = j % w;
      if (r > 0 && mark[j - w] && !seen[j - w] && a[j - w] === v) { seen[j - w] = 1; stk[sp++] = j - w; }
      if (r < h - 1 && mark[j + w] && !seen[j + w] && a[j + w] === v) { seen[j + w] = 1; stk[sp++] = j + w; }
      if (c > 0 && mark[j - 1] && !seen[j - 1] && a[j - 1] === v) { seen[j - 1] = 1; stk[sp++] = j - 1; }
      if (c < w - 1 && mark[j + 1] && !seen[j + 1] && a[j + 1] === v) { seen[j + 1] = 1; stk[sp++] = j + 1; }
    }
    if (min && size < min) continue;
    sets++; score += want ? want[v] - 1 : 0;
  }
  return sets + score * 0.1; // whole part: sets; the rest prefers the kinds the team wants
}
const mark = new Uint8Array(64), seen = new Uint8Array(64), stk = new Int32Array(64);
function rng(s) { return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
// One drag. st: a battle or quest state. o: { K, steps, rand, want (score per kind, optional), beam, goal (fn(a) -> bool, optional) }
// Returns the path (cell list) or null.
function route(st, o) {
  const b = st.b, w = b.w, h = b.h, N = w * h, K = o.K || 99, L = o.steps || PS.limits(st).steps, R = o.rand || Math.random, BEAM = o.beam || 6;
  const plan = toInts(b, true);
  let best = null, bestN = 0;
  const starts = []; for (let i = 0; i < N; i++) starts.push(i);
  for (let i = N - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; const t = starts[i]; starts[i] = starts[j]; starts[j] = t; }
  for (const start of starts) {
    if (plan[start] >= 7 || !PS.canPick(st, start)) continue; // a hedge, a hidden or a burr orb: not picked up
    let beam = [{ a: plan, at: start, prev: -1, path: [start] }];
    for (let step = 0; step < L; step++) {
      const next = [];
      for (const s of beam) {
        const r = (s.at / w) | 0, c = s.at % w;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue; if (!st.diag && dr && dc) continue;
          const rr = r + dr, cc = c + dc; if (rr < 0 || rr >= h || cc < 0 || cc >= w) continue;
          const j = rr * w + cc; if (j === s.prev || s.a[j] === 7) continue;
          const a = s.a.slice(); const t = a[s.at]; a[s.at] = a[j]; a[j] = t;
          const n = count(a, w, h, mark, seen, stk, o.want, st.rule === 'big' ? 4 : 0);
          next.push({ a, at: j, prev: s.at, n, path: s.path.concat(j), tie: R() });
        }
      }
      if (!next.length) break;
      next.sort((x, y) => y.n - x.n || x.tie - y.tie);
      beam = next.slice(0, BEAM);
      for (const cand of beam) {
        if (o.goal) { if (o.goal(cand.path)) return cand.path; }
        else if (cand.n > bestN) { bestN = cand.n; best = cand; if (Math.floor(bestN) >= K) return best.path; }
      }
    }
  }
  if (o.goal) return null;
  return best ? best.path : (function () { // no set anywhere: any one swap is still a turn
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (PS.canPick(st, i) && PS.adj(b, i, j, st.diag)) return [i, j];
    return null;
  })();
}
// Skills before the drag, as in the design sim: use when it helps.
// Swirl Rush (when the fight has it on): pop the biggest groups. With the clock a casual player pops 4 in 8 s, a good
// one 8; with No clock both use the 6 taps.
function rush(st, prof) {
  if (!Rush.ready(st)) return;
  Rush.start(st);
  const n = st.rushOn === 'calm' ? Rush.TAPS : prof === 'good' ? 8 : 4;
  for (let k = 0; k < n; k++) { const gs = Rush.groups(st.b).sort((a, b) => b.length - a.length); if (!gs.length || !Rush.pop(st, gs[0][0])) break; }
  Rush.end(st);
}
function skills(st) {
  // a Duo move first when one is ready (both partners side by side, both skills at 0); DUO=0 turns it off (sims)
  if (process.env.DUO !== '0') Duo.ready(st).forEach((p) => { if (Duo.ready(st).some((q) => q.id === p.id)) Duo.use(st, p.id); });
  st.team.forEach((h, hi) => {
    if (!PS.skillReady(st, hi)) return;
    // hold a skill for 1 turn when its Duo partner (side by side) is 1 turn away
    if (process.env.DUO !== '0' && Duo.pairs(st.team).some((p) => (p.i === hi || p.j === hi) && st.team[p.i === hi ? p.j : p.i].cd === 1)) return;
    const cnt = (k) => st.b.c.filter((x) => x === k).length, al = PS.alive(st);
    let use = true;
    if (h.act === 'kindle') use = cnt('H') >= 3 && st.hp > st.hpMax * 0.5;
    else if (h.act === 'hush') use = al.some((f) => f.d === 1);
    else if (h.act === 'wash') use = cnt('X') > 0 || st.b.f.some(Boolean);
    else if (h.act === 'mend') use = st.hp < st.hpMax * 0.6;
    else if (h.act === 'swapHM') use = st.hp > st.hpMax * 0.5 ? cnt('M') < cnt('H') : cnt('H') < cnt('M');
    if (use) PS.useSkill(st, hi);
  });
}
// The bot scores sets of the team's kinds (and the healing kinds) a little higher than other sets.
function wantOf(st) {
  const want = new Float32Array(8);
  for (let k = 0; k < 6; k++) want[k] = 1;
  st.team.forEach((h) => { want[CODE[h.k]] = 1.3; });
  st.heal.forEach((k) => { want[CODE[k]] = Math.max(want[CODE[k]], st.hp < st.hpMax * 0.5 ? 1.4 : 1.1); });
  return want;
}
// Play a whole fight. Returns { won, turns, hp, combos }.
function play(st, K, seed, opts) {
  opts = opts || {};
  const R = rng(seed * 7 + 3); let combos = 0, turns = 0;
  while (!st.over && turns < (opts.cap || 60)) {
    if (opts.skills !== false) skills(st);
    if (st.over) break;
    const path = route(st, { K, rand: R, want: opts.colour === false ? null : wantOf(st) });
    const log = path && PS.turn(st, path, 'calm');
    if (!log) break;
    turns++; combos += log.combos;
  }
  return { won: st.over === 'won', turns, hp: st.hp / st.hpMax, combos: turns ? combos / turns : 0, stars: PS.stars(st) };
}
// A quest: try to find a drag that meets the goal (strong search). Returns the path or null.
function solveQuest(q, o) {
  o = o || {};
  const st0 = PS.newQuest(q), steps = q.steps || 20;
  const R = rng(o.seed || 11);
  const goal = (path) => { const st = JSON.parse(JSON.stringify(st0)); const r = PS.questTurn(st, q, path, 'calm'); return !!(r && r.ok); };
  // the goal check runs the real engine (with cascades); only for routes the beam already likes
  let checks = 0;
  const g = (path) => { if (path.length < 2) return false; if (++checks > (o.max || 4000)) throw new Error('give up'); return goal(path); };
  try { return route(st0, { steps, rand: R, goal: g, beam: o.beam || 8, want: o.want || null }); } catch (e) { return null; }
}
// ---- a human-like player (tunes the stages) ----
// A person with a finger and a 5 s timer does not search: they pick up an orb that looks good, push it a few
// steps, each step the one that makes the most sets right now, and let go once they see "enough" sets.
// Burrs: a casual player steps round them on 60% of turns (good: 90%); otherwise the drag may run into one and stop.
// Assumption (checked by the calibration in tests/logic-pipswirl.test.js): on a random 6x5 board with 5 s a
// casual player gets about 2-3 combos a turn (drops included), a good player about 3-4. Fingers slip: some
// steps go to a wrong neighbour. They use a skill when it is ready and the simple rule says it helps.
const HUMAN = {
  casual: { starts: 3, steps: 10, want: [2, 3], slip: 0.13, colour: false, see: 0.6 },
  good: { starts: 6, steps: 14, want: [3, 4], slip: 0.1, colour: true, see: 0.9 }
};
function humanRoute(st, prof, R, want) {
  const b = st.b, w = b.w, h = b.h, N = w * h, P = typeof prof === 'string' ? HUMAN[prof] : prof;
  const lim = PS.limits(st), L = Math.min(PS.hurry(st) ? Math.round(P.steps * 0.8) : P.steps, lim.steps), goal = P.want[(R() * P.want.length) | 0];
  const plan = toInts(b, true), min = st.rule === 'big' ? 4 : 0, see = R() < (P.see == null ? 1 : P.see);
  const u0 = b.f.map((x) => (x === 2 ? 1 : 0)); let uu = u0;
  const nb = (at, prev, a) => {
    const r = (at / w) | 0, c = at % w, out = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue; if (!st.diag && dr && dc) continue;
      const rr = r + dr, cc = c + dc; if (rr < 0 || rr >= h || cc < 0 || cc >= w) continue;
      const j = rr * w + cc; if (j === prev || a[j] === 7 || (see && uu[j])) continue; out.push(j);
    }
    return out;
  };
  const sw = (a, i, j) => { const x = a.slice(); const t = x[i]; x[i] = x[j]; x[j] = t; return x; };
  let best = null, bestN = -1;
  for (let s = 0; s < P.starts; s++) {
    let start = -1;
    for (let g = 0; g < 40 && start < 0; g++) { const i = (R() * N) | 0; if (plan[i] < 7 && PS.canPick(st, i)) start = i; }
    if (start < 0) continue;
    let a = plan, at = start, prev = -1, top = 0, topAt = 2; uu = u0.slice();
    const path = [start];
    for (let step = 0; step < L; step++) {
      const opts = nb(at, prev, a); if (!opts.length) break;
      let pick = -1, pn = -1, pa = null;
      if (R() < P.slip) { pick = opts[(R() * opts.length) | 0]; pa = sw(a, at, pick); pn = count(pa, w, h, mark, seen, stk, want, min); }
      else for (const j of opts) { const x = sw(a, at, j); const v = count(x, w, h, mark, seen, stk, want, min) + R() * 0.05; if (v > pn) { pn = v; pick = j; pa = x; } }
      const hb = uu[pick]; { const tt = uu[at]; uu[at] = uu[pick]; uu[pick] = tt; }
      a = pa; prev = at; at = pick; path.push(pick);
      if (hb) { top = Math.max(top, Math.floor(pn)); topAt = path.length; break; } // a burr: the drag ends here
      if (Math.floor(pn) > top) { top = Math.floor(pn); topAt = path.length; }
      if (top >= goal) break;
    }
    // let go where it looked best
    if (top > bestN) { bestN = top; best = path.slice(0, Math.max(2, topAt)); }
    if (bestN >= goal) break;
  }
  return best;
}
// Play a whole fight as a person. prof: 'casual' | 'good' | a profile. Returns { won, turns, hp, combos, stars }.
function playHuman(st, prof, seed, opts) {
  opts = opts || {};
  const P = typeof prof === 'string' ? HUMAN[prof] : prof;
  const R = rng(seed * 7 + 3); let combos = 0, turns = 0;
  while (!st.over && turns < (opts.cap || 60)) {
    if (opts.skills !== false) skills(st);
    rush(st, typeof prof === 'string' ? prof : 'casual');
    if (st.over) break;
    const path = humanRoute(st, P, R, P.colour ? wantOf(st) : null) || route(st, { K: 1, rand: R });
    const log = path && PS.turn(st, path, 'calm');
    if (!log) break;
    turns++; combos += log.combos;
  }
  return { won: st.over === 'won', turns, hp: st.hp / st.hpMax, combos: turns ? combos / turns : 0, stars: PS.stars(st) };
}
module.exports = { rush, route, skills, play, solveQuest, toInts, count, rng, HUMAN, humanRoute, playHuman };
