// Pip Knights24 engine (K1): battle rows and weapon reach (15.19).
// STUB from the contract step: the exported names and shapes are frozen (CONTRACT.md); the owner fills the body.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  // k24Reach(reach, fromRow, targetRow, foeFrontAlive) -> { ok, why }   reach: S | M | L | spell
  RPG.k24Reach = function (reach, fromRow, targetRow, foeFrontAlive) {
    if (reach === "spell" || reach === "L") return { ok: true, why: "" };
    if (reach === "S" && fromRow !== "front") return { ok: false, why: "front only" };
    if (targetRow === "back" && foeFrontAlive) return { ok: false, why: "front row first" };
    return { ok: true, why: "" };
  };
  // k24Rows(list) -> { front: [ids], back: [ids] } from [{ id, row }]; k24StepUp(rows, downIds) -> rows (back steps up when front is empty)
  RPG.k24Rows = function (list) { var r = { front: [], back: [] }; list.forEach(function (x) { r[x.row === "back" ? "back" : "front"].push(x.id); }); return r; };
  RPG.k24StepUp = function (rows, down) { var up = rows.front.filter(function (id) { return down.indexOf(id) < 0; }); return up.length ? rows : { front: rows.back.slice(), back: rows.front.slice() }; };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
