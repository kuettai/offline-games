// Offline Games mail: small gifts one game sends another (Pip Farm Trade). One key, og.mail.v1 =
// { v: 1, box: { dice: n, bugpath: n, pipparade: n, pipswap: n } }. Pip Farm only posts here; each game takes its own number
// when it opens and adds it to its own save with its own code, so no game ever writes another game's save.
// pipswap (v1.184.0): a count of +3 Moves items (PipSwap.ITEMS moves3; shortcut: one number a game, so a second
// Pip Swap item that travels by mail needs its own box key). A bad or edited box reads as empty. No DOM. Tests: tests/logic-pipfarm-trade.test.js.
(function (root) {
  'use strict';
  // v1.189.0: any game id works (a new Pip Farm trade is one row in PipFarm.TRADES); GAMES lists the ones that take mail now.
  var KEY = 'og.mail.v1', GAMES = ['dice', 'bugpath', 'pipparade', 'pipswap'], MAX = 1e5, ID = /^[a-z][a-z0-9]{1,15}$/, BOXES = 32;
  function isId(g) { return typeof g === 'string' && ID.test(g); }
  function read(store) {
    var o = null, box = {};
    try { o = JSON.parse(store.getItem(KEY)); } catch (e) { o = null; }
    if (o && o.v === 1 && o.box && typeof o.box === 'object' && !Array.isArray(o.box)) Object.keys(o.box).filter(isId).slice(0, BOXES).forEach(function (g) {
      var n = +o.box[g];
      if (isFinite(n) && n >= 1) box[g] = Math.min(MAX, Math.floor(n));
    });
    return box;
  }
  function write(store, box) {
    try {
      if (Object.keys(box).length) store.setItem(KEY, JSON.stringify({ v: 1, box: box }));
      else store.removeItem(KEY);
      return true;
    } catch (e) { return false; }
  }
  // What waits for a game (0: nothing).
  function peek(store, game) { return read(store)[game] || 0; }
  // Adds n to a game's box. Returns true when it was stored.
  function send(store, game, n) {
    if (!isId(game) || !(n >= 1)) return false;
    var box = read(store);
    box[game] = Math.min(MAX, (box[game] || 0) + Math.floor(n));
    return write(store, box);
  }
  // Takes everything waiting for a game: the box is emptied first, then the game adds it to its save. Returns n.
  function take(store, game) {
    var box = read(store), n = box[game] || 0;
    if (!n) return 0;
    delete box[game];
    return write(store, box) ? n : 0;
  }
  // The local date, YYYY-MM-DD (the same rule as Pip Parade's PQGear.today).
  function today(d) { d = d || new Date(); var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  var OGMail = { KEY: KEY, GAMES: GAMES, isId: isId, MAX: MAX, read: read, peek: peek, send: send, take: take, today: today };
  if (typeof module !== 'undefined' && module.exports) module.exports = OGMail;
  else root.OGMail = OGMail;
})(typeof window !== 'undefined' ? window : globalThis);
