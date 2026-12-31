// Pip Knights24 world check (K4), node only (not a page file): every board reachable, no soft-locks on the main path,
// every seat's join stop reachable in its chapter, every dungeon room / chest / boss reachable, every id real.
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
  if (G) G.rooms.forEach((R) => { if (R.boss) out = out.concat(list(R.boss.sets)); });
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
  const duels = [].concat(...Object.values(D.boards).map((B) => Object.values(B.stops).map((S) => S.duel))).concat(...Object.values(D.dungeons).map((G) => G.rooms.map((R) => R.boss && R.boss.duel)));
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

// Flood a room from its entries: floor, doors, the exit and cracked walls; gates once every switch is in reach.
function flood(R, entries) {
  const tile = (x, y) => (R.tiles[y] || '').charAt(x) || '#';
  const things = [];
  Object.keys(R.chests || {}).forEach((k) => things.push(['chest ' + k, R.chests[k].at]));
  if (R.sw) list(R.sw).forEach((s, i) => things.push(['switch ' + i, s.at]));
  if (R.camp) things.push(['camp', R.camp]);
  if (R.pad) things.push(['pad', R.pad]);
  if (R.boss) things.push(['boss', R.boss.at]);
  const solid = {};
  things.forEach((t) => { solid[t[1].join()] = t[0]; });
  let gate = false, seen = {};
  for (let round = 0; round < 2; round++) {
    seen = {};
    const fq = entries.slice();
    entries.forEach((p) => { seen[p.join()] = true; });
    while (fq.length) {
      const [x, y] = fq.shift();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny, c = tile(nx, ny);
        if (seen[k] || solid[k]) return;
        if (c === '.' || c === 'D' || c === 'E' || c === 'X' || (c === 'G' && gate)) { seen[k] = true; fq.push([nx, ny]); }
      });
    }
    const near = (p) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen[(p[0] + dx) + ',' + (p[1] + dy)]);
    if (!gate && R.sw && list(R.sw).every((s) => near(s.at))) gate = true; else break;
  }
  return { seen, tile, things };
}

// A dungeon room: can the party reach every door, the exit, every chest and the boss, from where it comes in?
function checkDungeons(D, bad) {
  const I = RPG.k24Ids;
  Object.keys(D.dungeons).forEach((id) => {
    const G = D.dungeons[id];
    if (!CH.includes(G.chapter)) bad.push(id + ': chapter');
    if (!I.bosses.includes(G.boss)) bad.push(id + ': boss ' + G.boss + ' not in ids');
    // rooms are entered only through doors the party can reach: grow each room's entries until nothing changes
    const entries = G.rooms.map(() => []), seenBy = [];
    entries[0].push(G.rooms[0].start);
    const key = (p) => p[0] + ',' + p[1];
    for (let pass = 0, moved = true; moved && pass < 50; pass++) {
      moved = false;
      G.rooms.forEach((R, n) => {
        if (!entries[n].length) return;
        seenBy[n] = flood(R, entries[n]);
        (R.doors || []).forEach((d) => {
          if (seenBy[n].seen[key(d.at)] && entries[d.to] && !entries[d.to].some((p) => key(p) === key(d.toAt))) { entries[d.to].push(d.toAt); moved = true; }
        });
      });
    }
    const got = {};
    let bossSeen = false;
    G.rooms.forEach((R, n) => {
      if (!entries[n].length) return;
      got[n] = true;
      const at = id + ' room ' + n, F = seenBy[n], seen = F.seen, tile = F.tile;
      const near = (p) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen[(p[0] + dx) + ',' + (p[1] + dy)]);
      if (R.tiles.some((r) => r.length !== R.tiles[0].length)) bad.push(at + ': tiles not square');
      F.things.forEach((t) => { if (tile(t[1][0], t[1][1]) !== '.') bad.push(at + ': ' + t[0] + ' not on a floor tile'); });
      (R.doors || []).forEach((d) => { if (tile(d.at[0], d.at[1]) !== 'D') bad.push(at + ': door not on D'); if (!G.rooms[d.to]) bad.push(at + ': door to missing room'); });
      if (R.exit && tile(R.exit[0], R.exit[1]) !== 'E') bad.push(at + ': exit not on E');
      entries[n].forEach((p) => { if (tile(p[0], p[1]) !== '.' && tile(p[0], p[1]) !== 'D') bad.push(at + ': entry ' + p + ' not floor'); });
      F.things.forEach((t) => { if (!near(t[1])) bad.push(at + ': ' + t[0] + ' cannot be reached'); });
      (R.doors || []).forEach((d) => { if (!seen[key(d.at)]) bad.push(at + ': door ' + d.at + ' cannot be reached'); });
      if (R.exit && !seen[key(R.exit)]) bad.push(at + ': exit cannot be reached');
      (R.foes || []).forEach((f) => {
        if (!D.groups[f.group]) bad.push(at + ': foe group ' + f.group + ' missing');
        if (f.route.some((p) => tile(p[0], p[1]) !== '.')) bad.push(at + ': foe ' + f.id + ' walks off the floor');
      });
      if (R.boss) {
        bossSeen = true;
        list(R.boss.forms || R.boss.group).forEach((g) => { if (!D.groups[g]) bad.push(at + ': boss group ' + g + ' missing'); });
        if (D.groups[R.boss.group] && D.groups[R.boss.group].boss !== G.boss) bad.push(at + ': boss group is not ' + G.boss);
      }
    });
    G.rooms.forEach((R, n) => { if (!got[n]) bad.push(id + ' room ' + n + ': no door leads here'); });
    if (!bossSeen) bad.push(id + ': no boss room');
    if (!Object.values(D.boards).some((B) => Object.values(B.stops).some((S) => S.dungeon === id))) bad.push(id + ': no board stop leads in');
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
