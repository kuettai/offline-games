// Pip Burrow bot (not shipped): plays a whole run through the rules in games/pipburrow/burrow.js and lists every
// action as the player would press it, so tests can replay a known seed in the browser.
// Actions: L R U (turn left / right / round), G (go), roll, keep, reroll, back, buy, 'travel:<cell>', climb, out,
// pile, pileroll, pilestop, 'scrap:<0|1>', wake.
// It sees the true maze (it does not map), explores every room it can reach nearest first, travels for trips of
// 4+ rooms, fights every foe, buys upgrades in order, uses the Clover on an ouch, plays Pile Up to the end.
(function (root) {
  'use strict';
  var B = typeof module !== 'undefined' && module.exports ? require('../games/pipburrow/burrow.js') : root.Burrow;

  function play(code, opt) {
    opt = opt || {};
    var s = B.newRun(code), acts = [], N = B.N;
    function act(a, r) { acts.push(a); if (opt.log) opt.log(a, r, s); return r; }
    function F() { return s.F[s.fl]; }
    function f() { return B.fl(s); }
    // a path through seen, beaten rooms to the first room matching goalFn (that room may be unseen or hold a foe)
    function path(goalFn) {
      var prev = new Array(N).fill(-2), q = [s.at]; prev[s.at] = -1;
      while (q.length) {
        var c = q.shift();
        if (c !== s.at && goalFn(c)) { var p = []; while (c !== s.at) { p.unshift(c); c = prev[c]; } return p; }
        if (c !== s.at && (!F().seen[c] || B.living(s, c))) continue;
        for (var d = 0; d < 4; d++) {
          if (!B.passable(B.door(s, c, d), F().key)) continue;
          var n = B.nb(c, d); if (prev[n] === -2) { prev[n] = c; q.push(n); }
        }
      }
      return null;
    }
    function face(d) {
      var t = (d - s.face + 4) % 4;
      if (t === 1) act('R', B.turn(s, 1)); else if (t === 3) act('L', B.turn(s, -1)); else if (t === 2) act('U', B.turn(s, 2));
    }
    function resolve() {   // fights, scraps, deaths, until walking again
      for (var g = 0; g < 400 && s.phase !== 'walk' && s.phase !== 'won'; g++) {
        if (s.phase === 'fight') {
          if (s.fight.pend) act('reroll', B.keep(s, true));
          else act('roll', B.roll(s));
        } else if (s.phase === 'dead') act('wake', B.wake(s));
        else if (s.phase === 'scrap') act('scrap:0', B.pickScrap(s, 0));
        else if (s.phase === 'pile') act('pileroll', B.pileRoll(s));
      }
    }
    function shop() {
      var it = B.nextBuy(s);
      if (opt.noshop || !it || s.coins < it.cost) return;
      if (s.at !== f().start) {
        if (!B.travelPath(s, f().start)) return;
        act('travel:' + f().start, B.travel(s, f().start)); resolve();
      }
      while (B.nextBuy(s) && s.coins >= B.nextBuy(s).cost) act('buy', B.buy(s));
    }
    for (var fi = 0; fi < 2; fi++) {
      for (var guard = 0; guard < 3000 && s.fl === fi && s.phase !== 'won'; guard++) {
        resolve();
        shop();
        if (B.canPile(s)) { act('pile', B.pileStart(s)); resolve(); continue; }
        var p = path(function (c) { return !F().seen[c] || B.living(s, c); });
        if (!p && fi === 1 && B.canExit(s)) { act('out', B.stepOut(s)); break; }
        if (!p && fi === 0 && B.canClimb(s)) { act('climb', B.climb(s)); resolve(); break; }
        if (!p) {   // all done: back to the ladder (floor 1) or the exit (floor 2); walk when Travel has no way
          var goal = f().goal;
          if (B.travelPath(s, goal)) { act('travel:' + goal, B.travel(s, goal)); resolve(); continue; }
          p = path(function (c) { return c === goal; });
        }
        if (!p) break;
        if (p.length > 3) {   // quick travel to the last seen room on the way
          var mid = p[p.length - 2];
          if (B.travelPath(s, mid)) { act('travel:' + mid, B.travel(s, mid)); resolve(); continue; }
        }
        var n = p[0], d;
        for (d = 0; d < 4; d++) if (B.nb(s.at, d) === n) break;
        face(d);
        act('G', B.go(s));
        resolve();
      }
    }
    return { s: s, acts: acts, won: s.phase === 'won', score: B.score(s) };
  }
  var api = { play: play };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BurrowBot = api;
})(this);
