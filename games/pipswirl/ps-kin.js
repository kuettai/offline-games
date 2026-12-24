// Pip Swirl Kin: every hero is Fur, Wing or Hardy (from the animal we draw). 3 heroes of one kin on a team turn on
// that kin's bond, a small bonus for the whole fight, on top of the (at most 2) team skills. At most 1 bond is on.
// Pure data and one helper, no DOM. Browser: window.PSKin (load before pipswirl.js). Node: module.exports.
// The engine reads a bond like a team skill (fx: hp, secs / steps, guard). Rules: games/pipswirl/README.md.
(function (root) {
  'use strict';
  var KIN = { cinder: 'fur', coalby: 'fur', ripple: 'fur', goldie: 'fur', sable: 'fur', hollow: 'fur',
    misty: 'wing', glint: 'wing', lumen: 'wing', dusk: 'wing',
    flint: 'hardy', brine: 'hardy', tansy: 'hardy', moss: 'hardy', sprout: 'hardy' };
  var NAMES = { fur: 'Fur', wing: 'Wing', hardy: 'Hardy' };
  var ABOUT = { fur: 'fox, badger, otter, lion, cat, raccoon', wing: 'heron, sun bird, firefly, owl', hardy: 'salamander, crab, hedgehog, tortoise, sprout pip' };
  var ORDER = ['fur', 'wing', 'hardy'], NEED = 3;
  var BONDS = [
    { id: 'coats', kin: 'fur', name: 'Warm Coats', says: 'Team HP +5%', fx: { hp: 1.05 } },
    { id: 'flock', kin: 'wing', name: 'Flock', says: '+1 s drag (Calm, Tap: +2 steps)', fx: { secs: 1, steps: 2 } },
    { id: 'hides', kin: 'hardy', name: 'Hard Hides', says: 'Foe hits \u00d70.95', fx: { guard: 0.95 } }
  ];
  function bond(id) { for (var i = 0; i < BONDS.length; i++) if (BONDS[i].id === id) return BONDS[i]; return null; }
  function count(ids) { var c = {}; (ids || []).forEach(function (h) { var k = KIN[h]; if (k) c[k] = (c[k] || 0) + 1; }); return c; }
  // The bond a team (hero ids) turns on, or '': the kin with 3+ heroes (with 4, the one with more; ties in ORDER).
  function bondOf(ids) {
    var c = count(ids), best = '', bn = 0;
    ORDER.forEach(function (k) { if ((c[k] || 0) >= NEED && c[k] > bn) { bn = c[k]; best = k; } });
    if (!best) return '';
    for (var i = 0; i < BONDS.length; i++) if (BONDS[i].kin === best) return BONDS[i].id;
    return '';
  }
  var api = { KIN: KIN, NAMES: NAMES, ABOUT: ABOUT, ORDER: ORDER, NEED: NEED, BONDS: BONDS, bond: bond, count: count, bondOf: bondOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PSKin = api;
})(this);
