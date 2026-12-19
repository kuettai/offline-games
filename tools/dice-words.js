#!/usr/bin/env node
// Pip Climb icon text (v1.137.0, offline-apps-design/pip-wording/README.md). Lists every player-facing text in the game's
// tables, joins each with its short icon line in tools/dice-words.txt (key sec|id|field), and writes
// games/dice/dice-words.js: { long text: short text }. The page shows the short line when Icon text is on; the long text
// stays for tap / hold, the Library and How to play. A text with no short line shows long (tests/logic-dicewords.test.js
// fails on any). Run after a text change: node tools/dice-words.js   (--check: exit 1 if the file is not up to date)
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const D = require(path.join(ROOT, 'games/dice/dice.js'));
const M = require(path.join(ROOT, 'games/dice/dice-meta.js'));
const OUT = path.join(ROOT, 'games/dice/dice-words.js');

function texts() {
  const out = [];
  const add = (sec, id, field, text) => { if (typeof text === 'string' && text.trim()) out.push({ key: sec + '|' + id + '|' + field, text }); };
  ['WEAPONS', 'BOWS', 'STAFFS', 'SHIELDS', 'BEASTS', 'HANDS_W'].forEach((k) => D[k].forEach((w) => add('weapon', w.id, 'rule', w.rule)));
  Object.keys(D.PATHS).forEach((w) => ['A', 'B'].forEach((p) => {
    const x = D.PATHS[w][p]; if (!x) return;
    add('path', w + '.' + p, '+', x.up && x.up.text); add('path', w + '.' + p, '++', x.up2 && x.up2.text);
    ((x.up && x.up.lines) || []).forEach((l, i) => add('path', w + '.' + p, '+ line' + i, l));
    ((x.up2 && x.up2.lines) || []).forEach((l, i) => add('path', w + '.' + p, '++ line' + i, l));
  }));
  Object.keys(D.CARDS).forEach((id) => {
    const c = D.CARDS[id];
    add('card', id, 'text', c.text); (c.lines || []).forEach((l, i) => add('card', id, 'line' + i, l));
    ['dn', 'up', 'up2'].forEach((u) => { if (!c[u]) return; add('card', id, u, c[u].text); (c[u].lines || []).forEach((l, i) => add('card', id, u + ' line' + i, l)); });
  });
  Object.keys(D.ARTS).forEach((id) => add('artifact', id, 'text', D.ARTS[id].text));
  Object.keys(D.STATUS).forEach((id) => add('status', id, 'text', D.STATUS[id].text));
  Object.keys(D.TRAITS).forEach((id) => add('trait', id, 'text', D.TRAITS[id].text));
  Object.keys(D.FDICE).forEach((id) => add('foe die', id, 'text', D.FDICE[id].text));
  Object.keys(D.SHOP).forEach((id) => add('shop', id, 'text', D.SHOP[id].text));
  Object.keys(D.WMODS).forEach((id) => add('weapon mod', id, 'text', D.WMODS[id].text));
  Object.keys(D.NOTCHES).forEach((id) => add('notch', id, 'text', D.NOTCHES[id].text));
  D.QUESTS.forEach((q) => { add('quest', q.id, 'goal', q.goal); add('quest', q.id, 'done', q.done); });
  D.CLASSES.forEach((c) => add('class', c.id, 'text', c.text || c.rule || c.blurb));
  D.MAGIC.forEach((c, i) => add('magic', c.id || 'arrow' + i, 'text', c.text || c.rule));
  D.LEVELS.forEach((l, i) => add('level', 'L' + i, 'text', l.text || l.rule));
  M.PACTS.forEach((p) => add('pact', p.id, 'text', p.text));
  M.SIGS.forEach((p) => { add('class pact', p.id, 'up/down', p.up + (p.down === 'None.' ? '' : ' But: ' + p.down)); add('class pact', p.id, 'task', p.task); });
  M.THREATS.forEach((t) => add('threat', t.id, 'text', t.text));
  M.ACH.forEach((a) => add('goal', a.id, 'text', a.text));
  M.NODES.forEach((n) => { if (n.tree !== 'pact') add('tree', n.id, 'text', n.text); });
  // The Armsmaster's own form texts (v1.94.0 D.ARMS_TEXT, v1.134.0 D.ARMS_UP).
  Object.keys(D.ARMS_TEXT).forEach((id) => add('arms', id, 'text', D.ARMS_TEXT[id]));
  Object.keys(D.ARMS_UP).forEach((id) => D.ARMS_UP[id].forEach((t, i) => add('arms', id, i ? '++' : '+', t)));
  return out;
}
function shorts() {
  const m = {};
  fs.readFileSync(path.join(__dirname, 'dice-words.txt'), 'utf8').split('\n').forEach((l) => {
    if (!l.trim() || l[0] === '#') return;
    const i = l.indexOf(' = '); if (i < 0) throw new Error('dice-words.txt: ' + l);
    const k = l.slice(0, i).trim(); if (m[k]) throw new Error('dice-words.txt: twice ' + k);
    m[k] = l.slice(i + 3).trim();
  });
  return m;
}
// { table: { long: short }, missing: [key | text], unused: [key] }. A long text two keys share takes the first key's short.
function build() {
  const all = texts(), sh = shorts(), table = {}, used = {}, missing = [];
  all.forEach((x) => { if (sh[x.key]) { used[x.key] = 1; if (!table[x.text]) table[x.text] = sh[x.key]; } });
  all.forEach((x) => { if (!table[x.text]) missing.push(x.key + ' | ' + x.text); });
  // The texts the page builds from these: a spell's numbers (D.SPELL, base and +), and the tree's card numbers.
  const num = (t, n) => t.replace(/\{a\}/g, String(Array.isArray(n) ? n[0] : n)).replace(/\{b\}/g, String(Array.isArray(n) ? n[1] : ''));
  Object.keys(D.SPELL).forEach((id) => {
    const c = D.CARDS[id]; if (!c) return;
    [[c.text, 0], [c.up && c.up.text, 1]].forEach(([t, lv]) => { if (t && table[t] && /\{[ab]\}/.test(t)) [0, 1].forEach((l) => { const L = num(t, D.SPELL[id][lv || l]); if (!table[L]) table[L] = num(table[t], D.SPELL[id][lv || l]); }); });
  });
  for (let k = 1; k <= 4; k++) {
    table['Burn ' + (D.TORCH_BURN + k)] = (D.TORCH_BURN + k) + ' {burn}';   // Hot Torch
    table['Dodge one hit of the next move, block ' + k] = '{dodge} 1 hit of the next move + ' + k + ' {shield}';   // Low Duck
  }
  // v1.137.1 the lines the page builds on the fly (DiceIcons.find moves their numbers: Quest 3/9, Grove +6, a +1 arrow):
  // a held card's quest, weapon mod and notch lines (D.cardExtra), the thrown card, Shift Step's and the quiver's rows.
  const lc = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  D.QUESTS.forEach((q) => { table['Quest 0/' + q.on.count + ': ' + q.text] = 'Quest 0/' + q.on.count + ' ' + (q.on.ev === 'win' ? '{xp}' : 'hands') + ': ' + q.text; });
  table['Quest failed'] = 'Quest failed'; table['Quest done'] = 'Quest done';
  Object.keys(D.WMODS).forEach((id) => { const w = D.WMODS[id], x = table[w.text]; if (x) table[w.name + ': ' + lc(w.text)] = w.name + ': ' + x; });
  Object.keys(D.NOTCHES).forEach((id) => { const x = table[D.NOTCHES[id].text]; if (x) table[D.notchLine(id)] = (D.NOTCHES[id].tw ? 'Twisted notch ' : 'Notch ') + D.NOTCHES[id].name + ': ' + x; });
  table['Thrown. You dodge every hit this turn.'] = 'Thrown · {dodge} every hit this turn';
  table['Thrown. Leap: each hit this turn deals \u00bc (round up), block does not help.'] = 'Thrown · Leap: each hit on you this turn \u00bc (round up), {shield} does not help';
  table['Grove resting: end the rest now'] = 'Grove resting: rest ends now';
  table['Grove open: add 4 to it'] = 'Grove open: Grove +4';
  D.MAGIC.forEach((a) => {
    const n = a.dmg == null ? 'half +' + (a.plus || 0) : String(a.dmg), sn = a.dmg == null ? '\u00bd +' + (a.plus || 0) : String(a.dmg);
    if (a.lo === 1) table[n + ', past Guard'] = sn + ' {fist} {pierce}';
    else if (a.burn) table[n + ', burn ' + a.burn] = sn + ' {fist} + ' + a.burn + ' {burn}';
    else table[n + ', Corrode +' + a.corrode] = sn + ' {fist} + {corrode}' + a.corrode;
  });
  return { table, missing: [...new Set(missing)], unused: Object.keys(sh).filter((k) => !used[k]), texts: all };
}
function file(table) {
  return '// GENERATED by tools/dice-words.js from tools/dice-words.txt: do not edit. Pip Climb icon text (v1.137.0):\n' +
    '// { long text: short icon line }. dice-icons.js draws it; dice-ui.js shows it when Icon text is on.\n' +
    '(function (root) {\n  \'use strict\';\n  var T = ' + JSON.stringify(table, null, 0).replace(/","/g, '",\n    "').replace(/^\{/, '{\n    ').replace(/\}$/, '\n  }') + ';\n' +
    '  if (typeof module !== \'undefined\' && module.exports) module.exports = T; else root.DiceWords = T;\n})(this);\n';
}
module.exports = { texts, shorts, build, file };
if (require.main === module) {
  const b = build(), f = file(b.table);
  b.missing.forEach((m) => console.log('missing ' + m));
  b.unused.forEach((m) => console.log('unused ' + m));
  if (process.argv.includes('--check')) { const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === f; console.log(ok ? 'dice-words.js is up to date' : 'dice-words.js is out of date: node tools/dice-words.js'); process.exit(ok && !b.missing.length ? 0 : 1); }
  fs.writeFileSync(OUT, f);
  console.log(Object.keys(b.table).length + ' short texts, ' + b.missing.length + ' missing, ' + b.unused.length + ' unused, ' + f.length + ' bytes');
}
