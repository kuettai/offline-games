// Pip Swirl Bloom (Lv 4): a hero at Lv 3 can Bloom. Pay 30 shards of its kind (Sun and Moon: Glow) and 2 Crests,
// then win its Bloom fight alone (just that hero, 3 waves of the foes its element beats). A Bloomed hero keeps its
// Lv 3 skill turns, attack, HP and leader skill, and adds one passive while it is on the team. A lost Bloom fight
// keeps the payment: try again for free. Pure logic, no DOM. Browser: window.PSBloom (load after pipswirl.js, before
// ps-prog.js). Node: module.exports. The engine reads passives like team skills (st.bp) plus own (this hero hits x)
// and hold (once a fight, a hit that would knock the team out leaves 1 HP). Rules: games/pipswirl/README.md.
(function (root) {
  'use strict';
  var PS = typeof module !== 'undefined' && module.exports ? require('./pipswirl.js') : root.PipSwirl;
  var COST = { sh: 30, cr: 2 }, LV = 4, BASE = { hp: 900, hit: 55, dial: 3 };
  // foe HP x per hero, so each Bloom fight is about as hard (tuned with the good bot: about 85% at Lv 3; casual about 35%)
  var FIT = { flint: 0.55, sprout: 0.65, lumen: 0.8, hollow: 0.75, brine: 0.95, tansy: 1.3, moss: 1.3, goldie: 1.2, ripple: 1.15 };
  // id: [name, words, fx]. fx keys as team skills (hp, guard, secs / steps, heal, drop, combo5) plus own and hold.
  var PASSIVES = {
    cinder: ['Ember Heart', 'Ember orbs drop a bit more', { drop: 'E' }],
    coalby: ['Iron Paws', 'Coalby hits \u00d71.15', { own: 1.15 }],
    flint: ['Hot Scales', 'Flint hits \u00d71.15', { own: 1.15 }],
    ripple: ['Deep Spring', 'Heart heals \u00d71.15', { heal: 1.15 }],
    brine: ['Hold Fast', 'Once a fight, a hit that would knock the team out leaves 1 HP', { hold: 1 }],
    misty: ['Rain Song', 'Wave orbs drop a bit more', { drop: 'W' }],
    sprout: ['Long Roots', '+1 s drag (Calm, Tap: +2 steps)', { secs: 1, steps: 2 }],
    tansy: ['Green Spines', 'Leaf orbs drop a bit more', { drop: 'L' }],
    moss: ['Old Shell', 'Team HP \u00d71.08', { hp: 1.08 }],
    glint: ['Bright Wings', 'A turn with 5+ combos counts 1 more', { combo5: 1 }],
    goldie: ['Golden Mane', 'Goldie hits \u00d71.15', { own: 1.15 }],
    lumen: ['Glow Trail', '+1 s drag (Calm, Tap: +2 steps)', { secs: 1, steps: 2 }],
    dusk: ['Night Watch', 'Foe hits \u00d70.93', { guard: 0.93 }],
    sable: ['Moon Coat', 'Moon orbs drop a bit more', { drop: 'M' }],
    hollow: ['Mask Trick', 'Hollow hits \u00d71.15', { own: 1.15 }]
  };
  function passive(id) { var p = PASSIVES[id]; return p ? { id: 'bloom:' + id, hero: id, name: p[0], says: p[1], fx: p[2] } : null; }
  // The passives a fight team turns on: one for each Lv 4 hero.
  function of(team) { return (team || []).filter(function (h) { return h.lv >= LV && PASSIVES[h.id]; }).map(function (h) { return 'bloom:' + h.id; }); }
  function get(pid) { return typeof pid === 'string' && pid.indexOf('bloom:') === 0 ? passive(pid.slice(6)) : null; }

  // ---- the Bloom fight: one place, foes from the hero's element ----
  // the foes of each element (the hero fights the ones its element beats: Ember -> Leaf foes, ...)
  var PREY = { L: ['beetle', 'beetle'], E: ['moth', 'frog'], W: ['toad', 'toad'], M: ['bat', 'bat'], S: ['wasp', 'cricket'] }; // no Shell or Prism: one hero alone has one kind of set
  var PLACE = { id: 'bloom', name: 'Bloom fight', kinds: PS.KINDS, hpf: 0.22, hitf: 1.0, waves: [['moth'], ['moth', 'moth'], ['moth', 'moth']], par: 99, bloomFight: true,
    pick: function (st, w) { var h = st.team[0], pr = PREY[PS.BEATS[h ? h.k : 'E']]; return w === 0 ? [pr[0]] : w === 1 ? [pr[0], pr[1]] : [pr[1], pr[0]]; },
    // every Bloom foe has the same numbers, so no hero meets harder foes than another; its trick and element stay
    grow: function (f, w, st) { f.max = f.hp = Math.round(BASE.hp * PLACE.hpf * (FIT[st && st.team[0] ? st.team[0].id : ''] || 1) * (1 + 0.2 * w)); f.hit = Math.round(BASE.hit * PLACE.hitf); f.dial = f.d = BASE.dial; },
    first: {}, daily: { pick: 0 }, twist: 'Alone: just this hero, 3 waves of the foes its element beats.', team: 'The hero alone' };
  if (!PS.place('bloom')) PS.EXTRA.push(PLACE);

  // ---- progress: p.heroes[id] = 4 when Bloomed; p.bloom[id] = 1 when paid and the fight is still to win ----
  function shard(id) { var k = PS.HEROES[id].k; return k === 'S' || k === 'M' ? 'G' : k; }
  function fix(b, heroes) { var o = {}; if (b && typeof b === 'object') for (var id in b) if (PS.HEROES[id] && b[id] && heroes[id] === 3) o[id] = 1; return o; }
  function state(p) { if (!p.bloom) p.bloom = {}; return p.bloom; }
  function canPay(p, id) { return p.heroes[id] === 3 && !state(p)[id] && (p.sh[shard(id)] || 0) >= COST.sh && p.cr >= COST.cr; }
  function pay(p, id) { if (!canPay(p, id)) return false; p.sh[shard(id)] -= COST.sh; p.cr -= COST.cr; state(p)[id] = 1; return true; }
  function ready(p, id) { return p.heroes[id] === 3 && !!state(p)[id]; }
  function win(p, id) { if (!ready(p, id)) return false; p.heroes[id] = LV; delete state(p)[id]; return true; }
  var api = { COST: COST, LV: LV, FIT: FIT, BASE: BASE, PASSIVES: PASSIVES, PREY: PREY, PLACE: PLACE, passive: passive, of: of, get: get, shard: shard,
    fix: fix, state: state, canPay: canPay, pay: pay, ready: ready, win: win };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PSBloom = api;
})(this);
