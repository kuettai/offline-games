// Pip Knights24 armor and accessories (K5), 15.13: Head, Body, Shield (heroes with shield: true), 1-2 Accessories.
// armor[id] = { slot: head|body|shield, def, mods, price, who: [heroIds] | null (null = anyone), wear, chapter, name }.
// who is built from heroes[].wear here (data step, once at load). accs[id] = { mods, pct, effect, text, price, chapter, name }:
// pct is a stated % chance shown on the card (15.8), null when the accessory is a flat mod only.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var H = RPG.k24D.heroes;
  function who(wear) {
    if (!wear) return null;
    return Object.keys(H).filter(function (id) { return wear.indexOf(H[id].wear) >= 0; });
  }
  function a(name, slot, def, mods, price, wear, chapter) {
    return { name: name, slot: slot, def: def, mods: mods, price: price, who: who(wear), wear: wear || null, chapter: chapter };
  }
  var HL = ['heavy', 'light'], LR = ['light', 'robe'];
  RPG.k24Add('armor', {
    cap: a('Reed Cap', 'head', 2, {}, 40, null, 'ch1'),
    hood: a('Fen Hood', 'head', 2, { will: 2 }, 60, LR, 'ch1'),
    helm: a('Iron Helm', 'head', 5, {}, 300, ['heavy'], 'ch3'),
    owlhood: a('Owl Hood', 'head', 5, { will: 3 }, 420, LR, 'ch4'),
    barbute: a('Barbute', 'head', 9, {}, 1100, ['heavy'], 'ch5'),
    crownhelm: a('Crag Crown', 'head', 14, { will: 3 }, 3600, HL, 'ch8'),
    tunic: a('Ferry Tunic', 'body', 3, {}, 60, null, 'ch1'),
    robe: a('Carver Robe', 'body', 3, { will: 3 }, 70, ['robe'], 'ch1'),
    mail: a('Ring Mail', 'body', 7, { spd: -1 }, 260, ['heavy'], 'ch2'),
    scalecoat: a('Wyrm Scale Coat', 'body', 10, {}, 900, HL, 'ch4'),
    brigandine: a('Brigandine', 'body', 15, {}, 2400, HL, 'ch6'),
    platecoat: a('Foreman Plate', 'body', 22, { spd: -1 }, 5200, ['heavy'], 'ch6'),
    starrobe: a('Star Robe', 'body', 14, { will: 8 }, 4200, ['robe'], 'ch7'),
    buckler: a('Buckler', 'shield', 3, {}, 120, null, 'ch2'),
    kite: a('Kite Shield', 'shield', 7, {}, 800, null, 'ch5'),
    oakshield: a('Oak Shield', 'shield', 11, { hp: 20 }, 2200, null, 'ch6'),
    towershield: a('Tower Shield', 'shield', 16, { spd: -1 }, 4800, null, 'ch7')
  });
  RPG.k24Add('accs', {
    boots: { name: 'Fen Boots', mods: { spd: 1 }, pct: null, price: 60, chapter: 'ch1' },
    gloves: { name: 'Grip Gloves', mods: { aim: 3 }, pct: null, price: 150, chapter: 'ch2' },
    cape: { name: 'Mist Cape', mods: { dodge: 3 }, pct: null, price: 220, chapter: 'ch2' },
    ring: { name: 'Copper Ring', mods: { will: 4 }, pct: null, price: 300, chapter: 'ch3' },
    amulet: { name: 'Clear Amulet', mods: {}, pct: 30, effect: { resist: ['poison', 'blind', 'bind'] }, text: '30% to block Poison, Blind, Bind', price: 700, chapter: 'ch4' },
    owlfeather: { name: 'Owl Feather', mods: { aim: 4, dodge: 2 }, pct: null, price: 900, chapter: 'ch4' },
    luckcharm: { name: 'Luck Charm', mods: {}, pct: 10, effect: { crit: 10 }, text: '+10% to land a critical hit', price: 1400, chapter: 'ch5' },
    swiftboots: { name: 'Swift Boots', mods: { spd: 3 }, pct: null, price: 1600, chapter: 'ch5' },
    ironband: { name: 'Iron Band', mods: { atk: 4 }, pct: null, price: 1800, chapter: 'ch6' },
    wardcharm: { name: 'Ward Charm', mods: { def: 2 }, pct: 25, effect: { halve: 1 }, text: '25% to take half damage', price: 3000, chapter: 'ch7' },
    oakring: { name: 'Oak Ring', mods: { hp: 40, will: 4 }, pct: null, price: 4000, chapter: 'ch8' }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
