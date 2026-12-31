// Pip Knights24 materials (K5) for the Smithy (15.13). mats[id] = { name, price (sell), from: [foe and zone ids], zones, chapter }.
// Loaded AFTER the foe files: from = the zones / jobs listed here + every foe whose drops[] lists it (one source of truth).
// Zone ids are place ids (K4 puts the pick-up stops there); 'job:<seat>' = a seat's job reward.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var D = RPG.k24D;
  function m(name, price, zones, chapter) {
    return { name: name, price: price, zones: zones, chapter: chapter, from: zones.slice() };
  }
  var M = {
    fenwood: m('Fen Wood', 4, ['lowferry', 'fenedge'], 'ch1'),
    iron: m('Iron', 8, ['lowferry'], 'ch1'),
    wyrmscale: m('Wyrm Scale', 30, ['mistfen'], 'ch2'),
    greyoak: m('Grey Oak', 40, ['foghollow', 'milldowns'], 'ch3'),
    blueore: m('Blue Ore', 50, ['coppersteps'], 'ch3'),
    claspiron: m('Clasp Iron', 80, ['fencauseway'], 'ch3'),
    honeycomb: m('Honeycomb', 60, ['milldowns', 'job:bee'], 'ch4'),
    gullfeather: m('Gull Feather', 90, ['gullrocks', 'harbourroad'], 'ch5'),
    runeshard: m('Rune Shard', 150, ['ringmoot', 'bindmines'], 'ch2'),
    cragsteel: m('Crag Steel', 260, ['cragpass', 'job:ottilie'], 'ch7'),
    inkstone: m('Ink Stone', 300, ['voidland'], 'void'),
    oakheart: m('Oak Heart', 900, ['gallowcrag'], 'ch8')
  };
  Object.keys(D.drops || {}).forEach(function (foe) {
    D.drops[foe].forEach(function (d) { if (M[d.id] && M[d.id].from.indexOf(foe) < 0) M[d.id].from.push(foe); });
  });
  RPG.k24Add('mats', M);
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
