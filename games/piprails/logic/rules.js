// Pip Rails rules, part 2: one player's sheet (the cards tapped, the lines drawn), legal moves, round end, undo, save.
// Paris construction rules: from an end of this round's line to a linked stop with the card's shape (landmarks and
// KL Sentral take any shape); no loops, no link twice, no crossing a drawn link (flyovers excepted); KL Sentral
// is entered and left once a line (a Simpang may leave it a second way).
(function (root) {
  'use strict';
  var R = typeof module !== 'undefined' && module.exports ? require('./map.js') : root.Rails;
  var MAP = R.MAP;

  // order: the 4 colours from the first pencil, in the fixed cycle Blue, Green, Orange, Purple.
  R.order = function (first) {
    var i = Math.max(0, R.COLORS.indexOf(first));
    return [0, 1, 2, 3].map(function (k) { return R.COLORS[(i + k) % 4]; });
  };
  // Hollowmere Vale's moving stairs: 3 sets of stair links; one set is open a round. Fixed: Sun, Moon, Star, Sun.
  R.STAIRS = ['sa', 'sb', 'sc'];
  R.STAIR_NAMES = { sa: 'Sun', sb: 'Moon', sc: 'Star' };
  R.stairsFixed = function (round) { return R.STAIRS[round % 3]; };
  R.rollStairs = function (rng) { return R.STAIRS[Math.floor((rng || Math.random)() * 3)]; };
  // A sheet is on the map in play (R.MAP_ID) at its version. opt: { stairs: 'fixed' | 'random', open } (Vale only).
  R.newSheet = function (first, goals, opt) {
    opt = opt || {};
    var S = { v: 1, map: R.MAP_ID, mv: R.DATA.ver, order: R.order(first), round: 0, lines: [[], [], [], []], spent: [], card: null, branch: false, step: 0, mid: -1,
      phase: 'play', goals: goals || [], hist: [], wild: 0 };
    if (R.DATA.rule === 'stairs') { S.stairs = opt.stairs === 'random' ? 'random' : 'fixed'; S.open = S.stairs === 'fixed' ? R.stairsFixed(0) : opt.open || null; }
    return S;
  };
  // The map a saved sheet is on: { id, ver }. Sheets from v1.199.0 to v1.203.0 carry map: 2 (Malaysia, version 2).
  R.sheetMap = function (S) { return !S ? null : typeof S.map === 'number' ? { id: 'my', ver: S.map } : { id: S.map, ver: S.mv }; };
  R.sheetMapOk = function (S) { var m = R.sheetMap(S); return !!(m && R.MAPS[m.id] && R.MAPS[m.id].ver === m.ver); };
  // Vale, random stairs: a player taps the set the host shows (until the first stretch of the round).
  R.canSetStairs = function (S) { return S.stairs === 'random' && S.phase === 'play' && !S.lines[S.round].length; };
  R.setStairs = function (S, set) {
    if (!R.canSetStairs(S) || R.STAIRS.indexOf(set) < 0) return false;
    snap(S); S.open = set; return true;
  };
  function snap(S) { var c = {}; for (var k in S) if (k !== 'hist') c[k] = S[k]; S.hist.push(JSON.stringify(c)); if (S.hist.length > 40) S.hist.shift(); }
  R.canUndo = function (S) { return S.hist.length > 0; };
  R.undo = function (S) {
    if (!S.hist.length) return false;
    var o = JSON.parse(S.hist.pop());
    for (var j in S) if (j !== 'hist' && !(j in o)) delete S[j];   // a field added after the snapshot (S.wild) goes too
    for (var k in o) S[k] = o[k];
    return true;
  };

  R.expressSpent = function (S) { return S.spent.filter(function (id) { return R.card(id).kind === 'express'; }).length; };
  R.used = function (S) {
    var u = {};
    S.lines.forEach(function (L) { L.forEach(function (l) { u[l] = 1; }); });
    return u;
  };
  R.lineStops = function (S, i) {
    var L = S.lines[i], set = {}, out = [];
    if (!L.length) { set[MAP.starts[S.order[i]]] = 1; }
    L.forEach(function (id) { var l = MAP.links[id]; set[l.a] = 1; set[l.b] = 1; });
    for (var k in set) out.push(+k);
    return out;
  };
  function degree(L, s) { var n = 0; L.forEach(function (id) { var l = MAP.links[id]; if (l.a === s || l.b === s) n++; }); return n; }
  R.ends = function (S) {
    var i = S.round, L = S.lines[i], st = MAP.starts[S.order[i]];
    if (!L.length) return [st];
    if (S.step === 1) return [S.mid];
    var on = R.lineStops(S, i);
    if (S.branch) return on;
    return on.filter(function (s) { return degree(L, s) === 1; });
  };

  // Tap a card (the one the host flipped). Returns false when it is not a card that can be tapped now.
  R.canPick = function (S, id) {
    return S.phase === 'play' && !S.card && S.spent.indexOf(id) < 0 && !!R.card(id) && !(S.branch && R.card(id).t === 'branch');
  };
  R.pick = function (S, id) {
    if (!R.canPick(S, id)) return false;
    snap(S);
    S.spent.push(id);
    if (R.card(id).t === 'branch') { S.branch = true; return true; }   // the host flips the next card at once
    S.card = id; S.step = 0; S.mid = -1;
    return true;
  };

  // Legal moves for the card in play: [{ link, from, to }].
  R.moves = function (S) {
    if (S.phase !== 'play' || !S.card) return [];
    var c = R.card(S.card), i = S.round, L = S.lines[i], used = R.used(S), on = {}, out = [];
    R.lineStops(S, i).forEach(function (s) { if (L.length) on[s] = 1; });
    var hubDeg = degree(L, MAP.hub);
    R.ends(S).forEach(function (from) {
      MAP.adj[from].forEach(function (lid) {
        var l = MAP.links[lid], to = R.other(l, from), t = MAP.stops[to];
        if (used[lid] || on[to] || (!L.length && to === MAP.starts[S.order[i]])) return;
        if (l.no.some(function (x) { return used[x]; })) return;
        if (l.tag && l.tag.charAt(0) === 's' && l.tag !== S.open) return;   // moving stairs: only this round's set
        if (t.excl && S.lines.some(function (L2, j) { return j !== i && L2.length && R.lineStops(S, j).indexOf(to) >= 0; })) return;   // a gate holds one line
        if (from === MAP.hub && hubDeg >= (S.branch ? 3 : 2)) return;   // in once, out once; a Simpang may add one way out
        var any = c.t === 'any' || S.step === 1;
        if (!any && !(t.sym === c.t || t.mon >= 0 || t.hub)) return;
        out.push({ link: lid, from: from, to: to });
      });
    });
    return out;
  };

  // Pick from (v1.336.0): the ways to stop `to` for the card in play, one a stop it would connect from, in R.moves
  // order. One way: a tap places it (or previews it). Two or more: the player picks the stop it comes from.
  R.fromChoices = function (S, to) {
    var seen = {};
    return R.moves(S).filter(function (m) { if (m.to !== to || seen[m.from]) return false; seen[m.from] = 1; return true; });
  };
  R.needsFrom = function (S, to) { return R.fromChoices(S, to).length > 1; };
  // Draw to stop `to` from stop `from` (a legal move). Returns false and changes nothing when there is no such move.
  R.drawFrom = function (S, to, from) {
    var m = R.fromChoices(S, to).filter(function (x) { return x.from === from; })[0];
    return !!m && R.draw(S, m.link);
  };

  function finishCard(S) {
    S.card = null; S.branch = false; S.step = 0; S.mid = -1;
    if (R.expressSpent(S) >= 5) S.phase = 'roundEnd';
  }
  // Draw one segment along link lid (must be a legal move).
  R.draw = function (S, lid) {
    var m = R.moves(S).filter(function (x) { return x.link === lid; })[0];
    if (!m) return false;
    snap(S);
    S.lines[S.round].push(lid);
    var c = R.card(S.card);
    if (c.t === 'any' && S.step === 0) S.wild = (S.wild || 0) + 1;   // stretches drawn with the wild card (a Solo quest counts them)
    // Jalan-Jalan to a landmark: one more segment from it, to any stop (Paris Guided Tour).
    if (c.t === 'any' && S.step === 0 && MAP.stops[m.to].mon >= 0) { S.step = 1; S.mid = m.to; S.branch = false; return true; }
    finishCard(S);
    return true;
  };
  R.skip = function (S) {
    if (S.phase !== 'play' || !S.card) return false;
    snap(S);
    finishCard(S);
    return true;
  };
  R.nextRound = function (S, opt) {
    if (S.phase !== 'roundEnd') return false;
    snap(S);
    S.past = (S.past || []).concat([S.spent.slice()]);   // the card history (v1.222.0): each round's cards, in order
    S.round++; S.spent = []; S.card = null; S.branch = false; S.step = 0; S.mid = -1;
    S.phase = S.round >= 4 ? 'over' : 'play';
    if (S.stairs) S.open = S.stairs === 'fixed' ? R.stairsFixed(S.round) : opt && opt.open || null;
    return true;
  };

  // Save: the sheet as JSON (undo history kept, so a reload can still undo). load() checks the shape and returns null when bad.
  R.save = function (S) { return JSON.stringify(S); };
  R.load = function (txt) {
    try {
      var S = typeof txt === 'string' ? JSON.parse(txt) : txt;
      if (!S || S.v !== 1 || !Array.isArray(S.lines) || S.lines.length !== 4 || !Array.isArray(S.order) || S.order.length !== 4) return null;
      var m = R.sheetMap(S);
      if (!m || m.id !== R.MAP_ID || m.ver !== R.DATA.ver) return null;   // the caller runs R.use(map) first
      S.map = m.id; S.mv = m.ver;
      var ok = S.lines.every(function (L) { return Array.isArray(L) && L.every(function (id) { return MAP.links[id]; }); });
      if (!ok || !(S.round >= 0 && S.round <= 4) || ['play', 'roundEnd', 'over'].indexOf(S.phase) < 0) return null;
      if (!Array.isArray(S.spent) || !S.spent.every(function (id) { return R.card(id); })) return null;
      if (!Array.isArray(S.hist)) S.hist = [];
      if (S.past != null && !(Array.isArray(S.past) && S.past.every(function (L) { return Array.isArray(L) && L.every(function (id) { return R.card(id); }); }))) delete S.past;
      if (!Array.isArray(S.goals)) S.goals = [];
      return S;
    } catch (e) { return null; }
  };

  // The host's deck: a shuffle of the 11 cards a round. flip() shows the next card; a Simpang shows the next one too.
  R.newDeck = function (rng) {
    var d = R.CARDS.map(function (c) { return c.id; }), r = rng || Math.random;
    for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; }
    return d;
  };
  R.newHost = function (rng, stairs) {
    var H = { v: 1, map: R.MAP_ID, round: 0, deck: R.newDeck(rng), n: 0, over: false };
    if (R.DATA.rule === 'stairs') { H.stairs = stairs === 'random' ? 'random' : 'fixed'; H.open = H.stairs === 'fixed' ? R.stairsFixed(0) : R.rollStairs(rng); }
    return H;
  };
  R.hostFlipped = function (H) { return H.deck.slice(0, H.n); };
  R.hostExpress = function (H) { return R.hostFlipped(H).filter(function (id) { return R.card(id).kind === 'express'; }).length; };
  R.hostRoundOver = function (H) { return R.hostExpress(H) >= 5; };
  // What is left of this round's deck: the 11 cards in table order, each flipped or still to come, and the Express count.
  // The order of the cards still to come stays hidden.
  R.hostLeft = function (H) {
    var f = R.hostFlipped(H);
    var cards = R.CARDS.map(function (c) { return { id: c.id, kind: c.kind, flipped: f.indexOf(c.id) >= 0 }; });
    return { cards: cards, left: cards.filter(function (c) { return !c.flipped; }).length, express: R.hostExpress(H), expressEnd: 5 };
  };
  // What is left of this round's deck on a Player phone: from the cards tapped this round (S.spent), so it follows
  // Undo, the round end and a reload. kinds: each shape, the wild card and the switch, with how many are left.
  R.sheetLeft = function (S) {
    var cards = R.CARDS.map(function (c) { return { id: c.id, kind: c.kind, flipped: S.spent.indexOf(c.id) >= 0 }; }), kinds = {};
    cards.forEach(function (c) { var t = R.card(c.id).t, k = kinds[t] || (kinds[t] = { left: 0, of: 0 }); k.of++; if (!c.flipped) k.left++; });
    return { cards: cards, kinds: kinds, left: cards.filter(function (c) { return !c.flipped; }).length, express: R.expressSpent(S), expressEnd: 5 };
  };
  R.hostFlip = function (H) {
    if (R.hostRoundOver(H) || H.n >= H.deck.length) return [];
    var got = [H.deck[H.n++]];
    if (R.card(got[0]).t === 'branch' && H.n < H.deck.length) got.push(H.deck[H.n++]);
    return got;
  };
  R.hostBack = function (H) {
    if (!H.n) return false;
    H.n--;
    if (H.n > 0 && R.card(H.deck[H.n - 1]).t === 'branch') H.n--;
    return true;
  };
  R.hostNextRound = function (H, rng) {
    H.past = (H.past || []).concat([R.hostFlipped(H)]);
    H.round++; H.n = 0; H.deck = R.newDeck(rng);
    if (H.round >= 4) H.over = true;
    else if (H.stairs) H.open = H.stairs === 'fixed' ? R.stairsFixed(H.round) : R.rollStairs(rng);
  };

  // The card history (v1.222.0): the cards of each round so far, in the order they came (flipped by a host, or tapped
  // on a Player phone); the last list is this round's (none once the game is over). X: a host or a sheet.
  R.history = function (X) {
    var host = Array.isArray(X.deck), past = Array.isArray(X.past) ? X.past : [];
    var over = host ? X.over : X.phase === 'over';
    return past.concat(over ? [] : [host ? R.hostFlipped(X) : X.spent.slice()]);
  };

  // The Zoom view: a box [x, y, w, h] (grid units) round the line's open ends and the stops this card reaches, with
  // a margin, at least min wide and tall, shaped to aspect (width / height), inside the whole map's box.
  R.focusBox = function (S, aspect, o) {
    o = o || {};
    var pad = o.pad == null ? 1.2 : o.pad, min = o.min || 5, full = [-0.7, -0.7, R.DATA.W + 0.4, R.DATA.H + 0.4];
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    function at(id) {
      var s = MAP.stops[id], r = s.hub ? 0.9 : 0;
      x0 = Math.min(x0, s.x - r); x1 = Math.max(x1, s.x + r); y0 = Math.min(y0, s.y - r); y1 = Math.max(y1, s.y + r);
    }
    R.ends(S).forEach(at);
    R.moves(S).forEach(function (m) { at(m.to); });
    var w = Math.max(min, x1 - x0 + 2 * pad), h = Math.max(min, y1 - y0 + 2 * pad), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (w / h < aspect) w = h * aspect; else h = w / aspect;
    // no room for that shape: as wide or tall as the map (the board shows a bit more round it, never less)
    w = Math.min(w, full[2]); h = Math.min(h, full[3]);
    function clamp(c, size, lo, span) { return size >= span ? lo + (span - size) / 2 : Math.min(lo + span - size, Math.max(lo, c - size / 2)); }
    return [clamp(cx, w, full[0], full[2]), clamp(cy, h, full[1], full[3]), w, h];
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
