// Pip Knights24 engine (K1): the one damage formula. SIGNATURE FROZEN by the contract; numbers live in ../tune.js.
// RPG.k24Damage(att, def, opts) -> { dmg, steps }
//   att:  { atk, lv, weaponAtk, weaponLv, reach: 'S'|'M'|'L', row: 'front'|'back', el, pct }   (pct: rune/gear % add)
//   def:  { def, row: 'front'|'back', guard, open, weak: { el: mult } }
//   opts: { kind: 'hit'|'spell'|'unite', power, spellLv, mult, crit, atkSum }
//          hit: plain Attack; spell: a rune spell (power, never misses or crits); unite: atkSum x mult (never crits)
//   dmg:  a whole number >= 1 (0 only when weak[el] is 0); steps: [[label, value]] for the preview card.
// Miss / crit rolls and reach checks are NOT here (callers use RPG.critPct and RPG.k24Reach first).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;

  RPG.k24Damage = function (att, def, opts) {
    var T = RPG.k24Tune, o = opts || {}, kind = o.kind || 'hit', steps = [], d;
    var dv = def.def || 0;
    if (kind === 'spell') {
      d = (o.power || 0) * (1 + T.spellLvPct / 100 * ((att.lv || 1) - 1));
      steps.push(['spell', Math.round(d)]);
    } else {
      var atk = kind === 'unite' ? (o.atkSum || 0) : (att.atk || 0) + Math.round((att.weaponAtk || 0) * (T.weaponLvPct / 100) * (att.weaponLv || 0));
      if (kind === 'unite') atk = atk * (o.mult || 1);
      var crit = kind === 'hit' && o.crit;
      d = crit ? (atk - Math.floor(dv * T.critDefCut)) * T.critMult : atk - Math.floor(dv * T.defCut);
      steps.push([kind === 'unite' ? 'unite' : crit ? 'crit' : 'hit', Math.round(d)]);
      if (kind === 'hit' && o.mult && o.mult !== 1) { d *= o.mult; steps.push(['x' + o.mult, Math.round(d)]); }
      if (kind === 'hit' && att.reach === 'S' && def.row === 'back') { d *= T.backRowShort; steps.push(['back row', Math.round(d)]); }
    }
    if (att.pct) { d *= 1 + att.pct / 100; steps.push(['+' + att.pct + '%', Math.round(d)]); }
    var em = att.el && def.weak && def.weak[att.el] != null ? def.weak[att.el] : 1;
    if (em !== 1) { d *= em; steps.push([att.el + ' x' + em, Math.round(d)]); }
    if (def.guard) { d *= T.guardCut; steps.push(['guard', Math.round(d)]); }
    if (def.open) { d *= T.openTaken; steps.push(['open', Math.round(d)]); }
    var dmg = em === 0 ? 0 : Math.max(1, Math.round(d));
    return { dmg: dmg, steps: steps };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
