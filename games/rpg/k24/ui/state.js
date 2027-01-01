// Pip Knights24 screens (K6): the save state the screens read, plus preview stand-ins. Pure, no DOM, node-testable.
// st shape: CONTRACT.md sec 4 (heroes, party, formation, split, seats, flags, bag, gold, smithTier, army, armyPrep,
// duelBook) plus ui keys: ch (chapter id), at: { board, stop }, day (play count). Saves live under D.saveKey as
// { v: 1, slots: [st|null, st|null, st|null], last: n }. Settings live apart, under D.saveKey + '.set'.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var SLOTS = 3;

  // Preview stand-ins: used ONLY while K5's data has no entry for an id (the stub ships Aled and one foe).
  // shortcut: fake numbers for the preview screens; drop each entry once data/heroes*.js and data/foes*.js fill it.
  var DEMO_HERO = { hp: 34, atk: 8, def: 4, aim: 5, dodge: 4, will: 3, spd: 7, reach: 'S', shield: false, accs: 1, rune: null, row: 'front' };
  var DEMO_REACH = { ewan: 'M', hedda: 'S', wyn: 'L', saffi: 'M', tansy: 'S', rook: 'S', ottilie: 'L', dunstan: 'S', iolo: 'L',
    ned: 'S', sorrel: 'M', nell: 'S', anselm: 'L', horne: 'M', tam: 'S', linnet: 'M', gloamwell: 'M' };
  var DEMO_ROW = { wyn: 'back', saffi: 'back', ottilie: 'back', iolo: 'back', anselm: 'back', sorrel: 'back' };
  var DEMO_FOE = { lv: 1, hp: 20, atk: 6, def: 2, aim: 4, dodge: 3, will: 0, spd: 5, row: 'front', reach: 'S', el: {}, gold: 4, exp: 5,
    drop: [], moves: [{ name: 'Strike', power: 1, target: 'hero' }], rune: null };

  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function D0() { return RPG && RPG.k24D; }
  K24UI.D = function () { return D0(); };

  // hero(D, id): the data entry, or a stand-in with { demo: true }.
  K24UI.heroData = function (D, id) {
    var H = D.heroes[id];
    if (H) return H;
    var h = copy(DEMO_HERO); h.reach = DEMO_REACH[id] || 'S'; h.row = DEMO_ROW[id] || 'front'; h.demo = true;
    if (id === 'ewan' || id === 'dunstan') h.shield = true;
    return h;
  };
  K24UI.foeData = function (D, id) { var F = D.foes[id]; if (F) return F; var f = copy(DEMO_FOE); f.demo = true; if (/bow|mage|gun|wisp/.test(id)) { f.row = 'back'; f.reach = 'L'; } return f; };
  // Hero stats for a screen: k24HeroStats when the data has the hero, else the stand-in (scaled by level).
  K24UI.heroStats = function (D, st, id) {
    var lv = (st.heroes[id] || {}).lv || 1;
    if (D.heroes[id] && RPG.k24HeroStats) return RPG.k24HeroStats(D, st, id);
    var h = K24UI.heroData(D, id);
    return { hp: h.hp + 5 * (lv - 1), atk: h.atk + 2 * (lv - 1), def: h.def + (lv - 1), aim: h.aim, dodge: h.dodge, will: h.will, spd: h.spd, reach: h.reach, el: null };
  };

  function heroRec(D, id, lv) {
    var H = K24UI.heroData(D, id), r = { lv: lv || 1, exp: 0, hp: 0, wlv: 0, gear: {}, runes: {} };
    if (H.rune) r.runes.head = H.rune;
    return r;
  }
  function fillHp(D, st) { Object.keys(st.heroes).forEach(function (id) { st.heroes[id].hp = K24UI.heroStats(D, st, id).hp; }); }

  // A new game: Aled alone at Low Ferry (ch1 start scene not yet played).
  K24UI.fresh = function (D) {
    var st = { v: 1, ch: 'ch1', heroes: { aled: heroRec(D, 'aled', 1) }, party: ['aled'], formation: { front: ['aled'], back: [] },
      seats: {}, flags: {}, bag: { herb: 3 }, gold: 60, smithTier: 0, army: null, armyPrep: {}, duelBook: {},
      at: { board: 'b_lowferry', stop: null }, day: 0 };
    fillHp(D, st);
    return st;
  };

  // Preview saves for shots and the hidden page (?demo=<tag>): a fixed party at a fixed point of the story.
  var DEMO = {
    ch1: { ch: 'ch1', lv: 3, party: ['aled', 'hedda'], seats: ['hedda'], flags: ['c1_start', 'c1_seed'], board: 'b_lowferry', gold: 120 },
    ch2: { ch: 'ch2', lv: 7, party: ['aled', 'hedda', 'ewan', 'wyn'], seats: ['hedda', 'ewan', 'tansy', 'wyn'],
      flags: ['c1_start', 'c1_seed', 'c1_brask', 'c1_done', 'c2_fen1'], board: 'b_mistfen', gold: 340 },
    ch3: { ch: 'ch3', lv: 12, party: ['aled', 'ewan', 'hedda', 'wyn', 'saffi'], front: ['aled', 'ewan', 'hedda'], back: ['wyn', 'saffi'],
      seats: ['hedda', 'ewan', 'tansy', 'rook', 'ottilie', 'wat', 'wyn', 'clem', 'marta', 'dunstan', 'saffi'],
      flags: ['c1_start', 'c1_seed', 'c1_brask', 'c1_done', 'c2_fen1', 'c2_fen2', 'c2_fen3', 'c2_rook', 'c2_gate', 'c2_done', 'bond_ferry'],
      board: 'b_coppersteps', gold: 900, bench: ['tansy', 'rook', 'ottilie', 'dunstan'] },
    full: { ch: 'ch9', lv: 34, party: ['aled', 'ewan', 'hedda', 'wyn', 'saffi'], front: ['aled', 'ewan', 'hedda'], back: ['wyn', 'saffi'],
      seats: 'all', flags: ['c9_lastcall'], board: 'b_gallowcrag', gold: 8000,
      bench: ['tansy', 'rook', 'ottilie', 'dunstan', 'iolo', 'ned', 'sorrel', 'nell', 'anselm', 'horne', 'tam', 'linnet', 'gloamwell'] }
  };
  K24UI.DEMO_TAGS = Object.keys(DEMO);
  K24UI.demo = function (D, tag) {
    var g = DEMO[tag]; if (!g) return null;
    var st = K24UI.fresh(D), ids = RPG.k24Ids;
    st.ch = g.ch; st.gold = g.gold; st.at = { board: g.board, stop: null };
    var seats = g.seats === 'all' ? ids.seats.slice() : g.seats;
    seats.forEach(function (s) { st.seats[s] = true; });
    var fighters = g.party.concat(g.bench || []);
    fighters.forEach(function (h) { st.heroes[h] = heroRec(D, h, g.lv); });
    st.party = g.party.slice();
    st.formation = { front: (g.front || g.party.slice(0, 3)).slice(), back: (g.back || g.party.slice(3, 5)).slice() };
    g.flags.forEach(function (f) { st.flags[f] = true; });
    if (tag === 'full') ids.flags.forEach(function (f) { if (!/^v_/.test(f)) st.flags[f] = true; });
    st.bag = { herb: 5, salve: 2, tonic: 1, smokebomb: 1 };
    st.smithTier = tag === 'full' ? 3 : tag === 'ch3' ? 1 : 0;
    fillHp(D, st);
    return st;
  };

  // Formation helpers the screens share (pure). Rows always hold party members only.
  K24UI.rows = function (st) {
    if (RPG.k24Party) { try { return RPG.k24Party(st); } catch (e) { /* stub needs st.party */ } }
    return { front: st.party.slice(0, 3), back: st.party.slice(3, 5) };
  };
  K24UI.chapterTitle = function (D, ch) { var C = D.chapters[ch]; return (C && C.title) || K24UI.NAMES && K24UI.NAMES.chapters[ch] || ch; };
  K24UI.chapterNo = function (ch) { return ch === 'void' ? 'Void' : 'Chapter ' + String(ch).replace('ch', ''); };

  // Saves (pure: the store is passed in, so node tests use a plain object). store: { getItem, setItem }.
  K24UI.readSaves = function (D, store) {
    var raw = null; try { raw = JSON.parse(store.getItem(D.saveKey) || 'null'); } catch (e) { raw = null; }
    if (!raw || raw.v !== 1 || !Array.isArray(raw.slots)) raw = { v: 1, slots: [], last: 0 };
    while (raw.slots.length < SLOTS) raw.slots.push(null);
    raw.slots = raw.slots.slice(0, SLOTS).map(function (s) { return K24UI.validSave(s) ? s : null; });
    return raw;
  };
  K24UI.validSave = function (s) {
    return !!(s && typeof s === 'object' && s.v === 1 && s.heroes && s.heroes.aled !== undefined && Array.isArray(s.party) &&
      s.formation && Array.isArray(s.formation.front) && s.flags && s.seats && typeof s.gold === 'number');
  };
  K24UI.writeSave = function (D, store, slot, st) {
    var all = K24UI.readSaves(D, store);
    if (slot < 0 || slot >= SLOTS) throw new Error('k24ui: no save slot ' + slot);
    var s = copy(st); s.saved = s.saved || 0; s.saved++;
    all.slots[slot] = s; all.last = slot;
    store.setItem(D.saveKey, JSON.stringify(all));
    return all;
  };
  K24UI.loadSave = function (D, store, slot) { var all = K24UI.readSaves(D, store); var s = all.slots[slot]; return s ? copy(s) : null; };
  K24UI.lastSave = function (D, store) { var all = K24UI.readSaves(D, store); return all.slots[all.last] ? all.last : all.slots.findIndex(function (s) { return !!s; }); };
  K24UI.saveLine = function (D, s) {
    if (!s) return 'Empty';
    return K24UI.chapterNo(s.ch) + ' · Lv ' + ((s.heroes.aled || {}).lv || 1) + ' · ' + Object.keys(s.seats).length + '/24 seats · ' + s.gold + ' g';
  };
  K24UI.SLOTS = SLOTS;

  // Settings (15.4 bluff switch, cut-scenes, motion, the walk pad on or off: 15.22). Defaults: bluffs from D.rules.duelBluffs, cuts on, motion = system.
  K24UI.readSettings = function (D, store) {
    var s = {}; try { s = JSON.parse(store.getItem(D.saveKey + '.set') || '{}') || {}; } catch (e) { s = {}; }
    return { bluffs: s.bluffs != null ? !!s.bluffs : !!(D.rules && D.rules.duelBluffs), cuts: s.cuts !== false, motion: s.motion === 'calm' ? 'calm' : 'system', pad: s.pad !== false };
  };
  K24UI.writeSettings = function (D, store, s) { store.setItem(D.saveKey + '.set', JSON.stringify({ bluffs: !!s.bluffs, cuts: !!s.cuts, motion: s.motion, pad: s.pad !== false })); };

  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
