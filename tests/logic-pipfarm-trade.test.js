// Pip Farm Trade (v1.167.0): rates, the daily cap, the save field and the mailbox (js/mail.js).
// Design: offline-apps-design/pip-farm-exchange/README.md.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const P = require('../games/pipfarm/pipfarm.js');
const M = require('../js/mail.js');

function mem(init) {
  const d = Object.assign({}, init || {});
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}

test('trade: the design numbers', () => {
  assert.equal(P.TRADE_PRICE, 1e8);
  assert.deepEqual(P.TRADES.map((t) => [t.id, t.n, t.unit]), [['dice', 5, 'Pips'], ['bugpath', 5, 'crumbs'], ['pipparade', 2, 'dust'], ['pipswap', 1, '+3 Moves item']]);
  assert.deepEqual(M.GAMES, P.TRADES.map((t) => t.id));
  // Each row is the whole trade: an id mail can carry, a name, a count, a unit, a link.
  for (const t of P.TRADES) { assert.ok(M.isId(t.id) && t.name && t.n >= 1 && t.unit && /^\.\.\/[a-z0-9]+\/$/.test(t.href), t.id); }
});

test('trade: price, one a game a day, a new day opens it again', () => {
  const s = P.fresh(), day = '2026-12-23';
  s.pips = 99999999;
  assert.equal(P.canTrade(s, 'dice', day), false, 'below the price');
  assert.equal(P.trade(s, 'dice', day), null);
  s.pips = 3.1e9; s.field = 7e8; s.life = 9e8;
  const t = P.trade(s, 'dice', day);
  assert.equal(t.n, 5);
  assert.equal(t.cost, 1e8);
  assert.equal(s.pips, 3e9, 'the wallet pays');
  assert.equal(s.field, 7e8, 'the field total is not touched (seeds as before)');
  assert.equal(s.life, 9e8);
  assert.equal(P.trade(s, 'dice', day), null, 'once a day');
  // v1.189.0: each trade today costs TRADE_STEP (5) times the one before: 100M, 500M, 2.5B.
  assert.equal(P.tradePrice(s, day), 5e8);
  assert.ok(P.trade(s, 'bugpath', day) && P.trade(s, 'pipparade', day), 'each game has its own trade');
  assert.equal(s.pips, 0, '500M + 2.5B');
  assert.equal(P.tradePrice(s, day), 1.25e10);
  s.pips = 1.2e10;
  assert.equal(P.canTrade(s, 'pipswap', day), false, 'the 4th trade costs 12.5B');
  assert.equal(P.trade(s, 'nope', day), null);
  assert.equal(P.tradePrice(s, '2026-12-24'), 1e8, 'a new day starts at 100M');
  assert.ok(P.trade(s, 'dice', '2026-12-24'), 'next day');
  assert.deepEqual(s.tr, { day: '2026-12-24', done: ['dice'] });
});

test('trade: kept through save and load and a replant; bad values mended', () => {
  const s = P.fresh();
  s.pips = 2e8; s.field = 4e6;
  P.trade(s, 'bugpath', '2026-12-23');
  const back = P.readSave(P.toSave(s));
  assert.deepEqual(back.tr, { day: '2026-12-23', done: ['bugpath'] });
  assert.equal(P.replant(back, 1).s.tr.done[0], 'bugpath', 'a replant is not a new day');
  assert.deepEqual(P.readSave(JSON.stringify({ v: 1 })).tr, { day: '', done: [] }, 'an old save: no trades yet');
  assert.deepEqual(P.readSave(JSON.stringify({ v: 1, tr: { day: 'soon', done: ['dice'] } })).tr, { day: '', done: [] });
  assert.deepEqual(P.readSave(JSON.stringify({ v: 1, tr: { day: '2026-01-02', done: ['dice', 'x', 'dice', 3] } })).tr, { day: '2026-01-02', done: ['dice'] });
});

test('mail: send, peek, take; empties the key; bad boxes read empty', () => {
  const st = mem();
  assert.equal(M.peek(st, 'dice'), 0);
  assert.equal(M.take(st, 'dice'), 0);
  assert.equal(st.getItem(M.KEY), null, 'nothing written for nothing');
  assert.ok(M.send(st, 'dice', 5) && M.send(st, 'dice', 5) && M.send(st, 'pipparade', 2));
  assert.equal(M.peek(st, 'dice'), 10, 'gifts add up while the game is closed');
  assert.equal(M.take(st, 'dice'), 10);
  assert.equal(M.take(st, 'dice'), 0, 'taken once');
  assert.deepEqual(JSON.parse(st.getItem(M.KEY)), { v: 1, box: { pipparade: 2 } });
  assert.equal(M.take(st, 'pipparade'), 2);
  assert.equal(st.getItem(M.KEY), null, 'an empty box removes the key');
  // v1.189.0: any game id can get mail (a new trade is one row); a bad id cannot.
  for (const bad of ['', 'Chess', 'a', 'x-y', '1abc', 'toolongnamefortrade1', null]) assert.equal(M.send(st, bad, 5), false, String(bad));
  assert.ok(M.send(st, 'chess', 5) && M.take(st, 'chess') === 5, 'a future trade game');
  assert.equal(M.send(st, 'dice', 0), false);
  for (const bad of ['x', '{"v":2,"box":{"dice":5}}', '{"v":1,"box":{"dice":-3,"bugpath":"a","pipparade":1e99}}', '{"v":1,"box":null}']) {
    const b = mem({ [M.KEY]: bad });
    assert.equal(M.peek(b, 'dice'), 0, bad);
    assert.ok(M.peek(b, 'pipparade') <= M.MAX);
  }
  const full = { getItem: () => null, setItem: () => { throw new Error('full'); }, removeItem: () => {} };
  assert.equal(M.send(full, 'dice', 5), false, 'storage full: not sent');
  assert.match(M.today(new Date(2026, 0, 2)), /^2026-01-02$/);
});

test('mail: each game claims it into its own save code, and is in the precache', () => {
  const R = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(R, 'sw.js'), 'utf8');
  assert.ok(sw.includes("'./js/mail.js'"));
  for (const g of ['pipfarm', 'dice', 'bugpath', 'pipparade']) {
    assert.ok(fs.readFileSync(path.join(R, 'games', g, 'index.html'), 'utf8').includes('../../js/mail.js'), g);
  }
  const dui = path.join(R, 'games/dice/ui');
  assert.ok(fs.readdirSync(dui).some((f) => fs.readFileSync(path.join(dui, f), 'utf8').includes("OGMail.take(localStorage, 'dice')")));
  assert.ok(fs.readFileSync(path.join(R, 'games/bugpath/ui/main.js'), 'utf8').includes("OGMail.take(localStorage, 'bugpath')"));
  assert.ok(fs.readFileSync(path.join(R, 'games/pipparade/ui.js'), 'utf8').includes("OGMail.take(localStorage, 'pipparade')"));
  assert.ok(!/https?:\/\//.test(fs.readFileSync(path.join(R, 'js/mail.js'), 'utf8')), 'no outside addresses');
});
