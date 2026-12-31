// Pip Knights24 story (games/rpg/k24/story/) tests (OWNER: K3): data shapes, every reference resolves, recruit rules,
// hints, Clem's bell, Last Call, endings, bonds, kin, banter, scene ends, a whole main-path walk.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
const I = RPG.k24Ids;
const DIR = path.join(__dirname, '../games/rpg/k24/story');
const st0 = (o) => Object.assign({ flags: {}, seats: {}, bag: {}, gold: 0, party: ['aled'], jobs: {}, seen: {} }, o || {});
const flagsOf = (...f) => Object.fromEntries(f.map((x) => [x, true]));
const CH_ENDS = ['c1_done', 'c2_done', 'c3_done', 'c4_done', 'c5_done', 'v_enter', 'v_done', 'c6_done', 'c7_done', 'c8_done'];

test('seats: 24, numbered 1-24, contract shape, rooms and boards known', () => {
  assert.deepStrictEqual(Object.keys(D.seats).sort(), I.seats.slice().sort());
  assert.deepStrictEqual(I.seats.map((s) => D.seats[s].no), I.seats.map((s, i) => i + 1));
  const KEYS = ['flag', 'flags', 'seats', 'item', 'gold', 'duel', 'job', 'hero', 'night'];
  for (const id of I.seats) {
    const S = D.seats[id];
    assert.strictEqual(S.hint.length, 3, id);
    assert.ok(S.hint.every((h) => typeof h === 'string' && h.length), id);
    assert.ok(I.chapters.includes(S.chapter), id);
    assert.ok(I.rooms.includes(S.room), id + ' room');
    assert.ok(I.boards.includes(S.at.board), id + ' board');
    assert.ok(Object.keys(S.join).length && Object.keys(S.join).every((k) => KEYS.includes(k)), id + ' join');
    assert.ok(S.late === null || S.late === undefined || (I.boards.includes(S.late.board) && S.late.hint.length === 3), id + ' late');
    assert.ok(S.lastcall && S.lastcall.line, id + ' lastcall');
    assert.ok(D.recruit[id] && D.scenes[D.recruit[id].scene], id + ' recruit scene');
    assert.ok(D.epilogue[id], id + ' epilogue');
  }
  assert.strictEqual(new Set(I.seats.map((s) => D.seats[s].room)).size, 24, 'one room per seat');
  assert.ok(I.seats.filter((s) => D.seats[s].preview).length >= 12, 'about 12+ seats in the preview path');
  assert.ok(D.guests.gloamwell.join.night, 'Gloamwell is night only');
  assert.ok(!I.seats.includes('gloamwell'), 'Gloamwell is a guest, not a seat');
});

test('every scene, duel, boss, battle, board, split and speaker reference resolves', () => {
  const bad = [];
  const chk = (w, id) => { if (id && !D.scenes[id]) bad.push(w + ' -> ' + id); };
  for (const [k, s] of Object.entries(D.scenes)) {
    assert.ok(Array.isArray(s.lines) && s.lines.length, k);
    assert.ok(Array.isArray(s.steps) && s.steps.length >= s.lines.length, k + ' steps');
    const t = (s.gives || {}).then || {};
    chk(k, t.scene); (t.choice || []).forEach((c) => chk(k, c[1])); if (s.alt) chk(k + ' alt', s.alt.scene);
    if (t.duel && !D.duels[t.duel]) bad.push(k + ' duel ' + t.duel);
    if (t.boss && !I.bosses.includes(t.boss)) bad.push(k + ' boss ' + t.boss);
    if (t.battle && !I.armyBattles.includes(t.battle)) bad.push(k + ' battle ' + t.battle);
    if (t.board && !I.boards.includes(t.board)) bad.push(k + ' board ' + t.board);
    if (t.split && !D.splits[t.split]) bad.push(k + ' split ' + t.split);
    for (const l of s.lines) if (l.who !== 'say' && !I.heroes.includes(l.who) && !D.people[l.who]) bad.push(k + ' who ' + l.who);
    for (const x of (s.gives || {}).seats || []) if (!D.seats[x] && !D.guests[x]) bad.push(k + ' seat ' + x);
  }
  for (const [k, c] of Object.entries(D.chapters)) { c.scenes.forEach((s) => chk('chapter ' + k, s)); chk('chapter start ' + k, c.start); }
  for (const t of ['recruit', 'duelScenes', 'bossScenes', 'armyBeats']) for (const [k, v] of Object.entries(D[t]))
    for (const [f, x] of Object.entries(v)) if (typeof x === 'string' && f !== 'job') chk(t + '.' + k + '.' + f, x);
  for (const k of Object.keys(D.bossScenes)) assert.ok(I.bosses.includes(k), k);
  for (const k of Object.keys(D.armyBeats)) assert.ok(I.armyBattles.includes(k), k);
  for (const t of Object.values(D.talk)) assert.ok(I.boards.includes(t.board), t.board);
  assert.deepStrictEqual(bad, []);
});

test('chapters: ch1-ch9 and the Void, contract shape', () => {
  assert.deepStrictEqual(Object.keys(D.chapters).sort(), I.chapters.slice().sort());
  for (const [k, c] of Object.entries(D.chapters)) {
    assert.ok(c.title && c.lv.length === 2 && c.lv[0] < c.lv[1], k);
    assert.ok(c.boards.length && c.boards.every((b) => I.boards.includes(b)), k + ' boards');
    assert.ok(I.flags.includes(c.end), k + ' end flag is shared');
    assert.ok(c.bosses.every((b) => I.bosses.includes(b)), k);
  }
  assert.strictEqual(D.chapters.void.open, 'v_enter');
  assert.strictEqual(D.chapters.ch6.open, 'v_done');
});

test('bonds: the 12 Unites, from cast pairs; pairs: 58 with banter', () => {
  assert.deepStrictEqual(Object.keys(D.bonds).sort(), I.unites.slice().sort());
  for (const [k, b] of Object.entries(D.bonds)) {
    assert.ok(b.heroes.every((h) => I.heroes.includes(h)), k);
    assert.ok(I.rooms.includes(b.room) && D.scenes[b.scene] && D.pairs[b.pair], k);
    assert.deepStrictEqual(D.scenes[b.scene].gives.flags, ['bond_' + k]);
  }
  assert.strictEqual(Object.keys(D.pairs).length, 58);
  assert.strictEqual(Object.keys(D.types).length, 9);
  const banter = Object.values(D.pairs).reduce((n, p) => n + p.banter.length, 0);
  assert.strictEqual(banter, 118, 'all 118 cast banter lines');
  for (const p of Object.values(D.pairs)) { assert.ok(p.banter.length >= 2); if (p.room) assert.ok(D.scenes[p.scene], p.label); }
  const unitesFed = new Set(Object.values(D.pairs).flatMap((p) => p.unites || []));
  assert.strictEqual(unitesFed.size, 12, 'every Unite is fed by a cast pair');
  assert.strictEqual(new Set(Object.values(D.pairs).map((p) => p.power).filter(Boolean)).size, 7, 'all 7 army powers');
});

test('duels: 11, fixed tells, scripts and bluffs (DESIGN 6)', () => {
  assert.strictEqual(Object.keys(D.duels).length, 11);
  for (const [k, q] of Object.entries(D.duels)) {
    assert.ok(q.script.length && q.script.every((m) => ['cut', 'guard', 'lunge'].includes(m)), k);
    for (const m of ['cut', 'guard', 'lunge']) assert.ok(q.tells[m] || (q.poses && q.poses[m]), k + ' tell ' + m);
    assert.ok(['grit', 'points', 'guard'].includes(q.win), k);
    if (q.bluff) assert.ok(q.bluff.tic && q.bluff.at.every((n) => n >= q.bluff.from), k);
    assert.ok(D.duelScenes[k], k + ' scenes');
    assert.ok(q.hint && q.hint.text, k + ' hint');
  }
  assert.strictEqual(D.duels.du_brask.tells.guard, 'Steady, steady...');
  const R = D.duels.du_rook;   // DESIGN 6.3 worked example tells
  assert.deepStrictEqual([R.tells.lunge, R.tells.cut, R.tells.guard], ['Too slow, ferry boy.', 'Watch my hands.', 'Come on, then.']);
  assert.strictEqual(R.bluff, null, 'no bluffs in ch2');
  assert.ok(R.late.bluff, 'the ch5 rematch bluffs');
  assert.strictEqual(D.duels.du_linnet1.win, 'points');
  assert.strictEqual(D.duels.du_linnet3.guards, 4);
  assert.ok(!D.duels.du_odrec.tells.cut && D.duels.du_odrec.poses.lunge, 'Odrec: poses only');
});

test('k24CanJoin: flags, closed chapters, items, jobs, gold, seats, night, seated', () => {
  assert.deepStrictEqual(RPG.k24CanJoin(D, st0(), 'hedda').ok, false);
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: flagsOf('c1_seed') }), 'hedda').ok, true);
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: flagsOf('c1_seed'), seats: { hedda: true } }), 'hedda').why, 'seated');
  assert.strictEqual(RPG.k24CanJoin(D, st0(), 'rook').why, 'closed');
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: flagsOf('c1_done') }), 'rook').why, 'duel');
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: flagsOf('c1_done', 'du_rook') }), 'rook').ok, true);
  const c2 = flagsOf('c1_done', 'c2_done');
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: flagsOf('c2_done', 'c3_bell') }), 'clem').why, 'item');
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: c2, bag: { bellTongue: 1 } }), 'clem').ok, true);
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: flagsOf('c1_done') }), 'tansy').why, 'job');
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: flagsOf('c1_done'), jobs: { j_tansyfish: 'done' } }), 'tansy').ok, true);
  const c5 = flagsOf(...CH_ENDS.slice(0, 5));
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: c5, gold: 100 }), 'iolo').why, 'gold');
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: c5, gold: 300 }), 'iolo').ok, true);
  const eleven = Object.fromEntries(I.seats.slice(0, 11).map((s) => [s, true]));
  const c5d = Object.assign({ c5_docks: true }, c5);
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: c5d, seats: eleven }), 'rosamund').why, 'seats');
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: c5d, seats: Object.assign({ mags: true }, eleven) }), 'rosamund').ok, true);
  const c6 = Object.assign(flagsOf(...CH_ENDS.slice(0, 7)), { c6_mines: true });
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: c6 }), 'sorrel', { night: false }).why, 'night');
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: c6 }), 'sorrel', { night: true }).ok, true);
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: c2 }), 'gloamwell', { night: true }).ok, true);
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: c2 }), 'gloamwell', { night: false }).why, 'night');
  assert.strictEqual(RPG.k24CanJoin(D, st0(), 'nobody').why, 'unknown');
});

test('late paths and fallen towns: missed recruits wait somewhere later (3.2, 15.9)', () => {
  const missed = flagsOf('c1_done', 'c2_done');
  assert.strictEqual(RPG.k24SeatWhere(D, st0({ flags: missed }), 'rook').state, 'later');
  assert.match(RPG.k24SeatHint(D, st0({ flags: missed }), 'rook', 0), /Not yet/);
  const ch5 = flagsOf('c1_done', 'c2_done', 'c3_done', 'c4_done');
  const W = RPG.k24SeatWhere(D, st0({ flags: ch5 }), 'rook');
  assert.deepStrictEqual([W.state, W.board, W.stop], ['late', 'b_tallowmarket', 'alley']);
  assert.match(RPG.k24SeatHint(D, st0({ flags: ch5 }), 'rook', 1), /Tallowmarket/);
  const cart = Object.assign({ c4_cart: true, c5_beewolves: true }, ch5);
  assert.strictEqual(RPG.k24CanJoin(D, st0({ flags: cart }), 'bee').ok, true);
  const strike = Object.assign(flagsOf(...CH_ENDS.slice(0, 7)), { c6_strike: true, du_horne: true });
  assert.strictEqual(RPG.k24SeatWhere(D, st0({ flags: strike }), 'horne').state, 'later');
  const fell = Object.assign(flagsOf(...CH_ENDS.slice(0, 8)), { c7_siege: true });
  const Wy = RPG.k24SeatWhere(D, st0({ flags: fell }), 'wyn');
  assert.deepStrictEqual([Wy.state, Wy.board, Wy.stop], ['moved', 'b_coppersteps', 'inn']);
  assert.ok(Wy.rumour && Wy.rumour.text, 'a rumour points at the new town');
  assert.strictEqual(RPG.k24SeatWhere(D, st0({ flags: fell }), 'tam').state, 'open');
  assert.strictEqual(RPG.k24SeatWhere(D, st0({ flags: fell }), 'iolo').state, 'open');
});

test('k24SeatHint layers, k24SeatBell, Seat Board count', () => {
  const st = st0({ flags: flagsOf('c1_done', 'c2_done') });
  assert.strictEqual(RPG.k24SeatHint(D, st, 'ottilie', 0), D.seats.ottilie.hint[0]);
  assert.strictEqual(RPG.k24SeatHint(D, st, 'ottilie', 2), D.seats.ottilie.hint[2]);
  assert.strictEqual(RPG.k24SeatHint(D, st0(), 'linnet', 0), D.seats.linnet.wait);
  assert.strictEqual(RPG.k24SeatHint(D, st0({ seats: { hedda: true } }), 'hedda', 0), D.seats.hedda.joined);
  const bell = RPG.k24SeatBell(D, st);
  assert.ok(bell.n >= 4 && bell.boards.some((b) => b.board === 'b_coppersteps'));
  assert.strictEqual(bell.n, bell.boards.reduce((s, b) => s + b.n, 0));
  assert.strictEqual(RPG.k24SeatCount({ seats: { a: true, b: false, c: true } }), 2);
});

test('Last Call and endings: the Full Table is always in reach (3.2, 8)', () => {
  const st = st0({ flags: Object.assign(flagsOf(...CH_ENDS), { c9_lastcall: true }), seats: { hedda: true, ewan: true } });
  const L = RPG.k24LastCall(D, st, { night: false });
  assert.strictEqual(L.length, 22);
  const W = RPG.k24SeatWhere(D, st, 'wyn');
  assert.deepStrictEqual([W.state, W.board, W.stop], ['lastcall', 'b_ringmoot', 'courtyard']);
  assert.strictEqual(L.find((x) => x.seat === 'wyn').ok, true, 'a talk is enough');
  assert.strictEqual(L.find((x) => x.seat === 'rook').ok, false, 'Rook wants his duel');
  assert.strictEqual(L.find((x) => x.seat === 'sorrel').ok, true, 'no night needed at Last Call');
  assert.deepStrictEqual(RPG.k24Ending(D, st).id, 'held');
  for (const s of I.seats) RPG.k24SceneEnd(D, st, 'lc_' + s);
  assert.strictEqual(RPG.k24SeatCount(st), 24);
  assert.deepStrictEqual(RPG.k24Ending(D, st), { id: 'full', scene: 'end_full', seats: 24, open: 0 });
  assert.strictEqual(RPG.k24CastleStage(D, Object.assign(st, { flags: Object.assign(st.flags, flagsOf('c2_done', 'c3_done', 'c4_done', 'c6_done', 'c7_done')) })), 5);
});

test('bonds light in their room; Dusk Vigil only at night; k24BondsLit', () => {
  const st = st0({ flags: flagsOf('c1_done', 'c2_gate', 'c2_done'), seats: {} });
  assert.strictEqual(RPG.k24BondReady(D, st, 'ferry'), false, 'Ewan not seated');
  st.seats.ewan = true;
  assert.strictEqual(RPG.k24BondReady(D, st, 'ferry'), true);
  assert.ok(RPG.k24RoomEvents(D, st).some((e) => e.id === 'ferry' && e.room === 'warroom'));
  RPG.k24SceneEnd(D, st, 'bond_ferry');
  assert.deepStrictEqual(RPG.k24BondsLit(D, st), ['ferry']);
  assert.strictEqual(RPG.k24BondReady(D, st, 'ferry'), false, 'once');
  const n = st0({ flags: flagsOf('c2_done', 'c6_done'), seats: { anselm: true }, });
  n.flags.joined_gloamwell = true;
  assert.strictEqual(RPG.k24BondReady(D, n, 'duskvigil', { night: false }), false);
  assert.strictEqual(RPG.k24BondReady(D, n, 'duskvigil', { night: true }), true);
  assert.strictEqual(RPG.k24BondReady(D, st0({ flags: flagsOf('c2_done', 'c3_causeway'), seats: { hedda: true, ewan: true } }), 'oath'), false, 'oath needs 6 seats');
});

test('kin frees foes; banter by cue; scene alts; scene ends', () => {
  assert.strictEqual(RPG.k24Freed(D, st0({ party: ['aled', 'nell'] }), 'harl'), 'nell');
  assert.strictEqual(RPG.k24Freed(D, st0({ party: ['aled'] }), 'harl'), null);
  assert.strictEqual(RPG.k24Freed(D, st0(), 'banwick', ['dunstan', 'ewan']), 'dunstan');
  assert.strictEqual(RPG.k24Freed(D, st0({ party: ['mags'] }), 'sedge'), 'mags');
  assert.strictEqual(RPG.k24Freed(D, st0({ party: ['linnet'] }), 'odrec'), 'linnet');
  assert.strictEqual(RPG.k24Freed(D, st0({ party: ['dunstan'] }), 'varn'), 'dunstan', 'old id alias');
  assert.ok(RPG.k24Banter(D, st0(), ['aled', 'rook'], 'steal').length === 1);
  assert.ok(RPG.k24Banter(D, st0(), ['tansy', 'rook']).length >= 1);
  assert.deepStrictEqual(RPG.k24BanterPick(D, st0(), ['aled', 'rook'], 'steal', 7), RPG.k24BanterPick(D, st0(), ['aled', 'rook'], 'steal', 7));
  assert.strictEqual(RPG.k24ScenePick(D, st0(), 'ch4_marta'), 'ch4_marta');
  assert.strictEqual(RPG.k24ScenePick(D, st0({ seats: { wat: true } }), 'ch4_marta'), 'ch4_marta_twin');
  assert.strictEqual(RPG.k24ScenePick(D, st0({ party: ['aled', 'nell'] }), 'ch6_harl'), 'ch6_harl_nell');
  const st = st0({ bag: { bellTongue: 1 }, gold: 500 });
  RPG.k24SceneEnd(D, st, 'ch3_clem_join');
  assert.deepStrictEqual([st.seats.clem, st.flags.c3_bell, st.bag.bellTongue, st.seen.ch3_clem_join], [true, true, 0, true]);
  RPG.k24SceneEnd(D, st, 'ch5_iolo');
  assert.deepStrictEqual([st.seats.iolo, st.gold], [true, 200]);
  RPG.k24SceneEnd(D, st, 'guest_gloamwell');
  assert.ok(st.flags.joined_gloamwell && !st.seats.gloamwell, 'a guest is not a seat');
});

test('main-path walk: chapter scenes in order reach c9_done; main seats lit', () => {
  const st = st0({ gold: 1000 });
  const skip = new Set(['ch4_cart', 'ch6_strike', 'ch2_rook_late', 'ch3_wyn_moved']);
  for (const ch of ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'void', 'ch6', 'ch7', 'ch8', 'ch9']) {
    assert.ok(RPG.k24ChapterOpen(D, st, ch), ch + ' opens');
    for (const sc of D.chapters[ch].scenes) if (!skip.has(sc)) RPG.k24SceneEnd(D, st, RPG.k24ScenePick(D, st, sc));
    assert.ok(st.flags[D.chapters[ch].end], ch + ' ends');
  }
  for (const s of I.seats.filter((x) => D.seats[x].main)) assert.ok(st.seats[s], s);
  assert.ok(RPG.k24SeatCount(st) >= 18, 'seats lit on the walk: ' + RPG.k24SeatCount(st));
});

test('story files: offline, small, light', () => {
  for (const f of fs.readdirSync(DIR)) {
    const t = fs.readFileSync(path.join(DIR, f), 'utf8');
    assert.ok(t.length < 40 * 1024, f + ' under 40 KB');
    assert.ok(!/fetch\(|XMLHttpRequest|https?:\/\//.test(t), f + ' makes no outside request');
  }
  assert.deepStrictEqual(require('../games/rpg/k24/story/files.js').slice().sort(), fs.readdirSync(DIR).filter((f) => f !== 'files.js').sort());
});
