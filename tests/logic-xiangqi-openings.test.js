// Chinese Chess openings (games/xiangqi/openings.html): every line is legal and every 'why' mark is true by the
// game's own rules (xiangqi.js); the notation; the save; Play from here. Dev-only, not shipped.
const test = require('node:test');
const assert = require('node:assert');
const X = require('../games/xiangqi/xiangqi.js');
const XO = require('../games/xiangqi/xiangqi-openings.js');
const LIST = require('../games/xiangqi/data/openings.js');

test('openings: 4 Red openings and 5 Black defences, ids unique, names in English and Chinese', () => {
  assert.strictEqual(LIST.filter((o) => o.side === 'r').length, 4);
  assert.strictEqual(LIST.filter((o) => o.side === 'b').length, 5);
  assert.strictEqual(new Set(LIST.map((o) => o.id)).size, LIST.length);
  LIST.forEach((o) => {
    assert.match(o.id, /^[a-z-]+$/);
    assert.ok(o.en && /[\u4e00-\u9fff]/.test(o.zh) && o.tag, o.id + ': en, zh, tag');
    assert.ok(o.steps.length >= 3 && o.steps.length <= 6, o.id + ': 3 to 6 steps');
  });
});

test('openings: every line is legal and every mark is true by the rules', () => {
  let marks = 0;
  LIST.forEach((o) => {
    assert.deepStrictEqual(XO.check(o), [], o.id);
    o.steps.forEach((s) => { marks += (s.lit || []).length + (s.arrows || []).length; });
    assert.ok(XO.stateAt(o, o.moves.length), o.id + ': the whole line plays');
    assert.strictEqual(XO.stateAt(o, o.moves.length).result, null, o.id + ': no game over in an opening');
  });
  assert.ok(marks >= 110, 'marks checked: ' + marks);
});

test('openings: the check catches bad lines and false marks', () => {
  const o = JSON.parse(JSON.stringify(XO.byId('sandwiched-horses')));
  o.steps[2].arrows = [['g7', 'e6', 'guard']];   // the f7 cannon blocks this horse's leg
  assert.match(XO.check(o).join(), /not a move of that piece/);
  const p = JSON.parse(JSON.stringify(XO.byId('central-cannon')));
  p.moves[1] = 'h9h7';
  assert.match(XO.check(p).join(), /move 2 h9h7 is not legal/);
  p.moves[1] = 'h9g7';
  p.steps[0].lit = ['e5'];
  assert.match(XO.check(p).join(), /lit e5 is empty/);
  p.steps[0].lit = ['e2']; p.steps[1].arrows = [['e2', 'e3', 'hit']];
  assert.match(XO.check(p).join(), /not an enemy piece/);
  p.steps[1].arrows = []; p.steps[1].say = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen';
  assert.match(XO.check(p).join(), /over 14 words/);
});

test('openings: notation of the book moves', () => {
  const KNOWN = { 'central-cannon': '炮二平五 馬8進7 馬二進三 車9平8 車一平二', pawn: '兵七進一 卒7進1 馬八進七',
    elephant: '相三進五 炮8平4 馬二進三 馬8進7', horse: '馬二進三 炮8平5 馬八進七 馬8進7',
    'screen-horses': '炮二平五 馬8進7 馬二進三 馬2進3 車一平二 車9平8', 'sandwiched-horses': '炮二平五 馬2進3 馬二進三 炮8平6 車一平二 馬8進7',
    'same-cannons': '炮二平五 炮8平5 馬二進三 馬8進7', 'opposite-cannons': '炮二平五 炮2平5 馬二進三 馬2進3', 'cannon-under-pawn': '兵七進一 炮2平3' };
  LIST.forEach((o) => assert.strictEqual(XO.notes(o).map((n) => n.zh).join(' '), KNOWN[o.id], o.id));
  assert.strictEqual(XO.notes(XO.byId('central-cannon')).map((n) => n.wxf).join(' '), 'C2=5 H8+7 H2+3 R9=8 R1=2');
});

test('openings: notation names 前 / 後 (and 中) for like pieces on one file, and 退 moves', () => {
  const b = (fen) => X.parse(fen + ' w').board;
  // Two Red cannons on file e (Red's file 5): the one nearer Black is 前.
  let bd = b('3k5/9/9/9/9/4C4/9/4C4/9/4K4');
  assert.deepStrictEqual(XO.notation(bd, XO.sq('e4'), XO.sq('c4')), { zh: '前炮平七', wxf: 'C+=7' });
  assert.deepStrictEqual(XO.notation(bd, XO.sq('e2'), XO.sq('e3')), { zh: '後炮進一', wxf: 'C-+1' });
  // Two Black horses on file c (Black's file 3): front = nearer Red (lower rank).
  bd = b('4k4/9/2n6/9/2n6/9/9/9/9/4K4');
  assert.deepStrictEqual(XO.notation(bd, XO.sq('c5'), XO.sq('d3')), { zh: '前馬進4', wxf: 'H++4' });
  assert.deepStrictEqual(XO.notation(bd, XO.sq('c7'), XO.sq('b9')), { zh: '後馬退2', wxf: 'H--2' });
  // Three Red soldiers on file g (Red's file 3), over the river.
  bd = b('3k5/6P2/6P2/6P2/9/9/9/9/9/4K4');
  assert.strictEqual(XO.notation(bd, XO.sq('g7'), XO.sq('f7')).zh, '中兵平四');
  assert.strictEqual(XO.notation(bd, XO.sq('g8'), XO.sq('g9')).zh, '前兵進一');
  assert.strictEqual(XO.notation(bd, XO.sq('g6'), XO.sq('h6')).wxf, 'P-=2');
  // One piece going back.
  bd = b('4k4/9/9/9/9/9/9/2R6/9/4K4');
  assert.deepStrictEqual(XO.notation(bd, XO.sq('c2'), XO.sq('c0')), { zh: '車七退二', wxf: 'R7-2' });
});

test('openings: marks, route (a horse bends through its leg) and your moves', () => {
  const o = XO.byId('central-cannon');
  const m = XO.marks(o, 4);
  assert.deepStrictEqual(m.arrows, [[XO.sq('g2'), XO.sq('e3'), 'guard']]);
  assert.deepStrictEqual(m.last, [XO.sq('h0'), XO.sq('g2')]);
  const b = XO.stateAt(o, 3).board;
  const r = XO.route(b, m.arrows[0]);
  assert.strictEqual(r.length, 3, 'horse: from, leg, to');
  assert.deepStrictEqual(r[1], [55, 75], 'leg point f2');
  assert.strictEqual(XO.route(b, [XO.sq('e2'), XO.sq('e6'), 'hit']).length, 2, 'cannon: straight');
  const turned = XO.route(b, m.arrows[0], (i) => 89 - i);
  assert.deepStrictEqual(turned[1], [35, 25], 'turned board: the leg point is drawn turned');
  assert.deepStrictEqual(XO.yours(o), [0, 2, 4]);
  assert.deepStrictEqual(XO.yours(XO.byId('screen-horses')), [1, 3, 5]);
});

test('openings: the save reads only what it knows', () => {
  assert.deepStrictEqual(XO.clean(null), { v: 1, seen: {} });
  assert.deepStrictEqual(XO.clean('x'), { v: 1, seen: {} });
  assert.deepStrictEqual(XO.clean({ seen: { pawn: 1, nope: 1, horse: 0 } }), { v: 1, seen: { pawn: 1 } });
});

test('openings: Play from here replays in the game and the right side moves next', () => {
  LIST.forEach((o) => {
    const s = XO.start(o), st = X.replay(s.moves);
    assert.strictEqual(st.moves.length, o.moves.length, o.id + ': every move replayed');
    assert.strictEqual(s.you, o.side);
    assert.strictEqual(st.turn, o.moves.length % 2 ? 'b' : 'r', o.id + ': the side to move');
  });
});
