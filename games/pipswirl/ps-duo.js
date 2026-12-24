// Pip Swirl Duo moves: two named partners side by side on the team, both skills ready, use one joint move:
// both skills fire (the first partner's first), plus a bonus; then both count their full skill turns again.
// Using either skill alone still works as before. Pure logic, no DOM. Browser: window.PSDuo (load after
// pipswirl.js). Node: module.exports. The engine reads the bonus from the fight state: st.boost (one kind hits more
// this turn), st.ward (foe hits x for n turns), st.shellOff (Shell foes take full damage this turn). Rules: README.md.
(function (root) {
  'use strict';
  var PS = typeof module !== 'undefined' && module.exports ? require('./pipswirl.js') : root.PipSwirl;
  var DUOS = [
    { id: 'forge', name: 'Forge', a: 'cinder', b: 'coalby', bonus: { boost: { k: 'E', x: 1.5 } }, plus: 'Ember heroes hit \u00d71.5 this turn' },
    { id: 'tidewall', name: 'Tide Wall', a: 'ripple', b: 'brine', bonus: { ward: { x: 0.7, n: 2 } }, plus: 'Foe hits \u00d70.7 for 2 turns' },
    { id: 'grove', name: 'Old Grove', a: 'sprout', b: 'moss', bonus: { shellOff: 1, boost: { k: 'L', x: 1.3 } }, plus: 'Leaf heroes hit \u00d71.3 and Shell foes take full damage this turn' },
    { id: 'dawn', name: 'Dawn', a: 'glint', b: 'goldie', bonus: { boost: { k: 'S', x: 1.5 } }, plus: 'Sun heroes hit \u00d71.5 this turn' },
    { id: 'moonrise', name: 'Moonrise', a: 'dusk', b: 'sable', bonus: { ward: { x: 0.7, n: 2 } }, plus: 'Foe hits \u00d70.7 for 2 turns' }
  ];
  var WAIT = 0; // extra turns both partners wait after a Duo (tuned: 1 made a Duo worth no more than 2 skills)
  function duo(id) { for (var i = 0; i < DUOS.length; i++) if (DUOS[i].id === id) return DUOS[i]; return null; }
  // What a Duo does, in words: 'Every Heart turns Ember. Top row turns Ember. Ember heroes hit x1.2 this turn.'
  function says(d) { return PS.HEROES[d.a].act[2] + '. ' + PS.HEROES[d.b].act[2] + '. ' + d.plus + '.'; }
  // Partners side by side in the team: [{ id, i, j }] (slots i < j), with ready: both skills at 0.
  function pairs(team) {
    var out = [];
    for (var i = 0; i + 1 < team.length; i++) {
      var x = team[i].id, y = team[i + 1].id;
      DUOS.forEach(function (d) { if ((d.a === x && d.b === y) || (d.a === y && d.b === x)) out.push({ id: d.id, i: i, j: i + 1 }); });
    }
    return out;
  }
  function ready(st) {
    if (!st || st.over || !st.team) return [];
    return pairs(st.team).filter(function (p) { return st.team[p.i].cd === 0 && st.team[p.j].cd === 0; });
  }
  // Use a ready Duo. Returns { ok, says, changed, hits, wave } or { ok: false, why }.
  function use(st, id) {
    var p = ready(st).filter(function (q) { return q.id === id; })[0], d = duo(id);
    if (!p || !d) return { ok: false, why: 'not ready' };
    var ia = st.team[p.i].id === d.a ? p.i : p.j, ib = ia === p.i ? p.j : p.i, changed = [], hits = [], wave = false;
    [ia, ib].forEach(function (hi) {
      if (st.over) return;
      var r = PS.useSkill(st, hi);
      if (r.ok) { (r.changed || []).forEach(function (c) { if (changed.indexOf(c) < 0) changed.push(c); }); hits = hits.concat(r.hits || []); if (r.wave) wave = r.wave; }
    });
    st.team[ia].cd = st.team[ia].max + WAIT; st.team[ib].cd = st.team[ib].max + WAIT;
    var b = d.bonus;
    if (b.boost) st.boost = { k: b.boost.k, x: b.boost.x };
    if (b.ward) st.ward = { x: b.ward.x, n: b.ward.n };
    if (b.shellOff) st.shellOff = 1;
    return { ok: true, id: id, name: d.name, says: says(d), changed: changed, hits: hits, wave: wave };
  }
  var api = { DUOS: DUOS, WAIT: WAIT, duo: duo, says: says, pairs: pairs, ready: ready, use: use };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PSDuo = api;
})(this);
