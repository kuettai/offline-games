// Pip Knights24 screens (K6): the Rune Hall (K24UI.screens.runehall { tab, hero }). Buy runes, then set them per hero in
// the 4 slots (head, right hand, left hand open by level; weapon slot for weapon runes; a fixed rune shows a lock).
// Follows roam/runes.html: slots on top, an "In battle" list (spell levels L1-L4 with names and uses), the bag below.
// OWNER: K6-B castle. Rules: RPG.k24RuneSlots, k24Attach, k24RuneUses, k24SpellOpen, k24Tune.slotOpen / spellOpen.
// Pure helpers: K24UI.runeSlotsView(D, st, hero), K24UI.spellLevels(D, st, hero, runeId), K24UI.runeBag(D, st).
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var h = function () { return K24UI.h.apply(null, arguments); }, btn = function () { return K24UI.btn.apply(null, arguments); };
  function RPG() { return root.RPG || (typeof module !== 'undefined' && module.exports ? require('../k24.js') : null); }
  var SLOT_WORD = { head: 'Head', rhand: 'Right hand', lhand: 'Left hand', weapon: 'Weapon' };
  var TARGET = { foe1: 'one foe', foeRow: 'a foe row', foeAll: 'every foe', ally1: 'one friend', allyRow: 'a friend row', allyAll: 'the whole party' };
  var EL_COL = { fire: '#c8502e', water: '#4b7fae', wind: '#3f9a7c', earth: '#9a7a4a', wood: '#5f8a3a', light: '#d8a43a', dark: '#5a4a6a' };

  function runeName(D, id) { var U = D.runes[id]; return (U && U.name) || K24UI.name('items', id); }
  // runeSlotsView(D, st, hero) -> [{ slot, word, open, rune, name, fixed, opensAt, kind }]
  K24UI.runeSlotsView = function (D, st, hero) {
    var R = RPG();
    return R.k24RuneSlots(D, st, hero).map(function (s) {
      var U = s.rune && D.runes[s.rune];
      return { slot: s.slot, word: SLOT_WORD[s.slot], open: s.open, rune: s.rune, name: s.rune ? runeName(D, s.rune) : '', fixed: s.fixed,
        opensAt: R.k24Tune.slotOpen[s.slot], kind: U ? U.kind : null };
    });
  };
  // spellLevels(D, st, hero, runeId) -> [{ n, name, does, open, opensAt, uses }] (all 4, open or not)
  K24UI.spellLevels = function (D, st, hero, runeId) {
    var R = RPG(), U = D.runes[runeId]; if (!U || U.kind !== 'spell') return [];
    var lv = (st.heroes[hero] || {}).lv || 1, uses = R.k24RuneUses(lv), seats = U.openBy === 'seats' || !!U.seatsAt;
    var gates = seats ? (U.seatsAt || U.open || [1, 8, 16, 24]) : R.k24Tune.spellOpen, have = seats ? R.k24SeatCount(st) : lv;
    return (U.levels || []).map(function (L, i) {
      var does = L.power ? L.power + ' ' + (U.el || '') + ' to ' + TARGET[L.target] : L.heal ? 'heals ' + L.heal + ' on ' + TARGET[L.target] : (L.status ? L.status + ' on ' + TARGET[L.target] : TARGET[L.target] || '');
      if (L.status && L.power) does += ', ' + L.status;
      return { n: i + 1, name: L.name, does: does.replace(/\s+/g, ' ').trim(), open: have >= gates[i], opensAt: (seats ? gates[i] + (gates[i] === 1 ? ' seat' : ' seats') : 'Lv ' + gates[i]),
        uses: uses[i] || 0 };
    });
  };
  // runeBag(D, st) -> [{ id, n, name, kind, on, text }] loose runes in the bag (K1: st.bag holds runes too).
  K24UI.runeBag = function (D, st) {
    return Object.keys(st.bag || {}).filter(function (id) { return D.runes[id] && st.bag[id] > 0; }).map(function (id) {
      var U = D.runes[id]; return { id: id, n: st.bag[id], name: runeName(D, id), kind: U.kind, on: U.on || null, text: U.text || '' };
    });
  };
  function fits(slot, r) { return slot === 'weapon' ? r.kind === 'attach' && r.on === 'weapon' : !(r.kind === 'attach' && r.on === 'weapon'); }
  function whyWord(w) {
    if (w === 'a fixed rune cannot be removed') return 'A fixed rune stays for good.';
    if (/^opens at Lv/.test(w)) return 'This slot ' + w + '.';
    if (/^only /.test(w)) return 'Only ' + K24UI.who(w.replace(/^only (\S+).*/, '$1')) + ' can hold it.';
    return K24UI.why(w).replace(/^./, function (x) { return x.toUpperCase(); });
  }
  function gem(D, id, size) {
    var U = D.runes[id] || {}, col = EL_COL[U.el] || (U.kind === 'attach' ? '#8a5a3b' : '#7a6656');
    return '<svg viewBox="0 0 40 40" width="' + size + '" height="' + size + '" aria-hidden="true"><path d="M20 3 L35 12 V28 L20 37 L5 28 V12Z" fill="' + col + '" stroke="#3b2617" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M20 11 L28 16 V25 L20 30 L12 25 V16Z" fill="#fffaf0" opacity=".85"/>' + (U.fixed ? '<path d="M15 24 h10 v7 h-10z M17 24 v-3 a3 3 0 0 1 6 0 v3" fill="#d8a43a" stroke="#3b2617" stroke-width="1.6"/>' : '') + '</svg>';
  }

  function slotSheet(D, st, hero, s) {
    var R = RPG(), kids = [], close;
    if (s.fixed) kids.push(h('p', { class: 'k24-note', text: s.name + ' is ' + K24UI.who(hero) + '\'s own rune. It stays for good.' }));
    else if (!s.open) kids.push(h('p', { class: 'k24-note', text: 'Opens at Lv ' + s.opensAt + '.' }));
    else {
      if (s.rune) kids.push(btn('Take off ' + s.name, function () { act(null); }, '', { 'data-focus': '1' }));
      var bag = K24UI.runeBag(D, st).filter(function (r) { return fits(s.slot, r); });
      if (!bag.length) kids.push(h('p', { class: 'k24-note', text: s.slot === 'weapon' ? 'No weapon runes in the bag. Buy one first.' : 'No spell or body runes in the bag. Buy one first.' }));
      bag.forEach(function (r) {
        kids.push(h('button', { type: 'button', class: 'k24-runepick', on: { click: function () { act(r.id); } } }, [h('span', { html: gem(D, r.id, 32) }),
          h('span', { class: 'k24-card-t' }, [h('b', { text: r.name + ' x' + r.n }), h('span', { text: r.kind === 'spell' ? 'Spell rune' : r.text })])]));
      });
    }
    function act(id) {
      var res = R.k24Attach(D, st, hero, s.slot, id);
      if (!res.ok) { var t = whyWord(res.why); K24UI.toast(t); K24UI.say(t); return; }
      K24UI.save(); close.close(); K24UI.toast(id ? runeName(D, id) + ' set' : 'Rune back in the bag'); K24UI.go('runehall', { tab: 'set', hero: hero });
    }
    close = K24UI.sheet(K24UI.who(hero) + ' · ' + s.word, kids);
  }

  function setView(host, D, st, hero) {
    var heroes = Object.keys(st.heroes).filter(function (id) { return RPG().k24Ids.fighters.indexOf(id) >= 0; });
    var picks = h('div', { class: 'k24-heropick', role: 'group', 'aria-label': 'Pick a hero' });
    heroes.forEach(function (id) {
      picks.appendChild(h('button', { type: 'button', class: 'k24-herochip', 'aria-pressed': id === hero ? 'true' : 'false', 'data-hero': id,
        on: { click: function () { K24UI.go('runehall', { tab: 'set', hero: id }); } } }, [h('span', { html: K24UI.face(id, 30) }), h('span', { text: K24UI.who(id) })]));
    });
    host.appendChild(picks);
    if (!hero) { host.appendChild(h('p', { class: 'k24-note', text: 'Pick a hero to set their runes.' })); return; }
    var lv = (st.heroes[hero] || {}).lv || 1, uses = RPG().k24RuneUses(lv);
    host.appendChild(h('div', { class: 'k24-runehead' }, [h('span', { html: K24UI.face(hero, 52) }), h('div', {}, [h('h2', { class: 'k24-h2', text: K24UI.who(hero) }),
      h('p', { class: 'k24-note', text: 'Lv ' + lv + ' · uses a battle: L1 ' + uses[0] + ' · L2 ' + uses[1] + ' · L3 ' + uses[2] + ' · L4 ' + uses[3] })])]));
    var slots = K24UI.runeSlotsView(D, st, hero), grid = h('div', { class: 'k24-slots' });
    slots.forEach(function (s) {
      var label = s.word + ': ' + (s.fixed ? s.name + ', fixed' : !s.open ? 'locked, opens at Lv ' + s.opensAt : s.rune ? s.name : 'empty');
      grid.appendChild(h('button', { type: 'button', class: 'k24-slot' + (s.fixed ? ' fixed' : '') + (!s.open ? ' locked' : '') + (s.rune ? '' : ' empty'), 'data-slot': s.slot, 'aria-label': label,
        on: { click: function () { slotSheet(D, st, hero, s); } } }, [h('span', { class: 'k24-slot-w', text: s.word }),
        h('span', { class: 'k24-slot-g', html: s.rune ? gem(D, s.rune, 38) : !s.open ? '<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#e3dccb" stroke="#3b2617" stroke-width="2"/><text x="20" y="25" text-anchor="middle" font-size="9.5" font-weight="700" fill="#3b2617">Lv ' + s.opensAt + '</text></svg>' : '<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="none" stroke="#9a8a78" stroke-width="2" stroke-dasharray="4 3"/><path d="M20 13 v14 M13 20 h14" stroke="#9a8a78" stroke-width="2.4"/></svg>' }),
        h('b', { class: 'k24-slot-n', text: s.fixed ? '\uD83D\uDD12 ' + s.name : !s.open ? 'Locked' : s.rune ? s.name : 'Empty' }),
        h('span', { class: 'k24-slot-k', text: s.fixed ? 'fixed' : !s.open ? 'opens Lv ' + s.opensAt : s.kind === 'attach' ? 'attached' : s.kind === 'spell' ? 'spell' : 'tap to set' })]));
    });
    host.appendChild(grid);
    var bat = h('div', { class: 'k24-inbattle' }, [h('h2', { class: 'k24-h2', text: 'In battle' })]);
    slots.forEach(function (s) {
      if (!s.rune) return;
      var U = D.runes[s.rune];
      if (U.kind === 'attach') { bat.appendChild(h('div', { class: 'k24-ib-row att' }, [h('b', { text: s.word + ' · ' + s.name }), h('span', { text: U.text || (U.pct + '%') })])); return; }
      var rows = K24UI.spellLevels(D, st, hero, s.rune).map(function (L) {
        return h('li', { class: L.open ? 'open' : 'shut' }, [h('b', { text: 'L' + L.n + ' ' + L.name }), ' ' + L.does + ' · ',
          h('span', { class: 'k24-uses', text: L.open ? (L.uses ? L.uses + ' use' + (L.uses > 1 ? 's' : '') + ' a battle' : 'no uses yet at this level') : 'opens at ' + L.opensAt })]);
      });
      bat.appendChild(h('div', { class: 'k24-ib-row' }, [h('b', { text: s.word + ' · ' + s.name }), h('ul', { class: 'k24-levels' }, rows)]));
    });
    if (bat.childNodes.length === 1) bat.appendChild(h('p', { class: 'k24-note', text: 'No runes set yet.' }));
    host.appendChild(bat);
    var bag = K24UI.runeBag(D, st), bl = h('div', { class: 'k24-chips' });
    if (!bag.length) bl.appendChild(h('span', { class: 'k24-note', text: 'No loose runes. Buy some in the Buy tab.' }));
    bag.forEach(function (r) { bl.appendChild(h('span', { class: 'k24-chip', text: r.name + ' x' + r.n })); });
    host.appendChild(h('h2', { class: 'k24-h2', text: 'Rune bag' })); host.appendChild(bl);
  }

  K24UI.screens.runehall = {
    open: function (host, a) {
      var D = K24UI.D(), st = K24UI.st, tab = a.tab === 'buy' ? 'buy' : 'set';
      host.classList.add('k24-room', 'k24-runehall');
      K24UI.top(host, 'Rune Hall', function () { K24UI.go('castle', {}); });
      host.appendChild(h('div', { class: 'k24-bunting' }));
      var tabs = h('div', { class: 'k24-tabs', role: 'tablist', 'aria-label': 'Rune Hall' });
      [['set', 'Set runes'], ['buy', 'Buy']].forEach(function (t) {
        tabs.appendChild(h('button', { type: 'button', role: 'tab', class: 'k24-tab', 'aria-selected': t[0] === tab ? 'true' : 'false', text: t[1],
          on: { click: function () { K24UI.go('runehall', { tab: t[0], hero: a.hero }); } } }));
      });
      host.appendChild(tabs);
      if (tab === 'buy') {
        host.appendChild(h('div', { class: 'k24-room-intro' }, [h('span', { class: 'k24-chipface', html: K24UI.face('hedda', 48) }),
          h('p', {}, [h('b', { text: 'Hedda: ' }), '"Spell runes do just what they say. Weapon runes print their odds."'])]));
        K24UI.shopView(host, 'runehall', ['runes']);
      } else setView(host, D, st, a.hero || null);
      host.appendChild(h('p', { class: 'k24-note', text: 'No hidden numbers. Moving runes here is free.' }));
    },
    close: function () {}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
