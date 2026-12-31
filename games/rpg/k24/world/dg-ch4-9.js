// Pip Knights24 dungeons, ch4-9 and the Void (K4, main path): two or three rooms each, the last one the boss room.
// Same shape as dg-ch1-3.js. ch9's keep boss has two forms: the Bound Marshal, then his Clasp Heart (boss.forms).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./dg-rooms.js') : root.RPG, G = RPG.k24Group;
  var R = RPG.k24Rooms, row = RPG.k24Patrol, D2 = RPG.k24Doors;
  // A short dungeon: an entry hall (exit at the bottom), an optional middle room, and the boss room.
  function short(name, chapter, boss, bg, p, mid, opts) {
    var rooms = [{ name: name[0], floor: 1, start: [4, 9], exit: [4, 10], tiles: R.short, doors: D2(0),
      foes: [{ id: p + '1', group: p + '_g1', route: row(6, 1, 7), sight: 1 }, { id: p + '2', group: p + '_g2', route: row(3, 1, 7), sight: 1 }],
      chests: { k1: { at: [1, 8], items: opts.loot1 || ['tonic'], gold: opts.gold || 100 } } }];
    if (mid) rooms.push({ name: name[1], floor: 1, start: [4, 9], tiles: R.gate, doors: D2(1), pad: [1, 9],
      sw: { at: [7, 8], text: opts.swText || 'Something clanks. The gate opens.' },
      foes: [{ id: p + '3', group: p + '_g2', route: row(4, 1, 7), sight: 1 }, { id: p + '4', group: p + '_g1', route: row(2, 1, 7), sight: 1 }],
      chests: { k2: { at: [7, 1], items: opts.loot2 || ['salve'], gold: 0 }, k3: { at: [1, 6], items: opts.secret || ['downfeather'], gold: 0, secret: true } } });
    var n = rooms.length;
    rooms.push({ name: name[name.length - 1], floor: 1, start: [4, 9], tiles: R.boss, doors: D2(n, true), camp: [2, 7],
      foes: [{ id: p + '5', group: p + '_g2', route: row(6, 3, 7), sight: 1 }],
      boss: { at: [4, 1], group: p + '_boss', scene: opts.scene || null, sets: opts.sets || null, forms: opts.forms || null, duel: opts.duel || null } });
    return { name: opts.title, chapter: chapter, boss: boss, floors: 1, bg: bg, rooms: rooms };
  }

  RPG.k24Add('dungeons', {
    d_millrace: short(['Wheel Pit', 'Sluice', 'Grinder Room'], 'ch4', 'millgrinder', 'mill', 'd_millrace', true,
      { title: 'Millrace', scene: 'ch4_grinder', loot1: ['tonic', 'honeycake'], secret: ['ring'], swText: 'The sluice drops. The water runs out.' }),
    d_undermarket: short(['Drain Gate', 'Tallow Vats'], 'ch5', 'tallowgolem', 'sewer', 'd_undermarket', false,
      { title: 'Under-Market', scene: 'ch5_golem', sets: 'c5_golem', loot1: ['smokebomb', 'tonic'] }),
    d_bindmines: short(['Bind Shaft', 'Chain Gallery', 'Smelter'], 'ch6', 'runesmelter', 'mine', 'd_bindmines', true,
      { title: 'Bind Mines', scene: 'ch6_smelter', sets: 'c6_mines', loot1: ['mineMap', 'tonic'], loot2: ['salve', 'antidote'], secret: ['amulet'] }),
    d_ringmootwalls: short(['Tower Foot', 'Siege Tower'], 'ch7', 'siegetower', 'siege', 'd_ringmootwalls', false,
      { title: 'Siege Tower', scene: 'ch7_tower', loot1: ['tonic', 'downfeather'] }),
    d_cragcaves: short(['Wolf Cave', 'Ice Gate', 'Iron Den'], 'ch8', 'ironwolves', 'cave', 'd_cragcaves', true,
      { title: 'Crag Caves', scene: 'ch8_wolves', sets: 'c8_wolves', loot1: ['tonic', 'eyewash'], secret: ['cape'], swText: 'The ice cracks. The gate is free.' }),
    d_gallowkeep: short(['Keep Gate', 'Chain Hall', 'Throne of Chains'], 'ch9', 'boundmarshal', 'keep', 'd_gallowkeep', true,
      { title: 'Gallow Keep', scene: 'ch9_marshal', sets: 'c9_done', duel: 'du_odrec', forms: ['d_gallowkeep_boss', 'd_gallowkeep_boss2'], loot1: ['downfeather', 'tonic'], secret: ['kite'] }),
    d_voidedge: short(['Grey Gate', 'Edge of the Page'], 'void', 'corve', 'void', 'd_voidedge', false,
      { title: 'Void Edge', scene: 'v_corve', sets: 'v_done', loot1: ['eyewash'], gold: 0 })
  });

  RPG.k24Add('groups', {
    d_millrace_g1: G(['millwolf', 'claspfoot'], ['claspbow']),
    d_millrace_g2: G(['claspspear', 'claspfoot'], ['claspmage']),
    d_millrace_boss: G(['millgrinder'], ['claspmage'], 'millgrinder'),
    d_undermarket_g1: G(['dockthug', 'dockthug'], ['claspgunner']),
    d_undermarket_g2: G(['dockthug', 'claspspear'], ['claspmage']),
    d_undermarket_boss: G(['tallowgolem'], ['dockthug', 'dockthug'], 'tallowgolem'),
    d_bindmines_g1: G(['minebound', 'minebound'], ['smeltimp']),
    d_bindmines_g2: G(['minebound', 'claspspear'], ['smeltimp', 'claspmage']),
    d_bindmines_boss: G(['runesmelter'], ['smeltimp', 'smeltimp'], 'runesmelter'),
    d_ringmootwalls_g1: G(['siegeram', 'claspknight'], ['claspgunner']),
    d_ringmootwalls_g2: G(['claspknight', 'claspknight'], ['claspmage']),
    d_ringmootwalls_boss: G(['siegetower'], ['claspgunner', 'claspgunner'], 'siegetower'),
    d_cragcaves_g1: G(['ironhound', 'ironhound']),
    d_cragcaves_g2: G(['ironhound', 'ironhound'], ['crageagle']),
    d_cragcaves_boss: G(['ironwolves', 'ironhound'], ['ironhound'], 'ironwolves'),
    d_gallowkeep_g1: G(['chainguard', 'claspknight'], ['gallowshade']),
    d_gallowkeep_g2: G(['chainguard', 'chainguard'], ['gallowshade', 'claspmage']),
    d_gallowkeep_boss: G(['boundmarshal'], ['chainguard', 'chainguard'], 'boundmarshal'),
    d_gallowkeep_boss2: G(['claspheart'], [], 'claspheart'),
    d_voidedge_g1: G(['inkblot', 'inkblot'], ['greytile']),
    d_voidedge_g2: G(['greytile', 'greytile'], ['inkblot']),
    d_voidedge_boss: G(['inkblot', 'inkblot'], ['corve'], 'corve')
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
