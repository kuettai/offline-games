// Pip Knights24 engine (K1): battle rows and weapon reach (15.19). Pure, no DOM.
// Both sides stand in 2 rows: heroes 3 front / 2 back (tune.frontSize, partySize), foes front / back as placed.
// Reach: S (swords, fists) hits only from the front row, and only the foe front row while it has anyone;
// M (spears, whips) hits from either row, foe front row first; L (bows, thrown) and spells hit any row from any row.
// When a side's front row is empty, its back row steps up (k24StepUp).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;

  // k24Reach(reach, fromRow, targetRow, foeFrontAlive) -> { ok, why }   reach: S | M | L | spell
  RPG.k24Reach = function (reach, fromRow, targetRow, foeFrontAlive) {
    if (reach === 'spell' || reach === 'L') return { ok: true, why: '' };
    if (reach === 'S' && fromRow !== 'front') return { ok: false, why: 'front only' };
    if (targetRow === 'back' && foeFrontAlive) return { ok: false, why: 'front row first' };
    return { ok: true, why: '' };
  };

  // k24Rows(list) -> { front: [ids], back: [ids] } from [{ id, row }]
  RPG.k24Rows = function (list) {
    var r = { front: [], back: [] };
    (list || []).forEach(function (x) { r[x.row === 'back' ? 'back' : 'front'].push(x.id); });
    return r;
  };

  // k24StepUp(rows, downIds) -> rows. When every front-row member is down, the back row steps up to the front
  // (the fallen stay listed, now in the back). Otherwise the same rows come back unchanged.
  RPG.k24StepUp = function (rows, down) {
    down = down || [];
    var up = rows.front.filter(function (id) { return down.indexOf(id) < 0; });
    var backUp = rows.back.filter(function (id) { return down.indexOf(id) < 0; });
    if (up.length || !backUp.length) return rows;
    return { front: rows.back.slice(), back: rows.front.slice() };
  };

  // ---- fight helpers (added names; the fight object is b, see battle.js) ----

  // The row a hero stands in this fight: 'front' | 'back' | null (not in the fight).
  RPG.k24HeroRow = function (b, hero) {
    var R = b.rows.heroes;
    return R.front.indexOf(hero) >= 0 ? 'front' : R.back.indexOf(hero) >= 0 ? 'back' : null;
  };
  // Is any live foe in the front row? (cover: b.cover.frontEmpty > 0 makes it count as empty, Downs Charge)
  RPG.k24FoeFrontAlive = function (b) {
    if (b.fx && b.fx.frontEmpty > 0) return false;
    return b.foes.some(function (f) { return !f.down && f.row === 'front'; });
  };
  RPG.k24HeroFrontAlive = function (st, b) {
    return b.rows.heroes.front.some(function (h) { return !RPG.k24Down(st, b, h); });
  };
  RPG.k24Down = function (st, b, h) { var H = st.heroes[h]; return !H || H.down || H.hp <= 0; };

  // The foes a hero with this reach can hit from fromRow: [foe objects].
  RPG.k24FoeTargets = function (b, reach, fromRow) {
    var fa = RPG.k24FoeFrontAlive(b);
    return b.foes.filter(function (f) { return !f.down && RPG.k24Reach(reach, fromRow, f.row, fa).ok; });
  };
  // The heroes a foe with this reach can hit from its row: [hero ids]. Same rules (15.19: foe AI uses them too).
  RPG.k24HeroTargets = function (st, b, reach, fromRow) {
    var fa = RPG.k24HeroFrontAlive(st, b), R = b.rows.heroes;
    return R.front.concat(R.back).filter(function (h) {
      return !RPG.k24Down(st, b, h) && RPG.k24Reach(reach, fromRow, RPG.k24HeroRow(b, h), fa).ok;
    });
  };

  // Step-up for both sides after someone falls. Pushes { t: 'stepup', side, ids } events. Foes: every live back-row
  // foe moves to the front when the front row is empty. Heroes: k24StepUp on b.rows.heroes.
  RPG.k24StepUpAll = function (st, b, ev) {
    var liveF = b.foes.filter(function (f) { return !f.down; });
    if (liveF.length && !liveF.some(function (f) { return f.row === 'front'; })) {
      liveF.forEach(function (f) { f.row = 'front'; });
      ev.push({ t: 'stepup', side: 'foe', ids: liveF.map(function (f) { return f.uid; }) });
    }
    var R = b.rows.heroes, down = R.front.concat(R.back).filter(function (h) { return RPG.k24Down(st, b, h); });
    var n = RPG.k24StepUp(R, down);
    if (n !== R) { b.rows.heroes = n; ev.push({ t: 'stepup', side: 'hero', ids: n.front.filter(function (h) { return down.indexOf(h) < 0; }) }); }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
