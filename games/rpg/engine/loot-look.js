// RPG engine part 14: the loot screen's look (rpg-loot-variety DESIGN.md). Pure: which drops are news (a tier each),
// which stage, banner and chest the screen shows, the front heroes, the leftovers on the ground and the moments that
// move (boss chest, best gear, level ups; max 3). Two scenario switches, both ON when missing (a game that should not
// have it sets false): rules.lootStage (stage, banner, chest kind, party, leftovers) and rules.lootMoves (the moments).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;
  var CHEST = { fight: 'pouch', elite: 'crate', boss: 'boss', chest: 'chest', job: 'parcel', find: 'pouch', duel: 'pouch' };
  var MAX_MOMENTS = 3, MAX_BITS = 5;

  RPG.lootOn = function (D, key) { return !(D.rules && D.rules[key] === false); };
  // plain (potion, junk, gold), key (a key item: a still tag), gear (grade c), rare (grade r or e)
  RPG.lootTier = function (D, id) {
    var G = D.gear && D.gear[id];
    if (G) return G.grade === 'r' || G.grade === 'e' ? 'rare' : 'gear';
    var I = D.items && D.items[id];
    return I && I.key ? 'key' : 'plain';
  };
  // A won fight's kind: boss (a boss sheet or a dungeon boss room), elite (any elite foe), else fight.
  RPG.lootFightKind = function (D, groupId, ctxKind) {
    var G = D.groups && D.groups[groupId];
    if (ctxKind === 'boss' || (G && G.boss)) return 'boss';
    var foes = (G && G.foes) || [];
    return foes.some(function (f) { return D.foes[f] && D.foes[f].elite; }) ? 'elite' : 'fight';
  };
  // The moments, in play order: the boss chest, the best gear (rare before common, first wins a tie), each level up.
  RPG.lootMoments = function (D, src, items, ups) {
    var out = [], best = null, bestTier = '';
    if (src.kind === 'boss') out.push({ kind: 'boss' });
    (items || []).forEach(function (id) {
      var t = RPG.lootTier(D, id);
      if ((t === 'rare' && bestTier !== 'rare') || (t === 'gear' && !best)) { best = id; bestTier = t; }
    });
    if (best) out.push({ kind: bestTier, id: best });
    (ups || []).forEach(function (u) { out.push({ kind: 'up', hero: u.hero }); });
    return out.slice(0, MAX_MOMENTS);
  };
  // src: { kind: fight|elite|boss|chest|job|find|duel, bg, title, sub }; loot: { items }; ups: [{ hero }].
  RPG.lootLook = function (D, st, src, loot, ups) {
    src = src || { kind: 'chest' };
    var kind = CHEST[src.kind] ? src.kind : 'chest', map = st.map && D.maps[st.map.id], dg = RPG.dgDef(D, st), room = RPG.dgRoom(D, st);
    var inTown = !!(st.dg && st.dg.town);
    var banner = kind === 'boss' ? 'crown' : kind === 'job' || inTown ? 'tag' : kind === 'find' ? 'scroll' : dg ? 'plaque' : 'sign';
    // A town job or anything won in a town shows that town's own look (RPG-RULES 3), not the route's stage: the walkable
    // town (or its room) look, else the town on the map place you stand on, else a plain town in the game's colours.
    var town = null;
    if (inTown || kind === 'job') {
      var here = !inTown && map && st.map && map.places && map.places[st.map.at], T = inTown ? dg : here && here.town && D.towns && D.towns[here.town];
      town = { look: (inTown && room && room.look) || (T && T.look) || '', name: (T && T.name) || (here && here.name) || '' };
    }
    var title = src.title || (town && town.name) || (dg && dg.name) || (map && map.name) || '';
    var sub = src.sub || (room && room.name) || (kind === 'job' ? 'Job reward' : kind === 'chest' ? 'Chest' : '');
    var bg = town ? '' : src.bg || (dg && dg.bg) || (map && map.bg) || '';
    var bits = [];
    (loot && loot.items || []).forEach(function (id) { var I = (D.items && D.items[id]) || (D.gear && D.gear[id]); if (I && I.left && bits.length < MAX_BITS) bits.push(I.left); });
    var party = (st.party || []).filter(function (h) { return !RPG.isGuest(st, h); }).slice(0, 2);
    return { stage: RPG.lootOn(D, 'lootStage'), bg: bg, town: town ? town.look || 'town' : '', banner: banner, title: title, sub: sub, chest: CHEST[kind], party: party, left: bits,
      moments: RPG.lootOn(D, 'lootMoves') ? RPG.lootMoments(D, { kind: kind }, loot && loot.items, ups) : [] };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
