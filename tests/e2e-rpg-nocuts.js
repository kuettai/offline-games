// Test helper (dev-only): ends every RPG cut-scene the moment it opens, for suites that test the story panels, fights
// and maps rather than the cut-scenes (tests/e2e-rpg-star-cuts.js covers those). Seen flags are still set.
async function skipCuts(context) {
  await context.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('.cs-wrap') && window.RPGUI && RPGUI.cutNow) RPGUI.cutNow.end();
    }).observe(document, { childList: true, subtree: true });
  });
}
module.exports = { skipCuts };
