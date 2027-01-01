// Pip Knights24 world check (K4), node only (not a page file): every board reachable, no soft-locks on the main path,
// every seat's join stop reachable in its chapter, every dungeon room / chest / boss reachable (room graphs), every id real.
// RPG.k24WorldCheck(D) -> [problem strings] (empty = fine). tests/logic-k24-world*.test.js runs it.
'use strict';
const RPG = require('../index.js');

const CH = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8', 'ch9', 'void'];
// DESIGN 3.1 fallbacks until K3's seats table has every seat (D.seats[id].chapter / .main win when present).
const SEAT_CH = { hedda: 'ch1', ewan: 'ch2', tansy: 'ch2', rook: 'ch2', ottilie: 'ch3', wat: 'ch3', wyn: 'ch3', clem: 'ch3', marta: 'ch4',
  dunstan: 'ch4', bee: 'ch4', kit: 'ch4', mags: 'ch5', iolo: 'ch5', rosamund: 'ch5', ned: 'ch5', sorrel: 'ch6', nell: 'ch6', anselm: 'ch6',
  horne: 'ch6', wilda: 'ch6', tam: 'ch7', saffi: 'ch6', linnet: 'ch8', gloamwell: 'ch2' };
const MAIN = ['hedda', 'ewan', 'tansy', 'clem', 'saffi', 'linnet'];
const DAY = new Date(2027, 0, 1, 12, 0), NIGHT = new Date(2027, 0, 1, 22, 0);
const chNo = (c) => CH.indexOf(c);
const seatCh = (D, s) => (D.seats[s] && D.seats[s].chapter) || SEAT_CH[s];
const isMain = (D, s) => (D.seats[s] && D.seats[s].main != null) ? !!D.seats[s].main : MAIN.includes(s);
const list = (x) => x == null ? [] : Array.isArray(x) ? x : [x];
const fighter = (h) => RPG.k24Ids.fighters.includes(h);

// Flags a stop or its dungeon's boss sets when done.
function setsOf(D, S) {
  let out = list(S.sets);
  const G = S.dungeon && D.dungeons[S.dungeon];
  if (G) out = out.concat(list(RPG.k24DgBossRoom(D, S.dungeon).boss.sets));
  return out;
}
function freshState(flags, seats) {
  const st = { flags: {}, seats: {}, heroes: {}, party: ['aled'], bag: {} };
  flags.forEach((f) => { st.flags[f] = true; });
  seats.forEach((s) => { st.seats[s] = true; if (fighter(s)) st.party.push(s); });
  return st;
}
// Boards the party can get to from Low Ferry (and the Void, entered by story) with this state: { board: { stop: true } }
function worldReach(D, st, date) {
  const out = {}, q = ['b_lowferry'];
  Object.keys(D.boards).forEach((b) => { const B = D.boards[b]; if (B.enter && st.flags[B.enter]) q.push(b); });
  while (q.length) {
    const b = q.shift();
    if (out[b] || !D.boards[b]) continue;
    out[b] = RPG.k24BoardReach(D, st, b, date);
    Object.keys(out[b]).forEach((s) => {
      const V = RPG.k24StopView(D, st, b, s, date);
      if (!V) return;
      if (V.to && V.to.board && V.to.board !== 'return') q.push(V.to.board);
      (V.boards || []).forEach((x) => q.push(x));
    });
  }
  return out;
}
// Play the main path of chapter `ch` from the end of the one before: walk every reachable stop, take the flags the
// stops set and the story seats they hold, until nothing changes. Returns { st, reach }.
function playChapter(D, base, ch) {
  const st = freshState(Object.keys(base.flags), Object.keys(base.seats));
  for (let pass = 0; pass < 40; pass++) {
    const reach = worldReach(D, st, DAY);
    let moved = false;
    Object.keys(reach).forEach((b) => {
      const B = D.boards[b];
      if (chNo(B.chapter) > chNo(ch)) return;
      Object.keys(reach[b]).forEach((s) => {
        const V = RPG.k24StopView(D, st, b, s, DAY);
        if (!V) return;
        setsOf(D, V).forEach((f) => { if (!st.flags[f]) { st.flags[f] = true; moved = true; } });
        if (V.seat && !st.seats[V.seat] && seatCh(D, V.seat) && chNo(seatCh(D, V.seat)) <= chNo(ch) && (isMain(D, V.seat) || V.main)) {
          st.seats[V.seat] = true; if (fighter(V.seat)) st.party.push(V.seat); moved = true;
        }
      });
    });
    if (!moved) return { st, reach };
  }
  return { st, reach: worldReach(D, st, DAY) };
}

// Links walked from stop a to stop b on a board (Infinity if none).
function hops(D, st, board, a, b, date) {
  const d = {}, q = [a];
  d[a] = 0;
  while (q.length) {
    const x = q.shift();
    if (x === b) return d[x];
    RPG.k24Next(D, st, board, x, date).forEach((n) => { if (d[n] == null) { d[n] = d[x] + 1; q.push(n); } });
  }
  return Infinity;
}

function checkIds(D, bad) {
  const I = RPG.k24Ids, foes = I.foes.concat(I.bosses), who = I.heroes.concat(I.people);
  const things = I.items.concat(I.armor, I.accs, I.runes);
  Object.keys(D.groups).forEach((g) => {
    const G = D.groups[g];
    if (!G.foes || !G.foes.length) bad.push('group ' + g + ': no foes');
    (G.foes || []).forEach((f) => { if (!foes.includes(f.id)) bad.push('group ' + g + ': foe ' + f.id + ' not in ids'); if (!['front', 'back'].includes(f.row)) bad.push('group ' + g + ': row ' + f.row); });
    if (G.boss && !I.bosses.includes(G.boss)) bad.push('group ' + g + ': boss ' + G.boss + ' not in ids');
  });
  I.bosses.forEach((b) => { if (!Object.values(D.groups).some((G) => G.boss === b)) bad.push('boss ' + b + ' is in no group'); });
  const duels = [].concat(...Object.values(D.boards).map((B) => Object.values(B.stops).map((S) => S.duel))).concat(...Object.keys(D.dungeons).map((g) => [RPG.k24DgBossRoom(D, g).boss.duel]));
  I.duels.forEach((d) => { if (!duels.includes(d)) bad.push('duel ' + d + ' has no stop'); });
  const loot = (where, L) => {
    if (!L) return;
    list(L.items).forEach((i) => { if (!things.includes(i)) bad.push(where + ': loot ' + i + ' not in ids'); });
    list(L.runes).forEach((i) => { if (!I.runes.includes(i)) bad.push(where + ': rune ' + i + ' not in ids'); });
    Object.keys(L.mats || {}).forEach((m) => { if (!I.mats.includes(m)) bad.push(where + ': mat ' + m + ' not in ids'); });
  };
  Object.keys(D.boards).forEach((b) => {
    const B = D.boards[b];
    if (!['A', 'B', 'C'].includes(B.style)) bad.push(b + ': style');
    if (!CH.includes(B.chapter)) bad.push(b + ': chapter ' + B.chapter);
    if (!I.places.includes(B.place)) bad.push(b + ': place ' + B.place + ' not in ids');
    ['start', 'end', 'boss'].forEach((k) => { if (B[k] && !B.stops[B[k]]) bad.push(b + ': ' + k + ' stop ' + B[k] + ' missing'); });
    const zones = (B.zones || []).map((z) => z.id);
    (B.zones || []).forEach((z) => { list(z.groups).forEach((g) => { if (!D.groups[g]) bad.push(b + ': zone ' + z.id + ' group ' + g + ' missing'); }); list(z.drops).forEach((m) => { if (!I.mats.includes(m)) bad.push(b + ': zone drop ' + m); }); });
    Object.keys(B.stops).forEach((s) => {
      const S = B.stops[s], at = b + '.' + s;
      [S].concat((S.turns || []).map((t) => t[1]), S.clasp ? [S.clasp] : []).forEach((V) => {
        ['group', 'nightGroup'].forEach((k) => { if (V[k] && !D.groups[V[k]]) bad.push(at + ': ' + k + ' ' + V[k] + ' missing'); });
        if (V.seat && !I.seats.includes(V.seat) && !I.heroes.includes(V.seat)) bad.push(at + ': seat ' + V.seat);
        if (V.people && !who.includes(V.people)) bad.push(at + ': people ' + V.people);
      });
      if (S.zone && !zones.includes(S.zone)) bad.push(at + ': zone ' + S.zone + ' missing');
      if (S.dungeon && !D.dungeons[S.dungeon]) bad.push(at + ': dungeon ' + S.dungeon + ' missing');
      if (S.duel && !I.duels.includes(S.duel)) bad.push(at + ': duel ' + S.duel);
      if (S.battle && !I.armyBattles.includes(S.battle)) bad.push(at + ': battle ' + S.battle);
      if (S.to && S.to.board !== 'return') {
        const T = D.boards[S.to.board];
        if (!T) bad.push(at + ': to board ' + S.to.board + ' missing');
        else if (S.to.stop && !T.stops[S.to.stop]) bad.push(at + ': to stop ' + S.to.board + '.' + S.to.stop + ' missing');
      }
      list(S.boards).forEach((x) => { if (!D.boards[x]) bad.push(at + ': land board ' + x + ' missing'); });
      if (S.x == null || S.y == null || S.x < 0 || S.x > 100 || S.y < 0 || S.y > 100) bad.push(at + ': x/y outside 0-100');
      loot(at, S.loot); loot(at, S.gives);
    });
    B.edges.forEach((e) => {
      if (!B.stops[e[0]] || !B.stops[e[1]]) bad.push(b + ': edge ' + e[0] + '-' + e[1] + ' to a missing stop');
      const N = e[2] && e[2].need;
      if (N) {
        if (!N.hint || !N.who) bad.push(b + ': locked edge ' + e[0] + '-' + e[1] + ' must say who opens it (hint + who)');
        if (N.who && !who.includes(N.who)) bad.push(b + ': edge who ' + N.who);
        if (N.hero && !I.heroes.includes(N.hero)) bad.push(b + ': edge hero ' + N.hero);
        if (N.seat && !I.seats.includes(N.seat)) bad.push(b + ': edge seat ' + N.seat);
      }
    });
  });
  Object.keys(D.night).forEach((n) => { const N = D.night[n], S = D.boards[N.board] && D.boards[N.board].stops[N.stop]; if (!S) bad.push('night ' + n + ': stop missing'); else if (!S.night) bad.push('night ' + n + ': stop is not night: true'); });
  Object.keys(D.gone).forEach((g) => {
    const G = D.gone[g];
    if (!I.places.includes(G.place)) bad.push('gone ' + g + ': place ' + G.place);
    if (G.stop && !(D.boards[G.board] && D.boards[G.board].stops[G.stop])) bad.push('gone ' + g + ': stop missing');
    if (!G.stop && !Object.values(D.boards).some((B) => B.place === G.place || Object.values(B.stops).some((S) => S.place === G.place))) bad.push('gone ' + g + ': no stop at ' + G.place);
    if (G.toBoard && !(D.boards[G.toBoard] && D.boards[G.toBoard].stops[G.toStop])) bad.push('gone ' + g + ': moved-to stop missing');
  });
  Object.keys(D.back).forEach((k) => {
    const V = D.back[k], S = D.boards[V.board] && D.boards[V.board].stops[V.stop];
    if (!S) bad.push('back ' + k + ': stop missing'); else if (S.seat !== V.seat) bad.push('back ' + k + ': stop seat is ' + S.seat);
    if (!V.rumour || !V.line) bad.push('back ' + k + ': needs a rumour and a Seat Board line (4b.1)');
    // 4b.1: a back-visit stop is at most 3 stops from a fast-travel stop (town or camp) of its board, once it is open
    if (S) {
      const s2 = freshState(RPG.k24Ids.flags, []), date = V.night ? NIGHT : DAY, B = D.boards[V.board];
      const near = [].concat(B.travel || B.start).some((t) => hops(D, s2, V.board, t, V.stop, date) <= 3);
      if (!near) bad.push('back ' + k + ': ' + V.stop + ' is more than 3 stops from a fast-travel stop');
    }
  });
}

// A dungeon map (RPG-RULES 4, dg-rooms.js): rooms on a grid, doors between rooms side by side, every lock's key or
// lever in ANOTHER room (not either side of its door) and found before the lock opens, every room and the boss
// reachable (the scripted player's plan walks it to the end), secret rooms only behind a secret door, no two dungeons
// with the same layout.
function checkDungeons(D, bad) {
  const I = RPG.k24Ids, things = I.items.concat(I.armor, I.accs, I.runes), shapes = {};
  Object.keys(D.dungeons).forEach((id) => {
    const G = D.dungeons[id], M = G.map;
    if (!CH.includes(G.chapter)) bad.push(id + ': chapter');
    if (!I.bosses.includes(G.boss)) bad.push(id + ': boss ' + G.boss + ' not in ids');
    if (!RPG.k24DgLook[G.bg]) bad.push(id + ': no palette for bg ' + G.bg);
    if (!M || !M.rooms || !M.rooms[M.start]) { bad.push(id + ': no map or start room'); return; }
    const R = M.rooms, ids = Object.keys(R), cell = {};
    ids.forEach((r) => {
      const X = R[r], at = id + '.' + r;
      if (!['hall', 'side', 'dead', 'secret', 'camp', 'boss', 'mouth'].includes(X.kind)) bad.push(at + ': kind ' + X.kind);
      if (!Array.isArray(X.at) || X.at.length !== 2) { bad.push(at + ': at'); return; }
      if (cell[X.at.join()]) bad.push(at + ': same cell as ' + cell[X.at.join()]); cell[X.at.join()] = r;
      (X.foes || []).forEach((f) => { if (!D.groups[f.group]) bad.push(at + ': foe group ' + f.group + ' missing'); });
      Object.keys(X.chests || {}).forEach((c) => {
        const C = X.chests[c];
        list(C.items).forEach((i) => { if (!things.includes(i)) bad.push(at + ': chest ' + c + ' item ' + i + ' not in ids'); });
        Object.keys(C.mats || {}).forEach((m) => { if (!I.mats.includes(m)) bad.push(at + ': chest ' + c + ' mat ' + m + ' not in ids'); });
      });
      if (X.key && !M.keys[X.key]) bad.push(at + ': key ' + X.key + ' has no name');
      if (X.lever && !M.levers[X.lever]) bad.push(at + ': lever ' + X.lever + ' missing');
      if (X.boss) {
        list(X.boss.forms || X.boss.group).forEach((g) => { if (!D.groups[g]) bad.push(at + ': boss group ' + g + ' missing'); });
        if (D.groups[X.boss.group] && D.groups[X.boss.group].boss !== G.boss) bad.push(at + ': boss group is not ' + G.boss);
      }
    });
    if (ids.filter((r) => R[r].boss).length !== 1) bad.push(id + ': not one boss room');
    if (R[M.start].kind !== 'mouth') bad.push(id + ': start is not the mouth');
    const keyRoom = {}, leverRoom = {};
    ids.forEach((r) => { if (R[r].key) keyRoom[R[r].key] = r; if (R[r].lever) leverRoom[R[r].lever] = r; });
    M.doors.forEach((d) => {
      const o = d[2] || {}, at = id + ' door ' + d[0] + '-' + d[1];
      if (!R[d[0]] || !R[d[1]]) { bad.push(at + ': room missing'); return; }
      if (Math.abs(R[d[0]].at[0] - R[d[1]].at[0]) + Math.abs(R[d[0]].at[1] - R[d[1]].at[1]) !== 1) bad.push(at + ': rooms not side by side');
      const by = o.lock ? keyRoom[o.lock] : (o.lever || o.secret) ? leverRoom[o.lever || o.secret] : null;
      if ((o.lock || o.lever || o.secret) && !by) bad.push(at + ': nothing opens it');
      if (by && (by === d[0] || by === d[1])) bad.push(at + ': opened from a room beside its own lock (' + by + ')');
    });
    ids.forEach((r) => {
      const sec = M.doors.filter((d) => d[0] === r || d[1] === r);
      if (R[r].kind === 'secret' && !sec.every((d) => d[2] && d[2].secret)) bad.push(id + '.' + r + ': a secret room with a plain door');
    });
    // play it through: the scripted plan must see every room that holds something, win every fight and the boss,
    // and take every key / lever before the door it opens is used
    const st = { flags: {}, bag: {}, gold: 0, dg: {} };
    let stuck = null;
    for (let n = 0; n < 400; n++) {
      const S = RPG.k24DgState(st, id, D), p = RPG.k24DgPlan(D, st, id);
      if (!p) { stuck = 'stuck in ' + S.at; break; }
      if (p.done) break;
      if (p.fight) RPG.k24DgWin(D, st, id, p.fight);
      else if (p.take) { const t = RPG.k24DgTake(D, st, id, p.take); if (!t.ok) { stuck = 'take ' + p.take + ': ' + t.why; break; } }
      else if (p.boss) RPG.k24DgBossWin(D, st, id);
      else if (p.move) { const m = RPG.k24DgMove(D, st, id, p.move); if (!m.ok) { stuck = 'move ' + p.move + ': ' + m.why; break; } }
    }
    const S = st.dg[id];
    if (stuck) bad.push(id + ': ' + stuck);
    else {
      if (!S.boss) bad.push(id + ': boss not reached');
      RPG.k24DgFoes(D, id).forEach((f) => { if (!S.won[f.key]) bad.push(id + ': foe ' + f.key + ' not reached'); });
      RPG.k24DgChests(D, id).forEach((c) => { if (!S.chest[c.key]) bad.push(id + ': chest ' + c.key + ' not reached'); });
      ids.forEach((r) => { if (!S.seen[r] && (R[r].key || R[r].lever || Object.keys(R[r].chests || {}).length || (R[r].foes || []).length)) bad.push(id + '.' + r + ': not reached'); });
      ids.forEach((r) => { if (!S.seen[r] && !M.doors.some((d) => (d[0] === r || d[1] === r))) bad.push(id + '.' + r + ': no door'); });
    }
    // the layout: cells (moved to 0, 0) and doors; no other dungeon may have the same one
    const c0 = Math.min(...ids.map((r) => R[r].at[0])), r0 = Math.min(...ids.map((r) => R[r].at[1]));
    const pos = (r) => (R[r].at[0] - c0) + ',' + (R[r].at[1] - r0);
    const shape = ids.map(pos).sort().join(' ') + ' | ' + M.doors.map((d) => [pos(d[0]), pos(d[1])].sort().join('-')).sort().join(' ');
    if (shapes[shape]) bad.push(id + ': same layout as ' + shapes[shape]); shapes[shape] = id;
    if (!Object.values(D.boards).some((B) => Object.values(B.stops).some((S2) => S2.dungeon === id))) bad.push(id + ': no board stop leads in');
  });
}

RPG.k24WorldCheck = function (D) {
  const bad = [], I = RPG.k24Ids;
  checkIds(D, bad);
  checkDungeons(D, bad);
  // every board reachable once everything is done (all flags, seats, heroes, the Mapmaker's rune), day or night
  const all = freshState(I.flags.concat(...Object.values(D.boards).map((B) => [].concat(...Object.values(B.stops).map((S) => setsOf(D, S))))), I.seats.concat(['gloamwell']));
  const R1 = worldReach(D, all, DAY), R2 = worldReach(D, all, NIGHT);
  Object.keys(D.boards).forEach((b) => { if (!R1[b] && !R2[b]) bad.push(b + ': no way to reach this board'); });
  // no soft-locks: each chapter's main path, played from the end of the one before with story seats only, by day
  let base = freshState([], []);
  CH.forEach((ch) => {
    if (ch === 'void') base = freshState(Object.keys(base.flags).concat(['v_enter']), Object.keys(base.seats));
    const P = playChapter(D, base, ch);
    Object.keys(D.boards).filter((b) => D.boards[b].chapter === ch).forEach((b) => {
      const B = D.boards[b], got = P.reach[b];
      if (!got) { if (!B.optional) bad.push(ch + ': main path cannot reach ' + b); return; }
      ['end', 'boss'].forEach((k) => { if (B[k] && !got[B[k]]) bad.push(ch + ': ' + b + ' ' + k + ' stop ' + B[k] + ' not reachable on the main path'); });
      Object.keys(B.stops).forEach((s) => { if (B.stops[s].main && !got[s]) bad.push(ch + ': ' + b + '.' + s + ' (main) not reachable'); });
    });
    const done = ch === 'void' ? 'v_done' : 'c' + ch.slice(2) + '_done';
    if (!P.st.flags[done]) bad.push(ch + ': the main path never sets ' + done);
    // every seat of this chapter: a join stop reachable now, by day or by night
    Object.keys(SEAT_CH).concat(I.seats).filter((s, i, a) => a.indexOf(s) === i && seatCh(D, s) === ch).forEach((s) => {
      const stops = RPG.k24SeatStops(D, s);
      if (!stops.length) { bad.push('seat ' + s + ': no join stop on any board'); return; }
      const ok = [DAY, NIGHT].some((date) => {
        const R = worldReach(D, P.st, date);
        return stops.some((p) => R[p.board] && R[p.board][p.stop] && (RPG.k24StopView(D, P.st, p.board, p.stop, date) || {}).seat === s);
      });
      if (!ok) bad.push('seat ' + s + ' (' + ch + '): no join stop reachable by the end of ' + ch);
    });
    base = P.st;
  });
  return bad;
};
RPG.k24WorldCheckParts = { worldReach, playChapter, freshState, DAY, NIGHT };
module.exports = RPG;
