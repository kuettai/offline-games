// Pip Knights24 screens (KI join; RPG-RULES 4, 2027-01-01): a dungeon as a small room map (K24UI.screens.dungeon
// { dungeon, back, won, result, lost }) and the story choice screen. The map is an SVG of little room boxes on the
// dungeon's grid: doors as links, locks drawn, unseen rooms fogged, secret rooms hidden until found, the current room
// marked. Under it the current room's card: its fights, chests, key, lever, camp or boss, and the ways on.
// The rules (moving, taking, old saves) are pure in world/dgmap.js; this file only draws and routes.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var h = function () { return K24UI.h.apply(null, arguments); }, btn = function () { return K24UI.btn.apply(null, arguments); };
  function RPG() { return root.RPG || (typeof module !== 'undefined' && module.exports ? require('../k24.js') : null); }

  // Save part: st.dg[id] (world/dgmap.js k24DgState, old room-list saves move over there)
  K24UI.dgState = function (st, id) { return RPG().k24DgState(st, id, K24UI.D ? K24UI.D() : RPG().k24D); };
  K24UI.dgBossWin = function (D, st, id) { RPG().k24DgBossWin(D, st, id); };

  // A fight came back to the dungeon (args.won = 'room.foe' or 'boss'): mark it; after the boss, K3's after scene.
  K24UI.dgBack = function (D, st, a) {
    var P = RPG(), id = a.dungeon, back = a.back || { screen: 'board', args: {} };
    K24UI.dgState(st, id);
    if (a.result && a.result.over === 'lose') return K24UI.flow.lose(D, st);   // KI fix round 1: back to the last rest, healed
    if (!(a.won && a.result && a.result.over === 'win')) return null;
    if (a.won !== 'boss') { P.k24DgWin(D, st, id, a.won); K24UI.save(); return null; }
    K24UI.dgBossWin(D, st, id); K24UI.save();
    // a two-form boss (K4 forms): each form's after scene in turn (form 1's scene starts form 2's fight)
    var BR = P.k24DgBossRoom(D, id).boss, ids = (BR.forms || [BR.group]).map(function (g) { return K24UI.flow.bossOf(D, g); });
    var here = { screen: 'dungeon', args: { dungeon: id, back: back, won: 'boss' } };   // a form-2 fight comes back here
    for (var i = 0; i < ids.length; i++) { var r = ids[i] && K24UI.flow.bossAfter(D, st, ids[i], i < ids.length - 1 ? here : back); if (r) return r; }
    return null;
  };
  // after a lost fight the party wakes at this dungeon's camp (the rest it took), else at the way in
  K24UI.dgWake = function (D, st, id) {
    var M = D.dungeons[id].map, S = K24UI.dgState(st, id);
    var camp = Object.keys(M.rooms).filter(function (r) { return M.rooms[r].camp && S.seen[r]; })[0];
    S.at = camp || M.start;
  };

  var KIND = { mouth: 'The way in and out', hall: 'Hall', side: 'Side room', dead: 'Dead end', secret: 'Secret room', camp: 'Camp', boss: 'Boss room' };
  var CW = 72, CH = 62, BW = 60, BH = 46, PAD = 6;
  function svgEl(tag, a) { var e = root.document.createElementNS('http://www.w3.org/2000/svg', tag); Object.keys(a || {}).forEach(function (k) { e.setAttribute(k, a[k]); }); return e; }
  function cx(at) { return PAD + at[0] * CW + CW / 2; }
  function cy(at) { return PAD + at[1] * CH + CH / 2; }

  // the map: an SVG of the rooms (tap or Enter on an open room to walk there)
  function drawMap(D, st, id, V, move) {
    var cols = 0, rows = 0, by = {};
    V.rooms.forEach(function (r) { by[r.id] = r; cols = Math.max(cols, r.at[0] + 1); rows = Math.max(rows, r.at[1] + 1); });
    var W = PAD * 2 + cols * CW, H = PAD * 2 + rows * CH;
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'k24-dgmap', role: 'group', 'aria-label': 'Dungeon map: ' + V.rooms.filter(function (r) { return r.seen; }).length + ' rooms seen' });
    svg.style.maxWidth = W + 'px';
    V.doors.forEach(function (d) {
      var A = by[d.a], B = by[d.b]; if (!A || !B || A.hidden || B.hidden) return;
      var x1 = cx(A.at), y1 = cy(A.at), x2 = cx(B.at), y2 = cy(B.at), seen = A.seen || B.seen;
      svg.appendChild(svgEl('line', { x1: x1, y1: y1, x2: x2, y2: y2, class: 'k24-dgdoor' + (d.open ? '' : ' shut') + (seen ? '' : ' fog') }));
      if (!d.open && seen) {   // a lock between the two boxes: a padlock for a key, a bar for a lever
        var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, g = svgEl('g', { class: 'k24-dglock', 'aria-hidden': 'true' });
        if (d.lock === 'key') { g.appendChild(svgEl('path', { d: 'M' + (mx - 4) + ' ' + (my - 2) + 'v-3a4 4 0 0 1 8 0v3', class: 'k24-dgshackle' })); g.appendChild(svgEl('rect', { x: mx - 6, y: my - 2, width: 12, height: 9, rx: 2 })); }
        else g.appendChild(svgEl('rect', { x: mx - 7, y: my - 3, width: 14, height: 6, rx: 2 }));
        svg.appendChild(g);
      }
    });
    V.rooms.forEach(function (r) {
      if (r.hidden) return;
      var x = cx(r.at) - BW / 2, y = cy(r.at) - BH / 2, fog = !r.seen;
      var label = (r.here ? 'You are here: ' : '') + (fog ? 'Unknown room' : r.name) + (r.open ? '. Tap to go there.' : r.locked ? '. ' + r.locked.why : '') +
        (!fog && r.foesLeft ? ' Foes here.' : '') + (!fog && r.stuff ? ' Something to take.' : '') + (!fog && r.boss ? ' The boss waits.' : '');
      var g = svgEl('g', { class: 'k24-dgroombox' + (r.here ? ' here' : '') + (fog ? ' fog' : '') + (r.open ? ' open' : ''), 'data-room': r.id, 'aria-label': label });
      if (r.open) { g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0'); }
      else g.setAttribute('role', 'img');
      g.appendChild(svgEl('rect', { x: x, y: y, width: BW, height: BH, rx: 8 }));
      var t = svgEl('text', { x: x + BW / 2, y: y + 17, 'text-anchor': 'middle', class: 'k24-dgname' });
      t.textContent = fog ? '?' : short(r.name); g.appendChild(t);
      if (!fog) icons(g, r, x, y);
      if (r.here) g.appendChild(svgEl('circle', { cx: x + BW - 8, cy: y + 8, r: 5, class: 'k24-dgpip' }));
      if (r.open) {
        g.addEventListener('click', function () { move(r.id); });
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); move(r.id); } });
      }
      svg.appendChild(g);
    });
    return svg;
  }
  // a short room label for the 60-wide box (the card and aria label carry the full name)
  var PLAIN = { Walk: 1, Room: 1, Tower: 1, Hall: 1, Gate: 1, Camp: 1 };
  function short(n) { var w = n.split(' '), s = w[w.length - 1]; if (PLAIN[s] && w.length > 1) s = w[0]; return s.length > 8 ? s.slice(0, 7) + '.' : s; }
  // small marks along the bottom of a room box: foes, something to take, camp, boss
  function icons(g, r, x, y) {
    var marks = [], ix = x + 10, iy = y + BH - 12;
    if (r.foesLeft) marks.push(['circle', { r: 5, class: 'k24-dgi foe' }]);
    if (r.stuff) marks.push(['rect', { width: 10, height: 8, x: -5, y: -4, rx: 1.5, class: 'k24-dgi loot' }]);
    if (r.camp) marks.push(['path', { d: 'M-6 5L0 -6L6 5Z', class: 'k24-dgi camp' }]);
    if (r.boss) marks.push(['path', { d: 'M-7 5V-4L-3.5 0L0 -6L3.5 0L7 -4V5Z', class: 'k24-dgi boss' }]);
    marks.forEach(function (m, i) { var a = Object.assign({}, m[1]); a.transform = 'translate(' + (ix + i * 14) + ' ' + iy + ')'; g.appendChild(svgEl(m[0], a)); });
  }
  function foeNames(D, grp) { return ((D.groups[grp] || {}).foes || []).map(function (f) { return K24UI.name('foes', f.id); }).join(', '); }

  K24UI.screens.dungeon = {
    open: function (host, a) {
      var D = K24UI.D(), st = K24UI.st, P = RPG(), id = a.dungeon, G = D.dungeons[id], S = K24UI.dgState(st, id);
      var back = a.back || { screen: 'board', args: {} }, self = { dungeon: id, back: back };
      st.inDungeon = id;
      var nx = K24UI.dgBack(D, st, a);   // a fight came back
      if (nx) { K24UI.go(nx.screen, nx.args); return; }
      if (a.lost) K24UI.dgWake(D, st, id);
      var look = P.k24DgLook[G.bg] || P.k24DgLook.ruin;
      host.classList.add('k24-room', 'k24-dungeon', 'k24-dg-' + (G.bg || 'ruin'));
      host.setAttribute('style', '--dgfloor:' + look.floor + ';--dgwall:' + look.wall + ';--dgink:' + look.ink + ';--dgmark:' + look.mark);
      K24UI.topBook(host, G.name || 'Dungeon', function () { st.inDungeon = null; K24UI.go(back.screen, back.args); }, { screen: 'dungeon', args: self });
      if (a.lost) K24UI.toast('The party wakes at the camp. Everyone is back to full HP.');
      var V = P.k24DgView(D, st, id), here = V.here;
      var move = function (to) {
        var r = P.k24DgMove(D, st, id, to);
        if (!r.ok) { K24UI.toast(r.why); K24UI.say(r.why); return; }
        K24UI.save(); K24UI.go('dungeon', self);
        K24UI.say('You go into ' + D.dungeons[id].map.rooms[to].name + '.');
      };
      host.appendChild(h('div', { class: 'k24-dgmapwrap' }, [drawMap(D, st, id, V, move),
        h('p', { class: 'k24-dglegend', 'aria-hidden': 'true' }, [h('span', { class: 'lg foe' }), 'foes ', h('span', { class: 'lg loot' }), 'loot ',
          h('span', { class: 'lg camp' }), 'camp ', h('span', { class: 'lg boss' }), 'boss ', h('span', { class: 'lg lock' }), 'locked'])]));

      // the current room's card
      var kids = [h('h2', { class: 'k24-dgtitle', text: here.name }), h('p', { class: 'k24-mute', text: KIND[here.kind] || '' })];
      here.foes.forEach(function (f, n) {
        kids.push(btn('Fight: ' + foeNames(D, f.group), function () {
          K24UI.go('fight5', { group: f.group, back: { screen: 'dungeon', args: { dungeon: id, back: back, won: f.key } } });
        }, 'k24-go', { 'data-fight': f.key, 'aria-label': 'Fight foes ' + (n + 1) + ': ' + foeNames(D, f.group) }));
      });
      if (here.foes.length) kids.push(h('p', { class: 'k24-mute', text: 'Foes block the way on. You can step back to a room you have seen.' }));
      here.things.forEach(function (t) {
        kids.push(btn(t.label, function () {
          var r = P.k24DgTake(D, st, id, t.what);
          if (!r.ok) { K24UI.save(); K24UI.toast(r.why); K24UI.go('dungeon', self); return; }
          var say = r.text || (r.items || []).map(function (i) { return K24UI.name('items', i); })
            .concat(Object.keys(r.mats || {}).map(function (m) { return r.mats[m] + ' ' + K24UI.name('mats', m); }), r.gold ? [r.gold + ' gold'] : []).join(', ') || 'Empty.';
          K24UI.save(); K24UI.toast(say); K24UI.go('dungeon', self); K24UI.say(say);
        }, t.kind === 'lever' ? 'k24-dglever' : '', { 'data-take': t.what }));
      });
      if (here.camp) {
        var ck = P.k24DgCampKey(id, here.id);
        kids.push(h('p', { class: 'k24-mute', text: 'Camp: ' + P.k24CampLine(D, st, ck) }));
        kids.push(btn('Rest at the camp', function () {
          var r = P.k24CampUse(D, st, ck);
          if (!r.ok) { K24UI.toast('The fire is low. ' + P.k24CampLine(D, st, ck)); return; }
          K24UI.flow.rested(st); K24UI.save(); K24UI.toast('Everyone is back to full HP. Saved.'); K24UI.go('dungeon', self);
        }, '', { 'data-camp': '1' }));
      }
      if (here.boss) {
        var bid = G.boss, fb = { screen: 'dungeon', args: { dungeon: id, back: back, won: 'boss' } };
        if (here.boss.done) kids.push(h('p', { class: 'k24-mute', text: 'The boss is beaten.' }));
        else if (here.boss.ready) kids.push(btn('Face ' + K24UI.who(bid), function () {
          var fight = { screen: 'fight5', args: { group: here.boss.group, boss: bid, back: fb } };
          var go = K24UI.flow.bossBefore(D, st, bid, here.boss.scene, fight, fb) || fight;
          K24UI.go(go.screen, go.args);
        }, 'k24-go', { 'data-boss': '1' }));
      }
      // the ways on, one button per door from here
      var ways = h('div', { class: 'k24-dgways', role: 'group', 'aria-label': 'Ways on' });
      here.ways.forEach(function (w) {
        var nm = w.seen ? w.name : 'an unknown room';
        var b = btn('Go ' + w.dir + ': ' + nm, function () { move(w.to); }, w.open ? '' : 'shut', { 'data-go': w.to });
        if (!w.open) { b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-label', 'Go ' + w.dir + ': ' + nm + '. ' + w.why); }
        ways.appendChild(b);
        if (!w.open) ways.appendChild(h('p', { class: 'k24-mute k24-dgwhy', text: w.why }));
      });
      kids.push(ways);
      host.appendChild(h('section', { class: 'k24-card k24-dgroom', 'aria-label': 'This room: ' + here.name }, kids));
      if (K24UI.has('walk')) host.appendChild(btn('Walk this room', function () { K24UI.go('walk', { at: 'dg:' + id, back: back }); }, 'k24-go', { 'data-walk': '1' }));
      if (S.boss) host.appendChild(btn('Leave the dungeon', function () { st.inDungeon = null; K24UI.go(back.screen, back.args); }, 'k24-go', { 'data-leave': '1' }));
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
