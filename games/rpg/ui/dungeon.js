// RPG UI: the dungeon explore view. Top-down tiles (walls show a front face), the party as a short line,
// foes walking set routes with their sight rings, chests, switch, cracked wall, camp, refill pad, doors and the boss.
// Tap a tile to walk there (shortest path) or use the pad; A opens, presses and talks. Autosaves at every door.
// A town (S.dg.town) is the same view with its own tiles ('H' houses, 'w' wells) and people to talk to (ui/talk.js).
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var T = 40, trail = [], faces = [], walking = false, queue = null;

  function el() { return doc.querySelector('[data-scr="dungeon"]'); }
  function tileSet() { var G = RPG.dgDef(ui.D, ui.S), L = RPG.dgRoom(ui.D, ui.S).look || G.look; return (L && ui.art.tileSets && ui.art.tileSets[L]) || ui.art.tiles; }
  function tileSvg(c, x, y, R) {
    var C = tileSet(), K = root.RPGArt, X = x * T, Y = y * T, s = '';
    var floor = '<rect x="' + X + '" y="' + Y + '" width="' + T + '" height="' + T + '" fill="' + ((x + y) % 2 ? C.floor : C.floor2) + '"/>';
    if (c === '#') return '<rect x="' + X + '" y="' + Y + '" width="' + T + '" height="' + T + '" fill="' + C.wallTop + '"/><rect x="' + X + '" y="' + (Y + T * 0.55) + '" width="' + T + '" height="' + T * 0.45 + '" fill="' + C.wall + '" stroke="' + K.N + '" stroke-width="1.6"/>';
    if (c === 'H') {
      var roof = !R.tiles[y - 1] || R.tiles[y - 1].charAt(x) !== 'H';
      return '<rect x="' + X + '" y="' + Y + '" width="' + T + '" height="' + T + '" fill="' + (roof ? C.roof : C.house) + '" stroke="' + K.N + '" stroke-width="1.6"/>' +
        (roof ? K.line('M' + X + ' ' + (Y + 14) + 'h' + T, 1.4) : '<rect x="' + (X + 13) + '" y="' + (Y + 12) + '" width="14" height="12" fill="' + C.well + '" stroke="' + K.N + '" stroke-width="2"/>');
    }
    s = floor;
    if (c === 'w') s += K.circ(X + 20, Y + 22, 14, C.wall, { ex: 2 }) + K.circ(X + 20, Y + 22, 8, C.well, { ex: 0, w: 2 });
    if (c === 'G') s += '<rect x="' + (X + 2) + '" y="' + (Y + 6) + '" width="' + (T - 4) + '" height="' + (T - 12) + '" fill="' + C.gate + '" stroke="' + K.N + '" stroke-width="2.4"/>' + K.line('M' + (X + 10) + ' ' + (Y + 6) + 'v' + (T - 12) + 'M' + (X + 20) + ' ' + (Y + 6) + 'v' + (T - 12) + 'M' + (X + 30) + ' ' + (Y + 6) + 'v' + (T - 12), 2);
    if (c === 'X') s += '<rect x="' + X + '" y="' + Y + '" width="' + T + '" height="' + T + '" fill="' + C.wall + '" stroke="' + K.N + '" stroke-width="1.6"/>' + K.line('M' + (X + 8) + ' ' + (Y + 6) + 'l10 12 l-4 8 l12 10', 2.2);
    if (c === 'D') {
      // a door in a house front: the wall behind it; a door in the room's edge: an arrow pointing out
      var W = R.tiles[0].length, Hh = R.tiles.length, out = x === 0 ? 'l' : x === W - 1 ? 'r' : y === 0 ? 'u' : y === Hh - 1 ? 'd' : '';
      if (R.tiles[y - 1] && R.tiles[y - 1].charAt(x) === 'H') s = '<rect x="' + X + '" y="' + Y + '" width="' + T + '" height="' + T + '" fill="' + C.house + '" stroke="' + K.N + '" stroke-width="1.6"/>';
      s += '<rect x="' + (X + 8) + '" y="' + (Y + 4) + '" width="' + (T - 16) + '" height="' + (T - 4) + '" rx="5" fill="' + C.door + '" stroke="' + K.N + '" stroke-width="2.4"/><circle cx="' + (X + 26) + '" cy="' + (Y + 22) + '" r="2" fill="' + K.N + '"/>';
      var AR = { l: 'M' + (X + 26) + ' ' + (Y + 20) + 'h-12 m5 -5 l-5 5 l5 5', r: 'M' + (X + 14) + ' ' + (Y + 20) + 'h12 m-5 -5 l5 5 l-5 5', u: 'M' + (X + 20) + ' ' + (Y + 26) + 'v-12 m-5 5 l5 -5 l5 5', d: 'M' + (X + 20) + ' ' + (Y + 14) + 'v12 m-5 -5 l5 5 l5 -5' };
      if (out) s += K.line(AR[out], 2.4);
    }
    if (c === 's') s += K.rect(X + 2, Y + 4, T - 4, T - 10, C.shelf || C.wall, { ex: 2, w: 2 }) + K.line('M' + (X + 2) + ' ' + (Y + 17) + 'h' + (T - 4) + ' M' + (X + 8) + ' ' + (Y + 8) + 'v6 M' + (X + 16) + ' ' + (Y + 8) + 'v6 M' + (X + 26) + ' ' + (Y + 21) + 'v6', 1.6);
    if (c === 'b') s += K.rect(X + 4, Y + 3, T - 8, T - 8, C.bed || C.wall, { ex: 2, w: 2 }) + K.rect(X + 8, Y + 6, T - 16, 9, C.sheet || '#fff', { ex: 0, w: 1.6 });
    if (c === 'c') s += K.circ(X + 20, Y + 20, 13, C.table || C.wall, { ex: 2, w: 2 });
    if (c === 'p') s += K.tube('M' + X + ' ' + (Y + 22) + 'h' + T, C.pipe || C.wall, 12) + K.rect(X + 16, Y + 12, 8, 20, C.pipe || C.wall, { ex: 0, w: 1.6 });
    if (c === 'f') s += K.line('M' + X + ' ' + (Y + 16) + 'h' + T + ' M' + X + ' ' + (Y + 28) + 'h' + T, 4, K.N) + K.line('M' + X + ' ' + (Y + 16) + 'h' + T + ' M' + X + ' ' + (Y + 28) + 'h' + T, 2, C.fence || C.wall) + K.rect(X + 16, Y + 8, 7, 26, C.fence || C.wall, { ex: 1, w: 1.8 });
    if (c === 'L') s += '<rect x="' + (X + 6) + '" y="' + (Y + 3) + '" width="' + (T - 12) + '" height="' + (T - 5) + '" rx="5" fill="' + (C.lock || C.gate || C.door) + '" stroke="' + K.N + '" stroke-width="2.4"/>' +
      '<path d="M' + (X + 15) + ' ' + (Y + 20) + 'v-4a5 5 0 0 1 10 0v4" fill="none" stroke="' + K.N + '" stroke-width="2.4"/><rect x="' + (X + 12) + '" y="' + (Y + 19) + '" width="16" height="12" rx="2" fill="' + K.P.lemon + '" stroke="' + K.N + '" stroke-width="2"/>';   // a lock opened from another room
    if (c === '~') s = '<rect x="' + X + '" y="' + Y + '" width="' + T + '" height="' + T + '" fill="' + (C.wet || '#9fd8f0') + '"/>' + K.line('M' + (X + 6) + ' ' + (Y + 15) + 'q5 -4 10 0 t10 0 M' + (X + 14) + ' ' + (Y + 28) + 'q5 -4 10 0 t10 0', 1.6);
    if (c === 't') s += K.circ(X + 20, Y + 18, 14, C.tree || '#8fd36b', { ex: 2, w: 2 }) + K.rect(X + 17, Y + 29, 6, 8, C.trunk || '#b07a4a', { ex: 0, w: 1.6 });
    if (c === 'r') s += K.rect(X + 5, Y + 7, T - 10, T - 12, C.crate || C.wall, { ex: 2, w: 2 }) + K.line('M' + (X + 5) + ' ' + (Y + 7) + 'l' + (T - 10) + ' ' + (T - 12) + ' M' + (X + T - 5) + ' ' + (Y + 7) + 'l-' + (T - 10) + ' ' + (T - 12), 1.6);
    if (c === 'E') s += '<rect x="' + (X + 4) + '" y="' + (Y + 4) + '" width="' + (T - 8) + '" height="' + (T - 8) + '" rx="6" fill="' + C.exit + '" stroke="' + K.N + '" stroke-width="2.4"/>' + K.line('M' + (X + 20) + ' ' + (Y + 10) + 'v18 m-7 -7 l7 7 l7 -7', 2.4);
    return s;
  }
  function inner(svg) { return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''); }
  function vb(svg) { var m = /viewBox="([^"]+)"/.exec(svg); return m ? m[1].split(' ').map(Number) : [0, 0, 100, 100]; }
  function sprite(svg, x, y, w) {
    var v = vb(svg), h = w * v[3] / v[2];
    return '<svg x="' + (x * T + (T - w) / 2) + '" y="' + (y * T + T - h - 2) + '" width="' + w + '" height="' + h + '" viewBox="' + v.join(' ') + '">' + inner(svg) + '</svg>';
  }
  function thingSvg(t, x, y) {
    var K = root.RPGArt, A = ui.art, X = x * T, Y = y * T;
    var badge = function (kind, fill) { return '<g transform="translate(' + (X + 2) + ' ' + (Y + 2) + ') scale(.6)">' + K.badge(fill, A.place[kind]()) + '</g>'; };
    if (t.kind === 'chest') return t.done ? '<g opacity=".45">' + badge('chest', K.P.stone) + '</g>' : badge('chest', A.placeFill.chest);
    if (t.kind === 'switch') return '<rect x="' + (X + 8) + '" y="' + (Y + 14) + '" width="24" height="18" fill="' + K.P.white + '" stroke="' + K.N + '" stroke-width="2.4"/>' + K.line('M' + (X + 20) + ' ' + (Y + 24) + 'l' + (t.done || t.lit ? 8 : -8) + ' -16', 3) + '<circle cx="' + (X + 20 + (t.done || t.lit ? 8 : -8)) + '" cy="' + (Y + 8) + '" r="4" fill="' + K.P.pink + '" stroke="' + K.N + '" stroke-width="2"/>';
    if (t.kind === 'camp') return t.wait ? '<g opacity=".6">' + badge('camp', K.P.stone) + '</g>' : badge('camp', A.placeFill.camp);
    if (t.kind === 'lever') return '<rect x="' + (X + 10) + '" y="' + (Y + 26) + '" width="20" height="8" rx="3" fill="' + K.P.white + '" stroke="' + K.N + '" stroke-width="2.2"/>' + K.line('M' + (X + 20) + ' ' + (Y + 28) + 'l' + (t.done ? 9 : -9) + ' -18', 3.2) + '<circle cx="' + (X + 20 + (t.done ? 9 : -9)) + '" cy="' + (Y + 9) + '" r="4.5" fill="' + (t.done ? K.P.lime : K.P.orange) + '" stroke="' + K.N + '" stroke-width="2"/>';
    if (t.kind === 'pad') return '<circle cx="' + (X + 20) + '" cy="' + (Y + 22) + '" r="14" fill="' + (t.wait ? K.P.stone : K.P.mint) + '" stroke="' + K.N + '" stroke-width="2.4"/>' + K.line('M' + (X + 20) + ' ' + (Y + 14) + 'v16 M' + (X + 12) + ' ' + (Y + 22) + 'h16', 3);
    if (t.kind === 'boss') { var g = ui.D.groups[t.def.group].foes[0]; return sprite(A.foe[g](), x, y, T * 1.6); }
    if (t.kind === 'npc') {
      var j = t.def.job, st = j && RPG.jobState(ui.D, ui.S, j), mark = st === 'open' ? '!' : st === 'ready' ? '?' : '';
      return '<g class="dg-npc" data-npc="' + t.key + '">' + (A.npc && A.npc[t.def.who] ? sprite(A.npc[t.def.who](), x, y, T * 0.9) : '') +
        (mark ? '<g transform="translate(' + (X + 25) + ' ' + (Y - 6) + ')"><rect class="dg-jobmark" width="14" height="16" rx="4"/><text x="7" y="13" text-anchor="middle" style="font:900 13px system-ui">' + mark + '</text></g>' : '') + '</g>';
    }
    return '';
  }
  // A hero walking: the back going up, the front going down, a side view going left or right (art.walk[id](dir));
  // a hero with no walk art shows the back view.
  function walkArt(id, dir) { var W = ui.art.walk && ui.art.walk[id]; return W ? W(dir) : ui.art.hero[id](); }
  function view() {
    var D = ui.D, S = ui.S, R = RPG.dgRoom(D, S), W = R.tiles[0].length, H = R.tiles.length, s = '';
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) s += tileSvg(RPG.dgTile(D, S, x, y), x, y, R);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var t = RPG.dgThing(D, S, x, y); if (t) s += thingSvg(t, x, y); }
    if (S.dg.scouted) RPG.dgHidden(D, S).forEach(function (p) { s += '<rect class="dg-spot" x="' + (p.x * T + 3) + '" y="' + (p.y * T + 3) + '" width="' + (T - 6) + '" height="' + (T - 6) + '" rx="8"/>'; });   // Survey
    RPG.dgFoes(D, S).forEach(function (f) {
      var r = (f.sight + 0.5) * T;
      s += '<rect class="dg-ring" x="' + (f.x * T + T / 2 - r) + '" y="' + (f.y * T + T / 2 - r) + '" width="' + 2 * r + '" height="' + 2 * r + '" rx="14"/>';
      s += '<g class="dg-foe" data-dgfoe="' + f.id + '">' + sprite(ui.art.foe[D.groups[f.group].foes[0]](), f.x, f.y, T * 0.95) + '</g>';
    });
    var g = S.dg, back = trail.filter(function (p) { return p[0] !== g.x || p[1] !== g.y; }).slice(-1);
    var dir = g.face || 'down', fdir = faces.length > 1 ? faces[faces.length - 2] : dir;
    back.forEach(function (p) { s += sprite(walkArt(S.party[1] || S.party[0], fdir), p[0], p[1], T * 0.8); });
    s += '<g id="dg-me" data-face="' + dir + '">' + sprite(walkArt(S.party[0], dir), g.x, g.y, T * 0.85) + '</g>';
    return '<svg viewBox="0 0 ' + W * T + ' ' + H * T + '" class="dg-svg" id="dg-svg" role="img" aria-label="' + ui.esc(R.name) + ' map. Tap a tile to walk.">' + root.RPGArt.defs() + s + '</svg>';
  }
  function hint() {
    var D = ui.D, S = ui.S, g = S.dg;
    var words = { chest: 'A chest. Press A to open.', switch: 'A switch. Press A.', lever: 'A lever. Press A to pull it.', camp: 'A camp. Press A to rest and save.', pad: 'A refill pad. Press A.', boss: 'Something big is here. Press A.' };
    for (var d in RPG.DIRS) {
      var v = RPG.DIRS[d], t = RPG.dgThing(D, S, g.x + v[0], g.y + v[1]);
      if (t && t.kind === 'npc') return RPG.personName(D, t.def.who) + '. Press A to talk.';
      if (t && (t.kind === 'camp' || t.kind === 'pad') && t.wait) return (t.kind === 'camp' ? 'The camp fire is low' : 'The pad is empty') + ': win ' + t.wait + ' more fight' + (t.wait > 1 ? 's' : '') + ' to rest here.';
      if (t && !(t.done && t.kind !== 'boss')) return words[t.kind] || '';
      if (RPG.dgTile(D, S, g.x + v[0], g.y + v[1]) === 'L') { var Lh = RPG.dgLock(D, S, g.x + v[0], g.y + v[1]); return (Lh && Lh.hint) || 'Locked. Something in another room opens it.'; }
      if (RPG.dgTile(D, S, g.x + v[0], g.y + v[1]) === 'X') { var Wl = RPG.dgWall(D, S, g.x + v[0], g.y + v[1]); return Wl && Wl.needTech ? 'Thick ice. ' + ui.name(Wl.needTech) + ' could break it. Press A.' : 'This wall has a crack. Press A.'; }
    }
    var R = RPG.dgRoom(D, S);
    if (S.dg.town) return S.dg.room === 0 ? 'Walk up to a person and press A to talk. Doors lead to more of town. The green exit leads out.' : R.name + '. Walk up to a person to talk. The door leads back.';
    return S.dg.room === 0 ? 'Foes see the tiles in their ring. Touch one and it is a fight. The green door leads out.' : R.name + '.';
  }
  function render() {
    var D = ui.D, S = ui.S, G = RPG.dgDef(D, S), R = RPG.dgRoom(D, S), c = RPG.dgChests(D, S, S.dg.id);
    var town = S.dg.town;
    el().innerHTML = ui.top(G.name + ' · ' + (R.floor ? 'Floor ' + R.floor + ' · ' : '') + R.name, town ? 'Tap a person to talk · tap a tile to walk' : 'Tap a tile or use the pad · saves at each door', town ? ui.gold() : 'Chest ' + c[0] + '/' + c[1]) +
      ui.tools('dg', town ? '<button class="rp-btn sm" id="dg-jobs" type="button">Jobs</button>' : '') +
      '<div class="dg-box" id="dg-box">' + view() + '</div><div id="dg-talk"></div>' +
      '<div class="dg-ctl"><div class="dg-pad"><span></span><button class="rp-btn" data-dir="up" type="button" aria-label="Up">&#9650;</button><span></span>' +
      '<button class="rp-btn" data-dir="left" type="button" aria-label="Left">&#9664;</button><button class="rp-btn go" id="dg-a" type="button" aria-label="A: open, press, talk">A</button><button class="rp-btn" data-dir="right" type="button" aria-label="Right">&#9654;</button>' +
      '<span></span><button class="rp-btn" data-dir="down" type="button" aria-label="Down">&#9660;</button><span></span></div>' +
      '<div class="dg-info"><div class="rp-card dg-hint" id="dg-hint">' + ui.esc(hint()) + '</div>' +
      '<div class="dg-party">' + S.party.map(function (h) { var st = RPG.heroStats(D, S, h), H = S.heroes[h]; return '<span><b>' + ui.esc(ui.name(h)) + '</b>' + ui.bar(H.hp, st.hp, 'hp') + '<small>' + H.hp + '/' + st.hp + ' HP · ' + H.en + ' EN</small></span>'; }).join('') + '</div>' +
      '<div class="rp-row">' + (S.dg.room === 0 ? '<button class="rp-btn sm" id="dg-leave" type="button">Leave</button>' : '') +
      RPG.fieldTechs(D, S).map(function (x, i) { return '<button class="rp-btn sm" data-field="' + i + '" type="button">' + ui.esc(ui.name(x.tech)) + ' <small>' + ui.esc(ui.name(x.hero)) + '</small></button>'; }).join('') + '</div></div></div>';
    var box = ui.$('dg-svg');
    box.onclick = function (e) {
      var r = box.getBoundingClientRect(), W = R.tiles[0].length, H = R.tiles.length;
      var x = Math.floor((e.clientX - r.left) / r.width * W), y = Math.floor((e.clientY - r.top) / r.height * H);
      walkTo(x, y);
    };
    Array.prototype.forEach.call(el().querySelectorAll('[data-dir]'), function (b) { b.onclick = function () { if (!walking) step(b.getAttribute('data-dir')); }; });
    ui.$('dg-a').onclick = act;
    ui.$('dg-gear').onclick = function () { ui.show('gear', 'dungeon'); };
    ui.$('dg-book').onclick = function () { ui.show('book', 'dungeon'); };
    if (ui.$('dg-order')) ui.$('dg-order').onclick = function () { ui.show('order', 'dungeon'); };
    if (ui.$('dg-jobs')) ui.$('dg-jobs').onclick = function () { ui.show('place', { kind: 'jobs', back: 'dungeon' }); };
    if (ui.$('dg-leave')) ui.$('dg-leave').onclick = leave;
    // field techs (Way Back: to the dungeon door)
    Array.prototype.forEach.call(el().querySelectorAll('[data-field]'), function (b) {
      b.onclick = function () {
        var x = RPG.fieldTechs(D, S)[+b.getAttribute('data-field')];
        if (!x || !RPG.fieldUse(D, S, x.hero, x.tech)) return;
        var scout = D.techs[x.tech].field === 'scout', n = scout ? RPG.dgHidden(D, S).length : 0;
        if (!scout) { trail = []; faces = []; }
        ui.save(); ui.toast(ui.name(x.tech) + (scout ? (n ? ': hidden spots glow on this floor.' : ': nothing hidden in this room.') : ': back at the door.')); render();
      };
    });
  }
  function leave() {
    if (ui.talking()) ui.talkEnd();
    trail = []; faces = [];
    if (ui.S.visit) { RPG.travelBack(ui.D, ui.S); ui.save(); ui.toast('The Skiff takes you back to ' + ui.D.towns[ui.S.dg.id].name + '.'); return ui.show('dungeon'); }   // a past town: ride home
    RPG.dgLeave(ui.D, ui.S); ui.save(); ui.show('route');
  }
  // A foe is met: a quick classic encounter flash (three flashes, about 0.5 s), then the fight. Reduced motion: the
  // fight starts at once under one soft fade.
  var meeting = false;
  function meet(go) {
    var f = doc.createElement('div');
    f.className = 'dg-meet' + (ui.calm() ? ' soft' : '');
    f.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(f);
    if (ui.calm()) { go(); setTimeout(function () { f.remove(); }, 400); return; }
    meeting = true;
    setTimeout(function () { meeting = false; go(); setTimeout(function () { f.remove(); }, 150); }, 500);
  }
  // One step; returns true when walking may go on.
  function step(dir) {
    if (meeting) return false;
    if (ui.talking()) { ui.talkEnd(); }
    var D = ui.D, S = ui.S, from = [S.dg.x, S.dg.y], r = RPG.dgStep(D, S, dir);
    if (!r.moved) { render(); return false; }
    trail.push(from); if (trail.length > 3) trail.shift();
    faces.push(dir); if (faces.length > 3) faces.shift();
    if (r.exit) { leave(); return false; }
    if (r.door) { trail = []; faces = []; S.safe = { dg: RPG.copy(S.dg) }; ui.save(); ui.toast(RPG.dgRoom(D, S).name + ' · saved'); render(); return false; }
    if (r.fight) { ui.save(); meet(function () { ui.fight(r.fight.group, { kind: 'dg', fid: r.fight.id }, RPG.dgDef(ui.D, ui.S).bg); }); return false; }
    ui.save(); render();
    return true;
  }
  function walkTo(x, y) {
    if (walking) { queue = [x, y]; return; }
    var path = RPG.dgPath(ui.D, ui.S, x, y);
    if (!path) return;
    if (!path.length) { act(); return; }
    walking = true;
    (function next() {
      if (queue) { var q = queue; queue = null; walking = false; return walkTo(q[0], q[1]); }
      var d = path.shift();
      if (!d || ui.cur !== 'dungeon') { walking = false; if (!d && ui.cur === 'dungeon' && !RPG.dgFree(ui.D, ui.S, x, y)) act(); return; }
      if (!step(d)) { walking = false; return; }
      setTimeout(next, ui.calm() ? 0 : 140);
    })();
  }
  function act() {
    var D = ui.D, S = ui.S, r = RPG.dgAct(D, S);
    if (r.kind === 'chest') {
      var learned = (r.loot.learned || []).map(function (x) { return ui.name(x.hero) + ' learned ' + ui.name(x.tech) + '!'; }).join(' ');   // a chest that teaches
      ui.save(); return ui.loot({ title: 'Chest', loot: r.loot, then: 'dungeon', note: learned || undefined });
    }
    if (r.kind === 'sealed') ui.toast(r.text || 'The wall will not move.');
    if (r.kind === 'switch') { ui.save(); ui.toast(r.text || 'Click!'); if (r.scene && !S.seen[r.scene]) return ui.play(r.scene, 'dungeon'); }
    if (r.kind === 'camp') { ui.save(); ui.toast(r.healed ? 'Rested at camp. Full HP and EN. Saved.' : 'Saved. The fire is low: win ' + r.wait + ' more fight' + (r.wait > 1 ? 's' : '') + ' to rest here.'); }
    if (r.kind === 'pad') { ui.save(); ui.toast(r.healed ? 'Refill pad: full HP and EN.' : 'The pad is empty: win ' + r.wait + ' more fight' + (r.wait > 1 ? 's' : '') + ' to refill.'); }
    if (r.kind === 'lever') { ui.save(); ui.toast(r.text || 'Clunk! Something opened somewhere.'); }
    if (r.kind === 'locked') ui.toast(r.text);
    if (r.kind === 'wall') { ui.save(); ui.toast(r.text || 'The cracked wall crumbles. A hidden nook!'); }
    if (r.kind === 'boss') { var B = r.def; if (B.scene && !S.seen[B.scene]) return ui.play(B.scene, 'boss'); return ui.screens.dungeon.bossFight(); }
    if (r.kind === 'npc') { render(); return ui.talk(r.def, r.key); }
    if (r.kind === 'none') ui.toast(ui.S.dg.town ? 'Nobody here. Walk up to a person.' : 'Nothing here.');
    render();
  }
  function key(e) {
    if (ui.cur !== 'dungeon' || walking) return;
    if (ui.talkKey && ui.talkKey(e)) return;
    var k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
    if (k) { e.preventDefault(); step(k); }
    else if ((e.key === 'a' || e.key === 'Enter') && !(e.target && e.target.tagName === 'BUTTON')) { e.preventDefault(); act(); }
  }
  doc.addEventListener('keydown', key);
  ui.screens.dungeon = {
    show: function () { if (!ui.S.dg) return ui.show('route'); if (ui.talking()) ui.talkEnd(); render(); },
    redraw: function () { if (ui.cur === 'dungeon' && ui.S.dg) render(); },
    busy: function () { return walking; },
    bossFight: function () {
      var D = ui.D, S = ui.S, R = RPG.dgRoom(D, S);
      ui.fight(R.boss.group, { kind: 'boss', after: R.boss.after }, RPG.dgDef(ui.D, ui.S).bg);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
