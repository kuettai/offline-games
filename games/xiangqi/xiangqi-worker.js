// The computer player runs here, so the page never freezes while it thinks.
// In: { id, moves: [[from, to], ...], level }. Out: { id, m: [from, to] } (m null when there is no move).
importScripts('xiangqi.js');
self.onmessage = function (e) {
  var d = e.data || {}, st = Xiangqi.replay(d.moves), r = Xiangqi.think(st, { level: d.level });
  self.postMessage({ id: d.id, m: r ? [r.f, r.t] : null, depth: r ? r.depth : 0 });
};
