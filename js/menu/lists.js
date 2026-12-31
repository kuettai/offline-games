// Home menu, part 4: Categories search and chips, reading saved data, Continue rows, dailies, streaks, My games.
(function (root) {
  'use strict';
  var priv = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.MenuParts;   // names shared between the menu parts
  var DEFAULT_MINE = priv.DEFAULT_MINE, HOME_MAX = priv.HOME_MAX, GAMES = priv.GAMES, GROUPS = priv.GROUPS, HIDE_KEY = priv.HIDE_KEY,
      MINE_KEY = priv.MINE_KEY, RECENT_KEY = priv.RECENT_KEY;
  priv.addGame = addGame; priv.ago = ago; priv.byId = byId; priv.catsPrefs = catsPrefs; priv.chipGames = chipGames;
  priv.dailyDone = dailyDone; priv.get = get; priv.inProgress = inProgress; priv.isNew = isNew;
  priv.markSeen = markSeen; priv.mine = mine; priv.moreMine = moreMine; priv.moveGame = moveGame; priv.put = put;
  priv.recentGames = recentGames; priv.removeGame = removeGame; priv.score = score; priv.search = search;
  priv.setHidden = setHidden; priv.streak = streak;
  // ---- Categories v2 (v1.122.0): search, chips, list / grid, Recently played ----
  // Chips follow GROUPS, with short names. og.cats.v1 = { chip, view }; the search text is never kept.
  var CATS_KEY = 'og.cats.v1';
  var SHORT = { grids: 'Number grids', pics: 'Pictures', maths: 'Maths', word: 'Word', cards: 'Cards', quick: 'Quick', adventure: 'Adventure', two: 'Two players' };
  var CHIPS = [{ id: 'all', name: 'All' }].concat(GROUPS.map(function (g) { return { id: g.id, name: SHORT[g.id] || g.name }; }));
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  // 4: the name starts with it, 3: a word of the name does, 2.5: a hidden alias in full or by its initials
  // ('ToS' finds Pip Swirl above Futoshiki), 2: somewhere in the name,
  // 1: a word of the sub line, the tags or the Chinese name starts with it. 0: no match.
  function score(g, q) {
    q = norm(q).trim();
    if (!q) return 0;
    var n = norm(g.name);
    if (n.indexOf(q) === 0) return 4;
    if ((' ' + n).indexOf(' ' + q) >= 0) return 3;
    if (exact(g, q)) return 2.5;
    if (n.indexOf(q) >= 0) return 2;
    var more = ' ' + norm(g.sub + ' ' + g.tags).replace(/[^a-z0-9]+/g, ' ') + ' ' + (g.zh || '');
    if (more.indexOf(' ' + q) >= 0 || (g.zh && g.zh.indexOf(q) >= 0)) return 1;
    return near(g, q);
  }
  // v1.279.0 Under our own words (always first): 0.75 the name or tags with spaces, dashes or a typo
  // ('pipswirl', 'swril'); 0.25 part of an alias ('tower of sav', 'savoir'). Only from 3 letters (2 for Chinese).
  // Aliases (js/menu/aliases.js) are search only: the row shows our own name and line.
  var CJK = /[\u3400-\u9fff]/;
  function words(s) { return norm(s).replace(/&/g, ' and ').replace(/[^a-z0-9\u3400-\u9fff]+/g, ' ').trim(); }
  // One typo apart: a letter added, dropped or changed, or two side by side swapped.
  function typo(a, b) {
    var la = a.length, lb = b.length, i = 0;
    if (Math.abs(la - lb) > 1) return false;
    while (i < la && i < lb && a[i] === b[i]) i++;
    if (la === lb) return i === la || a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }
  // A typed word fits a word: the same, its start (3+ letters), or one typo (both 5+ letters).
  function fits(q, w) { return q === w || (q.length >= 3 && w.indexOf(q) === 0) || (q.length >= 5 && w.length >= 5 && typo(q, w)); }
  function allFit(qw, ws) { return qw.every(function (q) { return ws.some(function (w) { return fits(q, w); }); }); }
  var IDX = {};   // per game, built once: the name joined up, own words, and each alias's words, joined form, initials
  function index(g) {
    if (IDX[g.id]) return IDX[g.id];
    // Initials only for a title ('Tower of Saviour': tos), not for lower-case style words ('roll and write').
    var al = ((priv.ALIASES || {})[g.id] || []).map(function (a) {
      var w = words(a).split(' '), title = w.length > 1 && /^[A-Z0-9]/.test(a);
      return { w: w, c: w.join(''), i: title ? w.map(function (s) { return s[0]; }).join('') : '' };
    });
    return (IDX[g.id] = { n: words(g.name).replace(/ /g, ''), own: words(g.name + ' ' + g.tags).split(' '), al: al });
  }
  // v1.296.0 A hidden alias typed in full or by its initials ('tower of saviour', 'ToS'): scored 2.5 in score(),
  // above a match inside one of our names ('tos' in Futoshiki) and below a name or word start.
  function exact(g, q) {
    var qc = words(q).replace(/ /g, '');
    if (qc.length < (CJK.test(qc) ? 2 : 3)) return false;
    return index(g).al.some(function (a) { return a.c === qc || a.i === qc; });
  }
  function near(g, q) {
    var qs = words(q), qc = qs.replace(/ /g, ''), qw = qs.split(' '), x, best = 0;
    if (qc.length < (CJK.test(qc) ? 2 : 3)) return 0;
    x = index(g);
    if (x.n.indexOf(qc) >= 0 || allFit(qw, x.own)) return 0.75;
    x.al.forEach(function (a) {
      if (!best && (a.c.indexOf(qc) === 0 || allFit(qw, a.w) || (qc.length >= 5 && typo(qc, a.c)))) best = 0.25;
    });
    return best;
  }
  // Every game that matches, best first, then A to Z.
  function search(q) {
    return GAMES.map(function (g) { return { g: g, s: score(g, q) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s || a.g.name.localeCompare(b.g.name); })
      .map(function (x) { return x.g; });
  }
  // v1.200.0: two of the player's own chips after All: My games (the starred list, in its order) and
  // Recent (the last 12 opened, latest first). They are not groups: a game can be in both and in its group.
  var OWN = [{ id: 'mine', name: 'My games' }, { id: 'recent', name: 'Recent' }];
  function chipGames(id) {
    if (id === 'mine') return mine().map(byId);
    if (id === 'recent') return recentGames(get(RECENT_KEY), 12).map(function (x) { return x.game; });
    return GAMES.filter(function (g) { return id === 'all' || g.group === id; });
  }
  // The last n games opened (og.recent.v1 = { id: time }), latest first.
  function recentGames(rec, n) {
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return [];
    return GAMES.filter(function (g) { return +rec[g.id] > 0 && !g.soon; })   // a Soon game's page is no play
      .map(function (g) { return { game: g, t: +rec[g.id] }; })
      .sort(function (a, b) { return b.t - a.t; }).slice(0, n || 4);
  }
  function ago(t, now) {
    var m = Math.floor(((now || Date.now()) - t) / 60000), h = Math.floor(m / 60);
    return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : h < 24 ? h + ' h ago' : h < 48 ? 'Yesterday' : Math.floor(h / 24) + ' days ago';
  }
  function catsPrefs() {
    var d = get(CATS_KEY);
    d = d && typeof d === 'object' ? d : {};
    return { chip: CHIPS.concat(OWN).some(function (c) { return c.id === d.chip; }) ? d.chip : 'all', view: d.view === 'grid' ? 'grid' : 'list' };
  }

  // ---- reading saved data (every read survives bad or blocked storage) ----
  function store() { try { return root.localStorage || null; } catch (e) { return null; } }
  function get(key) {
    var s = store();
    try { return s ? JSON.parse(s.getItem(key)) : null; } catch (e) { return null; }
  }
  function put(key, v) {
    var s = store();
    try { if (s) s.setItem(key, JSON.stringify(v)); } catch (e) { /* not saved */ }
  }

  // A short id of the raw saved text a game's open() read: it changes whenever the save does.
  function stampOf(text) {
    var h = 5381;
    for (var i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
    return h.toString(36) + '.' + text.length;
  }
  function hiddenRows() {
    var h = get(HIDE_KEY);
    return h && typeof h === 'object' && !Array.isArray(h) ? h : {};
  }
  // Hide one game's Continue row for the save it has now (stamp), or show it again (stamp null).
  function setHidden(id, stamp) {
    var h = hiddenRows();
    if (stamp) h[id] = stamp; else delete h[id];
    put(HIDE_KEY, h);
  }

  // Games in progress, the one opened last first. Games never marked come after, in menu order.
  // Rows hidden with their x are left out while their save is unchanged; all=true keeps them.
  function inProgress(all) {
    var recent = get(RECENT_KEY) || {}, hid = hiddenRows(), out = [], s = store();
    GAMES.forEach(function (g, i) {
      var o = null, raw = [];
      function read(key) {
        var v = null;
        try { v = s ? s.getItem(key) : null; } catch (e) { v = null; }
        // Opening a game marks it paused; that is not playing, so it does not count as a change.
        raw.push(key + '=' + String(v).replace(/"paused":(true|false),?/g, ''));
        try { return JSON.parse(v); } catch (e) { return null; }
      }
      try { o = g.open(read); } catch (e) { o = null; }
      if (!o) return;
      var stamp = stampOf(raw.join('\n'));
      if (!all && hid[g.id] === stamp) return;
      out.push({ game: g, info: o, t: +recent[g.id] || 0, i: i, stamp: stamp });
    });
    out.sort(function (a, b) { return b.t - a.t || a.i - b.i; });
    return out;
  }

  function dailyDone(g) {
    var S = root.Stats;
    if (!S || !S.dailyDone) return false;
    return g.stats.some(function (id) { return S.dailyDone(id); });
  }
  function streak(g) {
    var S = root.Stats, n = 0;
    if (!S) return 0;
    g.stats.forEach(function (id) { try { n = Math.max(n, S.summary(id).streak || 0); } catch (e) { /* none */ } });
    return n;
  }

  // ---- My games ----
  function ids() { return GAMES.map(function (g) { return g.id; }); }
  function byId(id) { for (var i = 0; i < GAMES.length; i++) if (GAMES[i].id === id) return GAMES[i]; return null; }
  function clean(list) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (id) { if (byId(id) && out.indexOf(id) < 0) out.push(id); });
    return out;
  }
  // First load of v1.44.0 (no og.mygames.v1): the three defaults, plus every game this player
  // has opened (og.recent.v1), saved (an og.<id>.* key) or has stats for. Opened last comes first.
  function firstList() {
    var s = store(), keys = [], recent = get(RECENT_KEY), S = root.Stats;
    if (!recent || typeof recent !== 'object') recent = {};
    try { for (var i = 0; s && i < s.length; i++) keys.push(s.key(i)); } catch (e) { /* none */ }
    var used = GAMES.filter(function (g) {
      if (g.soon) return false;   // its Coming soon page is no play
      if (+recent[g.id] > 0) return true;
      if (keys.some(function (k) { return k && k.indexOf('og.' + g.id + '.') === 0; })) return true;
      return !!S && g.stats.some(function (id) { try { return S.summary(id).played > 0; } catch (e) { return false; } });
    }).map(function (g, i) { return { id: g.id, t: +recent[g.id] || 0, i: i }; });
    used.sort(function (a, b) { return b.t - a.t || a.i - b.i; });
    return clean(used.map(function (x) { return x.id; }).concat(DEFAULT_MINE));
  }
  // v1.259.0: ids is Home (at most HOME_MAX, in the player's order); more is "Your other games" (the player's own,
  // in order, shown first under More games). An older save with more than HOME_MAX keeps its first HOME_MAX on Home
  // and the rest go to more, in order: nothing is lost.
  function split(list, more) {
    list = clean(list);
    more = clean(list.slice(HOME_MAX).concat(clean(more)));
    list = list.slice(0, HOME_MAX);
    return { ids: list, more: more.filter(function (id) { return list.indexOf(id) < 0; }) };
  }
  function mineData() {
    var d = get(MINE_KEY), s;
    if (d && typeof d === 'object' && Array.isArray(d.ids)) {
      s = split(d.ids, d.more);
      var out = { ids: s.ids, more: s.more, seen: Array.isArray(d.seen) ? d.seen.slice() : [] };
      if (d.ids.length > HOME_MAX || !Array.isArray(d.more)) put(MINE_KEY, out);
      return out;
    }
    s = split(firstList(), []);
    d = { ids: s.ids, more: s.more, seen: ids() };
    put(MINE_KEY, d);
    return d;
  }
  function mine() { return mineData().ids; }
  function moreMine() { return mineData().more; }
  function saveMine(list, more) {
    var d = mineData(), s = split(list, more == null ? d.more : more);
    d.ids = s.ids; d.more = s.more; put(MINE_KEY, d);
    return d.ids;
  }
  function markSeen(id) {
    var d = mineData();
    if (d.seen.indexOf(id) < 0) { d.seen.push(id); put(MINE_KEY, d); }
  }
  // Pin to Home, at the end. A full Home takes it first instead, and moves its last game to the top of
  // "Your other games" (so pins in a row never push out each other); priv.bumped names that game (or null).
  function addGame(id) {
    markSeen(id);
    var l = mine(), more = moreMine().filter(function (x) { return x !== id; });
    priv.bumped = null;
    if (l.indexOf(id) >= 0) return l;
    if (l.length >= HOME_MAX) { priv.bumped = l.pop(); more.unshift(priv.bumped); l.unshift(id); } else l.push(id);
    return saveMine(l, more);
  }
  // Unpin: off Home, to the top of "Your other games".
  function removeGame(id) {
    var more = moreMine().filter(function (x) { return x !== id; });
    if (mine().indexOf(id) >= 0) more.unshift(id);
    return saveMine(mine().filter(function (x) { return x !== id; }), more);
  }
  // Move one place up (dir -1) or down (+1).
  function moveGame(id, dir) {
    var l = mine(), i = l.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= l.length) return l;
    l[i] = l[j]; l[j] = id;
    return saveMine(l);
  }
  function isNew(id) {
    var r = get(RECENT_KEY), g = byId(id);
    if (g && g.soon) return false;   // "Soon" instead (js/menu/draw.js); New comes once it is playable
    return mineData().seen.indexOf(id) < 0 && !(r && +r[id] > 0);
  }


  priv.CATS_KEY = CATS_KEY; priv.CHIPS = CHIPS; priv.OWN = OWN;
})(typeof window !== 'undefined' ? window : globalThis);
