// Pip Ember & Ribbon scenario: joins the data files and the id manifests into one table set, checks every id, and
// hands it to the engine. No game logic here. Each data file pushes { file, <table>: { id: ... } } onto RPGRibbonParts
// (or exports it in node). Each id file (ids.js, chN/ids.js) pushes { file, ids: { table: [ids] } } onto
// RPGRibbonIdParts; mergeIds joins them, and an id listed in two files is an error. Contract: build-plan/CONTRACT.md.
(function (root) {
  'use strict';
  var RPG = root.RPG || (typeof require === 'function' ? require('../../engine/rpg.js') : null);
  var TABLES = ['heroes', 'techs', 'combos', 'status', 'foes', 'groups', 'bosses', 'items', 'gear', 'maps', 'dungeons', 'scenes', 'jobs', 'shops', 'towns', 'people'];
  var SINGLE = ['start', 'exp', 'rules', 'text'];
  // One manifest from the id files, in load order. An unknown table or an id listed twice throws.
  function mergeIds(list) {
    var out = {}, from = {};
    list.forEach(function (p) {
      Object.keys(p.ids).forEach(function (t) {
        if (TABLES.indexOf(t) < 0) throw new Error(p.file + ': unknown id table ' + t);
        out[t] = out[t] || [];
        p.ids[t].forEach(function (id) {
          if (from[t + ':' + id]) throw new Error(p.file + ': ' + t + " '" + id + "' is already listed in " + from[t + ':' + id]);
          from[t + ':' + id] = p.file; out[t].push(id);
        });
      });
    });
    return out;
  }
  // Join parts. Two files defining the same id is an error (each job owns its own ids). A later chapter's
  // learnAdd: { heroId: [[lv, techId]] } adds techs to a hero heroes.js owns, learned from chapter N on ([lv, techId, N]).
  function join(parts) {
    var D = {}, from = {}, adds = [];
    TABLES.forEach(function (t) { D[t] = {}; });
    parts.forEach(function (p) {
      Object.keys(p).forEach(function (t) {
        if (t === 'file') return;
        if (t === 'learnAdd') { adds.push(p); return; }
        if (SINGLE.indexOf(t) >= 0) { if (D[t]) throw new Error(p.file + ': ' + t + ' is already set by ' + from[t]); D[t] = p[t]; from[t] = p.file; return; }
        if (TABLES.indexOf(t) < 0) throw new Error(p.file + ': unknown table ' + t);
        Object.keys(p[t]).forEach(function (id) {
          if (D[t][id]) throw new Error(p.file + ': ' + t + " '" + id + "' is already in " + from[t + ':' + id]);
          D[t][id] = p[t][id]; from[t + ':' + id] = p.file;
        });
      });
    });
    adds.forEach(function (p) {
      Object.keys(p.learnAdd).forEach(function (h) {
        var H = D.heroes[h], m = /^ch(\d+)\//.exec(p.file), ch = m ? +m[1] : 0;
        if (!H) throw new Error(p.file + ": learnAdd for no hero '" + h + "'");
        D.heroes[h] = Object.assign({}, H, { learn: H.learn.concat(p.learnAdd[h].map(function (l) { return ch ? [l[0], l[1], ch] : l; })).sort(function (a, b) { return a[0] - b[0]; }) });
      });
    });
    return D;
  }
  function build(parts, ids) {
    var D = join(parts);
    var def = {
      id: 'pipribbon', api: 1, name: 'Pip Ember & Ribbon', save: 'og.pipribbon.v1', data: D, ids: ids,
      hooks: { ending: function () { return D.text.endTitle; } },
      art: root.RPGRibbonArt || null   // { hero, face, foe, place, placeFill, bg, tiles, ... } from scenario/ribbon/art/
    };
    var bad = RPG.checkIds(D, ids, TABLES);
    if (bad.length) throw new Error('pipribbon: ' + bad[0]);
    return RPG.scenario(def);
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { build: build, join: join, mergeIds: mergeIds, TABLES: TABLES };
  else root.RPGScenario = build(root.RPGRibbonParts || [], mergeIds(root.RPGRibbonIdParts || []));
})(typeof window !== 'undefined' ? window : globalThis);
