// Pip Knights24 screens (KI join): a dungeon as a room list (K24UI.screens.dungeon { dungeon, back, won, result }).
// shortcut: the preview walks K4's dungeons room by room as cards (fights, chests, the boss room), not on the tile
// grid; a walkable tile screen is a later round. Pure helper: K24UI.dgRooms(D, st, id) -> [{ i, name, fights, chests, boss }].
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var h = function () { return K24UI.h.apply(null, arguments); }, btn = function () { return K24UI.btn.apply(null, arguments); };
  function RPG() { return root.RPG || (typeof module !== 'undefined' && module.exports ? require('../k24.js') : null); }

  // Save part: st.dg[id] = { won: { 'room.foe': true }, chest: { key: true }, boss: true }
  K24UI.dgState = function (st, id) { st.dg = st.dg || {}; return (st.dg[id] = st.dg[id] || { won: {}, chest: {}, boss: false }); };
  K24UI.dgRooms = function (D, st, id) {
    var G = D.dungeons[id], S = K24UI.dgState(st, id), open = true;
    return G.rooms.map(function (R, i) {
      var fights = (R.foes || []).filter(function (f) { return D.groups[f.group]; }).map(function (f) { return { key: i + '.' + f.id, group: f.group, done: !!S.won[i + '.' + f.id] }; });
      var chests = Object.keys(R.chests || {}).map(function (k) { var C = R.chests[k]; return { key: k, items: C.items || [], gold: C.gold || 0, secret: !!C.secret, done: !!S.chest[k] }; });
      var row = { i: i, name: R.name, open: open, fights: fights, chests: chests, boss: R.boss ? Object.assign({ done: S.boss }, R.boss) : null, camp: !!(R.camp || R.pad) };
      // the next room opens once this room's fights are won (keys and switches are walked past in the preview)
      if (fights.some(function (x) { return !x.done; })) open = false;
      return row;
    });
  };
  K24UI.dgBossWin = function (D, st, id) {
    var G = D.dungeons[id], R = G.rooms[G.rooms.length - 1], S = K24UI.dgState(st, id);
    S.boss = true;
    [].concat((R.boss && R.boss.sets) || []).forEach(function (f) { if (f) st.flags[f] = true; });
  };

  // A fight came back to the dungeon (args.won = 'room.foe' or 'boss'): mark it; after the boss, K3's after scene.
  K24UI.dgBack = function (D, st, a) {
    var id = a.dungeon, G = D.dungeons[id], S = K24UI.dgState(st, id), back = a.back || { screen: 'board', args: {} };
    if (a.result && a.result.over === 'lose') return K24UI.flow.lose(D, st);   // KI fix round 1: back to the last rest, healed
    if (!(a.won && a.result && a.result.over === 'win')) return null;
    if (a.won !== 'boss') { S.won[a.won] = true; K24UI.save(); return null; }
    K24UI.dgBossWin(D, st, id); K24UI.save();
    // a two-form boss (K4 forms): each form's after scene in turn (form 1's scene starts form 2's fight)
    var BR = G.rooms[G.rooms.length - 1].boss, ids = (BR.forms || [BR.group]).map(function (g) { return K24UI.flow.bossOf(D, g); });
    var here = { screen: 'dungeon', args: { dungeon: id, back: back, won: 'boss' } };   // a form-2 fight comes back here
    for (var i = 0; i < ids.length; i++) { var r = ids[i] && K24UI.flow.bossAfter(D, st, ids[i], i < ids.length - 1 ? here : back); if (r) return r; }
    return null;
  };

  K24UI.screens.dungeon = {
    open: function (host, a) {
      var D = K24UI.D(), st = K24UI.st, R = RPG(), id = a.dungeon, G = D.dungeons[id], S = K24UI.dgState(st, id);
      var back = a.back || { screen: 'board', args: {} }, self = { screen: 'dungeon', args: { dungeon: id, back: back } };
      st.inDungeon = id;
      var nx = K24UI.dgBack(D, st, a);   // a fight came back
      if (nx) { K24UI.go(nx.screen, nx.args); return; }
      host.classList.add('k24-room', 'k24-dungeon');
      K24UI.top(host, G.name || 'Dungeon', function () { st.inDungeon = null; K24UI.go(back.screen, back.args); });
      if (a.lost) K24UI.toast('The party wakes at the camp. Everyone is back to full HP.');
      var rooms = K24UI.dgRooms(D, st, id);
      rooms.forEach(function (r) {
        var kids = [h('h3', { text: (r.i + 1) + '. ' + r.name })];
        if (!r.open) { kids.push(h('p', { class: 'k24-mute', text: 'Clear the room before to go on.' })); }
        else {
          r.fights.forEach(function (x, n) {
            kids.push(x.done ? h('p', { class: 'k24-mute', text: 'Foes ' + (n + 1) + ': beaten.' }) :
              btn('Fight foes ' + (n + 1), function () { K24UI.go('fight5', { group: x.group, back: { screen: 'dungeon', args: { dungeon: id, back: back, won: x.key } } }); }, 'k24-go'));
          });
          r.chests.forEach(function (c) {
            kids.push(c.done ? h('p', { class: 'k24-mute', text: 'Chest: taken.' }) : btn(c.secret ? 'Search the cracked wall' : 'Open the chest', function () {
              S.chest[c.key] = true; c.items.forEach(function (i) { R.k24BagAdd(st, i, 1); }); st.gold += c.gold;
              K24UI.save(); K24UI.toast(c.items.map(function (i) { return K24UI.name('items', i); }).concat(c.gold ? [c.gold + ' gold'] : []).join(', ') || 'Empty.');
              K24UI.go('dungeon', self.args);
            }));
          });
          if (r.camp) kids.push(btn('Rest at the camp', function () { R.k24Rest(D, st); K24UI.flow.rested(st); K24UI.save(); K24UI.toast('Everyone is back to full HP. Saved.'); }));
          if (r.boss) {
            var bid = G.boss, fb = { screen: 'dungeon', args: { dungeon: id, back: back, won: 'boss' } };
            kids.push(r.boss.done ? h('p', { class: 'k24-mute', text: 'The boss is beaten.' }) : btn('Face ' + K24UI.who(bid), function () {
              var fight = { screen: 'fight5', args: { group: r.boss.group, boss: bid, back: fb } };
              var go = K24UI.flow.bossBefore(D, st, bid, r.boss.scene, fight, fb) || fight;
              K24UI.go(go.screen, go.args);
            }, 'k24-go'));
          }
        }
        host.appendChild(h('section', { class: 'k24-card k24-dgroom' + (r.open ? '' : ' shut') }, kids));
      });
      if (S.boss) host.appendChild(btn('Leave the dungeon', function () { st.inDungeon = null; K24UI.go(back.screen, back.args); }, 'k24-go'));
    },
    close: function () {}
  };

  // A story choice (K3 gives.then.choice: [[label, scene], ...]): two buttons, each plays its scene.
  K24UI.screens.choice = {
    open: function (host, a) {
      host.classList.add('k24-room', 'k24-choice');
      K24UI.top(host, 'Choose', null);
      (a.options || []).forEach(function (o) { host.appendChild(btn(o[0], function () { K24UI.go('cut', { scene: o[1], then: a.then }); }, 'k24-go')); });
    },
    close: function () {}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
