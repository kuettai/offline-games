// RPG UI: the gear screen (hero tabs; per hero the Gear | Skills | Techs tabs: stats with the change shown, weapon /
// armor / charm slots, the bag, Equip; Hit, Guard and the skills; the techs, each tap-to-explain) and the Book (Combo Book, items, techs known).
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var hero = null, pick = null, back = null, info = null, tab = 'gear';
  var TABS = [['gear', 'Gear'], ['skills', 'Skills'], ['techs', 'Techs']];
  var LBL = { hp: 'HP', atk: 'ATK', def: 'DEF', aim: 'AIM', dodge: 'DODGE', will: 'WILL', en: 'EN' };

  ui.itemText = function (id) {
    var D = ui.D, g = D.gear[id];
    if (!g) return (D.items[id] && D.items[id].text) || '';
    var s = RPG.STATS.filter(function (k) { return g[k]; }).map(function (k) { return LBL[k] + ' ' + (g[k] > 0 ? '+' : '') + g[k]; }).concat(RPG.resistWords(g.resist)).join(', ');
    return s + ' · ' + g.slot + (g.who ? ' · ' + g.who.map(ui.name).join(', ') : '');
  };
  // Moves, one tab each: Skills (Hit, Guard and the skills: uses a rest) or Techs (EN). Tap one for its card.
  function moves(kind) {
    var D = ui.D, S = ui.S, ids = RPG.known(D, S, hero).filter(function (id) { return (D.techs[id].kind === 'skill') === (kind === 'skills'); });
    if (kind === 'skills') ids = ['hit', 'guard'].concat(ids);
    var h = '<p class="rp-note gr-tip">' + (kind === 'skills' ? 'Skills use uses; a rest fills them. Tap one to read it.' : 'Techs use EN and never miss. Tap one to read it.') + '</p>' +
      (ids.length ? '<div class="gr-sk">' + ids.map(function (id) { var n = RPG.BASIC[id] ? RPG.BASIC[id].name : D.techs[id].name; return '<button class="rp-btn sm' + (info === id ? ' sel' : '') + '" data-info="' + id + '" type="button" aria-expanded="' + (info === id) + '">' + ui.esc(n) + '</button>'; }).join('') + '</div>' :
        '<p class="rp-note gr-tip">' + ui.esc(ui.name(hero)) + ' knows no techs.</p>');
    var c = info && ids.indexOf(info) >= 0 && (RPG.BASIC[info] || RPG.techInfo(D, S, hero, info));
    if (c) h += '<div class="rp-card gr-card" id="gr-card" role="region" aria-label="' + ui.esc(c.name) + '"><h4>' + ui.esc(c.name) + ' <span class="rp-tag">' + c.kind + '</span></h4><p>' + ui.esc(c.text) + '</p><dl>' +
      c.rows.map(function (r) { return '<dt>' + ui.esc(r[0]) + '</dt><dd>' + ui.esc(r[1]) + '</dd>'; }).join('') + '</dl></div>';
    return h;
  }
  function gearTab() {
    var D = ui.D, S = ui.S, H = S.heroes[hero];
    return '<div class="gr-slots">' + RPG.SLOTS.map(function (s) {
        var id = H.gear[s], g = id && D.gear[id];
        return '<div class="rp-card rp-line" data-slot="' + s + '">' + (g ? ui.icon(id) : '') + '<div><small class="gr-sl">' + s + '</small><b>' + (g ? ui.esc(g.name) : 'Empty') + '</b><small>' + (g ? ui.esc(ui.itemText(id)) : '') + '</small></div>' +
          '</div>';
      }).join('') + '</div>' +
      '<h3 class="rp-h">Bag (' + S.bag.length + '/' + RPG.BAG + ')</h3><div class="gr-bag">' +
      (S.bag.map(function (id, i) { var g = D.gear[id], ok = RPG.canWear(D, hero, id) && !H.guest; return '<button class="rp-card gr-it' + (pick === i ? ' sel' : '') + (ok ? '' : ' no') + '" data-bag="' + i + '" type="button">' + ui.icon(id) + '<b>' + ui.esc(g.name) + '</b><small>' + ui.esc(g.slot) + '</small></button>'; }).join('') || '<p class="rp-note">The bag is empty.</p>') + '</div>' +
      (pick != null ? '<div class="rp-card gr-cmp">' + ui.esc(D.gear[S.bag[pick]].name + ': ' + ui.itemText(S.bag[pick])) + '</div>' : '');
  }
  // Worn gear that cuts (or raises) an element's hits: one row, 'Frost -50%, Snap +25%' (none: no row).
  function resistRow(R) {
    var t = RPG.keys(R).filter(function (el) { return R[el] !== 1; }).map(function (el) { return RPG.resistTag(el, R[el]); });
    return t.length ? '<div class="gr-st gr-res"><span>Resist</span><b>' + t.map(function (x) { return '<i>' + ui.esc(x) + '</i>'; }).join(', ') + '</b></div>' : '';   // each value stays on one line
  }
  function render() {
    var D = ui.D, S = ui.S, el = doc.querySelector('[data-scr="gear"]'), st = RPG.heroStats(D, S, hero), H = S.heroes[hero];
    var diff = pick != null ? RPG.compare(D, S, hero, S.bag[pick]) : {};
    var h = ui.top('Gear', tab === 'gear' ? 'Tap a bag item to see the change, then Equip' : 'Tap a move to read what it does', 'Lv ' + H.lv) +
      '<div class="rp-tabs">' + S.party.map(function (id) { return '<button class="rp-btn sm' + (id === hero ? ' sel' : '') + '" data-ghero="' + id + '" type="button">' + ui.esc(ui.name(id)) + '</button>'; }).join('') + '</div>' +
      '<div class="gr-top"><div class="rp-card gr-art' + (ui.art.portrait && ui.art.portrait[hero] ? ' pt' : '') + '" style="background-color:' + D.heroes[hero].color + '">' + ui.portrait(hero, 'smile') + '</div><div class="rp-card gr-stats"><h3>' + ui.esc(ui.name(hero) + ' · ' + D.heroes[hero].role) + '</h3>' +
      RPG.STATS.map(function (k) { var d = diff[k]; return '<div class="gr-st"><span>' + LBL[k] + '</span><b>' + st[k] + (d ? ' <em class="' + (d < 0 ? 'dn' : 'up') + '">' + (d > 0 ? '+' : '') + d + '</em>' : '') + '</b></div>'; }).join('') +
      resistRow(RPG.heroResist(D, S, hero)) +
      (H.guest ? '<div class="gr-st"><span>Guest</span><b>fixed gear, no EXP</b></div>' : '<div class="gr-st"><span>EXP</span><b>' + H.exp + ' / ' + RPG.need(D, H.lv) + '</b></div>') + '</div></div>' +
      '<div class="rp-tabs gr-tabs" role="tablist" aria-label="' + ui.esc(ui.name(hero)) + '">' + TABS.map(function (t) { return '<button class="rp-btn sm' + (tab === t[0] ? ' sel' : '') + '" data-gtab="' + t[0] + '" role="tab" aria-selected="' + (tab === t[0]) + '" type="button">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="gr-pane" role="tabpanel">' + (tab === 'gear' ? gearTab() : moves(tab)) + '</div>' +
      '<div class="rp-row rp-foot"><button class="rp-btn" id="gr-back" type="button">Back</button><button class="rp-btn go" id="gr-eq" type="button"' + (pick != null && RPG.canWear(D, hero, S.bag[pick]) && !H.guest ? '' : ' disabled') + '>Equip</button></div>';
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-ghero]'), function (b) { b.onclick = function () { hero = b.getAttribute('data-ghero'); pick = null; info = null; render(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-gtab]'), function (b) { b.onclick = function () { tab = b.getAttribute('data-gtab'); info = null; render(); var k = el.querySelector('[data-gtab="' + tab + '"]'); if (k) k.focus(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-info]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-info'); info = info === id ? null : id; render(); var k = el.querySelector('[data-info="' + id + '"]'); if (k) k.focus(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-bag]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-bag'); pick = pick === i ? null : i; render(); }; });
    ui.$('gr-eq').onclick = function () { if (RPG.equip(D, S, hero, pick)) { ui.save(); ui.toast('Equipped.'); } pick = null; render(); };
    ui.$('gr-back').onclick = goBack;
  }
  function goBack() {
    if (back && back.back) ui.show(back.back, back.arg); else ui.show(typeof back === 'string' ? back : 'route');
  }
  ui.screens.gear = { show: function (arg) { back = arg || 'route'; hero = hero && ui.S.party.indexOf(hero) >= 0 ? hero : ui.S.party[0]; pick = null; info = null; tab = 'gear'; render(); } };

  ui.screens.book = { show: function (arg) {
    var D = ui.D, S = ui.S, el = doc.querySelector('[data-scr="book"]');
    back = arg || 'route';
    var combos = !RPG.combosOn(D) ? '' : RPG.keys(D.combos).map(function (c) {
      var C = D.combos[c], on = S.book[c];
      var away = on ? RPG.comboAway(D, S, c) : [];   // a part only an away hero knows: locked till they are back
      return '<div class="rp-card rp-line' + (away.length ? ' off' : '') + '"><div><b>' + (on ? ui.esc(C.name) : '???') + '</b><small>' + (on ? ui.esc(C.text) : 'Not found yet.') + '</small>' +
        (away.length ? '<small class="rp-lock">Locked: ' + ui.esc(away.map(ui.name).join(', ')) + (away.length > 1 ? ' are' : ' is') + ' away.</small>' : '') + '</div></div>';
    }).join('');
    var items = RPG.keys(S.items).filter(function (i) { return S.items[i] > 0; }).map(function (i) { return '<div class="rp-card rp-line"><div><b>' + ui.esc(D.items[i].name) + ' x' + S.items[i] + '</b>' + (D.items[i].use ? '<small class="it-line">' + ui.esc(RPG.itemLine(D, i)) + '</small>' : '') + '<small>' + ui.esc(D.items[i].text || '') + '</small></div></div>'; }).join('');
    var techs = S.party.map(function (h) { return '<div class="rp-card rp-line"><div><b>' + ui.esc(ui.name(h)) + '</b><small>' + RPG.known(D, S, h).map(function (t) { var T = D.techs[t]; return ui.esc(T.name + (T.cost ? ' (' + T.cost + ' EN)' : ' (' + (S.heroes[h].uses[t] || 0) + '/' + T.uses + ')')); }).join(', ') + '</small></div></div>'; }).join('');
    el.innerHTML = ui.top('Book', (ui.journal ? 'Jobs, ' + (combos ? 'combos, items' : 'items') : combos ? 'Combos, items' : 'Items') + ' and techs', ui.gold()) + '<div class="rp-pad">' + (ui.journal ? ui.journal() : '') + (combos ? '<h3 class="rp-h">Combo Book</h3>' + combos : '') + '<h3 class="rp-h">Techs and skills</h3>' + techs + '<h3 class="rp-h">Items</h3>' + (items || '<p class="rp-note">No items.</p>') + (ui.cutSettings ? ui.cutSettings() : '') + '</div>' +
      '<div class="rp-row rp-foot"><button class="rp-btn go" id="bk-back" type="button">Back</button></div>';
    ui.$('bk-back').onclick = goBack;
    if (ui.cutSettingsWire) ui.cutSettingsWire(el);
  } };
})(typeof window !== 'undefined' ? window : globalThis);
