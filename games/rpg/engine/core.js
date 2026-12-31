// RPG engine part 1: the RPG namespace, API version, small helpers and the seeded fight dice.
// Pure logic (no DOM, no storage, no timers). Loaded by the page and by node (engine/rpg.js).
// The engine never names a hero, foe, place or item: every name comes from the scenario's data.
(function (root) {
  'use strict';
  var RPG = {};
  RPG.API = 1;
  RPG.MIN_API = 1;
  Object.defineProperty(RPG, '_p', { value: {} });

  RPG.clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
  RPG.copy = function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); };
  RPG.keys = function (o) { return Object.keys(o || {}); };

  // 32-bit string hash (FNV-1a), for seeds.
  RPG.hash = function (s) {
    s = String(s);
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  };
  // mulberry32: a small seeded PRNG. Used for fight rolls only (hit, crit, status).
  RPG.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // One fight round's dice: seed of the save + fight number + round, so a reload gives the same rolls.
  RPG.roundRng = function (seed, fightNo, round) { return RPG.rng(RPG.hash(seed + ':' + fightNo + ':' + round)); };

  // A scenario: check the def against the API and freeze nothing (data stays plain, read-only by habit).
  RPG.scenario = function (def) {
    if (!def || typeof def !== 'object') throw new Error('scenario: no def');
    if (!(def.api >= RPG.MIN_API && def.api <= RPG.API)) throw new Error('scenario ' + def.id + ': api ' + def.api + ' is outside ' + RPG.MIN_API + '-' + RPG.API);
    var bad = RPG.check(def.data);
    if (bad.length) throw new Error('scenario ' + def.id + ': ' + bad[0]);
    return def;
  };
  // Every reference in the data resolves. Returns a list of bad paths (empty = fine).
  RPG.check = function (D) {
    var bad = [];
    function need(tab, id, where) { if (id != null && !(D[tab] && D[tab][id])) bad.push(where + ": no " + tab + " '" + id + "'"); }
    RPG.keys(D.heroes).forEach(function (h) {
      var H = D.heroes[h];
      (H.learn || []).forEach(function (l, i) { need('techs', l[1], 'heroes.' + h + '.learn.' + i); });
      RPG.keys(H.gear).forEach(function (s) { need('gear', H.gear[s], 'heroes.' + h + '.gear.' + s); });
    });
    RPG.keys(D.combos).forEach(function (c) { D.combos[c].parts.forEach(function (p, i) { need('techs', p, 'combos.' + c + '.parts.' + i); }); });
    RPG.keys(D.groups).forEach(function (g) { D.groups[g].foes.forEach(function (f, i) { need('foes', f, 'groups.' + g + '.foes.' + i); }); });
    RPG.keys(D.foes).forEach(function (f) { (D.foes[f].drop || []).forEach(function (d, i) { need(D.items[d] ? 'items' : 'gear', d, 'foes.' + f + '.drop.' + i); }); });
    RPG.keys(D.maps).forEach(function (m) {
      var M = D.maps[m];
      RPG.keys(M.places).forEach(function (p) {
        var P = M.places[p], w = 'maps.' + m + '.places.' + p;
        if (P.group) need('groups', P.group, w + '.group');
        if (P.scene) need('scenes', P.scene, w + '.scene');
        if (P.dungeon) need('dungeons', P.dungeon, w + '.dungeon');
      });
      M.links.forEach(function (l, i) { if (!M.places[l[0]] || !M.places[l[1]]) bad.push('maps.' + m + '.links.' + i + ': unknown place'); if (l[2] && l[2].need) need('items', l[2].need, 'maps.' + m + '.links.' + i + '.need'); });
    });
    function loot(L, w) { (L && L.items || []).forEach(function (it, i) { need(D.items[it] ? 'items' : 'gear', it, w + '.items.' + i); }); }
    RPG.keys(D.dungeons).forEach(function (d) {
      D.dungeons[d].rooms.forEach(function (r, ri) {
        var w = 'dungeons.' + d + '.rooms.' + ri;
        (r.foes || []).forEach(function (f, i) { need('groups', f.group, w + '.foes.' + i); });
        RPG.keys(r.chests).forEach(function (k) { loot(r.chests[k], w + '.chests.' + k); RPG.keys(r.chests[k].learn).forEach(function (h) { need('heroes', h, w + '.chests.' + k + '.learn'); need('techs', r.chests[k].learn[h], w + '.chests.' + k + '.learn.' + h); }); });
        (r.walls || []).forEach(function (x, i) { if (x.needTech) need('techs', x.needTech, w + '.walls.' + i + '.needTech'); });
        if (r.boss) { need('groups', r.boss.group, w + '.boss.group'); need('scenes', r.boss.scene, w + '.boss.scene'); need('scenes', r.boss.after, w + '.boss.after'); }
        (r.doors || []).forEach(function (dr, i) { if (!D.dungeons[d].rooms[dr.to]) bad.push(w + '.doors.' + i + ': no room ' + dr.to); });
      });
    });
    RPG.keys(D.maps).forEach(function (m) {
      var M = D.maps[m];
      RPG.keys(M.places).forEach(function (p) {
        var P = M.places[p], w = 'maps.' + m + '.places.' + p;
        loot(P.chest, w + '.chest');
        if (P.shop) need('shops', P.shop, w + '.shop');
        if (P.job) need('jobs', P.job, w + '.job');
        if (P.item) need('items', P.item, w + '.item');
      });
    });
    RPG.keys(D.groups).forEach(function (g) { if (D.groups[g].boss) need('bosses', D.groups[g].boss, 'groups.' + g + '.boss'); });
    RPG.keys(D.bosses).forEach(function (b) {
      var B = D.bosses[b];
      if (B.big && B.big.needs) [].concat(B.big.needs).forEach(function (n, i) { need('foes', n, 'bosses.' + b + '.big.needs.' + i); });
      if (B.spawn) { need('foes', B.spawn.part, 'bosses.' + b + '.spawn.part'); need('foes', B.spawn.foe, 'bosses.' + b + '.spawn.foe'); }
      if (B.ground) [B.ground.part].concat(B.ground.parts || []).forEach(function (n, i) { need('foes', n, 'bosses.' + b + '.ground.' + i); });
      if (B.teach) need('combos', B.teach, 'bosses.' + b + '.teach');
    });
    RPG.keys(D.jobs).forEach(function (j) { loot(D.jobs[j].reward, 'jobs.' + j + '.reward'); if (D.jobs[j].need.won && !RPG.keys(D.maps).some(function (m) { return D.maps[m].places[D.jobs[j].need.won]; })) bad.push('jobs.' + j + '.need.won: no place'); });
    RPG.keys(D.shops).forEach(function (s) { D.shops[s].stock.forEach(function (it, i) { need(D.items[it] ? 'items' : 'gear', it, 'shops.' + s + '.stock.' + i); }); });
    RPG.keys(D.techs).forEach(function (t) { if (D.techs[t].status) need('status', D.techs[t].status, 'techs.' + t + '.status'); });
    RPG.keys(D.foes).forEach(function (f) { (D.foes[f].moves || []).forEach(function (M, i) { if (M.status) need('status', M.status, 'foes.' + f + '.moves.' + i); }); });
    if (D.start) {
      need('maps', D.start.map, 'start.map');
      D.start.party.forEach(function (h, i) { need('heroes', h, 'start.party.' + i); });
      if (D.start.scene) need('scenes', D.start.scene, 'start.scene');
      RPG.keys(D.start.items).forEach(function (it) { need('items', it, 'start.items.' + it); });
    }
    if (RPG.checkTowns) bad = bad.concat(RPG.checkTowns(D));
    return bad;
  };
  // The id manifest: every defined id is listed, every listed id is defined. Returns bad paths.
  RPG.checkIds = function (D, ids, tables) {
    var bad = [];
    if (!ids) return ['no id manifest'];
    tables.forEach(function (t) {
      var have = RPG.keys(D[t]), list = ids[t] || [];
      have.forEach(function (id) { if (list.indexOf(id) < 0) bad.push(t + " '" + id + "' is defined but not in ids.js"); });
      list.forEach(function (id) { if (have.indexOf(id) < 0) bad.push(t + " '" + id + "' is in ids.js but not defined"); });
    });
    RPG.keys(ids).forEach(function (t) { if (tables.indexOf(t) < 0) bad.push('ids.js: unknown table ' + t); });
    return bad.concat(RPG.check(D));
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
  else root.RPG = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
