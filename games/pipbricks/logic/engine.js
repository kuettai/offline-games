// Pip Bricks rules. Pure logic (no DOM, no timers, no storage): the page, tests/logic-pipbricks.test.js and
// tools/pipbricks-sim.js all load it. One world is a plain object (JSON-safe, so a paused run can be saved).
// Board units: W x H = 320 x 480; the page scales them to the canvas.
(function (root) {
  'use strict';
  var E = {};
  var W = 320, H = 480, COLS = 10, PADX = 8, TOP = 34, CELL_W = (W - 2 * PADX) / COLS, CELL_H = 17, GAP = 2;
  var PAD_Y = H - 44, PAD_H = 11, BALL_R = 7, DROP_V = 105, DROP_R = 9;
  var MIN_ANGLE = 22 * Math.PI / 180;   // never flatter than this from the horizontal
  var MAX_BOUNCE = 60 * Math.PI / 180;  // the bat's edge sends the ball 60 degrees off vertical
  var POWERS = ['wide', 'multi', 'slow', 'catch', 'fire', 'life'];
  var POWER_W = { wide: 3, multi: 3, slow: 2, "catch": 2, fire: 2, life: 1 };
  var POWER_T = { wide: 15, slow: 10, "catch": 15, fire: 6 };
  var MAX_LIVES = 5, DROP_CHANCE = 0.12, MAX_DROPS = 2, STUCK_S = 10;
  E.W = W; E.H = H; E.COLS = COLS; E.CELL_W = CELL_W; E.CELL_H = CELL_H; E.TOP = TOP; E.PAD_Y = PAD_Y; E.PAD_H = PAD_H;
  E.BALL_R = BALL_R; E.DROP_R = DROP_R; E.POWERS = POWERS; E.POWER_T = POWER_T; E.MAX_LIVES = MAX_LIVES;
  E.DANGER_Y = PAD_Y - 46;   // Rising: a brick whose bottom reaches this line ends the run

  // ---- seeded random (mulberry32); the state is one integer kept on the world ----
  function rnd(s) {
    var t = (s.rng = (s.rng + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  E.rnd = rnd;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // ---- levels ----
  // A level is a list of rows, 10 chars each: '.' empty, '1'-'3' hits, 'G' gift (1 hit, always drops), 'S' steel.
  E.levelCount = function (levels) { return levels.length; };
  // Per-level feel: ball speed (units/s), its cap, bat width. Level 1 is slow with a wide bat.
  E.tune = function (n) {
    var k = Math.pow(Math.min(1, (n - 1) / 29), 0.55);
    return { speed: Math.round(206 + 150 * k), cap: Math.round(262 + 200 * k), bat: Math.round(n <= 3 ? 84 : 74 - 16 * k) };
  };
  E.RISE_TUNE = { speed: 236, cap: 330, bat: 70 };

  function brickAt(col, row, ch) {
    var kind = ch === 'S' ? 's' : ch === 'G' ? 'g' : 'n', hp = kind === 'n' ? +ch : 1;
    return { x: PADX + col * CELL_W + GAP / 2, y: TOP + row * CELL_H + GAP / 2, w: CELL_W - GAP, h: CELL_H - GAP,
      hp: kind === 's' ? 0 : hp, max: kind === 's' ? 0 : hp, kind: kind, c: row % 6, row: row };
  }
  E.parseLevel = function (rows) {
    var out = [];
    rows.forEach(function (r, ri) {
      for (var c = 0; c < COLS; c++) { var ch = r.charAt(c) || '.'; if (ch !== '.' && ch !== ' ') out.push(brickAt(c, ri, ch)); }
    });
    return out;
  };

  function heldBall(s, off) { return { x: s.pad.x + off, y: PAD_Y - BALL_R - 0.5, vx: 0, vy: 0, r: BALL_R, held: true, off: off }; }

  // newGame('levels', n, seed, levels) or newGame('rise', 0, seed)
  E.newGame = function (mode, n, seed, levels) {
    var tu = mode === 'rise' ? E.RISE_TUNE : E.tune(n);
    var s = { v: 1, mode: mode, level: mode === 'rise' ? 0 : n, rng: (seed >>> 0) || 1, t: 0,
      pad: { x: W / 2, w: tu.bat, base: tu.bat }, speed: tu.speed, base: tu.speed, cap: tu.cap,
      bricks: [], balls: [], drops: [], fx: [], lives: 3, score: 0, broken: 0, lost: 0,
      timers: { wide: 0, slow: 0, "catch": 0, fire: 0 }, idle: 0, over: false, won: false, launched: false, hits: 0 };
    if (mode === 'rise') {
      s.rise = { gap: 8.5, next: 8.5, rows: 0 };
      for (var i = 0; i < 4; i++) riseRow(s, i === 3);
    } else {
      s.bricks = E.parseLevel(levels[n - 1]);
    }
    s.balls.push(heldBall(s, mode === 'levels' && n <= 3 ? 0 : (rnd(s) - 0.5) * s.pad.w * 0.5));
    return s;
  };

  // ---- Rising mode: push every brick down a row and add a fresh row at the top ----
  function riseRow(s, quiet) {
    s.bricks.forEach(function (b) { b.y += CELL_H; b.row++; });
    var r = s.rise.rows++, lvl = Math.min(1, r / 40), fill = 0.55 + 0.3 * lvl, row = [];
    for (var c = 0; c < COLS; c++) {
      if (rnd(s) > fill) continue;
      var u = rnd(s), ch = '1';
      if (u < 0.05) ch = 'G';
      else if (u < 0.05 + 0.35 * lvl) ch = '2';
      else if (u < 0.05 + 0.35 * lvl + 0.12 * lvl) ch = '3';
      else if (r > 10 && u > 0.975) ch = 'S';
      var b = brickAt(c, 0, ch); b.c = r % 6; row.push(b);
    }
    if (!row.length) { var b0 = brickAt(Math.floor(rnd(s) * COLS), 0, '1'); b0.c = r % 6; row.push(b0); }
    s.bricks = s.bricks.concat(row);
    if (!quiet) fx(s, 'rise', W / 2, TOP, 0.45);
  }
  E.riseRow = riseRow;
  // Rising: lowest brick bottom (y), for the danger line.
  E.lowest = function (s) {
    var m = 0;
    s.bricks.forEach(function (b) { if (b.kind !== 's' && b.y + b.h > m) m = b.y + b.h; });
    return m;
  };

  // ---- fx events: the UI draws them, the rules never read them back ----
  function fx(s, type, x, y, life, extra) {
    var f = { type: type, x: x, y: y, t: life, life: life };
    if (extra) for (var k in extra) f[k] = extra[k];
    s.fx.push(f);
    if (s.fx.length > 48) s.fx.shift();
  }
  function ageFx(s, dt) {
    for (var i = s.fx.length - 1; i >= 0; i--) { s.fx[i].t -= dt; if (s.fx[i].t <= 0) s.fx.splice(i, 1); }
  }

  // ---- speed and angles ----
  function curSpeed(s) { return s.speed * (s.timers.slow > 0 ? 0.68 : 1); }
  E.curSpeed = curSpeed;
  // Keep speed exact and the angle at least MIN_ANGLE from the horizontal.
  function fixAngle(b, sp) {
    var a = Math.atan2(b.vy, b.vx), lim = MIN_ANGLE;
    var fromH = Math.abs(Math.atan2(Math.abs(b.vy), Math.abs(b.vx)));
    if (fromH < lim) {
      var sx = b.vx < 0 ? -1 : 1, sy = b.vy < 0 ? -1 : 1;
      a = Math.atan2(sy * Math.sin(lim), sx * Math.cos(lim));
    }
    b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
    if (!isFinite(b.vx) || !isFinite(b.vy)) { b.vx = 0; b.vy = -sp; }
  }
  E.fixAngle = fixAngle;
  // Bat bounce: centre sends it straight up, the edge 60 degrees out.
  function batBounce(b, padX, padW, sp) {
    var off = clamp((b.x - padX) / (padW / 2), -1, 1), a = off * MAX_BOUNCE;
    b.vx = Math.sin(a) * sp; b.vy = -Math.cos(a) * sp;
  }
  E.batBounce = batBounce;

  function launch(s, b) {
    b.held = false;
    batBounce(b, s.pad.x, s.pad.w, curSpeed(s));
    s.launched = true;
  }

  // Circle vs box: the push-out normal, or null when they do not touch.
  function touch(bx, by, r, x, y, w, h) {
    var nx = clamp(bx, x, x + w), ny = clamp(by, y, y + h), dx = bx - nx, dy = by - ny, d2 = dx * dx + dy * dy;
    if (d2 > r * r) return null;
    if (d2 > 1e-9) { var d = Math.sqrt(d2); return { nx: dx / d, ny: dy / d, depth: r - d }; }
    // centre inside the box: push out the nearest side
    var l = bx - x, rr = x + w - bx, t = by - y, bt = y + h - by, m = Math.min(l, rr, t, bt);
    if (m === l) return { nx: -1, ny: 0, depth: l + r };
    if (m === rr) return { nx: 1, ny: 0, depth: rr + r };
    if (m === t) return { nx: 0, ny: -1, depth: t + r };
    return { nx: 0, ny: 1, depth: bt + r };
  }
  E.touch = touch;

  function hitBrick(s, br, ball) {
    if (br.kind === 's') { fx(s, 'clink', ball.x, ball.y, 0.25); return false; }
    br.hp -= ball && s.timers.fire > 0 ? br.hp : 1;
    s.idle = 0;
    if (br.hp > 0) { fx(s, 'hit', br.x + br.w / 2, br.y + br.h / 2, 0.3, { c: br.c }); return false; }
    s.bricks.splice(s.bricks.indexOf(br), 1);
    s.broken++;
    s.score += 10 * br.max + (s.mode === 'rise' ? 0 : 0);
    fx(s, 'break', br.x + br.w / 2, br.y + br.h / 2, 0.5, { c: br.c, w: br.w, h: br.h });
    var drop = br.kind === 'g' || rnd(s) < DROP_CHANCE;
    if (drop && s.drops.length < MAX_DROPS) {
      var k = pickPower(s);
      if (k) s.drops.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, k: k });
    }
    return true;
  }
  function pickPower(s) {
    var tot = 0, list = POWERS.filter(function (p) { return p !== 'life' || s.lives < MAX_LIVES; });
    list.forEach(function (p) { tot += POWER_W[p]; });
    var u = rnd(s) * tot;
    for (var i = 0; i < list.length; i++) { u -= POWER_W[list[i]]; if (u < 0) return list[i]; }
    return list[list.length - 1];
  }

  function applyPower(s, k) {
    fx(s, 'power', s.pad.x, PAD_Y, 0.7, { k: k });
    if (k === 'life') { s.lives = Math.min(MAX_LIVES, s.lives + 1); return; }
    if (k === 'multi') {
      var src = s.balls.filter(function (b) { return !b.held; })[0] || s.balls[0];
      if (!src) return;
      var sp = curSpeed(s);
      for (var i = 0; i < 2 && s.balls.length < 8; i++) {
        var a = Math.atan2(src.held ? -1 : src.vy, src.held ? 0 : src.vx) + (i ? 0.45 : -0.45);
        var nb = { x: src.x, y: src.held ? PAD_Y - 14 : src.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: BALL_R, held: false, off: 0 };
        fixAngle(nb, sp);
        if (nb.vy > 0 && src.held) nb.vy = -nb.vy;
        s.balls.push(nb);
      }
      return;
    }
    s.timers[k] = POWER_T[k];
    if (k === 'wide') s.pad.w = Math.round(s.pad.base * 1.5);
    if (k === 'slow') s.balls.forEach(function (b) { if (!b.held) fixAngle(b, curSpeed(s)); });
  }
  E.applyPower = applyPower;

  // Bricks left that must break to clear the level (steel never counts).
  E.left = function (s) { var n = 0; s.bricks.forEach(function (b) { if (b.kind !== 's') n++; }); return n; };

  function loseLife(s) {
    s.lives--; s.lost++;
    fx(s, 'lost', s.pad.x, PAD_Y, 0.8);
    s.drops = [];
    s.timers = { wide: 0, slow: 0, "catch": 0, fire: 0 };
    s.pad.w = s.pad.base;
    s.speed = s.base;
    if (s.lives <= 0) { s.over = true; s.won = false; fx(s, 'over', W / 2, H / 2, 1.2); return; }
    s.balls = [heldBall(s, 0)];
  }

  // One ball, one sub-step of dt seconds.
  function moveBall(s, b, dt) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    var r = b.r;
    if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx); fx(s, 'wall', 0, b.y, 0.15); }
    else if (b.x > W - r) { b.x = W - r; b.vx = -Math.abs(b.vx); fx(s, 'wall', W, b.y, 0.15); }
    if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy); }
    // the bat: only while the ball falls and its centre is above the bat's middle
    var p = s.pad, px = p.x - p.w / 2;
    if (b.vy > 0 && b.y < PAD_Y + PAD_H / 2) {
      var tp = touch(b.x, b.y, r, px, PAD_Y, p.w, PAD_H);
      if (tp) {
        b.y = PAD_Y - r;
        s.speed = Math.min(s.cap, s.speed * 1.012);
        s.hits++; s.idle = 0;
        if (s.timers["catch"] > 0) { b.held = true; b.off = clamp(b.x - p.x, -p.w / 2, p.w / 2); b.vx = b.vy = 0; fx(s, 'pad', b.x, PAD_Y, 0.3, { caught: true }); return; }
        batBounce(b, p.x, p.w, curSpeed(s));
        fx(s, 'pad', b.x, PAD_Y, 0.3);
        return;
      }
    }
    // bricks: bounce off the deepest one touched; fire goes straight through breakable bricks
    var best = null, bt = null;
    for (var i = 0; i < s.bricks.length; i++) {
      var br = s.bricks[i];
      if (b.x + r < br.x || b.x - r > br.x + br.w || b.y + r < br.y || b.y - r > br.y + br.h) continue;
      var t = touch(b.x, b.y, r, br.x, br.y, br.w, br.h);
      if (!t) continue;
      if (s.timers.fire > 0 && br.kind !== 's') { hitBrick(s, br, b); i--; continue; }
      if (!bt || t.depth > bt.depth) { best = br; bt = t; }
    }
    if (best) {
      b.x += bt.nx * bt.depth; b.y += bt.ny * bt.depth;
      var dot = b.vx * bt.nx + b.vy * bt.ny;
      if (dot < 0) { b.vx -= 2 * dot * bt.nx; b.vy -= 2 * dot * bt.ny; }
      fixAngle(b, curSpeed(s));
      hitBrick(s, best, b);
    }
  }

  // input: { x: where the bat should go (board units) or null, dir: -1 | 0 | 1 (keys), launch: true once }
  // padSpeed caps how fast the bat moves (units/s); a finger is fast, keys are 380.
  E.step = function (s, dt, input) {
    if (s.over || s.won) { ageFx(s, dt); return s; }
    input = input || {};
    dt = Math.min(dt, 1 / 20);
    s.t += dt;
    var p = s.pad, cap = input.padSpeed || 2400;
    if (input.dir) p.x += input.dir * 380 * dt;
    else if (typeof input.x === 'number') p.x += clamp(input.x - p.x, -cap * dt, cap * dt);
    p.x = clamp(p.x, p.w / 2, W - p.w / 2);
    // timers
    ['wide', 'slow', 'catch', 'fire'].forEach(function (k) {
      if (s.timers[k] > 0) {
        s.timers[k] = Math.max(0, s.timers[k] - dt);
        if (!s.timers[k]) {
          if (k === 'wide') { s.pad.w = s.pad.base; p.x = clamp(p.x, p.w / 2, W - p.w / 2); }
          if (k === 'slow') s.balls.forEach(function (b) { if (!b.held) fixAngle(b, curSpeed(s)); });
          if (k === 'catch') s.balls.forEach(function (b) { if (b.held && s.launched) launch(s, b); });
        }
      }
    });
    // held balls ride the bat
    var anyHeld = false;
    s.balls.forEach(function (b) {
      if (!b.held) return;
      b.off = clamp(b.off, -p.w / 2 + 2, p.w / 2 - 2);
      b.x = p.x + b.off; b.y = PAD_Y - b.r - 0.5; anyHeld = true;
    });
    if (input.launch && anyHeld) s.balls.forEach(function (b) { if (b.held) launch(s, b); });
    // move, in sub-steps of at most 3 units
    var sp = curSpeed(s), n = Math.max(1, Math.ceil(sp * dt / 3)), h = dt / n;
    for (var k = 0; k < n; k++) {
      for (var i = 0; i < s.balls.length; i++) if (!s.balls[i].held) moveBall(s, s.balls[i], h);
      if (s.mode === 'levels' && !E.left(s)) break;
    }
    // balls that fell out
    s.balls = s.balls.filter(function (b) { return b.held || b.y - b.r <= H; });
    if (!s.balls.length) loseLife(s);
    // drops
    for (var d = s.drops.length - 1; d >= 0; d--) {
      var dr = s.drops[d];
      dr.y += DROP_V * dt;
      if (dr.y + DROP_R >= PAD_Y && dr.y - DROP_R <= PAD_Y + PAD_H && Math.abs(dr.x - p.x) <= p.w / 2 + DROP_R * 0.6) {
        s.drops.splice(d, 1); applyPower(s, dr.k);
      } else if (dr.y - DROP_R > H) s.drops.splice(d, 1);
    }
    // a ball that hits nothing for a long time gets a nudge (no endless loops)
    if (s.balls.some(function (b) { return !b.held; })) {
      s.idle += dt;
      if (s.idle > STUCK_S) {
        s.idle = 0;
        s.balls.forEach(function (b) { if (b.held) return; var a = Math.atan2(b.vy, b.vx) + 0.3; b.vx = Math.cos(a); b.vy = Math.sin(a); fixAngle(b, curSpeed(s)); });
      }
    }
    // Rising rows
    if (s.mode === 'rise' && s.balls.some(function (b) { return !b.held; })) {
      s.rise.next -= dt;
      if (s.rise.next <= 0) { riseRow(s); s.rise.gap = Math.max(3.6, s.rise.gap * 0.975); s.rise.next = s.rise.gap; }
      if (E.lowest(s) >= E.DANGER_Y) { s.over = true; s.won = false; fx(s, 'over', W / 2, H / 2, 1.2); }
    }
    if (s.mode === 'levels' && !s.over && !E.left(s)) { s.won = true; s.score += 50 * s.lives; fx(s, 'win', W / 2, H / 2, 1.5); }
    ageFx(s, dt);
    return s;
  };

  // Stars for a cleared level: no life lost 3, one lost 2, else 1.
  E.stars = function (s) { return !s.won ? 0 : s.lost === 0 ? 3 : s.lost === 1 ? 2 : 1; };

  // Save helpers: a world is plain JSON; fx are dropped on save.
  E.save = function (s) { var o = JSON.parse(JSON.stringify(s)); o.fx = []; return o; };
  E.load = function (o) {
    if (!o || o.v !== 1 || !Array.isArray(o.bricks) || !Array.isArray(o.balls) || !o.pad) return null;
    o.fx = []; return o;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = E;
  else root.PipBricks = E;
})(typeof window !== 'undefined' ? window : globalThis);
