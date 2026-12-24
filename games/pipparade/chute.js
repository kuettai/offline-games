// Pip Parade Laundry Chute (v1.195.0; design offline-apps-design/pipparade/cq-mechanics 3.10). Part 4 of PQ: pure, no DOM.
// A 10-floor tower, open after 3.5 The Tub. Floors are climbed one after the other each local day (a new date starts at
// floor 1 again); the best floor ever reached is kept. Each day bans heroes by the local date only: one hero on floors
// 1-5, two on floors 6-10, in a 6-day turn, so every hero sits out and every hero is needed some day. A floor's first
// clear of the day gives DUST[f]. PQ.chuteFloor(f) = the floor; PQ.chuteBan(day, f) = banned ids; PQ.chuteDay(save.chute, day).
(function (root) {
  'use strict';
  var PQ = typeof module !== 'undefined' && module.exports ? require('./gauntlet.js') : root.PQ;
  // name, room (a stage index the page draws), hp and hit scales, the same on a day that bans Brew (no healer: softer),
  // waves. Tuned with tools/pipparade-casual-sim.js chute (CHUTE_TUNE=1): the best allowed set, casual, Lv 8.
  var F = [
    ['Lint Trap', 0, 2.74, 2.53, 2.57, 2.37, [['bunny', 'lid'], ['bunny', 'flicker', 'medic']]],
    ['Sock Pile', 5, 2.02, 1.85, 1.74, 1.6, [['can', 'can'], ['can', 'lid', 'can']]], // armour, no back row: Spell; v1.196.1 no-Brew twin 1.74 / 1.6 (was 1.83 / 1.68): the good bot's best set 35 -> 52%
    ['Damp Towels', 10, 2.31, 2.12, 2.08, 1.91, [['jar', 'jar'], ['jar', 'lid', 'jar']]], // ward, no back row: Physical
    ['Static Sheets', 15, 2.85, 2.61, 2.91, 2.66, [['lid', 'mite', 'mite'], ['bunny', 'mite', 'medic']]],
    ['The Dryer Drum', 9, 2.17, 2.17, 1.82, 1.82, [['can', 'ember'], ['lid', 'ember', 'medic'], ['toast']]],
    ['Lost Buttons', 20, 3.5, 3.1, 2.59, 2.29, [['moth', 'moth', 'medic'], ['jar', 'moth']]],
    ['Fold Line', 15, 2.17, 2, 1.94, 1.79, [['can', 'jar'], ['lid', 'can', 'jar']]],
    ['Soap Suds', 10, 3.4, 3.14, 3.02, 2.79, [['drip', 'ember', 'mite'], ['lid', 'drip', 'moth']]],
    ['Iron Board', 5, 2.06, 1.9, 1.9, 1.75, [['can', 'can', 'mite'], ['jar', 'jar', 'flicker']]],
    ['The Hamper King', 24, 2.19, 1.33, 2.07, 1.25, [['bunny', 'moth'], ['lid', 'medic', 'moth'], ['king']]]
  ];
  var C = { floors: F.length, open: 14, dust: [1, 1, 2, 2, 3, 3, 4, 4, 5, 8], two: 5 }; // CHUTE[f + 10]: floor f on a Brew-ban day
  F.forEach(function (x, f) { PQ.CHUTE.push({ name: x[0], room: x[1], w: PQ.STAGES[x[1]].w, n: (f % 5) + 1, hp: x[2], hit: x[3], waves: x[6], floor: f }); });
  F.forEach(function (x, f) { PQ.CHUTE.push({ name: x[0], room: x[1], w: PQ.STAGES[x[1]].w, n: (f % 5) + 1, hp: x[4], hit: x[5], waves: x[6], floor: f, relief: 1 }); });
  function dayNum(day) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day || ''); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : 0; }
  function chuteBan(day, f) { var d = dayNum(day), A = PQ.ALL, b = [A[d % 6]]; if (f >= C.two) b.push(A[(d + 3) % 6]); return b; } // pairs: Tuff + Peg, Pip + Zap, Nip + Brew (each on 2 of 6 days)
  function chuteOpen(stars) { return ((stars && stars[C.open]) | 0) > 0; }
  // the day's state: a new local date resets today's floors (the best stays)
  function chuteDay(c, day) {
    var o = c && typeof c === 'object' ? c : {};
    var best = Math.max(0, Math.min(C.floors, o.best | 0));
    if (o.day !== day) return { day: day, done: 0, best: best };
    return { day: day, done: Math.max(0, Math.min(C.floors, o.done | 0)), best: best };
  }
  // a floor won today: the next opens; the dust for a first clear today; the best never goes down
  function chuteWin(c, f) { var got = 0; if (f === c.done) { c.done = f + 1; got = C.dust[f]; } c.best = Math.max(c.best, f + 1); return got; }
  // the run for floor f on that day (a day without Brew fights the relief version)
  function chuteStart(f, day, charm, seed, party, lv, sk, cap, gear) { var cf = chuteBan(day, f).indexOf('brew') >= 0 ? f + C.floors : f; return PQ.newRun(F[f][1], charm, seed, party, lv, sk, cap, gear, { chute: cf }); }
  PQ.CHUTE_RULES = C; PQ.chuteBan = chuteBan; PQ.chuteOpen = chuteOpen; PQ.chuteDay = chuteDay; PQ.chuteWin = chuteWin; PQ.chuteStart = chuteStart; PQ.chuteDayNum = dayNum;
  if (typeof module !== 'undefined' && module.exports) module.exports = PQ;
})(typeof window !== 'undefined' ? window : globalThis);
