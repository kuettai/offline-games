// Pip Knights24 engine (K1): duels, Cut / Guard / Lunge with fixed tells, no dice (DESIGN 6, 15.4 bluff flag, 15.15).
// Cut beats Lunge, Lunge beats Guard, Guard beats Cut. A win takes 1 Grit (Lunge 2); the same move is a clash
// (no hits, both +1 Focus). Focus 0-3 (tune.duelFocusMax): +1 a clash, +1 a win. Read (2 Focus): the next move shows
// plainly. Flash (3 Focus, Heartwood): your next win deals +1. Lost duel: back to the talk at full Grit, Book kept.
// Data D.duels[id] = { grit, script: [step], tells: { cut, guard, lunge }, bluff: { from, tic }|null, rounds, win, hint, bluffHint }
//   step: 'cut' | 'guard' | 'lunge', or { say: move, tic: true } (a bluff: line + tic = the move the line's move beats),
//   or { pose: move } (a pose tell, no line; poses text in tells.poses = { cut, guard, lunge }).
//   bluff.from: with bluffs on, steps from this exchange (1-based) on may be bluffs; with bluffs off a { tic } step
//   plays true (its line's move). win: 'grit' (first to 0), 'points' (most Grit taken after `rounds` exchanges; a tie
//   goes to the foe), 'guard' (the foe yields after `guards` (default 4) of its Lunges you met without losing Grit).
// Duel state s (plain JSON): { id, hero, round, ex, grit: { me, foe }, max, focus, seen, book, losses, read, flash,
//   over: null|'win'|'lose', bluffs, dealt: { me, foe }, guards }
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../tune.js') : root.RPG;
  var BEATS = { cut: 'lunge', guard: 'cut', lunge: 'guard' }, DMG = { cut: 1, guard: 1, lunge: 2 };
  var LOSES = { lunge: 'cut', cut: 'guard', guard: 'lunge' };   // LOSES[x] = the move that beats x
  RPG.k24DuelBeats = BEATS;

  RPG.k24DuelGrit = function (lv) { var T = RPG.k24Tune; return Math.min(T.duelGritMax, T.duelGritBase + Math.floor((lv - 1) / T.duelGritEvery)); };

  // k24DuelStart(D, st, duelId, opts) -> s. opts: { bluffs: true|false (default D.rules.duelBluffs), hero: 'aled' }
  RPG.k24DuelStart = function (D, st, duelId, opts) {
    opts = opts || {};
    var Q = D.duels[duelId] || {}, hero = opts.hero || 'aled', lv = ((st.heroes || {})[hero] || {}).lv || 1;
    var bluffs = opts.bluffs != null ? !!opts.bluffs : !!(D.rules && D.rules.duelBluffs);
    var me = RPG.k24DuelGrit(lv), book = RPG.copy((st.duelBook || {})[duelId] || {});
    var losses = ((st.duelLosses || {})[duelId]) || 0;
    var s = { id: duelId, hero: hero, round: 0, ex: 1, grit: { me: me, foe: Q.grit || 5 }, max: { me: me, foe: Q.grit || 5 },
      focus: 0, seen: {}, book: book, losses: losses, read: false, flash: false, over: null, bluffs: bluffs,
      dealt: { me: 0, foe: 0 }, guards: 0 };
    return s;
  };

  // The step the foe plays at exchange ex: { say, pose, tic, move }
  function step(D, s) {
    var Q = D.duels[s.id] || {}, P = Q.script && Q.script.length ? Q.script : ['guard'], p = P[(s.ex - 1) % P.length];
    // K3 data: bluff.at lists the exchanges (1-based, in the script) where the line lies; the script holds the true moves.
    var at = Q.bluff && Q.bluff.at, n = ((s.ex - 1) % P.length) + 1;
    if (typeof p === 'string') p = at && at.indexOf(n) >= 0 ? { say: LOSES[p], tic: true } : { say: p };
    var tic = !!p.tic && s.bluffs && !(Q.bluff && Q.bluff.from && s.ex < Q.bluff.from);
    var said = p.say || p.pose;
    return { say: p.say || null, pose: p.pose || null, tic: tic, move: tic ? BEATS[said] : said };
  }

  // k24DuelTell(D, s) -> { line, pose, tic, ticName, known, read }. known: the Duel Book's move for this line (or null);
  // read: the plain next move when Read is on (else null).
  RPG.k24DuelTell = function (D, s) {
    var Q = D.duels[s.id] || {}, t = step(D, s), tells = Q.tells || {}, poses = tells.poses || Q.poses || {};
    // a duel told by poses (K3: tells empty, poses by move) shows the pose of the move it says
    var line = t.say ? tells[t.say] || '' : '', pose = t.pose ? poses[t.pose] || t.pose : (!line && t.say && poses[t.say]) || '';
    var key = line || ('pose:' + pose);
    return { line: line, pose: pose, tic: t.tic, ticName: t.tic ? (Q.bluff && Q.bluff.tic) || 'tic' : '',
      known: t.tic ? (s.book.tic && s.book[key] ? BEATS[s.book[key]] : null) : (s.book[key] || null),
      read: s.read ? t.move : null };
  };

  RPG.k24DuelCanRead = function (s) { return !s.over && !s.read && s.focus >= 2; };
  RPG.k24DuelCanFlash = function (s) { return !s.over && !s.flash && s.focus >= 3 && s.hero === 'aled'; };
  RPG.k24DuelRead = function (s) { if (!RPG.k24DuelCanRead(s)) return false; s.focus -= 2; s.read = true; return true; };
  RPG.k24DuelFlash = function (s) { if (!RPG.k24DuelCanFlash(s)) return false; s.focus -= 3; s.flash = true; return true; };

  // k24DuelRound(D, s, move) -> { foeMove, win: 'me'|'foe'|'clash', dmg, ev }. dmg: Grit taken this exchange.
  RPG.k24DuelRound = function (D, s, move) {
    if (s.over) return { foeMove: null, win: 'clash', dmg: 0, ev: [{ t: 'over', over: s.over }] };
    if (!DMG[move]) throw new Error('k24 duel: bad move ' + move);
    var Q = D.duels[s.id] || {}, T = RPG.k24Tune, t = step(D, s), tell = RPG.k24DuelTell(D, s), foe = t.move;
    var win = move === foe ? 'clash' : BEATS[move] === foe ? 'me' : 'foe', dmg = 0, ev = [];
    var key = tell.line || ('pose:' + tell.pose);
    ev.push({ t: 'tell', line: tell.line, pose: tell.pose, tic: t.tic, learned: t.tic ? !s.book.tic : !s.book[key] });
    // the Duel Book writes a line's true move once seen; a tic is written as the tic (its line keeps its true move)
    if (t.tic) s.book.tic = true; else s.book[key] = foe;
    s.seen[key] = (s.seen[key] || 0) + 1;
    if (win === 'clash') s.focus = Math.min(T.duelFocusMax, s.focus + 1);
    if (win === 'me') {
      dmg = DMG[move];
      if (s.flash) { dmg++; s.flash = false; ev.push({ t: 'flash' }); }
      s.grit.foe = Math.max(0, s.grit.foe - dmg); s.dealt.me += dmg;
      s.focus = Math.min(T.duelFocusMax, s.focus + 1);
    }
    if (win === 'foe') { dmg = DMG[foe]; s.grit.me = Math.max(0, s.grit.me - dmg); s.dealt.foe += dmg; }
    if (foe === 'lunge' && win !== 'foe') s.guards++;
    ev.push({ t: 'clash', mine: move, foe: foe, win: win, dmg: dmg, grit: { me: s.grit.me, foe: s.grit.foe } });
    s.round++; s.ex++; s.read = false;
    var mode = Q.win || 'grit';
    if (s.grit.foe <= 0 || (mode === 'guard' && s.guards >= (Q.guards || 4))) s.over = 'win';
    else if (s.grit.me <= 0) s.over = 'lose';
    else if (mode === 'points' && Q.rounds && s.round >= Q.rounds) s.over = s.dealt.me > s.dealt.foe ? 'win' : 'lose';
    if (s.over) {
      if (s.over === 'lose') s.losses++;
      ev.push({ t: 'over', over: s.over, hint: s.over === 'lose' && s.losses >= 2 ? (s.bluffs && Q.bluffHint) || Q.hint || '' : '' });
    }
    return { foeMove: foe, win: win, dmg: dmg, ev: ev };
  };

  // k24DuelSave(st, s): write the Duel Book and the loss count back into the save (call when the duel ends).
  RPG.k24DuelSave = function (st, s) {
    st.duelBook = st.duelBook || {}; st.duelBook[s.id] = RPG.copy(s.book);
    st.duelLosses = st.duelLosses || {}; st.duelLosses[s.id] = s.losses;
    if (s.over === 'win') { st.flags = st.flags || {}; st.flags['duel_' + s.id] = true; }
  };
  // k24DuelRetry(D, st, s) -> a fresh state at full Grit with the Book and losses kept (lost duel: no game over).
  RPG.k24DuelRetry = function (D, st, s) {
    RPG.k24DuelSave(st, s);
    return RPG.k24DuelStart(D, st, s.id, { bluffs: s.bluffs, hero: s.hero });
  };
  RPG.k24DuelLoses = LOSES;

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
