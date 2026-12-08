// The computer player runs here, so the page never freezes while it thinks.
// In: { id, start, moves: [tokens], level }. Out: { id, tk } (tk null when there is no move).
importScripts('chess.js');
self.onmessage = function (e) {
  var d = e.data || {}, g = Chess.replay(d.start, d.moves), r = Chess.think(g, { level: d.level });
  self.postMessage({ id: d.id, tk: r ? r.tk : null, depth: r ? r.depth : 0 });
};
