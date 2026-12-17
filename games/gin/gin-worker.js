// The computer player runs here, so the page never freezes while it thinks.
// In: { id, view (Gin.view: only what the computer may see), level }. Out: { id, a } ('stock' | 'pile' | { c, knock }).
importScripts('gin.js');
self.onmessage = function (e) {
  var d = e.data || {};
  self.postMessage({ id: d.id, a: Gin.think(d.view, d.level) });
};
