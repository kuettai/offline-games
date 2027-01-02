// Pip Climb: count what the reward, chest, camp and notch screens offer each class (not shipped).
// The human-like bot (tools/dice-sim.js) plays the runs; only the real run is counted (not the bot's look-ahead copies).
// Run: node tools/dice-offer-count.js [runs 200] [level 1] [tree: full | empty] [weapons SN,ASN,MO,GT,HB,K]
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');
const S = require('./dice-sim.js');

let live = null, C = null;
const newRun0 = D.newRun, take0 = D.take, cut0 = D.cutNotch, back0 = D.notchBack;
D.newRun = function () { const s = newRun0.apply(D, arguments); if (!live) live = s; return s; };
const HEAL = { heart: 1, meal: 1, train: 1 };
function inc(k, n) { C[k] = (C[k] || 0) + (n == null ? 1 : n); }
D.take = function (s, i) {
  if (s === live && s.offer) {
    const kind = s.phase === 'rest' ? 'camp' : s.won && s.won.kind ? s.won.kind : s.phase;
    inc('screens'); inc('screens.' + kind);
    const seen = {};
    s.offer.forEach((o) => {
      inc('o.' + o.t); inc('at.' + kind + '.' + o.t);
      if (HEAL[o.t]) { inc('heal'); const k = o.t + (o.n || ''); if (seen[k]) inc('dupHeal'); seen[k] = 1; }
      if (o.t === 'notch') inc('notchOffer');
    });
    if (s.offer.some((o) => o.t === 'notch')) inc('screensNotch');
    if (s.offer.filter((o) => HEAL[o.t]).length >= 2) inc('screens2heal');
  }
  return take0.apply(D, arguments);
};
function notchSeen(s) {
  const no = s.nOffer;
  inc('nScreens'); inc('nScreens.' + (no.from === 'event' ? 'forge' : no.cost ? 'camp' : 'elite'));
  no.list.forEach((id) => { inc('nShown'); if (!D.notchAny(s, id)) inc('nFits'); });
  if (no.list.some((id) => !D.notchAny(s, id))) inc('nAnyFit');
}
D.cutNotch = function (s) { if (s === live && s.nOffer) { notchSeen(s); const r = cut0.apply(D, arguments); if (r) inc('nCut'); return r; } return cut0.apply(D, arguments); };
D.notchBack = function (s) { if (s === live && s.nOffer) notchSeen(s); return back0.apply(D, arguments); };

const args = process.argv.slice(2), n = +args[0] || 200, lv = args[1] != null ? +args[1] : 1, tree = args[2] || 'full';
const ws = (args[3] || 'SN,ASN,MO,GT,HB,K').split(',');
const own = tree === 'empty' ? [] : S.TREES[tree];
const rows = [];
ws.forEach((w) => {
  C = {};
  let won = 0;
  for (let i = 0; i < n; i++) {
    live = null;
    const code = 'R' + D.lvl(lv).ch + w + '-' + String(i).padStart(5, '0');
    const r = S.bot(code, { own: own, thr: null });
    if (r.won) won++;
  }
  const per = (k) => Math.round((C[k] || 0) / n * 100) / 100;
  rows.push({ w, runs: n, win: Math.round(won / n * 1000) / 10, screens: per('screens'), heal: per('heal'), heart: per('o.heart'), meal: per('o.meal'), train: per('o.train'),
    dupHeal: per('dupHeal'), scr2heal: per('screens2heal'), notchPick: per('notchOffer'), nScreens: per('nScreens'), nShown: per('nShown'), nFits: per('nFits'), nCut: per('nCut'),
    fitPct: C.nShown ? Math.round(C.nFits / C.nShown * 100) : 0, raw: C });
});
if (args.includes('--raw')) console.log(JSON.stringify(rows, null, 1));
else console.table(rows.map((r) => { const o = Object.assign({}, r); delete o.raw; return o; }));
