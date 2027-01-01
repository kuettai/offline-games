// RPG engine part 12b: town moves. An npc in a town room may carry `moves: { read, challenge, charm, show }`, each
// { rank, text, gives, group (challenge), cheer (charm), leave (show) }; gives: { items, gold, flags, shop }.
// rules.moves names the hero who owns each move ({ read: 'soren', ... }). A hero's rank for a move comes from
// heroes.X.moves[move] ([[lv, rank], ...], the highest row at or under the hero's level) plus st.rank[move] (a
// scene's gives.rank). A move works when that rank >= the npc's. Nothing is random.
// Each move pays once, kept by the person (npc.who, else the npc key), so the same person in two towns pays once.
// A fail says "Come back stronger (rank N)" and costs nothing; a failed Show makes the person wary until the next
// inn rest. A Show with `leave` sends the person away from their post until the next inn rest. A Charm with `cheer`
// brings a cheer helper (engine/cheer.js). A Challenge is a duel: the owner alone vs `group` (no Run); a loss goes
// back to the talk at full HP. A move whose owner is not in the party is locked ("Lila's move").
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.MOVES = ['read', 'challenge', 'charm', 'show'];
  RPG.moveOwner = function (D, mv) { return (D.rules && D.rules.moves && D.rules.moves[mv]) || null; };
  // A hero's rank for a move now (0 when the hero has no such move).
  RPG.moveRank = function (D, st, h, mv) {
    var T = D.heroes[h] && D.heroes[h].moves && D.heroes[h].moves[mv], H = st.heroes[h], r = 0;
    if (!T || !H) return 0;
    T.forEach(function (row) { if (row[0] <= H.lv) r = Math.max(r, row[1]); });
    return r + ((st.rank && st.rank[mv]) || 0);
  };
  // A scene's gives.rank: { read: 1 } adds a saved +1 (story.js calls this).
  RPG.rankGive = function (st, g) { st.rank = st.rank || {}; RPG.keys(g).forEach(function (k) { st.rank[k] = (st.rank[k] || 0) + g[k]; }); };
  function key(npcKey, npc, mv) { return (npc.who || npcKey) + ':' + mv; }
  RPG.movePaid = function (st, npcKey, npc, mv) { return !!(st.moves && st.moves[key(npcKey, npc, mv)]); };
  // Is the person away from their post (a Show with leave) until the next inn rest?
  RPG.npcGone = function (st, npcKey, npc) { return !!(st.gone && st.gone[npc.who || npcKey]); };
  // The move badges on a person: [{ move, rank, owner, state, words }]. state: 'done' (paid), 'locked' (owner away),
  // 'wary' (a failed Show; until an inn rest), 'low' (rank too low), 'ok'.
  RPG.npcMoves = function (D, st, npcKey, npc) {
    var M = npc.moves || {};
    return RPG.MOVES.filter(function (mv) { return M[mv]; }).map(function (mv) {
      var own = RPG.moveOwner(D, mv), m = M[mv], s;
      if (RPG.movePaid(st, npcKey, npc, mv)) s = 'done';
      else if (!own || st.party.indexOf(own) < 0) s = 'locked';
      else if (st.wary && st.wary[npc.who || npcKey]) s = 'wary';
      else s = RPG.moveRank(D, st, own, mv) >= m.rank ? 'ok' : 'low';
      return { move: mv, rank: m.rank, owner: own, state: s, words: s === 'locked' ? RPG.personName(D, own) + "'s move" : s === 'low' ? 'Come back stronger (rank ' + m.rank + ')' : '' };
    });
  };
  function pay(D, st, npcKey, npc, mv) {
    var m = npc.moves[mv], g = m.gives || {};
    st.moves = st.moves || {};
    st.moves[key(npcKey, npc, mv)] = true;
    (g.flags || []).forEach(function (f) { st.flags[f] = true; });
    (g.items || []).forEach(function (it) { RPG.gain(D, st, it); });
    st.gold += g.gold || 0;
    if (g.shop) st.flags['shop:' + g.shop] = true;   // a hidden shop opens
    if (mv === 'show' && m.leave) { st.gone = st.gone || {}; st.gone[npc.who || npcKey] = true; }
    var cheer = null;
    if (mv === 'charm' && m.cheer) cheer = RPG.cheerJoin(D, st, m.cheer) ? m.cheer : false;
    return { ok: true, move: mv, text: m.text || '', gives: g, cheer: cheer };
  }
  // Try a move. Returns { ok, move, text, gives, cheer } or { ok: false, move, why, text } or, for a Challenge
  // the owner can take, { ok: true, duel: groupId } (the ui starts RPG.duelStart, then RPG.duelEnd).
  RPG.tryMove = function (D, st, npcKey, npc, mv) {
    var b = RPG.npcMoves(D, st, npcKey, npc).filter(function (x) { return x.move === mv; })[0];
    if (!b) return { ok: false, move: mv, why: 'none', text: '' };
    if (b.state === 'done') return { ok: false, move: mv, why: 'done', text: '' };
    if (b.state === 'locked') return { ok: false, move: mv, why: 'locked', text: b.words };
    if (b.state === 'wary') return { ok: false, move: mv, why: 'wary', text: 'They look wary. Come back after a rest.' };
    if (b.state === 'low') {
      if (mv === 'show') { st.wary = st.wary || {}; st.wary[npc.who || npcKey] = true; }
      return { ok: false, move: mv, why: 'low', text: b.words };
    }
    if (mv === 'challenge') return { ok: true, move: mv, duel: npc.moves.challenge.group };
    return pay(D, st, npcKey, npc, mv);
  };
  // A Challenge duel: the owner alone (the others wait), no Run. Returns the fight.
  RPG.duelStart = function (D, st, npcKey, npc) {
    var own = RPG.moveOwner(D, 'challenge');
    var H = st.heroes[own];
    st.duel = { party: st.party.slice(), npc: npcKey, who: npc.who || null, was: { hp: H.hp, en: H.en, down: H.down, uses: RPG.copy(H.uses) } };
    st.party = [own];
    return RPG.startFight(D, st, npc.moves.challenge.group, { noRun: true });
  };
  // The duel is over: the party comes back; a win pays the move once; a loss: the duelist is back as before the duel
  // (HP, EN, uses), no game over and no free heal (RPG-RULES 6, fix round 1). An old save's duel with no `was`: 1 HP.
  RPG.duelEnd = function (D, st, npcKey, npc, won) {
    var was = st.duel && st.duel.was, own = st.party[0];
    if (st.duel) { st.party = st.duel.party; st.duel = null; }
    st.fight = null;
    if (!won) {
      var H = st.heroes[own];
      if (H && was) { H.hp = was.hp; H.en = was.en; H.down = was.down; H.uses = was.uses; }
      else if (H) { H.down = false; H.hp = Math.max(1, H.hp); }
      return { ok: false, move: 'challenge', why: 'lost', text: 'Not this time. Rest up and try again.' };
    }
    return pay(D, st, npcKey, npc, 'challenge');
  };
  // Check the moves in every town: owners, ranks, a challenge's duel group, a charm's cheer hero, gives refs.
  RPG.checkMoves = function (D) {
    var bad = [];
    RPG.keys(D.towns).forEach(function (t) {
      (D.towns[t].rooms || []).forEach(function (R, ri) {
        RPG.keys(R.npcs).forEach(function (n) {
          var M = R.npcs[n].moves, w = 'towns.' + t + '.rooms.' + ri + '.npcs.' + n + '.moves';
          RPG.keys(M).forEach(function (mv) {
            var m = M[mv], g = m.gives || {};
            if (RPG.MOVES.indexOf(mv) < 0) { bad.push(w + ": unknown move '" + mv + "'"); return; }
            if (!RPG.moveOwner(D, mv) || !D.heroes[RPG.moveOwner(D, mv)]) bad.push(w + '.' + mv + ': no owner in rules.moves');
            if (!(m.rank >= 1)) bad.push(w + '.' + mv + ': no rank');
            if (mv === 'challenge' && !(D.groups[m.group] && D.groups[m.group].duel)) bad.push(w + ".challenge: group '" + m.group + "' is not a duel group");
            if (m.cheer && !RPG.isCheer(D, m.cheer)) bad.push(w + '.' + mv + ": cheer '" + m.cheer + "' is not a guest cheer with an act");
            (g.items || []).forEach(function (it) { if (!D.items[it] && !D.gear[it]) bad.push(w + '.' + mv + ".gives: no item '" + it + "'"); });
            if (g.shop && !(D.shops && D.shops[g.shop])) bad.push(w + '.' + mv + ".gives: no shop '" + g.shop + "'");
          });
        });
      });
    });
    return bad;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
