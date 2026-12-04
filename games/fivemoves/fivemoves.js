// Five Moves rules, no DOM. Two players on one device, five move cards.
// Board: 25 squares, index = row * 5 + col. Row 0 is Player 2's back row (top),
// row 4 is Player 1's (bottom). A square holds '' or one piece:
//   'a' Player 1 pawn, 'A' Player 1 leader, 'b' Player 2 pawn, 'B' Player 2 leader.
// (Ids keep the old words: isMaster, TEMPLE, reason 'master' / 'temple'.)
// Each leader starts on its home square: square 22 (Player 1) and 2 (Player 2).
// A card's moves are [dx, dy] from its owner's side: dx > 0 = to the owner's right,
// dy > 0 = forward (away from the owner). Player 2 sees the board turned round,
// so its moves are mirrored on the board.
// Deal code 'U-nnnnn' (00000-99999): mulberry32(seed) shuffles the 16 cards; the
// first two go to Player 1, the next two to Player 2, the fifth is the spare.
// The spare card's mark says who starts (circle = Player 1, triangle = Player 2).
// State is plain JSON (saved by the UI, used by the tests).
(function (root) {
  'use strict';
  // Our own deck. 8 cards are the same on both sides; 4 pairs are mirror images.
  // who: the mark printed on the card (1 = circle, 2 = triangle); half of each.
  var CARDS = [
    { id: 'lantern', name: 'Lantern', who: 1, m: [[-1, 0], [1, 0], [0, 1]] },
    { id: 'hammer', name: 'Hammer', who: 2, m: [[-1, 1], [0, 1], [1, 1]] },
    { id: 'bridge', name: 'Bridge', who: 1, m: [[-2, 0], [2, 0], [0, -1]] },
    { id: 'snowflake', name: 'Snowflake', who: 2, m: [[-1, 1], [1, 1], [-1, -1], [1, -1]] },
    { id: 'comet', name: 'Comet', who: 1, m: [[0, 2], [-1, -1], [1, -1]] },
    { id: 'kite', name: 'Kite', who: 2, m: [[0, 1], [-1, -1], [1, -1]] },
    { id: 'ladder', name: 'Ladder', who: 2, m: [[0, 2], [0, 1], [0, -1]] },
    { id: 'umbrella', name: 'Umbrella', who: 1, m: [[-1, 1], [1, 1], [0, -1]] },
    { id: 'gale', name: 'Gale', who: 1, m: [[-2, 0], [-1, 1], [1, 0]] },
    { id: 'breeze', name: 'Breeze', who: 2, m: [[2, 0], [1, 1], [-1, 0]] },
    { id: 'key', name: 'Key', who: 2, m: [[-1, 1], [-1, -1], [1, 0]] },
    { id: 'saw', name: 'Saw', who: 1, m: [[1, 1], [1, -1], [-1, 0]] },
    { id: 'flag', name: 'Flag', who: 1, m: [[-1, 0], [0, 1], [0, -1]] },
    { id: 'sail', name: 'Sail', who: 2, m: [[1, 0], [0, 1], [0, -1]] },
    { id: 'feather', name: 'Feather', who: 2, m: [[-2, 1], [-1, 0], [1, -1]] },
    { id: 'quill', name: 'Quill', who: 1, m: [[2, 1], [1, 0], [-1, -1]] }
  ];
  var BY_ID = {};
  CARDS.forEach(function (c) { BY_ID[c.id] = c; });
  var TEMPLE = { 1: 22, 2: 2 };
  var START = 'bbBbb' + '.....' + '.....' + '.....' + 'aaAaa';
  var CODE_RE = /^\s*U\s*[-\s#]?\s*(\d{1,5})\s*$/i;

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pad5(n) { var s = String(n); while (s.length < 5) s = '0' + s; return s; }
  function code(seed) { return 'U-' + pad5(seed); }
  function parseCode(text) {
    var m = CODE_RE.exec(String(text == null ? '' : text));
    return m ? +m[1] : null;
  }
  function randomSeed(rnd) { return Math.floor((rnd || Math.random)() * 100000) % 100000; }

  // seed -> { p1: [id, id], p2: [id, id], spare: id, first: 1|2 }
  function deal(seed) {
    var r = mulberry32((seed * 2654435761) >>> 0), ids = CARDS.map(function (c) { return c.id; });
    for (var i = ids.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1)), t = ids[i]; ids[i] = ids[j]; ids[j] = t;
    }
    return { p1: [ids[0], ids[1]], p2: [ids[2], ids[3]], spare: ids[4], first: BY_ID[ids[4]].who };
  }

  function owner(p) { return p ? (p === 'a' || p === 'A' ? 1 : 2) : 0; }
  function isMaster(p) { return p === 'A' || p === 'B'; }
  function other(s) { return s === 1 ? 2 : 1; }

  function create(seed) {
    seed = seed == null ? randomSeed() : (+seed >>> 0) % 100000;
    var d = deal(seed);
    return {
      seed: seed, code: code(seed), board: START.split('').map(function (c) { return c === '.' ? '' : c; }),
      hands: { 1: d.p1.slice(), 2: d.p2.slice() }, spare: d.spare, turn: d.first, first: d.first,
      moves: [], result: null
    };
  }

  // One card move [dx, dy] for `side` from square i -> target square, or -1 off the board.
  function step(i, side, mv) {
    var r = Math.floor(i / 5), c = i % 5;
    var rr = side === 1 ? r - mv[1] : r + mv[1], cc = side === 1 ? c + mv[0] : c - mv[0];
    return rr >= 0 && rr < 5 && cc >= 0 && cc < 5 ? rr * 5 + cc : -1;
  }
  // Squares the piece on i can reach with card `id` (any owner's piece, ignoring whose turn).
  function reach(board, i, id) {
    var p = board[i], s = owner(p), out = [], card = BY_ID[id];
    if (!p || !card) return out;
    card.m.forEach(function (mv) {
      var t = step(i, s, mv);
      if (t >= 0 && owner(board[t]) !== s && out.indexOf(t) < 0) out.push(t);
    });
    return out;
  }
  // Targets for the player to move: card in hand slot 0/1, piece on i.
  function targets(st, slot, i) {
    if (st.result || owner(st.board[i]) !== st.turn) return [];
    var id = st.hands[st.turn][slot];
    return id ? reach(st.board, i, id) : [];
  }
  // Every legal move for the player to move: [{ slot, f, t }].
  function legal(st) {
    var out = [];
    if (st.result) return out;
    for (var slot = 0; slot < 2; slot++) {
      for (var i = 0; i < 25; i++) {
        targets(st, slot, i).forEach(function (t) { out.push({ slot: slot, f: i, t: t }); });
      }
    }
    return out;
  }
  function canMove(st) { return legal(st).length > 0; }

  // The used card goes to the middle; the mover takes the old spare into the same slot.
  function swap(st, side, slot) {
    var used = st.hands[side][slot];
    st.hands[side][slot] = st.spare;
    st.spare = used;
    return used;
  }

  // Play card `slot` moving f -> t. Returns the move, or null when it is not legal.
  function move(st, slot, f, t) {
    if (st.result || (slot !== 0 && slot !== 1)) return null;
    if (targets(st, slot, f).indexOf(t) < 0) return null;
    var side = st.turn, p = st.board[f], x = st.board[t];
    st.board[t] = p; st.board[f] = '';
    var card = swap(st, side, slot);
    var m = { side: side, slot: slot, card: card, f: f, t: t, p: p, x: x };
    st.moves.push(m);
    if (x && isMaster(x)) st.result = { winner: side, reason: 'master' };
    else if (isMaster(p) && t === TEMPLE[other(side)]) st.result = { winner: side, reason: 'temple' };
    st.turn = other(side);
    return m;
  }
  // Only when no piece can move with either card: give a card away without moving.
  function pass(st, slot) {
    if (st.result || (slot !== 0 && slot !== 1) || canMove(st)) return null;
    var side = st.turn, card = swap(st, side, slot);
    var m = { side: side, slot: slot, card: card, pass: true };
    st.moves.push(m);
    st.turn = other(side);
    return m;
  }
  function undo(st) {
    var m = st.moves.pop();
    if (!m) return false;
    // Put the card back in the hand and the hand's new card back in the middle.
    st.spare = st.hands[m.side][m.slot];
    st.hands[m.side][m.slot] = m.card;
    if (!m.pass) { st.board[m.f] = m.p; st.board[m.t] = m.x; }
    st.turn = m.side;
    st.result = null;
    return true;
  }
  function resign(st, side) {
    if (st.result) return false;
    st.result = { winner: other(side), reason: 'resign' };
    return true;
  }
  function agreeDraw(st) {
    if (st.result) return false;
    st.result = { winner: 0, reason: 'agreed' };
    return true;
  }

  // Saved form: [slot, f, t] per move, [slot] for a pass.
  function record(st) { return st.moves.map(function (m) { return m.pass ? [m.slot] : [m.slot, m.f, m.t]; }); }
  // Rebuild a game from its seed and saved moves. Stops at the first bad move.
  function replay(seed, list) {
    var st = create(seed);
    (list || []).every(function (m) {
      if (!Array.isArray(m)) return false;
      return m.length === 1 ? !!pass(st, m[0]) : !!move(st, m[0], m[1], m[2]);
    });
    return st;
  }

  // For the stats page (the integrator copies this into js/stats.js).
  var STATS = {
    id: 'fivemoves', name: 'Five Moves', href: 'games/fivemoves/',
    fields: ['played'],
    best: 'score', levels: [{ id: 'all', label: 'Longest game (moves)' }],
    sums: [{ key: 'p1', label: 'Player 1 wins' }, { key: 'p2', label: 'Player 2 wins' }, { key: 'draws', label: 'Draws' }]
  };

  var FiveMoves = {
    CARDS: CARDS, card: function (id) { return BY_ID[id] || null; }, TEMPLE: TEMPLE, STATS: STATS,
    mulberry32: mulberry32, code: code, parseCode: parseCode, randomSeed: randomSeed, deal: deal,
    owner: owner, isMaster: isMaster, other: other, create: create, step: step, reach: reach,
    targets: targets, legal: legal, canMove: canMove, move: move, pass: pass, undo: undo,
    resign: resign, agreeDraw: agreeDraw, record: record, replay: replay
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = FiveMoves;
  else root.FiveMoves = FiveMoves;
})(typeof window !== 'undefined' ? window : globalThis);
