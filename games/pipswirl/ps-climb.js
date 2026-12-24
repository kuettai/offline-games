// Pip Swirl Long Climb: once a day (the device's local date), 20 waves of random foes, each wave a bit harder.
// Pure logic, no DOM. Browser: window.PSClimb (load after pipswirl.js, before ps-prog.js). Node: module.exports.
// The place ('climb', built after Sun Peak) joins PipSwirl.PLACES; the engine asks it for each wave's foes
// (pick: from the date, so the day's climb is the same if you come back) and scales them (grow).
// Team HP carries over; after waves 5, 10 and 15 the team heals 30%. One try a day: a loss or Leave ends it, and
// you keep what you earned: every 5 waves cleared +3 shards of your pick, all 20 +1 Crest. Rules: README.md.
(function (root) {
  'use strict';
  var PS = typeof module !== 'undefined' && module.exports ? require('./pipswirl.js') : root.PipSwirl;
  var WAVES = 20, POOL = ['moth', 'toad', 'snail', 'wasp', 'bat'], HP = 0.1, HIT = 0.06, STEP = 5, SH = 3, CREST = 1;
  var REST = { every: 5, heal: 0.3 };
  function count(w) { return w < 3 ? 1 : w < 10 ? 2 : 3; }
  // The foes of wave w (0-based) on a date: the same all day, a new mix each day.
  function pick(st, w) {
    var o = { r: PS.hash('pipswirl climb ' + (st.date || '') + ' ' + w) }, out = [];
    for (var i = 0; i < count(w); i++) out.push(POOL[(PS.rnd(o) * POOL.length) | 0]);
    return out;
  }
  function grow(f, w) { f.max = f.hp = Math.round(f.max * (1 + HP * w)); f.hit = Math.round(f.hit * (1 + HIT * w)); }
  var waves = []; for (var w = 0; w < WAVES; w++) { var row = []; for (var i = 0; i < count(w); i++) row.push('moth'); waves.push(row); } // shape only: pick() fills them
  var PLACE = { id: 'climb', name: 'Long Climb', after: 's8', cost: { E: 20, G: 20 }, kinds: PS.KINDS, hpf: 0.18, hitf: 1.8, waves: waves, par: 99,
    climb: true, rest: REST, pick: pick, grow: grow, first: {}, daily: { pick: 0 },
    twist: 'Once a day: 20 waves of random foes, each a bit harder. Every 5th wave heals 30%.', team: 'Any' };
  if (!PS.place('climb')) PS.PLACES.push(PLACE);

  // ---- progress: p.climb = { day, done, last (waves cleared that day), best } ----
  function fresh() { return { day: '', done: false, last: 0, best: 0 }; }
  function fix(c) {
    var o = fresh(); if (!c || typeof c !== 'object') return o;
    o.day = typeof c.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(c.day) ? c.day : '';
    o.done = !!c.done && !!o.day;
    var n = function (x) { x = Math.floor(+x); return isFinite(x) && x > 0 ? Math.min(x, WAVES) : 0; };
    o.last = o.day ? n(c.last) : 0; o.best = n(c.best);
    return o;
  }
  function state(p) { if (!p.climb) p.climb = fresh(); return p.climb; }
  function canStart(p, date) { var c = state(p); return !(c.day === date && c.done); }
  // Starting uses today's try (a saved fight keeps it going; Leave or a loss ends it).
  function start(p, date) { var c = state(p); if (!canStart(p, date)) return false; c.day = date; c.done = true; c.last = 0; return true; }
  function earned(cleared) { return { sh: Math.floor(cleared / STEP) * SH, cr: cleared >= WAVES ? CREST : 0 }; }
  // The climb ends after `cleared` waves. Returns { sh, cr, heroes, lines, first, daily, opens, cleared, best }.
  function end(p, cleared, date) {
    var c = state(p), k = p.pick || 'E', e = earned(cleared);
    var out = { sh: {}, cr: 0, heroes: [], lines: [], first: false, daily: false, opens: [], cleared: cleared, best: false };
    c.day = date; c.done = true; c.last = Math.max(c.last || 0, cleared);
    out.lines.push('Waves cleared: ' + cleared + ' of ' + WAVES);
    if (e.sh) { p.sh[k] = (p.sh[k] || 0) + e.sh; out.sh[k] = e.sh; out.lines.push('Every 5 waves: +' + e.sh); }
    if (e.cr) { p.cr += e.cr; out.cr = e.cr; out.lines.push('All 20 waves: +' + e.cr + ' Crest'); }
    if (cleared > c.best) { c.best = cleared; out.best = true; out.lines.push('New best: wave ' + cleared); }
    return out;
  }
  var api = { WAVES: WAVES, POOL: POOL, HP: HP, HIT: HIT, STEP: STEP, SH: SH, CREST: CREST, REST: REST, PLACE: PLACE,
    count: count, pick: pick, grow: grow, fresh: fresh, fix: fix, state: state, canStart: canStart, start: start, earned: earned, end: end };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PSClimb = api;
})(this);
