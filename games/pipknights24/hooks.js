// Pip Knights24 page hooks: the app-side glue the RPG ui calls (it knows no game ids). Loaded after games/rpg/ui/boot.js
// once a chapter is out; on the Coming soon page there is no RPGUI and this does nothing.
// onChapterEnd: one Stats record per chapter cleared; best = the lead hero's level at the end.
(function (root) {
  'use strict';
  if (!root.RPGUI) return;
  root.RPGUI.onChapterEnd = function (S) {
    if (root.Stats) try { root.Stats.record('pipknights24', { result: 'win', score: S.heroes[S.party[0]].lv, level: 'all' }); } catch (e) { /* stats off */ }
  };
})(typeof window !== 'undefined' ? window : globalThis);
