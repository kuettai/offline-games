// Pip Swirl Helper: after 2 losses in a row at one place, a friend offers help on the next try. Only the friend's
// leader skill joins the fight (tier 1, as one more leader); the friend does not fight and adds no HP of its own.
// Stars and drops stay the same. One win ends the offer; it comes back after 2 more losses in a row.
// Pure logic, no DOM. Browser: window.PSHelper (load after pipswirl.js). Node: module.exports. Rules: README.md.
(function (root) {
  'use strict';
  var PS = typeof module !== 'undefined' && module.exports ? require('./pipswirl.js') : root.PipSwirl;
  // Leader skills that help any team: foes wait more, team HP, heal, guard, drag time. The first one not already leading.
  var ORDER = ['dusk', 'moss', 'ripple', 'brine', 'sprout'], AFTER = 2;
  function fix(lost) {
    var o = {}; if (!lost || typeof lost !== 'object') return o;
    for (var id in lost) { var n = Math.floor(+lost[id]); if (PS.place(id) && isFinite(n) && n > 0) o[id] = Math.min(n, 99); }
    return o;
  }
  function can(id) { var P = PS.place(id); return !!P && !P.quests && !P.climb; }
  // The helper offered for a place (hero id) or ''. leader: the team's leader id (never offered twice).
  function offer(p, id, leader) {
    if (!can(id) || !p.lost || (p.lost[id] || 0) < AFTER) return '';
    for (var i = 0; i < ORDER.length; i++) if (ORDER[i] !== leader) return ORDER[i];
    return '';
  }
  // After a fight: a win clears the count, a loss adds one.
  function note(p, id, won) {
    if (!can(id)) return;
    if (!p.lost) p.lost = {};
    if (won) delete p.lost[id]; else p.lost[id] = (p.lost[id] || 0) + 1;
  }
  var api = { ORDER: ORDER, AFTER: AFTER, fix: fix, can: can, offer: offer, note: note };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PSHelper = api;
})(this);
