// RPG UI: place panels on the route map: town (rest, shop, Job Board), trader (buy / sell), camp, a won fight to
// replay (farming), a quiet spot; and the end-of-try-out screen. From a walkable town: a person's shop ('shop')
// and the Job Board ('jobs'), with Back to the town.
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var cur = null, tab = 'buy', peek = null, sold = '';
  var LBL = { hp: 'HP', atk: 'ATK', def: 'DEF', aim: 'AIM', dodge: 'DODGE', will: 'WILL', en: 'EN' };
  // The preview under a tapped shop gear item: its notes, then one row a hero (stat changes, or Can't use).
  function preview(id) {
    var D = ui.D, S = ui.S, p = RPG.price(D, id);
    var rows = RPG.gearPreview(D, S, id).map(function (r) {
      var body = !r.can ? '<span class="sh-no">Can\'t use</span>' : r.same ? '<span class="sh-no">Wearing it</span>' :
        r.rows.map(function (x) { return '<span class="sh-' + (x.d > 0 ? 'up' : x.d < 0 ? 'dn' : 'eq') + '">' + LBL[x.stat] + ' ' + x.from + ' &#8594; ' + x.to + ' (' + (x.d > 0 ? '+' : '') + x.d + ')</span>'; }).join('');
      var btn = r.can && !r.same ? '<button class="rp-btn sm" data-buyeq="' + r.hero + '" type="button"' + (S.gold < p ? ' disabled' : '') + '>Buy + equip</button>' : '';
      return '<div class="sh-h" data-peekhero="' + r.hero + '"><b>' + ui.esc(ui.name(r.hero)) + '</b><span class="sh-st">' + body + '</span>' + btn + '</div>';
    }).join('');
    return '<div class="rp-card sh-peek" id="sh-peek"><small>' + ui.esc(RPG.gearNotes(D, id).join(' · ')) + '</small>' + rows + '</div>';
  }

  function el() { return doc.querySelector('[data-scr="place"]'); }
  function shop(sid) {
    var D = ui.D, S = ui.S, Sh = D.shops[sid], h = '<div class="rp-tabs"><button class="rp-btn sm' + (tab === 'buy' ? ' sel' : '') + '" data-tab="buy" type="button">Buy</button>' +
      '<button class="rp-btn sm' + (tab === 'sell' ? ' sel' : '') + '" data-tab="sell" type="button">Sell</button></div>';
    if (tab === 'buy') {
      h += Sh.stock.map(function (id) {
        var x = D.items[id] || D.gear[id], p = RPG.price(D, id);
        var name = D.gear[id] ? ui.icon(id) + '<button class="sh-peekbtn" data-peek="' + id + '" type="button" aria-expanded="' + (peek === id) + '"><b>' + ui.esc(x.name) + '</b><small>' + ui.esc(ui.itemText(id)) + ' · tap to compare</small></button>' : '<div><b>' + ui.esc(x.name) + '</b><small>' + ui.esc(ui.itemText(id)) + '</small></div>';
        return '<div class="rp-card rp-line">' + name +
          '<button class="rp-btn sm" data-buy="' + id + '" type="button"' + (S.gold < p ? ' disabled' : '') + '>' + p + ' g</button></div>' + (peek === id ? preview(id) : '');
      }).join('');
    } else {
      var rows = S.bag.map(function (id, i) { return '<div class="rp-card rp-line">' + ui.icon(id) + '<div><b>' + ui.esc(D.gear[id].name) + '</b><small>' + ui.esc(ui.itemText(id)) + '</small></div><button class="rp-btn sm" data-sellbag="' + i + '" type="button">+' + RPG.sellPrice(D, id) + ' g</button></div>'; });
      var on = RPG.sellAllOn(D);   // rules.enableJunkSellAll (default on)
      RPG.keys(S.items).forEach(function (id) {
        if (!(S.items[id] > 0) || D.items[id].key) return;
        var n = S.items[id], p = RPG.sellPrice(D, id), all = n > 1 && on && RPG.canSellAll(D, S, id) ? '<button class="rp-btn sm" data-sellall="' + id + '" type="button" aria-label="Sell all ' + n + ' ' + ui.esc(D.items[id].name) + ' for ' + n * p + ' gold">Sell all +' + n * p + ' g</button>' : '';
        rows.push('<div class="rp-card rp-line"><div><b>' + ui.esc(D.items[id].name) + ' x' + n + '</b><small>' + (D.items[id].junk ? 'Junk · only for selling. ' : RPG.jobWants(D, S, id) ? 'A job needs these. ' : '') + ui.esc(D.items[id].text || '') + '</small></div><div class="sh-sell"><button class="rp-btn sm" data-sellitem="' + id + '" type="button">+' + p + ' g</button>' + all + '</div></div>');
      });
      var J = on ? RPG.junkTotal(D, S) : { n: 0 };   // Sell all junk: one tap for every junk stack, the total on the button
      h += (J.n ? '<button class="rp-btn go sh-junk" id="sh-junk" type="button">Sell all junk +' + J.gold + ' g<small>' + J.n + ' item' + (J.n > 1 ? 's' : '') + '</small></button>' : '') +
        (sold ? '<p class="rp-note sh-sold" id="sh-sold" role="status">' + ui.esc(sold) + '</p>' : '') + (rows.join('') || '<p class="rp-note">Nothing to sell.</p>');
    }
    return h;
  }
  function jobs() {
    var D = ui.D, S = ui.S;
    return '<h3 class="rp-h">Job Board</h3>' + RPG.townJobs(D, S).map(function (j) {
      var J = D.jobs[j], s = RPG.jobState(D, S, j), btn = s === 'open' ? '<button class="rp-btn sm" data-job="' + j + '" type="button">Take</button>' :
        s === 'ready' ? '<button class="rp-btn sm go" data-turn="' + j + '" type="button">Turn in</button>' : (s === 'taken' && ui.tripBtn ? ui.tripBtn(j) : '') + '<span class="rp-tag">' + (s === 'done' ? 'Done' : 'Taken') + '</span>';   // tripBtn: a Skiff side trip (ui/travel.js)
      return '<div class="rp-card rp-line" data-jobrow="' + j + '"><div><b>' + ui.esc(J.name) + '</b><small>' + ui.esc(J.client + ': "' + J.text + '"') + '</small></div>' + btn + '</div>';
    }).join('');
  }
  function render() {
    var D = ui.D, S = ui.S, c = cur, P = c.pid ? RPG.curMap(D, S).places[c.pid] : {}, h = '';
    if (c.kind === 'shop') h = ui.top(c.name || D.shops[c.shop].name, 'Shop · fixed stock', ui.gold()) + '<div class="rp-pad">' + shop(c.shop) + '</div>';
    else if (c.kind === 'jobs') h = ui.top('Job Board', 'Talk to the client in town to take or turn in a job', ui.gold()) + '<div class="rp-pad">' + jobs() + '</div>';
    else if (c.kind === 'town') {
      h = ui.top(P.name, 'Town · rest, shop, jobs', ui.gold()) + '<div class="rp-pad"><div class="rp-row"><button class="rp-btn go" id="pl-rest" type="button"' + (S.gold < RPG.innCost(D, S) ? ' disabled' : '') + '>Rest (' + RPG.innCost(D, S) + ' g)</button></div>' +
        jobs() + '<h3 class="rp-h">' + ui.esc(D.shops[P.shop].name) + '</h3>' + shop(P.shop) + '</div>';
    } else if (c.kind === 'trader') {
      h = ui.top(P.name, 'Trader · fixed stock', ui.gold()) + '<div class="rp-pad">' + shop(P.shop) + '</div>';
    } else if (c.kind === 'camp') {
      h = ui.top(P.name, 'Camp', ui.gold()) + '<div class="rp-pad"><div class="rp-card rp-msg">' + (c.healed === false ?
        'The fire is low. Win ' + c.wait + ' more fight' + (c.wait > 1 ? 's' : '') + ' to rest here again. Saved here.' :
        'The crew rests. Full HP and EN, skills refilled. Saved here.<br><small>The fire burns low now: win ' + RPG.healRecharge(D) + ' fights to rest here again.</small>') + '</div></div>';
    } else if (c.kind === 'replay') {
      var g = D.groups[P.group].foes.map(ui.name).join(', ');
      h = ui.top(P.name, 'Won x' + S.map.won[c.pid], ui.gold()) + '<div class="rp-pad"><div class="rp-card rp-msg">Fight again? Same foes, same drops, full EXP.<br><small>' + ui.esc(g) + '</small><br><small>Passing by: ' + RPG.refightPct(D) + '% chance they are back.</small></div>' +
        '<div class="rp-row"><button class="rp-btn go" id="pl-again" type="button">Fight again</button></div></div>';
    } else if (c.kind === 'spot') {
      h = ui.top(P.name, 'Quiet spot', ui.gold()) + '<div class="rp-pad"><div class="rp-card rp-msg">' + ui.esc(c.text) + (P.item ? '<br><b>Got: ' + ui.esc(ui.name(P.item)) + '</b>' : '') + '</div></div>';
    }
    h += '<div class="rp-row rp-foot"><button class="rp-btn go" id="pl-map" type="button">' + (c.back ? 'Back' : 'Map') + '</button></div>';
    el().innerHTML = h;
    el().querySelector('.rp-top').insertAdjacentHTML('afterend', ui.tools('pl'));   // Gear + Book under the title (RPG-RULES 1)
    var q = function (s) { return el().querySelectorAll(s); };
    ui.$('pl-map').onclick = function () { ui.show(c.back || 'route'); };
    ui.$('pl-gear').onclick = function () { ui.show('gear', { back: 'place', arg: cur }); };
    ui.$('pl-book').onclick = function () { ui.show('book', { back: 'place', arg: cur }); };
    if (ui.$('pl-order')) ui.$('pl-order').onclick = function () { ui.show('order', { back: 'place', arg: cur }); };
    if (ui.$('pl-rest')) ui.$('pl-rest').onclick = function () { if (RPG.innPay(D, S)) { ui.save(); ui.toast('Rested. Full HP and EN.'); } render(); };
    if (ui.$('pl-again')) ui.$('pl-again').onclick = function () { ui.fight(P.group, { kind: 'place', place: c.pid }, RPG.curMap(D, S).bg); };
    Array.prototype.forEach.call(q('[data-peek]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-peek'); peek = peek === id ? null : id; render(); }; });
    Array.prototype.forEach.call(q('[data-buyeq]'), function (b) { b.onclick = function () { var h = b.getAttribute('data-buyeq'); if (RPG.buyEquip(D, S, peek, h)) { ui.save(); ui.toast('Bought ' + ui.name(peek) + ' for ' + ui.name(h) + '. Old gear is in the bag.'); } render(); }; });
    Array.prototype.forEach.call(q('[data-tab]'), function (b) { b.onclick = function () { tab = b.getAttribute('data-tab'); sold = ''; render(); }; });
    Array.prototype.forEach.call(q('[data-buy]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-buy'); if (RPG.buy(D, S, id)) { ui.save(); ui.toast('Bought ' + ui.name(id) + '.'); } render(); }; });
    Array.prototype.forEach.call(q('[data-sellbag]'), function (b) { b.onclick = function () { RPG.sell(D, S, +b.getAttribute('data-sellbag')); ui.save(); render(); }; });
    Array.prototype.forEach.call(q('[data-sellitem]'), function (b) { b.onclick = function () { RPG.sell(D, S, b.getAttribute('data-sellitem')); ui.save(); render(); }; });
    var soldMsg = function (r) { sold = 'Sold ' + r.n + ' item' + (r.n > 1 ? 's' : '') + ', +' + r.gold + ' g.'; ui.save(); render(); };
    Array.prototype.forEach.call(q('[data-sellall]'), function (b) { b.onclick = function () { soldMsg(RPG.sellAll(D, S, b.getAttribute('data-sellall'))); }; });
    if (ui.$('sh-junk')) ui.$('sh-junk').onclick = function () { soldMsg(RPG.sellJunk(D, S)); };
    Array.prototype.forEach.call(q('[data-job]'), function (b) { b.onclick = function () { RPG.jobTake(D, S, b.getAttribute('data-job')); ui.save(); render(); }; });
    Array.prototype.forEach.call(q('[data-turn]'), function (b) {
      b.onclick = function () {
        var j = b.getAttribute('data-turn'), got = RPG.jobTurnIn(D, S, j);
        if (got) { if (S.items[D.jobs[j].need.flag] > 0 && D.items[D.jobs[j].need.flag]) S.items[D.jobs[j].need.flag]--; ui.save(); ui.loot({ title: D.jobs[j].name, note: D.jobs[j].thanks, loot: got, exp: got.exp, ups: got.ups, then: got.scene ? function () { ui.play(got.scene, S.dg ? 'dungeon' : 'route'); } : { scr: 'place', arg: cur } }); }
      };
    });
  }
  ui.jobsRender = function () { if (ui.cur === 'place' && cur && cur.kind === 'jobs') render(); };   // after a side trip's find (ui/travel.js)
  ui.screens.place = { show: function (arg) { cur = arg || cur; tab = 'buy'; peek = null; sold = ''; render(); } };

  ui.screens.end = { show: function () {
    var D = ui.D, S = ui.S, T = RPG.chapterEnd(D, S), next = RPG.nextMap(D, S), cr = RPG.credits(D, S), el2 = doc.querySelector('[data-scr="end"]');
    el2.innerHTML = '<div class="rp-hero">' + S.party.map(function (h) { return ui.art.hero[h](); }).join('') + '</div>' +
      '<div class="rp-card rp-titlebox"><h2>' + ui.esc(T.title) + '</h2><p>' + ui.esc(T.text) + '</p>' +
      '<p class="rp-sub">' + S.party.map(function (h) { return ui.name(h) + ' Lv ' + S.heroes[h].lv; }).join(' · ') + ' · ' + S.gold + ' gold</p>' +
      (!next && !cr.length && D.text.endText ? '<p class="rp-more" id="end-more">' + ui.esc(D.text.endText) + '</p>' : '') + '</div>' +   // the last chapter on this page so far
      (cr.length ? '<div class="rp-card rp-credits" id="end-credits" aria-label="Credits"><div class="rp-roll' + (ui.calm() ? ' still' : '') + '">' + cr.map(function (l, i) { return '<p' + (i ? '' : ' class="big"') + '>' + ui.esc(l) + '</p>'; }).join('') + '</div></div>' : '') +
      '<div class="rp-row"><button class="rp-btn" id="end-map" type="button">Keep playing</button>' +
      (next ? '<button class="rp-btn go" id="end-next" type="button">Chapter ' + (D.maps[next].chapter || S.ch + 1) + '</button>' : '<button class="rp-btn go" id="end-new" type="button">Start again</button>') + '</div>';
    ui.$('end-map').onclick = function () { S.screen = 'route'; ui.S.dg = null; ui.save(); ui.show('route'); };
    if (ui.$('end-next')) ui.$('end-next').onclick = ui.nextChapter;
    if (ui.$('end-new')) ui.$('end-new').onclick = function () { if (root.confirm('Start chapter 1 again from the beginning?')) ui.newGame(); };
  } };
})(typeof window !== 'undefined' ? window : globalThis);
