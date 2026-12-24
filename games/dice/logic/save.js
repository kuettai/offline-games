// Pip Climb rules, part 17 (the last): score, share text, the practice fight and loading a save (D.restore). Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var ARTS = priv.ARTS, CARDS = priv.CARDS, FOES = priv.FOES, Run = priv.Run, armsDice = priv.armsDice,
      handDeal = priv.handDeal, handStart = priv.handStart, snap = priv.snap, startTurn = priv.startTurn,
      upLv = priv.upLv;
  // ---- score ----
  D.score = function (s) {
    var won = s.phase === 'over' ? !!(s.over ? s.over.won : false) : false;
    if (s.over) won = s.over.won;
    var P = D.POINTS, rows = [
      { k: 'fights', label: 'Fights won', n: s.fights, each: P.fight },
      { k: 'elites', label: 'Elites beaten', n: s.elites, each: P.elite },
      { k: 'bosses', label: 'Bosses beaten', n: s.bosses, each: P.boss },
      { k: 'other', label: 'Chests, camps and events', n: s.other, each: P.room },
      { k: 'fast', label: 'Fast fights (3 turns or less)', n: s.fast, each: P.fast },
      { k: 'hp', label: 'Health left', n: won ? s.hp : 0, each: P.hp }
    ];
    if (s.deepWon) rows.push({ k: 'deep', label: 'Secret floor 4', n: 1, each: P.deep });
    var sub = 0, lv = D.lvl(s.level || 0);
    rows.forEach(function (r) { r.pts = r.n * r.each; sub += r.pts; });
    // The danger level multiplies the points (Zen: no score).
    return { rows: rows, sub: sub, mult: lv.mult, level: lv, total: Math.round(sub * lv.mult) };
  };

  // ---- share text and pasted results (js/run.js) ----
  D.mmss = Run.mmss;
  D.num = Run.num;
  D.dayLabel = Run.dayLabel;
  D.shareText = function (s) {
    var o = s.over || { won: false, floor: s.floor, score: D.score(s).total };
    var rooms = s.cleared.map(function (fl) {
      return fl.map(function (n) { return n < 0 ? '\u2715' : '\u25a0'; }).join('');
    }).filter(Boolean).join(' ');
    var lv = D.lvl(s.level || 0), other = s.cls && s.cls !== 'warrior', wp = s.weapon && (s.weapon !== 'sword' || other) ? D.weapon(s.weapon) : null;
    // v1.29.0: a level 3 (v1.89.0; was 5) run with threats shows its threat points (Level 3+4), so it can be played the same way.
    var tp = s.level === D.TOP && s.thrPick ? Object.keys(s.thrPick).reduce(function (n, k) { return n + (D.THREAT_PTS[k] || 0) * s.thrPick[k]; }, 0) : 0;
    return Run.shareText({ title: 'Pip Climb' + (s.level ? ' \u00b7 ' + lv.name + (tp ? '+' + tp : '') : '') + (other ? ' \u00b7 ' + D.cls(s.cls).name : '') + (wp ? ' \u00b7 ' + wp.name : ''), code: s.code, daily: s.daily, won: o.won, reached: o.floor, unit: 'floor',
      score: o.score, timeMs: s.elapsed, lines: ['Rooms ' + rooms].concat(s.restarts ? ['Restarts ' + s.restarts] : []) });
  };
  // { code, won, floor, score, time } or null.
  // The code may carry a level (R3-48213); Run.parseResult reads the plain form.
  D.parseResult = function (text) {
    text = String(text || '');
    var m = /Code\s+(R[0-5Z]?(?:A[SLXA]|M[OFRS]|G[TSMB]|[SDLF])?N?-\d{5,6})\b/i.exec(text), c = m && D.parseCode(m[1]);
    if (!c) return null;
    var r = Run.parseResult(text.replace(m[0], 'Code R-' + c.code.split('-')[1]), 'R');
    if (!r) return null;
    r.code = c.code;
    r.floor = r.won ? D.FLOORS : r.reached;
    var rs = /\bRestarts\s+(\d+)/i.exec(text);
    if (rs) r.restarts = +rs[1];
    return r;
  };

  // ---- the guided first fight (not part of any run; fixed dice) ----
  D.TUTORIAL_DICE = [[5, 3, 6, 2], [1, 5, 1, 3]];
  D.TUTORIAL_REROLL = [4, 6];
  D.tutorial = function () {
    var s = D.newRun('R-00000');
    s.tut = true;
    delete s.gear[0].dn;   // v1.33.0: the practice fight keeps the plain Sword
    s.code = '';
    s.at = 0;
    s.fight = null;
    s.phase = 'fight';
    s.fight = { foe: 'dummy', hp: 12, max: 12, block: 0, burn: 0, rage: 0, stun: false, hex: 0,
      step: 0, turn: 0, dice: [], uses: {}, spent: {}, pBlock: 0, turnHp: 12, rr: 0, fixed: D.TUTORIAL_DICE,
      fixedRe: D.TUTORIAL_REROLL, rrLeft: 1, rrN: 0, add: 0 };
    startTurn(s);
    s.turns = 0;
    return s;
  };

  // ---- save / restore ----
  D.restore = function (o) {
    if (!o || (o.v !== D.SAVE_V && o.v !== 3 && o.v !== 2) || !D.parseCode(o.code) || !Array.isArray(o.gear)) return null;
    if (['map', 'fight', 'reward', 'path', 'chest', 'rest', 'over', 'notch', 'gift', 'event', 'stair', 'temper'].indexOf(o.phase) < 0) return null;
    if (o.phase === 'temper' && !(o.tOffer && ['reward', 'rest', 'chest'].indexOf(o.tOffer.from) >= 0 && o.weapon === 'arms')) return null;   // v1.94.0
    // v1.62.0 the notch screen: a broken one goes back to the room's picks.
    if (o.phase === 'notch' && !(o.nOffer && Array.isArray(o.nOffer.list) && o.nOffer.list.length && o.nOffer.list.every(function (x) { return !!D.NOTCHES[x]; }) && ['reward', 'rest', 'event'].indexOf(o.nOffer.from) >= 0)) {
      if (!(o.nOffer && ['reward', 'rest', 'event'].indexOf(o.nOffer.from) >= 0) || (o.nOffer.from === 'event' ? !o.ev : !Array.isArray(o.offer))) return null;
      o.phase = o.nOffer.from; o.nOffer = null;
    }
    if (o.phase === 'fight' && (!o.fight || !FOES[o.fight.foe])) return null;
    if (o.phase === 'event' && (!o.ev || !D.EVENTS[o.ev.id])) return null;   // v1.47.0
    if (o.nx != null && (typeof o.nx !== 'object' || Array.isArray(o.nx))) o.nx = null;
    if (typeof o.gold !== 'number' || typeof o.keys !== 'number' || typeof o.rerolls !== 'number' || !Array.isArray(o.arts)) return null;
    // v1.89.0 levels 0-3: a run saved at level 4 or 5 plays on as level 3 (its code gets the 3 mark).
    if (o.level === 4 || o.level === 5) { o.level = D.TOP; o.code = D.parseCode(o.code).code; }
    if (!D.lvl(o.level) || D.levelOf(o.code) !== o.level) return null;
    if (o.hone != null && (typeof o.hone !== 'object' || Array.isArray(o.hone))) o.hone = {};   // v1.70.0 the Magician's honed hands
    o.arts = o.arts.filter(function (x) { return x !== 'hilt'; });   // v1.39.0: the Heavy Hilt curse is gone
    for (var a = 0; a < o.arts.length; a++) if (!ARTS[o.arts[a]]) return null;
    for (var i = 0; i < o.gear.length; i++) if (!CARDS[o.gear[i].id]) return null;
    o.gear.forEach(function (g) { if (CARDS[g.id].quest && g.up) g.up = false; if (g.path != null && g.path !== 'A' && g.path !== 'B') delete g.path; });   // v1.39.0: a quest item has no + (an old Torch+); v1.56.0 a bad path
    if (o.pathTo !== 'map' && o.pathTo !== 'stair') delete o.pathTo;   // v1.86.0: a path pick after a ? event (map) or the last boss (stair)
    if (o.phase === 'path' && !(o.gear[0] && CARDS[o.gear[0].id].paths && o.gear[0].up)) { o.phase = o.pathTo || 'reward'; delete o.pathTo; }   // v1.56.0: nothing to pick
    var c = D.parseCode(o.code);
    if (!o.weapon) o.weapon = c.weapon;
    if (!o.cls) o.cls = c.cls;
    if (!o.rules) o.rules = c.rules;
    // v1.33.0: a v2 / v3 save plays on with the old weapon levels (s.old: no '-', floor 1 boss +, floor 2 ++).
    if (o.v !== D.SAVE_V) {
      o.old = true;
      // v1.25.0: a v1.24 save past a boss gets the weapon level it would have now (floor 1 boss +, floor 2 ++).
      if (o.gear[0] && o.gear[0].id === o.weapon && upLv(o.gear[0]) < Math.min(2, o.bosses || 0) && (CARDS[o.weapon].up2 || CARDS[o.weapon].paths)) o.gear[0].up = Math.min(2, o.bosses) === 2 ? 2 : true;
    }
    o.v = D.SAVE_V;              // a v2 save (v1.23 and before) carries on in the order it had
    // v1.40.0: a run saved on the old one-shape map (rooms 0-8) starts its floor again from the start room
    // on the new map, with all it has (cards, health, gold, keys). A boss already beaten keeps its reward.
    if (o.mapV !== D.MAP_V && o.mapV !== 3) {   // v1.173.0: a map-3 save plays on on its own map (D.mapOf)
      var fl = o.floor - 1;
      if (!(o.floor >= 1 && o.floor <= D.FLOORS) || !Array.isArray(o.path) || !Array.isArray(o.cleared)) return null;
      var oldV = o.mapV; o.mapV = D.MAP_V;
      delete o.lostSnap;   // Retry fight after a lost run would go back to the old map
      if (o.phase !== 'over') {
        // v1.47.0: a v2 (5-row map) save the same way; its boss reward is known by what was won.
        var atBoss = o.phase === 'reward' && ((oldV == null && o.at === 8) || (o.won && o.won.kind === 'boss'));
        if (atBoss) { o.at = D.mapOf(o).boss; o.path[fl] = [o.at]; }
        else { o.at = -1; o.path[fl] = []; o.cleared[fl] = []; o.phase = 'map'; o.fight = null; o.offer = null; o.won = null; o.locked = false; o.ev = null; }
        o.snapFight = o.snapTurn = null;
        o.mapReset = true;   // dice-ui shows a note once
      }
    }
    if (typeof o.dice !== 'number' || o.dice < 1) return null;
    if (Array.isArray(o.ds) && !o.ds.every(function (x) { return x === 4 || x === 6; })) o.ds = null;
    // v1.82.0 the Magician 2: 10 dice; a fight saved mid-turn with the old 5-dice hands rolls this turn again (seeded).
    // v1.132.2 (user: 'my Armsmaster is getting 10 dice each turn'): the Armsmaster is a Magician with 4 fixed values. A
    // save from v1.94.0-v1.132.1 that went through here has 10 (s.dice, s.ds): back to 4; a turn in progress drops its
    // extra free dice (the 1, 2, 3, 4 come first, so they stay).
    if (o.cls === 'magician' && o.weapon === 'arms') {
      armsDice(o);
      ['snapFight', 'snapTurn', 'lostSnap'].forEach(function (k) {
        if (typeof o[k] !== 'string') return;
        try { var sn = JSON.parse(o[k]); if (sn.dice !== D.ARMS_DICE || (sn.fight && sn.fight.dice && sn.fight.dice.length > D.ARMS_DICE)) { armsDice(sn); o[k] = JSON.stringify(sn); } } catch (e) { o[k] = null; }
      });
    } else if (o.cls === 'magician') {
      o.dice = D.KDICE;
      var kf = o.phase === 'fight' && o.fight;
      if (kf && kf.hands && (!Array.isArray(kf.dice) || kf.dice.length !== D.KDICE)) {
        if (kf.hn > 0 && kf.hn < 2) kf.hn = 0;
        if (kf.hn < 2) { handDeal(o, kf, []); kf.kt = null; kf.ktj = -1; kf.mag = 0; handStart(o, kf); }
        else kf.dice = [];
        o.snapTurn = snap(o);
      }
    }
    D.diceSides(o);
    D.xpFix(o);   // v1.86.0: a run from before XP gets XP = its battles won (its bosses' steps already paid)
    o.order = D.gearOrder(o);
    D.herbFix(o);   // v1.35.0: a Herbs card becomes the potion
    D.beltFix(o);   // v1.77.0: a Shift Step / Sudden Grove card becomes a belt item (its slot is free)
    if (o.ach != null && (typeof o.ach !== 'object' || Array.isArray(o.ach))) delete o.ach;   // v1.38.0: a broken one counts for none
    // v1.39.0: quests and weapon mods (a save from before has none; unknown ones are dropped).
    var qs = {}; if (o.quests && typeof o.quests === 'object' && !Array.isArray(o.quests)) for (var qk in o.quests) if (D.quest(qk) && (o.quests[qk] === 'done' || o.quests[qk] === 'failed' || (o.quests[qk] === (o.quests[qk] | 0) && o.quests[qk] >= 0))) qs[qk] = o.quests[qk];
    o.quests = qs;
    D.questCheck(o);
    o.wmod = Array.isArray(o.wmod) ? o.wmod.filter(function (m) { return !!D.WMODS[m]; }) : [];
    // v1.62.0 notches: an unknown one (or one on a quest item) is dropped; the count is a whole number, at least the ones held.
    o.gear.forEach(function (g) { if (g.n != null && (!D.NOTCHES[g.n] || CARDS[g.id].quest)) delete g.n; });
    var nh = o.gear.filter(function (g) { return g.n; }).length;
    if (o.notchN != null || nh) o.notchN = Math.max(nh, o.notchN === (o.notchN | 0) && o.notchN >= 0 ? o.notchN : 0);
    // v1.63.0 Trail Gifts: unknown ones dropped; a gift pick with a broken offer is drawn again.
    o.gifts = Array.isArray(o.gifts) ? o.gifts.filter(function (g, i, a) { return !!D.GIFTS[g] && a.indexOf(g) === i; }) : [];
    if (o.phase === 'gift' && !(Array.isArray(o.giftOffer) && o.giftOffer.length && o.giftOffer.every(function (g) { return !!D.GIFTS[g]; }))) {
      o.giftOffer = D.giftDraw(o);
      if (!o.giftOffer.length) { o.giftOffer = null; o.phase = 'map'; }
    }
    return o;
  };

})(typeof window !== 'undefined' ? window : globalThis);
