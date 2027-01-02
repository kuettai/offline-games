// RPG UI: the Skiff screen (rules.travel, engine/travel.js). A chart of towns, newest chapter at the bottom; pick one,
// ride there (a short skiff glide on the chart, none under reduced motion or Effects off), land in that town.
// In a past town the list starts with the ride back home. Also the Job Board's side trip button (ui/town.js jobs()).
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var pick = null, riding = false;
  function words() { var T = ui.D.rules.travel; return typeof T === 'object' ? T : {}; }
  function el() { return doc.querySelector('[data-scr="travel"]'); }
  // The stops, top to bottom: past towns (oldest first), then home. [{ town, ch, home, here }]
  function stops() {
    var D = ui.D, S = ui.S, home = RPG.homeTown(S), out = RPG.pastTowns(D, S).slice().reverse().map(function (x) { return { town: x.town, ch: x.ch }; });
    out.push({ town: home, ch: S.ch, home: true });
    out.forEach(function (x) { x.here = x.town === S.dg.id; });
    return out;
  }
  function jobsAt(town) {
    var D = ui.D, S = ui.S, n = { ready: 0, trip: 0 };
    RPG.jobList(D, S).list.forEach(function (x) { if (x.town === town) { if (x.state === 'ready') n.ready++; else if (x.where === 'trip') n.trip++; } });
    return n;
  }
  // The chart: a dotted sea route through the stops, y by order. Returns { svg, xy: { town: [x, y] } }.
  function chart(list) {
    var W = 360, H = 70 + list.length * 80, xy = {}, s = '<rect width="' + W + '" height="' + H + '" class="tv-sea"/>';
    list.forEach(function (x, i) { xy[x.town] = [i % 2 ? 250 : 110, 50 + i * 80]; });
    var d = '';
    list.forEach(function (x, i) { var p = xy[x.town]; if (!i) d = 'M' + p[0] + ' ' + p[1]; else { var q = xy[list[i - 1].town]; d += 'Q' + ((p[0] + q[0]) / 2 + 60) + ' ' + ((p[1] + q[1]) / 2) + ' ' + p[0] + ' ' + p[1]; } });
    s += '<path id="tv-way" d="' + d + '" class="tv-way"/>';
    list.forEach(function (x) {
      var p = xy[x.town], n = jobsAt(x.town);
      s += '<g class="tv-stop' + (x.here ? ' here' : '') + (pick === x.town ? ' sel' : '') + '"><circle class="tv-c" cx="' + p[0] + '" cy="' + p[1] + '" r="19"/><text x="' + p[0] + '" y="' + (p[1] + 5) + '" text-anchor="middle" class="tv-n">' + x.ch + '</text>' +
        '<text x="' + p[0] + '" y="' + (p[1] + 36) + '" text-anchor="middle" class="tv-lbl">' + ui.esc(ui.D.towns[x.town].name) + '</text>' +
        (n.ready + n.trip ? '<circle cx="' + (p[0] + 18) + '" cy="' + (p[1] - 17) + '" r="9" class="tv-pin"/><text x="' + (p[0] + 18) + '" y="' + (p[1] - 13) + '" text-anchor="middle" class="tv-pin-t">' + (n.ready + n.trip) + '</text>' : '') + '</g>';
    });
    var h = xy[ui.S.dg.id] || [0, 0];
    s += '<g id="tv-skiff" transform="translate(' + h[0] + ' ' + (h[1] - 6) + ')">' + skiff() + '</g>';
    return { svg: '<svg viewBox="0 0 ' + W + ' ' + H + '" class="tv-svg" aria-hidden="true">' + s + '</svg>', xy: xy };
  }
  function skiff() {
    return '<path d="M-17 2h34l-6 8h-22z" class="tv-hull"/><path d="M0 1V-16l12 14z" class="tv-sail"/><path d="M-1 1V-12l-9 12z" class="tv-sail2"/>';
  }
  function render() {
    var D = ui.D, S = ui.S, W = words(), list = stops(), c = chart(list), home = RPG.homeTown(S);
    if (pick && !RPG.canTravel(D, S, pick)) pick = null;
    var rows = list.filter(function (x) { return !x.here; }).map(function (x) {
      var n = jobsAt(x.town), sub = x.home ? 'Chapter ' + x.ch + ' · home' : (n.ready ? n.ready + ' job' + (n.ready > 1 ? 's' : '') + ' to turn in' : '') + (n.trip ? (n.ready ? ' · ' : '') + n.trip + ' side trip' + (n.trip > 1 ? 's' : '') : '') || 'No open jobs';
      return '<button class="rp-card tv-row' + (pick === x.town ? ' on' : '') + '" data-town="' + x.town + '" type="button" aria-pressed="' + (pick === x.town) + '"><b>' + ui.esc(D.towns[x.town].name) + ' <small>Ch ' + x.ch + '</small></b><small>' + ui.esc(sub) + '</small></button>';
    }).join('');
    el().innerHTML = ui.top(W.title || 'Travel', 'Here: ' + D.towns[S.dg.id].name + ' · free ride', ui.gold()) + ui.tools('tv') +
      '<div class="tv-box">' + c.svg + '</div><div class="rp-pad">' + (rows || '<p class="rp-note">No past towns yet.</p>') +
      '<p class="rp-note">The ride heals nothing. An inn there costs ' + ((D.rules.innGold != null ? D.rules.innGold : 10) * S.ch) + ' gold, this chapter\'s price.</p>' +
      '<div class="rp-row"><button class="rp-btn" id="tv-back" type="button">Back</button><button class="rp-btn go" id="tv-go" type="button"' + (pick ? '' : ' disabled') + '>' +
      ui.esc(pick ? (pick === home && S.visit ? (W.back || 'Back to') : (W.ride || 'Go to')) + ' ' + D.towns[pick].name : 'Pick a town') + '</button></div></div>';
    Array.prototype.forEach.call(el().querySelectorAll('[data-town]'), function (b) { b.onclick = function () { pick = b.getAttribute('data-town'); render(); }; });
    ui.$('tv-back').onclick = function () { ui.show('dungeon'); };
    ui.$('tv-go').onclick = function () { if (pick && !riding) ride(pick, c.xy); };
    ui.$('tv-gear').onclick = function () { ui.show('gear', 'travel'); };
    ui.$('tv-book').onclick = function () { ui.show('book', 'travel'); };
    if (ui.$('tv-order')) ui.$('tv-order').onclick = function () { ui.show('order', 'travel'); };
  }
  // The glide: along the chart's route from here to the pick, 1.4 s, eased; then land.
  function ride(town, xy) {
    var D = ui.D, S = ui.S, way = ui.$('tv-way'), sk = ui.$('tv-skiff'), from = xy[S.dg.id], to = xy[town];
    function land() {
      riding = false;
      if (!RPG.travelTo(D, S, town)) return render();
      pick = null; ui.save();
      ui.toast('Landed in ' + D.towns[town].name + '.'); ui.say('Landed in ' + D.towns[town].name + '.');
      ui.show('dungeon');
    }
    if (ui.calm() || !way || !way.getTotalLength || !from || !to) return land();
    var len = way.getTotalLength(), a = near(way, len, from), b = near(way, len, to), t0 = null;
    riding = true;
    (function step(ts) {
      if (t0 == null) t0 = ts;
      var u = Math.min(1, (ts - t0) / 1400), e = u * u * (3 - 2 * u), p = way.getPointAtLength(a + (b - a) * e);
      sk.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + (p.y - 6 + Math.sin(u * 14) * 1.5).toFixed(1) + ')');
      if (u < 1) root.requestAnimationFrame(step); else land();
    })(root.performance ? root.performance.now() : 0);
  }
  function near(path, len, pt) {
    var best = 0, bd = 1e9;
    for (var s = 0; s <= len; s += 4) { var p = path.getPointAtLength(s), d = (p.x - pt[0]) * (p.x - pt[0]) + (p.y - pt[1]) * (p.y - pt[1]); if (d < bd) { bd = d; best = s; } }
    return best;
  }
  ui.screens.travel = { show: function () { if (!ui.S.dg || !ui.S.dg.town) return ui.show('route'); pick = null; riding = false; render(); } };

  // The Job Board's side trip (in a past town): a button on a taken job's line whose target is on the old board.
  ui.tripBtn = function (j) {
    return RPG.sideTrips(ui.D, ui.S).some(function (x) { return x.job === j; }) ? '<button class="rp-btn sm go" data-trip="' + j + '" type="button">Side trip</button>' : '';
  };
  var pl = doc.querySelector('[data-scr="place"]');
  if (pl) pl.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-trip]');
    if (!b) return;
    var D = ui.D, S = ui.S, r = RPG.sideTrip(D, S, b.getAttribute('data-trip'));
    if (!r) return;
    ui.save();
    if (r.kind === 'fight') return ui.fight(r.group, { kind: 'trip', map: r.map, place: r.place }, D.maps[r.map].bg);
    if (r.kind === 'event') return ui.play(r.scene, 'dungeon');
    ui.toast(r.name + ': ' + r.text); ui.say(r.name + ': ' + r.text);
    if (ui.jobsRender) ui.jobsRender();
  });
})(typeof window !== 'undefined' ? window : globalThis);
