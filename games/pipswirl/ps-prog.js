// Pip Swirl progress: shards and Crests, first clears, stars, the daily first win, building places, recruits,
// hero levels, the team, the Notice Board, the weekly Moon Gate rule, and the save (with its version).
// Pure logic. Browser: window.PSProg. Node: module.exports. Dates are the device's local date 'YYYY-MM-DD'.
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports;
  var PS = node ? require('./pipswirl.js') : root.PipSwirl;
  var Climb = node ? require('./ps-climb.js') : root.PSClimb, Helper = node ? require('./ps-helper.js') : root.PSHelper, Bloom = node ? require('./ps-bloom.js') : root.PSBloom; // Long Climb joins PS.PLACES
  var SAVE_V = 1;
  var COST = { lv2: 10, lv3: 20, lv3crest: 1, recruit: 40 };
  var RECRUIT = { coalby: 'E', misty: 'W' };
  var FIRST = 20, NEW_STAR = 2, COMBO8 = 2, REPEAT = 1, QUEST = 4, QDAY = 5;
  var SHNAME = { E: 'Ember', W: 'Wave', L: 'Leaf', G: 'Glow' };
  function shardOf(k) { return k === 'S' || k === 'M' ? 'G' : k; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  // ISO week of a local date: '2026-W52'. Weeks start on Monday.
  function week(date) {
    var p = String(date).split('-'), t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    var day = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - day + 3); // the Thursday of this week
    var y = t.getUTCFullYear(), j1 = new Date(Date.UTC(y, 0, 4));
    var n = 1 + Math.round(((t - j1) / 864e5 - 3 + ((j1.getUTCDay() + 6) % 7)) / 7);
    return y + '-W' + pad(n);
  }
  // The Moon Gate rule: one per Monday-to-Sunday week, the 6 rules in turn.
  function weekRule(date) {
    var d = PS.dayIndex(date) - 4; // 1970-01-05 was a Monday (day 4)
    var w = Math.floor(d / 7), i = ((w % PS.RULES.length) + PS.RULES.length) % PS.RULES.length;
    return PS.RULES[i];
  }
  function fresh() {
    var heroes = {}; PS.START.forEach(function (id) { heroes[id] = 1; });
    return { sh: { E: 0, W: 0, L: 0, G: 0 }, cr: 0, heroes: heroes, team: PS.START.slice(), first: [], stars: {}, best: {}, built: [], quests: [],
      day: '', today: [], week: '', weekWon: false, pick: 'E', climb: Climb.fresh(), lost: {}, bloom: {} };
  }
  var PLACE_IDS = PS.STAGES.map(function (s) { return s.id; }).concat(PS.PLACES.map(function (p) { return p.id; }), PS.STEEP.map(function (p) { return p.id; }));
  function num(x) { x = Math.floor(+x); return isFinite(x) && x > 0 ? Math.min(x, 1e6) : 0; }
  // Make any stored progress safe: unknown heroes and places are dropped, numbers are clamped, a bad team goes back
  // to the start team. A save without progress gets the start.
  function fix(p) {
    var f = fresh();
    if (!p || typeof p !== 'object') return f;
    var o = f;
    if (p.sh && typeof p.sh === 'object') PS.SHARDS.forEach(function (k) { o.sh[k] = num(p.sh[k]); });
    o.cr = num(p.cr);
    if (p.heroes && typeof p.heroes === 'object') for (var id in p.heroes) if (PS.HEROES[id]) o.heroes[id] = Math.max(1, Math.min(Bloom.LV, p.heroes[id] | 0 || 1));
    PS.START.forEach(function (id) { if (!o.heroes[id]) o.heroes[id] = 1; });
    var ok = function (a) { return Array.isArray(a) ? a.filter(function (x, i) { return PLACE_IDS.indexOf(x) >= 0 && a.indexOf(x) === i; }) : []; };
    o.first = ok(p.first); o.built = ok(p.built).filter(function (x) { return !PS.isStage(x) && !PS.place(x).steep; }); o.today = ok(p.today);
    if (Array.isArray(p.today) && p.today.indexOf('qday') >= 0) o.today.push('qday');
    if (p.stars && typeof p.stars === 'object') PS.STAGES.forEach(function (s) { var n = p.stars[s.id] | 0; if (n > 0) o.stars[s.id] = Math.min(3, n); });
    if (p.best && typeof p.best === 'object') PLACE_IDS.forEach(function (id) { var n = num(p.best[id]); if (n) o.best[id] = Math.min(n, 99); });
    o.quests = Array.isArray(p.quests) ? p.quests.filter(function (q, i) { return PS.quest(q) && p.quests.indexOf(q) === i; }) : [];
    o.day = typeof p.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(p.day) ? p.day : '';
    o.week = typeof p.week === 'string' ? p.week : ''; o.weekWon = !!p.weekWon;
    o.pick = PS.SHARDS.indexOf(p.pick) >= 0 ? p.pick : 'E';
    o.climb = Climb.fix(p.climb); o.lost = Helper.fix(p.lost); o.bloom = Bloom.fix(p.bloom, o.heroes);
    var t = p.team, good = Array.isArray(t) && t.length >= 1 && t.length <= 4 && t.every(function (id, i) { return o.heroes[id] && t.indexOf(id) === i; });
    o.team = good ? t.slice() : PS.START.slice();
    return o;
  }
  // The whole save: { v, prog, mode, run (a fight in progress) }. Older or broken saves move up or start again.
  function load(raw) {
    var s = raw && typeof raw === 'object' ? raw : null;
    if (!s || typeof s.v !== 'number' || s.v > SAVE_V) s = { v: SAVE_V };
    var out = { v: SAVE_V, prog: fix(s.prog), mode: ['timer', 'calm', 'tap'].indexOf(s.mode) >= 0 ? s.mode : 'timer', run: null,
      rush: ['on', 'calm'].indexOf(s.rush) >= 0 ? s.rush : 'off', rushSeen: !!s.rushSeen }; // Swirl Rush switch, off by default
    if (s.run && PS.valid(s.run)) out.run = s.run;
    return out;
  }
  function newDay(p, date) {
    if (p.day !== date) { p.day = date; p.today = []; }
    var w = week(date); if (p.week !== w) { p.week = w; p.weekWon = false; }
  }
  function has(p, id) { return !!p.heroes[id]; }
  // Can you play it? A stage opens with the one before; a place must be built (its plot opens with a stage).
  function stageOpen(p, i) { return i === 0 || p.first.indexOf(PS.STAGES[i - 1].id) >= 0; }
  function plotOpen(p, id) { var P = PS.place(id); return !!P && !PS.isStage(id) && p.first.indexOf(P.after) >= 0; }
  // A Steep path ('s4h') opens with 3 stars on its stage.
  function steepOpen(p, id) { var P = PS.place(id); return !!(P && P.steep) && (p.stars[P.steep] || 0) >= 3; }
  function isOpen(p, id) {
    if (PS.isStage(id)) return stageOpen(p, +id.slice(1) - 1);
    if (/h$/.test(id)) return steepOpen(p, id);
    return p.built.indexOf(id) >= 0;
  }
  function afford(p, cost) { for (var k in cost) if ((p.sh[k] || 0) < cost[k]) return false; return true; }
  function pay(p, cost) { for (var k in cost) p.sh[k] -= cost[k]; }
  function canBuild(p, id) { var P = PS.place(id); return !!P && !PS.isStage(id) && plotOpen(p, id) && p.built.indexOf(id) < 0 && afford(p, P.cost); }
  function build(p, id) { if (!canBuild(p, id)) return false; pay(p, PS.place(id).cost); p.built.push(id); return true; }
  function recruitCost(id) { return RECRUIT[id] ? (function () { var c = {}; c[RECRUIT[id]] = COST.recruit; return c; })() : null; }
  function canRecruit(p, id) { var c = recruitCost(id); return !!c && !has(p, id) && afford(p, c); }
  function recruit(p, id) { if (!canRecruit(p, id)) return false; pay(p, recruitCost(id)); p.heroes[id] = 1; return true; }
  // The next level: Lv 2 costs 10 shards of the hero's kind (Sun and Moon: Glow), Lv 3 costs 20 and 1 Crest.
  function lvCost(p, id) {
    var lv = p.heroes[id]; if (!lv || lv >= 3) return null;
    var k = shardOf(PS.HEROES[id].k), c = { sh: k, n: lv === 1 ? COST.lv2 : COST.lv3, cr: lv === 1 ? 0 : COST.lv3crest };
    c.ok = (p.sh[k] || 0) >= c.n && p.cr >= c.cr; return c;
  }
  function levelUp(p, id) { var c = lvCost(p, id); if (!c || !c.ok) return false; p.sh[c.sh] -= c.n; p.cr -= c.cr; p.heroes[id]++; return true; }
  // The team for a place: your 4 (first leads); in a Trial only the heroes of its element(s), in team order,
  // then any others of that element you have, up to 4.
  function teamFor(p, id) {
    var P = PS.place(id), t = p.team.filter(function (h) { return has(p, h); });
    if (P && P.only) {
      t = t.filter(function (h) { return P.only.indexOf(PS.HEROES[h].k) >= 0; });
      PS.ORDER.forEach(function (h) { if (t.length < 4 && has(p, h) && t.indexOf(h) < 0 && P.only.indexOf(PS.HEROES[h].k) >= 0) t.push(h); });
    }
    return t.slice(0, 4).map(function (h) { return { id: h, lv: p.heroes[h] }; });
  }
  function setTeam(p, ids) {
    var t = (ids || []).filter(function (h, i) { return has(p, h) && ids.indexOf(h) === i; }).slice(0, 4);
    if (!t.length) return false; p.team = t; return true;
  }
  function addSh(out, p, k, n) { if (!n) return; p.sh[k] = (p.sh[k] || 0) + n; out.sh[k] = (out.sh[k] || 0) + n; }
  function grantHero(out, p, id) { if (id && !has(p, id)) { p.heroes[id] = 1; out.heroes.push(id); } }
  // A won fight. r: { stars, combo8, best }. Returns what it gave: { sh, cr, heroes, lines: [text], first, daily }.
  function win(p, id, r, date) {
    newDay(p, date);
    var P = PS.place(id), out = { sh: {}, cr: 0, heroes: [], lines: [], first: false, daily: false, opens: [] };
    if (!P) return out;
    var stage = PS.isStage(id), dk = stage ? P.shard : (P.daily.pick ? p.pick : Object.keys(P.daily)[0]), dn = stage ? P.today : (P.daily.pick || P.daily[dk]);
    if (r.best && !(p.best[id] >= r.best)) p.best[id] = r.best;
    if (p.first.indexOf(id) < 0) {
      p.first.push(id); out.first = true;
      if (stage) { addSh(out, p, P.shard, FIRST); out.lines.push('First clear: +' + FIRST); }
      if (P.first.crest) { p.cr += P.first.crest; out.cr += P.first.crest; out.lines.push('First clear: +' + P.first.crest + ' Crest' + (P.first.crest > 1 ? 's' : '')); }
      if (P.first.hero && !has(p, P.first.hero)) { grantHero(out, p, P.first.hero); out.lines.push('New hero: ' + PS.HEROES[P.first.hero].name); }
      if (stage) PS.PLACES.forEach(function (q) { if (q.after === id) out.opens.push(q.id); });
      if (stage) { var nx = PS.STAGES[PS.STAGES.indexOf(P) + 1]; if (nx) out.opens.unshift(nx.id); }
    }
    if (stage) {
      var was = p.stars[id] || 0, now = Math.max(was, r.stars | 0);
      if (now > was) { addSh(out, p, P.shard, (now - was) * NEW_STAR); out.lines.push((now - was) + ' new star' + (now - was > 1 ? 's' : '') + ': +' + (now - was) * NEW_STAR); p.stars[id] = now; }
    }
    if (p.today.indexOf(id) < 0) {
      p.today.push(id); out.daily = true;
      addSh(out, p, dk, dn); out.lines.push('First win today: +' + dn);
      if (r.combo8) { addSh(out, p, dk, COMBO8); out.lines.push('8+ combo turn: +' + COMBO8); }
    } else { addSh(out, p, dk, REPEAT); out.lines.push('Win again today: +' + REPEAT); }
    if (P.week && !p.weekWon) { p.weekWon = true; p.cr += P.week.crest; out.cr += P.week.crest; out.lines.push('First win this week: +' + P.week.crest + ' Crests'); }
    return out;
  }
  function packDone(p, pack) { return PS.QUESTS.filter(function (q) { return q.pack === pack; }).every(function (q) { return p.quests.indexOf(q.id) >= 0; }); }
  // A quest done: 4 shards the first time; a finished pack 1 Crest; all 18: Lumen. Quest of the day: +5 the first time that day.
  function questWin(p, q, date) {
    newDay(p, date);
    var out = { sh: {}, cr: 0, heroes: [], lines: [], first: false, daily: false, opens: [] };
    if (q.daily) {
      if (p.today.indexOf('qday') < 0) { p.today.push('qday'); out.daily = true; addSh(out, p, q.sh, QDAY); out.lines.push('Quest of the day: +' + QDAY); }
      return out;
    }
    if (p.quests.indexOf(q.id) >= 0) return out;
    p.quests.push(q.id); out.first = true; addSh(out, p, q.sh, QUEST); out.lines.push('Quest done: +' + QUEST);
    if (packDone(p, q.pack)) { p.cr += 1; out.cr += 1; out.lines.push(PS.PACKS[q.pack] + ' pack done: +1 Crest'); }
    if (p.quests.length === PS.QUESTS.length && !has(p, 'lumen')) { grantHero(out, p, 'lumen'); out.lines.push('All 18 quests: Lumen joins'); }
    return out;
  }
  // What the next win gives, for the map: { kind: 'first'|'today'|'repeat', n, sh }.
  function preview(p, id, date) {
    newDay(p, date);
    var P = PS.place(id), stage = PS.isStage(id);
    if (!P || P.quests) return null;
    var dk = stage ? P.shard : (P.daily.pick ? p.pick : Object.keys(P.daily)[0]), dn = stage ? P.today : (P.daily.pick || P.daily[dk]);
    if (p.first.indexOf(id) < 0) return { kind: 'first', n: stage ? FIRST : 0, sh: dk, today: dn, crest: P.first.crest || 0, hero: P.first.hero || '' };
    if (p.today.indexOf(id) < 0) return { kind: 'today', n: dn, sh: dk };
    return { kind: 'repeat', n: REPEAT, sh: dk };
  }
  function heroCount(p) { return Object.keys(p.heroes).length; }
  function starTotal(p) { var n = 0; for (var k in p.stars) n += p.stars[k]; return n; }
  // How you get a hero you do not have yet (for the roster card).
  function earnText(id) { return PS.HEROES[id].earn; }

  var api = { SHNAME: SHNAME, SAVE_V: SAVE_V, COST: COST, RECRUIT: RECRUIT, FIRST: FIRST, NEW_STAR: NEW_STAR, COMBO8: COMBO8, REPEAT: REPEAT, QUEST: QUEST, QDAY: QDAY,
    shardOf: shardOf, today: today, week: week, weekRule: weekRule, fresh: fresh, fix: fix, load: load, newDay: newDay, has: has,
    stageOpen: stageOpen, plotOpen: plotOpen, isOpen: isOpen, afford: afford, canBuild: canBuild, build: build, recruitCost: recruitCost,
    canRecruit: canRecruit, steepOpen: steepOpen, recruit: recruit, lvCost: lvCost, levelUp: levelUp, teamFor: teamFor, setTeam: setTeam, win: win, questWin: questWin,
    packDone: packDone, preview: preview, heroCount: heroCount, starTotal: starTotal, earnText: earnText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PSProg = api;
})(this);
