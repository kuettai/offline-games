// RPG UI: the route map. Rows of places, start at the bottom, the dungeon at the top, linked by paths.
// Unvisited places are white circles (town, dungeon and boss always show). Tap a place you can reach, then Go.
// Arriving runs what the place holds (fight, chest, scene, trader, camp, trap, spot, town, dungeon).
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var sel = null;
  var KIND = { town: 'Town', scene: 'Story', event: 'Event', fight: 'Fight', chest: 'Chest', trader: 'Trader', camp: 'Camp', trap: 'Trap', spot: 'Quiet spot', dungeon: 'Dungeon', boss: 'Boss', unknown: 'Not visited yet' };
  ui.KIND = KIND;

  // Board b (map.boards, engine/route.js): 360 wide, the board's h tall, places at their `at`. No boards: rows.
  function geo(M, b) {
    if (b) {
      var BH = M.boards[b].h || 560, at = function (a) { return [24 + a[0] * 312, 24 + a[1] * (BH - 48)]; };
      return { W: 360, H: BH, board: b, at: at, xy: function (P) { return at(P.at); } };
    }
    var rows = 0;
    RPG.keys(M.places).forEach(function (p) { rows = Math.max(rows, M.places[p].row); });
    var H = 100 + rows * 64;
    return { W: 360, H: H, xy: function (P) { return [30 + P.x * 300, H - 52 - P.row * 64]; } };
  }
  // The map's ground (art.mapBg[look]) and its props (art.mapDeco[kind] at [kind, x, row]), from map.scenery.
  function scenery(M, G) {
    var Sc = M.scenery, A = ui.art, s = '';
    if (G.board) {   // a board: its ground colour and its props at [kind, x, y]
      var Bd = M.boards[G.board];
      s += '<rect width="' + G.W + '" height="' + G.H + '" fill="' + (Bd.ground || '#fff0cf') + '"/>';
      (Bd.deco || []).forEach(function (d) {
        var f = A.mapDeco && A.mapDeco[d[0]], c = G.at([d[1], d[2]]);
        if (f) s += '<g class="mp-deco" transform="translate(' + Math.round(c[0]) + ' ' + Math.round(c[1]) + ')">' + f() + '</g>';
      });
      return '<g aria-hidden="true">' + s + '</g>';
    }
    if (!Sc) return '';
    var y = function (row) { return G.xy({ x: 0, row: row })[1]; };
    if (A.mapBg && A.mapBg[Sc.look]) s += A.mapBg[Sc.look](G.W, G.H, y);
    (Sc.deco || []).forEach(function (d) {
      var f = A.mapDeco && A.mapDeco[d[0]], c = G.xy({ x: d[1], row: d[2] });
      if (f) s += '<g class="mp-deco" transform="translate(' + Math.round(c[0]) + ' ' + Math.round(c[1]) + ')">' + f() + '</g>';
    });
    return '<g aria-hidden="true">' + s + '</g>';
  }
  function look(pid) {
    var D = ui.D, S = ui.S, k = RPG.placeLook(D, S, pid);
    return k === 'fight' && S.map.won[pid] ? 'replay' : k;
  }
  function svg() {
    var D = ui.D, S = ui.S, M = RPG.curMap(D, S), bd = RPG.curBoard(D, S), G = geo(M, bd), A = ui.art, K = root.RPGArt, next = RPG.nextPlaces(D, S), s = '';
    var onB = function (p) { return !bd || M.places[p].board === bd; }, vis = function (p) { return onB(p) && RPG.inView(D, S, p); };
    var rings = {}, F = ui.routeFog;
    RPG.jobRings(D, S).forEach(function (r) { rings[r.place] = r.job; });
    s += scenery(M, G);
    M.links.forEach(function (l) {
      if (!onB(l[0]) || !onB(l[1]) || !(vis(l[0]) || vis(l[1]))) return;   // fog: a path shows once one end is in view
      var a = G.xy(M.places[l[0]]), b = G.xy(M.places[l[1]]), walked = S.map.seen[l[0]] && S.map.seen[l[1]];
      s += '<path d="M' + a[0] + ' ' + a[1] + 'L' + b[0] + ' ' + b[1] + '" stroke="' + K.N + '" stroke-width="' + (walked ? 4 : 2.4) + '"' + (walked ? '' : ' stroke-dasharray="4 7"') + ' stroke-linecap="round"/>';
    });
    if (F && RPG.fogOn(D, S)) s += F.layer(D, S, M, G, RPG.keys(M.places).filter(vis));   // mist, holes, silhouettes (ui/route-fog.js)
    if (F && bd) s += F.gates(D, S, M, G, next, sel);   // the other board's end of a gate link
    RPG.keys(M.places).forEach(function (pid) {
      if (!vis(pid)) return;
      var P = M.places[pid], c = G.xy(P), k = look(pid), can = next.indexOf(pid) >= 0, here = S.map.at === pid;
      if (rings[pid]) s += '<circle class="mp-ring" data-ring="' + pid + '" cx="' + c[0] + '" cy="' + c[1] + '" r="40"/>';   // a job's spot in view
      s += '<g class="mp' + (can ? ' can' : '') + (here ? ' here' : '') + (sel === pid ? ' sel' : '') + '" data-place="' + pid + '" data-look="' + k + '"' + (can || here ? ' role="button" tabindex="0"' : '') +
        ' aria-label="' + ui.esc((RPG.SHOWN[P.kind] || S.map.seen[pid] ? P.name + ', ' : '') + KIND[k === 'replay' ? 'fight' : k] + (here ? ', you are here' : can ? ', you can go here' : '')) + '">';
      if (can || sel === pid) s += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="27" fill="none" stroke="' + (sel === pid ? K.P.pink : K.P.aqua) + '" stroke-width="6"/>';
      s += '<g transform="translate(' + (c[0] - 22) + ' ' + (c[1] - 22) + ') scale(.733)">' + K.badge(A.placeFill[k] || K.P.white, (A.place[k] || A.place.unknown)()) + '</g>';
      if (k === 'replay') s += '<g class="mp-fought"><rect x="' + (c[0] + 8) + '" y="' + (c[1] + 14) + '" width="34" height="15" rx="7"/><text x="' + (c[0] + 25) + '" y="' + (c[1] + 25.5) + '" text-anchor="middle" class="mp-won">' + RPG.refightPct(D) + '%</text></g>';   // fought mark: the re-fight chance
      if (P.kind === 'camp' && S.map.seen[pid] && RPG.healWait(D, S, RPG.healKey(S, 'map', pid))) s += '<g class="mp-low"><rect x="' + (c[0] + 8) + '" y="' + (c[1] + 14) + '" width="34" height="15" rx="7"/><text x="' + (c[0] + 25) + '" y="' + (c[1] + 25.5) + '" text-anchor="middle" class="mp-won">' + RPG.healWait(D, S, RPG.healKey(S, 'map', pid)) + ' win</text></g>';
      if (P.job && RPG.jobState(D, S, P.job) === 'taken' && !RPG.placeDone(D, S, pid)) s += '<g class="mp-jobpin"><circle class="mp-pin" cx="' + (c[0] + 20) + '" cy="' + (c[1] - 20) + '" r="9"/><text class="mp-pin-t" x="' + (c[0] + 20) + '" y="' + (c[1] - 15.5) + '" text-anchor="middle">!</text></g>';
      if (RPG.SHOWN[P.kind]) s += '<text x="' + c[0] + '" y="' + (G.board ? (c[1] > G.H - 50 ? c[1] - 30 : c[1] + 40) : P.row ? c[1] - 30 : c[1] + 40) + '" class="mp-lbl" text-anchor="middle">' + ui.esc(P.name) + '</text>';
      s += '</g>';
    });
    var h = G.xy(M.places[S.map.at]);
    s += '<g class="mp-me" transform="translate(' + (h[0] + 14) + ' ' + (h[1] - 40) + ') scale(.3)">' + ui.art.hero[S.party[0]]().replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>';
    return '<svg viewBox="0 0 ' + G.W + ' ' + G.H + '" class="mp-svg' + (bd ? ' mp-board' : '') + '" data-board="' + (bd || '') + '">' + K.defs() + s + '</svg>';
  }
  function info(pid) {
    var D = ui.D, S = ui.S, P = RPG.curMap(D, S).places[pid], k = look(pid), known = RPG.SHOWN[P.kind] || S.map.seen[pid];
    var t = known ? P.name : 'Unknown place', sub = known ? (k === 'replay' ? 'Won x' + S.map.won[pid] + '. ' + RPG.refightPct(D) + '% chance foes are back when you pass.' : KIND[k]) : 'Same thing every time. Walk there to see.';
    if (known && P.kind === 'camp') { var w = RPG.healWait(D, S, RPG.healKey(S, 'map', pid)); sub = w ? 'Camp · fire is low: win ' + w + ' more fight' + (w > 1 ? 's' : '') + ' to rest here again' : 'Camp · rest ready'; }
    if (P.job && RPG.jobState(D, S, P.job) === 'taken' && !RPG.placeDone(D, S, pid)) sub = 'Job: ' + D.jobs[P.job].name + (known ? ' · ' + sub : '');
    if (P.kind === 'dungeon') { var c = RPG.dgChests(D, S, P.dungeon); sub = 'Dungeon. Chest ' + c[0] + '/' + c[1] + (S.dgs[P.dungeon] && S.dgs[P.dungeon].boss ? ' · boss beaten' : ''); }
    return '<b>' + ui.esc(t) + '</b><small>' + ui.esc(sub) + '</small>';
  }
  // A map-light field tech (Lamp) the party can use here: a button under the map.
  function lightBtn() {
    var D = ui.D, x = RPG.fieldTechs(D, ui.S).filter(function (f) { return D.techs[f.tech].field === 'light'; })[0];   // RPG.lampCan: once a map, or once a board under fog
    return x ? '<div class="rp-row"><button class="rp-btn" id="mp-light" type="button">' + ui.esc(ui.name(x.tech)) + ' <small>' + ui.esc(ui.name(x.hero)) + ' · ' + D.techs[x.tech].cost + ' EN</small></button></div>' : '';
  }
  function render() {
    var D = ui.D, S = ui.S, M = RPG.curMap(D, S), el = doc.querySelector('[data-scr="route"]');
    if (sel && !RPG.canGo(D, S, sel)) sel = null;
    var at = M.places[S.map.at];
    var bd = RPG.curBoard(D, S), nb = bd ? RPG.keys(M.boards) : null;
    el.innerHTML = ui.top('Chapter ' + S.ch + ' · ' + (bd ? M.boards[bd].name : M.name), (bd ? 'Board ' + (nb.indexOf(bd) + 1) + ' of ' + nb.length + ' · ' + M.name : M.leg) + ' · autosaved', ui.gold()) + ui.tools('mp') +
      '<div class="mp-box" id="mp-box">' + svg() + '</div>' +
      '<div class="rp-card mp-info" id="mp-here"><span class="mp-k">Here</span>' + info(S.map.at) + '<button class="rp-btn sm" id="mp-open" type="button">Open</button></div>' +
      '<div class="rp-card mp-info' + (sel ? ' on' : '') + '" id="mp-sel">' + (sel ? '<span class="mp-k">Next</span>' + info(sel) : '<small>Tap a place with a blue ring to pick it.</small>') + '</div>' +
      '<div class="rp-row"><button class="rp-btn go" id="mp-go" type="button"' + (sel ? '' : ' disabled') + '>Go</button></div>' +
      lightBtn() +
      (RPG.chapterDone(D, S) && RPG.nextMap(D, S) ? '<div class="rp-row"><button class="rp-btn go" id="mp-next" type="button">On to chapter ' + (D.maps[RPG.nextMap(D, S)].chapter || S.ch + 1) + '</button></div>' : '');
    var box = ui.$('mp-box');
    box.onclick = function (e) {
      var g = e.target.closest && e.target.closest('[data-place]');
      if (!g) return;
      var pid = g.getAttribute('data-place');
      if (pid === S.map.at) { ui.arrive(pid, false); return; }
      if (RPG.canGo(D, S, pid)) { sel = pid; render(); }
    };
    box.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); box.onclick(e); } };
    ui.$('mp-go').onclick = function () { if (sel) go(sel); };
    ui.$('mp-open').onclick = function () { ui.arrive(S.map.at, false); };
    ui.$('mp-open').hidden = !(at.kind in { town: 1, trader: 1, fight: 1, dungeon: 1, camp: 1 }) && !(at.kind === 'event' && !RPG.placeDone(D, S, S.map.at));
    ui.$('mp-gear').onclick = function () { ui.show('gear', 'route'); };
    ui.$('mp-book').onclick = function () { ui.show('book', 'route'); };
    if (ui.$('mp-order')) ui.$('mp-order').onclick = function () { ui.show('order', 'route'); };
    if (ui.$('mp-next')) ui.$('mp-next').onclick = ui.nextChapter;
    if (bd) {   // a board is drawn full width and scrolls inside its box (60vh), the party's place in the middle
      box.classList.add('mp-scroll');
      var hy = geo(M, bd).xy(M.places[S.map.at])[1] / M.boards[bd].h;
      box.scrollTop = Math.max(0, hy * box.scrollHeight - box.clientHeight / 2);
    }
    if (ui.routeFx) ui.routeFx.after(box, RPG.curMap(D, S), bd);   // reveal fx: new places, job rings, a board change (ui/route-fx.js)
    if (ui.$('mp-light')) ui.$('mp-light').onclick = function () {
      var x = RPG.fieldTechs(D, S).filter(function (f) { return D.techs[f.tech].field === 'light'; })[0];
      if (x && RPG.fieldUse(D, S, x.hero, x.tech)) { ui.save(); ui.toast(ui.name(x.tech) + (RPG.fogOn(D, S) ? ': the places two steps out show what they hold.' : ': every white circle shows what it holds.')); render(); }
    };
  }
  function go(pid) {
    var D = ui.D, S = ui.S, r = RPG.walk(D, S, pid), P;
    sel = null;
    if (!r) return;
    P = RPG.curMap(D, S).places[pid];
    // a won fight stop: each later pass may start the fight again (RPG.refightRoll, seeded)
    if (P.kind === 'fight' && !r.first && S.map.won[pid]) {
      var again = RPG.refightRoll(D, S, pid);
      ui.save();
      if (again) { ui.toast(P.name + ': foes are back!'); return ui.fight(P.group, { kind: 'place', place: pid }, RPG.curMap(D, S).bg); }
      ui.toast(P.name + ': all clear this time.');
      return render();
    }
    ui.save();
    ui.arrive(pid, r.first);
  }
  // Run what a place holds. first: the first visit.
  ui.arrive = function (pid, first) {
    var D = ui.D, S = ui.S, P = RPG.curMap(D, S).places[pid];
    if (first && !RPG.SHOWN[P.kind]) ui.toast('Found: ' + KIND[P.kind]);
    switch (P.kind) {
      case 'town':
        S.safe = { place: pid };
        if (P.town) { RPG.townEnter(D, S, P.town); ui.save(); return ui.show('dungeon'); }
        return ui.show('place', { kind: 'town', pid: pid });
      case 'event':
        if (!S.seen[P.scene]) return ui.play(P.scene, 'route');
        ui.toast(P.name + ': all quiet now.'); return render();
      case 'trader': return ui.show('place', { kind: 'trader', pid: pid });
      case 'camp':
        var hc = RPG.healUse(D, S, RPG.healKey(S, 'map', pid)); S.safe = { place: pid }; ui.save();
        return ui.show('place', { kind: 'camp', pid: pid, healed: hc.healed, wait: hc.wait });
      case 'scene':
        if (!S.seen[P.scene]) return ui.play(P.scene, 'route');
        ui.toast(P.name + ': all quiet now.'); return render();
      case 'fight':
        if (S.map.won[pid] && !first) return ui.show('place', { kind: 'replay', pid: pid });
        return ui.fight(P.group, { kind: 'place', place: pid }, RPG.curMap(D, S).bg);
      case 'chest':
        if (S.opened['map:' + pid]) { ui.toast('The chest is empty.'); return render(); }
        S.opened['map:' + pid] = true;
        return ui.loot({ title: P.name, loot: RPG.takeLoot(D, S, P.chest), then: 'route' });
      case 'trap':
        if (first) {
          S.party.forEach(function (h) { var x = S.heroes[h]; x.hp = Math.max(1, x.hp - Math.round(RPG.heroStats(D, S, h).hp * P.trap.hp / 100)); });
          ui.save(); ui.toast(P.name + '! Everyone loses ' + P.trap.hp + '% HP.');
        } else ui.toast(P.name + ': you step around it now.');
        return render();
      case 'spot':
        if (!S.flags[P.flag]) {
          S.flags[P.flag] = true; if (P.item) RPG.gain(D, S, P.item); ui.save();
          return ui.show('place', { kind: 'spot', pid: pid, text: P.text });
        }
        ui.toast(P.none); return render();
      case 'dungeon':
        RPG.dgEnter(D, S, P.dungeon); S.safe = { dg: RPG.copy(S.dg) }; ui.save();
        return ui.show('dungeon');
    }
    render();
  };
  ui.screens.route = { show: render };
})(typeof window !== 'undefined' ? window : globalThis);
