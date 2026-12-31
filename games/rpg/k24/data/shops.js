// Pip Knights24 shop lists (K5). No weapon shops (15.13). shops[id] = { at: place or room id, chapter, sells: { items, armor,
// accs, runes, mats }, later: [{ flag, add: { ... } }] } - `later` stock joins when the story flag is set.
// Castle rooms (Market, Rune Hall, Back Stall) grow with the story; town shops stay as they were when you left.
// Prices are each entry's own price (items / armor / accs / runes / mats tables). Sell price = half (mats: their price).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('shops', {
    lowferry: { at: 'lowferry', chapter: 'ch1', sells: { items: ['herb', 'antidote', 'eyewash', 'fenbread'], armor: ['cap', 'hood', 'tunic', 'robe'],
      accs: ['boots'], runes: [], mats: ['fenwood', 'iron'] }, later: [] },
    mistfen: { at: 'mistfen', chapter: 'ch2', sells: { items: ['herb', 'salve', 'antidote', 'eyewash', 'smokebomb'], armor: ['mail', 'buckler'],
      accs: ['gloves', 'cape'], runes: ['brook'], mats: ['fenwood'] }, later: [] },
    coppersteps: { at: 'coppersteps', chapter: 'ch3', sells: { items: ['herb', 'salve', 'antidote', 'eyewash', 'downfeather', 'smokebomb'],
      armor: ['helm', 'mail', 'buckler'], accs: ['ring', 'cape'], runes: ['ember', 'stone', 'counter'], mats: ['iron', 'blueore'] }, later: [] },
    millwhistle: { at: 'millwhistle', chapter: 'ch4', sells: { items: ['salve', 'bigsalve', 'cureall', 'downfeather', 'honeycake'],
      armor: ['owlhood', 'scalecoat'], accs: ['amulet', 'owlfeather'], runes: ['gust', 'thorn', 'burnedge'], mats: ['greyoak', 'honeycomb'] }, later: [] },
    tallowmarket: { at: 'tallowmarket', chapter: 'ch5', sells: { items: ['bigsalve', 'tonic', 'mintleaf', 'cureall', 'downfeather', 'smokebomb'],
      armor: ['barbute', 'scalecoat', 'kite'], accs: ['luckcharm', 'swiftboots'], runes: ['lamp', 'venomedge', 'swift', 'drain'],
      mats: ['gullfeather', 'claspiron'] }, later: [] },
    smelteryard: { at: 'smelteryard', chapter: 'ch6', sells: { items: ['tonic', 'cureall', 'downfeather'], armor: ['brigandine', 'oakshield'],
      accs: ['ironband'], runes: ['guard', 'wardskin'], mats: ['claspiron', 'blueore', 'runeshard'] }, later: [] },
    northroad: { at: 'northroad', chapter: 'ch8', sells: { items: ['tonic', 'oakdew', 'cureall', 'downfeather'], armor: ['crownhelm', 'towershield'],
      accs: ['wardcharm', 'oakring'], runes: ['stunedge', 'thornskin'], mats: ['cragsteel'] }, later: [] },
    // castle rooms (DESIGN 15.12)
    market: { at: 'market', chapter: 'ch3', sells: { items: ['herb', 'salve', 'antidote', 'eyewash', 'fenbread'], armor: ['helm', 'mail'],
      accs: ['boots', 'gloves'], runes: [], mats: ['iron', 'fenwood'] },
      later: [{ flag: 'c4_done', add: { items: ['bigsalve', 'cureall', 'honeycake'], armor: ['scalecoat', 'owlhood'] } },
        { flag: 'c6_done', add: { items: ['tonic', 'mintleaf'], armor: ['brigandine', 'kite'], accs: ['amulet'] } },
        { flag: 'c7_done', add: { items: ['oakdew', 'elixir'], armor: ['starrobe', 'towershield'], accs: ['wardcharm'] } }] },
    runehall: { at: 'runehall', chapter: 'ch1', sells: { items: [], armor: [], accs: [], runes: ['ember', 'lamp'], mats: [] },
      later: [{ flag: 'c2_done', add: { runes: ['brook', 'stone', 'counter'] } }, { flag: 'c3_done', add: { runes: ['gust', 'thorn', 'burnedge'] } },
        { flag: 'c5_done', add: { runes: ['swift', 'drain', 'venomedge', 'fury'] } }, { flag: 'c7_done', add: { runes: ['guard', 'wardskin', 'stunedge', 'thornskin'] } }] },
    backstall: { at: 'backstall', chapter: 'ch3', sells: { items: ['smokebomb', 'downfeather'], armor: [], accs: ['cape', 'luckcharm'], runes: ['fury'],
      mats: ['wyrmscale', 'runeshard'] }, later: [{ flag: 'c6_done', add: { mats: ['cragsteel', 'inkstone'] } }] }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
