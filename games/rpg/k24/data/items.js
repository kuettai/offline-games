// Pip Knights24 items (K5): consumables and key items. Drops and shops give items, armor, accessories, materials and
// runes only (15.13). items[id] = { heal | cure | raise, price, target: 'hero'|'party'|'none', battle, name, ... }.
// heal: HP (a number) or 'full'; cure: status list or 'all'; raise: HP part on revive; run: escape a fight (not bosses);
// buff: { stat: +n, fights: 1 } (meals). key: true = story item (no price, cannot sell; K3 / K4 give it).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('items', {
    herb: { name: 'Fen Herb', heal: 30, price: 10, target: 'hero', battle: true },
    salve: { name: 'Salve', heal: 80, price: 30, target: 'hero', battle: true },
    bigsalve: { name: 'Big Salve', heal: 180, price: 90, target: 'hero', battle: true },
    tonic: { name: 'Tonic', heal: 350, price: 220, target: 'hero', battle: true },
    elixir: { name: 'Oak Elixir', heal: 'full', price: 900, target: 'hero', battle: true },
    oakdew: { name: 'Oak Dew', heal: 120, price: 400, target: 'party', battle: true },
    mintleaf: { name: 'Mint Leaf', heal: 50, price: 40, target: 'party', battle: true },
    antidote: { name: 'Antidote', cure: ['poison'], price: 12, target: 'hero', battle: true },
    eyewash: { name: 'Eye Wash', cure: ['blind'], price: 12, target: 'hero', battle: true },
    cureall: { name: 'Cure-all', cure: 'all', price: 80, target: 'hero', battle: true },
    downfeather: { name: 'Down Feather', raise: 0.3, price: 150, target: 'hero', battle: true },
    fenbread: { name: 'Fen Bread', heal: 40, price: 15, target: 'hero', battle: false, buff: { def: 2, fights: 1 } },
    honeycake: { name: 'Honey Cake', heal: 60, price: 45, target: 'party', battle: false, buff: { atk: 3, fights: 1 } },
    smokebomb: { name: 'Smoke Bomb', run: true, price: 40, target: 'none', battle: true },
    bellTongue: { name: 'Bell Tongue', key: true, price: 0, target: 'none', battle: false },
    lostLedger: { name: 'Lost Ledger', key: true, price: 0, target: 'none', battle: false },
    mineMap: { name: 'Mine Map', key: true, price: 0, target: 'none', battle: false },
    seedlamp: { name: 'Seed Lamp', key: true, price: 0, target: 'none', battle: false }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
