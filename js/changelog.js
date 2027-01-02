// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.357.0', date: '2027-01-02', items: [
      { g: ['pipribbon', 'pipstarcrew'], h: 'RPG loot shows where you won', t: 'Ribbon and Star Crew: after a win you see where you fought, its name and a pouch, crate or chest. Only new gear, a level up and a boss chest move.' }
    ] },
    { version: 'v1.356.0', date: '2027-01-02', items: [
      { g: ['pipribbon', 'pipstarcrew'], h: 'RPG shops: Sell all', t: 'Ribbon and Star Crew: Sell all junk sells every junk item in one tap, with the total on the button. Each pile of 2 or more has Sell all. Key and job items stay.' }
    ] },
    { version: 'v1.355.0', date: '2027-01-02', items: [
      { g: ['pipribbon', 'pipstarcrew', 'pipknights24'], h: 'Effects off calms RPG fights', t: 'Ribbon, Star Crew and Knights24: with Effects off in Configuration, fights stay still. No flying effects or shakes, one still picture for each move. Damage numbers still show.' }
    ] },
    { version: 'v1.354.0', date: '2027-01-02', items: [
      { g: ['animalchess'], np: 1, h: 'Animal Chess: safe quick restart', t: 'Animal Chess: start a new game right as the last move of a win slides, and the game no longer stops with an error. The old game\u2019s banner stays away.' }
    ] },
    { version: 'v1.353.0', date: '2027-01-02', items: [
      { g: ['pipfarm'], h: 'Farm: Tend fits on small phones', t: 'Pip Farm: on small phones the Tend button now fits on the first screen, with no scroll. It stays put with a fence, or when crows, a mole or a storm come.' }
    ] },
    { version: 'v1.352.0', date: '2027-01-02', items: [
      { g: ['pipribbon'], h: 'Ribbon moves get new looks', t: 'Pip Ember & Ribbon: every hero move now plays its own effect in fights: ember cuts, fans, drums, crests, songs. Bind, Burn, Soot and weak hits too. Tap the stage to skip.' }
    ] },
    { version: 'v1.351.0', date: '2027-01-02', items: [
      { g: ['pipribbon', 'pipstarcrew'], h: 'Fights fit small phones', t: 'Ribbon and Star Crew: on a small phone the whole fight fits. GO and every move are on screen, even with a hero down. The first-fight tip no longer hides the foes.' }
    ] },
    { version: 'v1.350.0', date: '2027-01-02', items: [
      { g: ['app'], h: 'Looks sit in the top bar', t: 'Every game with looks has a Looks button in its top bar. Tap it and your looks drop down over the board. Pick one and you see it at once. The board never moves, and a timer stops while Looks is open.' }
    ] },
    { version: 'v1.349.0', date: '2027-01-02', items: [
      { g: ['app'], h: 'Home dresses up for festivals', t: 'In each festival week Home gets a string of kites, lanterns, rain or snow, and a few slow ones in the sky. Tap X on the festival card to hide it; turn it back on in Configuration.' }
    ] },
    { version: 'v1.348.0', date: '2027-01-02', items: [
      { g: ['app'], h: 'Turn off the What\u2019s new card', t: 'Configuration has a new switch: What\u2019s new after an update. Turn it off and no card pops up after an update. What\u2019s new in the menu still lists every change.' }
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
