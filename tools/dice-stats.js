// Pip Climb stats files (v1.27.0): read one or more exported files (Save file or Copy text) and print
// the Stats page tables, merged without duplicate runs. Offline, not shipped.
// Run: node tools/dice-stats.js <file.json> [more.json ...] [--player NAME] [--all]
//   --player NAME  only that player's runs ('' for no name)     --all  also list rows under 5 (marked *)
const fs = require('fs');
const D = require('../games/dice/dice.js');
const DS = require('../games/dice/dice-stats.js');

function pad(s, n, right) { s = String(s); return right ? s.padStart(n) : s.padEnd(n); }
function table(title, head, rows, all) {
  const shown = rows.filter((r) => all || !r.few);
  if (!rows.length) return '';
  const cells = shown.map((r) => r.cells.map(String).concat(r.few ? ['*'] : []));
  const w = head.map((h, i) => Math.max(h.length, ...cells.map((c) => (c[i] || '').length)));
  const line = (c) => c.map((x, i) => pad(x, w[i] || 0, i > 0)).join('  ').trimEnd();
  const hidden = rows.length - shown.length;
  return ['', title + (hidden ? ' (' + hidden + ' rows under ' + DS.FEW + ' hidden; --all shows them)' : ''), line(head), line(w.map((n) => '-'.repeat(n)))].concat(cells.map(line)).join('\n') + '\n';
}
function report(runs, all) {
  const T = DS.tables(runs, D);
  let out = 'Runs ' + T.runs + ', won ' + T.won + ' (' + T.winPct + '%)\n';
  const grp = (title, list) => table(title, [title.replace('By ', ''), 'Runs', 'Won', 'Win %', 'Quit'], list.map((g) => ({ few: g.few, cells: [g.label, g.runs, g.won, g.winPct + '%', g.quit] })), all);
  out += grp('By class', T.byClass) + grp('By weapon', T.byWeapon) + grp('By level', T.byLevel);
  const items = (title, list) => table(title, [title, 'Seen', 'Picked', 'Pick %', 'Runs', 'Win %'], list.map((x) => ({ few: x.few, cells: [x.label, x.offered, x.picked, x.pickPct + '%', x.runs, x.runs ? x.winPct + '%' : '-'] })), all);
  out += items('Cards', T.cards) + items('Artifacts', T.arts) + items('Other picks', T.other);
  out += table('Foes', ['Foe', 'Fights', 'Turns', 'Lost', 'Died'], T.foes.map((g) => ({ few: g.few, cells: [g.label, g.fights, g.avgTurns, g.avgLost, g.deaths] })), all);
  return out;
}

if (require.main === module) {
  const args = process.argv.slice(2), files = [];
  let player = null, all = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--player') player = args[++i] || '';
    else if (args[i] === '--all') all = true;
    else files.push(args[i]);
  }
  if (!files.length) { console.error('Usage: node tools/dice-stats.js <file.json> [more.json ...] [--player NAME] [--all]'); process.exit(2); }
  const store = DS.empty();
  for (const f of files) {
    const p = DS.parse(fs.readFileSync(f, 'utf8'));
    if (!p) { console.error(f + ': not a Pip Climb stats file'); process.exitCode = 1; continue; }
    const n = DS.merge(store, p.runs);
    console.log(f + ': ' + p.runs.length + ' runs' + (p.player ? ' from ' + p.player : '') + ', ' + n + ' new');
  }
  const runs = player == null ? store.runs : store.runs.filter((r) => (r.player || '') === player);
  console.log('Players: ' + DS.players(store.runs).map((p) => p || '(no name)').join(', '));
  console.log(report(runs, all));
}
module.exports = { report };
