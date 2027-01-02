// Chinese Chess openings: the logic, no DOM (tested in tests/logic-xiangqi-openings.test.js).
// Reads the lines in data/openings.js and the rules in xiangqi.js. Notation, the board after n moves, the marks of
// one step, an arrow's route (a horse bends through its leg), every mark checked against the rules, and the save.
(function (root) {
  'use strict';
  var X = root.Xiangqi || (typeof require === 'function' ? require('./xiangqi.js') : null);
  var LIST = root.XiangqiOpeningsData || (typeof require === 'function' ? require('./data/openings.js') : []);
  var FILES = 'abcdefghi';
  var ZHN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  var ZHP = { r: { k: '帥', a: '仕', b: '相', n: '馬', r: '車', c: '炮', p: '兵' }, b: { k: '將', a: '士', b: '象', n: '馬', r: '車', c: '炮', p: '卒' } };
  var WXF = { k: 'K', a: 'A', b: 'E', n: 'H', r: 'R', c: 'C', p: 'P' };
  var KEY = 'og.xiangqi.openings';

  // 'e2' -> cell index (row 0 is Black's back row, rank 9); and back.
  function sq(s) { return (9 - +s.slice(1)) * 9 + FILES.indexOf(s[0]); }
  function name(i) { return FILES[i % 9] + (9 - Math.floor(i / 9)); }
  function mv(m) { return [sq(m.slice(0, 2)), sq(m.slice(2))]; }
  function byId(id) { return LIST.filter(function (o) { return o.id === id; })[0] || null; }

  // Traditional notation of the move f -> t on `board` (90 cells). { zh: '炮二平五', wxf: 'C2=5' }.
  // Two like pieces on one file: 前 (the one nearer the other side) / 後, WXF + / - in place of the file
  // (前炮平五 = C+=5). Three soldiers on a file: 前 / 中 / 後 (WXF + / . / -).
  // shortcut: soldiers on two files with two or more each (a WXF file digit after 前) are not named; no line needs it.
  function notation(board, f, t) {
    var p = board[f], s = X.side(p), k = p.toLowerCase();
    var ff = f % 9, tf = t % 9, fr = Math.floor(f / 9), tr = Math.floor(t / 9);
    var num = function (file) { return s === 'r' ? 9 - file : file + 1; };
    var digit = function (n) { return s === 'r' ? ZHN[n] : String(n); };
    var fwd = s === 'r' ? fr - tr : tr - fr, op, n;
    if (fr === tr) { op = '平'; n = num(tf); }
    else {
      op = fwd > 0 ? '進' : '退';
      n = (k === 'n' || k === 'b' || k === 'a') ? num(tf) : Math.abs(fwd);
    }
    var sym = { '平': '=', '進': '+', '退': '-' }[op];
    // like pieces on the same file, front first (front = nearer the other side)
    var same = [];
    for (var r = 0; r < 10; r++) if (board[r * 9 + ff] === p) same.push(r);
    if (s === 'b') same.reverse();
    var head = ZHP[s][k] + digit(num(ff)), whead = WXF[k] + num(ff);
    if (same.length > 1) {
      var at = same.indexOf(fr), tags = same.length === 2 ? ['前', '後'] : ['前', '中', '後'], wt = same.length === 2 ? ['+', '-'] : ['+', '.', '-'];
      head = tags[at] + ZHP[s][k]; whead = WXF[k] + wt[at];
    }
    return { zh: head + op + digit(n), wxf: whead + sym + n };
  }
  // Every move of a line with its notation: [{ f, t, zh, wxf, side }]
  function notes(o) {
    var b = X.create().board, out = [];
    o.moves.forEach(function (m) {
      var ft = mv(m), n = notation(b, ft[0], ft[1]);
      n.f = ft[0]; n.t = ft[1]; n.side = X.side(b[ft[0]]); out.push(n);
      b[ft[1]] = b[ft[0]]; b[ft[0]] = '';
    });
    return out;
  }
  // The game state after the first n moves of the line (null if a move is not legal).
  function stateAt(o, n) {
    var st = X.create();
    for (var i = 0; i < n; i++) { var ft = mv(o.moves[i]); if (!X.move(st, ft[0], ft[1])) return null; }
    return st;
  }
  // Marks of step k as cell indices: { at, say, lit: [], dots: [], arrows: [[f, t, kind]], last: [f, t] | null }
  function marks(o, k) {
    var s = o.steps[k], m = o.moves[s.at - 1];
    return {
      at: s.at, say: s.say,
      lit: (s.lit || []).map(sq), dots: (s.dots || []).map(sq),
      arrows: (s.arrows || []).map(function (a) { return [sq(a[0]), sq(a[1]), a[2]]; }),
      last: m ? mv(m) : null
    };
  }
  // An arrow's points in the 90 x 100 board box, ends trimmed off the discs. A horse bends through its leg.
  // view(i) maps a cell to the cell it is drawn on (89 - i when the board is turned).
  function route(board, a, view) {
    view = view || function (i) { return i; };
    var f = a[0], t = a[1], p = (board[f] || board[t] || '').toLowerCase();
    var xy = function (i) { var v = view(i); return [5 + 10 * (v % 9), 5 + 10 * Math.floor(v / 9)]; };
    var pts = [xy(f)], dr = Math.floor(t / 9) - Math.floor(f / 9), dc = t % 9 - f % 9;
    if (p === 'n' && Math.abs(dr) + Math.abs(dc) === 3) pts.push(xy(Math.abs(dr) === 2 ? f + 9 * Math.sign(dr) : f + Math.sign(dc)));
    pts.push(xy(t));
    var cut = function (p0, p1, d) { var L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); return [p0[0] + (p1[0] - p0[0]) * d / L, p0[1] + (p1[1] - p0[1]) * d / L]; };
    var n = pts.length;
    pts[0] = cut(pts[0], pts[1], 3.2);
    pts[n - 1] = cut(pts[n - 1], pts[n - 2], 4.4);
    return pts;
  }
  // Every problem with one opening, checked with the rules: [] when all is well.
  function check(o) {
    var bad = [], st = X.create(), boards = [st.board.slice()];
    o.moves.forEach(function (m, i) {
      var ft = mv(m);
      if (st.turn !== (i % 2 ? 'b' : 'r')) bad.push('move ' + (i + 1) + ': wrong side');
      if (!X.move(st, ft[0], ft[1])) bad.push('move ' + (i + 1) + ' ' + m + ' is not legal');
      boards.push(st.board.slice());
    });
    if (o.side !== 'r' && o.side !== 'b') bad.push('side');
    if (o.side === 'b' && o.moves.length < 2) bad.push('a defence needs Black\u2019s answer');
    o.steps.forEach(function (s, k) {
      var b = boards[s.at], w = 'step ' + (k + 1) + ': ';
      if (!b || s.at < 1) { bad.push(w + 'at ' + s.at); return; }
      if (k && s.at < o.steps[k - 1].at) bad.push(w + 'goes back in the line');
      if (!s.say || s.say.split(/\s+/).length > 14) bad.push(w + 'sentence empty or over 14 words');
      (s.lit || []).forEach(function (q) { if (!b[sq(q)]) bad.push(w + 'lit ' + q + ' is empty'); });
      (s.dots || []).forEach(function (q) { if (sq(q) < 0 || sq(q) > 89 || !/^[a-i][0-9]$/.test(q)) bad.push(w + 'dot ' + q); });
      (s.arrows || []).forEach(function (a) {
        var f = sq(a[0]), t = sq(a[1]), p = b[f], q = b[t];
        if (a[2] === 'look') { if (!q) bad.push(w + 'look at empty ' + a[1]); return; }
        if (a[2] === 'path' && !p) { if (o.moves[s.at - 1] !== a[0] + a[1]) bad.push(w + 'path ' + a[0] + a[1] + ' from empty, not the last move'); return; }
        if (!p) { bad.push(w + 'arrow from empty ' + a[0]); return; }
        var sd = X.side(p), bb = b.slice();
        if (a[2] === 'hit') { if (!q || X.side(q) === sd) bad.push(w + 'hit ' + a[1] + ' is not an enemy piece'); }
        else if (a[2] === 'guard') { if (X.side(q) !== sd) bad.push(w + 'guard ' + a[1] + ' is not its own piece'); bb[t] = sd === 'r' ? 'p' : 'P'; }
        else if (a[2] === 'path') { if (q) bad.push(w + 'path onto a piece ' + a[1]); }
        else { bad.push(w + 'kind ' + a[2]); return; }
        if (X.pseudo(bb, f).indexOf(t) < 0) bad.push(w + a.join(' ') + ' is not a move of that piece');
      });
    });
    return bad;
  }
  // The save: { v: 1, seen: { id: 1 } }; anything else reads as nothing seen. Unknown ids are dropped.
  function clean(raw) {
    var out = { v: 1, seen: {} };
    if (raw && typeof raw === 'object' && raw.seen && typeof raw.seen === 'object') {
      Object.keys(raw.seen).forEach(function (id) { if (raw.seen[id] && byId(id)) out.seen[id] = 1; });
    }
    return out;
  }
  // Your side's moves in Try it: the indices of the line that you play.
  function yours(o) { var out = []; o.moves.forEach(function (m, i) { if ((i % 2 ? 'b' : 'r') === o.side) out.push(i); }); return out; }
  // Play from here: the game's move list ([[f, t]...]) and your side.
  function start(o) { return { moves: o.moves.map(mv), you: o.side }; }

  var api = { LIST: LIST, KEY: KEY, sq: sq, name: name, mv: mv, byId: byId, notation: notation, notes: notes, stateAt: stateAt,
    marks: marks, route: route, check: check, clean: clean, yours: yours, start: start };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.XiangqiOpenings = api;
})(this);
