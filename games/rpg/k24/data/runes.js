// Pip Knights24 runes (K5), Suikoden II model (15.8, 15.18).
// spell: 4 levels, each a fixed effect; uses come from the hero's level (engine/runes.js), never from the rune.
// attach (weapon / body): a stated % chance, shown on the card. fixed: one hero, cannot be removed.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('runes', {
    ember: { kind: 'spell', el: 'fire', fixed: null, price: 200, levels: [
      { name: 'Spark', target: 'foe1', power: 18 }, { name: 'Blaze', target: 'foeRow', power: 24 },
      { name: 'Fire Wall', target: 'foeAll', power: 30, status: 'burn' }, { name: 'Sun Fall', target: 'foeAll', power: 52 }] },
    counter: { kind: 'attach', on: 'weapon', pct: 25, effect: { counter: 1 }, text: '25% to counter', price: 300 }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
