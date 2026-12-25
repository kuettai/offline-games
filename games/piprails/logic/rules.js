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
  R.MAP_V = 2;   // the map's version (2: v1.199.0, the gaps map); a sheet from another map does not load
  R.newSheet = function (first, goals) {
    return { v: 1, map: R.MAP_V, order: R.order(first), round: 0, lines: [[], [], [], []], spent: [], card: null, branch: false, step: 0, mid: -1,
      phase: 'play', goals: goals || [], hist: [] };
  };
  function snap(S) { var c = {}; for (var k in S) if (k !== 'hist') c[k] = S[k]; S.hist.push(JSON.stringify(c)); if (S.hist.length > 40) S.hist.shift(); }
  R.canUndo = function (S) { return S.hist.length > 0; };
  R.undo = function (S) {
    if (!S.hist.length) return false;
    var o = JSON.parse(S.hist.pop());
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
        if (from === MAP.hub && hubDeg >= (S.branch ? 3 : 2)) return;   // in once, out once; a Simpang may add one way out
        var any = c.t === 'any' || S.step === 1;
        if (!any && !(t.sym === c.t || t.mon >= 0 || t.hub)) return;
        out.push({ link: lid, from: from, to: to });
      });
    });
    return out;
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
  R.nextRound = function (S) {
    if (S.phase !== 'roundEnd') return false;
    snap(S);
    S.round++; S.spent = []; S.card = null; S.branch = false; S.step = 0; S.mid = -1;
    S.phase = S.round >= 4 ? 'over' : 'play';
    return true;
  };

  // Save: the sheet as JSON (undo history kept, so a reload can still undo). load() checks the shape and returns null when bad.
  R.save = function (S) { return JSON.stringify(S); };
  R.load = function (txt) {
    try {
      var S = typeof txt === 'string' ? JSON.parse(txt) : txt;
      if (!S || S.v !== 1 || S.map !== R.MAP_V || !Array.isArray(S.lines) || S.lines.length !== 4 || !Array.isArray(S.order) || S.order.length !== 4) return null;
      var ok = S.lines.every(function (L) { return Array.isArray(L) && L.every(function (id) { return MAP.links[id]; }); });
      if (!ok || !(S.round >= 0 && S.round <= 4) || ['play', 'roundEnd', 'over'].indexOf(S.phase) < 0) return null;
      if (!Array.isArray(S.spent) || !S.spent.every(function (id) { return R.card(id); })) return null;
      if (!Array.isArray(S.hist)) S.hist = [];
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
  R.newHost = function (rng) { return { v: 1, round: 0, deck: R.newDeck(rng), n: 0, over: false }; };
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
    H.round++; H.n = 0; H.deck = R.newDeck(rng);
    if (H.round >= 4) H.over = true;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
