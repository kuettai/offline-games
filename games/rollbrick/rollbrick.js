// Roll Brick logic (no DOM): a 1 x 1 x 2 brick tips over on a tile floor seen from above.
// It falls when any part is off the floor, or when it stands upright on a fragile tile.
// Finish by standing it upright on the hole. Switches open (and close) bridges.
// solve() is a breadth-first search over (place, pose, bridges), so par is the fewest moves.
// make() builds a level from a seed: islands joined by bridges, then a hill climb removes,
// adds and cracks tiles while the par goes up. The 60 levels are written once by
// tools/rollbrick-levels.js into rollbrick-levels.js; the Daily is made from the date.
//
// Tiles (one character a cell):
//   .  nothing (a gap)       #  floor            G  the hole (stand on it to finish)
//   F  fragile: breaks under an upright brick
//   a  b  round switch of bridge group 1 / 2: any part of the brick presses it
//   A  B  cross switch of group 1 / 2: only an upright brick presses it
//   1  2  bridge of group 1 / 2: starts closed; each press of its switch opens or closes it
// A brick is { x, y, o }: o 'S' stands on (x, y); 'H' lies on (x, y) and (x + 1, y);
// 'V' lies on (x, y) and (x, y + 1).
(function (root) {
  'use strict';

  var DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  var DIR_LIST = ['U', 'D', 'L', 'R'];
  var POSES = ['S', 'H', 'V'];

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function fnv(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }

  // ---- tipping ----
  // The pose after one tip. A standing brick lies down beside itself; a lying brick either stands
  // up past its end (tipped along its length) or rolls sideways (tipped across it).
  function tip(b, d) {
    var x = b.x, y = b.y;
    if (b.o === 'S') {
      if (d === 'R') return { x: x + 1, y: y, o: 'H' };
      if (d === 'L') return { x: x - 2, y: y, o: 'H' };
      if (d === 'D') return { x: x, y: y + 1, o: 'V' };
      return { x: x, y: y - 2, o: 'V' };
    }
    if (b.o === 'H') {
      if (d === 'R') return { x: x + 2, y: y, o: 'S' };
      if (d === 'L') return { x: x - 1, y: y, o: 'S' };
      if (d === 'D') return { x: x, y: y + 1, o: 'H' };
      return { x: x, y: y - 1, o: 'H' };
    }
    if (d === 'D') return { x: x, y: y + 2, o: 'S' };
    if (d === 'U') return { x: x, y: y - 1, o: 'S' };
    if (d === 'R') return { x: x + 1, y: y, o: 'V' };
    return { x: x - 1, y: y, o: 'V' };
  }
  // The cells a brick covers.
  function cells(b) {
    if (b.o === 'S') return [[b.x, b.y]];
    if (b.o === 'H') return [[b.x, b.y], [b.x + 1, b.y]];
    return [[b.x, b.y], [b.x, b.y + 1]];
  }

  // ---- a level ----
  // { rows: ['..##', ...], start: [x, y], par, idea, num | day }
  function grid(lv) {
    var h = lv.rows.length, w = lv.rows[0].length, c = [];
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) c.push(lv.rows[y].charAt(x));
    return { w: w, h: h, c: c };
  }
  function at(g, x, y) { return x < 0 || y < 0 || x >= g.w || y >= g.h ? '.' : g.c[y * g.w + x]; }
  function group(ch) { return ch === 'a' || ch === 'A' || ch === '1' ? 0 : ch === 'b' || ch === 'B' || ch === '2' ? 1 : -1; }
  function isBridge(ch) { return ch === '1' || ch === '2'; }
  // Can this cell hold the brick now (mask: bit g set = bridge group g is open)?
  function solid(ch, mask) {
    if (ch === '.') return false;
    if (isBridge(ch)) return !!(mask & (1 << group(ch)));
    return true;
  }

  // One move. state = { b, mask }. Returns { b, mask, fell, why, won, toggled: [groups] }.
  // Order: the brick lands (a part over a gap or a closed bridge: it falls; upright on a fragile
  // tile: it breaks), then the switches under it work, then a bridge that closed under it drops it.
  function move(g, state, d) {
    var nb = tip(state.b, d), cs = cells(nb), mask = state.mask, i, ch;
    var out = { b: nb, mask: mask, fell: false, why: '', won: false, toggled: [] };
    for (i = 0; i < cs.length; i++) {
      if (!solid(at(g, cs[i][0], cs[i][1]), mask)) { out.fell = true; out.why = 'edge'; return out; }
    }
    if (nb.o === 'S' && at(g, nb.x, nb.y) === 'F') { out.fell = true; out.why = 'fragile'; return out; }
    for (i = 0; i < cs.length; i++) {
      ch = at(g, cs[i][0], cs[i][1]);
      if (ch === 'a' || ch === 'b' || ((ch === 'A' || ch === 'B') && nb.o === 'S')) {
        mask ^= 1 << group(ch); out.toggled.push(group(ch));
      }
    }
    out.mask = mask;
    for (i = 0; i < cs.length; i++) {
      if (!solid(at(g, cs[i][0], cs[i][1]), mask)) { out.fell = true; out.why = 'bridge'; return out; }
    }
    out.won = nb.o === 'S' && at(g, nb.x, nb.y) === 'G';
    return out;
  }
  function startState(lv) { return { b: { x: lv.start[0], y: lv.start[1], o: 'S' }, mask: 0 }; }
  // Play a string of moves. Returns { state, n (moves made), fell, won, at (index of the bad move or -1) }.
  function play(lv, moves) {
    var g = grid(lv), st = startState(lv);
    for (var i = 0; i < moves.length; i++) {
      var r = move(g, st, moves.charAt(i));
      if (r.fell) return { state: st, n: i, fell: true, won: false, at: i, why: r.why };
      st = { b: r.b, mask: r.mask };
      if (r.won) return { state: st, n: i + 1, fell: false, won: true, at: i + 1 < moves.length ? i + 1 : -1 };
    }
    return { state: st, n: moves.length, fell: false, won: false, at: -1 };
  }

  // ---- solver: breadth-first, so the first path found is a shortest one ----
  // opts.noFragile: F counts as plain floor (to see whether the fragile tiles matter).
  // Returns { par, path, seen } or null. With opts.cover it also returns cover: the cells any
  // reachable brick ever stands or lies on.
  function solve(lv, opts) {
    opts = opts || {};
    var g = grid(lv);
    if (opts.noFragile) g.c = g.c.map(function (ch) { return ch === 'F' ? '#' : ch; });
    var W = g.w, H = g.h, N = W * H * 3 * 4;
    var prev = new Int32Array(N).fill(-2), pdir = new Uint8Array(N);
    var key = function (b, m) { return ((b.y * W + b.x) * 3 + POSES.indexOf(b.o)) * 4 + m; };
    var unkey = function (k) {
      var m = k & 3, r = k >> 2, o = POSES[r % 3], p = (r - r % 3) / 3;
      return { b: { x: p % W, y: (p - p % W) / W, o: o }, mask: m };
    };
    var s0 = startState(lv), k0 = key(s0.b, 0), q = [k0], qi = 0, found = -1, cover = opts.cover ? new Uint8Array(W * H) : null;
    prev[k0] = -1;
    if (cover) cover[s0.b.y * W + s0.b.x] = 1;
    while (qi < q.length) {
      var k = q[qi++], s = unkey(k);
      for (var di = 0; di < 4; di++) {
        var r = move(g, s, DIR_LIST[di]);
        if (r.fell) continue;
        var nk = key(r.b, r.mask);
        if (prev[nk] !== -2) continue;
        prev[nk] = k; pdir[nk] = di;
        if (cover) cells(r.b).forEach(function (c) { cover[c[1] * W + c[0]] = 1; });
        if (r.won) { if (found < 0) found = nk; if (!cover) { qi = q.length; break; } continue; }
        q.push(nk);
      }
    }
    var res = { seen: q.length, cover: cover };
    if (found < 0) { if (!cover) return null; res.par = -1; return res; }
    var path = '';
    for (var at2 = found; prev[at2] !== -1; at2 = prev[at2]) path = DIR_LIST[pdir[at2]] + path;
    res.par = path.length; res.path = path;
    return res;
  }

  // ---- generator ----
  // spec: { w, h, idea: plain | fragile | soft | heavy | two | all, iters, parMax }. Returns a level or null.
  // Switch ideas: the floor is cut into islands by gap columns; each gap has a bridge (1-2 cells)
  // and the island before it has that bridge's switch. Start on the first island, the hole on the last.
  function make(seed, spec) {
    var rnd = mulberry32(seed >>> 0), W = spec.w, H = spec.h, idea = spec.idea;
    var ri = function (n) { return Math.floor(rnd() * n); };
    var groups = idea === 'soft' || idea === 'heavy' ? 1 : idea === 'two' || idea === 'all' ? 2 : 0;
    var fragile = idea === 'fragile' || idea === 'all';
    var c = [], x, y, i;
    for (i = 0; i < W * H; i++) c.push('#');
    // Islands: columns [x0, x1) each, with one gap column between.
    var islands = [], gaps = [];
    if (groups) {
      // Each island at least 2 wide; the rest of the width goes to random islands.
      var cut = [], left = W - groups - 2 * (groups + 1);
      for (i = 0; i <= groups; i++) cut.push(2);
      for (; left > 0; left--) cut[ri(groups + 1)]++;
      var cx = 0;
      for (i = 0; i <= groups; i++) {
        islands.push([cx, cx + cut[i]]); cx += cut[i];
        if (i < groups) { gaps.push(cx); cx++; }
      }
      gaps.forEach(function (gx, gi) {
        for (y = 0; y < H; y++) c[y * W + gx] = '.';
        var by = ri(H), two = rnd() < 0.4 && by + 1 < H;
        c[by * W + gx] = String(gi + 1);
        if (two) c[(by + 1) * W + gx] = String(gi + 1);
      });
    } else islands.push([0, W]);
    var inIsland = function (k, xx) { return xx >= islands[k][0] && xx < islands[k][1]; };
    var pick = function (k) { var a = islands[k]; return [a[0] + ri(a[1] - a[0]), ri(H)]; };
    var start = pick(0), goal, sw = [];
    do { goal = pick(islands.length - 1); } while (goal[0] === start[0] && goal[1] === start[1]);
    c[goal[1] * W + goal[0]] = 'G';
    for (i = 0; i < groups; i++) {
      var heavy = idea === 'heavy' || ((idea === 'two' || idea === 'all') && i === 1 && rnd() < 0.7);
      var p;
      do { p = pick(i); } while ((p[0] === start[0] && p[1] === start[1]) || c[p[1] * W + p[0]] !== '#');
      c[p[1] * W + p[0]] = heavy ? (i ? 'B' : 'A') : (i ? 'b' : 'a');
      sw.push(p);
    }
    var lvOf = function (cc, st) {
      var rows = [];
      for (var yy = 0; yy < H; yy++) rows.push(cc.slice(yy * W, yy * W + W).join(''));
      return { rows: rows, start: st };
    };
    var score = function (cc, st) {
      var lv = lvOf(cc, st), r = solve(lv);
      if (!r || (spec.parMax && r.par > spec.parMax)) return null;
      var floor = 0, nf = 0;
      for (var j = 0; j < cc.length; j++) { if (cc[j] !== '.') floor++; if (cc[j] === 'F') nf++; }
      var s = r.par - floor * 0.03, extra = 0;
      if (fragile) {
        var r2 = solve(lv, { noFragile: true });
        extra = r2 ? r.par - r2.par : 0;
        s += extra * 1.5 - nf * 0.05;
      }
      return { s: s, par: r.par, extra: extra };
    };
    var cur = score(c, start);
    if (!cur) return null;
    var iters = spec.iters || 900;
    for (var it = 0; it < iters; it++) {
      var nc = c.slice(), ns = start, kind = rnd();
      if (kind < 0.08) {
        // move the start (on its island, onto plain floor)
        var np = pick(0);
        if (nc[np[1] * W + np[0]] !== '#') continue;
        ns = np;
      } else if (kind < 0.14) {
        // move the hole
        var gp = pick(islands.length - 1), gi2 = nc.indexOf('G');
        if (nc[gp[1] * W + gp[0]] !== '#' || (gp[0] === ns[0] && gp[1] === ns[1])) continue;
        nc[gi2] = '#'; nc[gp[1] * W + gp[0]] = 'G';
      } else if (kind < 0.2 && groups) {
        // move a switch on its island
        var si = ri(groups), sp = pick(si), old = sw[si], chs = nc[old[1] * W + old[0]];
        if (nc[sp[1] * W + sp[0]] !== '#' || (sp[0] === ns[0] && sp[1] === ns[1])) continue;
        nc[old[1] * W + old[0]] = '#'; nc[sp[1] * W + sp[0]] = chs;
        var nsw = sw.slice(); nsw[si] = sp;
        var sc0 = score(nc, ns);
        if (sc0 && sc0.s >= cur.s) { c = nc; start = ns; cur = sc0; sw = nsw; }
        continue;
      } else {
        x = ri(W); y = ri(H);
        if (gaps.indexOf(x) >= 0) continue;
        var j2 = y * W + x, ch = nc[j2];
        if (x === ns[0] && y === ns[1]) continue;
        if (ch === '#') nc[j2] = fragile && rnd() < 0.3 ? 'F' : '.';
        else if (ch === '.') nc[j2] = '#';
        else if (ch === 'F') nc[j2] = rnd() < 0.5 ? '#' : '.';
        else continue;
      }
      var sc = score(nc, ns);
      if (sc && (sc.s >= cur.s || rnd() < 0.01)) { c = nc; start = ns; cur = sc; }
    }
    if (fragile && cur.extra <= 0) return null;
    // Clean up: a tile no brick can ever reach goes; then crop to the tiles left.
    var full = solve(lvOf(c, start), { cover: true });
    for (i = 0; i < c.length; i++) if (!full.cover[i] && c[i] !== '.' ) c[i] = '.';
    var minX = W, maxX = -1, minY = H, maxY = -1;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (c[y * W + x] !== '.') {
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    var rows = [];
    for (y = minY; y <= maxY; y++) rows.push(c.slice(y * W + minX, y * W + maxX + 1).join(''));
    var lv = { rows: rows, start: [start[0] - minX, start[1] - minY], idea: idea };
    var fin = solve(lv);
    if (!fin) return null;
    lv.par = fin.par;
    return lv;
  }

  // ---- the 60 levels (rollbrick-levels.js) ----
  // Ideas, one at a time: plain floor, then fragile tiles, round switches, cross switches,
  // two bridges, and all of it.
  var PLAN = [
    { idea: 'plain', n: 10 }, { idea: 'fragile', n: 10 }, { idea: 'soft', n: 10 },
    { idea: 'heavy', n: 10 }, { idea: 'two', n: 10 }, { idea: 'all', n: 10 }
  ];
  var NEW = {
    plain: 'Tip the brick to stand it up on the hole.',
    fragile: 'New: cracked tiles. They break if the brick stands up on them. Lying down is fine.',
    soft: 'New: a round switch. Any part of the brick on it opens the bridge. Press again to close.',
    heavy: 'New: a cross switch. Only a standing brick presses it.',
    two: 'New: two bridges, each with its own switch.',
    all: 'Now everything at once.'
  };
  var LIST = root.RollBrickLevels || null;
  if (!LIST && typeof require === 'function') {
    try { LIST = require('./rollbrick-levels.js'); } catch (e) { LIST = null; }
  }
  // Stored as 'rows/rows/...|sx,sy|par|idea'.
  function decode(s, num) {
    var p = s.split('|'), xy = p[1].split(',');
    return { num: num, rows: p[0].split('/'), start: [+xy[0], +xy[1]], par: +p[2], idea: p[3] };
  }
  function encode(lv) { return lv.rows.join('/') + '|' + lv.start.join(',') + '|' + lv.par + '|' + lv.idea; }
  var LEVELS = (LIST || []).map(function (s, i) { return decode(s, i + 1); });
  var COUNT = LEVELS.length;
  function level(n) { return LEVELS[n - 1] || null; }
  // Was this level the first with its idea? (The start box then says what is new.)
  function newIdea(lv) {
    if (!lv || lv.day) return '';
    var prev = level(lv.num - 1);
    return !prev || prev.idea !== lv.idea ? NEW[lv.idea] : '';
  }

  // ---- Daily ----
  function dayKey(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  var DAILY_IDEAS = ['plain', 'fragile', 'soft', 'heavy', 'two', 'all'];
  function daily(key) {
    var h = fnv('rollbrick ' + key), idea = DAILY_IDEAS[h % DAILY_IDEAS.length];
    for (var t = 0; t < 40; t++) {
      var lv = make((h + t * 0x9e3779b1) >>> 0, { w: idea === 'two' || idea === 'all' ? 10 : 8, h: 7, idea: idea, iters: 700, parMax: 34 });
      if (lv && lv.par >= 12) { lv.day = key; return lv; }
    }
    // Never reached in practice (tested over a year of dates): fall back to a stored level.
    var f = level(1 + h % Math.max(1, COUNT));
    return { rows: f.rows, start: f.start, par: f.par, idea: f.idea, day: key };
  }

  // Stars: par or fewer moves 3; up to par + half par 2; else 1.
  function stars(moves, par) { return moves <= par ? 3 : moves <= par + Math.ceil(par / 2) ? 2 : 1; }

  // ---- saving: og.rollbrick.v1 ----
  // { v: 1, best: { "<num>": stars }, moves: { "<num>": fewest moves }, days: { "<yyyy-mm-dd>": stars },
  //   cur: null | { lv: num | 'daily', day, path: 'RRDL...', t: ms, falls }, at, paused }
  function blankSave() { return { v: 1, best: {}, moves: {}, days: {}, cur: null }; }
  function cleared(sv) { var n = 0; for (var k in sv.best) if (sv.best[k] > 0) n++; return n; }
  function unlocked(sv) {
    var top = 0;
    for (var k in sv.best) if (sv.best[k] > 0 && +k > top) top = +k;
    return Math.max(1, Math.min(COUNT, top + 1));
  }
  function readSave(raw) {
    var sv = blankSave(), o = raw, k;
    if (typeof raw === 'string') { try { o = JSON.parse(raw); } catch (e) { o = null; } }
    if (!o || typeof o !== 'object' || o.v !== 1) return sv;
    var okNum = function (n) { return n >= 1 && n <= COUNT && n === Math.floor(n); };
    if (o.best && typeof o.best === 'object') for (k in o.best) { var s = +o.best[k]; if (okNum(+k) && s >= 1 && s <= 3) sv.best[+k] = Math.floor(s); }
    if (o.moves && typeof o.moves === 'object') for (k in o.moves) { var m = +o.moves[k]; if (okNum(+k) && m >= 1 && m < 10000) sv.moves[+k] = Math.floor(m); }
    if (o.days && typeof o.days === 'object') for (k in o.days) { var d = +o.days[k]; if (/^\d{4}-\d\d-\d\d$/.test(k) && d >= 1 && d <= 3) sv.days[k] = Math.floor(d); }
    var c = o.cur;
    if (c && typeof c === 'object' && typeof c.path === 'string' && /^[UDLR]{0,2000}$/.test(c.path) &&
        (c.lv === 'daily' ? /^\d{4}-\d\d-\d\d$/.test(c.day) : okNum(+c.lv) && +c.lv <= unlocked(sv))) {
      var lv = c.lv === 'daily' ? null : level(+c.lv);
      // A Daily is checked when it is opened (making it costs a little); a level is replayed now.
      var r = lv ? play(lv, c.path) : null;
      if (!lv || (!r.fell && !r.won)) {
        sv.cur = { lv: c.lv === 'daily' ? 'daily' : +c.lv, day: c.lv === 'daily' ? c.day : undefined, path: c.path,
          t: Math.max(0, Math.min(864e5, +c.t || 0)), falls: Math.max(0, Math.floor(+c.falls || 0)) };
      }
    }
    return sv;
  }
  // A level cleared in `moves` moves: keep the best. Returns the stars for this clear.
  function clear(sv, lv, moves) {
    var s = stars(moves, lv.par);
    if (lv.day) sv.days[lv.day] = Math.max(sv.days[lv.day] || 0, s);
    else {
      sv.best[lv.num] = Math.max(sv.best[lv.num] || 0, s);
      sv.moves[lv.num] = Math.min(sv.moves[lv.num] || Infinity, moves);
    }
    return s;
  }

  var STATS = {
    id: 'rollbrick', name: 'Roll Brick', href: 'games/rollbrick/',
    fields: [{ id: 'played', label: 'Levels cleared' }, 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'all', label: 'Highest level cleared' }],
    sums: [{ key: 'moves', label: 'Moves' }, { key: 'falls', label: 'Falls' }, { key: 'daily', label: 'Daily clears' }],
    dist: { key: 'stars', max: 3, label: 'Stars' }
  };

  var RollBrick = {
    DIRS: DIRS, DIR_LIST: DIR_LIST, PLAN: PLAN, NEW: NEW, LEVELS: LEVELS, COUNT: COUNT, STATS: STATS,
    mulberry32: mulberry32, fnv: fnv, tip: tip, cells: cells, grid: grid, at: at, solid: solid, move: move,
    startState: startState, play: play, solve: solve, make: make, decode: decode, encode: encode,
    level: level, newIdea: newIdea, dayKey: dayKey, daily: daily, stars: stars,
    blankSave: blankSave, readSave: readSave, clear: clear, cleared: cleared, unlocked: unlocked
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RollBrick;
  else root.RollBrick = RollBrick;
})(this);
