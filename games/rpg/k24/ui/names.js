// Pip Knights24 screens (K6): words shown for ids. K3's story/text.js (D.text[kind][id], a string or { name }) wins;
// this table is the fallback for ids K3 has no word for.
// Data only. Cast renames from rpg3-knights/cast/CAST.md: corvane = Sir Gloamwell, varn = Captain Banwick, kroll = Warden Hask.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  K24UI.NAMES = {
    heroes: { aled: 'Aled', hedda: 'Hedda', ewan: 'Ewan', tansy: 'Tansy', rook: 'Rook', ottilie: 'Ottilie', wat: 'Wat', wyn: 'Wyn',
      clem: 'Clem', marta: 'Marta', dunstan: 'Dunstan', bee: 'Bee', kit: 'Kit', mags: 'Mags', iolo: 'Iolo', rosamund: 'Rosamund',
      ned: 'Ned', sorrel: 'Sorrel', nell: 'Nell', anselm: 'Anselm', horne: 'Horne', wilda: 'Wilda', tam: 'Tam', saffi: 'Saffi',
      linnet: 'Linnet', corvane: 'Sir Gloamwell', gloamwell: 'Sir Gloamwell' },
    people: { odrec: 'Marshal Odrec', corve: 'Corve', brask: 'Sgt. Brask', varn: 'Captain Banwick', banwick: 'Captain Banwick', hask: 'Warden Hask', harl: 'Foreman Harl', sedge: 'Sedge',
      kroll: 'Warden Hask', oldsquire: 'The Old Squire', swordmaster: 'The Swordmaster', pedlar: 'The Pedlar',
      deserters: 'Deserters', ferryfolk: 'Ferry folk', nightwatch: 'The Night Watch' },
    foes: { kroll: 'Warden Hask', claspforeman: 'Foreman Harl', corve: 'Corve' },
    places: { lowferry: 'Low Ferry', fenedge: 'Fen Edge', mistfen: 'Mistfen', ringmoot: 'Ringmoot', coppersteps: 'Copper Steps',
      fencauseway: 'Fen Causeway', foghollow: 'Fog Hollow', millwhistle: 'Millwhistle', milldowns: 'Mill Downs',
      tallowmarket: 'Tallow Market', harbourroad: 'Harbour Road', gullrocks: 'Gull Rocks', sealskerry: 'Seal Skerry',
      mineroad: 'Mine Road', bindmines: 'Bind Mines', smelteryard: 'Smelter Yard', northroad: 'North Road', cragpass: 'Crag Pass',
      gallowcrag: 'Gallowcrag', voidland: 'The Void' },
    rooms: { runehall: 'Rune Hall', warroom: 'War Room', kitchen: 'Kitchen', backstall: 'Back Stall', smithy: 'Smithy',
      workshop: 'Workshop', lodge: 'Lodge', belltower: 'Bell Tower', library: 'Library', yard: 'Training Yard', farm: 'Farm',
      postroom: 'Post Room', docks: 'Docks', musichall: 'Music Hall', treasury: 'Treasury', stables: 'Stables',
      apothecary: 'Apothecary', mineshaft: 'Mine Shaft', chapel: 'Chapel', barracks: 'Barracks', maproom: 'Map Room',
      watchwall: 'Watch Wall', starloft: 'Star Loft', roundoak: 'Round Oak', inn: 'Inn', market: 'Market', storeroom: 'Store Room' },
    chapters: { ch1: 'Seed in the Mud', ch2: 'The Drowned Gate', ch3: 'Bells on the Causeway', ch4: 'Mill and Hive',
      ch5: 'Tallow and Tide', ch6: 'The Bind Mines', ch7: 'Siege of Ringmoot', ch8: 'The North Road', ch9: 'Gallowcrag',
      void: 'The Void' }
  };
  // name(kind, id): D.text.names[kind][id] (K3) first, then the table above, then the id itself.
  K24UI.name = function (kind, id) {
    var D = K24UI.D && K24UI.D(), T = D && D.text && D.text[kind];
    if (kind === 'heroes' && D && D.text && D.text.heroAlias && D.text.heroAlias[id] && T && T[D.text.heroAlias[id]]) id = D.text.heroAlias[id];
    var t = T && T[id];
    if (t) return typeof t === 'string' ? t : t.name || id;
    var N = K24UI.NAMES[kind];
    if (N && N[id]) return N[id];
    if (kind === 'foes') { var F = D && D.foes && D.foes[id]; if (F && F.name) return F.name; }
    return id ? String(id).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, function (c) { return c.toUpperCase(); }) : '';
  };
  K24UI.who = function (id) { return K24UI.NAMES.heroes[id] ? K24UI.name('heroes', id) : K24UI.name('people', id); };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
