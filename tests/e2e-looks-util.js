// Helpers for browser tests that tap a Looks row (dev-only, not shipped). Since skins L1 the rows live in the Looks
// sheet (js/look-row.js): a Looks button under the top bar opens it. lkOpen(page) opens it when it is shut (a page
// with an old in-place row has no button: nothing to do); lkClick(page, sel) opens it and taps sel; lkWait below.
async function lkOpen(page) {
  await page.evaluate(() => {
    const b = document.querySelector('.lk-open');
    if (b && b.getAttribute('aria-expanded') !== 'true' && b.offsetParent !== null) b.click();
  });
}
async function lkClick(page, sel, opts) {
  await page.waitForSelector(sel, { state: 'attached' });
  await lkOpen(page);
  await page.click(sel, opts);
}
// lkWait(page, sel, opts): waitForSelector that waits for the button to be there (attached), not on screen.
function lkWait(page, sel, opts) { return page.waitForSelector(sel, Object.assign({ state: 'attached' }, opts || {})); }
module.exports = { lkOpen, lkClick, lkWait };
