// Pip Knights24 screens (K6): the small castle room screens (K24UI.screens.rooms { room }). OWNER: K6-B castle.
// Market = shop, Inn = rest + save, Library = lore and seat hints, War Room = squads (+ army prep), Kitchen = meals,
// Farm = herbs and materials, Store Room = bag + materials + chest, Round Oak = the Seat Board. Words short and plain.
// Pure helpers: K24UI.squads(D, st), K24UI.storeLists(D, st), K24UI.libraryLines(D, st).
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var h = function () { return K24UI.h.apply(null, arguments); }, btn = function () { return K24UI.btn.apply(null, arguments); };
  function RPG() { return root.RPG || (typeof module !== 'undefined' && module.exports ? require('../k24.js') : null); }

  // Squad of each seat: D.seats[s].squad when K3 has it, else a preview pick by role. shortcut: preview squads.
  var SQUAD = { hedda: 'Rune', wyn: 'Bow', saffi: 'Rune', iolo: 'Bow', anselm: 'Rune', sorrel: 'Rune', ottilie: 'Bow',
    ewan: 'Shield', dunstan: 'Shield', horne: 'Shield', tam: 'Shield', ned: 'Horse', linnet: 'Horse', rook: 'Scout', nell: 'Scout', kit: 'Scout' };
  K24UI.squads = function (D, st) {
    var g = {};
    Object.keys(st.seats || {}).forEach(function (s) {
      var k = (D.seats && D.seats[s] && D.seats[s].squad) || SQUAD[s] || 'Camp';
      (g[k] = g[k] || []).push(s);
    });
    return Object.keys(g).sort().map(function (k) { return { squad: k, seats: g[k] }; });
  };
  // Store Room lists from the bag (K1 shape: st.bag = { id: count } for items, armor, accs, mats and loose runes).
  K24UI.storeLists = function (D, st) {
    var out = { items: [], gear: [], mats: [], runes: [], chest: [] };
    Object.keys(st.bag || {}).forEach(function (id) {
      var n = st.bag[id]; if (!(n > 0)) return;
      var k = D.mats && D.mats[id] ? 'mats' : D.runes && D.runes[id] ? 'runes' : (D.armor && D.armor[id]) || (D.accs && D.accs[id]) ? 'gear' : 'items';
      out[k].push({ id: id, n: n, name: K24UI.thing(k === 'gear' ? (D.armor[id] ? 'armor' : 'accs') : k, id) });
    });
    Object.keys(st.chest || {}).forEach(function (id) { if (st.chest[id] > 0) out.chest.push({ id: id, n: st.chest[id], name: K24UI.name('items', id) }); });
    return out;
  };
  // Library: a hint for every dark seat (vague layer), then the chapters read so far.
  K24UI.libraryLines = function (D, st) {
    var R = RPG(), ids = R.k24Ids.seats, hints = [];
    ids.forEach(function (s) {
      if (st.seats[s]) return;
      hints.push({ seat: s, no: (D.seats[s] && D.seats[s].no) || ids.indexOf(s) + 1, text: K24UI.seatHint(D, st, s).text });
    });
    var done = R.k24Ids.chapters.filter(function (c) { var C = D.chapters[c]; return C && C.end && st.flags[C.end]; });
    return { hints: hints, read: done };
  };
  // Vague hints from the castle mock, while K3's seats table has none. shortcut: preview words.
  var HINT = { hedda: 'She digs for old stones.', ewan: 'A squire\'s grandson waits.', tansy: 'Feed the camp: 3 fish.', rook: 'Someone wants your seed.',
    ottilie: 'Bring her 5 Blue Ore.', wat: 'He went home to rebuild.', wyn: 'Something big walks in the fog.', clem: 'A bell with no tongue.',
    marta: 'A ledger lost by the mill.', dunstan: 'A proud man at the crossroads.', bee: 'Hives near the wolves.', kit: 'Free Millwhistle, then look home.',
    mags: 'The docks are in chains.', iolo: 'A harp at a harvest feast.', rosamund: 'Light 12 seats first.', ned: 'Three horses ran away.',
    sorrel: 'Cure moss by the fen edge.', nell: 'Deep in the Bind Mines.', anselm: 'He stays with the sick.', horne: 'Spare a foe who yields.',
    wilda: 'An inn on the Copper Steps.', tam: 'A lost flock on the Downs.', saffi: 'A blank page on the Gull Rocks.', linnet: 'Not yet. She is not ready.' };
  K24UI.previewHint = function (s) { return HINT[s] || 'Someone waits out there.'; };

  // Kitchen meals: preview text only (no meal rule in the engine yet). shortcut: lands with a K1/K5 meal table.
  var MEALS = [['Fen stew', 'Party +10% HP for the next fight.', 30], ['Honey bread', 'Heals a little each round, next fight.', 40],
    ['Eel pie', 'Front row +2 DEF, next fight.', 60]];
  // Farm plots: preview words for 15.12 (herbs grow over real play time).
  var PLOTS = [['Herb bed', 'herb'], ['Fen wood stand', 'fenwood'], ['Iron scrap pile', 'iron']];

  function section(host, title, kids) { host.appendChild(h('h2', { class: 'k24-h2', text: title })); (kids || []).forEach(function (k) { host.appendChild(k); }); }
  function roomFace(room) { var by = K24UI.roomBy(K24UI.D(), room); return by && by !== '?' ? by : 'aled'; }
  function intro(host, room, line) {
    host.appendChild(h('div', { class: 'k24-room-intro' }, [h('span', { class: 'k24-chipface', html: K24UI.face(roomFace(room), 48) }),
      h('p', {}, [h('b', { text: K24UI.who(roomFace(room)) + ': ' }), '"' + line + '"'])]));
  }

  var VIEW = {
    market: function (host) {
      intro(host, 'market', 'Fair prices. Mostly.');
      K24UI.shopView(host, 'market', ['items', 'armor', 'accs', 'mats']);
    },
    inn: function (host) {
      var D = K24UI.D(), st = K24UI.st;
      var cost = K24UI.innCost(D, st);
      intro(host, 'inn', 'A warm bed and a hot bowl. ' + cost + ' g a night.');
      host.appendChild(K24UI.card('Rest', 'Everyone back to full HP. ' + cost + ' g.', btn('Rest', function () {
        if (st.gold < cost) { K24UI.toast('Not enough gold.'); K24UI.say('Not enough gold.'); return; }
        st.gold -= cost; K24UI.restAll(D, st); K24UI.save(); K24UI.toast('Rested. Full HP.'); K24UI.say('Rested. Everyone is at full HP.');
        K24UI.go('rooms', { room: 'inn' });   // KI fix round 1: the Party HP list shows the new HP
      }, 'primary')));
      host.appendChild(K24UI.card('Save', K24UI.slot < 0 ? 'Preview save: pick a slot to keep it.' : 'Slot ' + (K24UI.slot + 1) + '.', btn('Save', function () { K24UI.go('saves', { mode: 'save' }); })));
      var hp = h('div', { class: 'k24-col' });
      Object.keys(st.heroes).slice(0, 8).forEach(function (id) {
        var m = K24UI.heroStats(D, st, id).hp;
        hp.appendChild(h('div', { class: 'k24-hprow' }, [h('span', { class: 'k24-chipface', html: K24UI.face(id, 28) }), h('span', { text: K24UI.who(id) }), h('b', { text: st.heroes[id].hp + '/' + m + ' HP' })]));
      });
      section(host, 'Party HP', [hp]);
    },
    library: function (host) {
      var D = K24UI.D(), st = K24UI.st, L = K24UI.libraryLines(D, st);
      intro(host, 'library', 'Every empty seat leaves a trail. I write them down.');
      var hl = h('div', { class: 'k24-col' });
      if (!L.hints.length) hl.appendChild(h('p', { class: 'k24-note', text: 'All 24 seats are lit.' }));
      L.hints.forEach(function (x) { hl.appendChild(K24UI.card('Seat ' + x.no, x.text, null, 'dim')); });
      section(host, 'Seat hints', [hl]);
      var rl = h('div', { class: 'k24-col' });
      if (!L.read.length) rl.appendChild(h('p', { class: 'k24-note', text: 'No chapter done yet.' }));
      L.read.forEach(function (c) { rl.appendChild(K24UI.card(K24UI.chapterNo(c), K24UI.chapterTitle(D, c))); });
      section(host, 'The Book', [rl]);
    },
    warroom: function (host) {
      var D = K24UI.D(), st = K24UI.st;
      intro(host, 'warroom', 'A squad is 1 to 3 knights. Mix them well.');
      var col = h('div', { class: 'k24-col' });
      K24UI.squads(D, st).forEach(function (q) {
        col.appendChild(h('div', { class: 'k24-card k24-squad' }, [h('div', { class: 'k24-card-t' }, [h('b', { text: q.squad + ' squad' }),
          h('span', { text: q.seats.map(K24UI.who).join(', ') })]), h('span', { class: 'k24-faces', html: q.seats.slice(0, 3).map(function (s) { return K24UI.face(s, 30); }).join('') })]));
      });
      section(host, 'Squads', [col]);
      if (K24UI.has('armyPrep')) host.appendChild(btn('Army prep', function () { K24UI.go('armyPrep', { back: { screen: 'rooms', args: { room: 'warroom' } } }); }, 'primary k24-wide'));
      else host.appendChild(h('p', { class: 'k24-note', text: 'Army prep opens when the army part lands.' }));
    },
    kitchen: function (host) {
      intro(host, 'kitchen', 'Nobody fights well on an empty belly.');
      MEALS.forEach(function (m) { host.appendChild(K24UI.card(m[0] + ' · ' + m[2] + ' g', m[1], btn('Soon', function () { K24UI.toast('Meals come in a later build.'); }, '', { 'aria-disabled': 'true' }))); });
      host.appendChild(h('p', { class: 'k24-note', text: 'Preview: meals are not cooked yet.' }));
    },
    farm: function (host) {
      var D = K24UI.D(), st = K24UI.st;
      intro(host, 'farm', 'Plant it, play a while, come back. It grows.');
      PLOTS.forEach(function (p) { host.appendChild(K24UI.card(p[0], 'Grows ' + K24UI.thing(D.mats && D.mats[p[1]] ? 'mats' : 'items', p[1]) + ' over real play time.', null)); });
      var ml = h('div', { class: 'k24-col' }), mats = Object.keys(D.mats || {});
      mats.forEach(function (m) { ml.appendChild(h('div', { class: 'k24-hprow' }, [h('span', { text: K24UI.thing('mats', m) }), h('b', { text: 'x' + (st.bag[m] || 0) })])); });
      section(host, 'Materials', [ml]);
      host.appendChild(h('p', { class: 'k24-note', text: 'Preview: plots do not grow yet.' }));
    },
    storeroom: function (host) {
      var D = K24UI.D(), st = K24UI.st, L = K24UI.storeLists(D, st);
      intro(host, 'storeroom', 'Everything has a shelf. Mostly.');
      [['Bag', L.items], ['Gear', L.gear], ['Runes', L.runes], ['Materials', L.mats], ['Chest', L.chest]].forEach(function (g) {
        var box = h('div', { class: 'k24-chips' });
        if (!g[1].length) box.appendChild(h('span', { class: 'k24-note', text: 'Empty' }));
        g[1].forEach(function (x) { box.appendChild(h('span', { class: 'k24-chip', text: x.name + ' x' + x.n })); });
        section(host, g[0], [box]);
      });
    },
    roundoak: function (host) { host.appendChild(btn('Open the Seat Board', function () { K24UI.go('seatboard', { back: 'castle' }); }, 'primary k24-wide', { 'data-focus': '1' })); }
  };
  K24UI.ROOM_VIEWS = Object.keys(VIEW);

  K24UI.screens.rooms = {
    open: function (host, a) {
      var room = a.room && VIEW[a.room] ? a.room : 'market';
      host.classList.add('k24-room', 'k24-room-' + room);
      K24UI.top(host, K24UI.roomWord ? K24UI.roomWord(room) : K24UI.name('rooms', room), function () { K24UI.go('castle', {}); });
      host.appendChild(h('div', { class: 'k24-bunting' }));
      VIEW[room](host, a);
    },
    close: function () {}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
