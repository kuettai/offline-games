// Pip Knights24 fixed weapons (K5), one per fighter for the whole game (15.13). No weapon drops, no weapon shops.
// weapons[hero] = { name, reach, kind: 'metal'|'wood', lv: [17 x { atk, mats }] }; index = Smithy level (0 = base).
// Gold per level is tune.js smithGold (shared, KI). The level cap comes from the smith tier (tune.js smithCap);
// smiths[tier] says who raises st.smithTier (K1 / K3 read it). Mats tables follow where each material first drops.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  // Materials for Smithy level n (1-16), by weapon kind. Each list's level n is mats[n - 1].
  var MATS = {
    metal: [{ iron: 2 }, { iron: 3 }, { iron: 3, wyrmscale: 1 }, { iron: 4, wyrmscale: 2 }, { blueore: 3 }, { blueore: 4, iron: 4 },
      { blueore: 5, claspiron: 1 }, { claspiron: 3, blueore: 3 }, { claspiron: 4, runeshard: 1 }, { claspiron: 5, runeshard: 2 },
      { cragsteel: 2, runeshard: 2 }, { cragsteel: 3, claspiron: 4 }, { cragsteel: 4, runeshard: 3 }, { cragsteel: 5, inkstone: 2 },
      { cragsteel: 6, oakheart: 1 }, { cragsteel: 8, oakheart: 2 }],
    wood: [{ fenwood: 2 }, { fenwood: 3 }, { fenwood: 3, wyrmscale: 1 }, { fenwood: 4, wyrmscale: 2 }, { greyoak: 2, blueore: 1 },
      { greyoak: 3, iron: 2 }, { greyoak: 4, honeycomb: 2 }, { greyoak: 4, gullfeather: 2 }, { greyoak: 5, runeshard: 1 },
      { gullfeather: 4, runeshard: 2 }, { greyoak: 6, cragsteel: 1 }, { cragsteel: 2, gullfeather: 4 }, { greyoak: 8, runeshard: 3 },
      { cragsteel: 3, inkstone: 2 }, { greyoak: 8, oakheart: 1 }, { oakheart: 2, cragsteel: 4 }]
  };
  // Build the 17-step table: atk = base + step x n + the old 8%-of-base-per-level part (KI: folded in here so the
  // weapon's whole ATK at level n lives in one place; tune.weaponLvPct is 0). Data only; no game logic here.
  function w(name, reach, kind, base, step) {
    var lv = [{ atk: base, mats: {} }];
    for (var n = 1; n <= 16; n++) lv.push({ atk: Math.round(base + step * n) + Math.round(base * 0.08 * n), mats: MATS[kind][n - 1] });
    return { name: name, reach: reach, kind: kind, lv: lv };
  }
  RPG.k24Add('weapons', {
    aled: w('Ferry Pole', 'M', 'wood', 12, 2.5),
    hedda: w('Carving Knife', 'S', 'metal', 8, 1.8),
    ewan: w('Gate Sword', 'S', 'metal', 11, 2.3),
    tansy: w('Big Ladle', 'S', 'metal', 8, 1.8),
    rook: w('Twin Knives', 'S', 'metal', 11, 2.4),
    ottilie: w('Forge Hammer', 'S', 'metal', 15, 3),
    wyn: w('Fen Longbow', 'L', 'wood', 12, 2.5),
    dunstan: w('Oath Axe', 'S', 'metal', 16, 3.1),
    iolo: w('Road Harp', 'L', 'wood', 8, 1.8),
    ned: w('Stable Lance', 'M', 'wood', 13, 2.7),
    sorrel: w('Thorn Darts', 'L', 'wood', 10, 2.2),
    nell: w('Miner Pick', 'S', 'metal', 13, 2.7),
    anselm: w('Fen Staff', 'M', 'wood', 9, 2),
    horne: w('Captain Spear', 'M', 'metal', 14, 2.8),
    tam: w('Shepherd Crook', 'M', 'wood', 11, 2.2),
    saffi: w('Ink Brush', 'L', 'wood', 8, 1.9),
    linnet: w('Linnet Rapier', 'S', 'metal', 14, 2.9),
    gloamwell: w('Dusk Sabre', 'S', 'metal', 14, 2.9)
  });
  // Smith tiers (index = st.smithTier; cap = tune.js smithCap[tier]). seat / flag: what raises the tier.
  RPG.k24Add('smiths', {
    0: { name: 'Low Ferry forge', seat: null, flag: 'c1_start', text: 'An old village forge: weapons up to level 4.' },
    1: { name: 'Ottilie at the Smithy', seat: 'ottilie', flag: null, text: 'Ottilie sits: weapons up to level 8.' },
    2: { name: 'Ottilie and Nell', seat: 'nell', flag: 'c6_mines', text: 'Nell brings mine lore: weapons up to level 12.' },
    3: { name: 'Restored forge', seat: null, flag: 'c7_done', text: 'The castle forge burns again: weapons up to level 16.' }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
