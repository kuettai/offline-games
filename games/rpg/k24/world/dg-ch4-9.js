// Pip Knights24 dungeons, ch4-9 and the Void (K4, main path; RPG-RULES 4, lighter): 5 small rooms each, one lock opened
// from another room, each its own layout. Same room-graph shape as dg-ch1-3.js (dg-rooms.js).
// ch9's keep boss has two forms: the Bound Marshal, then his Clasp Heart (boss.forms).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./dg-rooms.js') : root.RPG, G = RPG.k24Group;
  var Rm = RPG.k24Room, F = RPG.k24Foe;
  // A lighter dungeon (4-6 rooms): rooms as [roomId, name, [col, row], kind, extra] where extra.foes is a list of foe
  // numbers (foe p + n, group p_g1 or p_g2 as before); one lock opened from another room.
  function lite(title, chapter, boss, bg, p, list, doors, keys, levers, bossOpts) {
    var rooms = {};
    list.forEach(function (x) {
      var o = Object.assign({}, x[4] || {}), fs = o.foes || [];
      o.foes = fs.map(function (f) { return F(p + f[0], p + '_g' + f[1]); });
      if (x[3] === 'boss') o.boss = { group: p + '_boss', scene: bossOpts.scene || null, sets: bossOpts.sets || null, forms: bossOpts.forms || null, duel: bossOpts.duel || null };
      rooms[x[0]] = Rm(x[1], x[2], x[3], o);
    });
    return { name: title, chapter: chapter, boss: boss, bg: bg, map: { start: list[0][0], rooms: rooms, doors: doors, keys: keys || {}, levers: levers || {} } };
  }
  function ch(items, gold, o) { return Object.assign({ items: items, gold: gold || 0 }, o || {}); }

  RPG.k24Add('dungeons', {
    // ch4: down the millrace, a bent channel (2 x 3). The sluice lever in the Gear Loft drains the Dry Race.
    d_millrace: lite('Millrace', 'ch4', 'millgrinder', 'mill', 'd_millrace', [
      ['pit', 'Wheel Pit', [0, 0], 'mouth', { foes: [[1, 1], [2, 2]], chests: { c_pit: ch(['tonic', 'honeycake'], 100, { was: 'k1' }) } }],
      ['sluice', 'Sluice', [0, 1], 'hall', { foes: [[3, 2], [4, 1]] }],
      ['loft', 'Gear Loft', [1, 1], 'side', { lever: 'sluice', chests: { c_loft: ch(['salve'], 0, { was: 'k2' }) } }],
      ['race', 'Dry Race', [0, 2], 'camp', { chests: { c_race: ch(['ring'], 0, { secret: true, was: 'k3' }) } }],
      ['grinder', 'Grinder Room', [1, 2], 'boss', { foes: [[5, 2]] }]],
      [['pit', 'sluice'], ['sluice', 'loft'], ['sluice', 'race', { lever: 'sluice' }], ['race', 'grinder']], {},
      { sluice: { text: 'The sluice drops. The water runs out of the race.', verb: 'Pull the sluice lever' } }, { scene: 'ch4_grinder' }),
    // ch5: the Under-Market drains, a T of pipes (3 x 3). The Grate Key hangs in the Grate Room.
    d_undermarket: lite('Under-Market', 'ch5', 'tallowgolem', 'sewer', 'd_undermarket', [
      ['drain', 'Drain Gate', [2, 0], 'mouth', { foes: [[1, 1]] }],
      ['run', 'Rat Run', [1, 0], 'hall', { foes: [[2, 2]] }],
      ['grate', 'Grate Room', [0, 0], 'dead', { key: 'gratekey', chests: { c_grate: ch(['smokebomb', 'tonic'], 100, { was: 'k1' }) } }],
      ['drip', 'Drip Camp', [1, 1], 'camp'],
      ['vats', 'Tallow Vats', [1, 2], 'boss', { foes: [[5, 2]] }]],
      [['drain', 'run'], ['run', 'grate'], ['run', 'drip', { lock: 'gratekey' }], ['drip', 'vats']], { gratekey: 'Grate Key' }, {},
      { scene: 'ch5_golem', sets: 'c5_golem' }),
    // ch6: the Bind Mines, a cross of shafts (3 x 3). The chain winch opens the smelter door.
    d_bindmines: lite('Bind Mines', 'ch6', 'runesmelter', 'mine', 'd_bindmines', [
      ['shaft', 'Bind Shaft', [1, 2], 'mouth', { foes: [[1, 1], [2, 2]], chests: { c_shaft: ch(['mineMap', 'tonic'], 100, { was: 'k1' }) } }],
      ['gallery', 'Chain Gallery', [1, 1], 'hall', { foes: [[3, 2], [4, 1]] }],
      ['winch', 'Chain Winch', [0, 1], 'side', { lever: 'chains', chests: { c_winch: ch(['salve', 'antidote'], 0, { was: 'k2' }) } }],
      ['slag', 'Slag Nook', [2, 1], 'camp', { chests: { c_slag: ch(['amulet'], 0, { secret: true, was: 'k3' }) } }],
      ['smelter', 'Smelter', [1, 0], 'boss', { foes: [[5, 2]] }]],
      [['shaft', 'gallery'], ['gallery', 'winch'], ['gallery', 'slag'], ['gallery', 'smelter', { lever: 'chains' }]], {},
      { chains: { text: 'The chains run. The smelter door grinds open.', verb: 'Turn the chain winch' } },
      { scene: 'ch6_smelter', sets: 'c6_mines' }),
    // ch7: up the siege tower, a tall stair with a guard post (2 x 4). The Tower Key is at the Guard Post.
    d_ringmootwalls: lite('Siege Tower', 'ch7', 'siegetower', 'siege', 'd_ringmootwalls', [
      ['foot', 'Tower Foot', [0, 3], 'mouth', { foes: [[1, 1]] }],
      ['stair', 'Wall Stair', [0, 2], 'hall', { foes: [[2, 2]] }],
      ['post', 'Guard Post', [1, 2], 'side', { key: 'towerkey', chests: { c_post: ch(['tonic', 'downfeather'], 100, { was: 'k1' }) } }],
      ['rampart', 'Rampart Camp', [0, 1], 'camp'],
      ['top', 'Siege Tower', [0, 0], 'boss', { foes: [[5, 2]] }]],
      [['foot', 'stair'], ['stair', 'post'], ['stair', 'rampart', { lock: 'towerkey' }], ['rampart', 'top']], { towerkey: 'Tower Key' }, {},
      { scene: 'ch7_tower' }),
    // ch8: the Crag Caves, a step of caves (3 x 2). Breaking the ice on the Frost Shelf frees the Warm Hollow.
    d_cragcaves: lite('Crag Caves', 'ch8', 'ironwolves', 'cave', 'd_cragcaves', [
      ['cave', 'Wolf Cave', [0, 1], 'mouth', { foes: [[1, 1], [2, 2]], chests: { c_cave: ch(['tonic', 'eyewash'], 100, { was: 'k1' }) } }],
      ['gate', 'Ice Gate', [1, 1], 'hall', { foes: [[3, 2], [4, 1]] }],
      ['shelf', 'Frost Shelf', [1, 0], 'side', { lever: 'ice', chests: { c_shelf: ch(['salve'], 0, { was: 'k2' }) } }],
      ['hollow', 'Warm Hollow', [2, 1], 'camp', { chests: { c_hollow: ch(['cape'], 0, { secret: true, was: 'k3' }) } }],
      ['den', 'Iron Den', [2, 0], 'boss', { foes: [[5, 2]] }]],
      [['cave', 'gate'], ['gate', 'shelf'], ['gate', 'hollow', { lever: 'ice' }], ['hollow', 'den']], {},
      { ice: { text: 'The ice cracks. The gate is free.', verb: 'Break the ice' } }, { scene: 'ch8_wolves', sets: 'c8_wolves' }),
    // ch9: Gallow Keep, a gate hall with the gaol and the chapel off it (3 x 3). The Throne Key is in the Gaol.
    d_gallowkeep: lite('Gallow Keep', 'ch9', 'boundmarshal', 'keep', 'd_gallowkeep', [
      ['gate', 'Keep Gate', [0, 2], 'mouth', { foes: [[1, 1], [2, 2]], chests: { c_gate: ch(['downfeather', 'tonic'], 100, { was: 'k1' }) } }],
      ['hall', 'Chain Hall', [1, 2], 'hall', { foes: [[3, 2], [4, 1]] }],
      ['gaol', 'Gaol', [2, 2], 'dead', { key: 'thronekey', chests: { c_gaol: ch(['salve'], 0, { was: 'k2' }) } }],
      ['chapel', 'Chapel', [1, 1], 'camp', { chests: { c_chapel: ch(['kite'], 0, { secret: true, was: 'k3' }) } }],
      ['throne', 'Throne of Chains', [1, 0], 'boss', { foes: [[5, 2]] }]],
      [['gate', 'hall'], ['hall', 'gaol'], ['hall', 'chapel', { lock: 'thronekey' }], ['chapel', 'throne']], { thronekey: 'Throne Key' }, {},
      { scene: 'ch9_marshal', sets: 'c9_done', duel: 'du_odrec', forms: ['d_gallowkeep_boss', 'd_gallowkeep_boss2'] }),
    // the Void: the Edge of the Page, a line of grey rooms with a margin above (4 x 2). The Ink Key is in the Margin.
    d_voidedge: lite('Void Edge', 'void', 'corve', 'void', 'd_voidedge', [
      ['grey', 'Grey Gate', [0, 1], 'mouth', { foes: [[1, 1]] }],
      ['blank', 'Blank Hall', [1, 1], 'hall', { foes: [[2, 2]] }],
      ['margin', 'Margin', [1, 0], 'dead', { key: 'inkkey', chests: { c_margin: ch(['eyewash'], 0, { was: 'k1' }) } }],
      ['well', 'Ink Well', [2, 1], 'camp'],
      ['edge', 'Edge of the Page', [3, 1], 'boss', { foes: [[5, 2]] }]],
      [['grey', 'blank'], ['blank', 'margin'], ['blank', 'well', { lock: 'inkkey' }], ['well', 'edge']], { inkkey: 'Ink Key' }, {},
      { scene: 'v_corve', sets: 'v_done' })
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
