// Pip Knights24 town layouts (RPG-RULES.md rule 3): one renderer per layout in ui/town-looks.js. Each draws the town's
// three doors (Talk, Shop, Inn) as tabs (role="tab", aria-selected, a label naming the door) in its own shape:
//   crossing (a river with a ferry, huts on both banks), ring (doors round a moot), steps (terraces going up),
//   stilts (huts joined by planks), mill (doors on the sails), hive (comb cells), stalls (awnings in a row),
//   tents (a camp round a fire), track (carts on a mine rail), plain (the old tab row).
// K24UI.townNav(layout, tabs) -> a tablist element. tabs = [{ id, name, door, sel, go }].
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var h = function () { return K24UI.h.apply(null, arguments); };
  function deco(cls, html) { return h('span', { class: cls, 'aria-hidden': 'true', html: html || '' }); }
  // door(t, cls, before): one tab button: the service word big, the door's own name small under it
  function door(t, cls, before) {
    var kids = (before || []).concat([h('span', { class: 'tl-door-t' }, [h('b', { class: 'tl-door-n', text: t.name }),
      t.door && t.door !== t.name ? h('span', { class: 'tl-door-l', text: t.door }) : null])]);
    return h('button', { type: 'button', role: 'tab', class: 'tl-door ' + (cls || ''), 'data-tab': t.id, 'aria-selected': t.sel ? 'true' : 'false',
      'aria-label': t.name + (t.door && t.door !== t.name ? ': ' + t.door : ''), on: { click: t.go } }, kids);
  }
  function list(cls, kids) { return h('div', { class: 'tl-nav tl-' + cls, role: 'tablist', 'aria-label': 'Town' }, kids); }
  function by(tabs, id) { return tabs.filter(function (t) { return t.id === id; })[0]; }
  var BOAT = '<svg viewBox="0 0 80 28" width="80" height="28"><path class="tl-c" d="M4 14h72l-10 10H14z"/><path class="tl-i" stroke-width="2" d="M40 14V2M0 18h80"/><path class="tl-b" d="M40 3l14 9H40z"/></svg>';
  var FIRE = '<svg viewBox="0 0 40 40" width="40" height="40"><path class="tl-b" d="M6 36l28-6M6 30l28 6"/><path class="tl-fire" d="M20 4c8 10 10 16 6 24-2 4-10 4-12 0-4-8 0-12 6-24z"/><path class="tl-a" d="M20 16c4 6 4 10 2 12h-4c-2-2-2-6 2-12z"/></svg>';
  var HUB = '<svg viewBox="0 0 100 100"><path class="tl-c" d="M44 50l-8 48h28l-8-48z"/><g class="tl-sails"><path class="tl-sail" d="M50 50L12 12l10-4 32 36zM50 50L88 12l4 10-36 32zM50 50L88 88l-10 4-32-36zM50 50L12 88l-4-10 36-32z"/></g><circle class="tl-b" cx="50" cy="50" r="6"/></svg>';
  var STONE = '<svg viewBox="0 0 60 40" width="60" height="40"><ellipse class="tl-a" cx="30" cy="30" rx="26" ry="8"/><path class="tl-c" d="M18 30V10l12-6 12 6v20z"/></svg>';
  var CART = '<svg viewBox="0 0 48 32" width="48" height="32"><path class="tl-c" d="M4 6h40l-6 18H10z"/><path class="tl-a" d="M10 6l4-5h8l3 5zM26 6l3-4h7l4 4z"/><circle class="tl-b" cx="14" cy="27" r="4"/><circle class="tl-b" cx="34" cy="27" r="4"/></svg>';
  var L = {
    plain: function (tabs) {
      var n = h('div', { class: 'k24-tabs', role: 'tablist', 'aria-label': 'Town' });
      tabs.forEach(function (t) { n.appendChild(h('button', { type: 'button', role: 'tab', class: 'k24-tab', 'data-tab': t.id, 'aria-selected': t.sel ? 'true' : 'false', text: t.name, on: { click: t.go } })); });
      return n;
    },
    // Low Ferry: far bank (the Ferry House), the river with the ferry, near bank (bench and hut)
    crossing: function (tabs) {
      return list('crossing', [h('div', { class: 'tl-bank tl-far' }, [door(by(tabs, 'inn'), 'tl-hut')]),
        h('div', { class: 'tl-river', 'aria-hidden': 'true' }, [deco('tl-ferry', BOAT)]),
        h('div', { class: 'tl-bank tl-near' }, [door(by(tabs, 'talk'), 'tl-hut'), door(by(tabs, 'shop'), 'tl-hut')])]);
    },
    // Ringmoot: a round moot, the moot stone in the middle, the three doors set in the ring wall
    ring: function (tabs) {
      return list('ring', [deco('tl-ring-wall'), deco('tl-ring-stone', STONE)].concat(tabs.map(function (t, i) { return door(t, 'tl-ring-d tl-ring-' + i); })));
    },
    // Copper Steps: one terrace per door, going up the hill (Talk at the foot, the Inn on top)
    steps: function (tabs) {
      return list('steps', tabs.map(function (t, i) { return h('div', { class: 'tl-step tl-step-' + i }, [door(t, 'tl-step-d')]); }));
    },
    // Reedwick: stilt huts with planks between them over the water
    stilts: function (tabs) {
      var kids = [];
      tabs.forEach(function (t, i) { if (i) kids.push(deco('tl-plank')); kids.push(h('div', { class: 'tl-stilt' }, [door(t, 'tl-stilt-d'), deco('tl-legs')])); });
      return list('stilts', [h('div', { class: 'tl-stilt-row' }, kids), deco('tl-fen')]);
    },
    // Mill Downs: a windmill; three sail tips are the doors
    mill: function (tabs) {
      return list('mill', [deco('tl-mill-art', HUB)].concat(tabs.map(function (t, i) { return door(t, 'tl-sail-d tl-sail-' + i); })));
    },
    // Bramblewick: comb cells, two above and one below, with honey cells filling the comb
    hive: function (tabs) {
      var cell = function (t) { return door(t, 'tl-cell', [deco('tl-hex')]); };
      return list('hive', [h('div', { class: 'tl-comb' }, [deco('tl-hex tl-honey'), cell(tabs[0]), cell(tabs[1]), deco('tl-hex tl-honey')]),
        h('div', { class: 'tl-comb tl-comb-lo' }, [deco('tl-hex tl-honey'), cell(tabs[2]), deco('tl-hex tl-honey')])]);
    },
    // Tallowmarket: market stalls side by side under striped awnings, candles on the counters
    stalls: function (tabs) {
      return list('stalls', tabs.map(function (t) { return door(t, 'tl-stall', [deco('tl-awning'), deco('tl-candles')]); }));
    },
    // Fen Causeway outpost: tents round a camp fire, the store tent in the middle
    tents: function (tabs) {
      var o = [by(tabs, 'talk'), by(tabs, 'shop'), by(tabs, 'inn')];
      return list('tents', [h('div', { class: 'tl-camp' }, o.map(function (t, i) { return door(t, 'tl-tent tl-tent-' + i, [deco('tl-canvas')]); })), deco('tl-fireplace', FIRE)]);
    },
    // Mine Road: a cart rail running down the hill, one cart per stop
    track: function (tabs) {
      return list('track', [deco('tl-rail')].concat(tabs.map(function (t) { return door(t, 'tl-cart', [deco('tl-cart-i', CART)]); })));
    }
  };
  K24UI.townLayouts = L;
  K24UI.townNav = function (layout, tabs) { return (L[layout] || L.plain)(tabs); };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
