// The home menu, from one list. A new game adds ONE entry to GAMES below
// (and its Stats.register in js/stats.js); tests/logic.test.js fails if an
// entry has no group, or a Stats entry has no menu entry.
// v1.44.0: the home shows only the player's own list, My games (og.mygames.v1).
// A new entry shows up in Categories by itself, with a "New" mark, and is NOT
// put in My games: the player adds it. Do not add it to DEFAULT_MINE.
//   id:    folder under games/
//   group: one of GROUPS (Categories shows the groups in that order)
//   daily: true if the game has a daily puzzle (a chip in Today, opened with ?daily)
//   stats: its Stats ids (default [id]); Today ticks when any of them solved today's daily
//   open(get): what "Continue" says about the saved game, or null when nothing is in progress.
//          get(key) returns that localStorage key, parsed.
// The menu page (index.html) draws it; js/app.js marks which game was open last (og.recent.v1).
(function (root) {
  'use strict';
  var RECENT_KEY = 'og.recent.v1';
  // My games: { ids: [game ids, in the player's order], seen: [game ids the player has seen in Categories] }.
  // A game not in seen (and never opened) gets a "New" mark in Categories.
  var MINE_KEY = 'og.mygames.v1';
  var DEFAULT_MINE = ['sudoku', 'dice', 'word'];
  // Continue rows hidden with their x: { <game id>: <stamp of the save when hidden> }.
  // The row comes back by itself once that game's save changes (you play it again).
  var HIDE_KEY = 'og.continue.hidden.v1';

  var GROUPS = [
    { id: 'grids', name: 'Number grids' },
    { id: 'pics', name: 'Picture puzzles' },
    { id: 'maths', name: 'Maths puzzles' },
    { id: 'word', name: 'Word games' },
    { id: 'cards', name: 'Card games' },
    { id: 'quick', name: 'Quick play' },
    { id: 'adventure', name: 'Adventure' },
    { id: 'two', name: 'Two players' }
  ];

  // Pip Farm's short numbers (same as PipFarm.fmt): 999, 1.2K, 34.5K, 678K, 1.2M.
  function PipFmt(n) {
    n = Math.floor(+n || 0);
    var u = 0;
    while (n >= 1000 * Math.pow(1000, u) && u < 6) u++;
    if (!u) return String(Math.max(0, n));
    var v = n / Math.pow(1000, u);
    return (v < 100 ? Math.floor(v * 10 + 1e-9) / 10 : Math.floor(v + 1e-9)) + ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'][u];
  }
  function mmss(ms) {
    var t = Math.floor((+ms || 0) / 1000), m = Math.floor(t / 60), s = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  // Sudoku-style save: { code, solved, elapsed, history }.
  function timed(key, more) {
    return function (get) {
      var s = get(key);
      if (!s || s.solved || !s.code || !((s.history && s.history.length) || s.elapsed >= 1000 || (more && more(s)))) return null;
      return { code: s.code, time: mmss(s.elapsed) };
    };
  }
  function hints(s) { return s.hints > 0; }

  var ICONS = {
    'sudoku': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="5" y="5" width="54" height="54" stroke-width="3"/><g class="icon-ink" stroke-width="1" fill="none"><path d="M23 5v54M41 5v54M5 23h54M5 41h54"/></g><g font-size="14" text-anchor="middle"><text class="icon-given" x="14" y="19" font-weight="700">5</text><text class="icon-given" x="50" y="37" font-weight="700">3</text><text class="icon-pencil" x="32" y="55" font-weight="500">9</text></g></svg>',
    '2048': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="2" fill="#2b2b29"/><rect x="8" y="8" width="23" height="23" rx="1.5" fill="#f8f8f6"/><rect x="33" y="8" width="23" height="23" rx="1.5" fill="#c2c2b9"/><rect x="8" y="33" width="23" height="23" rx="1.5" fill="#68685f"/><rect x="33" y="33" width="23" height="23" rx="1.5" fill="#b3201e"/><g font-family="Iowan Old Style, Palatino Linotype, Georgia, Noto Serif, serif" font-weight="700" text-anchor="middle"><text x="19.5" y="25" font-size="14" fill="#111">2</text><text x="44.5" y="25" font-size="14" fill="#111">8</text><text x="19.5" y="50" font-size="12" fill="#fff">64</text><text x="44.5" y="48.5" font-size="8" fill="#fff">2048</text></g></svg>',
    'word': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="9" width="18" height="18" rx="1.5" fill="#1d6b3c"/><circle cx="32" cy="18" r="9" fill="#d9a521"/><rect x="43" y="9" width="18" height="18" rx="1.5" fill="#6b6b66"/><g class="icon-ink" fill="none" stroke-width="2"><rect x="4" y="38" width="16" height="16" rx="1.5"/><rect x="24" y="38" width="16" height="16" rx="1.5"/><rect x="44" y="38" width="16" height="16" rx="1.5"/></g><g font-family="Iowan Old Style, Palatino Linotype, Georgia, Noto Serif, serif" font-weight="700" font-size="13" text-anchor="middle"><text x="12" y="22.5" fill="#fff">W</text><text x="32" y="22.5" fill="#111">O</text><text x="52" y="22.5" fill="#fff">R</text><text class="icon-given" x="12" y="51">D</text></g></svg>',
    'snake': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><path class="icon-ink" d="M13 46h18V30h18" fill="none" stroke-width="7" stroke-linejoin="miter"/><circle cx="49" cy="17" r="5" fill="#b3201e"/></svg>',
    'chess': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g fill="#b9c3cd"><rect x="18" y="5.5" width="14" height="13"/><rect x="46" y="5.5" width="12.5" height="13"/><rect x="5.5" y="18" width="12.5" height="14"/><rect x="32" y="18" width="14" height="14"/><rect x="18" y="32" width="14" height="14"/><rect x="46" y="32" width="12.5" height="14"/><rect x="5.5" y="46" width="12.5" height="12.5"/><rect x="32" y="46" width="14" height="12.5"/></g><g stroke="#111" stroke-width="1.6" stroke-linejoin="round"><path fill="#262625" d="M21 55h22v-4h-1.5c1-9-.6-19-8-24l.6-4.6-3.8 3.2c-2.3-.3-3.8.6-4.8 2.4l-5.7 9.5c-.8 1.5-.4 3 1 3.7l1.7.8c1 .5 2.1.2 2.9-.6l2.8-2.8 2.4-.6c-3 3.8-6.8 6.9-7.8 13H21z"/></g><circle cx="29.3" cy="31.2" r="1.5" fill="#f1f1ec"/></svg>',
    'xiangqi': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="1.5" fill="none"><path d="M4 32h56M32 4v56M4 18h56M4 46h56M18 4v56M46 4v56"/></g><circle class="icon-paper" cx="18" cy="46" r="12" stroke="#b3201e" stroke-width="2.5"/><circle class="icon-paper icon-ink" cx="46" cy="18" r="12" stroke-width="2.5"/><g class="icon-cjk" font-size="13" font-weight="700" text-anchor="middle"><text x="18" y="50.5" fill="#b3201e">帥</text><text class="icon-given" x="46" y="22.5">將</text></g></svg>',
    'rollbrick': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="1.5" fill="none"><rect x="9" y="33" width="15" height="11"/><rect x="24.5" y="33" width="15" height="11"/><rect x="40" y="33" width="15" height="11"/><rect x="9" y="44.5" width="15" height="11"/><rect x="24.5" y="44.5" width="15" height="11"/><rect x="40" y="44.5" width="15" height="11"/></g><rect x="43" y="47" width="9" height="6" style="fill: var(--fg)"/><rect x="11" y="18" width="27" height="11" fill="#24548a" stroke="#111" stroke-width="1.5"/><rect x="11" y="29" width="27" height="6" fill="#173a61" stroke="#111" stroke-width="1.5"/><path d="M44 20c4 0 7 3 7 8" fill="none" stroke="#b3201e" stroke-width="2.2" stroke-linecap="round"/><path d="m48 26 3 3 3-4" fill="none" stroke="#b3201e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'pipswap': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><circle cx="21" cy="36" r="10" fill="#d8433b" stroke="#8e211b" stroke-width="2"/><g fill="#8e211b"><circle cx="18.5" cy="33.5" r="1.4"/><circle cx="23.5" cy="33.5" r="1.4"/><circle cx="18.5" cy="38.5" r="1.4"/><circle cx="23.5" cy="38.5" r="1.4"/></g><path d="M34 44 43 28 52 44z" fill="#2f6fc0" stroke="#173f75" stroke-width="2" stroke-linejoin="round"/><g fill="#173f75"><circle cx="43" cy="35" r="1.3"/><circle cx="40.5" cy="40" r="1.3"/><circle cx="45.5" cy="40" r="1.3"/></g><path class="icon-ink" d="M18 20q14-9 28 0M42 16l4 4-5 2M46 52q-14 9-28 0M22 56l-4-4 5-2" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'tackwheel': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="2" fill="none" stroke-linecap="round"><path d="M32 13v-6M45.4 18.6l4.3-4.3M51 32h6M18.6 18.6l-4.3-4.3M13 32H7M22.5 42.5l-4.2 4.3"/></g><g class="icon-ink" stroke-width="1.5" style="fill: var(--fg)"><circle cx="32" cy="6.5" r="2.6"/><circle cx="50" cy="14" r="2.6"/><circle cx="57.3" cy="32" r="2.6"/><circle cx="14" cy="14" r="2.6"/><circle cx="6.7" cy="32" r="2.6"/><circle cx="18" cy="47" r="2.6"/></g><circle cx="32" cy="32" r="13" style="fill: var(--fg)"/><path d="M27 25.5a8 8 0 0 1 10 0" fill="none" style="stroke: var(--card)" stroke-width="2" stroke-linecap="round"/><path d="M32 46v9" stroke="#b3201e" stroke-width="2.4" stroke-linecap="round"/><circle cx="32" cy="56.5" r="3" fill="#b3201e"/></svg>',
    'stacktac': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="1.5" fill="none"><path d="M22.7 4v56M41.3 4v56M4 22.7h56M4 41.3h56"/></g><circle cx="13.3" cy="13.3" r="6.5" fill="#d6dde6" stroke="#24548a" stroke-width="2"/><circle cx="13.3" cy="13.3" r="2.2" fill="#24548a"/><circle cx="32" cy="32" r="8.5" fill="#f3d9d8" stroke="#b3201e" stroke-width="2.2"/><circle cx="32" cy="32" r="5.5" fill="none" stroke="#b3201e" stroke-width="1"/><path d="M32 28.2l3.6 6.2h-7.2z" fill="#b3201e"/><circle cx="50.7" cy="50.7" r="7.5" fill="#d6dde6" stroke="#24548a" stroke-width="2"/><circle cx="50.7" cy="50.7" r="2.6" fill="#24548a"/></svg>',
    'fivemoves': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="1" fill="none"><path d="M4 15.2h56M4 26.4h56M4 37.6h56M4 48.8h56M15.2 4v56M26.4 4v56M37.6 4v56M48.8 4v56"/></g><path d="M32 8.5 41 24H23z" fill="#b3201e"/><circle cx="32" cy="43" r="8.5" fill="#24548a"/><circle cx="32" cy="43" r="3" class="icon-paper"/></svg>',
    'seabattle': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="1" fill="none"><path d="M18 4v56M32 4v56M46 4v56M4 18h56M4 32h56M4 46h56"/></g><rect x="32" y="32" width="14" height="14" fill="#b3201e"/><path d="M35.5 35.5l7 7M42.5 35.5l-7 7" stroke="#f8f8f6" stroke-width="2.2" stroke-linecap="round"/><rect class="icon-ink" x="18" y="32" width="28" height="14" fill="none" stroke-width="3"/><circle cx="25" cy="11" r="2.6" style="fill: var(--fg)"/><circle cx="53" cy="25" r="2.6" style="fill: var(--fg)"/><circle cx="39" cy="11" r="4.5" fill="none" stroke="#24548a" stroke-width="2"/></svg>',
    'animalchess': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="2" fill="#d7e6bd" stroke="#111" stroke-width="3"/><rect x="12" y="22" width="16" height="20" rx="4" fill="#a8d2e6" stroke="#6fb0d0" stroke-width="1.5"/><rect x="36" y="22" width="16" height="20" rx="4" fill="#a8d2e6" stroke="#6fb0d0" stroke-width="1.5"/><path d="M27 8.5a5 5 0 0 1 10 0V14H27z" fill="#6b4423"/><circle cx="20" cy="50" r="8.5" fill="#fbfaf4" stroke="#b3201e" stroke-width="2.5"/><g fill="#a85a1e"><circle cx="16" cy="47" r="2.4"/><circle cx="24" cy="47" r="2.4"/><circle cx="16" cy="53" r="2.4"/><circle cx="24" cy="53" r="2.4"/></g><circle cx="20" cy="50" r="4.2" fill="#e9b85c"/><circle cx="44" cy="50" r="8.5" fill="#fbfaf4" stroke="#24548a" stroke-width="2.5"/><circle cx="40.5" cy="45.5" r="2.6" fill="#8f8f95"/><circle cx="47.5" cy="45.5" r="2.6" fill="#8f8f95"/><path d="M39.5 49c0-3 9-3 9 0-.8 3-2.6 5-4.5 5.5-1.9-.5-3.7-2.5-4.5-5.5z" fill="#a3a3a9"/></svg>',
    'mancala': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="3" y="14" width="58" height="36" rx="12" stroke-width="3"/><rect x="7.5" y="19" width="8" height="26" rx="4" fill="none" stroke="#b3201e" stroke-width="2"/><rect x="48.5" y="19" width="8" height="26" rx="4" fill="none" stroke="#24548a" stroke-width="2"/><g class="icon-ink" fill="none" stroke-width="1.5"><circle cx="22" cy="25" r="4.6"/><circle cx="32" cy="25" r="4.6"/><circle cx="42" cy="25" r="4.6"/><circle cx="22" cy="39" r="4.6"/><circle cx="32" cy="39" r="4.6"/><circle cx="42" cy="39" r="4.6"/></g><g fill="#7a5a2e"><circle cx="20.6" cy="24" r="1.5"/><circle cx="23.4" cy="26" r="1.5"/><circle cx="32" cy="25" r="1.5"/><circle cx="40.6" cy="39" r="1.5"/><circle cx="43.4" cy="38" r="1.5"/><circle cx="42" cy="41" r="1.5"/><circle cx="52.5" cy="28" r="1.5"/><circle cx="52.5" cy="33" r="1.5"/><circle cx="52.5" cy="38" r="1.5"/><circle cx="11.5" cy="31" r="1.5"/></g></svg>',
    'kingdoms': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="1" fill="none"><path d="M22.7 4v56M41.3 4v56M4 22.7h56M4 41.3h56"/></g><path d="M44 18l5-8 5 8z" class="icon-ink" fill="none" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 38l6-9 6 9" class="icon-ink" fill="none" stroke-width="1.6" stroke-linejoin="round"/><path class="icon-ink" d="M25 56V47h14v9M23.5 47l8.5-6 8.5 6" fill="none" stroke-width="2.2" stroke-linejoin="round"/><path class="icon-ink" d="M40 47V32" stroke-width="1.6"/><circle cx="36" cy="34.5" r="3.6" fill="#24548a"/><path d="M53 33.5 45 37.5l8 4z" fill="#b3201e"/><path class="icon-ink" d="M53 33v18" stroke-width="1.6"/></svg>',
    'pipburrow': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><path class="icon-ink" d="M8 8l14 14v20L8 56M56 8L42 22v20l14 14M22 22h20M22 42h20" fill="none" stroke-width="2"/><path class="icon-ink" d="M27 42V31a5 5 0 0 1 10 0v11" fill="none" stroke-width="2"/><rect class="icon-paper icon-ink" x="40" y="40" width="16" height="16" rx="3" stroke-width="2" transform="rotate(-10 48 48)"/><g class="icon-given" transform="rotate(-10 48 48)"><circle cx="44" cy="44" r="1.6"/><circle cx="48" cy="48" r="1.6"/><circle cx="52" cy="52" r="1.6"/></g></svg>',
    'dice': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="6" y="22" width="34" height="34" rx="6" stroke-width="3" transform="rotate(-10 23 39)"/><g class="icon-given" transform="rotate(-10 23 39)"><circle cx="15" cy="30" r="3.2"/><circle cx="23" cy="39" r="3.2"/><circle cx="31" cy="48" r="3.2"/></g><path class="icon-ink" d="M56 6 38 24M56 6h-7M56 6v7M34 21l9 9M31 33l5-5" fill="none" stroke-width="3" stroke-linecap="round"/><circle cx="52" cy="50" r="5" fill="#b3201e"/></svg>',
    'pipfarm': '<svg viewBox="0 0 64 64" aria-hidden="true"><path class="icon-ink" d="M4 52h56" fill="none" stroke-width="3" stroke-linecap="round"/><path d="M14 52c0-8 4-13 9-15M14 46c-4 0-7-3-7-7 4 0 7 3 7 7zM50 52c0-6-2-10-6-12M50 47c3-1 6-4 6-8-4 0-6 3-6 8z" fill="none" stroke="#1d6b3c" stroke-width="2.4" stroke-linecap="round"/><rect class="icon-paper icon-ink" x="18" y="12" width="28" height="28" rx="5" stroke-width="3" transform="rotate(8 32 26)"/><g class="icon-given" transform="rotate(8 32 26)"><circle cx="25" cy="19" r="2.8"/><circle cx="39" cy="19" r="2.8"/><circle cx="25" cy="33" r="2.8"/><circle cx="39" cy="33" r="2.8"/><circle cx="32" cy="26" r="2.8" fill="#b3201e"/></g></svg>',
    'carpark': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="6" y="6" width="48" height="52" class="icon-paper" stroke="none"/><path d="M54 22V6H6v52h48V36" class="icon-ink" fill="none" stroke-width="3"/><rect x="9" y="24" width="20" height="10" rx="2.5" fill="#b3201e" stroke="#111" stroke-width="1"/><path d="M14 29h8m-2.5-2.5 2.5 2.5-2.5 2.5" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><rect x="33" y="9" width="10" height="30" rx="2.5" fill="#c9d6e3" stroke="#111" stroke-width="1"/><rect x="9" y="42" width="30" height="10" rx="2.5" fill="#e3d3b3" stroke="#111" stroke-width="1"/><rect x="45" y="40" width="7" height="15" rx="2" fill="#c8dcc5" stroke="#111" stroke-width="1"/><path d="M57 29h5m-2-2 2 2-2 2" fill="none" stroke="#b3201e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'fence': '<svg viewBox="0 0 64 64" aria-hidden="true"><polygon class="icon-paper icon-ink" points="40.7,27.0 40.7,37.0 32.0,42.0 23.3,37.0 23.3,27.0 32.0,22.0" stroke-width="1"/><polygon points="58.8,27.0 58.8,37.0 50.2,42.0 41.5,37.0 41.5,27.0 50.2,22.0" style="fill: var(--fg)" stroke-width="1" class="icon-ink"/><path d="M47.2 35.5v-7M53.2 35.5v-7M45.7 31.0h9" style="fill: none; stroke: var(--card)" stroke-width="1.4" stroke-linecap="round"/><polygon class="icon-paper icon-ink" points="22.5,27.0 22.5,37.0 13.8,42.0 5.2,37.0 5.2,27.0 13.8,22.0" stroke-width="1"/><polygon points="31.6,11.2 31.6,21.2 22.9,26.2 14.2,21.2 14.2,11.2 22.9,6.2" style="fill: var(--fg)" stroke-width="1" class="icon-ink"/><path d="M19.9 19.8v-7M25.9 19.8v-7M18.4 15.2h9" style="fill: none; stroke: var(--card)" stroke-width="1.4" stroke-linecap="round"/><polygon points="49.8,11.2 49.8,21.2 41.1,26.2 32.4,21.2 32.4,11.2 41.1,6.2" style="fill: var(--fg)" stroke-width="1" class="icon-ink"/><path d="M38.1 19.8v-7M44.1 19.8v-7M36.6 15.2h9" style="fill: none; stroke: var(--card)" stroke-width="1.4" stroke-linecap="round"/><polygon points="49.8,42.8 49.8,52.8 41.1,57.8 32.4,52.8 32.4,42.8 41.1,37.8" style="fill: var(--fg)" stroke-width="1" class="icon-ink"/><path d="M38.1 51.2v-7M44.1 51.2v-7M36.6 46.8h9" style="fill: none; stroke: var(--card)" stroke-width="1.4" stroke-linecap="round"/><polygon class="icon-paper icon-ink" points="31.6,42.8 31.6,52.8 22.9,57.8 14.2,52.8 14.2,42.8 22.9,37.8" stroke-width="1"/><ellipse cx="29.4" cy="25.6" rx="1.8" ry="4.2" class="icon-paper" stroke="#24548a" stroke-width="1.8" transform="rotate(-14 29.4 25.6)"/><ellipse cx="34.6" cy="25.6" rx="1.8" ry="4.2" class="icon-paper" stroke="#24548a" stroke-width="1.8" transform="rotate(14 34.6 25.6)"/><circle cx="32" cy="33" r="6" class="icon-paper" stroke="#24548a" stroke-width="2.4"/><circle cx="30" cy="32" r="0.9" fill="#24548a"/><circle cx="34" cy="32" r="0.9" fill="#24548a"/></svg>',
    'bugpath': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><path d="M18 4v20h28v18H18v18" fill="none" stroke="#c9c9c2" stroke-width="10"/><path d="M18 6v18h28v18H18v16" fill="none" stroke="#6b6b66" stroke-width="1.2" stroke-dasharray="2 3"/><path class="icon-ink" d="M32 34v8" stroke-width="2" stroke-linecap="round"/><circle cx="32" cy="30" r="5" fill="#24548a"/><g fill="#111"><circle cx="46" cy="27" r="3"/><circle cx="46" cy="32" r="2.2"/><circle cx="46" cy="36.5" r="2.6"/></g><path d="M12 60v-5l6-4 6 4v5z" fill="#b3201e"/></svg>',
    'tile': '<svg viewBox="0 0 64 64" aria-hidden="true"><polygon points="41.1,26.8 41.1,37.2 32.0,42.5 22.9,37.2 22.9,26.8 32.0,21.5" fill="#f3d6d4" stroke="#b3201e" stroke-width="1.6"/><polygon class="icon-paper icon-ink" points="61.0,26.8 61.0,37.2 51.9,42.5 42.8,37.2 42.8,26.8 51.9,21.5" stroke-width="1"/><polygon class="icon-paper icon-ink" points="21.2,26.8 21.2,37.2 12.1,42.5 3.0,37.2 3.0,26.8 12.1,21.5" stroke-width="1"/><polygon class="icon-paper icon-ink" points="31.1,9.5 31.1,20.0 22.0,25.2 12.9,20.0 12.9,9.5 22.0,4.2" stroke-width="1"/><polygon class="icon-paper icon-ink" points="51.1,9.5 51.1,20.0 42.0,25.2 32.9,20.0 32.9,9.5 42.0,4.2" stroke-width="3"/><polygon class="icon-paper icon-ink" points="51.1,44.0 51.1,54.5 42.0,59.8 32.9,54.5 32.9,44.0 42.0,38.8" stroke-width="1"/><polygon class="icon-paper icon-ink" points="31.1,44.0 31.1,54.5 22.0,59.8 12.9,54.5 12.9,44.0 22.0,38.8" stroke-width="1"/><path class="icon-ink" d="M35.0 20.8h3.5v-3.5h3.5v-3.5h3.5v-3.5h3.5" fill="none" stroke-width="2"/><path d="M26.0 38.0l12 -12M30.0 40.0l8 -8" stroke="#b3201e" stroke-width="1.4"/><circle cx="22.0" cy="49.2" r="6.5" class="icon-paper" stroke="#24548a" stroke-width="2.4"/><circle cx="51.9" cy="32.0" r="6.5" style="fill: var(--fg)"/></svg>',
    'letters': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-given" font-size="13" font-weight="700" text-anchor="end" style="font-family: ui-monospace, Menlo, Consolas, monospace"><text x="52" y="21">AB</text><text x="52" y="35">CA</text><text x="52" y="54">DEB</text></g><text class="icon-given" x="13" y="35" font-size="13" font-weight="700">+</text><path class="icon-ink" d="M11 40.5h43" stroke-width="2.5"/><text class="icon-pencil" x="27" y="29" font-size="8" font-weight="500" text-anchor="middle">7</text></svg>',
    'fractions': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="1.5"><rect x="9" y="10" width="46" height="13" fill="#c9d7e8"/><rect x="9" y="29" width="23" height="13" fill="#ead9b8"/><rect x="32" y="29" width="11.5" height="13" fill="#cfe0d0"/></g><rect x="43.5" y="29" width="11.5" height="13" fill="none" stroke="#b3201e" stroke-width="1.5" stroke-dasharray="2.5 2"/><text x="49.2" y="39" font-size="10" font-weight="700" text-anchor="middle" fill="#b3201e">?</text><g class="icon-given" font-size="8" font-weight="700" text-anchor="middle"><text x="32" y="20">1</text><text x="20.5" y="51">1</text><text x="20.5" y="59">2</text><text x="37.7" y="51">1</text><text x="37.7" y="59">4</text></g><path class="icon-ink" d="M17 53h7M34.2 53h7" stroke-width="1.2"/></svg>',
    'target': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><text class="icon-given" x="32" y="25" font-size="16" font-weight="700" text-anchor="middle">347</text><path class="icon-ink" d="M18 29.5h28M18 32.5h28" stroke-width="1.5"/><g class="icon-ink" fill="none" stroke-width="1.5"><rect x="9" y="38" width="13" height="16" rx="1.5"/><rect x="25.5" y="38" width="13" height="16" rx="1.5"/><rect x="42" y="38" width="13" height="16" rx="1.5"/></g><g font-size="10" font-weight="700" text-anchor="middle"><text class="icon-given" x="15.5" y="50">75</text><text class="icon-pencil" x="32" y="50">\u00d7</text><text class="icon-given" x="48.5" y="50">5</text></g></svg>',
    'barmodels': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><path d="M12 16q0 -4 4 -4h9q4 0 4 -4q0 4 4 4h9q4 0 4 4" fill="none" stroke="#b3201e" stroke-width="2" stroke-linecap="round"/><g fill="#d6dde6" stroke="#24548a" stroke-width="2"><rect x="12" y="20" width="12" height="11"/><rect x="24" y="20" width="12" height="11"/><rect x="36" y="20" width="12" height="11"/></g><rect x="12" y="38" width="12" height="11" fill="#ece4d2" stroke="#24548a" stroke-width="2"/><text x="31" y="49" fill="#b3201e" font-size="13" font-weight="700">?</text><path d="M51 20q4 0 4 4v8q0 4 3 4q-3 0 -3 4v6q0 4 -4 4" fill="none" stroke="#24548a" stroke-width="1.8"/></svg>',
    'anglehunt': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><path class="icon-ink" d="M8 50h48M14 50 32 14l18 36" fill="none" stroke-width="2.5" stroke-linejoin="round"/><path d="M27.5 23a6 6 0 0 0 9 0" fill="none" stroke="#b3201e" stroke-width="2.2"/><text x="32" y="33" font-size="10" font-weight="700" font-style="italic" fill="#b3201e" text-anchor="middle" style="font-family: Iowan Old Style, Palatino Linotype, Georgia, Noto Serif, serif">x</text><path d="M21 50a7 7 0 0 0-3.2-6" fill="none" stroke="#24548a" stroke-width="2"/><text class="icon-given" x="25" y="46" font-size="8" font-weight="700">65°</text></svg>',
    'shapearea': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><path d="M12 12h17v19h23v21H12z" fill="#d6dde6" stroke="#111" stroke-width="2.5" stroke-linejoin="round"/><g stroke="#24548a" stroke-width="1.3" opacity=".6"><path d="M12 20l8-8M12 28l16-16M12 36l17-17M12 44l20-20M14 50l24-24M22 50l24-24M30 50l22-22M38 50l14-14"/></g><path d="M12 12h17v19h23v21H12z" fill="none" stroke="#111" stroke-width="2.5" stroke-linejoin="round"/><text x="44" y="25" fill="#b3201e" font-size="15" font-weight="700" font-style="italic" text-anchor="middle">?</text></svg>',
    'eights': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><rect class="icon-paper icon-ink" x="11" y="14" width="22" height="31" rx="2.5" stroke-width="1.8" transform="rotate(-10 22 30)"/><rect class="icon-paper icon-ink" x="29" y="17" width="22" height="31" rx="2.5" stroke-width="1.8" transform="rotate(8 40 32)"/><text class="icon-given" x="15" y="29" font-size="11" font-weight="700" transform="rotate(-10 22 30)">8</text><g fill="#b3201e" transform="rotate(8 40 32)"><text x="32" y="31" font-size="11" font-weight="700">8</text><path d="M40 44c-1.7-1.5-6-4.4-6-7.6a3 3 0 0 1 6-1.7 3 3 0 0 1 6 1.7c0 3.2-4.3 6.1-6 7.6z"/></g><path d="M14 52h36" class="icon-ink" stroke-width="1.5" stroke-dasharray="3 3"/></svg>',
    'spider': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="1.5"><rect class="icon-paper" x="10" y="9" width="13" height="18" rx="1.5"/><rect class="icon-paper" x="10" y="15" width="13" height="18" rx="1.5"/><rect class="icon-paper" x="10" y="21" width="13" height="18" rx="1.5"/><rect class="icon-paper" x="26" y="9" width="13" height="18" rx="1.5"/><rect class="icon-paper" x="26" y="15" width="13" height="18" rx="1.5"/><rect class="icon-paper" x="42" y="9" width="13" height="18" rx="1.5"/></g><rect class="icon-paper icon-ink" x="26" y="30" width="22" height="28" rx="2" stroke-width="1.8"/><text class="icon-given" x="29" y="40" font-size="9" font-weight="700">K</text><path d="M41 37c-1.6 2.3-5.4 4.6-5.4 7.8a2.8 2.8 0 0 0 4.8 2l-.7 3.6h2.6l-.7-3.6a2.8 2.8 0 0 0 4.8-2c0-3.2-3.8-5.5-5.4-7.8z" style="fill: var(--fg)"/></svg>',
    'suitsort': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" fill="none" stroke-width="1.2" stroke-dasharray="2 2"><rect x="9" y="9" width="10" height="14" rx="1.5"/><rect x="21" y="9" width="10" height="14" rx="1.5"/></g><rect class="icon-paper icon-ink" x="45" y="9" width="10" height="14" rx="1.5" stroke-width="1.5"/><path d="M50 12.5c-.9 1.3-3 2.6-3 4.4a1.6 1.6 0 0 0 2.7 1.1l-.4 2h1.4l-.4-2a1.6 1.6 0 0 0 2.7-1.1c0-1.8-2.1-3.1-3-4.4z" style="fill: var(--fg)"/><rect class="icon-paper icon-ink" x="12" y="28" width="18" height="25" rx="2" stroke-width="1.8"/><rect class="icon-paper icon-ink" x="22" y="34" width="18" height="25" rx="2" stroke-width="1.8"/><text class="icon-given" x="16" y="38" font-size="9" font-weight="700">K</text><g fill="#b3201e"><text x="25" y="44" font-size="9" font-weight="700">Q</text><path d="M31 56c-1.5-1.3-5.5-4-5.5-6.9a2.8 2.8 0 0 1 5.5-1.6 2.8 2.8 0 0 1 5.5 1.6c0 2.9-4 5.6-5.5 6.9z"/></g></svg>',
    'golf': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="1.4"><rect class="icon-paper" x="9" y="9" width="12" height="17" rx="1.5"/><rect class="icon-paper" x="26" y="9" width="12" height="17" rx="1.5"/><rect class="icon-paper" x="43" y="9" width="12" height="17" rx="1.5"/><rect class="icon-paper" x="9" y="15" width="12" height="17" rx="1.5"/><rect class="icon-paper" x="43" y="15" width="12" height="17" rx="1.5"/></g><text class="icon-given" x="11" y="25" font-size="8" font-weight="700">7</text><text x="45" y="25" font-size="8" font-weight="700" fill="#b3201e">5</text><rect class="icon-paper icon-ink" x="14" y="38" width="15" height="20" rx="2" stroke-width="1.8"/><text x="17" y="48" font-size="9" font-weight="700" fill="#b3201e">6</text><ellipse cx="45" cy="55" rx="9" ry="2" fill="none" class="icon-ink" stroke-width="1.4"/><path d="M45 55V36" class="icon-ink" stroke-width="1.6"/><path d="M45 36l9 3.5-9 3.5z" fill="#b3201e"/></svg>',
    'klondike': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" fill="none" stroke-width="1.4"><rect x="9" y="9" width="12" height="16" rx="1.5"/><path d="M9 13l12 8M9 21l12-8"/></g><rect class="icon-paper icon-ink" x="38" y="9" width="12" height="16" rx="1.5" stroke-width="1.5"/><text class="icon-given" x="40" y="19" font-size="8" font-weight="700">A</text><g class="icon-ink" fill="none" stroke-width="1.2"><rect x="14" y="30" width="16" height="10" rx="1.5"/><rect x="14" y="34" width="16" height="10" rx="1.5"/></g><rect class="icon-paper icon-ink" x="14" y="38" width="16" height="18" rx="2" stroke-width="1.8"/><text class="icon-given" x="16" y="48" font-size="9" font-weight="700">K</text><rect class="icon-paper icon-ink" x="36" y="32" width="16" height="22" rx="2" stroke-width="1.8"/><g fill="#b3201e"><text x="38" y="42" font-size="9" font-weight="700">Q</text><path d="M46 51l-3.5-4 3.5-4 3.5 4z"/></g></svg>',
    'gin': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g transform="rotate(-14 32 50)"><rect class="icon-paper icon-ink" x="11" y="18" width="18" height="26" rx="2" stroke-width="1.8"/><text class="icon-given" x="13.5" y="28" font-size="8" font-weight="700">7</text></g><rect class="icon-paper icon-ink" x="23" y="15" width="18" height="26" rx="2" stroke-width="1.8"/><g fill="#b3201e"><text x="25.5" y="24.5" font-size="8" font-weight="700">7</text><path d="M32 37c-1.4-1.2-5-3.6-5-6.2a2.5 2.5 0 0 1 5-1.4 2.5 2.5 0 0 1 5 1.4c0 2.6-3.6 5-5 6.2z"/></g><g transform="rotate(14 32 50)"><rect class="icon-paper icon-ink" x="35" y="18" width="18" height="26" rx="2" stroke-width="1.8"/><text class="icon-given" x="37.5" y="28" font-size="8" font-weight="700">7</text></g><path class="icon-ink" d="M14 53h36" fill="none" stroke-width="2.5" style="stroke: #1d6b3c"/></svg>',
    'pipdefenders': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="8" y="6" width="34" height="48" rx="5" stroke-width="2.5" transform="rotate(-8 25 30)"/><rect class="icon-paper icon-ink" x="22" y="10" width="34" height="48" rx="5" stroke-width="3"/><path d="M39 22h11v8c0 6-4 9-5.5 10-1.5-1-5.5-4-5.5-10z" fill="#0f9b8e" stroke="#076158" stroke-width="1.2"/><path d="M28 18h6v6h-6z" fill="#8e4ec6"/><circle cx="31" cy="46" r="4" fill="#3e63dd"/><path d="M43 42l2.4 5 5.4.6-4 3.6 1.2 5.3-5-2.8-4.8 2.8 1.1-5.3-4-3.6 5.4-.6z" fill="#f5a524"/></svg>',
    'pipparade': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><rect class="icon-paper icon-ink" x="20" y="14" width="18" height="18" rx="4" stroke-width="2"/><path class="icon-ink" d="M20 20c0-6 4-9 9-9s9 3 9 9" fill="none" stroke-width="2"/><circle class="icon-given" cx="26" cy="24" r="1.6"/><circle class="icon-given" cx="32" cy="24" r="1.6"/><path class="icon-ink" d="M42 30l8-10" stroke-width="2.5" stroke-linecap="round"/><rect x="9" y="42" width="11" height="12" rx="3" fill="#3e63dd"/><rect x="21.5" y="42" width="11" height="12" rx="3" fill="#46a758"/><rect x="33" y="42" width="11" height="12" rx="3" fill="#46a758"/><rect x="45.5" y="42" width="10" height="12" rx="3" fill="#8e4ec6"/></svg>',
    'pipswirl': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><circle cx="19" cy="20" r="7" fill="#d6452a"/><circle cx="33" cy="20" r="7" fill="#d6452a"/><circle cx="47" cy="20" r="7" fill="#2577cc"/><circle cx="19" cy="35" r="7" fill="#33923b"/><circle cx="33" cy="35" r="7" fill="#d6452a"/><circle cx="47" cy="35" r="7" fill="#dc4f8c"/><circle cx="19" cy="50" r="7" fill="#7a4cc2"/><circle cx="33" cy="50" r="7" fill="#e09c12"/><circle cx="47" cy="50" r="7" fill="#33923b"/><path class="icon-ink" d="M47 50Q40 44 33 35Q26 26 33 20" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="3 3"/><circle cx="47" cy="50" r="8.5" fill="none" class="icon-ink" stroke-width="2"/></svg>',
    'pipflip': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g transform="rotate(-10 22 34)"><rect class="icon-paper icon-ink" x="10" y="16" width="22" height="30" rx="3" stroke-width="1.8"/><text x="21" y="34" font-size="13" font-weight="700" text-anchor="middle" fill="#24548a">7</text><g fill="#24548a"><circle cx="15" cy="40" r="1.3"/><circle cx="19" cy="40" r="1.3"/><circle cx="23" cy="40" r="1.3"/><circle cx="27" cy="40" r="1.3"/></g></g><g transform="rotate(12 44 32)"><rect class="icon-ink" x="33" y="14" width="22" height="30" rx="3" stroke-width="1.8" fill="#d6dde6"/><g fill="#24548a"><circle cx="39" cy="20" r="1.4"/><circle cx="44" cy="20" r="1.4"/><circle cx="49" cy="20" r="1.4"/><circle cx="39" cy="26" r="1.4"/><circle cx="44" cy="26" r="1.4"/><circle cx="49" cy="26" r="1.4"/><circle cx="39" cy="32" r="1.4"/><circle cx="44" cy="32" r="1.4"/><circle cx="49" cy="32" r="1.4"/><circle cx="39" cy="38" r="1.4"/><circle cx="44" cy="38" r="1.4"/><circle cx="49" cy="38" r="1.4"/></g></g><path class="icon-ink" d="M30 10q8-6 16 0" fill="none" stroke-width="1.6"/><path class="icon-ink" d="M46 10l-3.5-.5 1.5-3" fill="none" stroke-width="1.6"/><path d="M14 54h36" class="icon-ink" stroke-width="1.5" stroke-dasharray="3 3"/></svg>',
    'hidden': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="1.5" fill="none"><rect x="30" y="10" width="9" height="9" rx="1"/><rect x="41" y="10" width="9" height="9" rx="1"/><rect x="41" y="37" width="9" height="9" rx="1"/></g><path class="icon-ink" d="M21 23q5 9 0 18M21 23h33M28 50h24" stroke-width="2.5" fill="none"/><g class="icon-given" font-size="11" font-weight="700" text-anchor="middle"><text x="14" y="36">7</text><text x="34.5" y="36">8</text><text x="45.5" y="36">4</text><text x="34.5" y="45">7</text></g><text class="icon-pencil" x="45.5" y="18" font-size="8" font-weight="500" text-anchor="middle">2</text></svg>',
    'calcudoku': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="5" y="5" width="54" height="54" stroke-width="3"/><g class="icon-ink" stroke-width="1" fill="none"><path d="M23 5v54M41 5v54M5 23h54M5 41h54"/></g><path class="icon-ink" d="M23 5v36M5 23h18M41 23v36M23 41h36" stroke-width="3" fill="none"/><g class="icon-given" font-size="8" font-weight="700"><text x="8" y="13">6×</text><text x="26" y="13">3−</text><text x="44" y="31">7+</text></g><text class="icon-pencil" x="14" y="37" font-size="13" font-weight="500" text-anchor="middle">2</text></svg>',
    'futoshiki': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="1.5" fill="none"><rect x="10" y="10" width="17" height="17"/><rect x="37" y="10" width="17" height="17"/><rect x="10" y="37" width="17" height="17"/><rect x="37" y="37" width="17" height="17"/></g><g class="icon-ink" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M34 15l-4 3.5 4 3.5"/><path d="M15 34l3.5-4 3.5 4"/></g><text class="icon-given" x="18.5" y="23" font-size="12" font-weight="700" text-anchor="middle">1</text><text class="icon-pencil" x="45.5" y="23" font-size="12" font-weight="500" text-anchor="middle">3</text></svg>',
    'skyscrapers': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="14" y="14" width="40" height="40" stroke-width="3"/><g class="icon-ink" stroke-width="1" fill="none"><path d="M27.3 14v40M40.6 14v40M14 27.3h40M14 40.6h40"/></g><g class="icon-ink" stroke-width="2" fill="none"><path d="M17 51v-7h7v7M30.3 51V37h7v14M43.6 51V31h7v20"/></g><g class="icon-given" font-size="10" font-weight="700" text-anchor="middle"><text x="6" y="51">3</text><text x="20.6" y="10">2</text></g></svg>',
    'hive': '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke-width="1.5"><polygon points="21.5,32.0 26.8,22.9 37.2,22.9 42.5,32.0 37.2,41.1 26.8,41.1" style="fill: var(--fg); stroke: var(--fg)"/><polygon class="icon-paper icon-ink" points="21.5,11.8 26.8,2.7 37.2,2.7 42.5,11.8 37.2,20.9 26.8,20.9"/><polygon class="icon-paper icon-ink" points="38.2,21.9 43.5,12.8 54.0,12.8 59.2,21.9 54.0,31.0 43.5,31.0"/><polygon class="icon-paper icon-ink" points="38.2,42.1 43.5,33.0 54.0,33.0 59.2,42.1 54.0,51.2 43.5,51.2"/><polygon class="icon-paper icon-ink" points="21.5,52.2 26.8,43.1 37.2,43.1 42.5,52.2 37.2,61.3 26.8,61.3"/><polygon class="icon-paper icon-ink" points="4.8,42.1 10.0,33.0 20.5,33.0 25.8,42.1 20.5,51.2 10.0,51.2"/><polygon class="icon-paper icon-ink" points="4.8,21.9 10.0,12.8 20.5,12.8 25.8,21.9 20.5,31.0 10.0,31.0"/></g><g font-size="11" font-weight="700" text-anchor="middle"><text x="32" y="36" style="fill: var(--card)" font-family="Iowan Old Style, Palatino Linotype, Georgia, Noto Serif, serif">H</text><text class="icon-given" x="32" y="17.5">I</text><text class="icon-given" x="48.8" y="27">V</text><text class="icon-given" x="48.8" y="45">E</text></g></svg>',
    'codewords': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="2" fill="#111" stroke="#6b6b66" stroke-width="1"/><g fill="#f8f8f6"><rect x="6" y="6" width="16.5" height="16.5"/><rect x="23.7" y="6" width="16.5" height="16.5"/><rect x="41.5" y="6" width="16.5" height="16.5"/><rect x="6" y="23.7" width="16.5" height="16.5"/><rect x="41.5" y="23.7" width="16.5" height="16.5"/><rect x="6" y="41.5" width="16.5" height="16.5"/><rect x="23.7" y="41.5" width="16.5" height="16.5"/><rect x="41.5" y="41.5" width="16.5" height="16.5"/></g><g fill="#4a4a47" font-size="6" style="font-family: system-ui, sans-serif"><text x="7.5" y="12">3</text><text x="25.2" y="12">12</text><text x="43" y="12">7</text><text x="7.5" y="29.7">5</text><text x="43" y="29.7">1</text><text x="7.5" y="47.5">9</text><text x="25.2" y="47.5">3</text><text x="43" y="47.5">20</text></g><g font-size="10" font-weight="600" text-anchor="middle"><text fill="#24548a" x="14.3" y="20">C</text><text fill="#24548a" x="32" y="20">O</text><text fill="#111" font-family="Iowan Old Style, Palatino Linotype, Georgia, Noto Serif, serif" x="49.8" y="20" font-weight="700">D</text><text fill="#24548a" x="32" y="55.5">C</text></g></svg>',
    'wordhunt': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" fill="none" stroke-width="1"><rect x="9" y="9" width="13" height="13" rx="1.5"/><rect x="25.5" y="9" width="13" height="13" rx="1.5"/><rect x="42" y="9" width="13" height="13" rx="1.5"/><rect x="9" y="25.5" width="13" height="13" rx="1.5"/><rect x="25.5" y="25.5" width="13" height="13" rx="1.5"/><rect x="42" y="25.5" width="13" height="13" rx="1.5"/><rect x="9" y="42" width="13" height="13" rx="1.5"/><rect x="25.5" y="42" width="13" height="13" rx="1.5"/><rect x="42" y="42" width="13" height="13" rx="1.5"/></g><path d="M15.5 15.5L32 32L48.5 15.5" fill="none" stroke="#24548a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/><g class="icon-given" font-size="10" font-weight="700" text-anchor="middle"><text x="15.5" y="19">C</text><text x="32" y="35.5">A</text><text x="48.5" y="19">T</text><text x="32" y="19">R</text><text x="15.5" y="52">S</text><text x="48.5" y="52">E</text></g></svg>',
    'tiptoe': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g fill="#c9c9c2"><rect x="41.3" y="5.5" width="17.2" height="53"/><rect x="22.7" y="41.3" width="18.6" height="17.2"/></g><g class="icon-ink" stroke-width="1" fill="none"><path d="M22.7 4v56M41.3 4v56M4 22.7h56M4 41.3h56"/></g><g class="icon-pencil" font-size="14" font-weight="700" text-anchor="middle" style="font-family: var(--serif)"><text x="32" y="18.5">1</text><text x="32" y="37">2</text></g><path class="icon-ink" d="M46 18.5V8.5" stroke-width="2" stroke-linecap="round"/><path d="M46.8 8.8l7 3-7 3z" fill="#b3201e"/><path class="icon-ink" d="M46 37V27" stroke-width="2" stroke-linecap="round"/><path d="M46.8 27.3l7 3-7 3z" fill="#b3201e"/></svg>',
    'spotdiff': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="1.5" fill="none"><rect x="8" y="10" width="21" height="44" rx="1"/><rect x="35" y="10" width="21" height="44" rx="1"/></g><circle cx="18.5" cy="24" r="5" fill="#d9a521"/><circle cx="45.5" cy="24" r="5" fill="#24548a"/><path d="M12 48l6.5-10 6.5 10z" fill="#1d6b3c"/><path d="M39 48l6.5-10 6.5 10z" fill="#1d6b3c"/><circle cx="45.5" cy="24" r="9" fill="none" stroke="#b3201e" stroke-width="2.2"/></svg>',
    'dotlanes': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="4" y="4" width="56" height="56" rx="2" stroke-width="3"/><g class="icon-ink" stroke-width="1" fill="none"><path d="M22.7 4v56M41.3 4v56M4 22.7h56M4 41.3h56"/></g><g fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.3 13.3H50.7V32" stroke="#c62828"/><path d="M13.3 32V50.7H50.7" stroke="#1565c0"/></g><g font-size="9" font-weight="700" text-anchor="middle" fill="#fff" style="font-family: system-ui, sans-serif"><circle cx="13.3" cy="13.3" r="7" fill="#c62828"/><circle cx="50.7" cy="32" r="7" fill="#c62828"/><circle cx="13.3" cy="32" r="7" fill="#1565c0"/><circle cx="50.7" cy="50.7" r="7" fill="#1565c0"/><text x="13.3" y="16.5">1</text><text x="50.7" y="35.2">1</text><text x="13.3" y="35.2">2</text><text x="50.7" y="53.9">2</text></g></svg>',
    'nonogram': '<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="icon-paper icon-ink" x="20" y="20" width="40" height="40" stroke-width="3"/><g class="icon-pencil"><rect x="30" y="20" width="20" height="10"/><rect x="20" y="30" width="40" height="10"/><rect x="30" y="40" width="20" height="10"/><rect x="40" y="50" width="10" height="10"/></g><g class="icon-ink" stroke-width="1" fill="none"><path d="M30 20v40M40 20v40M50 20v40M20 30h40M20 40h40M20 50h40"/></g><g class="icon-given" font-size="9" font-weight="700" text-anchor="middle"><text x="25" y="15">1</text><text x="35" y="15">3</text><text x="45" y="15">4</text><text x="55" y="15">1</text><text x="11" y="28.5">2</text><text x="11" y="38.5">4</text><text x="11" y="48.5">2</text><text x="11" y="58.5">1</text></g></svg>'
  };

  // Hidden search words (Categories search only, never shown).
  var TWO = '2 players two players friend pass and play';
  var TAGS = {
    sudoku: 'numbers logic', calcudoku: 'numbers maths cages', futoshiki: 'numbers logic', skyscrapers: 'numbers logic towers', tiptoe: 'mines logic',
    nonogram: 'picture logic paint', dotlanes: 'lines pairs paths', spotdiff: 'differences picture find',
    hidden: 'maths math division multiplication long division', letters: 'maths math addition cryptarithm alphametic',
    target: 'maths math arithmetic countdown add subtract multiply divide', barmodels: 'maths math word problems model',
    anglehunt: 'maths math angles geometry triangle', shapearea: 'maths math area perimeter geometry shapes',
    fractions: 'maths math fractions halves quarters',
    word: 'letters guess five', hive: 'letters spelling', codewords: 'crossword cipher letters', wordhunt: 'word search letters',
    suitsort: 'solitaire patience cards', golf: 'solitaire patience cards', spider: 'solitaire patience cards', klondike: 'solitaire patience cards',
    eights: 'cards wild', gin: 'rummy cards ' + TWO, pipdefenders: 'card game cards solo strategy heroes deck deckbuilder villain', pipflip: 'cards push your luck bots ' + TWO,
    '2048': 'numbers slide merge', snake: 'arcade', fence: 'trap cat', tackwheel: 'arcade timing', carpark: 'sliding puzzle cars traffic', rollbrick: 'block roll puzzle', pipswap: 'match 3 swap buttons sewing levels puzzle',
    pipfarm: 'idle clicker dice farm',
    chess: 'chess ' + TWO, xiangqi: 'chess xiangqi ' + TWO, animalchess: 'chess jungle dou shou qi ' + TWO,
    stacktac: 'tic tac toe noughts crosses ' + TWO, fivemoves: 'cards strategy ' + TWO, seabattle: 'ships guess ' + TWO,
    kingdoms: 'strategy map ' + TWO, mancala: 'oware sowing ' + TWO,
    dice: 'roguelite roguelike dungeon dice', pipburrow: 'maze labyrinth dungeon crawler first person map dice', tile: 'roguelike dungeon hex', bugpath: 'tower defence defense bugs', pipparade: 'rpg party heroes blocks chain match action adventure boss', pipswirl: 'orbs match puzzle rpg heroes drag combo'
  };
  var GAMES = [
    { id: 'sudoku', name: 'Sudoku', sub: 'Six levels, Easy to Extreme.', group: 'grids', daily: true, open: timed('og.sudoku.v1') },
    { id: 'calcudoku', name: 'CalcuDoku', sub: 'Cages add up to their target.', group: 'grids', daily: true, open: timed('og.calcudoku.v1') },
    { id: 'futoshiki', name: 'Futoshiki', sub: 'Numbers with < and > signs.', group: 'grids', daily: true, open: timed('og.futoshiki.v1') },
    { id: 'skyscrapers', name: 'Skyscrapers', sub: 'Edge clues count the towers.', group: 'grids', daily: true, open: timed('og.skyscrapers.v1') },
    { id: 'tiptoe', name: 'Minesweeper', sub: 'Find the hidden hazards. No guessing.', group: 'grids', daily: true,
      open: function (get) {
        var s = get('og.tiptoe.v1');
        return s && s.code && !s.over && s.moves > 0 ? { code: s.code, time: mmss(s.elapsed) } : null;
      } },
    { id: 'nonogram', name: 'Nonogram', sub: 'Paint the hidden picture.', group: 'pics', daily: true, open: timed('og.nonogram.v1') },
    { id: 'dotlanes', name: 'Dot Lanes', sub: 'Join each pair. Fill every cell.', group: 'pics', daily: true,
      open: function (get) {
        var s = get('og.dotlanes.v1');
        return s && s.id && !s.over && s.moves > 0 ? { code: s.label || '', time: mmss(s.elapsed) } : null;
      } },
    { id: 'spotdiff', name: 'Spot the Difference', sub: 'Find what changed in the second picture.', group: 'pics', daily: true,
      open: function (get) {
        var s = get('og.spotdiff.v1'), c = s && s.cur;
        if (!c || typeof c.code !== 'string' || !((c.found && c.found.length) || c.t >= 1000)) return null;
        var m = /^([a-z]+)-(\d{4})$/.exec(c.code);
        return { code: c.day ? 'Daily' : m ? m[1].charAt(0).toUpperCase() + m[1].slice(1) + ' ' + (+m[2]) : c.code, time: mmss(c.t) };
      } },
    { id: 'hidden', name: 'Hidden Sums', sub: 'Fill in the long division or multiplication.', group: 'maths', daily: true,
      stats: ['hidden-div', 'hidden-mul'],
      open: function (get) {
        // Two tabs, two saves: the tab last used first.
        var set = get('og.hidden.settings'), first = set && set.mode === 'M' ? 'M' : 'D';
        return timed('og.hidden.' + first + '.v1', hints)(get) || timed('og.hidden.' + (first === 'M' ? 'D' : 'M') + '.v1', hints)(get);
      } },
    { id: 'letters', name: 'Letter Sums', sub: 'Crack the digits behind the letters.', group: 'maths', daily: true, open: timed('og.letters.v1', hints) },
    { id: 'target', name: 'Target Sums', sub: 'Six numbers, one target.', group: 'maths', daily: true, open: timed('og.target.v1', function (s) { return s.steps && s.steps.length > 0; }) },
    { id: 'barmodels', name: 'Bar Models', sub: 'Draw the story as bars, P4 to P6.', group: 'maths', daily: true, open: timed('og.bars.v1', function (s) { return s.hints > 0 || s.tries > 0; }) },
    { id: 'anglehunt', name: 'Angle Hunt', sub: 'Find the angle x, P4 to Challenge.', group: 'maths', daily: true, open: timed('og.anglehunt.v1', function (s) { return (s.lines && s.lines.length > 0) || s.hints > 0; }) },
    { id: 'shapearea', name: 'Shape Area', sub: 'Find the side, the area or the perimeter.', group: 'maths', daily: true,
      open: timed('og.shapearea.v1', function (s) { return (s.hist && s.hist.length > 0) || s.hints > 0 || s.wrong > 0; }) },
    { id: 'fractions', name: 'Fraction Pieces', sub: 'Cut, fill and balance fraction pieces.', group: 'maths', daily: true, open: timed('og.fracs.v1', function (s) { return (s.acts && s.acts.length > 0) || !!s.buf; }) },
    { id: 'word', name: 'Word', sub: 'Five letters, six tries.', group: 'word', daily: true,
      open: function (get) {
        var s = get('og.word.v1');
        return s && !s.done && s.code && s.rows && s.rows.length ? { code: s.code, time: s.rows.length + '/6' } : null;
      } },
    { id: 'hive', name: 'Middle Letter', sub: 'Seven letters, one in the middle.', group: 'word', daily: true,
      open: function (get) {
        var s = get('og.hive.v1');
        return s && !s.full && s.code && s.found && s.found.length ? { code: s.code, time: s.found.length + (s.found.length === 1 ? ' word' : ' words') } : null;
      } },
    { id: 'codewords', name: 'Codewords', sub: 'Each number is one letter.', group: 'word', daily: true, open: timed('og.codewords.v1', hints) },
    { id: 'wordhunt', name: 'Word Hunt', sub: 'Trace words on a letter grid.', group: 'word', daily: true,
      open: function (get) {
        var s = get('og.wordhunt.v1');
        return s && !s.over && s.code && s.found && s.found.length ? { code: s.code, time: s.found.length + (s.found.length === 1 ? ' word' : ' words') } : null;
      } },
    { id: 'suitsort', name: 'FreeCell', sub: 'Sort a deck home with four spare cells.', group: 'cards', daily: true, open: function (get) {
      var s = get('og.suitsort.v1');
      return s && s.code && !s.won && s.moves && s.moves.length ? { code: s.code, time: mmss(s.elapsed) } : null;
    } },
    { id: 'eights', name: 'Crazy Eights', sub: 'Match suit or rank; 8s are wild.', group: 'cards', open: function (get) {
      var s = get('og.eights.v1'), g = s && s.g;
      return g && (g.phase === 'play' || g.phase === 'suit') && (g.round > 1 || g.pile.length > 1) ? { code: s.mode === 'two' ? '2 players' : 'vs computer', time: 'Round ' + g.round } : null;
    } },
    { id: 'golf', name: 'Golf', sub: 'Clear seven columns one rank up or down.', group: 'cards', daily: true, open: function (get) {
      var s = get('og.golf.v1');
      if (!s || !s.code || !s.moves) return null;
      if (s.nine && s.nine.scores && (s.moves.length || s.nine.scores.length) && !(s.over && s.nine.scores.length >= 9)) return { code: s.nine.start || s.code, time: 'Hole ' + s.nine.hole + '/9' };
      return !s.over && s.moves.length ? { code: s.code, time: s.moves.length + (s.moves.length === 1 ? ' move' : ' moves') } : null;
    } },
    { id: 'spider', name: 'Spider', sub: 'Build K to A runs of one suit, 1, 2 or 4 suits.', group: 'cards', daily: true, open: function (get) {
      var s = get('og.spider.v1');
      return s && s.code && !s.won && s.moves && s.moves.length ? { code: s.code, time: mmss(s.elapsed) } : null;
    } },
    { id: 'klondike', name: 'Klondike', sub: 'Classic patience: turn the stock, build down.', group: 'cards', daily: true, open: function (get) {
      var s = get('og.klondike.v1');
      return s && s.code && !s.won && s.moves && s.moves.length ? { code: s.code, time: mmss(s.elapsed) } : null;
    } },
    { id: 'gin', name: 'Gin Rummy', sub: 'Sets, runs and a knock. Play the computer or a friend.', group: 'cards', open: function (get) {
      var s = get('og.gin.v1');
      if (!s || !s.hands || !s.hands.length) return null;
      var h = s.hands[s.hands.length - 1];
      return h && h.moves && (h.moves.length || s.hands.length > 1) && !s.rec ? { code: s.mode === 'two' ? '2 players' : 'vs computer', time: 'Hand ' + s.hands.length } : null;
    } },
    { id: 'pipdefenders', name: 'Pip Defenders', sub: 'Solo hero cards: beat the villain before the mess wins.', group: 'cards', open: function (get) {
      var s = get('og.pipdefenders.v1'), r = s && s.run, hn = { tin: 'Tin Knight', ninja: 'Fold Ninja', witch: 'Kitchen Witch' }, vn = { dust: 'Dust King', mildew: 'Lady Mildew' };
      return r && !r.over && hn[r.hero] && vn[r.villain] ? { code: hn[r.hero] + ' vs ' + vn[r.villain], time: 'Round ' + r.round } : null;
    } },
    { id: 'pipflip', name: 'Pip Flip', sub: 'Flip or stay: a second number is a bust. 2-4 players or bots.', group: 'cards', open: function (get) {
      var s = get('og.pipflip.v1'), g = s && s.g;
      return g && g.phase !== 'game' && g.n && (g.round > 1 || (g.discard && g.discard.length) || (g.hands || []).some(function (h) { return h.nums.length + h.mods.length + (h.spare ? 1 : 0) > 1 || h.st !== 'in'; })) ? { code: g.n + ' players', time: 'Round ' + g.round } : null;
    } },
    { id: '2048', name: '2048', sub: 'Slide and merge to 2048.', group: 'quick',
      open: function (get) {
        var s = get('og.2048.v1');
        return s && s.score > 0 && !s.recorded ? { code: '', time: 'Score ' + s.score } : null;
      } },
    { id: 'snake', name: 'Snake', sub: 'Eat apples, grow longer.', group: 'quick',
      open: function (get) {
        var s = get('og.snake.v1');  // only kept while a game is paused
        return s && s.st && !s.st.over ? { code: '', time: 'Length ' + (s.st.snake ? s.st.snake.length : 0) } : null;
      } },
    { id: 'fence', name: 'Hem In', sub: 'Fence the runner in before it gets out.', group: 'quick', daily: true,
      open: function (get) {
        var s = get('og.fence.v1');
        return s && s.code && !s.result && s.moves && s.moves.length ? { code: s.code, time: 'Fence ' + s.moves.length } : null;
      } },
    { id: 'tackwheel', name: 'Tack Wheel', sub: 'Tap to stick tacks in a turning wheel.', group: 'quick', daily: true,
      open: function (get) {
        var s = get('og.tackwheel.v1'), c = s && s.cur;
        return c && c.pins && (c.pins.length || c.fails) ? { code: c.lv === 'daily' ? 'Daily' : 'Level ' + c.lv, time: c.pins.length + (c.pins.length === 1 ? ' tack' : ' tacks') } : null;
      } },
    { id: 'carpark', name: 'Car Park', sub: 'Slide the cars, free the red one.', group: 'quick', daily: true,
      open: function (get) {
        var s = get('og.carpark.v1');
        return s && s.id && !s.won && s.hist && s.hist.length ? { code: /^L\d+$/.test(s.id) ? 'Level ' + s.id.slice(1) : s.id, time: 'Move ' + s.hist.length } : null;
      } },
    { id: 'rollbrick', name: 'Roll Brick', sub: 'Tip the brick into the hole.', group: 'quick', daily: true,
      open: function (get) {
        var s = get('og.rollbrick.v1'), c = s && s.cur;
        return c && typeof c.path === 'string' && c.path.length ? { code: c.lv === 'daily' ? 'Daily' : 'Level ' + c.lv, time: c.path.length + (c.path.length === 1 ? ' move' : ' moves') } : null;
      } },
    { id: 'pipswap', name: 'Pip Swap', sub: 'Swap buttons to make 3 in a line. 40 levels.', group: 'quick', daily: true,
      open: function (get) {
        var s = get('og.pipswap.v1'), c = s && s.cur;
        return c && !c.over && c.used > 0 ? { code: c.id === 'daily' ? 'Daily' : 'Level ' + c.id, time: c.moves + (c.moves === 1 ? ' move left' : ' moves left') } : null;
      } },
    { id: 'pipfarm', name: 'Pip Farm', sub: 'Roll dice, grow pips, even while away.', group: 'quick',
      open: function (get) {
        var s = get('og.pipfarm.v1');
        return s && s.life > 0 ? { code: s.seeds ? s.seeds + (s.seeds === 1 ? ' seed' : ' seeds') : '', time: PipFmt(s.pips) + ' pips' } : null;
      } },
    { id: 'chess', name: 'Chess', sub: 'Play a friend or the computer.', group: 'two',
      open: function (get) {
        var s = get('og.chess.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.mode === 'cpu' ? 'vs computer' : '', time: 'Move ' + (Math.floor(s.moves.length / 2) + 1) } : null;
      } },
    { id: 'xiangqi', name: 'Chinese Chess', zh: '象棋', sub: 'Play a friend or the computer.', group: 'two',
      open: function (get) {
        var s = get('og.xiangqi.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.mode === 'cpu' ? 'vs computer' : '', time: 'Move ' + s.moves.length } : null;
      } },
    { id: 'animalchess', name: 'Animal Chess', sub: 'Lead an animal into the other den.', group: 'two',
      open: function (get) {
        var s = get('og.animalchess.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.mode === 'cpu' ? 'vs computer' : '', time: 'Move ' + s.moves.length } : null;
      } },
    { id: 'stacktac', name: 'Cup Cover', sub: 'Big cups cover small ones.', group: 'two',
      open: function (get) {
        var s = get('og.stacktac.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.n === 4 ? '4x4' : '', time: 'Move ' + s.moves.length } : null;
      } },
    { id: 'fivemoves', name: 'Five Moves', sub: 'Two players, five cards.', group: 'two',
      open: function (get) {
        var s = get('og.fivemoves.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.code || '', time: 'Move ' + s.moves.length } : null;
      } },
    { id: 'seabattle', name: 'Sea Battle', sub: 'Hidden ships. Pass the phone.', group: 'two',
      open: function (get) {
        var s = get('og.seabattle.v1');
        if (!s || s.phase === 'over' || !s.shots) return null;
        if (s.phase === 'setup') return (s.turn === 1 || (s.draft && s.draft.length)) ? { code: '', time: 'Placing ships' } : null;
        return { code: '', time: 'Shot ' + (s.shots[0].length + s.shots[1].length) };
      } },
    { id: 'kingdoms', name: 'Map Rivals', sub: 'Grow, explore, take the capital.', group: 'two',
      open: function (get) {
        var s = get('og.kingdoms.v1');
        return s && s.phase === 'play' && s.code ? { code: s.code, time: 'Turn ' + s.round } : null;
      } },
    { id: 'mancala', name: 'Mancala', sub: 'Sow seeds round, fill your store.', group: 'two',
      open: function (get) {
        var s = get('og.mancala.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.mode === 'two' ? '' : s.mode === 'hard' ? 'vs Hard' : 'vs Easy', time: 'Move ' + s.moves.length } : null;
      } },
    { id: 'dice', name: 'Pip Climb', sub: 'Roll dice, beat foes, climb 3 floors.', group: 'adventure', daily: true,
      open: function (get) {
        var s = get('og.dice.v2');
        return s && s.code && s.phase && s.phase !== 'over' ? { code: s.code, time: 'Floor ' + s.floor } : null;
      } },
    { id: 'pipburrow', name: 'Pip Burrow', sub: 'Walk a pencil maze, map it, roll to beat foes.', group: 'adventure',
      open: function (get) {
        var s = get('og.pipburrow.v1');
        return s && s.v === 1 && s.code && s.phase !== 'won' && s.steps > 0 ? { code: s.code, time: 'Floor ' + (s.fl + 1) } : null;
      } },
    { id: 'tile', name: 'Tile Crawler', sub: 'One step a turn on a hex board. 8 floors.', group: 'adventure', daily: true,
      open: function (get) {
        var s = get('og.tile.v1');
        return s && s.code && s.code !== 'guide' && ['play', 'gift', 'depth'].indexOf(s.phase) >= 0 ? { code: s.code, time: 'Floor ' + s.floor } : null;
      } },
    { id: 'bugpath', name: 'Bug Path', sub: 'Build towers, stop the bugs.', group: 'adventure',
      open: function (get) {
        var s = get('og.bugpath.v2') || get('og.bugpath.v1'), r = s && s.run, names = { 1: 'Switchback', 2: 'Spiral', 3: 'Two Gates', 4: 'Margin', 5: 'Staple Run', 6: 'Lawn', 7: 'Flower Bed', 8: 'Pond Edge', 9: 'Hose Line', 10: 'Mole Hill', 11: 'Counter', 12: 'Sink', 13: 'Stove', 14: 'Pantry', 15: 'Big Kitchen', 16: 'Trunk Room', 17: 'Rafters', 18: 'Old Rug', 19: 'Chimney', 21: 'Oil Stain', 22: 'Tool Wall', 23: 'Car Bay', 24: 'Paint Shelf', 25: 'Big Garage', 26: 'Gutter Run', 27: 'Skylight', 28: 'Slate Cross', 29: 'Weather Vane', 30: 'Storm Roof', 20: 'Spider Loft' };
        return r && names[r.map] && (r.wave > 0 || (r.towers && r.towers.length)) ? { code: names[r.map], time: 'Wave ' + (r.wave + 1) } : null;
      } },
    { id: 'pipparade', name: 'Pip Parade', sub: 'Tap block chains, lead Pip and friends.', group: 'adventure',
      open: function (get) {
        // v1.175.0: 5 worlds x 5 stages (stage i: world i / 5, number i % 5 + 1); a save from before has no wv and no run
        var s = get('og.pipparade.v1'), r = s && s.wv >= 2 && s.run, names = ['Hallway', 'Kitchen', 'Bathroom', 'Stairs', 'Attic'], w = r ? Math.floor(r.stage / 5) : -1;
        return r && names[w] && r.phase !== 'won' && r.phase !== 'lost' ? { code: 'Stage ' + (w + 1) + '.' + (r.stage % 5 + 1) + ': ' + names[w], time: 'Wave ' + (r.wave + 1) } : null;
      } },
    { id: 'pipswirl', name: 'Pip Swirl', sub: 'Drag one orb, pop lines, your heroes hit.', group: 'adventure',
      open: function (get) {
        var s = get('og.pipswirl.v1'), r = s && s.run, names = { s1: 'Meadow', s2: 'Brook', s3: 'Mill', s4: 'Bramble', s5: 'Lantern Path', s6: 'Cloud Steps', s7: 'Moon Pool', s8: 'Sun Peak',
          trialL: 'Leaf Trial', trialW: 'Wave Trial', trialE: 'Ember Trial', trialG: 'Glow Trial', maze: 'Straight Maze', gate: 'Moon Gate', rush: 'Boss Rush' };
        return r && !r.over && names[r.place] ? { code: names[r.place], time: 'Wave ' + ((r.wave | 0) + 1) } : null;
      } }
  ];
  GAMES.forEach(function (g) {
    g.url = 'games/' + g.id + '/';
    if (!g.stats) g.stats = [g.id];
    g.icon = ICONS[g.id];
    g.tags = TAGS[g.id] || '';
  });

  // ---- Categories v2 (v1.122.0): search, chips, list / grid, Recently played ----
  // Chips follow GROUPS, with short names. og.cats.v1 = { chip, view }; the search text is never kept.
  var CATS_KEY = 'og.cats.v1';
  var SHORT = { grids: 'Number grids', pics: 'Pictures', maths: 'Maths', word: 'Word', cards: 'Cards', quick: 'Quick', adventure: 'Adventure', two: 'Two players' };
  var CHIPS = [{ id: 'all', name: 'All' }].concat(GROUPS.map(function (g) { return { id: g.id, name: SHORT[g.id] || g.name }; }));
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  // 4: the name starts with it, 3: a word of the name does, 2: somewhere in the name,
  // 1: a word of the sub line, the tags or the Chinese name starts with it. 0: no match.
  function score(g, q) {
    q = norm(q).trim();
    if (!q) return 0;
    var n = norm(g.name);
    if (n.indexOf(q) === 0) return 4;
    if ((' ' + n).indexOf(' ' + q) >= 0) return 3;
    if (n.indexOf(q) >= 0) return 2;
    var more = ' ' + norm(g.sub + ' ' + g.tags).replace(/[^a-z0-9]+/g, ' ') + ' ' + (g.zh || '');
    return more.indexOf(' ' + q) >= 0 || (g.zh && g.zh.indexOf(q) >= 0) ? 1 : 0;
  }
  // Every game that matches, best first, then A to Z.
  function search(q) {
    return GAMES.map(function (g) { return { g: g, s: score(g, q) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s || a.g.name.localeCompare(b.g.name); })
      .map(function (x) { return x.g; });
  }
  function chipGames(id) { return GAMES.filter(function (g) { return id === 'all' || g.group === id; }); }
  // The last n games opened (og.recent.v1 = { id: time }), latest first.
  function recentGames(rec, n) {
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return [];
    return GAMES.filter(function (g) { return +rec[g.id] > 0; })
      .map(function (g) { return { game: g, t: +rec[g.id] }; })
      .sort(function (a, b) { return b.t - a.t; }).slice(0, n || 4);
  }
  function ago(t, now) {
    var m = Math.floor(((now || Date.now()) - t) / 60000), h = Math.floor(m / 60);
    return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : h < 24 ? h + ' h ago' : h < 48 ? 'Yesterday' : Math.floor(h / 24) + ' days ago';
  }
  function catsPrefs() {
    var d = get(CATS_KEY);
    d = d && typeof d === 'object' ? d : {};
    return { chip: CHIPS.some(function (c) { return c.id === d.chip; }) ? d.chip : 'all', view: d.view === 'grid' ? 'grid' : 'list' };
  }

  // ---- reading saved data (every read survives bad or blocked storage) ----
  function store() { try { return root.localStorage || null; } catch (e) { return null; } }
  function get(key) {
    var s = store();
    try { return s ? JSON.parse(s.getItem(key)) : null; } catch (e) { return null; }
  }
  function put(key, v) {
    var s = store();
    try { if (s) s.setItem(key, JSON.stringify(v)); } catch (e) { /* not saved */ }
  }

  // A short id of the raw saved text a game's open() read: it changes whenever the save does.
  function stampOf(text) {
    var h = 5381;
    for (var i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
    return h.toString(36) + '.' + text.length;
  }
  function hiddenRows() {
    var h = get(HIDE_KEY);
    return h && typeof h === 'object' && !Array.isArray(h) ? h : {};
  }
  // Hide one game's Continue row for the save it has now (stamp), or show it again (stamp null).
  function setHidden(id, stamp) {
    var h = hiddenRows();
    if (stamp) h[id] = stamp; else delete h[id];
    put(HIDE_KEY, h);
  }

  // Games in progress, the one opened last first. Games never marked come after, in menu order.
  // Rows hidden with their x are left out while their save is unchanged; all=true keeps them.
  function inProgress(all) {
    var recent = get(RECENT_KEY) || {}, hid = hiddenRows(), out = [], s = store();
    GAMES.forEach(function (g, i) {
      var o = null, raw = [];
      function read(key) {
        var v = null;
        try { v = s ? s.getItem(key) : null; } catch (e) { v = null; }
        // Opening a game marks it paused; that is not playing, so it does not count as a change.
        raw.push(key + '=' + String(v).replace(/"paused":(true|false),?/g, ''));
        try { return JSON.parse(v); } catch (e) { return null; }
      }
      try { o = g.open(read); } catch (e) { o = null; }
      if (!o) return;
      var stamp = stampOf(raw.join('\n'));
      if (!all && hid[g.id] === stamp) return;
      out.push({ game: g, info: o, t: +recent[g.id] || 0, i: i, stamp: stamp });
    });
    out.sort(function (a, b) { return b.t - a.t || a.i - b.i; });
    return out;
  }

  function dailyDone(g) {
    var S = root.Stats;
    if (!S || !S.dailyDone) return false;
    return g.stats.some(function (id) { return S.dailyDone(id); });
  }
  function streak(g) {
    var S = root.Stats, n = 0;
    if (!S) return 0;
    g.stats.forEach(function (id) { try { n = Math.max(n, S.summary(id).streak || 0); } catch (e) { /* none */ } });
    return n;
  }

  // ---- My games ----
  function ids() { return GAMES.map(function (g) { return g.id; }); }
  function byId(id) { for (var i = 0; i < GAMES.length; i++) if (GAMES[i].id === id) return GAMES[i]; return null; }
  function clean(list) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (id) { if (byId(id) && out.indexOf(id) < 0) out.push(id); });
    return out;
  }
  // First load of v1.44.0 (no og.mygames.v1): the three defaults, plus every game this player
  // has opened (og.recent.v1), saved (an og.<id>.* key) or has stats for. Opened last comes first.
  function firstList() {
    var s = store(), keys = [], recent = get(RECENT_KEY), S = root.Stats;
    if (!recent || typeof recent !== 'object') recent = {};
    try { for (var i = 0; s && i < s.length; i++) keys.push(s.key(i)); } catch (e) { /* none */ }
    var used = GAMES.filter(function (g) {
      if (+recent[g.id] > 0) return true;
      if (keys.some(function (k) { return k && k.indexOf('og.' + g.id + '.') === 0; })) return true;
      return !!S && g.stats.some(function (id) { try { return S.summary(id).played > 0; } catch (e) { return false; } });
    }).map(function (g, i) { return { id: g.id, t: +recent[g.id] || 0, i: i }; });
    used.sort(function (a, b) { return b.t - a.t || a.i - b.i; });
    return clean(used.map(function (x) { return x.id; }).concat(DEFAULT_MINE));
  }
  function mineData() {
    var d = get(MINE_KEY);
    if (d && typeof d === 'object' && Array.isArray(d.ids)) return { ids: clean(d.ids), seen: Array.isArray(d.seen) ? d.seen.slice() : [] };
    d = { ids: firstList(), seen: ids() };
    put(MINE_KEY, d);
    return d;
  }
  function mine() { return mineData().ids; }
  function saveMine(list) { var d = mineData(); d.ids = clean(list); put(MINE_KEY, d); return d.ids; }
  function markSeen(id) {
    var d = mineData();
    if (d.seen.indexOf(id) < 0) { d.seen.push(id); put(MINE_KEY, d); }
  }
  function addGame(id) { markSeen(id); var l = mine(); if (l.indexOf(id) < 0) l.push(id); return saveMine(l); }
  function removeGame(id) { return saveMine(mine().filter(function (x) { return x !== id; })); }
  // Move one place up (dir -1) or down (+1).
  function moveGame(id, dir) {
    var l = mine(), i = l.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= l.length) return l;
    l[i] = l[j]; l[j] = id;
    return saveMine(l);
  }
  function isNew(id) {
    var r = get(RECENT_KEY);
    return mineData().seen.indexOf(id) < 0 && !(r && +r[id] > 0);
  }

  // ---- drawing (index.html only) ----
  var ARROW = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var CHEVRON = '<svg class="ic chev" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
  var CROSS = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var TICK = '<svg class="ic tick" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>';

  function el(doc, tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  var UP = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>';
  var DOWN = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
  var PLUS = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';

  function btn(doc, cls, label, html) {
    var b = el(doc, 'button', cls);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    if (html) b.insertAdjacentHTML('beforeend', html);
    return b;
  }
  // Name, Chinese name, subtitle (the same for My games and Categories).
  function cardText(doc, g, isNewGame) {
    var t = el(doc, 'div', 'c-text'), h = el(doc, 'h3', null, g.name);
    if (isNewGame) { h.appendChild(doc.createTextNode(' ')); h.appendChild(el(doc, 'span', 'new-tag', 'New')); }
    t.appendChild(h);
    if (g.zh) { var z = el(doc, 'p', 'sub', g.zh); z.lang = 'zh-Hant'; t.appendChild(z); }
    t.appendChild(el(doc, 'p', 'c-sub', g.sub));
    return t;
  }

  // My games: two cards a row. Edit turns them into rows with up, down and Remove.
  var editing = false;
  function drawMine(doc, focus) {
    var host = doc.getElementById('mine-list'), edit = doc.getElementById('mine-edit');
    if (!host) return;
    var list = mine();
    host.textContent = '';
    if (!list.length) editing = false;
    host.className = editing ? 'm-edit' : 'cards';
    if (edit) {
      edit.hidden = !list.length;
      edit.textContent = editing ? 'Done' : 'Edit';
      edit.setAttribute('aria-pressed', String(editing));
    }
    var empty = doc.getElementById('mine-empty');
    if (empty) empty.hidden = !!list.length;
    list.forEach(function (id, i) {
      var g = byId(id), li = el(doc, 'li');
      li.setAttribute('data-game', id);
      if (!editing) {
        var a = el(doc, 'a', 'game-card');
        a.href = g.url;
        a.setAttribute('data-game', id);
        a.insertAdjacentHTML('beforeend', g.icon);
        var t = cardText(doc, g);
        var st = el(doc, 'p', 'c-meta');
        st.hidden = true;
        t.appendChild(st);
        a.appendChild(t);
        li.appendChild(a);
      } else {
        li.className = 'm-row';
        li.insertAdjacentHTML('beforeend', g.icon);
        li.appendChild(el(doc, 'span', 'm-name', g.name));
        var up = btn(doc, 'm-btn m-up', 'Move ' + g.name + ' up', UP), down = btn(doc, 'm-btn m-down', 'Move ' + g.name + ' down', DOWN);
        var rm = btn(doc, 'm-btn m-rm', 'Remove ' + g.name + ' from My games', CROSS);
        up.disabled = i === 0;
        down.disabled = i === list.length - 1;
        up.addEventListener('click', function () { moveGame(id, -1); drawMine(doc, { id: id, act: 'm-up' }); });
        down.addEventListener('click', function () { moveGame(id, 1); drawMine(doc, { id: id, act: 'm-down' }); });
        rm.addEventListener('click', function () {
          removeGame(id);
          var next = list[i + 1] || list[i - 1];
          drawMine(doc, next ? { id: next, act: 'm-rm' } : { done: true });
        });
        li.appendChild(up);
        li.appendChild(down);
        li.appendChild(rm);
      }
      host.appendChild(li);
    });
    if (focus) {
      var to = null;
      if (focus.id) {
        to = host.querySelector('li[data-game="' + focus.id + '"] .' + focus.act);
        if (to && to.disabled) to = host.querySelector('li[data-game="' + focus.id + '"] .m-btn:not([disabled])');
      }
      to = to || (edit && !edit.hidden ? edit : doc.getElementById('add-more'));
      if (to) to.focus();
    }
    drawToday(doc);
    drawStreaks(doc);
  }

  // Categories (v1.122.0): a sticky search row with the list / grid switch, group chips with counts,
  // Recently played (All, no search), then the games: list rows (as before) or grid tiles.
  // The card opens the game; Add / Remove (or the tile's corner + / tick) changes My games.
  var cv = { q: '', chip: 'all', view: 'list', built: false, sayT: 0, toastT: 0 };
  var GRID = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/></svg>';
  var LIST = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="4.5" width="4" height="4" rx=".8"/><rect x="4" y="10" width="4" height="4" rx=".8"/><rect x="4" y="15.5" width="4" height="4" rx=".8"/><path d="M11 6.5h9M11 12h9M11 17.5h9"/></svg>';
  var FIND = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20"/></svg>';
  var DAY = '<svg class="ic cv-day" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>';
  var TICK3 = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  // Where a long one-word name may break in a 3-across tile (a soft hyphen).
  var BRK = { skyscrapers: 'Sky\u00ADscrapers', calcudoku: 'Calcu\u00ADDoku', futoshiki: 'Futo\u00ADshiki', nonogram: 'Nono\u00ADgram',
    klondike: 'Klon\u00ADdike', codewords: 'Code\u00ADwords', tiptoe: 'Mine\u00ADsweeper', spotdiff: 'Spot the Differ\u00ADence' };
  function calm() { try { return root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return true; } }
  function plural(n) { return n === 1 ? '1 game' : n + ' games'; }

  function buildCats(doc) {
    var view = doc.getElementById('view-cats'), host = doc.getElementById('groups');
    var p = catsPrefs();
    cv.chip = p.chip; cv.view = p.view; cv.built = true;
    var top = el(doc, 'div', 'cv-top'), box = el(doc, 'div', 'cv-search');
    box.insertAdjacentHTML('beforeend', FIND);
    var inp = el(doc, 'input');
    inp.type = 'search'; inp.id = 'cv-q'; inp.placeholder = 'Search ' + GAMES.length + ' games';
    inp.setAttribute('aria-label', 'Search games'); inp.setAttribute('aria-controls', 'groups');
    inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('enterkeyhint', 'search');
    var clr = btn(doc, 'cv-clear', 'Clear search', CROSS);
    clr.id = 'cv-clear';
    box.appendChild(inp); box.appendChild(clr);
    var sw = btn(doc, 'cv-view');
    sw.id = 'cv-view';
    top.appendChild(box); top.appendChild(sw);
    var chips = el(doc, 'div', 'cv-chips');
    chips.id = 'cv-chips';
    chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Show');
    CHIPS.forEach(function (c) {
      var b = btn(doc, 'cv-chip');
      b.setAttribute('data-chip', c.id);
      b.appendChild(el(doc, 'span', null, c.name));
      b.appendChild(doc.createTextNode(' '));
      b.appendChild(el(doc, 'span', 'cv-n', String(chipGames(c.id).length)));
      b.addEventListener('click', function () { setChip(doc, c.id); });
      chips.appendChild(b);
    });
    var rec = el(doc, 'section', 'cv-recent');
    rec.id = 'cv-recent';
    rec.setAttribute('aria-labelledby', 'cv-rh');
    var live = el(doc, 'p', 'vh');
    live.id = 'cv-live'; live.setAttribute('aria-live', 'polite');
    var toast = el(doc, 'div', 'toast cv-toast');
    toast.id = 'cv-toast'; toast.setAttribute('role', 'status'); toast.hidden = true;
    [top, chips, rec, live].forEach(function (n) { view.insertBefore(n, host); });
    doc.body.appendChild(toast);

    inp.addEventListener('input', function () {
      cv.q = inp.value;
      // Typing searches every game: a chosen chip goes back to All.
      if (cv.q.trim() && cv.chip !== 'all') { cv.chip = 'all'; saveCats(); }
      drawCats(doc, null, 'filter');
      say(doc);
    });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && inp.value) { e.preventDefault(); clearQ(doc); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        var f = search(cv.q);
        if (f.length === 1) { var a = host.querySelector('a[data-game]'); if (a) a.click(); }
      }
    });
    clr.addEventListener('click', function () { clearQ(doc); inp.focus(); });
    sw.addEventListener('click', function () {
      cv.view = cv.view === 'grid' ? 'list' : 'grid';
      saveCats();
      drawCats(doc, null, 'morph');
    });
    doc.addEventListener('keydown', function (e) {
      var a = doc.activeElement;
      if (e.key === '/' && !view.hidden && !e.ctrlKey && !e.metaKey && !e.altKey && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) { e.preventDefault(); inp.focus(); }
    });
  }
  function saveCats() { put(CATS_KEY, { chip: cv.chip, view: cv.view }); }
  function clearQ(doc) {
    var inp = doc.getElementById('cv-q');
    if (inp) inp.value = '';
    cv.q = '';
    drawCats(doc, null, 'filter');
    say(doc);
  }
  function setChip(doc, id) {
    if (id === cv.chip && !cv.q.trim()) return;
    var a = chipAt(cv.chip), b = chipAt(id);
    cv.chip = id; cv.q = '';
    var inp = doc.getElementById('cv-q');
    if (inp) inp.value = '';
    saveCats();
    drawCats(doc, null, b >= a ? 'right' : 'left');
    say(doc);
    var c = doc.querySelector('#cv-chips [data-chip="' + id + '"]');
    if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  function chipAt(id) { for (var i = 0; i < CHIPS.length; i++) if (CHIPS[i].id === id) return i; return 0; }
  // The live line: "Showing 6 games" half a second after typing stops.
  function say(doc) {
    clearTimeout(cv.sayT);
    var q = cv.q.trim(), n = q ? search(q).length : chipGames(cv.chip).length;
    cv.sayT = setTimeout(function () {
      var live = doc.getElementById('cv-live');
      if (live) live.textContent = n ? 'Showing ' + plural(n) : 'No games for \u201c' + q + '\u201d';
    }, 500);
  }
  function catsToast(doc, text) {
    var t = doc.getElementById('cv-toast');
    if (!t) return;
    t.textContent = text;
    t.hidden = false;
    clearTimeout(cv.toastT);
    cv.toastT = setTimeout(function () { t.hidden = true; }, 2600);
  }

  // One game: a list row (the same markup as before v1.122.0) or a grid tile.
  function catItem(doc, g, list, grid) {
    var nw = isNew(g.id), have = list.indexOf(g.id) >= 0, day = g.daily && !dailyDone(g);
    var li = el(doc, 'li', grid ? 'cv-tile' : 'cat-row'), a = el(doc, 'a', grid ? 'card cv-card' : 'card');
    li.setAttribute('data-k', g.id);
    a.href = g.url;
    a.setAttribute('data-game', g.id);
    a.insertAdjacentHTML('beforeend', g.icon);
    a.addEventListener('click', function () { markSeen(g.id); });
    var label = (have ? 'Remove ' + g.name + ' from' : 'Add ' + g.name + ' to') + ' My games', b;
    if (grid) {
      a.appendChild(el(doc, 'span', 'cv-name', BRK[g.id] || g.name));
      if (nw || day) {
        var mk = el(doc, 'span', 'cv-marks');
        if (nw) mk.appendChild(el(doc, 'span', 'new-tag', 'New'));
        if (day) { mk.insertAdjacentHTML('beforeend', DAY); mk.appendChild(el(doc, 'span', 'vh', ', daily not done today')); }
        a.appendChild(mk);
      }
      b = btn(doc, 'cv-add' + (have ? ' on' : ''), label, '<span class="cv-dot">' + (have ? TICK3 : PLUS) + '</span>');
    } else {
      var t = cardText(doc, g, nw);
      if (day) { var h = t.querySelector('h3'); h.insertAdjacentHTML('beforeend', ' ' + DAY); h.appendChild(el(doc, 'span', 'vh', ', daily not done today')); }
      a.appendChild(t);
      b = btn(doc, 'c-add' + (have ? ' on' : ''), label, have ? '' : PLUS);
      b.appendChild(el(doc, 'span', null, have ? 'Remove' : 'Add'));
    }
    b.setAttribute('data-game', g.id);
    b.setAttribute('aria-pressed', String(have));
    b.addEventListener('click', function () {
      var on = mine().indexOf(g.id) < 0;
      if (on) addGame(g.id); else removeGame(g.id);
      catsToast(doc, on ? 'Added ' + g.name + ' to My games' : 'Removed ' + g.name + ' from My games');
      drawCats(doc, g.id);
    });
    li.appendChild(a);
    li.appendChild(b);
    return li;
  }
  function catBlock(doc, id, title, n, games, list) {
    var grid = cv.view === 'grid', sec = el(doc, 'section', 'group');
    sec.setAttribute('data-group', id);
    sec.setAttribute('data-k', 'h-' + id);
    sec.setAttribute('aria-labelledby', 'gh-' + id);
    var h = el(doc, 'h2', 'g-head');
    h.id = 'gh-' + id;
    h.appendChild(el(doc, 'span', 'g-name', title));
    if (n != null) {
      var c = el(doc, 'span', 'g-n', String(n));
      c.setAttribute('aria-label', plural(n));
      h.appendChild(doc.createTextNode(' '));
      h.appendChild(c);
    }
    var ul = el(doc, 'ul', grid ? 'cv-tiles' : 'cat-list');
    ul.id = 'g-' + id;
    games.forEach(function (g) { ul.appendChild(catItem(doc, g, list, grid)); });
    sec.appendChild(h);
    sec.appendChild(ul);
    return sec;
  }
  function drawRecent(doc, show) {
    var rec = doc.getElementById('cv-recent');
    if (!rec) return;
    rec.textContent = '';
    var r = show ? recentGames(get(RECENT_KEY), 4) : [];
    rec.hidden = !r.length;
    if (!r.length) return;
    var h = el(doc, 'h2', 'cv-rh', 'Recently played');
    h.id = 'cv-rh';
    var ul = el(doc, 'ul', 'cv-rlist');
    r.forEach(function (x) {
      var li = el(doc, 'li'), a = el(doc, 'a', 'cv-rcard');
      li.setAttribute('data-k', 'r-' + x.game.id);
      a.href = x.game.url;
      a.setAttribute('data-game', x.game.id);
      a.insertAdjacentHTML('beforeend', x.game.icon);
      a.appendChild(el(doc, 'span', 'cv-rname', x.game.name));
      a.appendChild(el(doc, 'span', 'cv-rago', ago(x.t)));
      li.appendChild(a);
      ul.appendChild(li);
    });
    rec.appendChild(h);
    rec.appendChild(ul);
  }

  function drawCats(doc, focusId, motion) {
    var host = doc.getElementById('groups');
    if (!host) return;
    if (!cv.built && doc.getElementById('view-cats')) buildCats(doc);
    var before = motion && !calm() ? snap(doc) : null;
    var list = mine(), q = cv.q.trim(), grid = cv.view === 'grid';
    var view = doc.getElementById('view-cats'), sw = doc.getElementById('cv-view'), clr = doc.getElementById('cv-clear');
    if (view) view.classList.toggle('cv-grid', grid);
    if (sw) {
      sw.innerHTML = grid ? LIST : GRID;
      sw.setAttribute('aria-label', grid ? 'Show as list' : 'Show as grid');
      sw.title = sw.getAttribute('aria-label');
    }
    if (clr) clr.hidden = !q;
    Array.prototype.forEach.call(doc.querySelectorAll('#cv-chips [data-chip]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-chip') === cv.chip));
    });
    drawRecent(doc, !q && cv.chip === 'all');
    host.textContent = '';
    host.className = grid ? 'cv-gridview' : '';
    if (q) {
      var f = search(q);
      if (f.length) host.appendChild(catBlock(doc, 'q', plural(f.length), null, f, list));
      else {
        var e = el(doc, 'div', 'cv-empty');
        e.appendChild(el(doc, 'p', 'cv-e1', 'No games for \u201c' + q + '\u201d'));
        e.appendChild(el(doc, 'p', 'cv-e2', 'Try a shorter word, or a kind of game: cards, chess, maths.'));
        var cb = btn(doc, 'btn cv-ebtn');
        cb.id = 'cv-empty-clear';
        cb.textContent = 'Clear search';
        cb.addEventListener('click', function () { clearQ(doc); var i = doc.getElementById('cv-q'); if (i) i.focus(); });
        e.appendChild(cb);
        host.appendChild(e);
      }
    } else {
      GROUPS.forEach(function (gr) {
        if (cv.chip !== 'all' && cv.chip !== gr.id) return;
        var games = chipGames(gr.id);
        if (games.length) host.appendChild(catBlock(doc, gr.id, gr.name, games.length, games, list));
      });
    }
    var fresh = GAMES.filter(function (g) { return isNew(g.id); }).length;
    var tag = doc.getElementById('cats-new');
    if (tag) { tag.hidden = !fresh; tag.textContent = fresh + ' new'; }
    if (focusId) { var fb = host.querySelector('button[data-game="' + focusId + '"]'); if (fb) fb.focus(); }
    if (before) play(doc, before, motion);
  }

  // Motion (none under reduced motion): a chip slides the results in from the side you went;
  // typing moves the rest to their place; list <-> grid flies each icon to its new spot.
  function snap(doc) {
    var out = {};
    Array.prototype.forEach.call(doc.querySelectorAll('#view-cats [data-k]'), function (n) {
      var ic = n.querySelector('svg');
      out[n.getAttribute('data-k')] = { r: n.getBoundingClientRect(), ic: ic ? ic.getBoundingClientRect() : null };
    });
    return out;
  }
  var EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
  function play(doc, before, kind) {
    var host = doc.getElementById('groups');
    if (!host || !host.animate) return;
    if (kind === 'left' || kind === 'right') {
      host.animate([{ transform: 'translateX(' + (kind === 'right' ? 28 : -28) + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: EASE });
      return;
    }
    Array.prototype.forEach.call(doc.querySelectorAll('#view-cats [data-k]'), function (n) {
      var k = n.getAttribute('data-k'), b = before[k];
      if (/^h-/.test(k)) return;
      if (!b) { n.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 200, delay: 90, easing: EASE, fill: 'backwards' }); return; }
      if (kind === 'morph') {
        var ic = n.querySelector('svg');
        if (!ic || !b.ic) return;
        var ir = ic.getBoundingClientRect();
        if (!ir.width) return;
        ic.animate([{ transform: 'translate(' + (b.ic.left - ir.left) + 'px,' + (b.ic.top - ir.top) + 'px) scale(' + (b.ic.width / ir.width) + ')', transformOrigin: '0 0' },
          { transform: 'none', transformOrigin: '0 0' }], { duration: 300, easing: EASE });
        Array.prototype.forEach.call(n.querySelectorAll('.c-text, .cv-name, .cv-marks, .c-add, .cv-add'), function (t) {
          t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay: 60, fill: 'backwards' });
        });
        return;
      }
      var r = n.getBoundingClientRect(), dx = b.r.left - r.left, dy = b.r.top - r.top;
      if (Math.abs(dx) + Math.abs(dy) > 0.5) n.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 240, easing: EASE });
    });
  }

  // Two views on one page: My games (the address with no #) and Categories (#categories).
  function isCats() { return (root.location && root.location.hash) === '#categories'; }
  function showView(doc) {
    var cats = isCats(), vm = doc.getElementById('view-mine'), vc = doc.getElementById('view-cats');
    if (!vm || !vc) return;
    if (cats) editing = false;
    vm.hidden = cats;
    vc.hidden = !cats;
    [['tab-mine', !cats], ['tab-cats', cats]].forEach(function (t) {
      var a = doc.getElementById(t[0]);
      if (!a) return;
      if (t[1]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    // The search text is not kept: a new visit to Categories starts with an empty box.
    cv.q = '';
    var qi = doc.getElementById('cv-q');
    if (qi) qi.value = '';
    drawCats(doc);
    // Back on Categories: the remembered chip is in view.
    var row = doc.getElementById('cv-chips'), on = row && row.querySelector('[aria-pressed="true"]');
    if (cats && on) row.scrollLeft = Math.max(0, on.offsetLeft - row.offsetLeft - 16);
    drawMine(doc);
    drawContinue(doc);
  }
  function wireViews(doc) {
    function go(cats) {
      return function (e) {
        if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (cats !== isCats()) {
          try { root.history.pushState(null, '', cats ? '#categories' : root.location.pathname + root.location.search); } catch (err) { root.location.hash = cats ? 'categories' : ''; }
          showView(doc);
          root.scrollTo(0, 0);
        }
      };
    }
    [['tab-mine', false], ['tab-cats', true], ['add-more', true]].forEach(function (t) {
      var a = doc.getElementById(t[0]);
      if (a) a.addEventListener('click', go(t[1]));
    });
    var edit = doc.getElementById('mine-edit');
    if (edit) edit.addEventListener('click', function () { editing = !editing; drawMine(doc, { done: true }); });
    root.addEventListener('popstate', function () { showView(doc); });
    root.addEventListener('hashchange', function () { showView(doc); });
  }

  // Continue: one row per game in progress, the latest first (an ink bar, id "continue"),
  // each with its own x. The x hides that row only; the saved game stays.
  var undo = { timer: 0, id: null };
  function drawContinue(doc, focusAt) {
    var wrap = doc.getElementById('continue-wrap'), host = doc.getElementById('continue-list');
    if (!wrap || !host) return;
    var list = inProgress();
    host.textContent = '';
    wrap.hidden = !list.length;
    list.forEach(function (x, n) {
      var li = el(doc, 'li', 'c-row' + (n ? '' : ' first')), a = el(doc, 'a', 'continue');
      if (!n) a.id = 'continue';
      a.href = x.game.url;
      a.setAttribute('data-game', x.game.id);
      // textContent reads "Continue: <game> <code> <time>"; the spans only style it.
      [['c-lbl', 'Continue:'], ['c-game', x.game.name], ['c-code', x.info.code], ['c-time', x.info.time]].forEach(function (p, i) {
        if (!p[1]) return;
        if (i) a.appendChild(doc.createTextNode(' '));
        a.appendChild(el(doc, 'span', p[0], p[1]));
      });
      a.insertAdjacentHTML('beforeend', ARROW);
      var b = el(doc, 'button', 'c-x');
      b.type = 'button';
      b.setAttribute('aria-label', 'Hide Continue for ' + x.game.name);
      b.setAttribute('data-game', x.game.id);
      b.insertAdjacentHTML('beforeend', CROSS);
      b.addEventListener('click', function () { hideRow(doc, x, n); });
      li.appendChild(a);
      li.appendChild(b);
      host.appendChild(li);
    });
    if (focusAt != null) {
      var xs = host.querySelectorAll('.c-x');
      var to = xs[Math.min(focusAt, xs.length - 1)] || doc.getElementById('continue-undo');
      if (to) to.focus();
    }
  }
  function hideRow(doc, x, n) {
    setHidden(x.game.id, x.stamp);
    undo.id = x.game.id;
    var t = doc.getElementById('continue-toast');
    if (t) {
      t.querySelector('.ct-text').textContent = 'Continue for ' + x.game.name + ' hidden';
      t.hidden = false;
      clearTimeout(undo.timer);
      undo.timer = setTimeout(function () { closeToast(doc); }, 4000);
    }
    drawContinue(doc, n);
  }
  function closeToast(doc) {
    clearTimeout(undo.timer);
    var t = doc.getElementById('continue-toast');
    if (!t || t.hidden) return;
    var had = t.contains(doc.activeElement);
    t.hidden = true;
    undo.id = null;
    if (had) {
      var to = doc.querySelector('#continue-list .c-x, #today-list a, #today-all:not([hidden]), #mine-list a, #add-more');
      if (to) to.focus();
    }
  }
  function wireToast(doc) {
    var btn = doc.getElementById('continue-undo');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var id = undo.id;
      if (id) setHidden(id, null);
      closeToast(doc);
      drawContinue(doc);
      var a = doc.querySelector('#continue-list a[data-game="' + id + '"]');
      if (a) a.focus();
    });
  }

  // Today: a chip for each daily game in My games (the section hides when there is none).
  function drawToday(doc) {
    var mineIds = mine(), wrap = doc.getElementById('today');
    var dailies = mineIds.map(byId).filter(function (g) { return g.daily; });
    if (wrap) wrap.hidden = !dailies.length;
    var today = doc.getElementById('today-list');
    if (today) {
      today.textContent = '';
      // Not done first (My games order), then the done ones, small and ticked.
      dailies = dailies.map(function (g) { return { g: g, ok: dailyDone(g) }; });
      var todo = dailies.filter(function (x) { return !x.ok; }), done = dailies.length - todo.length;
      todo.concat(dailies.filter(function (x) { return x.ok; })).forEach(function (x) {
        var g = x.g, li = el(doc, 'li'), a = el(doc, 'a', 'chip' + (x.ok ? ' done' : ''));
        a.href = g.url + '?daily';
        a.setAttribute('data-game', g.id);
        if (x.ok) a.insertAdjacentHTML('beforeend', TICK);
        a.appendChild(el(doc, 'span', null, g.name));
        if (x.ok) a.appendChild(el(doc, 'span', 'vh', ', solved today'));
        li.appendChild(a);
        today.appendChild(li);
      });
      var n = dailies.length, all = n > 0 && done === n;
      var cnt = doc.getElementById('today-count');
      if (cnt) { cnt.textContent = done + ' of ' + n; cnt.hidden = all; }
      // All done: one quiet line instead of the strip; it opens the done chips.
      var line = doc.getElementById('today-all');
      if (line) {
        line.hidden = !all;
        line.setAttribute('aria-expanded', 'false');
        line.querySelector('.ta-text').textContent = n === 1 ? 'Done today' : 'All ' + n + ' done today';
        if (!line._wired) {
          line._wired = true;
          line.addEventListener('click', function () {
            var open = line.getAttribute('aria-expanded') !== 'true';
            line.setAttribute('aria-expanded', String(open));
            today.hidden = !open;
          });
        }
      }
      today.hidden = all;
    }
  }
  function drawStreaks(doc) {
    GAMES.forEach(function (g) {
      var m = doc.querySelector('a.game-card[data-game="' + g.id + '"] .c-meta');
      if (!m) return;
      var s = streak(g);
      m.hidden = !s;
      m.textContent = s ? s + '-day streak' : '';
    });
  }

  var Menu = { GROUPS: GROUPS, GAMES: GAMES, RECENT_KEY: RECENT_KEY, MINE_KEY: MINE_KEY, DEFAULT_MINE: DEFAULT_MINE,
    CATS_KEY: CATS_KEY, CHIPS: CHIPS, TAGS: TAGS, search: search, score: score, chipGames: chipGames, recentGames: recentGames, ago: ago, catsPrefs: catsPrefs,
    mine: mine, addGame: addGame, removeGame: removeGame, moveGame: moveGame, isNew: isNew, markSeen: markSeen, HIDE_KEY: HIDE_KEY, inProgress: inProgress, setHidden: setHidden };

  if (typeof module !== 'undefined' && module.exports) module.exports = Menu;
  else {
    root.Menu = Menu;
    var doc = root.document;
    if (doc && doc.getElementById('groups')) {
      wireToast(doc);
      wireViews(doc);
      showView(doc);
      // Back from a game restores this page from the browser cache: draw it again.
      root.addEventListener('pageshow', function (e) { if (e.persisted) showView(doc); });
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
