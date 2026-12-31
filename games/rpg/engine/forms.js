// RPG engine part 5d: chapter 6 boss rules. Forms: bosses.X.forms lists the next sheets, fought in a row with no rest
// (HP, EN, statuses and skill uses kept, no Run). When a form's core falls the fight is not won: b.over is 'form'; the ui
// plays the next sheet's `between` scene and calls RPG.nextForm, which swaps in its group (round 1 again) and lets
// its `join` hero step in (a hero coming back from away, at max(heroes.X.back, party average - 1), gear kept).
// A sheet's `en` gives every hero still up that much EN back as its form starts (a breath between forms).
// Regrow: a part with foes.X.regrow 'allInRound' (or every foe of a group with groups.X.regrow) comes back at full HP
// at the round's end, unless every such foe is down then (all fell in that one round): then they stay down.
// Calm: a sheet with `calm` is won by calming, not breaking (the ui says "goes quiet"). Battle.js calls these.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  // Called by startFight: remember the forms still to come.
  RPG.formsStart = function (D, b) {
    var B = RPG.bossDef(D, b);
    if (B && B.forms && B.forms.length) { b.forms = B.forms.slice(); b.form = 0; }
  };
  // The next form's sheet id while one is still to come, else null.
  RPG.formNext = function (D, b) { return b.forms && b.form < b.forms.length ? b.forms[b.form] : null; };
  // Form n of N (1-based) for the fight title, or null for a one-form fight.
  RPG.formNo = function (b) { return b.forms ? { n: b.form + 1, of: b.forms.length + 1 } : null; };
  // Called by endRound once the fight is won: when a form is left, it is not over yet. Returns true when it held.
  RPG.formHold = function (D, b, ev) {
    var id = RPG.formNext(D, b);
    if (!id || b.over !== 'win' || b.held) return false;
    b.over = 'form';
    ev.push({ t: 'form', boss: id, scene: D.bosses[id].between || null });
    return true;
  };
  // Swap in the next form: its group, round 1, boss state cleared; heroes keep HP, EN, uses and statuses.
  // Returns the hero who joined (or null).
  RPG.nextForm = function (D, st, b) {
    var id = RPG.formNext(D, b);
    if (!id || b.over !== 'form') return null;
    var B = D.bosses[id], G = D.groups[B.group];
    b.form++;
    b.boss = id; b.group = B.group; b.over = null; b.round = 1; b.last = null; b.foes = [];
    st.fightNo = (st.fightNo || 0) + 1; b.no = st.fightNo;
    ['bigFrom', 'bigEvery', 'bigName', 'bigStatus', 'ph', 'dived', 'diveFrom', 'diveTo', 'grounded', 'regrown', 'shieldGone', 'quiet', 'qUse', 'lastAt', 'lastDone', 'mirrorLast', 'noCheer'].forEach(function (k) { delete b[k]; });
    G.foes.forEach(function (f) { b.foes.push(RPG._p.foeOf(D, f, ++b.uid)); });
    var joined = null;
    if (B.join && st.party.indexOf(B.join) < 0 && D.heroes[B.join]) { RPG.join(D, st, B.join, !!D.heroes[B.join].guest); joined = B.join; }   // a guest (the Queen) joins as a guest
    st.party.forEach(function (h) {
      b.hs[h] = b.hs[h] || {};
      var H = st.heroes[h];
      if (B.en && !H.down && h !== joined) H.en = Math.min(RPG.heroStats(D, st, h).en, H.en + B.en);   // a breath between forms: EN +B.en
    });
    if (RPG.cheerStart) RPG.cheerStart(D, st, b);
    if (joined && RPG.stepsOn && RPG.stepsOn(D)) RPG.stepsOf(D, b, joined);
    return joined;
  };

  // ---- regrow (all in one round) ----
  function regrowers(D, b) {
    var G = D.groups[b.group] || {};
    return b.foes.filter(function (f) { var F = D.foes[f.id]; return F.regrow === 'allInRound' || (G.regrow === 'allInRound' && !F.part); });
  }
  // At the round's end, before the win check.
  RPG.regrowEnd = function (D, b, ev) {
    var list = regrowers(D, b);
    if (!list.length || list.every(function (f) { return f.down; })) return;
    list.forEach(function (f) {
      if (!f.down || f.left) return;
      f.down = false; f.hp = f.max; f.st = {}; f.mods = {};
      ev.push({ t: 'grow', foe: f.uid, hp: f.hp, again: true });
    });
  };
  // The tip under a regrow fight's stage while any such foe stands, or null.
  RPG.regrowTip = function (D, b) {
    var list = regrowers(D, b);
    return list.length && list.some(function (f) { return !f.down; }) && !b.over ? 'They grow back unless all fall in one round.' : null;
  };
  // Is this form won by calming (the Hush Heart)?
  RPG.calmWin = function (D, b) { var B = RPG.bossDef(D, b); return !!(B && B.calm); };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
