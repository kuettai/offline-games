// Pip Swap items (v1.184.0, offline-apps-design/pipswap-items): the item table, the bag in the save (sv.items), and using
// an item on a game. Rules only, no DOM; runs in the page (window.PipSwapItems, after pipswap.js) and in Node (tests).
// One row an item; a new item is one more row (plus its art in items-ui.js).
// when: 'play' (in a level, before the end) and/or 'out' (on the Out of moves panel: it brings the level back).
// Levels only, never the Daily. Pip Farm's Trade fills the bag through js/mail.js (box 'pipswap'); stars never count the
// moves an item added (PipSwap.starLeft, S.bought).
(function (root) {
  'use strict';
  var E = typeof module === 'object' && module.exports ? require('./pipswap.js') : root.PipSwap;
  var MAX = 999;
  var ITEMS = [
    { id: 'moves3', name: '+3 Moves', short: '+3', about: 'Adds 3 moves to this level. Stars still count from the level\u2019s own moves.',
      when: ['play', 'out'], mail: 'pipswap',
      use: function (S) { S.moves += 3; S.bought = (S.bought || 0) + 3; } }
  ];
  function itemOf(id) { for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i]; return null; }
  // The bag from a save (its JSON text or the parsed object): known ids only, whole counts 1-999. Anything else: empty.
  function readBag(raw) {
    var s = null, bag = {};
    try { s = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { s = null; }
    var it = s && s.items;
    if (it && typeof it === 'object' && !Array.isArray(it)) ITEMS.forEach(function (x) {
      var n = +it[x.id]; if (isFinite(n) && n >= 1) bag[x.id] = Math.min(MAX, Math.floor(n));
    });
    return bag;
  }
  function count(sv, id) { return (sv && sv.items && sv.items[id]) || 0; }
  // Adds n of an item to the bag (capped). Returns how many went in.
  function add(sv, id, n) {
    if (!itemOf(id) || !(n >= 1)) return 0;
    sv.items = sv.items || {};
    var was = count(sv, id); sv.items[id] = Math.min(MAX, was + Math.floor(n));
    return sv.items[id] - was;
  }
  // 'play', 'out' or '' (not now): a level in play, or one lost because the moves ran out (not a bobbin).
  function time(S) { return !S || S.id === 'daily' ? '' : !S.over ? 'play' : S.over === 'lost' && S.why !== 'bobbin' ? 'out' : ''; }
  function canUse(sv, S, id) { var it = itemOf(id), t = time(S); return !!(it && t && it.when.indexOf(t) >= 0 && count(sv, id) > 0); }
  // The items that fit now and are in the bag.
  function usable(sv, S) { return ITEMS.filter(function (it) { return canUse(sv, S, it.id); }); }
  // Takes one from the bag and does its effect; on the Out of moves panel the level goes on. Returns true when used.
  function use(sv, S, id) {
    if (!canUse(sv, S, id)) return false;
    var it = itemOf(id);
    sv.items[id]--; if (!sv.items[id]) delete sv.items[id];
    var back = !!S.over;
    if (back) { S.over = null; S.stars = 0; S.why = null; }
    it.use(S);
    if (back && !E.legalMoves(S).length) E.shuffle(S);   // the last move's no-swap check was skipped when the moves ran out
    S.usedItems = S.usedItems || {}; S.usedItems[id] = (S.usedItems[id] || 0) + 1;
    return true;
  }
  // Takes the mail Pip Farm sent (each item's box, once) into the bag. Returns { id: n } of what came.
  function takeMail(sv, store, mail) {
    var got = {};
    if (!mail || !store) return got;
    ITEMS.forEach(function (it) {
      if (!it.mail) return;
      var n = 0; try { n = mail.take(store, it.mail); } catch (e) { n = 0; }
      if (n) got[it.id] = add(sv, it.id, n);
    });
    return got;
  }

  var I = { ITEMS: ITEMS, MAX: MAX, itemOf: itemOf, readBag: readBag, count: count, add: add, time: time, canUse: canUse,
    usable: usable, use: use, takeMail: takeMail };
  if (typeof module === 'object' && module.exports) module.exports = I;
  else root.PipSwapItems = I;
})(typeof window !== 'undefined' ? window : this);
