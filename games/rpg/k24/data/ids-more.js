// Pip Knights24 data (K5): new ids this line needs, until the integrator folds them into ids.js (CONTRACT sec 2.2).
// Loaded first in data/files.js. Cast renames (cast/CAST.md) keep the old ids: corvane = Sir Gloamwell,
// kroll = Warden Hask, claspforeman = Foreman Harl, varn (people) = Captain Banwick.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24IdsMore('foes', [
    /* ch1 */ 'mudtoad',
    /* ch2 */ 'bogling', 'drownedguard',
    /* ch3 */ 'stepsbandit', 'fogdeer', 'brassdrone',
    /* ch4 */ 'millhand',
    /* ch5 */ 'gullraider',
    /* ch6 */ 'cartcrusher',
    /* ch7 */ 'claspslinger',
    /* ch8 */ 'claspwarden', 'bellchainl', 'bellchainr',
    /* ch9 */ 'claspcaptain',
    /* void */ 'speckswarm', 'grainhound']);
  // shared spells: wood (Heartwood kin, sold late) is NOT added; Corve's Void Knot is a foe rune.
  RPG.k24IdsMore('runes', ['voidknot', 'burnedge', 'venomedge', 'stunedge', 'wardskin', 'thornskin']);
  RPG.k24IdsMore('items', ['oakdew', 'elixir', 'cureall', 'bigsalve', 'mintleaf']);
  RPG.k24IdsMore('armor', ['owlhood', 'barbute', 'crownhelm', 'scalecoat', 'brigandine', 'platecoat', 'starrobe', 'towershield', 'oakshield']);
  RPG.k24IdsMore('accs', ['swiftboots', 'ironband', 'luckcharm', 'wardcharm', 'oakring', 'owlfeather']);
  RPG.k24IdsMore('mats', ['cragsteel', 'oakheart', 'inkstone']);
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
