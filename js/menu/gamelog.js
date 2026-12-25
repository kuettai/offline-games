// What's new by game (v1.200.0). Pure: no DOM, no storage. Loaded by the home page, whatsnew/ and
// tests/logic-gamelog.test.js. Each What's new item is { g: [game ids or 'app'], t: 'text' }
// (tools/changelog-tag.js tags plain strings). A version list is js/changelog.js, then js/changelog-old.js.
(function (root) {
  'use strict';
  var G = {};
  G.APP = 'app';
  G.SEEN_KEY = 'og.gamelog.v1';      // { <game id>: the app version when the player last opened it from home }
  G.CACHE_KEY = 'og.updates.v1';     // { v: app version, idx: G.index(...) } so the home reads the old list once a version
  G.STRIP = 7;

  G.text = function (it) { return typeof it === 'string' ? it : (it && it.t) || ''; };
  G.tags = function (it) { return it && typeof it === 'object' && Array.isArray(it.g) ? it.g : [G.APP]; };
  // 'v1.10.0' > 'v1.9.0'.
  G.cmp = function (a, b) {
    var x = String(a).replace(/^v/, '').split('.').map(Number), y = String(b).replace(/^v/, '').split('.').map(Number);
    for (var i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
    return 0;
  };
  // A line that brings a game in: "New game: ...", "New card game: ...", "New maths game: ...".
  G.isDebut = function (text) { return /^(three |two )?new ([a-z]+ )?games?\b/i.test(text); };

  // The versions with items for one id (a game or 'app'), newest first: [{ version, date, items: [text] }].
  G.forGame = function (list, id) {
    var out = [];
    (list || []).forEach(function (v) {
      var items = v.items.filter(function (it) { return G.tags(it).indexOf(id) >= 0; }).map(G.text);
      if (items.length) out.push({ version: v.version, date: v.date, items: items });
    });
    return out;
  };

  // np: 1 marks a line that changed no play (code split into smaller files, checks only, v1.202.0).
  // It stays on What's new and the game sheet, but does not move a game up the strip or light its dot.
  G.played = function (it) { return !(it && typeof it === 'object' && it.np); };

  // For every tagged game: its newest version with a play change, date, place in the list (0 = newest item) and kind.
  // nw: that version brings the game in (a "New game" line for it), so the strip says New, not Updated.
  // h: the poster hook, a 3-6 word line ('New: 14 boss puzzles') from the first item of that version that has one.
  G.index = function (list) {
    var idx = {}, n = 0;
    (list || []).forEach(function (v) {
      v.items.forEach(function (it) {
        var at = n++;
        if (!G.played(it)) return;
        G.tags(it).forEach(function (id) {
          if (id === G.APP) return;
          var x = idx[id];
          if (!x) x = idx[id] = { v: v.version, d: v.date, at: at, nw: false };
          if (x.v !== v.version) return;
          if (G.isDebut(G.text(it))) x.nw = true;
          if (!x.h && typeof it.h === 'string' && it.h) x.h = it.h;
        });
      });
    });
    return idx;
  };

  // The n games changed last (default 7), newest first: [{ id, v, d, nw }]. ids: the games on the menu.
  G.strip = function (idx, ids, n) {
    return (ids || Object.keys(idx || {})).filter(function (id) { return idx && idx[id]; })
      .map(function (id) { var x = idx[id]; return { id: id, v: x.v, d: x.d, nw: x.nw, at: x.at }; })
      .sort(function (a, b) { return a.at - b.at; })
      .slice(0, n || G.STRIP)
      .map(function (x) { var o = { id: x.id, v: x.v, d: x.d, nw: x.nw }; if (idx[x.id].h) o.h = idx[x.id].h; return o; });
  };

  // True when the game changed after the player last opened it. seen: the app version then (or none);
  // played: the time it was last opened (og.recent.v1), used when no version was kept (played before v1.200.0).
  // A game never played has no dot.
  G.newSince = function (idx, id, seen, played) {
    var x = idx && idx[id];
    if (!x) return false;
    if (seen) return G.cmp(x.v, seen) > 0;
    if (!(+played > 0)) return false;
    var d = new Date(+played), day = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    return x.d > day;
  };

  // '2026-12-25' -> '25 Dec' (no year when it is this year).
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  G.short = function (date, now) {
    var p = String(date).split('-').map(Number);
    if (p.length !== 3) return String(date);
    var y = (now ? new Date(now) : new Date()).getFullYear();
    return p[2] + ' ' + MON[p[1] - 1] + (p[0] === y ? '' : ' ' + p[0]);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
  else root.GameLog = G;
})(typeof window !== 'undefined' ? window : globalThis);
