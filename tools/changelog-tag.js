// Tags What's new items with game ids (v1.200.0). Run: node tools/changelog-tag.js [--dry]
// Turns each plain string item in js/changelog.js and js/changelog-old.js into { g: [ids], t: 'text' }.
// Items that are already objects are left alone, so it is safe to run again after adding a new entry
// with plain strings. Rules, in order:
//  1. Every game named in the line (its name or an old name), longest names first: 'Chinese Chess' is not 'Chess'.
//  2. No game named: the other items of the same version, if they all name the same one game.
//  3. Else 'app' (the home page, the whole app, or several games at once).
// Prints the lines that got 'app' (rule 3) and the ones tagged by rule 2, for a person to check.
'use strict';
const fs = require('fs');
const path = require('path');
const Menu = require('../js/menu.js');

const ROOT = path.join(__dirname, '..');
const FILES = ['js/changelog.js', 'js/changelog-old.js'];
// Old names (v1.19.1 and v1.57.0 renames) and other words that mean one game.
const ALIASES = {
  dice: ['Dice Dungeon'], kingdoms: ['Tiny Kingdoms', 'Kingdoms'], stacktac: ['Stack Tac Toe'], hive: ['Word Hive'],
  tiptoe: ['Tiptoe Field', 'Tiptoe'], suitsort: ['Suit Sort']
};

function names() {
  const out = [];
  for (const g of Menu.GAMES) {
    out.push({ id: g.id, n: g.name });
    for (const a of ALIASES[g.id] || []) out.push({ id: g.id, n: a });
  }
  return out.sort((a, b) => b.n.length - a.n.length);
}
const NAMES = names();
function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// The game ids named in one line, in the order they appear.
function named(text) {
  let s = text;
  const hits = [];
  for (const x of NAMES) {
    const re = new RegExp('(^|[^A-Za-z0-9])' + esc(x.n) + '(?![A-Za-z0-9])', 'g');
    s = s.replace(re, (m, pre, at) => { hits.push({ id: x.id, at }); return pre + ' '.repeat(m.length - pre.length); });
  }
  hits.sort((a, b) => a.at - b.at);
  return [...new Set(hits.map((h) => h.id))];
}

// A line about the whole app (every game, the menu) is 'app' even when its version is about one game.
const APP = /\b(every game|all games|every page|each game|the menu|home page|menu footer)\b/i;
// Versions with a new game whose lines name an older game too ('next to Pip Climb'): the new game.
const VERSION = { 'v1.177.0': 'pipburrow', 'v1.100.0': 'bugpath', 'v1.18.0': 'tile' };
function tagVersion(items, version) {
  const own = items.map((it) => (typeof it === 'string' ? named(it) : null));
  const one = new Set();
  own.forEach((ids, i) => { (ids || items[i].g).forEach((id) => { if (id !== 'app') one.add(id); }); });
  return items.map((it, i) => {
    if (typeof it !== 'string') return { tags: it.g, how: 'kept' };
    if (own[i].length) return { tags: own[i], how: 'name' };
    if (APP.test(it)) return { tags: ['app'], how: 'app' };
    if (/\bhives?\b/i.test(it)) return { tags: ['hive'], how: 'version' };
    if (VERSION[version]) return { tags: [VERSION[version]], how: 'version' };
    if (one.size === 1) return { tags: [...one], how: 'version' };
    return { tags: ['app'], how: 'app' };
  });
}

function q(s) { return "'" + s + "'"; }
function main() {
const report = { name: 0, version: [], app: [], kept: 0 };
for (const f of FILES) {
  const file = path.join(ROOT, f);
  delete require.cache[require.resolve(file)];
  const list = require(file).list;
  const src = fs.readFileSync(file, 'utf8').split('\n');
  // Each plain item is one line: <indent>'text',  (in file order, the same order as the list).
  const plain = [];
  src.forEach((line, i) => { if (/^\s+'.*',?\s*$/.test(line)) plain.push(i); });
  const todo = [];
  for (const v of list) {
    const t = tagVersion(v.items, v.version);
    v.items.forEach((it, i) => {
      if (typeof it !== 'string') { report.kept++; return; }
      todo.push(t[i].tags);
      if (t[i].how === 'name') report.name++;
      else report[t[i].how].push(v.version + ' ' + it.slice(0, 90));
    });
  }
  if (todo.length !== plain.length) throw new Error(f + ': ' + todo.length + ' plain items but ' + plain.length + ' item lines');
  plain.forEach((li, k) => {
    const m = src[li].match(/^(\s+)'(.*)'(,?)\s*$/);
    src[li] = m[1] + '{ g: [' + todo[k].map(q).join(', ') + '], t: ' + q(m[2]) + ' }' + m[3];
  });
  if (!process.argv.includes('--dry')) fs.writeFileSync(file, src.join('\n'));
}
console.log('named: ' + report.name + ', from the version: ' + report.version.length + ', app: ' + report.app.length + ', already tagged: ' + report.kept);
console.log('\n-- from the version --\n' + report.version.join('\n'));
console.log('\n-- app --\n' + report.app.join('\n'));
}
if (require.main === module) main();
module.exports = { named };
