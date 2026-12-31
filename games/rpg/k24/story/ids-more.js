// Pip Knights24 story (K3): ids this line adds, until the integrator folds them into ids.js (CONTRACT.md sec 2.2).
// Cast renames (cast/CAST.md, ruled 2027-01-01): hero 'corvane' -> 'gloamwell' (Sir Gloamwell, a guest, not a seat);
// people 'varn' -> 'banwick', 'kroll' -> 'hask'; new 'harl' (Foreman Harl, Nell's uncle). Duels du_varn / du_kroll ->
// du_banwick / du_hask. The integrator drops the old ids from ids.js when folding these in (K5 / K4 rename theirs).
// people also: Ewan's grandfather's ghost and town folk who talk.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24IdsMore('heroes', ['gloamwell']);
  RPG.k24IdsMore('fighters', ['gloamwell']);
  RPG.k24IdsMore('runes', ['voidknot']);   // Corve's fixed foe rune (cast); K5 may add its numbers
  RPG.k24IdsMore('duels', ['du_banwick', 'du_hask']);
  RPG.k24IdsMore('people', ['banwick', 'hask', 'harl', 'granghost', 'sailor', 'miller', 'innkeep', 'sickminer', 'clasper', 'guildwife', 'feastcook']);
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
