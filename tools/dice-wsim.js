// Pip Climb v1.32.0 tree balance: runs tools/dice-sim.js over many tree set-ups, a few processes at a time (not shipped).
// Run: node tools/dice-wsim.js <weapons|classes> [codes=500] [levels=0,3] [jobs=6] [only=fire,sword] > out.jsonl
// weapons: each weapon at each level with the full Common + class tree (the class picks: X), and its weapon tree empty,
//   then each full branch path (tier 1 + one pick + capstone): A-X, A-Y, B-X, B-Y.
// classes: each class with its first weapon, full Common, the class tree's tier-1 nodes only, then each class path.
// Prints one JSON line a set-up: { kind, id, lv, path, winPct, clearPct, avgPips, avgTurns }.
const { execFile } = require('child_process');
const path = require('path');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');

const LETTER = { sword: 'SN', dual: 'DN', long: 'LN', fire: 'FN', short: 'ASN', longbow: 'ALN', cross: 'AXN', acid: 'AAN',
  oak: 'MO', firestaff: 'MF', rune: 'MR', storm: 'MS', tower: 'GT', spiked: 'GS', mace: 'GM', bash: 'GB' };
const ids = (f) => M.NODES.filter(f).map((n) => n.id);
// A branch path: its tier-1 nodes, one pick (x: the first of the pair, y: the second), the capstone.
function branch(tree, br, pick) {
  const all = M.NODES.filter((n) => n.tree === tree && n.br === br), two = all.filter((n) => n.tier === 2);
  return all.filter((n) => n.tier !== 2 || n === two[pick === 'x' ? 0 : 1]).map((n) => n.id);
}
const common = ids((n) => n.tree === 'common');
const classFull = (cls) => branch(cls, 'A', 'x').concat(branch(cls, 'B', 'x'));
// The v1.29.0 class nodes (tier 1, not the new +3 health box).
const classBase = (cls) => ids((n) => n.tree === cls && n.tier === 1 && !/-hp$/.test(n.id));

function setups(kind, only) {
  const out = [];
  if (kind === 'weapons') {
    M.WEAPON_IDS.forEach((w) => {
      if (only && only.indexOf(w) < 0) return;
      const cls = D.weapon(w).cls, base = common.concat(classFull(cls));
      out.push({ kind, id: w, path: 'none', own: base });
      for (const br of ['A', 'B']) for (const p of ['x', 'y']) out.push({ kind, id: w, path: br + '-' + p.toUpperCase(), own: base.concat(branch(w, br, p)) });
    });
  } else {
    D.CLASSES.forEach((k) => {
      if (only && only.indexOf(k.id) < 0) return;
      const base = common.concat(classBase(k.id)), w = k.weapons[0].id;
      out.push({ kind, id: k.id, w, path: 'base', own: base });
      for (const br of ['A', 'B']) for (const p of ['x', 'y']) {
        const b = branch(k.id, br, p);
        out.push({ kind, id: k.id, w, path: br + '-' + p.toUpperCase(), own: base.concat(b.filter((x) => base.indexOf(x) < 0)) });
      }
    });
  }
  return out;
}

if (require.main === module) {
  const kind = process.argv[2] || 'weapons', n = +process.argv[3] || 500;
  const lvs = (process.argv[4] || '0,3').split(',').map(Number), jobs = +process.argv[5] || 6;
  const only = process.argv[6] ? process.argv[6].split(',') : null;
  const list = [];
  setups(kind, only).forEach((x) => lvs.forEach((lv) => list.push(Object.assign({ lv }, x))));
  let next = 0, live = 0;
  const sim = path.join(__dirname, 'dice-sim.js');
  const run = () => {
    while (live < jobs && next < list.length) {
      const x = list[next++];
      live++;
      const code = `const {sim}=require(${JSON.stringify(sim)});const r=sim(${n},0,${x.lv},${JSON.stringify(LETTER[x.w || x.id])},{own:${JSON.stringify(x.own)},thr:null});` +
        'process.stdout.write(JSON.stringify({winPct:r.winPct,clearPct:r.clearPct,avgPips:r.avgPips,avgTurns:r.avgTurns}))';
      execFile(process.execPath, ['-e', code], { maxBuffer: 1 << 20 }, (err, stdout) => {
        live--;
        const r = err ? { error: String(err).slice(0, 200) } : JSON.parse(stdout);
        console.log(JSON.stringify(Object.assign({ kind: x.kind, id: x.id, lv: x.lv, path: x.path }, r)));
        run();
      });
    }
  };
  run();
}
module.exports = { setups, branch, LETTER };
