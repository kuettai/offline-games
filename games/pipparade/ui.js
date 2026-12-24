// Pip Parade page, part 1 of 5: the save, page state (U), shared helpers and views. Then ui-world.js (worlds, party,
// gear, Library), ui-fight.js (the fight, its room and lane), ui-feel.js (fight feel), ui-end.js (end, pause, menu, keys,
// test hooks, boot). Time runs in PQ.TICK steps from requestAnimationFrame; paused when a panel is open or the page is hidden.
// Test hooks: window.PQUI = { get, advance(sec), save } (ui-end.js).
(function () {
  'use strict';
  var ui = window.PipParadeUI = {}; // the page's one namespace (CODE-STRUCTURE.md 2): parts 2-5 add to it
  // functions from the other parts (called at run time, so the order they load in does not matter)
  function back() { return ui.back.apply(this, arguments); }
  function play() { return ui.play.apply(this, arguments); }
  function render() { return ui.render.apply(this, arguments); }
  function renderHome() { return ui.renderHome.apply(this, arguments); }
  function renderLib() { return ui.renderLib.apply(this, arguments); }
  ui.capOpen = capOpen; ui.captain = captain; ui.chainSays = chainSays; ui.closeWorld = closeWorld; ui.crown = crown; ui.esc = esc; ui.feelReset = feelReset; ui.gearRun = gearRun; ui.heroOpen = heroOpen; ui.land = land; ui.levels = levels; ui.lvOf = lvOf; ui.newRun = newRun; ui.nextStage = nextStage; ui.openWorld = openWorld; ui.pips = pips; ui.read = read; ui.show = show; ui.skOf = skOf; ui.skills = skills; ui.stName = stName; ui.starTotal = starTotal; ui.store = store; ui.ultSays = ultSays; ui.unlocked = unlocked; ui.worldCtx = worldCtx; ui.write = write; ui.xpBar = xpBar;
  var KEY = 'og.pipparade.v1', H = PQ.HEROES, FO = PQ.FOES, ST = PQ.STAGES;
  var $ = function (id) { return document.getElementById(id); };
  var calm = function () { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full or blocked: play on */ } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var save = read(KEY);
  if (!save || save.v !== 1) save = { v: 1, wv: 3, run: null, stars: {}, charm: 'light' };
  if (save.run) PQ.fix(save.run);
  if (save.run && !PQ.valid(save.run)) save.run = null;
  if (!save.stars) save.stars = {};
  // v1.140 proto: hero XP (kept across runs) and the picked party, added to the same v1 save.
  if (!save.heroes) save.heroes = {};
  PQ.ALL.forEach(function (id) { if (!save.heroes[id]) save.heroes[id] = { xp: 0 }; });
  if (!Array.isArray(save.party) || save.party.length !== 3) save.party = PQ.ORDER.slice();
  if (!save.skills) save.skills = {}; // v2 proto: the skill each hero brings (0-2)
  if (save.captain === undefined || (save.captain !== null && !H[save.captain])) save.captain = null; // v1.147.0: the crowned hero (old saves: none)
  // v1.175.0 worlds: 5 rooms became 5 worlds of 5 stages. v1.175.1: an old save, or one the v1.175.0 move gave wrong stars,
  // starts its stars again; worlds it reached stay open at x.1, heroes it opened stay open (PQ.toWorlds). XP and gear stay.
  PQ.toWorlds(save);
  PQ.toCurve(save); // v1.190.0: the 9-level curve; old XP moves so no level drops
  var wasReset = !!save.reset; delete save.reset;
  save.gear = PQGear.fix(save.gear); // v1.163.0: the bag, worn gear, dust, pity and today's wins (old saves: an empty bag)
  PQGear.newDay(save.gear, PQGear.today());
  var farm = window.OGMail ? OGMail.take(localStorage, 'pipparade') : 0;   // v1.167.0 Pip Farm Trade (js/mail.js): dust once
  if (farm) save.gear.dust += farm;
  write(KEY, save);
  ui.S = null; var U = { view: 'home', stage: 0, world: null, paused: true, acc: 0, last: 0, saveT: 0, recorded: false, raf: 0 };
  function feelReset() { // the show clock and everything on it (v1.162.0)
    U.vt = 0; U.shows = []; U.fl = []; U.cfx = []; U.orbs = []; U.shk = []; U.free = {}; U.seq = { n: 0 }; U.until = 0; U.flash = null; U.orbsFrom = null; U.endT = 0; U.ended = 0; U.cardSig = '';
    U.stat = { hits: 0, planned: 0, played: 0, nums: 0, shakes: 0, stops: [], amps: [] }; for (var k in ui.VS) delete ui.VS[k];
  }
  PQArt.defs();
  PQArt.fill(document);

  function store() { if (ui.S) save.run = ui.S.phase !== 'won' && ui.S.phase !== 'lost' ? ui.S : null; write(KEY, save); }
  // Landscape: a turned phone (short and wide). The CSS has the same query; the page adds the next-wave peek,
  // keeps units at their portrait spots in px, and puts Exit in the pause panel (the app bar is hidden in a fight).
  var landQ = window.matchMedia ? matchMedia('(orientation: landscape) and (max-height: 500px)') : null;
  function land() { return !!(landQ && landQ.matches); }
  if (landQ) { var onLand = function () { U.laneSig = ''; if (U.view === 'home') renderHome(); if (U.view === 'lib') renderLib(); if (ui.S) render(); }; if (landQ.addEventListener) landQ.addEventListener('change', onLand); else if (landQ.addListener) landQ.addListener(onLand); }
  function show(v) {
    U.view = v; document.body.setAttribute('data-view', v);
    ['home', 'game', 'how', 'lib'].forEach(function (k) { $('v-' + k).hidden = k !== v; });
    if (v === 'home') renderHome();
    if (v === 'lib') renderLib();
    // v1.169.1 How to play and the Library: the header's Exit is Back (js/app.js OGBack), Esc and the phone's back too.
    // The Library keeps its own Esc (a card open: back to the list first).
    if (window.OGBack) { if (v === 'how') OGBack.set(function () { back(ui.backTo); }); else if (v === 'lib') OGBack.set(function () { back(ui.libFrom); }, { esc: false }); else if (v !== 'home') OGBack.clear(); } // home: renderHome sets it (a world's map)
    window.scrollTo(0, 0);
  }
  function unlocked(i) { return i === 0 || !!save.stars[i - 1] || (i % 5 === 0 && (save.wopen || []).indexOf(i / 5) >= 0); }
  function stName(i) { return PQWorlds.code(i) + ' ' + ST[i].name; }
  // v1.175.0: what worlds.js reads. next(w): the first open stage of world w not won yet (null: all won or none open).
  function worldCtx() {
    if (ui.hardOn && ui.hardOn()) return ui.hardCtx(); // v1.194.0 the Hard map
    return { stars: function (i) { return save.stars[i] || 0; }, open: unlocked,
      next: function (w) { for (var i = w * 5; i < w * 5 + 5; i++) if (unlocked(i) && !save.stars[i]) return i; return null; },
      loot: function (i) { return PQGear.wonToday(save.gear, i) ? 'done' : PQGear.worldLoot(save.gear, i) ? 'loot' : 'xp'; },
      tag: function (w) { return PQGearUI.worldTag(w); } };
  }
  // v1.175.1 the home's Play: the first open stage not won yet, else the last open one
  function nextStage() { var last = 0; for (var i = 0; i < ST.length; i++) if (unlocked(i)) { if (!save.stars[i]) return i; last = i; } return last; }
  function openWorld(w) { U.world = w; renderHome(); window.scrollTo(0, 0); var f = $('stages').querySelector('.snode.sel') || $('b-worlds'); if (f) f.focus(); }
  function closeWorld() { var w = U.world; U.world = null; renderHome(); var f = $('worlds').querySelector('[data-w="' + w + '"]'); if (f) { f.focus(); if (f.scrollIntoView) f.scrollIntoView({ block: 'nearest', inline: 'center' }); } }
  function starTotal() { var n = 0; for (var k in save.stars) n += save.stars[k] || 0; return n; }
  function heroOpen(id) { return starTotal() >= PQ.UNLOCK[id] || (save.met || []).indexOf(id) >= 0; }
  function lvOf(id) { return PQ.levelOf(save.heroes[id].xp); }
  function levels() { var o = {}; PQ.ALL.forEach(function (id) { o[id] = lvOf(id); }); return o; }
  function xpBar(id) { var x = save.heroes[id].xp, l = lvOf(id), a = PQ.LEVELS[l - 1], b = PQ.LEVELS[l]; return b == null ? 100 : Math.round(100 * (x - a) / (b - a)); }
  function skOf(id) { var k = save.skills[id] | 0; return PQ.skillOpen(lvOf(id), k) ? k : 0; }
  function skills() { var o = {}; PQ.ALL.forEach(function (id) { o[id] = skOf(id); }); return o; }
  function capOpen(id) { return !!H[id] && lvOf(id) >= PQ.CAP.lv; }
  function captain() { return save.captain && save.party.indexOf(save.captain) >= 0 && capOpen(save.captain) ? save.captain : null; }
  // The run gets the party's gear stats (1 Epic counts) and the rarity marks its cards show (S.gm).
  function gearRun(R) { R.gm = PQGearUI.marks(R.party); return R; }
  // mode (v1.194.0): { hard: 1 } a Hard stage; none given: Hard when the world screen is on Hard (ui-hard.js)
  function newRun(st, seed, mode) { if (mode === undefined) mode = ui.runMode ? ui.runMode() : null; return gearRun(PQ.newRun(st, save.charm, seed, save.party, levels(), skills(), captain(), PQGear.stats(save.gear, save.party, skills()), mode)); }
  function crown(cls) { return '<span class="' + (cls || 'crown') + '" aria-hidden="true">' + PQArt.svg('crown') + '</span>'; }
  function pips(n) { var s = ''; for (var i = 0; i < PQ.CAP.bar; i++) s += '<i class="' + (i < n ? 'on' : '') + '"></i>'; return '<span class="pips" aria-hidden="true">' + s + '</span>'; }
  function ultSays(id) { var u = PQ.ultText(id); return u.name + ': ' + u.says + '.'; }
  function chainSays(c, k, n) { var t = PQ.skillText(c, k); return (n > 1 ? 'x' + PQ.MUL[n] + ': ' : '') + t.says + (n === 3 ? '. 3-chain: ' + t.bonus : ''); }

  ui.$ = $; ui.FO = FO; ui.H = H; ui.KEY = KEY; ui.ST = ST; ui.U = U; ui.calm = calm; ui.farm = farm; ui.save = save; ui.wasReset = wasReset; // values the later parts read
})();
