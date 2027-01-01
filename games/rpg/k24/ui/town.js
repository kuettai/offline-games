// Pip Knights24 screens (K6): towns (K24UI.screens.town { place }): talk, shop, inn. OWNER: K6-B castle.
// Also the shared bits the castle rooms reuse: K24UI.why (a 'why' word for the player), K24UI.shopRows / K24UI.buy
// (pure, node-testable), K24UI.shopView (DOM list), K24UI.talkBox (face + name + line, tap / Enter goes on), K24UI.restAll.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var h = function () { return K24UI.h.apply(null, arguments); }, btn = function () { return K24UI.btn.apply(null, arguments); };

  // 'why' words from the engine: 'stub' means K1-K5 have not landed that rule yet.
  K24UI.why = function (w) {
    if (!w) return 'Not now.';
    if (w === 'stub') return 'Not ready in this preview yet.';
    return String(w);
  };

  // ---- shop (pure) ----
  var KIND_WORD = { items: 'Item', armor: 'Armor', accs: 'Accessory', runes: 'Rune' };
  function itemLine(kind, e) {
    if (kind === 'items') return e.heal ? 'Heals ' + e.heal + ' HP' : e.cure ? 'Cures ' + e.cure : e.raise ? 'Wakes a fallen hero' : 'Item';
    if (kind === 'armor') return (e.slot ? e.slot[0].toUpperCase() + e.slot.slice(1) : 'Gear') + ' · DEF +' + (e.def || 0);
    if (kind === 'mats') return 'Material for the Smithy';
    if (kind === 'runes') return e.kind === 'attach' ? (e.text || 'Attach rune') + ' · ' + (e.on === 'weapon' ? 'weapon slot' : 'head or hand') : 'Spell rune · ' + (e.levels && e.levels[0] ? e.levels[0].name + ' first' : '');
    if (kind === 'accs') return 'Accessory' + (e.mods ? ' · ' + Object.keys(e.mods).map(function (k) { return k.toUpperCase() + ' +' + e.mods[k]; }).join(', ') : '') + (e.pct ? ' · ' + e.pct + '%' : '');
    return KIND_WORD[kind] || '';
  }
  // thing(kind, id): the shown name of an item / armor / accessory / material / rune (data .name first).
  K24UI.thing = function (kind, id) { var D = K24UI.D && K24UI.D(), e = D && D[kind] && D[kind][id]; return (e && e.name) || K24UI.name('items', id); };
  // shopStock(D, st, shopId) -> { items: [ids], armor, accs, runes, mats }: K5's D.shops list plus 'later' stock whose
  // flag is set. No shop entry: everything priced in the asked tables (a preview fallback).
  K24UI.shopStock = function (D, st, shopId, kinds) {
    var S = D.shops && D.shops[shopId], out = {};
    kinds = kinds || ['items', 'armor', 'accs', 'runes', 'mats'];
    kinds.forEach(function (k) {
      if (!S) { out[k] = Object.keys(D[k] || {}).filter(function (id) { return (D[k][id].price || 0) > 0 && !(k === 'runes' && D[k][id].fixed); }); return; }
      var l = (S.sells && S.sells[k] || []).slice();
      (S.later || []).forEach(function (x) { if (st.flags && st.flags[x.flag] && x.add && x.add[k]) x.add[k].forEach(function (id) { if (l.indexOf(id) < 0) l.push(id); }); });
      out[k] = l.filter(function (id) { return D[k] && D[k][id]; });
    });
    return out;
  };
  // shopRows(D, st, shopId, kinds) -> [{ kind, id, name, price, line }], grouped by kind, cheapest first in each.
  K24UI.shopRows = function (D, st, shopId, kinds) {
    var stock = K24UI.shopStock(D, st, shopId, kinds), out = [];
    Object.keys(stock).forEach(function (k) {
      // rule 2: items explain themselves, the same short line the Book and battle show (K24UI.itemInfo, ui/book.js)
      stock[k].map(function (id) { var e = D[k][id], I = K24UI.itemInfo && K24UI.itemInfo(D, id);
        return { kind: k, id: id, name: e.name || K24UI.name('items', id), price: e.price || 0, line: (I && I.short) || itemLine(k, e) }; })
        .sort(function (a, b) { return a.price - b.price; }).forEach(function (r) { out.push(r); });
    });
    return out;
  };
  // buy(D, st, kind, id) -> { ok, why }. Pays the listed price and puts one in st.bag.
  // shortcut: no engine call for shops in CONTRACT sec 5. Bag shape is K1's (st.bag = { id: count } for items, armor,
  // accessories, materials and loose runes; RPG.k24BagAdd); gear is put on in Party (k24Equip). Use an RPG.k24Buy if one lands.
  K24UI.buy = function (D, st, kind, id) {
    var e = (D[kind] || {})[id];
    if (!e) return { ok: false, why: 'Not sold here.' };
    if (st.gold < e.price) return { ok: false, why: 'Not enough gold.' };
    st.gold -= e.price;
    var R = root.RPG || (typeof module !== 'undefined' && module.exports ? require('../k24.js') : null);
    if (R && R.k24BagAdd) R.k24BagAdd(st, id, 1); else st.bag[id] = (st.bag[id] || 0) + 1;
    return { ok: true, why: '' };
  };
  // restAll(D, st): every hero back to full HP (K24UI.heroStats). Returns how many were healed.
  // The price of an inn night (tune.innGold x the party's average level, at least tune.innMin).
  K24UI.innCost = function (D, st) {
    var T = (root.RPG || require('../k24.js')).k24Tune, L = (st.party || []).map(function (h) { return (st.heroes[h] || {}).lv || 1; });
    var avg = L.reduce(function (s, x) { return s + x; }, 0) / (L.length || 1);
    return Math.max(T.innMin, Math.round(T.innGold * avg));
  };
  K24UI.restAll = function (D, st) {
    var n = 0;
    if (K24UI.flow) K24UI.flow.rested(st);
    Object.keys(st.heroes).forEach(function (id) { var m = K24UI.heroStats(D, st, id).hp; if (st.heroes[id].hp < m || st.heroes[id].down) n++; st.heroes[id].hp = m; st.heroes[id].down = false; });
    return n;
  };

  // ---- talk (pure) ----
  // Preview people per place, used only while K3's D.talk has no line for the place.
  // shortcut: preview lines; K3's story/chN.js scenes replace them.
  var TALK = {
    lowferry: [['ferryfolk', 'The river rose again. Mind the reeds, they bite now.'], ['pedlar', 'Herbs! Caps! Boots! Fair prices, mostly.'],
      ['hedda', 'That seed hums when you are near it. Did you know?']],
    fenedge: [['ferryfolk', 'Eels in the low zone. Bring a net, or a cook.'], ['tansy', 'Three fish and I can feed the camp.']],
    mistfen: [['nightwatch', 'Something walks in the fog after dark.'], ['wyn', 'Quiet. It is listening.']],
    ringmoot: [['oldsquire', 'The old table seated twenty-four. Fill it again.']],
    coppersteps: [['pedlar', 'Blue ore, best price on the Steps!'], ['deserters', 'We left the Clasp. Do not tell.']]
  };
  // talkLines(D, st, place) -> [{ who, text }]: K3's D.talk entries on this place's boards that are shown now
  // (when / gone flags; a hero speaker only once that hero is lit), else a 'talk_<place>' scene, else the preview lines.
  K24UI.talkLines = function (D, st, place) {
    var F = (st && st.flags) || {}, out = [];
    var boards = Object.keys(D.boards || {}).filter(function (b) { return b === 'b_' + place || (D.boards[b] && D.boards[b].place === place); });
    if (!boards.length) boards = ['b_' + place];
    Object.keys(D.talk || {}).forEach(function (k) {
      var T = D.talk[k];
      if (boards.indexOf(T.board) < 0 || (T.when && !F[T.when]) || (T.gone && F[T.gone])) return;
      if (T.who && D.seats && D.seats[T.who] && !(st && st.seats && st.seats[T.who])) return;
      (T.lines || []).forEach(function (l) { out.push({ who: l[0] || T.who, text: l[1] }); });
    });
    if (out.length) return out;
    var S = D.scenes && D.scenes['talk_' + place];
    if (S && S.lines) { var l = S.lines.map(function (x) { return { who: x.who, text: x.text }; }); if (l.length) return l; }
    var P = TALK[place] || [['ferryfolk', 'Safe roads to you, knight.']];
    return P.map(function (x) { return { who: x[0], text: x[1] }; });
  };

  // ---- DOM helpers ----
  var KIND_HEAD = { items: 'Items', armor: 'Armor', accs: 'Accessories', runes: 'Runes', mats: 'Materials' };
  K24UI.shopView = function (host, shopId, kinds, onBuy) {
    var D = K24UI.D(), st = K24UI.st, list = h('div', { class: 'k24-shop' }), lastKind = '';
    var gold = h('p', { class: 'k24-note k24-shop-gold', text: 'You have ' + st.gold + ' g' });
    var rows = K24UI.shopRows(D, st, shopId, kinds);
    if (!rows.length) list.appendChild(h('p', { class: 'k24-note', text: 'Nothing for sale yet.' }));
    rows.forEach(function (r) {
      if (r.kind !== lastKind) { lastKind = r.kind; list.appendChild(h('h3', { class: 'k24-h3', text: KIND_HEAD[r.kind] || r.kind })); }
      var have = st.bag[r.id] || 0;
      var b = btn('Buy ' + r.price + ' g', function () {
        var res = K24UI.buy(D, st, r.kind, r.id);
        if (!res.ok) { K24UI.toast(res.why); K24UI.say(res.why); return; }
        K24UI.save(); K24UI.toast('Bought ' + r.name); K24UI.say('Bought ' + r.name + '. ' + st.gold + ' gold left.');
        if (onBuy) onBuy(); else { var hg = host.querySelector('.k24-gold'); if (hg) hg.textContent = st.gold + ' g'; gold.textContent = 'You have ' + st.gold + ' g'; cnt.textContent = 'Have ' + (st.bag[r.id] || 0); }
      }, st.gold < r.price ? 'k24-poor' : '', { 'aria-label': 'Buy ' + r.name + ' for ' + r.price + ' gold' });
      var cnt = h('span', { class: 'k24-have', text: 'Have ' + have });
      list.appendChild(h('div', { class: 'k24-card k24-shop-row' }, [
        h('div', { class: 'k24-card-t' }, [h('b', { text: r.name }), h('span', { text: r.line }), cnt]), b]));
    });
    host.appendChild(gold); host.appendChild(list);
  };
  // talkBox(host, lines, done): one line at a time; tap the box, or Enter / Space, to go on.
  K24UI.talkBox = function (host, lines, done) {
    var i = 0, box = h('button', { type: 'button', class: 'k24-talk', 'data-focus': '1' });
    function show() {
      var L = lines[i];
      box.innerHTML = '';
      box.appendChild(h('span', { class: 'k24-talk-face', html: K24UI.face(L.who, 56) }));
      box.appendChild(h('span', { class: 'k24-talk-t' }, [h('b', { class: 'k24-talk-n', text: K24UI.who(L.who) }), h('span', { class: 'k24-talk-l', text: L.text }),
        h('span', { class: 'k24-talk-go', text: i < lines.length - 1 ? 'Tap to go on \u25B8' : 'Tap to finish \u25B8' })]));
      box.setAttribute('aria-label', K24UI.who(L.who) + ': ' + L.text + (i < lines.length - 1 ? '. Press to go on.' : '. Press to finish.'));
      K24UI.say(K24UI.who(L.who) + ': ' + L.text);
    }
    box.addEventListener('click', function () { if (i < lines.length - 1) { i++; show(); } else if (done) done(); });
    show(); host.appendChild(box);
    return box;
  };
  function backToRoad() {
    var st = K24UI.st;
    if (K24UI.has('board') && st.at && st.at.board) K24UI.go('board', { board: st.at.board });
    else K24UI.go('castle', {});
  }

  // town screen (RPG-RULES.md rule 3): the place's look (ui/town-looks.js) sets the palette on the screen root and
  // picks the layout of the three doors (ui/town-layouts.js). The stop's own shop id (a.shop) wins when D.shops has it.
  var VARS = [];
  K24UI.screens.town = {
    open: function (host, a) {
      var D = K24UI.D(), st = K24UI.st, place = a.place || 'lowferry', tab = a.tab || 'talk', look = K24UI.townLook(place);
      var shopId = a.shop && D.shops && D.shops[a.shop] ? a.shop : place, keep = { place: place, shop: a.shop, back: a.back };
      var go = function (t) { return function () { K24UI.go('town', Object.assign({}, keep, { tab: t })); }; };
      host.classList.add('k24-town', 'k24-town-' + (look.palette ? place : 'plain'), 'tl-lay-' + look.layout);
      var V = K24UI.townVars(look); VARS = Object.keys(V).map(function (k) { host.style.setProperty(k, V[k]); return k; });
      this.host = host;
      var toRoad = a.back && a.back.screen === 'walk' ? function () { K24UI.go('walk', a.back.args); } : backToRoad;   // opened from a walk map: back to it
      K24UI.topBook(host, K24UI.name('places', place), toRoad, { screen: 'town', args: Object.assign({}, keep, { tab: tab }) });
      host.appendChild(look.scene ? h('div', { class: 'tl-scene', 'aria-hidden': 'true', html: look.scene }) : h('div', { class: 'k24-bunting' }));
      if (look.note) host.appendChild(h('p', { class: 'k24-note tl-note', text: look.note }));
      var body = h('div', { class: 'k24-tabbody tl-body', role: 'tabpanel' });
      host.appendChild(K24UI.townNav(look.layout, [['talk', 'Talk'], ['shop', 'Shop'], ['inn', 'Inn']].map(function (t) {
        return { id: t[0], name: t[1], door: look.doors[t[0]], sel: t[0] === tab, go: go(t[0]) };
      })));
      host.appendChild(body);
      body.setAttribute('aria-label', look.doors[tab] || tab);
      if (tab === 'talk') {
        var lines = K24UI.talkLines(D, st, place), who = h('div', { class: 'k24-col' });
        K24UI.talkBox(body, lines, function () { K24UI.toast('Talk done'); go('talk')(); });
        body.appendChild(h('h2', { class: 'k24-h2', text: 'People here' }));
        var seen = {};
        lines.forEach(function (L) {
          if (seen[L.who]) return; seen[L.who] = 1;
          who.appendChild(h('div', { class: 'k24-card k24-person' }, [h('span', { class: 'k24-chipface', html: K24UI.face(L.who, 40) }),
            h('div', { class: 'k24-card-t' }, [h('b', { text: K24UI.who(L.who) }), h('span', { text: '"' + L.text + '"' })])]));
        });
        body.appendChild(who);
      } else if (tab === 'shop') {
        body.appendChild(h('p', { class: 'k24-note', text: 'Items, armor and accessories. Weapons grow only at the castle Smithy.' }));
        K24UI.shopView(body, shopId, ['items', 'armor', 'accs', 'runes', 'mats']);
      } else {
        var cost = K24UI.innCost(D, st);
        body.appendChild(K24UI.card('Rest the night', 'Everyone back to full HP. ' + cost + ' g.', btn('Rest', function () {
          if (st.gold < cost) { K24UI.toast('Not enough gold.'); K24UI.say('Not enough gold.'); return; }
          st.gold -= cost; K24UI.restAll(D, st); K24UI.save(); K24UI.toast('Rested. Full HP.'); go('inn')();
        }, 'primary')));
        body.appendChild(K24UI.card('Save', 'Write the game to a slot.', btn('Save', function () { K24UI.go('saves', { mode: 'save' }); })));
      }
      body.appendChild(btn(a.back && a.back.screen === 'walk' ? '\u2190 Back outside' : '\u2190 Back to the road', toRoad, 'k24-ghost k24-wide'));
    },
    // the palette vars live on the shared screen root: take them off again so the next screen has its own colours
    close: function () { var host = this.host; if (host) VARS.forEach(function (k) { host.style.removeProperty(k); }); VARS = []; this.host = null; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
