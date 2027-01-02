// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.362.0', date: '2027-01-02', items: [
      { g: ['dice'], h: 'Pip Climb: better Mage picks', t: 'Pip Climb: notch picks now only show notches that fit one of your cards. Wide also goes on a spell of 3+ mana: it costs 1 less. A pick no longer shows +5 health twice; the extra one is a new card.' }
    ] },
    { version: 'v1.361.0', date: '2027-01-02', items: [
      { g: ['pipstarcrew'], h: 'Star Crew: chapter frames', t: 'Pip Star Crew: towns, shops, talks, the Book and dungeons wear their chapter’s own frame and colours, from copper pipes to moon hull. Fights stay plain.' }
    ] },
    { version: 'v1.360.0', date: '2027-01-02', items: [
      { g: ['xiangqi'], h: 'Chinese Chess: learn openings', t: 'Chinese Chess: a new Openings mode. 4 Red openings and 5 Black defences, step by step: which pieces, what they attack and guard. Try it, then play on against the computer.' }
    ] },
    { version: 'v1.359.0', date: '2027-01-02', items: [
      { g: ['sudoku'], h: 'Sudoku: Skyscraper, XY-Wing finders', t: 'Sudoku: learn Skyscraper or XY-Wing to open its finder. In Simulate, with notes on the board, Find Sky and Find XY light a pattern in your notes. Find UR works there too.' }
    ] },
    { version: 'v1.358.0', date: '2027-01-02', items: [
      { g: ['pipstarcrew'], h: 'Star Crew: fog, two maps, Skiff', t: 'Star Crew: chapter 4 is two maps, Lab Road and Under Lab. Fog hides what is ahead. A Skiff takes you back to old towns to finish jobs. The Book lists jobs.' }
    ] },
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
