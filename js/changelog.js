// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.316.0', date: '2026-12-31', items: [
      { g: ['snake', 'rollbrick', '2048', 'pipburrow'], h: 'On-screen pad', t: 'Snake, Roll Brick, 2048 and Pip Burrow get a big pad under the board. X-Pad: tap anywhere in a triangle to move that way. 2x2: four big squares. Pad Off hides it. Swipes and keys still work.' }
    ] },
    { version: 'v1.315.0', date: '2026-12-31', items: [
      { g: ['pipsuds'], h: 'New: Pip Suds', t: 'New in Quick play: Pip Suds. Drag to aim, let go to shoot soap bubbles. Match 3 to pop; bubbles left hanging drop. Misses bring the sponge bar down. 30 levels and Endless.' }
    ] },
    { version: 'v1.314.0', date: '2026-12-31', items: [
      { g: ['piptints'], h: 'New: Pip Tints', t: 'New in Pictures: Pip Tints, colour by number. Pick a number, tap or drag over its grey spots, pinch to zoom. Five pictures of our own, from Easy to Hard. Saved as you go.' }
    ] },
    { version: 'v1.313.0', date: '2026-12-31', items: [
      { g: ['pipbricks'], h: 'New: Pip Bricks', t: 'New in Quick play: Pip Bricks. Drag the bat, bounce Pip the ball and break the toy blocks. 30 levels with stars, or Rising: new rows slide down, keep them off the red line. Six power-ups. Light mode.' }
    ] },
    { version: 'v1.312.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Chapter 6: The Drift, the end', t: 'Pip Star Crew chapter 6, the last one: fly to the Ring Station and calm the Hush Core in three forms. Rook-7 comes back mid-fight. Then the ending and credits.' }
    ] },
    { version: 'v1.311.0', date: '2026-12-31', items: [
      { g: ['pipnaps'], h: 'New: Pip Naps', t: 'New in Number grids: Pip Naps. One sleeping cat per row, column and coloured patch, none touching. Tap for X, tap to clear; double-tap or hold for a cat. Easy, Medium, Hard, Daily, codes, 3 hearts.' }
    ] },
    { version: 'v1.310.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Chapter 5: Cold Moon', t: 'Pip Star Crew chapter 5: fly to the cold moon with Joss while Rook-7 keeps the doors. Walk Brindle Base, ride the Drill Cart and beat the Frost Titan with Star Fall.' }
    ] },
    { version: 'v1.309.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Chapter 4: Buried Lab', t: 'Pip Star Crew chapter 4: Rook-7 the robot joins. Walk Lab Camp, hold the Pod Hall doors and beat the Hush Warden with Rust Breaker. Kip finds his dad.' }
    ] },
    { version: 'v1.308.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Cut-scenes and new hero portraits', t: 'Pip Star Crew: bosses get animated reveals, two memories play as paper theatre and ink wash, and combos play a manga burst. Sharper hero portraits. Book: Combo scenes setting.' }
    ] },
    { version: 'v1.307.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Chapter 3: Salt Sea', t: 'Pip Star Crew chapter 3: Lumo the Sage joins. Walk Saltmarket, explore the Wreck of the Gull and beat the Salt Wyrm with Ice Gale. Shops show what gear does on each hero, and fights play in.' }
    ] },
    { version: 'v1.306.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Towns with rooms, heroes that turn', t: 'Pip Star Crew: walk into shops and inns and out the town gate. Heroes face the way they walk. Gear has Skills and Techs tabs, and maps get dunes and ruins.' }
    ] }
  ];
  // 'v1.10.0' > 'v1.9.0': compare the numbers, not the text.
  function cmp(a, b) {
    var x = String(a).replace(/^v/, '').split('.').map(Number), y = String(b).replace(/^v/, '').split('.').map(Number);
    for (var i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
    return 0;
  }
  var Changelog = { list: C, current: C[0].version, cmp: cmp };
  if (typeof module !== 'undefined' && module.exports) module.exports = Changelog;
  else root.Changelog = Changelog;
})(typeof window !== 'undefined' ? window : globalThis);
