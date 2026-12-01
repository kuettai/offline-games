// 2048 logic. No DOM here, so it runs in the browser (window.Game2048) and in Node.
// The board is an array of 16 cells (row by row). A cell is null or a tile {id, v}.
(function (root) {
  'use strict';
  var SIZE = 4;
  var nextId = 1;

  function tile(v) { return { id: nextId++, v: v }; }

  // Cell indices of each line, ordered from the edge tiles move toward.
  function lines(dir) {
    var out = [];
    for (var a = 0; a < SIZE; a++) {
      var line = [];
      for (var b = 0; b < SIZE; b++) {
        if (dir === 'left') line.push(a * SIZE + b);
        else if (dir === 'right') line.push(a * SIZE + (SIZE - 1 - b));
        else if (dir === 'up') line.push(b * SIZE + a);
        else if (dir === 'down') line.push((SIZE - 1 - b) * SIZE + a);
      }
      out.push(line);
    }
    return out;
  }

  // Move every tile toward dir. Each tile merges at most once per move.
  // Returns { cells, score, moved, slides: [[id, toIndex]], merges: [{id, from:[id,id], to}] }.
  function move(cells, dir) {
    var result = new Array(SIZE * SIZE).fill(null);
    var score = 0, slides = [], merges = [];
    lines(dir).forEach(function (idx) {
      var tiles = idx.map(function (i) { return cells[i]; }).filter(Boolean);
      var pos = 0;
      for (var t = 0; t < tiles.length; pos++) {
        var a = tiles[t], b = tiles[t + 1], to = idx[pos];
        if (b && a.v === b.v) {
          var m = tile(a.v * 2);
          result[to] = m;
          slides.push([a.id, to], [b.id, to]);
          merges.push({ id: m.id, from: [a.id, b.id], to: to });
          score += m.v;
          t += 2;
        } else {
          result[to] = { id: a.id, v: a.v };
          slides.push([a.id, to]);
          t += 1;
        }
      }
    });
    var moved = false;
    for (var i = 0; i < result.length; i++) {
      var before = cells[i] ? cells[i].id : 0, after = result[i] ? result[i].id : 0;
      if (before !== after) { moved = true; break; }
    }
    return { cells: result, score: score, moved: moved, slides: slides, merges: merges };
  }

  // Put a 2 (90%) or 4 (10%) on a random empty cell. Returns the new tile's index or -1.
  function addRandom(cells, rng) {
    rng = rng || Math.random;
    var empty = [];
    for (var i = 0; i < cells.length; i++) if (!cells[i]) empty.push(i);
    if (!empty.length) return -1;
    var at = empty[Math.floor(rng() * empty.length)];
    cells[at] = tile(rng() < 0.9 ? 2 : 4);
    return at;
  }

  function canMove(cells) {
    for (var i = 0; i < cells.length; i++) {
      if (!cells[i]) return true;
      var r = Math.floor(i / SIZE), c = i % SIZE;
      if (c < SIZE - 1 && cells[i + 1] && cells[i + 1].v === cells[i].v) return true;
      if (r < SIZE - 1 && cells[i + SIZE] && cells[i + SIZE].v === cells[i].v) return true;
    }
    return false;
  }

  function hasValue(cells, v) {
    return cells.some(function (t) { return t && t.v >= v; });
  }

  // Helpers to convert to and from plain numbers (0 = empty), for saving and tests.
  function toValues(cells) { return cells.map(function (t) { return t ? t.v : 0; }); }
  function fromValues(values) { return values.map(function (v) { return v ? tile(v) : null; }); }

  function newBoard(rng) {
    var cells = new Array(SIZE * SIZE).fill(null);
    addRandom(cells, rng);
    addRandom(cells, rng);
    return cells;
  }

  var api = {
    SIZE: SIZE,
    move: move,
    addRandom: addRandom,
    canMove: canMove,
    hasValue: hasValue,
    toValues: toValues,
    fromValues: fromValues,
    newBoard: newBoard
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Game2048 = api;
})(this);
