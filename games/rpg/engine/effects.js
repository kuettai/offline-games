// RPG engine part 5b: the effects every fight shares. Hero statuses (cure, a status that makes a hero act last),
// stat mods on foes (a debuff: { atk: -20 } for N rounds), lasting hero buffs (cut: take N% less damage; haste: one
// slot left in the strip, even past a pin), the round ticks, and field techs used out of fights (Way Back).
// Data-driven: a status with `last: true` (Chill) sends a hero to the end of the strip; mods on atk / def / hp are a %
// of the stat, mods on aim / dodge / will are points. Pure logic; battle.js calls these.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.FLAT_MODS = { aim: 1, dodge: 1, will: 1 };
  // Stats s ({ atk, def, ... }) with the live mods applied. Never below 0.
  RPG.modStats = function (s, mods) {
    RPG.keys(mods).forEach(function (k) {
      var m = mods[k];
      if (!(m && m.r > 0) || s[k] == null) return;
      s[k] = RPG.FLAT_MODS[k] ? s[k] + m.pct : Math.round(s[k] * (100 + m.pct) / 100);
      if (s[k] < 0) s[k] = 0;
    });
    return s;
  };
  // Put a debuff (or buff) on a foe: debuff { stat: pct }, for `rounds` rounds (this one counts). A new one on the same
  // stat replaces the old one.
  RPG.addMods = function (f, debuff, rounds) {
    f.mods = f.mods || {};
    RPG.keys(debuff).forEach(function (k) { f.mods[k] = { pct: debuff[k], r: rounds || 1 }; });
  };
  // The mods live on a foe now: { stat: pct } (for labels).
  RPG.liveMods = function (f) {
    var out = {};
    RPG.keys(f.mods).forEach(function (k) { if (f.mods[k].r > 0) out[k] = f.mods[k].pct; });
    return out;
  };

  // ---- hero statuses ----
  // Clear statuses from a hero. cure: true (every status) or a list of status ids. Pushes 'cure' events.
  RPG.cureHero = function (D, b, h, cure, ev) {
    var hs = b.hs[h], list = cure === true ? RPG.keys(D.status) : [].concat(cure);
    if (!hs) return;
    list.forEach(function (k) {
      var q = D.status[k] && D.status[k].noTech && b.quiet && b.quiet[h];   // hushed this round: lift it too
      if (q) delete b.quiet[h];
      if (D.status[k] && (hs[k] > 0 || q)) { hs[k] = 0; ev.push({ t: 'cure', hero: h, status: k }); }
    });
  };
  // The status ids a cure: true clears, as names (for cards): every status but the foe-only Frozen.
  RPG.cureNames = function (D, cure) {
    var list = cure === true ? RPG.keys(D.status).filter(function (k) { return k !== 'frozen'; }) : [].concat(cure);
    return list.map(function (k) { return D.status[k] ? D.status[k].name : k; });
  };
  // Does a hero act last this round (a `last` status such as Chill)?
  RPG.actsLast = function (D, b, h) {
    var hs = b.hs[h];
    return !!hs && RPG.keys(hs).some(function (k) { return hs[k] > 0 && D.status[k] && D.status[k].last; });
  };
  RPG.isQuick = function (b, h) { return !!(b.hs[h] && b.hs[h].quick > 0); };
  // Does a hero have a `noTech` status (Hush) now? Skills, Hit and items still work.
  RPG.hushed = function (D, b, h) {
    var hs = b.hs[h];
    return !!hs && RPG.keys(hs).some(function (k) { return hs[k] > 0 && D.status[k] && D.status[k].noTech; });
  };
  // Was the hero hushed when this round started (the round's own check; a cure in the round lifts it)?
  RPG.quietNow = function (b, h) { return !!(b.quiet && b.quiet[h]); };
  // A hero's stats in a fight: heroStats plus a lasting DEF buff (Shield Wall: buff 'def' + pct).
  RPG.fightStats = function (D, st, b, h) {
    var s = RPG.heroStats(D, st, h), hs = b && b.hs[h];
    if (hs && hs.def > 0) s.def = Math.round(s.def * (100 + (hs.defPct || 0)) / 100);
    return s;
  };
  // ---- machines ----
  RPG.isMachine = function (D, f) { return !!(f && D.foes[f.id].machine); };
  // A foe Lull, Shutdown and Nap Time can send off: not a boss part, a boss or an elite.
  RPG.canSendOff = function (D, f) { var F = D.foes[f.id]; return !(F.part || F.boss || F.elite); };
  // Scan: what a hero learns about a foe ({ hp, max, weak: [el], resist: [el], next: move name or '', hits: [el] }).
  // hits: the elements of its moves (a move's `el`), only when it has any (no el: the same result as before).
  RPG.scanFoe = function (D, b, f) {
    var F = D.foes[f.id], el = F.el || {}, M = F.moves && F.moves.length ? F.moves[b.round % F.moves.length] : null;
    f.scanned = true;
    var out = { hp: f.hp, max: f.max, weak: RPG.keys(el).filter(function (k) { return el[k] > 1; }), resist: RPG.keys(el).filter(function (k) { return el[k] < 1; }), next: M ? M.name : '' };
    var hits = RPG.foeHitEls(D, f.id);
    if (hits.length) out.hits = hits;
    return out;
  };
  // The elements a foe's moves hit with, once each, in move order (a move's `el`).
  RPG.foeHitEls = function (D, id) {
    var out = [];
    ((D.foes[id] && D.foes[id].moves) || []).forEach(function (M) { if (M.el && out.indexOf(M.el) < 0) out.push(M.el); });
    return out;
  };

  // ---- ticks ----
  // At the start of a round, once its strip is set: `last` statuses (Chill) count down. Landed in round N with
  // `rounds: 2`, a status moves the hero in rounds N+1 and N+2.
  // `noTech` statuses (Hush) work the same way: b.quiet holds who is hushed this round, set before the count.
  RPG.tickStart = function (D, b) {
    b.quiet = {};
    RPG.keys(b.hs).forEach(function (h) {
      var hs = b.hs[h];
      if (RPG.hushed(D, b, h)) b.quiet[h] = true;
      RPG.keys(hs).forEach(function (k) { if (hs[k] > 0 && D.status[k] && (D.status[k].last || D.status[k].noTech)) hs[k]--; });
    });
  };
  // At the end of a round: hero buffs (cut, haste) and foe mods and opened shells count down.
  RPG.tickEnd = function (D, st, b, ev) {
    RPG.keys(b.hs).forEach(function (h) {
      var s = b.hs[h];
      if (s.cut > 0) s.cut--;
      if (s.quick > 0) s.quick--;
      if (s.def > 0) s.def--;
      if (s.haven > 0) s.haven--;
    });
    b.foes.forEach(function (f) {
      RPG.keys(f.mods).forEach(function (k) { if (f.mods[k].r > 0) f.mods[k].r--; });
      if (f.st.unshell > 0) { f.st.unshell--; if (!f.st.unshell && !f.down) ev.push({ t: 'reshell', foe: f.uid }); }
    });
  };

  // ---- field techs (out of fights) ----
  // The field techs the party can use here now: [{ hero, tech }]. Way Back works inside a dungeon (not a town), away
  // from the door. Lamp works on the route map: the white circles show what they hold. Survey works in a dungeon, once
  // a visit: the floor's hidden spots show. A field tech that also works in fights (Survey, Frost III) is still a fight move.
  RPG.fieldTechs = function (D, st) {
    var out = [];
    st.party.forEach(function (h) {
      var H = st.heroes[h];
      if (H.down) return;
      RPG.known(D, st, h).forEach(function (t) {
        var T = D.techs[t];
        if (!T.field || T.field === 'ice' || (T.cost && H.en < T.cost) || (T.uses && !(H.uses[t] > 0))) return;   // ice: press A at the wall
        if (T.field === 'scout' && !(st.dg && !st.dg.town && !st.dg.scouted)) return;   // scout (Survey): in a dungeon, once a visit
        if (T.field === 'door' && !(st.dg && !st.dg.town && !RPG.dgAtDoor(D, st))) return;
        if (T.field === 'light' && !RPG.lampCan(D, st)) return;   // light (Lamp): on the route map, once a map (once a board under fog)
        out.push({ hero: h, tech: t });
      });
    });
    return out;
  };
  // Can this tech be picked in a fight? Pure field techs (Way Back, Lamp) cannot; Survey and Frost III can.
  RPG.fightTech = function (T) { return !T.field || !!(T.power || T.hits || T.heal || T.buff || T.cure || T.debuff); };
  // Is the party standing at the dungeon's way in (room 0, its start tile)?
  RPG.dgAtDoor = function (D, st) {
    var R = D.dungeons[st.dg.id].rooms[0];
    return st.dg.room === 0 && st.dg.x === R.start[0] && st.dg.y === R.start[1];
  };
  // Use a field tech. Way Back: pay EN, back to the dungeon door (room 0's start), saved there. Returns true when done.
  RPG.fieldUse = function (D, st, h, t) {
    var T = D.techs[t];
    if (!RPG.fieldTechs(D, st).some(function (x) { return x.hero === h && x.tech === t; })) return false;
    if (T.cost) st.heroes[h].en -= T.cost;
    if (T.uses) st.heroes[h].uses[t]--;
    if (T.field === 'scout') st.dg.scouted = true;   // the floor's hidden spots show (RPG.dgHidden) until the party leaves
    if (T.field === 'door') {
      var R = D.dungeons[st.dg.id].rooms[0];
      st.dg.room = 0; st.dg.x = R.start[0]; st.dg.y = R.start[1];
      st.safe = { dg: RPG.copy(st.dg) };
    }
    if (T.field === 'light') RPG.lampUse(D, st);   // white circles show what they hold (RPG.placeLook; engine/route.js)
    return true;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
