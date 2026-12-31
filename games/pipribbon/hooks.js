// Pip Ember & Ribbon page hooks: the app-side glue the RPG ui calls (it knows no game ids). Loaded after games/rpg/ui/boot.js.
// onChapterEnd: one Stats record per chapter cleared; best = the lead hero's level at the end.
(function (root) {
  'use strict';
  root.RPGUI.onChapterEnd = function (S) {
    if (root.Stats) try { root.Stats.record('pipribbon', { result: 'win', score: S.heroes[S.party[0]].lv, level: 'all' }); } catch (e) { /* stats off */ }
  };
})(typeof window !== 'undefined' ? window : globalThis);
