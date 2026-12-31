// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.308.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Cut-scenes and new hero portraits', t: 'Pip Star Crew: the three bosses get short animated reveals, and two memories play as paper theatre and ink wash. Combos play a manga burst. New sharper portraits for the crew. Book: Combo scenes Always or First time only.' }
    ] },
    { version: 'v1.307.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Chapter 3: Salt Sea', t: 'Pip Star Crew chapter 3: Lumo the Sage joins. Walk Saltmarket, explore the Wreck of the Gull and beat the Salt Wyrm with Ice Gale. Shops show what gear does on each hero, and fights play in.' }
    ] },
    { version: 'v1.306.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Towns with rooms, heroes that turn', t: 'Pip Star Crew: walk into shops and inns and out the town gate. Heroes face the way they walk. Gear has Skills and Techs tabs, and maps get dunes and ruins.' }
    ] },
    { version: 'v1.305.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Chapter 2: Wind Road', t: 'Pip Star Crew chapter 2: Bex and Captain Mara join. Walk Wellspring, do 3 side jobs, cross the Moth Cave and beat the Dust Queen with Arc Rush.' }
    ] },
    { version: 'v1.304.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Walk the town, read the fight', t: 'Pip Star Crew: walk Ember Dome and talk to people who teach and give jobs. Two new side jobs and route events. Fights get a battle log, smooth HP bars and hit effects.' }
    ] },
    { version: 'v1.303.0', date: '2026-12-31', items: [
      { g: ['piprails', 'piphatchery', 'pipatlas', 'gomoku', 'fence', 'codewords'], h: 'Pinch to zoom', t: 'Pip Rails, Pip Hatchery, Pip Atlas, Gomoku, Hem In and Codewords: pinch the board to zoom in, so small cells are easier to tap.' },
      { g: ['bugpath', 'dice', 'kingdoms', 'pipatlas', 'pipburrow', 'pipdefenders', 'piphatchery', 'pipparade', 'piprails', 'piprows', 'pipswirl', 'porch', 'seabattle', 'tile'], np: 1, h: 'Back goes one step up', t: 'Back at the top now goes one step up, like from a game to its map, setup or cover. Your game is kept.' }
    ] },
    { version: 'v1.302.0', date: '2026-12-31', items: [
      { g: ['dice'], np: 1, h: 'Shields and Acid Bow on threat runs', t: 'Pip Climb threat runs: more max health from Double Spike (Spiked Shield, +3 per 2 threat points), Held Wall (Shove Shield, +1 a point) and Twin Vials (Acid Bow, +1 per 3).' }
    ] },
    { version: 'v1.301.0', date: '2026-12-31', items: [
      { g: ['pipstarcrew'], h: 'Try-out: Pip Star Crew', t: 'Pip Star Crew: a small sci-fi party RPG, chapter 1 only. Kip and Oda walk a fixed map, explore the Old Pump Works and face the Pump Golem. Put Frost and Ward side by side for a combo.' }
    ] },
    { version: 'v1.300.0', date: '2026-12-31', items: [
      { g: ['dice'], np: 1, h: 'Long Bow and Crossbow on threat runs', t: 'Pip Climb: the Long Bow box Quiver of Four and the Crossbow box Last Bolt also give +1 max health for each threat point you pick (23 with every threat). Runs with no threats: no change.' }
    ] },
    { version: 'v1.299.0', date: '2026-12-31', items: [
      { g: ['dice'], np: 1, h: 'Short Bow: Calm Shot on threat runs', t: 'Pip Climb: the Short Bow box Calm Shot also gives +1 max health for each threat point you pick (23 with every threat). Runs with no threats: no change.' }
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
