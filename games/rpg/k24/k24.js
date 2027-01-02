// Pip Knights24: the k24 registry. Loaded first of the k24 files (after the shared games/rpg/engine files).
// Every k24 data file calls RPG.k24Add(table, entries); every k24 logic file only ADDS RPG.k24* functions.
// No k24 file changes an existing RPG.* function at load time (Star Crew and Ribbon load no k24 file at all).
// The page swap of RPG.startFight / RPG.playRound lives in games/pipknights24/play-hooks.js only (CONTRACT.md sec 6).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../engine/rpg.js') : root.RPG;

  // The one scenario def for Knights24. Tables are filled by the data, story and world files.
  var D = RPG.k24D || {
    id: 'knights24', saveKey: 'og.pipknights24.v1',
    rules: { rows: true, unite: true, runes: 'k24', combos: false, knots: false, steps: false, enableJunkSellAll: false },
    tune: {}, heroes: {}, people: {}, seats: {}, bonds: {}, unites: {}, duels: {}, chapters: {}, scenes: {}, events: {},
    boards: {}, dungeons: {}, night: {}, gone: {}, back: {}, void: {},
    items: {}, armor: {}, accs: {}, mats: {}, runes: {}, weapons: {}, foes: {}, groups: {}, bosses: {}, drops: {},
    army: { battles: {}, powers: {}, roles: {} }, status: {}
  };
  RPG.k24D = D;

  // Add entries to a table. table: 'items' or 'army.powers'. Throws on a duplicate key, or on a key that ids.js
  // does not list for that table (when ids.js lists the table). Returns the table.
  RPG.k24Add = function (table, entries) {
    var path = table.split('.'), t = D;
    path.forEach(function (p) { if (!t[p]) t[p] = {}; t = t[p]; });
    var lists = RPG.k24Ids ? RPG.k24IdTable(table) : null, allow = null;
    if (lists) allow = [].concat.apply([], lists.map(function (n) { return RPG.k24Ids[n] || []; }));
    Object.keys(entries).forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(t, k)) throw new Error('k24: duplicate ' + table + '.' + k);
      if (allow && allow.indexOf(k) < 0) throw new Error('k24: ' + table + '.' + k + ' is not in ids.js');
      t[k] = entries[k];
    });
    return t;
  };
  // Which ids.js list guards a table (null = free keys, e.g. chapters' scenes).
  var ID_TABLE = { heroes: ['heroes'], people: ['people'], seats: ['seats'], duels: ['duels'], chapters: ['chapters'],
    boards: ['boards'], dungeons: ['dungeons'], night: ['nightStops'], gone: ['fallen'], items: ['items'], armor: ['armor'],
    accs: ['accs'], mats: ['mats'], runes: ['runes'], weapons: ['heroes'], foes: ['foes', 'bosses'], bosses: ['bosses'],
    unites: ['unites'], bonds: ['unites'], 'army.battles': ['armyBattles'], 'army.powers': ['armyPowers'], 'army.roles': ['seats'] };
  RPG.k24IdTable = function (table) { return ID_TABLE[table] || null; };
  // A line's own new ids (its folder's ids-more.js), until the integrator folds them into ids.js.
  RPG.k24IdsMore = function (list, ids) { var L = RPG.k24Ids[list] = RPG.k24Ids[list] || []; ids.forEach(function (i) { if (L.indexOf(i) < 0) L.push(i); }); };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
