// Pip Knights24 Unite numbers (K5): mult, cooldown, reach, rows, effect, downside (UNITE.md sec 3, 15.21).
// Who and when (bond event) is K3's story/bonds.js; the rules are K1's engine/unite.js. Same id in all three.
// cd follows tune.uniteCd bands from mult (< 1.7: 2, < 2.4: 3, else 'once'); effect-only Unites (mult 0) and the
// listed 'once' ones say their own cd. The data test checks cd against RPG.k24UniteCd.
// reach: S1 = one foe, front row first | front1 = one front-row foe | any1 = one foe, any row | frontAll = foe front row |
//        backAll = foe back row | all = every foe | party = own side.
// atkOf: whose Attack is summed (default: all members). el: element of the hit. Added fields: name, atkOf, el, downWho.
// down: null | 'skip' (downWho skip next turn; default all members) | 'open' (take +25% next round) | 'once' | { cast: hero, rune, also }.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('unites', {
    ferry: { name: 'Ferry Crossing', heroes: ['aled', 'ewan'], rows: { aled: 'front', ewan: 'front' }, reach: 'S1', mult: 1.6, cd: 2,
      effect: { cover: { by: 'ewan', of: 'aled', rounds: 1 } }, down: null },
    kindled: { name: 'Kindled Shafts', heroes: ['hedda', 'wyn'], rows: { hedda: 'any', wyn: 'any' }, reach: 'backAll', mult: 1.4, cd: 2,
      atkOf: ['wyn'], el: 'fire', effect: { status: 'burn', turns: 3 }, down: { cast: 'hedda', rune: 'ember' } },
    oath: { name: 'Low Ferry Oath', heroes: ['aled', 'hedda', 'ewan'], rows: { aled: 'front', hedda: 'any', ewan: 'any' }, reach: 'all', mult: 0.7, cd: 'once',
      el: 'wood', effect: { partyStatus: 'guard', turns: 1 }, down: 'once' },
    snatch: { name: 'Low Water Snatch', heroes: ['rook', 'aled'], rows: { rook: 'front', aled: 'any' }, reach: 'S1', mult: 1.3, cd: 2,
      effect: { steal: 'sure' }, down: 'open' },
    orebreak: { name: 'Ore Breaker', heroes: ['ottilie', 'nell'], rows: { ottilie: 'front', nell: 'front' }, reach: 'front1', mult: 1.8, cd: 3,
      effect: { defDown: 0.5, turns: 3, breakGuard: true }, down: 'skip' },
    shieldwall: { name: 'Shield Wall', heroes: ['ewan', 'dunstan', 'tam'], rows: { ewan: 'front', dunstan: 'front', tam: 'front' }, reach: 'party', mult: 0, cd: 3,
      effect: { partyHalf: 2, taunt: { reach: ['S', 'M'], rounds: 2 }, autoDefend: true }, down: 'skip' },
    downscharge: { name: 'Downs Charge', heroes: ['ned', 'tam'], rows: { ned: 'front', tam: 'any' }, reach: 'frontAll', mult: 1.3, cd: 2,
      atkOf: ['ned'], effect: { frontEmpty: 1 }, down: 'skip', downWho: ['ned'] },
    briar: { name: 'Witch Briar', heroes: ['sorrel', 'saffi'], rows: { sorrel: 'back', saffi: 'back' }, reach: 'all', mult: 0, cd: 3,
      effect: { status: ['poison', 'blind'], turns: 3, sure: true }, down: { cast: 'sorrel', also: 'saffi' } },
    hearth: { name: 'Hearth and Hymn', heroes: ['tansy', 'anselm'], rows: { tansy: 'back', anselm: 'back' }, reach: 'party', mult: 0, cd: 3,
      effect: { healPct: 0.4, cure: 'all' }, down: 'skip' },
    ballad: { name: "Hunter's Ballad", heroes: ['iolo', 'wyn'], rows: { iolo: 'any', wyn: 'any' }, reach: 'party', mult: 0, cd: 2,
      effect: { first: 1, atkPct: 20, turns: 2 }, down: null },
    duskvigil: { name: 'Dusk Vigil', heroes: ['gloamwell', 'anselm'], rows: { gloamwell: 'front', anselm: 'any' }, reach: 'S1', mult: 2.0, cd: 3,
      atkOf: ['gloamwell'], effect: { partyDrain: 0.5 }, down: 'skip', downWho: ['gloamwell'] },
    twobanners: { name: 'Two Banners', heroes: ['aled', 'linnet'], rows: { aled: 'front', linnet: 'front' }, reach: 'any1', mult: 2.5, cd: 'once',
      effect: { ignoreGuard: true, breakClasp: true }, down: 'once' }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
