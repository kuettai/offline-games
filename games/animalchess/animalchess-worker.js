// The computer player runs here, so the page never freezes while it thinks.
// In: { id, moves: [[from, to], ...], level, ert }. Out: { id, m: [from, to] } (m null when there is no move).
importScripts('animalchess.js');
self.onmessage = function (e) {
  var d = e.data || {}, st = AnimalChess.replay(d.moves, { ert: d.ert !== false }), r = AnimalChess.think(st, { level: d.level });
  self.postMessage({ id: d.id, m: r ? [r.f, r.t] : null, depth: r ? r.depth : 0 });
};
