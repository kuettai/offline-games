// Snake logic (no DOM): a fixed-step game on a square grid. The UI calls
// step() every stepMs(); tests call it directly. State is plain JSON.
(function (root) {
  'use strict';
  var SIZE = 17;
  var SPEEDS = { slow: 150, normal: 100, fast: 65 };  // ms per step
  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  var OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

  function create(opts) {
    opts = opts || {};
    var n = opts.size || SIZE, y = n >> 1;
    var st = {
      size: n, wrap: !!opts.wrap, dir: 'right', queue: [],
      snake: [[3, y], [2, y], [1, y]],   // head first
      food: null, apples: 0, steps: 0, over: false
    };
    placeFood(st, opts.rng);
    return st;
  }

  // Up to two turns are queued, so a quick "up, left" both count.
  // A turn back into the neck, or the same way, is ignored.
  function turn(st, dir) {
    if (!DIRS[dir] || st.over) return false;
    var last = st.queue.length ? st.queue[st.queue.length - 1] : st.dir;
    if (dir === last || dir === OPP[last] || st.queue.length >= 2) return false;
    st.queue.push(dir);
    return true;
  }

  function placeFood(st, rng) {
    var free = [], taken = {};
    st.snake.forEach(function (p) { taken[p[0] + ',' + p[1]] = true; });
    for (var x = 0; x < st.size; x++) for (var y = 0; y < st.size; y++) if (!taken[x + ',' + y]) free.push([x, y]);
    st.food = free.length ? free[Math.floor((rng || Math.random)() * free.length)] : null;
  }

  // One step. Returns 'eat', 'die', 'full' (board filled) or null.
  function step(st, rng) {
    if (st.over) return null;
    if (st.queue.length) st.dir = st.queue.shift();
    var d = DIRS[st.dir], h = st.snake[0], n = st.size;
    var x = h[0] + d[0], y = h[1] + d[1];
    st.steps++;
    if (st.wrap) { x = (x + n) % n; y = (y + n) % n; }
    else if (x < 0 || y < 0 || x >= n || y >= n) { st.over = true; return 'die'; }
    var eat = st.food && st.food[0] === x && st.food[1] === y;
    // The tail moves away this step unless the snake grows, so its cell is free.
    var body = eat ? st.snake : st.snake.slice(0, -1);
    for (var i = 0; i < body.length; i++) if (body[i][0] === x && body[i][1] === y) { st.over = true; return 'die'; }
    st.snake.unshift([x, y]);
    if (!eat) { st.snake.pop(); return null; }
    st.apples++;
    placeFood(st, rng);
    if (!st.food) { st.over = true; return 'full'; }
    return 'eat';
  }

  // Step time for a speed. "Speed up": 3% faster per apple, down to half.
  function stepMs(speed, grow, apples) {
    var base = SPEEDS[speed] || SPEEDS.normal;
    return grow ? Math.round(base * Math.max(0.5, Math.pow(0.97, apples || 0))) : base;
  }

  var Snake = { SIZE: SIZE, SPEEDS: SPEEDS, create: create, turn: turn, step: step, stepMs: stepMs, placeFood: placeFood };
  if (typeof module !== 'undefined' && module.exports) module.exports = Snake;
  else root.Snake = Snake;
})(typeof window !== 'undefined' ? window : globalThis);
