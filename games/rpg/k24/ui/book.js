// Pip Knights24 screens: the Book (RPG-RULES.md 1 and 2). A fixed Book button sits in the top bar of every board,
// dungeon and town (K24UI.bookBtn). The Book has four tabs: Quest (chapter, seats, bonds), Seats (the Round Oak list
// and the Seat Board), Duels (the Duel Book: each tell line and the move it means) and Bag (every item with what it
// does; tap i for the full text). K24UI.itemInfo(D, id) -> { short, long } is the one item text, used in battle too.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var h = function () { return K24UI.h.apply(null, arguments); }, btn = function () { return K24UI.btn.apply(null, arguments); };
  function RPG() { return root.RPG || (typeof module !== 'undefined' && module.exports ? require('../k24.js') : null); }

  // ---- item text (pure) ----
  function kindOf(D, id) { return (D.items || {})[id] ? 'items' : (D.armor || {})[id] ? 'armor' : (D.accs || {})[id] ? 'accs' : (D.mats || {})[id] ? 'mats' : (D.runes || {})[id] ? 'runes' : 'items'; }
  function who(t) { return t === 'party' ? 'whole party' : t === 'none' ? '' : 'one ally'; }
  function cureWords(c) { return c === 'all' ? 'every bad status' : [].concat(c).join(' and '); }
  function mods(m) { return Object.keys(m || {}).map(function (k) { return k.toUpperCase() + ' ' + (m[k] >= 0 ? '+' : '') + m[k]; }).join(', '); }
  K24UI.itemKind = kindOf;
  K24UI.itemInfo = function (D, id) {
    var k = kindOf(D, id), e = (D[k] || {})[id] || {}, name = e.name || (K24UI.name ? K24UI.name('items', id) : id), sh = '', lg = '';
    if (k === 'items') {
      var w = who(e.target);
      if (e.heal) sh = (e.heal === 'full' ? 'Heal to full HP' : 'Heal ' + e.heal + ' HP') + (w ? ', ' + w : '');
      else if (e.cure) sh = 'Cure ' + cureWords(e.cure) + (w ? ', ' + w : '');
      else if (e.raise) sh = 'Wake a fallen ally at ' + Math.round(e.raise * 100) + '% HP';
      else if (e.run) sh = 'Escape a fight (not a boss)';
      else if (e.key) sh = 'Story item';
      if (e.buff) sh += (sh ? '; ' : '') + mods(e.buff).replace(/FIGHTS \+\d+,? ?/, '') + ' next fight';
      lg = name + ': ' + (sh || 'An item') + '.' + (e.key ? ' Keep it: the story needs it.' : e.battle ? ' Use it in battle (Items) or on the road.' : ' Use it on the road, not in battle.') +
        (e.price ? ' Shop price ' + e.price + ' g.' : '');
    } else if (k === 'armor') {
      sh = (e.slot ? e.slot[0].toUpperCase() + e.slot.slice(1) : 'Gear') + ', DEF +' + (e.def || 0) + (e.mods ? ', ' + mods(e.mods) : '');
      lg = name + ': ' + sh + '. Put it on in Party and rows.' + (e.price ? ' Shop price ' + e.price + ' g.' : '');
    } else if (k === 'accs') {
      sh = 'Accessory' + (e.mods ? ', ' + mods(e.mods) : '') + (e.pct ? ', ' + e.pct + '%' : '') + (e.text ? ': ' + e.text : '');
      lg = name + ': ' + sh + '. Put it on in Party and rows.' + (e.price ? ' Shop price ' + e.price + ' g.' : '');
    } else if (k === 'mats') {
      sh = 'Smithy material'; lg = name + ': the castle Smithy uses it to grow weapons.' + (e.price ? ' Sells for about ' + e.price + ' g.' : '');
    } else {
      sh = e.kind === 'attach' ? (e.text || 'Attach rune') : 'Spell rune' + (e.levels && e.levels[0] ? ': ' + e.levels[0].name : '');
      lg = name + ': ' + sh + '. Set it in the Rune Hall.';
    }
    return { name: name, kind: k, short: sh, long: lg };
  };
  K24UI.itemSheet = function (D, id) { var I = K24UI.itemInfo(D, id); K24UI.sheet(I.name, [h('p', { class: 'k24-iteminfo', text: I.long })]); K24UI.say(I.long); };

  // ---- the Book button (rule 1): one tap from a board, a dungeon or a town ----
  K24UI.bookBtn = function (back) {
    return btn('Book', function () { K24UI.go('book', { back: back }); }, 'k24-bookbtn', { 'aria-label': 'Open the Book: quest, seats, duels, bag', 'data-book': '1' });
  };
  // a top bar with the Book button beside the gold (towns, dungeons)
  K24UI.topBook = function (host, title, backFn, back) {
    var st = K24UI.st, right = h('span', { class: 'k24-topr' + (K24UI.orderBtn ? ' k24-topr-o' : '') }, [K24UI.orderBtn ? K24UI.orderBtn(back) : null, K24UI.bookBtn(back), st ? h('span', { class: 'k24-gold', text: st.gold + ' g', 'aria-label': st.gold + ' gold' }) : null]);
    return K24UI.top(host, title, backFn, right);
  };

  // ---- book rows (pure) ----
  K24UI.bookBag = function (D, st) {
    var bag = st.bag || {}, order = { items: 0, armor: 1, accs: 2, runes: 3, mats: 4 };
    return Object.keys(bag).filter(function (id) { return bag[id] > 0; }).map(function (id) { var I = K24UI.itemInfo(D, id); return { id: id, n: bag[id], name: I.name, kind: I.kind, short: I.short, long: I.long }; })
      .sort(function (a, b) { return order[a.kind] - order[b.kind] || (a.name < b.name ? -1 : 1); });
  };
  K24UI.bookDuels = function (D, st) {
    var bk = st.duelBook || {};
    return Object.keys(D.duels || {}).filter(function (id) { return bk[id] && Object.keys(bk[id]).some(function (k) { return k !== 'tic'; }); }).map(function (id) {
      var Q = D.duels[id], lines = Object.keys(bk[id]).filter(function (k) { return k !== 'tic'; }).map(function (k) { return { tell: k.indexOf('pose:') === 0 ? k.slice(5) : '"' + k + '"', move: bk[id][k] }; });
      return { id: id, foe: K24UI.who ? K24UI.who(Q.who) : Q.who, lines: lines, tic: !!bk[id].tic, won: !!(st.flags || {})['duel_' + id] };
    });
  };

  var MOVE = { cut: 'Cut', guard: 'Guard', lunge: 'Lunge' };
  K24UI.screens.book = {
    open: function (host, a) {
      var D = K24UI.D(), st = K24UI.st, P = RPG(), tab = a.tab || 'quest', back = a.back || { screen: 'board', args: {} };
      var goBack = function () { if (typeof back === 'string') K24UI.go(back, {}); else K24UI.go(back.screen, back.args || {}); };
      host.classList.add('k24-room', 'k24-book');
      K24UI.top(host, 'Book', goBack);
      var tabs = h('div', { class: 'k24-tabs', role: 'tablist', 'aria-label': 'Book' });
      [['quest', 'Quest'], ['seats', 'Seats'], ['duels', 'Duels'], ['bag', 'Bag']].forEach(function (t) {
        tabs.appendChild(h('button', { type: 'button', role: 'tab', class: 'k24-tab', 'aria-selected': t[0] === tab ? 'true' : 'false', text: t[1], 'data-tab': t[0],
          on: { click: function () { K24UI.go('book', { back: back, tab: t[0] }); } } }));
      });
      host.appendChild(tabs);
      var body = h('div', { class: 'k24-col k24-bookbody' });
      host.appendChild(body);
      if (tab === 'quest') {
        var seats = P.k24SeatCount(st), bonds = P.k24BondsLit ? P.k24BondsLit(D, st).length : 0;
        body.appendChild(K24UI.card(K24UI.chapterNo(st.ch), K24UI.chapterTitle(D, st.ch)));
        body.appendChild(K24UI.card('Seats round the Oak', seats + ' of 24 filled.'));
        body.appendChild(K24UI.card('Bonds lit', bonds + (bonds === 1 ? ' bond' : ' bonds') + '. Lit bonds open Unite moves.'));
        body.appendChild(K24UI.card('Road rules', 'A camp heals once, then needs 3 won fights or a new chapter. A fought stop has a 30% chance of foes when you pass.'));
      } else if (tab === 'seats') {
        var rows = K24UI.seatRows(D, st), can = rows.filter(function (r) { return !r.lit && r.join; });
        body.appendChild(btn('Open the Seat Board', function () { K24UI.go('seatboard', { back: { screen: 'book', args: { back: back, tab: 'seats' } } }); }, 'primary'));
        if (can.length) body.appendChild(h('p', { class: 'k24-note', text: 'Can join now: ' + can.map(function (r) { return K24UI.who(r.seat); }).join(', ') + '.' }));
        body.appendChild(h('ul', { class: 'k24-booklist' }, rows.map(function (r) {
          return h('li', { class: r.lit ? 'lit' : '' }, [h('b', { text: r.no + '. ' + (r.lit ? r.name : 'Empty seat') }), h('span', { text: r.lit ? r.role : (r.join ? 'Can join now' : (r.hint || '')) })]);
        })));
      } else if (tab === 'duels') {
        var du = K24UI.bookDuels(D, st);
        if (!du.length) body.appendChild(h('p', { class: 'k24-note', text: 'No lines yet. In a duel, watch a tell, then see what the foe does. The Book writes it down.' }));
        du.forEach(function (d) {
          body.appendChild(h('section', { class: 'k24-card k24-bookduel' }, [h('h3', { text: d.foe + (d.won ? ' (won)' : '') }),
            h('ul', {}, d.lines.map(function (L) { return h('li', { text: L.tell + ' \u2192 ' + (MOVE[L.move] || L.move) }); })),
            d.tic ? h('p', { class: 'k24-note', text: 'Tic seen: when it shows, the line lies.' }) : null]));
        });
      } else {
        var bag = K24UI.bookBag(D, st);
        if (!bag.length) body.appendChild(h('p', { class: 'k24-note', text: 'The bag is empty.' }));
        bag.forEach(function (r) {
          body.appendChild(h('div', { class: 'k24-card k24-bagrow' }, [h('div', { class: 'k24-card-t' }, [h('b', { text: r.name + ' \u00d7 ' + r.n }), h('span', { text: r.short })]),
            btn('i', function () { K24UI.itemSheet(D, r.id); }, 'k24-info', { 'aria-label': 'About ' + r.name })]));
        });
      }
    },
    close: function () {}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
