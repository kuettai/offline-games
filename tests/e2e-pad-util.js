// Helper for browser tests of games with the shared on-screen pad (js/pad.js). Dev-only, not shipped.
// tapPad(page, dir, sel?) clicks the middle of that direction's zone in the pad's current mode (X-Pad or 2x2).
const AT = {
  x: { up: [0.5, 0.15], down: [0.5, 0.85], left: [0.08, 0.5], right: [0.92, 0.5] },
  '2x2': { up: [0.25, 0.25], right: [0.75, 0.25], left: [0.25, 0.75], down: [0.75, 0.75] }
};
const LONG = { U: 'up', D: 'down', L: 'left', R: 'right' };
async function tapPad(page, dir, sel) {
  const d = LONG[dir] || dir;
  const face = page.locator((sel || '') + ' .gpad-face').first();
  const mode = await face.evaluate((f) => f.closest('.gpad').getAttribute('data-mode'));
  await face.scrollIntoViewIfNeeded();
  const b = await face.boundingBox();
  if (!b || !AT[mode]) throw new Error('pad not shown (mode ' + mode + ')');
  const [u, v] = AT[mode][d];
  await page.mouse.click(b.x + b.width * u, b.y + b.height * v);
}
// Start every page of a context with the pad in this mode (the app-wide setting, og.pad.v1).
function padMode(context, mode) {
  return context.addInitScript((m) => { if (!localStorage.getItem('og.pad.v1')) localStorage.setItem('og.pad.v1', m); }, mode);
}
module.exports = { tapPad, padMode, AT };
