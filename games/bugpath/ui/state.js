// Bug Path UI, part 1 of 5: the page handles, the UI state (the run s, the pick, the mode, speed, tile size), the
// save in localStorage (og.bugpath.v2, the v1 move) and Stats. The ui/ files share state through window.BugPathUI (UI):
// a value that changes is always read as UI.name; a fixed one is copied at the top of a file.
(function () {
  'use strict';
  var UI = window.BugPathUI = window.BugPathUI || {};
  UI.readSaved = readSaved; UI.write = write; UI.saveRun = saveRun; UI.saveSet = saveSet; UI.record = record;

  var BP = window.BugPath, KEY = 'og.bugpath.v2', OLD_KEY = 'og.bugpath.v1', SET_KEY = 'og.bugpath.settings', DT = 0.05;
  var $ = function (id) { return document.getElementById(id); };
  var cv = UI.cv = $('board'); UI.ctx = cv.getContext('2d'); var wrap = UI.wrap = $('wrap');
  var panel = UI.panel = $('panel'); var pnTitle = UI.pnTitle = $('pn-title'); var pnText = UI.pnText = $('pn-text'); var mapsEl = UI.mapsEl = $('maps'); var goBtn = UI.goBtn = $('go'); var againBtn = UI.againBtn = $('again');
  var pauseBtn = UI.pauseBtn = $('pause'); var startBtn = UI.startBtn = $('start'); var startL = UI.startL = $('start-l'); var speedBtn = UI.speedBtn = $('speed'); var menuEl = UI.menuEl = $('tmenu'); var nextEl = UI.nextEl = $('next');
  var live = UI.live = $('live'); var toastEl = UI.toastEl = $('toast');
  var PLAY_ICON = UI.PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = UI.PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var LOCK_ICON = UI.LOCK_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

  UI.save = BP.blankSave(); UI.s = null; UI.sel = null; UI.cursor = null;
  UI.mode = 'pick';        // pick | play | paused | over
  UI.speed = 1; UI.tile = 44; UI.acc = 0; UI.last = 0; var C = UI.C = {}; UI.compact = false; UI.dpr = 1;

  // ---- save and settings
  // og.bugpath.v2; the first time, og.bugpath.v1 (v1.90.0-v1.96.0) is read and written on as v2. The v1 key is
  // left as it was, so going back a version still finds it.
  UI.migrated = false;
  function readSaved() {
    try {
      var v2 = localStorage.getItem(KEY);
      if (v2 != null) return BP.readSave(v2);
      var v1 = localStorage.getItem(OLD_KEY); UI.migrated = v1 != null;
      return BP.readSave(v1);
    } catch (e) { return BP.blankSave(); }
  }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(UI.save)); } catch (e) { /* storage full or blocked */ } }
  // Between waves only: a run in a wave keeps the save from before it.
  // v1.140.0 a challenge run is never saved (no Continue)
  function saveRun() { if (UI.s && !UI.s.running && !UI.s.over && !UI.s.ch) { UI.save.run = BP.snap(UI.s); write(); } }
  try { var sp = JSON.parse(localStorage.getItem(SET_KEY)).speed; UI.speed = sp === 2 || sp === 3 ? sp : 1; } catch (e) { UI.speed = 1; }   // review fix 3: 1x, 2x or 3x
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify({ speed: UI.speed })); } catch (e) { /* ignore */ } }

  // v1.102.1: numbers on screen. num: up to 2 decimals, no trailing zeros (2.3, 0.75, 1.5); a tree sum like
  // 2.2 + 0.1 = 2.3000000000000003 shows as 2.3. shown: a copy of a stats object with its numbers so; tidy: any
  // long number inside a text. Display only: the stored values are never rounded.
  function num(v) { return typeof v === 'number' && isFinite(v) ? Math.round(v * 100) / 100 : v; }
  function shown(o) { var c = {}; for (var k in o) c[k] = num(o[k]); return c; }
  function tidy(t) { return typeof t === 'string' ? t.replace(/\d+\.\d{3,}/g, function (m) { return String(num(+m)); }) : t; }
  UI.num = num; UI.shown = shown; UI.tidy = tidy;

  function record(won) {
    if (!window.Stats || !UI.s) return;
    Stats.record('bugpath', { result: won ? 'win' : 'loss', score: won ? UI.s.lives : undefined, level: 'map' + UI.s.map,
      extra: { waves: won ? UI.s.waves : Math.max(0, UI.s.wave - 1), kills: UI.s.kills } });
  }
})();
